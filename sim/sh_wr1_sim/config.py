"""Configuration loader and validator for SH-WR1M parameters."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import yaml

DEFAULT_CONFIG_PATH = (
    Path(__file__).resolve().parents[1] / "config" / "sh_wr1m_params.yaml"
)


@dataclass(frozen=True)
class JointSpec:
    """Single kinematic joint and attached link parameters."""

    name: str
    joint_type: str
    origin_xyz: np.ndarray
    axis_xyz: np.ndarray
    lower_limit: float
    upper_limit: float
    max_effort: float
    link_name: str
    link_mass_kg: float
    link_com_local_m: np.ndarray
    link_length_m: float
    capsule_radius_m: float


@dataclass(frozen=True)
class TankSpec:
    """Fluid tank volumetric and spatial definition."""

    name: str
    max_volume_l: float
    fluid_density_kg_per_l: float
    center_m: np.ndarray


@dataclass(frozen=True)
class FixtureZone:
    """Target washroom fixture workspace sample and expected scrubbing force."""

    name: str
    target_xyz_m: np.ndarray
    max_position_error_m: float
    contact_force_n: np.ndarray


@dataclass(frozen=True)
class CollisionBox:
    """Axis-aligned collision bounding box in base_footprint frame."""

    name: str
    min_m: np.ndarray
    max_m: np.ndarray


@dataclass(frozen=True)
class LidarSpec:
    """2D/3D LiDAR mounting pose in base_footprint frame."""

    name: str
    xyz_m: np.ndarray


@dataclass(frozen=True)
class RobotConfig:
    """Validated SH-WR1M system configuration loaded from YAML."""

    length_m: float
    width_m: float
    height_m: float
    doorway_width_m: float
    min_doorway_side_clearance_m: float
    dry_mass_kg: float
    dry_cog_m: np.ndarray
    collision_boxes: list[CollisionBox]
    wheel_radius_m: float
    wheel_width_m: float
    wheel_track_m: float
    drive_wheel_x_m: float
    castor_radius_m: float
    max_linear_accel_mps2: float
    wet_floor_friction_coeff: float
    support_polygon_m: np.ndarray
    lidars: list[LidarSpec]
    tanks: dict[str, TankSpec]
    joints: list[JointSpec]
    tool_origin_xyz: np.ndarray
    tool_link_name: str
    tool_mass_kg: float
    tool_com_local_m: np.ndarray
    tool_capsule_radius_m: float
    presets_deg_mm: dict[str, list[float]]
    fixture_zones: dict[str, FixtureZone]


def _vec(values: list[float], expected_len: int = 3) -> np.ndarray:
    arr = np.asarray(values, dtype=float)
    if arr.shape != (expected_len,):
        raise ValueError(f"Expected vector of length {expected_len}, got {arr.shape}")
    return arr


def load_config(path: str | Path | None = None) -> RobotConfig:
    """Load and validate the SH-WR1M configuration YAML file."""
    cfg_path = Path(path) if path is not None else DEFAULT_CONFIG_PATH
    with cfg_path.open("r", encoding="utf-8") as handle:
        raw: dict[str, Any] = yaml.safe_load(handle)

    chassis = raw["chassis"]
    mob = raw["mobility"]
    manip = raw["manipulator"]
    flange = manip["tool_flange"]

    tanks = {
        name: TankSpec(
            name=name,
            max_volume_l=float(t["max_volume_l"]),
            fluid_density_kg_per_l=float(t["fluid_density_kg_per_l"]),
            center_m=_vec(t["center_m"]),
        )
        for name, t in raw["fluid_tanks"].items()
    }

    joints = []
    for j in manip["joints"]:
        jtype = j["type"]
        if jtype not in {"prismatic", "revolute"}:
            raise ValueError(f"Unsupported joint type '{jtype}' for {j['name']}")
        joints.append(
            JointSpec(
                name=j["name"],
                joint_type=jtype,
                origin_xyz=_vec(j["origin_xyz"]),
                axis_xyz=_vec(j["axis_xyz"]),
                lower_limit=float(j["lower_limit"]),
                upper_limit=float(j["upper_limit"]),
                max_effort=float(j["max_effort"]),
                link_name=j["link_name"],
                link_mass_kg=float(j["link_mass_kg"]),
                link_com_local_m=_vec(j["link_com_local_m"]),
                link_length_m=float(j["link_length_m"]),
                capsule_radius_m=float(j["capsule_radius_m"]),
            )
        )

    fixtures = {
        name: FixtureZone(
            name=name,
            target_xyz_m=_vec(fz["target_xyz_m"]),
            max_position_error_m=float(fz["max_position_error_m"]),
            contact_force_n=_vec(fz["contact_force_n"]),
        )
        for name, fz in raw["fixture_zones"].items()
    }

    poly = np.asarray(mob["support_polygon_m"], dtype=float)
    if poly.ndim != 2 or poly.shape[1] != 2 or poly.shape[0] < 3:
        raise ValueError("support_polygon_m must be an Nx2 array with N >= 3")

    collision_boxes = [
        CollisionBox(
            name=str(box["name"]),
            min_m=_vec(box["min_m"]),
            max_m=_vec(box["max_m"]),
        )
        for box in chassis["collision_boxes"]
    ]

    lidars = [
        LidarSpec(name=str(item["name"]), xyz_m=_vec(item["xyz_m"]))
        for item in raw.get("sensors", {}).get("dual_lidars", [])
    ]

    presets = {
        str(name): [float(v) for v in vals]
        for name, vals in raw.get("presets_deg_mm", {}).items()
    }

    return RobotConfig(
        length_m=float(chassis["length_m"]),
        width_m=float(chassis["width_m"]),
        height_m=float(chassis["height_m"]),
        doorway_width_m=float(chassis["doorway_width_m"]),
        min_doorway_side_clearance_m=float(chassis["min_doorway_side_clearance_m"]),
        dry_mass_kg=float(chassis["dry_mass_kg"]),
        dry_cog_m=_vec(chassis["dry_cog_m"]),
        collision_boxes=collision_boxes,
        wheel_radius_m=float(mob["wheel_radius_m"]),
        wheel_width_m=float(mob["wheel_width_m"]),
        wheel_track_m=float(mob["wheel_track_m"]),
        drive_wheel_x_m=float(mob["drive_wheel_x_m"]),
        castor_radius_m=float(mob["castor_radius_m"]),
        max_linear_accel_mps2=float(mob["max_linear_accel_mps2"]),
        wet_floor_friction_coeff=float(mob["wet_floor_friction_coeff"]),
        support_polygon_m=poly,
        lidars=lidars,
        tanks=tanks,
        joints=joints,
        tool_origin_xyz=_vec(flange["origin_xyz"]),
        tool_link_name=str(flange["link_name"]),
        tool_mass_kg=float(flange["default_tool_mass_kg"]),
        tool_com_local_m=_vec(flange["default_tool_com_local_m"]),
        tool_capsule_radius_m=float(flange["capsule_radius_m"]),
        presets_deg_mm=presets,
        fixture_zones=fixtures,
    )
