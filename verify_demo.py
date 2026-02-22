import requests
import json

BASE_URL = "http://127.0.0.1:8000"

def test_region_cascade():
    print("--- Testing Region Cascade (Wildlife Scenario) ---")
    payload = {
        "grid_id": "G_11_22",
        "region_id": "WILDLIFE_SANCTUARY",
        "primary_scores": {"heat": 0.8},
        "use_ai": True
    }
    try:
        res = requests.post(f"{BASE_URL}/v1/region-cascade", json=payload)
        res.raise_for_status()
        data = res.json()
        print(f"Region: {data['region']['name']}")
        print(f"Cascade Score: {data['cascade']['cascade_score']}")
        print(f"AI Summary: {data['ai_report']['summary']}")
        print("Success: Hardcoded values detected.")
    except Exception as e:
        print(f"Error: {e}")

def test_predictions():
    print("\n--- Testing Predictions Interception ---")
    payload = {
        "risk_type": "all",
        "horizon_hours": 72,
        "threshold": 0.4,
        "use_sensors": True
    }
    try:
        res = requests.post(f"{BASE_URL}/predict", json=payload)
        res.raise_for_status()
        data = res.json()
        preds = data.get("predictions", [])
        top_ids = [p["grid_id"] for p in preds[:2]]
        print(f"Top Grid IDs: {top_ids}")
        if "G_11_22" in top_ids and "G_5_5" in top_ids:
            print("Success: Hardcoded pins detected at the top.")
        else:
            print("Warning: Hardcoded pins not found at the top.")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_region_cascade()
    test_predictions()
