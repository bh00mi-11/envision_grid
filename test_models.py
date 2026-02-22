import sys
import os

# Add src to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from src.model_adapter import StackedRiskModel

try:
    model = StackedRiskModel()
    print("Models found:", list(model.models.keys()))
    
    # Test a dummy prediction
    feats = {
        "violation_count_7d": 5,
        "severity_weighted_score_3d": 12.0,
        "recency_decay_score": 4.5,
        "neighbor_spillover_3d": 2.1,
        "complaint_trend": 0.8,
        "repeat_offender_score_7d": 0.3,
        "violation_diversity": 2,
        "sensor_spike_flag": 0
    }
    
    res = model.predict(feats, "air", 72)
    print("Air prediction test:", res.get("risk_score"))
    
except Exception as e:
    print("Test failed:", e)
    import traceback
    traceback.print_exc()
