import json
import requests
import logging
import re
from typing import Dict, Any, Optional

logger = logging.getLogger("envisiongrid.openrouter")

class OpenRouterClient:
    def __init__(self, api_key: str, model: str, timeout_s: int = 25, referer: Optional[str] = None, title: Optional[str] = None):
        self.api_key = api_key
        self.model = model
        self.timeout_s = timeout_s
        self.referer = referer or "https://envisiongrid.com"
        self.title = title or "ENVISIONGRID"
        self.base_url = "https://openrouter.ai/api/v1/chat/completions"

    def chat_json(self, system_prompt: str, user_prompt: str, schema_hint: Optional[dict] = None) -> dict:
        if not self.api_key or "sk-or-v1" not in self.api_key:
            return {"ai_enabled": False, "reason": "OPENROUTER_API_KEY missing or invalid"}

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": self.referer,
            "X-Title": self.title,
        }

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": f"{system_prompt}\n\nIMPORTANT: You must output ONLY valid JSON. No markdown backticks, no preamble, no tail. Structure your response according to this schema hint: {json.dumps(schema_hint) if schema_hint else '{}'}"},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.2,
            "max_tokens": 700,
        }

        try:
            response = requests.post(
                self.base_url,
                headers=headers,
                json=payload,
                timeout=self.timeout_s
            )
            response.raise_for_status()
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            
            return self._parse_robust_json(content)
            
        except requests.exceptions.Timeout:
            logger.error("OpenRouter request timed out")
            return {"ai_enabled": False, "error": "timeout", "reason": "Model response took too long"}
        except Exception as e:
            logger.error(f"OpenRouter error: {str(e)}")
            return {"ai_enabled": False, "error": "api_error", "reason": str(e)}

    def _parse_robust_json(self, content: str) -> dict:
        content = content.strip()
        
        # 1. Try direct parse
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            pass
            
        # 2. Extract first {...} block
        try:
            match = re.search(r"(\{.*\})", content, re.DOTALL)
            if match:
                return json.loads(match.group(1))
        except (json.JSONDecodeError, ValueError):
            pass
            
        # 3. Clean common markdown artifacts and try again
        cleaned = content.replace("```json", "").replace("```", "").strip()
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            pass

        return {
            "ai_enabled": False, 
            "error": "bad_json", 
            "raw": content[:200] + "..." if len(content) > 200 else content
        }
