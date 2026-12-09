"""Static gravity and contact-force joint effort estimator for SH-WR1M."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .config import RobotConfig
from .kinematics import ManipulatorKinematics

GRAVITY_VEC = np.array([0.0, 0.0, -9.81], dtype=float)


@dataclass(frozen=True)
class JointEffortReport:
    """Estimated joint effort vs rated actuator limit."""

    joint_name: str
    joint_type: str
    gravity_effort: float
    contact_effort: float
    total_effort: float
    max_rated_effort: float
    utilization_ratio: float
    within_limit: bool


def compute_joint_efforts(
    config: RobotConfig,
    kin: ManipulatorKinematics,
    q: np.ndarray,
    external_tip_force_n: np.ndarray | None = None,
) -> list[JointEffortReport]:
    """Compute required joint forces/torques due to gravity + end-effector contact force.

    Uses tau_gravity = -sum_i J_com_i^T * (m_i * g) and tau_contact = J_ee^T * F_ext.
    """
    link_poses, joint_transforms, _ = kin.forward_kinematics_chain(q)
    n_joints = len(config.joints)
    tau_grav = np.zeros(n_joints, dtype=float)

    # Accumulate gravity moments/forces from each link's CoM back onto upstream joints
    for link_idx, lp in enumerate(link_poses):
        # Tool flange link (index == n_joints) is affected by all joints 0..n_joints-1
        active_upto = min(link_idx + 1, n_joints)
        f_grav = lp.mass_kg * GRAVITY_VEC
        for j_idx in range(active_upto):
            joint = config.joints[j_idx]
            t_j = joint_transforms[j_idx]
            axis_world = t_j[:3, :3] @ (joint.axis_xyz / np.linalg.norm(joint.axis_xyz))
            if joint.joint_type == "prismatic":
                tau_grav[j_idx] -= float(np.dot(axis_world, f_grav))
            else:
                r_vec = lp.com_world_m - t_j[:3, 3]
                jac_col = np.cross(axis_world, r_vec)
                tau_grav[j_idx] -= float(np.dot(jac_col, f_grav))

    tau_ext = np.zeros(n_joints, dtype=float)
    if external_tip_force_n is not None:
        f_tip = np.asarray(external_tip_force_n, dtype=float)
        if f_tip.shape != (3,):
            raise ValueError("external_tip_force_n must be a 3D force vector")
        jac_lin = kin.geometric_jacobian(q)[:3, :]
        tau_ext = jac_lin.T @ f_tip

    reports: list[JointEffortReport] = []
    for idx, joint in enumerate(config.joints):
        total = float(tau_grav[idx] + tau_ext[idx])
        util = abs(total) / joint.max_effort
        reports.append(
            JointEffortReport(
                joint_name=joint.name,
                joint_type=joint.joint_type,
                gravity_effort=float(tau_grav[idx]),
                contact_effort=float(tau_ext[idx]),
                total_effort=total,
                max_rated_effort=joint.max_effort,
                utilization_ratio=float(util),
                within_limit=(abs(total) <= joint.max_effort),
            )
        )
    return reports
