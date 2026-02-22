import requests
import json

URL = "http://127.0.0.1:8000/v1/region-cascade"
payload = {
    "grid_id": "40.71_-74.01",
    "region_id": "SOUTH_WILDLIFE",
    "primary_scores": {"flood": 0.8},
    "use_ai": True
}

try:
    print(f"Testing {URL}...")
    resp = requests.post(URL, json=payload, timeout=30)
    print(f"Status: {resp.status_code}")
    if resp.status_code == 200:
        data = resp.json()
        print("Success! Region:", data["region"]["name"])
        print("Asset impacts found:", len(data["cascade"]["asset_impact_scores"]))
        print("AI Enabled:", data["ai_report"]["ai_enabled"])
    else:
        print("Error:", resp.text)
except Exception as e:
    print("Failed to connect:", e)
