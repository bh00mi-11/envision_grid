import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import os

# Create directory
os.makedirs('sample_data/meaningful', exist_ok=True)

# ── 1. VIOLATIONS ──
# Scenarios:
# - South Wildlife: Illegal burning (triggers Heat/AQI)
# - Metro Urban: Industrial emissions (triggers AQI/Health)
# - Coastal: Dumping (triggers Water/Waste)

violations = [
    # South Wildlife - Illegal burning in forest zone (40.71, -74.01)
    {
        "violation_id": "V-WILD-001",
        "timestamp": (datetime.utcnow() - timedelta(days=1)).isoformat(),
        "lat": 40.71, "lon": -74.01,
        "location_name": "South Wildlife Forest Reserve",
        "violation_type": "illegal_burning_brush",
        "severity": 8,
        "source": "Aerial_Patrol"
    },
    {
        "violation_id": "V-WILD-002",
        "timestamp": (datetime.utcnow() - timedelta(hours=6)).isoformat(),
        "lat": 40.712, "lon": -74.012,
        "location_name": "Wildlife Sanctuary Perimeter",
        "violation_type": "prohibited_campfire",
        "severity": 9,
        "source": "Citizen_Report"
    },
    # Metro Urban core (40.75, -73.98)
    {
        "violation_id": "V-URBAN-001",
        "timestamp": (datetime.utcnow() - timedelta(days=2)).isoformat(),
        "lat": 40.75, "lon": -73.98,
        "location_name": "Metropolitan Central District",
        "violation_type": "industrial_exhaust_violation",
        "severity": 7,
        "source": "EPA_Sensor_Audit"
    },
    # Industrial Belt (40.70, -74.05)
    {
        "violation_id": "V-IND-001",
        "timestamp": (datetime.utcnow() - timedelta(hours=12)).isoformat(),
        "lat": 40.70, "lon": -74.05,
        "location_name": "Eastern Industrial Cluster",
        "violation_type": "chemical_spill_unreported",
        "severity": 10,
        "source": "Onsite_Inspection"
    }
]

pd.DataFrame(violations).to_csv('sample_data/meaningful/violations.csv', index=False)

# ── 2. COMPLAINTS ──
complaints = [
    {
        "complaint_id": "C-WILD-001",
        "timestamp": (datetime.utcnow() - timedelta(hours=2)).isoformat(),
        "lat": 40.71, "lon": -74.01,
        "location_name": "Forest Lookout Point",
        "complaint_type": "thick_black_smoke",
        "intensity": 5
    },
    {
        "complaint_id": "C-URBAN-001",
        "timestamp": (datetime.utcnow() - timedelta(hours=1)).isoformat(),
        "lat": 40.75, "lon": -73.98,
        "location_name": "Downtown High-Rise Plaza",
        "complaint_type": "chemical_odor_nuisance",
        "intensity": 4
    }
]

pd.DataFrame(complaints).to_csv('sample_data/meaningful/complaints.csv', index=False)

# ── 3. SENSORS ──
sensors = []
# Grid 40.71_-74.01 (Forest) - Spike in AQI
for i in range(24):
    ts = (datetime.utcnow() - timedelta(hours=i)).isoformat()
    aqi = 180 + np.random.randint(-10, 10) if i < 12 else 45 + np.random.randint(-5, 5)
    sensors.append({
        "sensor_id": f"S-FOR-{i}",
        "timestamp": ts,
        "lat": 40.71, "lon": -74.01,
        "grid_id": "40.71_-74.01",
        "sensor_name": f"Air Quality Monitor - Station {i}",
        "aqi": aqi
    })

pd.DataFrame(sensors).to_csv('sample_data/meaningful/sensors.csv', index=False)

print("Meaningful datasets generated in sample_data/meaningful/")
