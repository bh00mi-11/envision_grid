"""
ENVISIONGRID — Demo Scenarios (Hardcoded)
Deterministic, GPU-free, presentation-ready scenarios for the Cascading Risk Engine.
Each scenario provides consistent inputs and expected outputs for judge demos.
"""
from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional


@dataclass
class DemoScenario:
    scenario_id: str
    title: str
    region_id: str
    grid_id: str
    primary_scores: Dict[str, float]
    input_story: Dict[str, Any]
    expected_domino_chain: List[str]
    expected_assets: List[str]


# ═══════════════════════════════════════════════════════════════════════
# 10 HARDCODED SCENARIOS
# ═══════════════════════════════════════════════════════════════════════

DEMO_SCENARIOS: List[DemoScenario] = [

    # ── 1 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="SOUTH_WILDLIFE_HEATWAVE",
        title="🦁 South Wildlife Sanctuary — Extreme Heatwave",
        region_id="SOUTH_WILDLIFE",
        grid_id="G_12.92_77.59",
        primary_scores={
            "heat": 0.88,
            "air_quality": 0.45,
            "flood": 0.05,
            "industrial": 0.10,
            "waste": 0.08,
        },
        input_story={
            "complaints_summary": "47 citizen reports of animal distress near Bandipur corridor. 12 water-hole drying complaints in 72h.",
            "violations_summary": "3 forest-fire near-miss incidents. 1 illegal encroachment flagged by drone survey.",
            "sensors_summary": "IoT temp sensors: 44.2°C peak (+6°C above 30-day avg). Humidity at 18% — critical dryness.",
            "why_this_matters": "Protected wildlife zone with 23 endangered species. Heat cascades into water stress, habitat fragmentation, and tourism revenue loss.",
        },
        expected_domino_chain=[
            "heat → wildlife_stress → habitat_loss",
            "heat → power_stress → air_quality",
            "heat → air_quality → vector_health",
            "air_quality → crop_stress (spillover to adjacent farmland)",
        ],
        expected_assets=[
            "wildlife", "habitat", "biodiversity", "water_resources",
            "tourism_assets", "forest_cover", "infrastructure",
        ],
    ),

    # ── 2 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="METRO_HEAT_POWER_AQI",
        title="🏙️ Metro Central — Heat-Power-AQI Triple Cascade",
        region_id="METRO_DENSE_URBAN",
        grid_id="G_19.08_72.88",
        primary_scores={
            "heat": 0.82,
            "air_quality": 0.55,
            "flood": 0.10,
            "industrial": 0.20,
            "waste": 0.15,
        },
        input_story={
            "complaints_summary": "312 heat distress calls to BMC helpline. 89 AQI complaints from Andheri-Goregaon belt.",
            "violations_summary": "6 construction-dust violations. 2 DG-set emission violations during power outage.",
            "sensors_summary": "AQI: 287 (Severe). Grid load: 94% capacity. 3 transformer trip events in 48h.",
            "why_this_matters": "14 million population density zone. Power failure triggers AC shutdown → indoor heat burden → hospital surge.",
        },
        expected_domino_chain=[
            "heat → power_stress → transport_disruption",
            "heat → building_stress → indoor_health_burden",
            "heat → air_quality → vector_health",
            "power_stress → air_quality (backup DG sets)",
        ],
        expected_assets=[
            "buildings", "transport_network", "power_grid",
            "public_health", "parks", "water_supply",
        ],
    ),

    # ── 3 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="COASTAL_FLOOD_SALINITY",
        title="🌊 Coastal Zone — Flood-Salinity-Port Disruption",
        region_id="COASTAL",
        grid_id="G_15.42_73.98",
        primary_scores={
            "flood": 0.90,
            "heat": 0.15,
            "air_quality": 0.12,
            "industrial": 0.25,
            "waste": 0.20,
        },
        input_story={
            "complaints_summary": "189 waterlogging complaints in coastal wards. 34 fishing community distress reports.",
            "violations_summary": "4 mangrove-clearing violations. 2 illegal sand mining reports near estuary.",
            "sensors_summary": "Tide gauge: +1.8m above mean. Salinity sensor: 28 ppt (3x normal). Rainfall: 180mm in 24h.",
            "why_this_matters": "Major port handles 40% of state cargo. Salinity intrusion threatens freshwater aquifers serving 2M people.",
        },
        expected_domino_chain=[
            "flood → coastal_ecosystem_risk → biodiversity_toxicity",
            "flood → salinity_intrusion → water_stagnation",
            "flood → port_disruption → transport_disruption",
            "flood → infrastructure → road_blockage",
        ],
        expected_assets=[
            "port_infrastructure", "marine_ecosystem", "tourism_assets",
            "residential", "agriculture", "water_resources", "fishing_livelihood",
        ],
    ),

    # ── 4 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="AGRI_HEAT_CROP_WATER",
        title="🌾 Agricultural Belt — Heat-Crop-Water Crisis",
        region_id="AGRICULTURAL",
        grid_id="G_28.61_77.23",
        primary_scores={
            "heat": 0.78,
            "air_quality": 0.40,
            "flood": 0.05,
            "industrial": 0.08,
            "waste": 0.06,
        },
        input_story={
            "complaints_summary": "156 farmer distress calls. 67 irrigation failure reports. 23 livestock heat-stress complaints.",
            "violations_summary": "8 bore-well over-extraction violations. 2 pesticide misuse reports.",
            "sensors_summary": "Soil moisture: 12% (critical). Canal flow: 30% of normal. Ground temp: 52°C surface.",
            "why_this_matters": "Feeds 8M people. Yield loss of 15% projected if irrigation not restored in 5 days.",
        },
        expected_domino_chain=[
            "heat → crop_stress → yield_loss",
            "heat → water_demand_spike",
            "air_quality → crop_stress (secondary)",
            "crop_stress → yield_loss → economic distress",
        ],
        expected_assets=[
            "crops", "water_supply", "livestock", "soil_health",
            "infrastructure", "rural_livelihood", "food_security",
        ],
    ),

    # ── 5 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="HILL_LANDSLIDE_BLOCKAGE",
        title="⛰️ Western Highlands — Landslide-Road Blockage Chain",
        region_id="HILL_LANDSLIDE_PRONE",
        grid_id="G_30.32_78.03",
        primary_scores={
            "flood": 0.85,
            "heat": 0.10,
            "air_quality": 0.08,
            "industrial": 0.05,
            "waste": 0.12,
        },
        input_story={
            "complaints_summary": "92 road blockage reports on NH-58. 45 stranded tourist complaints. 18 village isolation alerts.",
            "violations_summary": "5 illegal hillside construction. 3 deforestation for road widening.",
            "sensors_summary": "Rainfall: 320mm in 48h. Soil saturation: 96%. Inclinometer: 4.2° tilt (danger threshold: 3°).",
            "why_this_matters": "Only road to 12 villages. 3,400 tourists stranded. Military rescue route compromised.",
        },
        expected_domino_chain=[
            "flood → landslide_trigger → road_blockage",
            "road_blockage → transport_disruption",
            "infrastructure → road_blockage (compounding)",
            "flood → water_stagnation → vector_health",
        ],
        expected_assets=[
            "road_connectivity", "residential_safety", "forest_cover",
            "tourism", "power_lines", "rescue_routes", "water_supply",
        ],
    ),

    # ── 6 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="INDUSTRIAL_LEAK_AQI",
        title="🏭 Industrial Belt — Chemical Leak → AQI → Health Crisis",
        region_id="INDUSTRIAL_BELT",
        grid_id="G_22.57_88.36",
        primary_scores={
            "industrial": 0.92,
            "air_quality": 0.65,
            "heat": 0.30,
            "flood": 0.08,
            "waste": 0.45,
        },
        input_story={
            "complaints_summary": "234 respiratory distress calls in 6h radius. 78 eye-irritation reports from school zone.",
            "violations_summary": "1 confirmed SO₂ leak from Unit 7. 4 waste-discharge violations this week.",
            "sensors_summary": "AQI: 412 (Hazardous). SO₂: 380 µg/m³ (8x safe limit). Wind: NW 12km/h toward residential.",
            "why_this_matters": "45 factories in 5km radius. School zone 800m downwind. Hospital ICU at 89% capacity already.",
        },
        expected_domino_chain=[
            "industrial → air_quality → vector_health",
            "industrial → biodiversity_toxicity",
            "waste → water_stagnation → vector_health",
            "air_quality → indoor_health_burden",
        ],
        expected_assets=[
            "worker_health", "local_environment", "factory_assets",
            "supply_chain", "power_grid", "residential_safety", "schools",
        ],
    ),

    # ── 7 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="URBAN_FLOOD_TRAFFIC",
        title="🚗 Urban Flood — Traffic Gridlock + Emergency Delays",
        region_id="METRO_DENSE_URBAN",
        grid_id="G_12.97_77.59",
        primary_scores={
            "flood": 0.75,
            "heat": 0.20,
            "air_quality": 0.30,
            "industrial": 0.10,
            "waste": 0.25,
        },
        input_story={
            "complaints_summary": "410 waterlogging calls. 156 vehicle-stranded reports. 23 ambulance-delay complaints.",
            "violations_summary": "12 stormwater-drain blockage violations. 3 illegal basement constructions blocking flow.",
            "sensors_summary": "Water level: 1.2m on arterial road. Traffic speed: 4 km/h avg (normal: 35). Drain overflow: 8 of 12 nodes.",
            "why_this_matters": "3 major hospitals in flood zone. Average ambulance response time: 45 min (normal: 8 min).",
        },
        expected_domino_chain=[
            "flood → transport_disruption",
            "flood → infrastructure → power_stress",
            "flood → water_stagnation → vector_health",
            "waste → water_stagnation (blocked drains)",
        ],
        expected_assets=[
            "transport_network", "buildings", "power_grid",
            "public_health", "parks", "emergency_services",
        ],
    ),

    # ── 8 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="RIVER_DELTA_DISEASE",
        title="🦟 River Delta — Flood-Stagnation-Disease Vector",
        region_id="COASTAL",
        grid_id="G_21.17_72.83",
        primary_scores={
            "flood": 0.60,
            "heat": 0.35,
            "air_quality": 0.20,
            "industrial": 0.15,
            "waste": 0.40,
        },
        input_story={
            "complaints_summary": "178 mosquito-breeding complaints. 89 dengue-like fever reports in 7 days. 34 open-drain sewage complaints.",
            "violations_summary": "3 sewage treatment plant non-compliance. 2 illegal waste disposal near riverbank.",
            "sensors_summary": "Stagnant water area: 2.4 km² (satellite). Mosquito trap density: 340/trap (5x threshold). Water pH: 5.2.",
            "why_this_matters": "Delta region with 1.2M population. Dengue cases doubled week-over-week. Children under 5 most vulnerable.",
        },
        expected_domino_chain=[
            "flood → water_stagnation → vector_health",
            "waste → water_stagnation → vector_health",
            "heat → air_quality → vector_health (compounding)",
            "water_stagnation → coastal_ecosystem_risk",
        ],
        expected_assets=[
            "public_health", "marine_ecosystem", "residential",
            "tourism_assets", "agriculture", "water_resources",
        ],
    ),

    # ── 9 ──────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="DESERT_HEAT_EXTREME",
        title="🔥 Desert Region — Extreme Heat Emergency",
        region_id="AGRICULTURAL",
        grid_id="G_26.92_70.90",
        primary_scores={
            "heat": 0.95,
            "air_quality": 0.35,
            "flood": 0.02,
            "industrial": 0.12,
            "waste": 0.08,
        },
        input_story={
            "complaints_summary": "289 heat-stroke emergency calls. 134 water-shortage complaints. 56 livestock death reports.",
            "violations_summary": "2 tanker diversion violations. 1 illegal groundwater extraction.",
            "sensors_summary": "Air temp: 49.8°C. Ground surface: 62°C. Wind: hot dry 25 km/h. Water table: -8m (emergency level).",
            "why_this_matters": "Nomadic communities with no AC access. Nearest hospital: 45 km. Cattle mortality rate: 12% this week.",
        },
        expected_domino_chain=[
            "heat → power_stress → air_quality",
            "heat → crop_stress → yield_loss",
            "heat → water_demand_spike",
            "power_stress → transport_disruption",
        ],
        expected_assets=[
            "crops", "water_supply", "livestock", "soil_health",
            "infrastructure", "public_health", "rural_livelihood",
        ],
    ),

    # ── 10 ─────────────────────────────────────────────────────────────
    DemoScenario(
        scenario_id="MIXED_RISK_CHAIN_REACTION",
        title="💥 Mixed Risk — Multi-Path Domino Chain Reaction",
        region_id="METRO_DENSE_URBAN",
        grid_id="G_13.08_80.27",
        primary_scores={
            "flood": 0.55,
            "heat": 0.60,
            "air_quality": 0.50,
            "industrial": 0.45,
            "waste": 0.40,
        },
        input_story={
            "complaints_summary": "567 mixed complaints: waterlogging (210), heat distress (189), air quality (168). Multi-hazard event.",
            "violations_summary": "14 violations across 4 categories. 3 factory emissions during flood-related power outage.",
            "sensors_summary": "AQI: 245. Temp: 42°C. Water level: 0.8m in low areas. Power grid: rolling blackouts in 3 wards.",
            "why_this_matters": "Simultaneous multi-hazard event. Each risk amplifies the others. Emergency services overwhelmed across all departments.",
        },
        expected_domino_chain=[
            "flood → water_stagnation → vector_health",
            "heat → power_stress → air_quality",
            "industrial → air_quality → vector_health",
            "flood → transport_disruption",
            "heat → building_stress → indoor_health_burden",
        ],
        expected_assets=[
            "buildings", "transport_network", "power_grid",
            "public_health", "parks", "water_supply", "emergency_services",
        ],
    ),
]


# ═══════════════════════════════════════════════════════════════════════
# PUBLIC API
# ═══════════════════════════════════════════════════════════════════════

_SCENARIO_MAP = {s.scenario_id: s for s in DEMO_SCENARIOS}


def list_scenarios() -> List[Dict[str, str]]:
    """Return a summary list of available scenarios (no heavy data)."""
    return [
        {
            "scenario_id": s.scenario_id,
            "title": s.title,
            "region_id": s.region_id,
            "grid_id": s.grid_id,
        }
        for s in DEMO_SCENARIOS
    ]


def get_scenario(scenario_id: str) -> Optional[DemoScenario]:
    """Look up a scenario by ID. Returns None if not found."""
    return _SCENARIO_MAP.get(scenario_id)


def scenario_to_dict(s: DemoScenario) -> Dict[str, Any]:
    """Serialize a DemoScenario to a plain dict for JSON responses."""
    return {
        "scenario_id": s.scenario_id,
        "title": s.title,
        "region_id": s.region_id,
        "grid_id": s.grid_id,
        "primary_scores": s.primary_scores,
        "input_story": s.input_story,
        "expected_domino_chain": s.expected_domino_chain,
        "expected_assets": s.expected_assets,
    }
