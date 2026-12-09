#!/usr/bin/env python3
"""Run Phase 3 kinematic reachability, torque, CoG tipping, and doorway checks."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys

import numpy as np

# Allow running directly without editable install
SIM_DIR = Path(__file__).resolve().parents[1]
if str(SIM_DIR) not in sys.path:
    sys.path.insert(0, str(SIM_DIR))

from sh_wr1_sim import (  # noqa: E402
    ManipulatorKinematics,
    compute_joint_efforts,
    evaluate_doorway_clearance,
    evaluate_stability,
    load_config,
)


def run_analysis(config_path: Path | None = None) -> dict:
    """Execute complete Phase 3 digital validation and return structured metrics."""
    cfg = load_config(config_path)
    kin = ManipulatorKinematics(cfg)
    doorway = evaluate_doorway_clearance(cfg)
    reach_results = kin.evaluate_fixture_zones()

    tank_scenarios = {
        "all_empty": {"clean_solution": 0.0, "disinfectant": 0.0, "recovery_wet": 0.0},
        "clean_full_recovery_empty": {
            "clean_solution": 1.0,
            "disinfectant": 1.0,
            "recovery_wet": 0.0,
        },
        "clean_empty_recovery_full": {
            "clean_solution": 0.0,
            "disinfectant": 0.0,
            "recovery_wet": 1.0,
        },
        "all_half_full": {"clean_solution": 0.5, "disinfectant": 0.5, "recovery_wet": 0.5},
    }

    # Evaluate worst-case forward reach + max braking deceleration (-accel along +X shifts ZMP forward)
    q_max_reach = np.array([0.40, 0.0, 0.0, 0.0, 0.0, 0.0], dtype=float)
    stability_reports = [
        evaluate_stability(
            cfg,
            kin,
            q_max_reach,
            fills,
            accel_xy_mps2=(-cfg.max_linear_accel_mps2, 0.0),
            scenario_name=f"{name}_braking_max_reach",
        )
        for name, fills in tank_scenarios.items()
    ]

    torque_summary: dict[str, list[dict]] = {}
    for rr in reach_results:
        zone = cfg.fixture_zones[rr.zone_name]
        efforts = compute_joint_efforts(cfg, kin, rr.q_rad_m, external_tip_force_n=zone.contact_force_n)
        torque_summary[rr.zone_name] = [
            {
                "joint": e.joint_name,
                "total_effort": round(e.total_effort, 3),
                "max_rated": round(e.max_rated_effort, 3),
                "utilization_pct": round(100.0 * e.utilization_ratio, 1),
                "within_limit": e.within_limit,
            }
            for e in efforts
        ]

    return {
        "doorway_clearance": {
            "doorway_width_m": doorway.doorway_width_m,
            "broadside_width_m": doorway.broadside_width_m,
            "broadside_clearance_m": round(doorway.broadside_clearance_m, 4),
            "broadside_passable": doorway.broadside_passable,
            "narrow_axis_depth_m": doorway.narrow_axis_depth_m,
            "narrow_axis_clearance_m": round(doorway.narrow_axis_clearance_m, 4),
            "narrow_axis_passable": doorway.narrow_axis_passable,
        },
        "reachability": [
            {
                "zone": r.zone_name,
                "pos_error_mm": round(r.position_error_m * 1000.0, 2),
                "within_tolerance": r.within_tolerance,
                "collision_free": r.collision_free,
                "min_chassis_clearance_mm": round(r.min_chassis_clearance_m * 1000.0, 1),
                "min_singular_value": round(r.min_singular_value, 4),
            }
            for r in reach_results
        ],
        "stability": [
            {
                "scenario": s.scenario_name,
                "total_mass_kg": round(s.total_mass_kg, 2),
                "cog_xyz_m": [round(float(v), 4) for v in s.cog_world_m],
                "zmp_xy_m": [round(float(v), 4) for v in s.zmp_xy_m],
                "inside_support_polygon": s.inside_support_polygon,
                "tipping_margin_mm": round(s.tipping_margin_m * 1000.0, 2),
                "slip_safety_factor": round(s.lateral_slip_safety_factor, 2),
            }
            for s in stability_reports
        ],
        "torques": torque_summary,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Run SH-WR1M Phase 3 simulation checks.")
    parser.add_argument("--config", type=Path, default=None, help="Optional YAML config path")
    parser.add_argument("--json-out", type=Path, default=None, help="Optional JSON output path")
    args = parser.parse_args()

    report = run_analysis(args.config)
    if args.json_out is not None:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(json.dumps(report, indent=2), encoding="utf-8")

    dw = report["doorway_clearance"]
    print("=== SH-WR1M Phase 3 Simulation Report ===")
    print(
        f"Doorway (0.600 m): broadside={dw['broadside_width_m']:.3f} m "
        f"(pass={dw['broadside_passable']}, clear={dw['broadside_clearance_m']*1000:.1f} mm) | "
        f"narrow_axis={dw['narrow_axis_depth_m']:.3f} m "
        f"(pass={dw['narrow_axis_passable']}, clear={dw['narrow_axis_clearance_m']*1000:.1f} mm)"
    )
    print("\nReachability & Self-Collision:")
    for row in report["reachability"]:
        print(
            f"  - {row['zone']:28s}: err={row['pos_error_mm']:5.2f} mm, "
            f"ok={row['within_tolerance']}, collision_free={row['collision_free']}, "
            f"min_clear={row['min_chassis_clearance_mm']:6.1f} mm, sigma_min={row['min_singular_value']:.4f}"
        )
    print("\nDynamic CoG / ZMP Stability (Worst-case Arm Extended + Max Braking):")
    for row in report["stability"]:
        print(
            f"  - {row['scenario']:38s}: mass={row['total_mass_kg']:5.2f} kg, "
            f"inside_poly={row['inside_support_polygon']}, margin={row['tipping_margin_mm']:6.2f} mm"
        )
    print("\nPeak Actuator Utilization Across Fixture Zones:")
    for zone_name, joints in report["torques"].items():
        peak = max(joints, key=lambda j: j["utilization_pct"])
        print(
            f"  - {zone_name:28s}: peak={peak['joint']} "
            f"({peak['total_effort']} / {peak['max_rated']} = {peak['utilization_pct']}%)"
        )


if __name__ == "__main__":
    main()
