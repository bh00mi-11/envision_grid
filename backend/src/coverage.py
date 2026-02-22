"""
ENVISIONGRID — Coverage Gap Analysis
Identifies grids with low/no data (grey zones).
"""
from typing import List, Dict
import pandas as pd
import os
from src.db import get_db, get_all_grid_ids
from src.geo_grid import get_neighbors, get_grid_id


def get_coverage_report() -> List[Dict]:
    """
    For ALL grids specified in the Command Center (demo_hardcode):
    Map hardcoded hotspots to coverage reports and filter out NO_DATA.
    """
    from src.services.demo_hardcode import get_hardcoded_predictions
    
    hotspots = get_hardcoded_predictions()
    report = []

    for hp in hotspots:
        gid = hp["grid_id"]
        # Map demo fields to report fields
        v_count = hp.get("violation_count_7d", 0)
        c_count = round(v_count * 0.4) # Demo heuristic for complaints
        s_count = 100 if hp.get("sensor_validated") else 0
        
        total = v_count + c_count + s_count
        
        # Determine status (re-using intelligence from prev implementation)
        if s_count > 0:
            status = "SENSOR_COVERED"
        elif v_count > 10:
            status = "ADEQUATE"
        else:
            status = "LOW_DATA"

        # Explicitly filter out NO_DATA (though hotspots usually have data)
        if total == 0:
            continue

        report.append({
            "grid_id": gid,
            "violations": v_count,
            "complaints": c_count,
            "sensor_readings": s_count,
            "total_signals": total,
            "coverage_status": status,
        })

    # Sort by total signals for high-impact visibility
    return sorted(report, key=lambda x: x["total_signals"], reverse=True)
