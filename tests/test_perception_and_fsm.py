"""Tests for perception surface profiling and supervisory sanitation FSM."""

from __future__ import annotations

from sh_wr1_control import ControlState, SanitationSupervisor, SupervisorEvent
from sh_wr1_perception import (
    FixtureClass,
    FixtureDetection,
    ToolType,
    required_tool_for_fixture,
    sanitize_depth_confidence,
)


def test_reflective_surface_depth_gating() -> None:
    mirror_low_conf = FixtureDetection(
        fixture_id="mirror_1",
        fixture_class=FixtureClass.MIRROR_GLASS,
        center_xyz_m=(0.66, 0.0, 1.55),
        depth_confidence=0.30,
        residue_score=0.45,
    )
    debris_low_conf = FixtureDetection(
        fixture_id="debris_1",
        fixture_class=FixtureClass.FLOOR_DEBRIS,
        center_xyz_m=(0.50, 0.10, 0.05),
        depth_confidence=0.30,
        residue_score=0.80,
    )
    vanity_high_conf = FixtureDetection(
        fixture_id="vanity_1",
        fixture_class=FixtureClass.VANITY_COUNTER,
        center_xyz_m=(0.70, 0.0, 0.88),
        depth_confidence=0.92,
        residue_score=0.10,
    )

    assert sanitize_depth_confidence(mirror_low_conf) == "planar_prior_fallback"
    assert sanitize_depth_confidence(debris_low_conf) == "reacquire_viewpoint"
    assert sanitize_depth_confidence(vanity_high_conf) == "direct_rgbd_mesh"


def test_nominal_sanitation_cycle_and_rescrub() -> None:
    fsm = SanitationSupervisor()
    assert fsm.step(SupervisorEvent.START_CYCLE) == ControlState.ENTERING_STALL
    assert fsm.step(SupervisorEvent.STALL_ENTERED) == ControlState.INSPECTING_FIXTURES

    assert (
        fsm.step(SupervisorEvent.FIXTURE_SELECTED, fixture=FixtureClass.TOILET_BOWL)
        == ControlState.TOOL_EXCHANGE
    )
    assert (
        fsm.step(SupervisorEvent.TOOL_LOCKED, tool=required_tool_for_fixture(FixtureClass.TOILET_BOWL))
        == ControlState.CLEANING_FIXTURE
    )
    assert fsm.step(SupervisorEvent.CLEANING_PASS_DONE) == ControlState.POST_CLEAN_INSPECTION
    # High residue triggers one re-scrub pass
    assert (
        fsm.step(SupervisorEvent.INSPECTION_REPORTED, residue_score=0.42)
        == ControlState.CLEANING_FIXTURE
    )
    assert fsm.step(SupervisorEvent.CLEANING_PASS_DONE) == ControlState.POST_CLEAN_INSPECTION
    # Clean threshold met -> return to fixture inspection
    assert (
        fsm.step(SupervisorEvent.INSPECTION_REPORTED, residue_score=0.08)
        == ControlState.INSPECTING_FIXTURES
    )
    assert fsm.step(SupervisorEvent.ALL_FIXTURES_DONE) == ControlState.FLOOR_SCRUB_RECOVERY
    assert fsm.step(SupervisorEvent.FLOOR_CYCLE_DONE) == ControlState.EXITING_STALL
    assert fsm.step(SupervisorEvent.STALL_EXITED) == ControlState.IDLE


def test_cross_contamination_block_and_human_safe_pause() -> None:
    fsm = SanitationSupervisor()
    fsm.step(SupervisorEvent.START_CYCLE)
    fsm.step(SupervisorEvent.STALL_ENTERED)
    fsm.step(SupervisorEvent.FIXTURE_SELECTED, fixture=FixtureClass.VANITY_COUNTER)

    # Human enters during tool exchange -> SAFE_PAUSE -> RESUME restores state
    assert fsm.step(SupervisorEvent.HUMAN_DETECTED) == ControlState.SAFE_PAUSE
    assert fsm.step(SupervisorEvent.RESUME) == ControlState.TOOL_EXCHANGE

    # Attempting to lock toilet brush for a vanity counter must trigger FAULT
    assert (
        fsm.step(SupervisorEvent.TOOL_LOCKED, tool=ToolType.TOILET_BRUSH)
        == ControlState.FAULT
    )
    assert "cross_contamination_block" in fsm.ctx.fault_reason
