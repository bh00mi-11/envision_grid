"""
ENVISIONGRID — Neighbor Logic Service
Computes spillover and neighbor-based metrics using the feature cache.
"""
import numpy as np
from typing import List
from src.geo_grid import get_neighbors

def compute_neighbor_spillover(grid_id: str, use_sensors: bool = True) -> float:
    """Mean severity_weighted_score_3d of 8-connected neighbors using CACHE."""
    from src.services.feature_cache import cached_compute_features
    neighbors = get_neighbors(grid_id)
    scores = []
    for ngid in neighbors:
        nf = cached_compute_features(ngid, use_sensors=use_sensors)
        scores.append(nf.get("severity_weighted_score_3d", 0))
    return float(np.mean(scores)) if scores else 0.0

def compute_neighbor_complaints(grid_id: str) -> float:
    """Mean complaint_count_3d of 8-connected neighbors using CACHE."""
    from src.services.feature_cache import cached_compute_features
    neighbors = get_neighbors(grid_id)
    vals = []
    for ngid in neighbors:
        nf = cached_compute_features(ngid, use_sensors=False)
        vals.append(nf.get("complaint_count_3d", 0))
    return float(np.mean(vals)) if vals else 0.0
