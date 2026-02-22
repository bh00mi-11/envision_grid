import requests

API_BASE = "http://127.0.0.1:8000"

def verify_cc_coverage():
    print("Verifying Command Center Coverage Analysis...")
    
    try:
        resp = requests.get(f"{API_BASE}/coverage")
        if resp.status_code != 200:
            print(f"FAILED: API Status {resp.status_code}")
            return
        
        data = resp.json()
        report_count = len(data)
        print(f"API Report: {report_count} active zones returned.")
        
        # Check for NO_DATA
        no_data = [g for g in data if g['coverage_status'] == 'NO_DATA']
        if len(no_data) == 0:
            print("SUCCESS: Zero 'NO_DATA' zones found.")
        else:
            print(f"FAILED: Found {len(no_data)} 'NO_DATA' zones.")
            
        # Check if they match hotspots (should be ~19 hotspots)
        if report_count > 0 and report_count <= 25:
            print(f"SUCCESS: Report size ({report_count}) matches expected demo hotspot density.")
        else:
            print(f"WARNING: Unexpected report size ({report_count}).")

    except Exception as e:
        print(f"ERROR: {e}")

if __name__ == "__main__":
    verify_cc_coverage()
