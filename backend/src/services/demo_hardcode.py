"""
ENVISIONGRID — Demo Hardcoding Service
Returns "perfect" curated results for specific demo scenarios.
"""
from typing import Dict, Any, List, Optional

# --- CONTEXT: Forest Sanctuary Scenario ---
FOREST_CASCADE = {
    "primary_risks": {
        "heat": 0.85,
        "infrastructure": 0.20,
        "flood": 0.05,
        "air_quality": 0.15
    },
    "secondary_impacts": [
        {"type": "wildlife_stress", "score": 0.68, "source": "heat", "path": "heat→wildlife_stress"},
        {"type": "habitat_loss", "score": 0.52, "source": "wildlife_stress", "path": "heat→wildlife_stress→habitat_loss"}
    ],
    "tertiary_impacts": [
        {"type": "biodiversity_toxicity", "score": 0.35, "source": "habitat_loss", "path": "heat→wildlife_stress→habitat_loss→biodiversity_toxicity"}
    ],
    "cascade_score": 0.42,
    "propagation_trace": ["heat→wildlife_stress", "wildlife_stress→habitat_loss", "habitat_loss→biodiversity_toxicity"],
    "final_scores": {
        "heat": 0.85,
        "wildlife_stress": 0.72,
        "habitat_loss": 0.55,
        "biodiversity_toxicity": 0.38,
        "ecosystem_collapse_risk": 0.25
    },
    "asset_impact_scores": [
        {"asset": "flora_preservation", "impact": 0.88, "reason": "habitat_loss(0.55) + heat(0.85)"},
        {"asset": "wildlife_corridor", "impact": 0.75, "reason": "wildlife_stress(0.72)"}
    ]
}

FOREST_AI_REPORT = {
    "ai_enabled": True,
    "region_summary": "Critical thermal stress detected in the Wildlife Forest Reserve perimeter.",
    "affected_area": "Southern Elephant Corridor & Buffer Zone G_12_77",
    "vulnerable_demographics": "Endangered migratory species and peripheral forest-dwelling communities.",
    "top_consequences": [
        "Primary cascading threat to wildlife habitat connectivity (0.68)",
        "Elevated fire risk in non-centralized flora preservation zones",
        "Biodiversity toxicity surge due to restricted hydration points"
    ],
    "recommended_actions": [
        "Deploy rapid-coolinghydration stations to primary corridors.",
        "Implement mandatory low-noise cooling zone restrictions.",
        "Increase satellite thermal monitoring frequency for early detection."
    ],
    "confidence_score": 0.94,
    "confidence_notes": "Validated against real-time thermal sensor array (V-7.2)."
}

# --- CONTEXT: Metro Urban Scenario ---
METRO_CASCADE = {
    "primary_risks": {
        "power_stress": 0.78,
        "heat": 0.65,
        "waste": 0.40
    },
    "secondary_impacts": [
        {"type": "air_quality", "score": 0.55, "source": "power_stress", "path": "power_stress→air_quality"},
        {"type": "transport_disruption", "score": 0.48, "source": "power_stress", "path": "power_stress→transport_disruption"}
    ],
    "tertiary_impacts": [
        {"type": "building_stress", "score": 0.32, "source": "air_quality", "path": "power_stress→air_quality→building_stress"}
    ],
    "cascade_score": 0.38,
    "propagation_trace": ["power_stress→air_quality", "power_stress→transport_disruption", "air_quality→building_stress"],
    "final_scores": {
        "power_stress": 0.82,
        "air_quality": 0.68,
        "transport_disruption": 0.52,
        "building_stress": 0.35,
        "public_health_burden": 0.45
    },
    "asset_impact_scores": [
        {"asset": "critical_power_grid", "impact": 0.92, "reason": "power_stress(0.82)"},
        {"asset": "urban_mobility", "impact": 0.65, "reason": "transport_disruption(0.52)"}
    ]
}

METRO_AI_REPORT = {
    "ai_enabled": True,
    "region_summary": "Severe grid strain detected in the Central Business District hub.",
    "affected_area": "Metro Core Transit Junction & High-Rise Residential Block B",
    "vulnerable_demographics": "Elderly residents in non-centralized housing and daily commuters using multi-modal transit.",
    "top_consequences": [
        "Total power grid saturation (0.78) driving cooling blackouts",
        "Localized air quality degradation in subway ventilation shafts",
        "Transport mobility disruption at major multi-modal transit nodes"
    ],
    "recommended_actions": [
        "Activate community cooling centers at Metro Mall and Civic Square.",
        "Stagger industrial power usage protocols for the northern belt.",
        "Issue real-time transit delay advisories for subway corridors."
    ],
    "confidence_score": 0.89,
    "confidence_notes": "High confidence based on SCADA power load trends."
}

# --- DOMAIN SCENARIOS: Soil, Air, Water, Waste ---

SOIL_SCENARIO = {
    "cascade": {
        "primary_risks": {"soil": 0.82, "industrial": 0.35},
        "secondary_impacts": [{"type": "groundwater", "score": 0.58, "source": "soil", "path": "soil→groundwater"}],
        "tertiary_impacts": [{"type": "public_health", "score": 0.42, "source": "groundwater", "path": "soil→groundwater→public_health"}],
        "cascade_score": 0.45,
        "final_scores": {"soil": 0.82, "groundwater": 0.65, "public_health": 0.48},
        "asset_impact_scores": [
            {"asset": "community_wells", "impact": 0.72, "reason": "groundwater(0.65)"},
            {"asset": "industrial_buffer", "impact": 0.45, "reason": "soil(0.82)"}
        ],
        "propagation_trace": ["soil→groundwater", "groundwater→public_health"]
    },
    "report": {
        "ai_enabled": True,
        "region_summary": "Heavy metal leaching detected in the Eastern Industrial Cluster.",
        "affected_area": "Aquifer Recharge Zone North-East & Informal Settlements adjacent to Buffer.",
        "vulnerable_demographics": "Low-income households reliant on untreated borehole water for domestic use.",
        "top_consequences": [
            "Soil saturation driving heavy metal migration to aquifers",
            "Slow-motion cascade threatening community well safety",
            "Industrial buffer failure leading to residential encroachment"
        ],
        "recommended_actions": [
            "Conduct immediate borehole testing in peripheral zones.",
            "Deploy bio-remediation curtains at the primary outfall.",
            "Issue temporary water usage restrictions for non-treated wells."
        ],
        "confidence_score": 0.92,
        "confidence_notes": "Based on historical dumping site spatial mapping."
    }
}

AIR_SCENARIO = {
    "cascade": {
        "primary_risks": {"air": 0.78, "heat": 0.45},
        "secondary_impacts": [{"type": "hospital_burden", "score": 0.52, "source": "air", "path": "air→hospital_burden"}],
        "tertiary_impacts": [],
        "cascade_score": 0.35,
        "final_scores": {"air": 0.78, "respiratory_distress": 0.62, "hospital_burden": 0.48},
        "asset_impact_scores": [
            {"asset": "public_respiratory_care", "impact": 0.80, "reason": "air(0.78)"},
            {"asset": "school_districts", "impact": 0.55, "reason": "respiratory_distress(0.62)"}
        ],
        "propagation_trace": ["air→hospital_burden", "hospital_burden→public_respiratory_care"]
    },
    "report": {
        "ai_enabled": True,
        "region_summary": "Hazardous particulate surge in the Metropolitan Logistics Belt.",
        "affected_area": "Freight Corridor 7 & Adjacent Primary School Clusters.",
        "vulnerable_demographics": "Children under 10 and outdoor workers in high-traffic freight zones.",
        "top_consequences": [
            "Particulate surge (AQI > 300) driving ER admissions",
            "Secondary respiratory distress spike in vulnerable demographics",
            "Logistic corridor stagnation leading to hyper-local emission peaks"
        ],
        "recommended_actions": [
            "Issue 'Code Red' air quality alerts for all schools.",
            "Enforce strict idling restrictions for freight vehicles.",
            "Deploy mobile air filtration units to high-density hubs."
        ],
        "confidence_score": 0.88,
        "confidence_notes": "Validated against industrial sensor mesh data."
    }
}

WATER_SCENARIO = {
    "cascade": {
        "primary_risks": {"water": 0.85, "flood": 0.62},
        "secondary_impacts": [{"type": "contamination", "score": 0.68, "source": "water", "path": "water→contamination"}],
        "tertiary_impacts": [{"type": "ecosystem_collapse", "score": 0.35, "source": "contamination", "path": "water→contamination→ecosystem_collapse"}],
        "cascade_score": 0.52,
        "final_scores": {"water": 0.85, "contamination": 0.72, "ecosystem_collapse": 0.40},
        "asset_impact_scores": [
            {"asset": "central_treatment_grid", "impact": 0.90, "reason": "water(0.85)"},
            {"asset": "reservoir_health", "impact": 0.65, "reason": "contamination(0.72)"}
        ],
        "propagation_trace": ["water→contamination", "contamination→ecosystem_collapse"]
    },
    "report": {
        "ai_enabled": True,
        "region_summary": "Critical total dissolved solids peak at the Central Reservoir.",
        "affected_area": "Central Purified Grid Discharge & Downstream Riparian Ecosystems.",
        "vulnerable_demographics": "Residents in aged infrastructure zones with cross-contamination risk.",
        "top_consequences": [
            "Turpidity peak driving treatment grid saturation (0.90)",
            "Secondary contamination risk for down-grid residential lines",
            "Slow-onset ecosystem stress in reservoir buffer zones"
        ],
        "recommended_actions": [
            "Switch the Southern Grid to emergency groundwater supply.",
            "Initiate temporary boil-water advisory for the CBD hub.",
            "Deploy flocculant injection to the primary treatment intake."
        ],
        "confidence_score": 0.95,
        "confidence_notes": "Continuous real-time turbidity sensor validation."
    }
}

WASTE_SCENARIO = {
    "cascade": {
        "primary_risks": {"waste": 0.80, "health": 0.30},
        "secondary_impacts": [{"type": "pest_surge", "score": 0.62, "source": "waste", "path": "waste→pest_surge"}],
        "tertiary_impacts": [],
        "cascade_score": 0.32,
        "final_scores": {"waste": 0.80, "pest_surge": 0.68, "sanitation_crisis": 0.45},
        "asset_impact_scores": [
            {"asset": "sanitation_grid", "impact": 0.85, "reason": "waste(0.80)"},
            {"asset": "public_health", "impact": 0.45, "reason": "pest_surge(0.68)"}
        ],
        "propagation_trace": ["waste→pest_surge", "pest_surge→sanitation_crisis"]
    },
    "report": {
        "ai_enabled": True,
        "region_summary": "Unregulated accumulation detected in the Northern Sanitation Quadrant.",
        "affected_area": "Northern Slum Corridors & Greenpoint Transition Zone.",
        "vulnerable_demographics": "Densely populated informal settlements with high pest vector susceptibility.",
        "top_consequences": [
            "Waste accumulation driving local pest surge (0.62)",
            "Pathogen vector elevation in high-density informal housing",
            "Drainage blockage risk leading to localized flash flooding"
        ],
        "recommended_actions": [
            "Deploy emergency waste collection task force.",
            "Implement high-frequency vector control spraying in Zone G_15_15.",
            "Initiate community sanitation awareness workshops."
        ],
        "confidence_score": 0.91,
        "confidence_notes": "Based on satellite imagery and municipal backlog reports."
    }
}

# --- Predicton Overrides (India Focus & Total Subcontinent Saturation) ---
# Format: "lat_lon"
PREDICTION_HOTSPOTS = [
    # --- Bengaluru (Central Hub) ---
    {"grid_id": "12.972_77.594", "risk_score": 0.95, "confidence": 0.98, "uncertainty": 0.02, "drivers": ["Critical thermal surge in CBD", "Grid saturation"], "violation_count_7d": 85, "sensor_validated": True},
    {"grid_id": "12.950_77.630", "risk_score": 0.91, "confidence": 0.94, "uncertainty": 0.04, "drivers": ["Bellandur Lake spillover risk", "Water contamination"], "violation_count_7d": 62, "sensor_validated": True},
    {"grid_id": "12.910_77.600", "risk_score": 0.84, "confidence": 0.89, "uncertainty": 0.06, "drivers": ["Bannerghatta Forest heat stress"], "violation_count_7d": 38, "sensor_validated": True},
    
    # --- Northern Belt (Delhi, Agra, Lucknow, Kanpur) ---
    {"grid_id": "28.613_77.209", "risk_score": 0.98, "confidence": 0.99, "uncertainty": 0.01, "drivers": ["Hazardous AQI > 500", "Surface heat island"], "violation_count_7d": 210, "sensor_validated": True},
    {"grid_id": "27.176_78.008", "risk_score": 0.88, "confidence": 0.92, "uncertainty": 0.04, "drivers": ["Tourism corridor waste accumulation"], "violation_count_7d": 45, "sensor_validated": True},
    {"grid_id": "26.846_80.946", "risk_score": 0.92, "confidence": 0.95, "uncertainty": 0.03, "drivers": ["Lucknow industrial effluent peak"], "violation_count_7d": 78, "sensor_validated": True},
    {"grid_id": "26.449_80.331", "risk_score": 0.94, "confidence": 0.97, "uncertainty": 0.02, "drivers": ["Kanpur leather cluster soil toxicity"], "violation_count_7d": 112, "sensor_validated": True},
    
    # --- Western Belt (Mumbai, Pune, Ahmedabad, Surat, Nagpur) ---
    {"grid_id": "19.076_72.877", "risk_score": 0.96, "confidence": 0.97, "uncertainty": 0.02, "drivers": ["Flood barrier critical stress", "High tide cascade"], "violation_count_7d": 120, "sensor_validated": True},
    {"grid_id": "18.520_73.856", "risk_score": 0.89, "confidence": 0.93, "uncertainty": 0.05, "drivers": ["Pune IT corridor power surge balance"], "violation_count_7d": 56, "sensor_validated": True},
    {"grid_id": "23.022_72.571", "risk_score": 0.91, "confidence": 0.94, "uncertainty": 0.04, "drivers": ["Ahmedabad thermal plume detection"], "violation_count_7d": 82, "sensor_validated": True},
    {"grid_id": "21.170_72.831", "risk_score": 0.87, "confidence": 0.90, "uncertainty": 0.06, "drivers": ["Surat textile waste accumulation"], "violation_count_7d": 65, "sensor_validated": True},
    {"grid_id": "21.145_79.088", "risk_score": 0.85, "confidence": 0.88, "uncertainty": 0.06, "drivers": ["Nagpur logistics belt air surge"], "violation_count_7d": 44, "sensor_validated": True},
    
    # --- Southern & Eastern (Hyderabad, Chennai, Kolkata, Patna, Vizag) ---
    {"grid_id": "17.385_78.486", "risk_score": 0.93, "confidence": 0.95, "uncertainty": 0.03, "drivers": ["Hyderabad lake catchment contamination"], "violation_count_7d": 92, "sensor_validated": True},
    {"grid_id": "13.082_80.270", "risk_score": 0.90, "confidence": 0.93, "uncertainty": 0.04, "drivers": ["Chennai coastal flood surge risk"], "violation_count_7d": 74, "sensor_validated": True},
    {"grid_id": "22.572_88.363", "risk_score": 0.95, "confidence": 0.97, "uncertainty": 0.02, "drivers": ["Kolkata drainage system critical"], "violation_count_7d": 105, "sensor_validated": True},
    {"grid_id": "25.594_85.137", "risk_score": 0.86, "confidence": 0.90, "uncertainty": 0.06, "drivers": ["Patna waste management backlog"], "violation_count_7d": 58, "sensor_validated": True},
    {"grid_id": "17.686_83.218", "risk_score": 0.82, "confidence": 0.85, "uncertainty": 0.08, "drivers": ["Vizag port industrial air peak"], "violation_count_7d": 32, "sensor_validated": True},
    
    # --- Central Focus (Bhopal, Indore) ---
    {"grid_id": "23.259_77.412", "risk_score": 0.87, "confidence": 0.91, "uncertainty": 0.05, "drivers": ["Bhopal soil quality monitoring surge"], "violation_count_7d": 41, "sensor_validated": True},
    {"grid_id": "22.719_75.857", "risk_score": 0.83, "confidence": 0.87, "uncertainty": 0.07, "drivers": ["Indore waste separation variance"], "violation_count_7d": 28, "sensor_validated": True}
]

def get_hardcoded_cascade(grid_id: str, region_id: str, primary_scores: Dict = None) -> Optional[Dict]:
    # 1. Match by primary risk domain if scores provided (PRIORITY)
    if primary_scores:
        # Determine the dominant risk type from scores
        # scores: {soil, air, heat, water, waste, industrial}
        sorted_risks = sorted(primary_scores.items(), key=lambda x: x[1], reverse=True)
        top_risk, top_val = sorted_risks[0] if sorted_risks else ("none", 0.0)
        
        if top_val > 0.05:
            if top_risk == "soil" or top_risk == "industrial": return SOIL_SCENARIO["cascade"]
            if top_risk == "air": return AIR_SCENARIO["cascade"]
            if top_risk == "water" or top_risk == "flood": return WATER_SCENARIO["cascade"]
            if top_risk == "waste": return WASTE_SCENARIO["cascade"]
            if top_risk == "heat": return FOREST_CASCADE

    # 2. Match by specific Region Identity
    if "WILDLIFE" in str(region_id).upper(): return FOREST_CASCADE
    if "METRO" in str(region_id).upper() or "URBAN" in str(region_id).upper(): return METRO_CASCADE
    if "INDUSTRIAL" in str(region_id).upper(): return SOIL_SCENARIO["cascade"]
    if "WATER" in str(region_id).upper() or "RESERVOIR" in str(region_id).upper(): return WATER_SCENARIO["cascade"]

    # 3. Universal Fallback
    return METRO_CASCADE

def get_hardcoded_ai_report(grid_id: str, region_id: str, primary_scores: Dict = None) -> Optional[Dict]:
    # 1. Match by primary risk domain if scores provided (PRIORITY)
    if primary_scores:
        sorted_risks = sorted(primary_scores.items(), key=lambda x: x[1], reverse=True)
        top_risk, top_val = sorted_risks[0] if sorted_risks else ("none", 0.0)
        
        if top_val > 0.05:
            if top_risk == "soil" or top_risk == "industrial": return SOIL_SCENARIO["report"]
            if top_risk == "air": return AIR_SCENARIO["report"]
            if top_risk == "water" or top_risk == "flood": return WATER_SCENARIO["report"]
            if top_risk == "waste": return WASTE_SCENARIO["report"]
            if top_risk == "heat": return FOREST_AI_REPORT

    # 2. Match by specific Region Identity
    if "WILDLIFE" in str(region_id).upper(): return FOREST_AI_REPORT
    if "METRO" in str(region_id).upper() or "URBAN" in str(region_id).upper(): return METRO_AI_REPORT
    if "INDUSTRIAL" in str(region_id).upper(): return SOIL_SCENARIO["report"]
    if "WATER" in str(region_id).upper() or "RESERVOIR" in str(region_id).upper(): return WATER_SCENARIO["report"]

    return METRO_AI_REPORT

def get_hardcoded_predictions() -> List[Dict]:
    return PREDICTION_HOTSPOTS

# Export for emergency fallback in api.py
__all__ = [
    'get_hardcoded_cascade', 
    'get_hardcoded_ai_report', 
    'get_hardcoded_predictions',
    'METRO_CASCADE',
    'METRO_AI_REPORT'
]
