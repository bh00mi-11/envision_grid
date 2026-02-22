import unittest
from src.services.cascading_engine import propagate_region
from src.services.region_profiles import get_profile

class TestRegionCascade(unittest.TestCase):
    def test_south_wildlife_cascade(self):
        """Verify that SOUTH_WILDLIFE profile adds wildlife nodes and scores them."""
        profile = get_profile("SOUTH_WILDLIFE")
        
        # Primary heat risk
        base_scores = {"heat": 0.8}
        
        result = propagate_region(base_scores, profile)
        
        # 1. Check if new nodes appear in final_scores
        self.assertIn("wildlife_stress", result["final_scores"])
        self.assertGreater(result["final_scores"]["wildlife_stress"], 0)
        
        # 2. Check asset_impact_scores
        assets = result["asset_impact_scores"]
        self.assertGreater(len(assets), 0)
        
        # Check if 'wildlife' is one of the top assets
        asset_names = [a["asset"] for a in assets]
        self.assertIn("wildlife", asset_names)
        
        # 3. Check sorting
        impact_values = [a["impact"] for a in assets]
        self.assertEqual(impact_values, sorted(impact_values, reverse=True))

    def test_metro_urban_cascade(self):
        """Verify that METRO_DENSE_URBAN adds building/power nodes."""
        profile = get_profile("METRO_DENSE_URBAN")
        
        base_scores = {"heat": 0.8}
        result = propagate_region(base_scores, profile)
        
        self.assertIn("building_stress", result["final_scores"])
        self.assertIn("power_stress", result["final_scores"])
        
        asset_names = [a["asset"] for a in result["asset_impact_scores"]]
        self.assertTrue("buildings" in asset_names or "power_grid" in asset_names)

    def test_invalid_profile(self):
        with self.assertRaises(ValueError):
            get_profile("NON_EXISTENT_REGION")

if __name__ == "__main__":
    unittest.main()
