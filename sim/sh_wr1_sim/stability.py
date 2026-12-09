"""Dynamic Centre-of-Gravity (CoG) stability and doorway clearance checks."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .config import RobotConfig
from .kinematics import ManipulatorKinematics

GRAVITY_MPS2 = 9.81


@dataclass(frozen=True)
class DoorwayClearanceReport:
    """Geometric doorway traversal analysis for SH-WR1M vs 600 mm partition doorways."""

    doorway_width_m: float
    broadside_width_m: float
    broadside_clearance_m: float
    broadside_passable: bool
    narrow_axis_depth_m: float
    narrow_axis_clearance_m: float
    narrow_axis_passable: bool


@dataclass(frozen=True)
class StabilityReport:
    """Dynamic CoG / ZMP stability result for a specific robot state."""

    scenario_name: str
    total_mass_kg: float
    cog_world_m: np.ndarray
    zmp_xy_m: np.ndarray
    inside_support_polygon: bool
    tipping_margin_m: float
    lateral_slip_safety_factor: float


def evaluate_doorway_clearance(config: RobotConfig) -> DoorwayClearanceReport:
    """Verify whether SH-WR1M fits through the 600 mm partition doorway in each orientation."""
    broadside_clear = config.doorway_width_m - config.width_m
    narrow_clear = config.doorway_width_m - config.depth_m
    min_total_clear = 2.0 * config.min_doorway_side_clearance_m
    return DoorwayClearanceReport(
        doorway_width_m=config.doorway_width_m,
        broadside_width_m=config.width_m,
        broadside_clearance_m=broadside_clear,
        broadside_passable=(broadside_clear >= min_total_clear),
        narrow_axis_depth_m=config.depth_m,
        narrow_axis_clearance_m=narrow_clear,
        narrow_axis_passable=(narrow_clear >= min_total_clear),
    )


def _signed_distance_to_convex_polygon(point_xy: np.ndarray, poly_ccw: np.ndarray) -> float:
    """Compute signed inward distance from point_xy to a CCW convex polygon.

    Positive values mean strictly inside; negative values mean outside.
    """
    n_verts = len(poly_ccw)
    min_inward = float("inf")
    for idx in range(n_verts):
        p0 = poly_ccw[idx]
        p1 = poly_ccw[(idx + 1) % n_verts]
        edge = p1 - p0
        edge_len = float(np.linalg.norm(edge))
        if edge_len == 0.0:
            continue
        # For CCW polygon, inward normal is [-edge_y, edge_x] / len
        inward_normal = np.array([-edge[1], edge[0]], dtype=float) / edge_len
        dist = float(np.dot(point_xy - p0, inward_normal))
        if dist < min_inward:
            min_inward = dist
    return min_inward


def evaluate_stability(
    config: RobotConfig,
    kin: ManipulatorKinematics,
    q: np.ndarray,
    tank_fill_fractions: dict[str, float],
    accel_xy_mps2: tuple[float, float] = (0.0, 0.0),
    scenario_name: str = "custom",
) -> StabilityReport:
    """Compute total CoG, Zero-Moment Point (ZMP), and support-polygon tipping margin."""
    weighted_pos = config.dry_mass_kg * config.dry_cog_m.copy()
    total_mass = config.dry_mass_kg

    for name, tank in config.tanks.items():
        frac = float(tank_fill_fractions.get(name, 0.0))
        if not 0.0 <= frac <= 1.0:
            raise ValueError(f"Fill fraction for '{name}' must be in [0, 1], got {frac}")
        fluid_mass = frac * tank.max_volume_l * tank.fluid_density_kg_per_l
        total_mass += fluid_mass
        weighted_pos += fluid_mass * tank.center_m

    link_poses, _, _ = kin.forward_kinematics_chain(q)
    for lp in link_poses:
        total_mass += lp.mass_kg
        weighted_pos += lp.mass_kg * lp.com_world_m

    cog = weighted_pos / total_mass
    ax, ay = float(accel_xy_mps2[0]), float(accel_xy_mps2[1])
    # Quasi-static ZMP shift under horizontal acceleration: x_zmp = x_cog - (z_cog / g) * a_x
    zmp_xy = np.array(
        [
            cog[0] - (cog[2] / GRAVITY_MPS2) * ax,
            cog[1] - (cog[2] / GRAVITY_MPS2) * ay,
        ],
        dtype=float,
    )

    margin = _signed_distance_to_convex_polygon(zmp_xy, config.support_polygon_m)
    accel_mag = float(np.hypot(ax, ay))
    max_friction_accel = config.wet_floor_friction_coeff * GRAVITY_MPS2
    slip_sf = max_friction_accel / accel_mag if accel_mag > 1e-6 else float("inf")

    return StabilityReport(
        scenario_name=scenario_name,
        total_mass_kg=float(total_mass),
        cog_world_m=cog,
        zmp_xy_m=zmp_xy,
        inside_support_polygon=(margin >= 0.0),
        tipping_margin_m=float(margin),
        lateral_slip_safety_factor=float(slip_sf),
    )
