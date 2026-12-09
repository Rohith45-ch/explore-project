"""Tests for SH-WR1M 7-DOF starboard-pocket kinematics, Jacobian, IK, and collisions."""

from __future__ import annotations

import numpy as np

from sh_wr1_sim import ManipulatorKinematics, load_config
from sh_wr1_sim.kinematics import preset_to_q


def test_stowed_preset_matches_cad_studio_fk() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    q_stowed = preset_to_q(cfg.presets_deg_mm["stowed"])
    t_tip = kin.forward_kinematics(q_stowed)

    # CAD Studio HUD exact stowed Arm Tip (FK): [250, -142, 322] mm
    np.testing.assert_allclose(t_tip[:3, 3], [0.2502, -0.1420, 0.3219], atol=1e-3)


def test_geometric_jacobian_matches_finite_differences() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    rng = np.random.default_rng(42)
    eps = 1e-6

    for _ in range(5):
        q = rng.uniform(kin.lower_limits * 0.7, kin.upper_limits * 0.7)
        jac = kin.geometric_jacobian(q)
        t0 = kin.forward_kinematics(q)
        p0 = t0[:3, 3]
        r0 = t0[:3, :3]

        for j in range(len(q)):
            dq = np.zeros_like(q)
            dq[j] = eps
            t1 = kin.forward_kinematics(q + dq)
            p1 = t1[:3, 3]
            r1 = t1[:3, :3]

            dp_fd = (p1 - p0) / eps
            np.testing.assert_allclose(jac[:3, j], dp_fd, atol=1e-5)

            skew = ((r1 - r0) / eps) @ r0.T
            omega_fd = np.array([skew[2, 1], skew[0, 2], skew[1, 0]])
            np.testing.assert_allclose(jac[3:, j], omega_fd, atol=1e-5)


def test_cad_reachable_zones_and_high_mirror_gap() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    results = {r.zone_name: r for r in kin.evaluate_fixture_zones()}

    for name in (
        "toilet_bowl_interior",
        "toilet_rim_and_seat",
        "urinal_vertical_porcelain",
        "vanity_counter_surface",
        "mirror_mid_plane",
    ):
        res = results[name]
        assert res.within_tolerance, f"{name} error {res.position_error_m:.4f} m"
        assert res.min_singular_value > 0.25, f"{name} near singularity"

    # Floor/lower/mid fixtures remain collision-free
    assert results["toilet_bowl_interior"].collision_free
    assert results["toilet_rim_and_seat"].collision_free
    assert results["mirror_mid_plane"].collision_free

    # With 305 mm CAD lift limit, Z=1.55 m high mirror exceeds max ~1.395 m vertical reach
    assert results["mirror_high_plane_bom_target"].within_tolerance is False
    assert results["mirror_high_plane_bom_target"].position_error_m > 0.15
