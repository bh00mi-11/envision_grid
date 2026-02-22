import json
from typing import Dict, Any, List, Optional
from src.services.region_profiles import RegionProfile
from src.services.openrouter_client import OpenRouterClient
from src.geo_grid import parse_grid_id, get_location_name

def build_region_ai_report(
    region_profile: RegionProfile,
    grid_id: str,
    primary_scores: Dict[str, float],
    cascade_result: Dict[str, Any],
    top_drivers: Optional[List[Dict[str, Any]]],
    openrouter: Optional[OpenRouterClient]
) -> Dict[str, Any]:
    """
    Generates a structured AI report summarizing the cascading impacts in a specific region.
    """
    if not openrouter:
        return {"ai_enabled": False, "reason": "OpenRouter client not provided"}

    # Filter out zero scores for the prompt
    active_primary = {k: v for k, v in primary_scores.items() if v > 0.05}
    active_secondary = [impact for impact in cascade_result.get("secondary_impacts", []) if impact["score"] > 0.05]
    active_assets = [asset for asset in cascade_result.get("asset_impact_scores", []) if asset["impact"] > 0.05]

    system_prompt = (
        "You are an expert Environmental Risk Intelligence Analyst. "
        "Your task is to provide a clear, deterministic explanation of cascading risks in a specific geographic region. "
        "Strictly follow these rules:\n"
        "1. Never invent facts. Only use provided numbers and region tags.\n"
        "2. Base your reasoning on the provided dependency graph results.\n"
        "3. Focus on the specific assets mentioned in the region profile (wildlife, infrastructure, etc.).\n"
        "4. Output valid JSON only."
    )

    # Get location name
    lat, lon = parse_grid_id(grid_id)
    loc_name = get_location_name(lat, lon)

    user_prompt = f"""
    Context:
    - Grid ID: {grid_id}
    - Location Name: {loc_name}
    - Region: {region_profile.name} (Tags: {", ".join(region_profile.tags)})
    - Primary Risks Detected: {json.dumps(active_primary)}
    - Cascading Secondary Impacts: {json.dumps(active_secondary[:5])}
    - Critical Assets at Risk (Ranked): {json.dumps(active_assets[:5])}
    - Drivers/Root Causes: {json.dumps(top_drivers if top_drivers else "Not provided")}

    Please generate a report with these keys:
    - region_summary: A 2-sentence overview of the situation.
    - top_consequences: List the 3 most dangerous cascading sequences.
    - assets_at_risk: Specific impact details for the top assets in this region.
    - recommended_actions: 3 concrete, immediate steps for local authorities.
    - confidence_notes: A brief mention of data reliability (do not hallucinate).
    """

    schema_hint = {
        "region_summary": "string",
        "top_consequences": ["string"],
        "assets_at_risk": ["string"],
        "recommended_actions": ["string"],
        "confidence_notes": "string"
    }

    report = openrouter.chat_json(system_prompt, user_prompt, schema_hint)
    
    if "ai_enabled" not in report:
        report["ai_enabled"] = True
        
    return report
