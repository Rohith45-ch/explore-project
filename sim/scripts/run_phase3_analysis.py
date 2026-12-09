#!/usr/bin/env python3
"""Run Phase 3 kinematic reachability, torque, CoG tipping, and doorway checks."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys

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
from sh_wr1_sim.kinematics import preset_to_q  # noqa: E402


def run_analysis(config_path: Path | None = None) -> dict:
    """Execute complete Phase 3 validation for the CAD-aligned SH-WR1M baseline."""
    cfg = load_config(config_path)
    kin = ManipulatorKinematics(cfg)
    doorway = evaluate_doorway_clearance(cfg)
    reach_results = kin.evaluate_fixture_zones()

    tank_scenarios = {
        "dry": {"wat_01_clean_10l": 0.0, "wat_02_dirty_12l": 0.0, "exc_02_descaler_1_5l": 0.0, "wat_05_disinf_1_5l": 0.0},
        "clean_full_10l_wet": {"wat_01_clean_10l": 1.0, "wat_02_dirty_12l": 0.0, "exc_02_descaler_1_5l": 1.0, "wat_05_disinf_1_5l": 1.0},
        "dirty_full_12l_wet": {"wat_01_clean_10l": 0.0, "wat_02_dirty_12l": 1.0, "exc_02_descaler_1_5l": 0.5, "wat_05_disinf_1_5l": 0.5},
        "both_main_tanks_full_22l": {"wat_01_clean_10l": 1.0, "wat_02_dirty_12l": 1.0, "exc_02_descaler_1_5l": 0.0, "wat_05_disinf_1_5l": 0.0},
    }

    q_stowed = preset_to_q(cfg.presets_deg_mm["stowed"])
    q_worst = preset_to_q(cfg.presets_deg_mm["worst_case"])

    stability_reports = [
        evaluate_stability(cfg, kin, q_stowed, tank_scenarios["dry"], (0.0, 0.0), "stowed_dry_static"),
        evaluate_stability(cfg, kin, q_stowed, tank_scenarios["both_main_tanks_full_22l"], (0.0, 0.0), "stowed_wet_22l_static"),
    ]
    for name, fills in tank_scenarios.items():
        stability_reports.append(
            evaluate_stability(
                cfg,
                kin,
                q_worst,
                fills,
                accel_xy_mps2=(-cfg.max_linear_accel_mps2, 0.0),
                scenario_name=f"worst_case_braking_{name}",
            )
        )

    torque_summary: dict[str, list[dict]] = {}
    for rr in reach_results:
        zone = cfg.fixture_zones[rr.zone_name]
        efforts = compute_joint_efforts(cfg, kin, rr.q_si, external_tip_force_n=zone.contact_force_n)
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

    # Also compute worst_case pose torque under static gravity
    efforts_worst = compute_joint_efforts(cfg, kin, q_worst)
    torque_summary["worst_case_static_gravity"] = [
        {
            "joint": e.joint_name,
            "total_effort": round(e.total_effort, 3),
            "max_rated": round(e.max_rated_effort, 3),
            "utilization_pct": round(100.0 * e.utilization_ratio, 1),
            "within_limit": e.within_limit,
        }
        for e in efforts_worst
    ]

    return {
        "doorway_clearance": {
            "doorway_width_m": doorway.doorway_width_m,
            "lateral_width_m": doorway.lateral_width_m,
            "lateral_clearance_m": round(doorway.lateral_clearance_m, 4),
            "per_side_clearance_m": round(doorway.per_side_clearance_m, 4),
            "forward_passable": doorway.forward_passable,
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
                "tipping_angle_deg": round(s.tipping_angle_deg, 2),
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
    print("=== SH-WR1M Phase 3 Simulation Report (CAD-Synced 7-DOF Baseline) ===")
    print(
        f"Doorway ({dw['doorway_width_m']:.3f} m): width={dw['lateral_width_m']:.3f} m "
        f"(pass={dw['forward_passable']}, {dw['per_side_clearance_m']*1000:.1f} mm/side buffer)"
    )
    print("\nReachability & Self-Collision (CAD LFT-01=305 mm, LFT-02=220 mm):")
    for row in report["reachability"]:
        print(
            f"  - {row['zone']:30s}: err={row['pos_error_mm']:6.2f} mm, "
            f"ok={str(row['within_tolerance']):5s}, collision_free={str(row['collision_free']):5s}, "
            f"min_clear={row['min_chassis_clearance_mm']:6.1f} mm, sigma_min={row['min_singular_value']:.4f}"
        )
    print("\nCoG / ZMP Stability:")
    for row in report["stability"]:
        print(
            f"  - {row['scenario']:42s}: mass={row['total_mass_kg']:6.2f} kg, "
            f"inside={row['inside_support_polygon']}, margin={row['tipping_margin_mm']:6.2f} mm ({row['tipping_angle_deg']:.2f} deg)"
        )
    print("\nPeak Actuator Utilization (DM-J8009P 20 N*m rated; DM-J4340P 9 N*m rated):")
    for zone_name, joints in report["torques"].items():
        peak = max(joints, key=lambda j: j["utilization_pct"])
        print(
            f"  - {zone_name:30s}: peak={peak['joint']} "
            f"({peak['total_effort']} / {peak['max_rated']} = {peak['utilization_pct']}%)"
        )


if __name__ == "__main__":
    main()
