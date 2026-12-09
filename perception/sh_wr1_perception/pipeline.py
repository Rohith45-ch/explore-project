"""Interfaces for sanitary fixture profiling, specular filtering, and tool routing."""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


class FixtureClass(str, Enum):
    """Supported sanitary ware and washroom environment classes."""

    TOILET_BOWL = "toilet_bowl"
    TOILET_SEAT_COVER = "toilet_seat_cover"
    URINAL_PORCELAIN = "urinal_porcelain"
    VANITY_COUNTER = "vanity_counter"
    SINK_BASIN = "sink_basin"
    MIRROR_GLASS = "mirror_glass"
    GLASS_PARTITION = "glass_partition"
    STALL_DOOR = "stall_door"
    FLOOR_DEBRIS = "floor_debris"


class ToolType(str, Enum):
    """Segregated end-effector attachments for cross-contamination control."""

    NONE = "none"
    ROTARY_SCRUBBER = "TOOL_ROTARY_SCRUBBER"
    TOILET_BRUSH = "TOOL_TOILET_BRUSH"
    SQUEEGEE_WIPER = "TOOL_SQUEEGEE_WIPER"
    UTILITY_GRIPPER = "TOOL_UTILITY_GRIPPER"


_FIXTURE_TOOL_MAP: dict[FixtureClass, ToolType] = {
    FixtureClass.TOILET_BOWL: ToolType.TOILET_BRUSH,
    FixtureClass.URINAL_PORCELAIN: ToolType.ROTARY_SCRUBBER,
    FixtureClass.SINK_BASIN: ToolType.ROTARY_SCRUBBER,
    FixtureClass.VANITY_COUNTER: ToolType.SQUEEGEE_WIPER,
    FixtureClass.MIRROR_GLASS: ToolType.SQUEEGEE_WIPER,
    FixtureClass.GLASS_PARTITION: ToolType.SQUEEGEE_WIPER,
    FixtureClass.TOILET_SEAT_COVER: ToolType.UTILITY_GRIPPER,
    FixtureClass.STALL_DOOR: ToolType.UTILITY_GRIPPER,
    FixtureClass.FLOOR_DEBRIS: ToolType.UTILITY_GRIPPER,
}

_REFLECTIVE_CLASSES = {
    FixtureClass.MIRROR_GLASS,
    FixtureClass.GLASS_PARTITION,
    FixtureClass.URINAL_PORCELAIN,
    FixtureClass.VANITY_COUNTER,
}


@dataclass(frozen=True)
class FixtureDetection:
    """Segmented sanitary fixture observation from perception pipeline."""

    fixture_id: str
    fixture_class: FixtureClass
    center_xyz_m: tuple[float, float, float]
    depth_confidence: float
    residue_score: float


def required_tool_for_fixture(fixture_class: FixtureClass) -> ToolType:
    """Map fixture class to its segregated end-effector tool."""
    return _FIXTURE_TOOL_MAP[fixture_class]


def sanitize_depth_confidence(
    detection: FixtureDetection, min_confidence: float = 0.65
) -> str:
    """Select depth estimation strategy for reflective or transparent surfaces."""
    if detection.fixture_class in _REFLECTIVE_CLASSES and detection.depth_confidence < min_confidence:
        return "planar_prior_fallback"
    if detection.depth_confidence < min_confidence:
        return "reacquire_viewpoint"
    return "direct_rgbd_mesh"


def is_surface_clean(residue_score: float, max_allowed_residue: float = 0.15) -> bool:
    """Evaluate post-cleanliness residue score (0.0 = spotless, 1.0 = heavy soil)."""
    if not 0.0 <= residue_score <= 1.0:
        raise ValueError(f"residue_score must be in [0.0, 1.0], got {residue_score}")
    return residue_score <= max_allowed_residue
