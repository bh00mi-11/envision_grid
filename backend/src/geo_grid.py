"""
ENVISIONGRID — Geo-Grid Mapping
Deterministic lat/lon → grid_id with configurable precision.
"""
from src.config import GRID_PRECISION


def get_grid_id(lat: float, lon: float) -> str:
    """Round lat/lon to configured precision and produce grid_id string."""
    lat_r = round(lat, GRID_PRECISION)
    lon_r = round(lon, GRID_PRECISION)
    return f"{lat_r}_{lon_r}"


def parse_grid_id(grid_id: str):
    """Extract (lat, lon) center from grid_id."""
    parts = grid_id.split("_")
    if len(parts) >= 2:
        try:
            return float(parts[0]), float(parts[1])
        except ValueError:
            pass
    return 0.0, 0.0


def get_neighbors(grid_id: str) -> list:
    """Return 8-connected neighbors of a grid cell."""
    lat, lon = parse_grid_id(grid_id)
    step = 10 ** (-GRID_PRECISION)
    neighbors = []
    for dlat in [-step, 0, step]:
        for dlon in [-step, 0, step]:
            if dlat == 0 and dlon == 0:
                continue
            neighbors.append(get_grid_id(lat + dlat, lon + dlon))
    return neighbors


def grid_info(grid_id: str) -> dict:
    """Return metadata about a grid cell for preview."""
    lat, lon = parse_grid_id(grid_id)
    step = 10 ** (-GRID_PRECISION)
    return {
        "grid_id": grid_id,
        "center_lat": lat,
        "center_lon": lon,
        "location_name": get_location_name(lat, lon),
        "cell_size_deg": step,
        "approx_km": round(step * 111, 2),  # rough conversion
        "neighbors": get_neighbors(grid_id),
    }


def get_location_name(lat: float, lon: float) -> str:
    """Resolve coordinates to common naming conventions for demo."""
    # Hardcoded demo mapping
    mapping = {
        (12.972, 77.594): "Bengaluru CBD Hub",
        (12.950, 77.630): "Bellandur Catchment Zone",
        (12.910, 77.600): "Bannerghatta Biological Park",
        (28.613, 77.209): "Delhi Connaught Place",
        (27.176, 78.008): "Agra Tourism Corridor",
        (26.846, 80.946): "Lucknow Gomti Nagar Belt",
        (26.449, 80.331): "Kanpur Industrial Cluster",
        (19.076, 72.877): "Mumbai Marine Drive Area",
        (18.520, 73.856): "Pune Hinjewadi IT Park",
        (23.022, 72.571): "Ahmedabad Sabarmati Bank",
        (21.170, 72.831): "Surat Diamond District",
        (21.145, 79.088): "Nagpur Logistics Hub",
        (17.385, 78.486): "Hyderabad HITEC City",
        (13.082, 80.270): "Chennai Marina Coastline",
        (22.572, 88.363): "Kolkata Howrah Sector",
        (25.594, 85.137): "Patna Ganges Corridor",
        (17.686, 83.218): "Vizag Industrial Port",
        (23.259, 77.412): "Bhopal Lake View Zone",
        (22.719, 75.857): "Indore Cleanliness Hub",
    }
    
    # Try exact match first (rounded to precision)
    lat_r, lon_r = round(lat, 3), round(lon, 3)
    if (lat_r, lon_r) in mapping:
        return mapping[(lat_r, lon_r)]
    
    # Fuzzy match (within 0.01)
    for coords, name in mapping.items():
        if abs(coords[0] - lat) < 0.01 and abs(coords[1] - lon) < 0.01:
            return name
            
    return f"Zone {lat_r}_{lon_r}"
