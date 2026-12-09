"""SH-WR1 computer vision interface and surface profiling pipeline."""

from .pipeline import (
    FixtureClass,
    FixtureDetection,
    ToolType,
    is_surface_clean,
    required_tool_for_fixture,
    sanitize_depth_confidence,
)

__all__ = [
    "FixtureClass",
    "FixtureDetection",
    "ToolType",
    "is_surface_clean",
    "required_tool_for_fixture",
    "sanitize_depth_confidence",
]
