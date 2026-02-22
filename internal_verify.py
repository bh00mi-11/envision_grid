import sys
import os

# Add src to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from src.services.demo_hardcode import get_hardcoded_cascade, get_hardcoded_ai_report, get_hardcoded_predictions

def verify_logic():
    print("--- Verifying Demo Hardcode Logic ---")
    
    # Test Forest
    region_id = "WILDLIFE_SANCTUARY"
    grid_id = "G_11_22"
    cascade = get_hardcoded_cascade(grid_id, region_id)
    report = get_hardcoded_ai_report(grid_id, region_id)
    
    if cascade and "wildlife_stress" in str(cascade):
        print("[SUCCESS] Forest Cascade Logic: Perfect.")
    else:
        print("[FAILURE] Forest Cascade Logic: Missing or incorrect.")
        
    if report and "Elephant Corridor" in str(report):
        print("[SUCCESS] Forest AI Report: Perfect (mentions Elephant Corridor).")
    else:
        print("[FAILURE] Forest AI Report: Incorrect content.")

    # Test Predictions
    preds = get_hardcoded_predictions()
    if len(preds) >= 2 and preds[0]['grid_id'] == "G_11_22":
        print("[SUCCESS] Prediction Pins: Perfect (G_11_22 prioritized).")
    else:
        print("[FAILURE] Prediction Pins: Incorrect order or count.")

if __name__ == "__main__":
    verify_logic()
