import requests
import json

API_BASE = "http://127.0.0.1:8000"

test_cases = [
    {
        "name": "Wildlife Sanctuary (Bandipur)",
        "lat": 12.92,
        "lon": 77.59,
        "expected_title": "獅 Bandipur Sanctuary 〞 Wildlife Context"
    },
    {
        "name": "Urban Core (Mumbai)",
        "lat": 19.08,
        "lon": 72.88,
        "expected_title": "🏙 Mumbai Central 〞 Urban/Buildings Context"
    },
    {
        "name": "Agri Belt (Delhi NCR)",
        "lat": 28.61,
        "lon": 77.23,
        "expected_title": "🌾 Delhi NCR/Haryana 〞 Agricultural context"
    },
    {
        "name": "Coastal Belt (Goa)",
        "lat": 15.42,
        "lon": 73.98,
        "expected_title": "🌊 Goa/Konkan 〞 Coastal Belt Context"
    }
]

def verify():
    print("Starting verification of Indian scenarios...")
    for tc in test_cases:
        print(f"\nTesting {tc['name']} at {tc['lat']}, {tc['lon']}...")
        payload = {
            "lat": tc['lat'],
            "lon": tc['lon'],
            "horizon_hours": 24,
            "risk_type": "heat",
            "overrides": {}
        }
        try:
            resp = requests.post(f"{API_BASE}/predict/single", json=payload)
            if resp.status_code != 200:
                print(f"FAILED: Status {resp.status_code}")
                continue
            
            data = resp.json()
            scenario = data.get("scenario")
            if scenario:
                print(f"SUCCESS: Detected scenario '{scenario['title']}'")
                if tc['expected_title'] in scenario['title']:
                    print("Title match confirmed.")
                else:
                    print(f"Title MISMATCH (Expected: {tc['expected_title']})")
                
                # Check for cascading risks
                cascade = data.get("cascade_full")
                if cascade and cascade.get("secondary_impacts"):
                    print(f"Cascading Risks detected: {len(cascade['secondary_impacts'])} secondary impacts.")
                else:
                    print("WARNING: No cascading risks found.")
            else:
                print("FAILED: No scenario detected.")
        except Exception as e:
            print(f"ERROR: {e}")

if __name__ == "__main__":
    verify()
