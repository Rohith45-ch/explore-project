"""Forward kinematics, Jacobian, IK reachability, and self-collision checks."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from scipy.optimize import least_squares

from .config import JointSpec, RobotConfig


def _rodrigues_rotation(axis: np.ndarray, angle_rad: float) -> np.ndarray:
    """Return 3x3 rotation matrix around unit axis by angle_rad."""
    norm = np.linalg.norm(axis)
    if norm == 0:
        raise ValueError("Joint rotation axis must be non-zero")
    k = axis / norm
    kx = np.array(
        [
            [0.0, -k[2], k[1]],
            [k[2], 0.0, -k[0]],
            [-k[1], k[0], 0.0],
        ],
        dtype=float,
    )
    return np.eye(3) + np.sin(angle_rad) * kx + (1.0 - np.cos(angle_rad)) * (kx @ kx)


def _joint_transform(joint: JointSpec, q_val: float) -> np.ndarray:
    """Compute 4x4 homogeneous transform from parent frame to child link frame."""
    t_mat = np.eye(4, dtype=float)
    axis = joint.axis_xyz / np.linalg.norm(joint.axis_xyz)
    if joint.joint_type == "prismatic":
        t_mat[:3, 3] = joint.origin_xyz + axis * q_val
    elif joint.joint_type == "revolute":
        t_mat[:3, :3] = _rodrigues_rotation(axis, q_val)
        t_mat[:3, 3] = joint.origin_xyz
    else:
        raise ValueError(f"Unsupported joint type: {joint.joint_type}")
    return t_mat


def _point_to_box_distance(point: np.ndarray, bmin: np.ndarray, bmax: np.ndarray) -> float:
    """Euclidean distance from 3D point to axis-aligned bounding box (0 if inside)."""
    clamped = np.clip(point, bmin, bmax)
    return float(np.linalg.norm(point - clamped))


def preset_to_q(preset_deg_mm: list[float]) -> np.ndarray:
    """Convert CAD [lift_mm, slide_mm, j1_deg, j2_deg, j3_deg, j4_deg, j5_deg] to SI."""
    if len(preset_deg_mm) != 7:
        raise ValueError(f"Expected 7 values [lift_mm, slide_mm, j1..j5 deg], got {len(preset_deg_mm)}")
    lift_m = preset_deg_mm[0] * 0.001
    slide_m = preset_deg_mm[1] * 0.001
    angles_rad = np.deg2rad(preset_deg_mm[2:])
    return np.concatenate([[lift_m, slide_m], angles_rad])


@dataclass(frozen=True)
class LinkPose:
    """Pose and mass metadata for an articulated link in base_footprint frame."""

    link_name: str
    transform: np.ndarray
    mass_kg: float
    com_world_m: np.ndarray
    capsule_start_m: np.ndarray
    capsule_end_m: np.ndarray
    capsule_radius_m: float


@dataclass(frozen=True)
class ReachabilityResult:
    """Outcome of inverse kinematics & self-collision check for a target zone."""

    zone_name: str
    target_xyz_m: np.ndarray
    achieved_xyz_m: np.ndarray
    position_error_m: float
    q_si: np.ndarray
    within_tolerance: bool
    collision_free: bool
    min_chassis_clearance_m: float
    min_singular_value: float


class ManipulatorKinematics:
    """Kinematic & collision analyzer for SH-WR1M 7-DOF starboard-pocket manipulator."""

    def __init__(self, config: RobotConfig) -> None:
        self.config = config
        self.joints = config.joints
        self.lower_limits = np.array([j.lower_limit for j in self.joints], dtype=float)
        self.upper_limits = np.array([j.upper_limit for j in self.joints], dtype=float)

    def clip_to_limits(self, q: np.ndarray) -> np.ndarray:
        """Clamp joint vector to configured mechanical limits."""
        return np.clip(np.asarray(q, dtype=float), self.lower_limits, self.upper_limits)

    def forward_kinematics_chain(
        self, q: np.ndarray
    ) -> tuple[list[LinkPose], list[np.ndarray], np.ndarray]:
        """Compute all link poses, joint frame transforms, and tool-tip transform."""
        q_arr = np.asarray(q, dtype=float)
        if q_arr.shape != (len(self.joints),):
            raise ValueError(f"Expected {len(self.joints)} joint values, got {q_arr.shape}")

        t_curr = np.eye(4, dtype=float)
        joint_transforms: list[np.ndarray] = []
        link_poses: list[LinkPose] = []

        for joint, q_val in zip(self.joints, q_arr, strict=True):
            t_curr = t_curr @ _joint_transform(joint, float(q_val))
            joint_transforms.append(t_curr.copy())

            com_local = np.append(joint.link_com_local_m, 1.0)
            com_world = (t_curr @ com_local)[:3]
            cap_start = t_curr[:3, 3].copy()

            if joint.name in {"lft_01_vertical_lift", "j1_shoulder_yaw"}:
                dir_local = np.array([0.0, 0.0, joint.link_length_m])
            else:
                dir_local = np.array([joint.link_length_m, 0.0, 0.0])
            cap_end = (t_curr @ np.append(dir_local, 1.0))[:3]

            link_poses.append(
                LinkPose(
                    link_name=joint.link_name,
                    transform=t_curr.copy(),
                    mass_kg=joint.link_mass_kg,
                    com_world_m=com_world,
                    capsule_start_m=cap_start,
                    capsule_end_m=cap_end,
                    capsule_radius_m=joint.capsule_radius_m,
                )
            )

        t_tool_rel = np.eye(4, dtype=float)
        t_tool_rel[:3, 3] = self.config.tool_origin_xyz
        t_tip = t_curr @ t_tool_rel

        tool_com_world = (t_curr @ np.append(self.config.tool_com_local_m, 1.0))[:3]
        link_poses.append(
            LinkPose(
                link_name=self.config.tool_link_name,
                transform=t_tip.copy(),
                mass_kg=self.config.tool_mass_kg,
                com_world_m=tool_com_world,
                capsule_start_m=t_curr[:3, 3].copy(),
                capsule_end_m=t_tip[:3, 3].copy(),
                capsule_radius_m=self.config.tool_capsule_radius_m,
            )
        )

        return link_poses, joint_transforms, t_tip

    def forward_kinematics(self, q: np.ndarray) -> np.ndarray:
        """Return 4x4 tool-tip pose in base_footprint frame."""
        _, _, t_tip = self.forward_kinematics_chain(q)
        return t_tip

    def geometric_jacobian(self, q: np.ndarray) -> np.ndarray:
        """Compute 6xN geometric Jacobian [linear_vel; angular_vel] at tool tip."""
        _, joint_transforms, t_tip = self.forward_kinematics_chain(q)
        p_ee = t_tip[:3, 3]
        jac = np.zeros((6, len(self.joints)), dtype=float)

        for idx, (joint, t_j) in enumerate(zip(self.joints, joint_transforms, strict=True)):
            axis_local = joint.axis_xyz / np.linalg.norm(joint.axis_xyz)
            axis_world = t_j[:3, :3] @ axis_local
            p_j = t_j[:3, 3]
            if joint.joint_type == "prismatic":
                jac[:3, idx] = axis_world
                jac[3:, idx] = 0.0
            else:
                jac[:3, idx] = np.cross(axis_world, p_ee - p_j)
                jac[3:, idx] = axis_world

        return jac

    def min_linear_singular_value(self, q: np.ndarray) -> float:
        """Return smallest singular value of the 3xN translational Jacobian."""
        jac_lin = self.geometric_jacobian(q)[:3, :]
        svals = np.linalg.svd(jac_lin, compute_uv=False)
        return float(np.min(svals))

    def check_self_collision(
        self, q: np.ndarray, checked_from_joint: int = 3
    ) -> tuple[bool, float]:
        """Check distal arm links (J2..tool) against the carved pocket chassis boxes.

        Returns (collision_free, min_clearance_m).
        """
        link_poses, _, _ = self.forward_kinematics_chain(q)
        min_clearance = float("inf")

        for lp in link_poses[checked_from_joint:]:
            for t in np.linspace(0.0, 1.0, 8):
                pt = (1.0 - t) * lp.capsule_start_m + t * lp.capsule_end_m
                for box in self.config.collision_boxes:
                    dist = _point_to_box_distance(pt, box.min_m, box.max_m) - lp.capsule_radius_m
                    if dist < min_clearance:
                        min_clearance = dist

        return (min_clearance >= 0.0), float(min_clearance)

    def solve_ik_position(
        self,
        target_xyz_m: np.ndarray,
        q_init: np.ndarray | None = None,
    ) -> np.ndarray:
        """Solve bounded damped least-squares inverse kinematics for tool-tip position."""
        target = np.asarray(target_xyz_m, dtype=float)
        z_pref = float(np.clip(target[2] - 0.40, self.lower_limits[0], self.upper_limits[0]))
        s_pref = float(self.upper_limits[1])
        if q_init is None:
            q0 = np.array([z_pref, s_pref, 0.0, 0.25, -0.35, 0.0, 0.0], dtype=float)
        else:
            q0 = self.clip_to_limits(q_init)

        def residual(q_vec: np.ndarray) -> np.ndarray:
            p_curr = self.forward_kinematics(q_vec)[:3, 3]
            pos_err = p_curr - target
            # Prefer extended pocket slide during active cleaning and aligned lift height
            reg = np.array(
                [
                    0.05 * (q_vec[0] - z_pref),
                    0.05 * (q_vec[1] - s_pref),
                    0.03 * q_vec[2],
                    0.0,
                    0.0,
                    0.02 * q_vec[5],
                    0.02 * q_vec[6],
                ]
            )
            return np.concatenate([pos_err, reg])

        res = least_squares(
            residual,
            q0,
            bounds=(self.lower_limits, self.upper_limits),
            ftol=1e-9,
            xtol=1e-9,
            max_nfev=350,
        )
        return self.clip_to_limits(res.x)

    def evaluate_fixture_zones(self) -> list[ReachabilityResult]:
        """Solve IK and run self-collision + singularity checks for all fixture zones."""
        results: list[ReachabilityResult] = []
        for zone in self.config.fixture_zones.values():
            z_seed = np.clip(
                zone.target_xyz_m[2] - 0.40,
                self.lower_limits[0],
                self.upper_limits[0],
            )
            q_seed = np.array(
                [z_seed, self.upper_limits[1], 0.0, 0.20, -0.30, 0.0, -0.10],
                dtype=float,
            )
            q_sol = self.solve_ik_position(zone.target_xyz_m, q_init=q_seed)
            achieved = self.forward_kinematics(q_sol)[:3, 3]
            err = float(np.linalg.norm(achieved - zone.target_xyz_m))
            collision_free, min_clear = self.check_self_collision(q_sol)
            sigma_min = self.min_linear_singular_value(q_sol)

            results.append(
                ReachabilityResult(
                    zone_name=zone.name,
                    target_xyz_m=zone.target_xyz_m.copy(),
                    achieved_xyz_m=achieved,
                    position_error_m=err,
                    q_si=q_sol,
                    within_tolerance=(err <= zone.max_position_error_m),
                    collision_free=collision_free,
                    min_chassis_clearance_m=min_clear,
                    min_singular_value=sigma_min,
                )
            )
        return results
