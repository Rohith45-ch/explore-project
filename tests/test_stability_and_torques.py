"""Tests for SH-WR1M doorway clearance, CoG/ZMP stability, and actuator efforts."""

from __future__ import annotations

import numpy as np

from sh_wr1_sim import (
    ManipulatorKinematics,
    compute_joint_efforts,
    evaluate_doorway_clearance,
    evaluate_stability,
    load_config,
)
from sh_wr1_sim.kinematics import preset_to_q


def test_doorway_clearance_passes_with_430mm_width() -> None:
    cfg = load_config()
    report = evaluate_doorway_clearance(cfg)

    assert report.doorway_width_m == 0.600
    assert report.lateral_width_m == 0.430
    assert report.forward_passable is True
    assert np.isclose(report.per_side_clearance_m, 0.085)


def test_stability_matches_cad_stowed_and_braking_invariants() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    q_stowed = preset_to_q(cfg.presets_deg_mm["stowed"])
    q_worst = preset_to_q(cfg.presets_deg_mm["worst_case"])

    fills_dry = {name: 0.0 for name in cfg.tanks}
    fills_wet = {
        "wat_01_clean_10l": 1.0,
        "wat_02_dirty_12l": 1.0,
        "exc_02_descaler_1_5l": 0.0,
        "wat_05_disinf_1_5l": 0.0,
    }

    stowed_dry = evaluate_stability(cfg, kin, q_stowed, fills_dry, accel_xy_mps2=(0.0, 0.0))
    stowed_wet = evaluate_stability(cfg, kin, q_stowed, fills_wet, accel_xy_mps2=(0.0, 0.0))
    worst_braking = evaluate_stability(
        cfg, kin, q_worst, fills_dry, accel_xy_mps2=(-cfg.max_linear_accel_mps2, 0.0)
    )

    assert np.isclose(stowed_dry.total_mass_kg, 96.11, atol=0.05)
    assert np.isclose(stowed_wet.total_mass_kg, 118.11, atol=0.05)
    # Matches CAD Studio HUD (~138.0 mm / 24.8 deg)
    assert np.isclose(stowed_dry.tipping_margin_m, 0.138, atol=0.005)
    assert stowed_dry.inside_support_polygon
    assert stowed_wet.inside_support_polygon
    assert worst_braking.inside_support_polygon
    assert worst_braking.tipping_margin_m < stowed_dry.tipping_margin_m


def test_joint_efforts_reflect_j2_gas_spring_need_and_z_lift_load() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    q_worst = preset_to_q(cfg.presets_deg_mm["worst_case"])

    efforts = {e.joint_name: e for e in compute_joint_efforts(cfg, kin, q_worst)}
    # Without the >=18 N*m ARM-03 gas spring counterbalance, J2 exceeds 20 N*m rated torque
    assert abs(efforts["j2_shoulder_pitch"].gravity_effort) > 20.0
    assert abs(efforts["j2_shoulder_pitch"].gravity_effort) - 18.0 <= 20.0

    # Vertical lift prismatic force equals lifted arm + slide + tool mass * g
    lifted_mass = sum(j.link_mass_kg for j in cfg.joints) + cfg.tool_mass_kg
    assert np.isclose(efforts["lft_01_vertical_lift"].gravity_effort, lifted_mass * 9.81, atol=1e-4)
