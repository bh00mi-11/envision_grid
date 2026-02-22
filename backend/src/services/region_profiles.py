from dataclasses import dataclass, field
from typing import List, Dict, Tuple

@dataclass
class RegionProfile:
    region_id: str
    name: str
    tags: List[str]
    modifiers: Dict[str, float]
    extra_edges: List[Tuple[str, str, float]]
    asset_weights: Dict[str, float]

PRESET_PROFILES = [
    RegionProfile(
        region_id="SOUTH_WILDLIFE",
        name="South Wildlife Sanctuary",
        tags=["wildlife", "forest", "rural", "protected"],
        modifiers={"wildlife": 1.5, "habitat": 1.4, "buildings": 0.5},
        extra_edges=[
            ("heat", "wildlife_stress", 0.7),
            ("flood", "habitat_loss", 0.65),
            ("industrial", "biodiversity_toxicity", 0.8),
            ("wildlife_stress", "habitat_loss", 0.5),
        ],
        asset_weights={
            "wildlife": 0.9,
            "habitat": 0.8,
            "biodiversity": 0.7,
            "water_resources": 0.5,
            "infrastructure": 0.2
        }
    ),
    RegionProfile(
        region_id="METRO_DENSE_URBAN",
        name="Metropolitan Central District",
        tags=["urban", "dense", "commercial", "high-rise"],
        modifiers={"buildings": 1.4, "power": 1.3, "health": 1.2},
        extra_edges=[
            ("heat", "building_stress", 0.6),
            ("heat", "power_stress", 0.75),
            ("heat", "indoor_health_burden", 0.7),
            ("flood", "transport_disruption", 0.85),
            ("power_stress", "transport_disruption", 0.5),
        ],
        asset_weights={
            "buildings": 0.85,
            "transport_network": 0.9,
            "power_grid": 0.8,
            "public_health": 0.75,
            "parks": 0.3
        }
    ),
    RegionProfile(
        region_id="COASTAL",
        name="Coastal Economic Zone",
        tags=["coastal", "port", "marine", "tourism"],
        modifiers={"marine": 1.4, "port": 1.3, "flooding": 1.5},
        extra_edges=[
            ("flood", "coastal_ecosystem_risk", 0.8),
            ("flood", "salinity_intrusion", 0.7),
            ("flood", "port_disruption", 0.75),
            ("infrastructure", "port_disruption", 0.6),
        ],
        asset_weights={
            "port_infrastructure": 0.95,
            "marine_ecosystem": 0.85,
            "tourism_assets": 0.7,
            "residential": 0.6,
            "agriculture": 0.2
        }
    ),
    RegionProfile(
        region_id="AGRICULTURAL",
        name="Northern Grain Belt",
        tags=["agriculture", "rural", "irrigation", "crops"],
        modifiers={"crops": 1.5, "water_demand": 1.4, "soil": 1.2},
        extra_edges=[
            ("heat", "crop_stress", 0.85),
            ("air_quality", "crop_stress", 0.6),
            ("crop_stress", "yield_loss", 0.75),
            ("heat", "water_demand_spike", 0.8),
        ],
        asset_weights={
            "crops": 0.95,
            "water_supply": 0.9,
            "livestock": 0.7,
            "soil_health": 0.8,
            "infrastructure": 0.3
        }
    ),
    RegionProfile(
        region_id="HILL_LANDSLIDE_PRONE",
        name="Western Highlands",
        tags=["uphill", "terrain", "high-rainfall", "vulnerable"],
        modifiers={"terrain_stability": 1.6, "roads": 1.3},
        extra_edges=[
            ("flood", "landslide_trigger", 0.9),
            ("landslide_trigger", "road_blockage", 0.85),
            ("infrastructure", "road_blockage", 0.5),
        ],
        asset_weights={
            "road_connectivity": 0.9,
            "residential_safety": 0.85,
            "forest_cover": 0.7,
            "tourism": 0.5,
            "power_lines": 0.6
        }
    ),
    RegionProfile(
        region_id="INDUSTRIAL_BELT",
        name="Eastern Industrial Cluster",
        tags=["industrial", "manufacturing", "logistics"],
        modifiers={"pollution": 1.4, "hazardous": 1.5, "workers": 1.2},
        extra_edges=[
            ("industrial", "air_quality", 0.85),
            ("waste", "water_stagnation", 0.7),
            ("industrial", "biodiversity_toxicity", 0.65),
            ("air_quality", "indoor_health_burden", 0.75),
        ],
        asset_weights={
            "factory_assets": 0.85,
            "worker_health": 0.9,
            "local_environment": 0.8,
            "supply_chain": 0.7,
            "power_grid": 0.6
        }
    )
]

def list_profiles() -> List[RegionProfile]:
    return PRESET_PROFILES

def get_profile(region_id: str) -> RegionProfile:
    for p in PRESET_PROFILES:
        if p.region_id == region_id:
            return p
    raise ValueError(f"Region profile {region_id} not found.")
