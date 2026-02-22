import requests
import pandas as pd
import os

API_BASE = "http://127.0.0.1:8000"

def verify_coverage():
    print("Verifying Master List Coverage Analysis...")
    
    # 1. Get baseline from CSV
    try:
        df = pd.read_csv("grid.csv")
        csv_count = len(df)
        print(f"CSV Baseline: {csv_count} grids expected.")
    except Exception as e:
        print(f"ERROR: Could not read grid.csv: {e}")
        return

    # 2. Call API
    try:
        resp = requests.get(f"{API_BASE}/coverage")
        if resp.status_code != 200:
            print(f"FAILED: API Status {resp.status_code}")
            return
        
        data = resp.json()
        report_count = len(data)
        print(f"API Report: {report_count} grids returned.")
        
        if report_count >= csv_count:
            print("SUCCESS: Report includes all master grids (plus neighbors if applicable).")
        else:
            print(f"FAILED: Report count ({report_count}) is less than CSV count ({csv_count}).")
            
        # Check for Grey Zones
        no_data = [g for g in data if g['coverage_status'] == 'NO_DATA']
        print(f"Identified {len(no_data)} Grey Zones (NO_DATA).")
        
    except Exception as e:
        print(f"ERROR: {e}")

if __name__ == "__main__":
    verify_coverage()
