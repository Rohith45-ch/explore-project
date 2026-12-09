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


def test_doorway_clearance_captures_width_vs_depth() -> None:
    cfg = load_config()
    report = evaluate_doorway_clearance(cfg)

    assert report.doorway_width_m == 0.600
    assert report.broadside_width_m == 0.620
    assert report.broadside_passable is False
    assert np.isclose(report.broadside_clearance_m, -0.020)

    assert report.narrow_axis_depth_m == 0.430
    assert report.narrow_axis_passable is True
    assert np.isclose(report.narrow_axis_clearance_m, 0.170)


def test_stability_across_tank_levels_and_braking() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    q_extended = np.array([0.40, 0.0, 0.0, 0.0, 0.0, 0.0], dtype=float)

    fills_empty = {"clean_solution": 0.0, "disinfectant": 0.0, "recovery_wet": 0.0}
    fills_full_clean = {"clean_solution": 1.0, "disinfectant": 1.0, "recovery_wet": 0.0}

    static_empty = evaluate_stability(cfg, kin, q_extended, fills_empty, accel_xy_mps2=(0.0, 0.0))
    braking_empty = evaluate_stability(
        cfg, kin, q_extended, fills_empty, accel_xy_mps2=(-cfg.max_linear_accel_mps2, 0.0)
    )
    braking_clean_full = evaluate_stability(
        cfg, kin, q_extended, fills_full_clean, accel_xy_mps2=(-cfg.max_linear_accel_mps2, 0.0)
    )

    assert static_empty.inside_support_polygon
    assert braking_empty.inside_support_polygon
    assert braking_clean_full.inside_support_polygon
    # Forward braking shifts ZMP toward front edge, reducing tipping margin vs static
    assert braking_empty.tipping_margin_m < static_empty.tipping_margin_m
    # Heavy rear fluid tanks shift CoG rearward, improving forward braking stability
    assert braking_clean_full.tipping_margin_m > braking_empty.tipping_margin_m


def test_joint_efforts_within_limits_for_fixture_zones() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    results = kin.evaluate_fixture_zones()

    for rr in results:
        zone = cfg.fixture_zones[rr.zone_name]
        efforts = compute_joint_efforts(
            cfg, kin, rr.q_rad_m, external_tip_force_n=zone.contact_force_n
        )
        for eff in efforts:
            assert eff.within_limit, (
                f"{rr.zone_name} {eff.joint_name} exceeded limit: "
                f"{eff.total_effort:.2f} > {eff.max_rated_effort:.2f}"
            )

    # Pure z-lift gravity check: vertical prismatic load equals sum of lifted link/tool masses * g
    efforts_zero = compute_joint_efforts(cfg, kin, np.zeros(6))
    lifted_mass = sum(j.link_mass_kg for j in cfg.joints) + cfg.tool_mass_kg
    assert np.isclose(efforts_zero[0].gravity_effort, lifted_mass * 9.81, atol=1e-4)
