"""Tests for SH-WR1M forward kinematics, Jacobian accuracy, IK, and collision guarding."""

from __future__ import annotations

import numpy as np

from sh_wr1_sim import ManipulatorKinematics, load_config


def test_zero_config_forward_kinematics() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    t_tip = kin.forward_kinematics(np.zeros(6))

    expected_x = 0.105 + 0.060 + 0.420 + 0.380 + 0.080 + 0.160
    expected_z = 0.380 + 0.050 + 0.060
    np.testing.assert_allclose(t_tip[:3, 3], [expected_x, 0.0, expected_z], atol=1e-9)
    np.testing.assert_allclose(t_tip[:3, :3], np.eye(3), atol=1e-9)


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

            # Skew-symmetric angular velocity matrix: dR * R^T / eps
            skew = ((r1 - r0) / eps) @ r0.T
            omega_fd = np.array([skew[2, 1], skew[0, 2], skew[1, 0]])
            np.testing.assert_allclose(jac[3:, j], omega_fd, atol=1e-5)


def test_all_fixture_zones_reachable_and_collision_free() -> None:
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    results = kin.evaluate_fixture_zones()

    assert len(results) == 5
    for res in results:
        assert res.within_tolerance, f"{res.zone_name} error {res.position_error_m:.4f} m"
        assert res.collision_free, f"{res.zone_name} clearance {res.min_chassis_clearance_m:.4f} m"
        assert res.min_singular_value > 0.25, f"{res.zone_name} near singularity"
