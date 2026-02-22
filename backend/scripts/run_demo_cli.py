#!/usr/bin/env python3
"""
ENVISIONGRID — Demo CLI Runner
Run any hardcoded demo scenario from the command line.
Prints the cascade JSON + AI report to stdout.

Usage:
    python -m scripts.run_demo_cli                     # list all scenarios
    python -m scripts.run_demo_cli SOUTH_WILDLIFE_HEATWAVE   # run specific scenario
    python -m scripts.run_demo_cli METRO_HEAT_POWER_AQI --ai # run with AI narrative
"""
import sys
import json
import os

# Ensure backend/src is importable
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from src.demo.demo_scenarios import list_scenarios, get_scenario, scenario_to_dict
from src.services.cascading_engine import propagate_region
from src.services.region_profiles import get_profile
from src.services.region_ai_narrator import build_region_ai_report
from src.services.openrouter_client import OpenRouterClient
from src import config


def main():
    args = sys.argv[1:]
    use_ai = "--ai" in args
    args = [a for a in args if a != "--ai"]

    # ── No args: list scenarios ──────────────────────────────────────
    if not args:
        print("\n🎭 ENVISIONGRID — Available Demo Scenarios")
        print("=" * 60)
        for s in list_scenarios():
            print(f"  {s['scenario_id']:<35} {s['title']}")
        print(f"\nUsage: python -m scripts.run_demo_cli <SCENARIO_ID> [--ai]")
        return

    scenario_id = args[0]
    scenario = get_scenario(scenario_id)
    if not scenario:
        print(f"❌ Scenario '{scenario_id}' not found.")
        print("Available:", [s["scenario_id"] for s in list_scenarios()])
        sys.exit(1)

    print(f"\n🎭 Running: {scenario.title}")
    print(f"   Region: {scenario.region_id}  |  Grid: {scenario.grid_id}")
    print("=" * 60)

    # ── Region profile ───────────────────────────────────────────────
    profile = get_profile(scenario.region_id)

    # ── Run cascade ──────────────────────────────────────────────────
    cascade = propagate_region(
        base_scores=scenario.primary_scores,
        region_profile=profile,
    )
    cascade["top_secondary_impacts"] = cascade.get("secondary_impacts", [])[:6]
    cascade["top_tertiary_impacts"] = cascade.get("tertiary_impacts", [])[:6]
    cascade["asset_impact_ranking"] = cascade.get("asset_impact_scores", [])[:7]
    cascade["domino_paths"] = cascade.get("propagation_trace", [])[:8]

    # ── Print cascade ────────────────────────────────────────────────
    print("\n📊 PRIMARY SCORES:")
    for k, v in scenario.primary_scores.items():
        bar = "█" * int(v * 20)
        print(f"  {k:<20} {v:.2f}  {bar}")

    print(f"\n🌊 CASCADE SCORE: {cascade['cascade_score']}")

    print("\n🔗 DOMINO PATHS:")
    for p in cascade["domino_paths"]:
        print(f"  → {p}")

    print("\n⚠️  TOP SECONDARY IMPACTS:")
    for imp in cascade["top_secondary_impacts"]:
        print(f"  {imp['type']:<25} {imp['score']:.4f}  (from {imp['source']})")

    print("\n🏛️  ASSET IMPACT RANKING:")
    for a in cascade["asset_impact_ranking"]:
        print(f"  {a['asset']:<25} {a['impact']:.4f}  {a.get('reason', '')}")

    # ── Optional AI ───────────────────────────────────────────────────
    ai_report = {"ai_enabled": False, "reason": "not_requested"}
    if use_ai:
        print("\n🤖 Generating AI narrative...")
        try:
            or_client = OpenRouterClient(
                api_key=config.OPENROUTER_API_KEY,
                model=config.OPENROUTER_MODEL,
                timeout_s=config.OPENROUTER_TIMEOUT_S,
                referer=config.OPENROUTER_REFERER,
                title=config.OPENROUTER_TITLE,
            )
            ai_report = build_region_ai_report(
                region_profile=profile,
                grid_id=scenario.grid_id,
                primary_scores=scenario.primary_scores,
                cascade_result=cascade,
                top_drivers=None,
                openrouter=or_client,
            )
        except Exception as e:
            ai_report = {"ai_enabled": False, "reason": str(e)}

    # ── Full JSON dump ────────────────────────────────────────────────
    print("\n" + "=" * 60)
    print("📋 FULL JSON OUTPUT:")
    print(json.dumps({
        "scenario": scenario_to_dict(scenario),
        "cascade": cascade,
        "ai_report": ai_report,
    }, indent=2, default=str))


if __name__ == "__main__":
    main()
