import requests
import time

API_BASE = "http://127.0.0.1:8000"

def verify_history():
    print("Verifying Risk History Tracking...")
    
    # 1. Pick a sample grid from hotspots
    try:
        hotspots = requests.get(f"{API_BASE}/hotspots").json()
        if not hotspots:
            print("No hotspots found to test.")
            return
        
        target_gid = hotspots[0]['grid_id']
        print(f"Testing History for Grid: {target_gid}")

        # 2. Fetch history
        resp = requests.get(f"{API_BASE}/risk/history/{target_gid}")
        if resp.status_code != 200:
            print(f"FAILED: Status {resp.status_code}")
            return
            
        history = resp.json()
        print(f"Retrieved {len(history)} historical data points.")

        if len(history) > 0:
            print("SUCCESS: History list is populated.")
            # Check fields
            first = history[0]
            if all(k in first for k in ['risk_score', 'timestamp']):
                print("SUCCESS: History items contain required metrics.")
            else:
                print("FAILED: Missing fields in history item.")
        else:
            print("NOTE: History empty (expected if no prior runs were saved to DB for this gid).")

    except Exception as e:
        print(f"ERROR: {e}")

if __name__ == "__main__":
    verify_history()
