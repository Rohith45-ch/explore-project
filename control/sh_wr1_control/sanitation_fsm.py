"""Supervisory sanitation cycle FSM with hygienic tool & safety interlocks."""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

from sh_wr1_perception import FixtureClass, ToolType, is_surface_clean, required_tool_for_fixture


class ControlState(str, Enum):
    """High-level sanitation mission states."""

    IDLE = "idle"
    ENTERING_STALL = "entering_stall"
    INSPECTING_FIXTURES = "inspecting_fixtures"
    TOOL_EXCHANGE = "tool_exchange"
    CLEANING_FIXTURE = "cleaning_fixture"
    POST_CLEAN_INSPECTION = "post_clean_inspection"
    FLOOR_SCRUB_RECOVERY = "floor_scrub_recovery"
    EXITING_STALL = "exiting_stall"
    SAFE_PAUSE = "safe_pause"
    FAULT = "fault"


class SupervisorEvent(str, Enum):
    """Events driving state transitions in the sanitation supervisor."""

    START_CYCLE = "start_cycle"
    STALL_ENTERED = "stall_entered"
    FIXTURE_SELECTED = "fixture_selected"
    TOOL_LOCKED = "tool_locked"
    TOOL_LOCK_FAILED = "tool_lock_failed"
    CLEANING_PASS_DONE = "cleaning_pass_done"
    INSPECTION_REPORTED = "inspection_reported"
    ALL_FIXTURES_DONE = "all_fixtures_done"
    FLOOR_CYCLE_DONE = "floor_cycle_done"
    STALL_EXITED = "stall_exited"
    HUMAN_DETECTED = "human_detected"
    RESUME = "resume"
    CRITICAL_FAULT = "critical_fault"
    RESET = "reset"


@dataclass
class SanitationContext:
    """Mutable runtime state tracked during a washroom stall cycle."""

    state: ControlState = ControlState.IDLE
    previous_state: ControlState | None = None
    active_tool: ToolType = ToolType.NONE
    tool_lock_verified: bool = False
    target_fixture: FixtureClass | None = None
    rescrub_attempts: int = 0
    max_rescrub_passes: int = 2
    last_residue_score: float = 1.0
    tool_exchange_retries: int = 0
    max_tool_exchange_retries: int = 2
    fault_reason: str = ""


class SanitationSupervisor:
    """Finite-state machine enforcing safe sequencing and cross-contamination rules."""

    def __init__(self, context: SanitationContext | None = None) -> None:
        self.ctx = context if context is not None else SanitationContext()

    def step(
        self,
        event: SupervisorEvent,
        *,
        fixture: FixtureClass | None = None,
        tool: ToolType | None = None,
        residue_score: float | None = None,
        fault_reason: str = "",
    ) -> ControlState:
        """Advance supervisory state machine on an incoming event."""
        if event == SupervisorEvent.CRITICAL_FAULT:
            self.ctx.state = ControlState.FAULT
            self.ctx.fault_reason = fault_reason or "unspecified_critical_fault"
            self.ctx.tool_lock_verified = False
            return self.ctx.state

        if event == SupervisorEvent.HUMAN_DETECTED and self.ctx.state not in {
            ControlState.IDLE,
            ControlState.FAULT,
            ControlState.SAFE_PAUSE,
        }:
            self.ctx.previous_state = self.ctx.state
            self.ctx.state = ControlState.SAFE_PAUSE
            return self.ctx.state

        if event == SupervisorEvent.RESUME and self.ctx.state == ControlState.SAFE_PAUSE:
            self.ctx.state = self.ctx.previous_state or ControlState.IDLE
            self.ctx.previous_state = None
            return self.ctx.state

        if event == SupervisorEvent.RESET and self.ctx.state == ControlState.FAULT:
            self.ctx.state = ControlState.IDLE
            self.ctx.fault_reason = ""
            self.ctx.rescrub_attempts = 0
            self.ctx.tool_exchange_retries = 0
            return self.ctx.state

        return self._dispatch_nominal(
            event, fixture=fixture, tool=tool, residue_score=residue_score
        )

    def _dispatch_nominal(
        self,
        event: SupervisorEvent,
        *,
        fixture: FixtureClass | None,
        tool: ToolType | None,
        residue_score: float | None,
    ) -> ControlState:
        state = self.ctx.state

        if state == ControlState.IDLE and event == SupervisorEvent.START_CYCLE:
            self.ctx.state = ControlState.ENTERING_STALL
            return self.ctx.state

        if state == ControlState.ENTERING_STALL and event == SupervisorEvent.STALL_ENTERED:
            self.ctx.state = ControlState.INSPECTING_FIXTURES
            return self.ctx.state

        if state == ControlState.INSPECTING_FIXTURES:
            if event == SupervisorEvent.FIXTURE_SELECTED:
                if fixture is None:
                    raise ValueError("FIXTURE_SELECTED requires a FixtureClass")
                self.ctx.target_fixture = fixture
                self.ctx.rescrub_attempts = 0
                needed_tool = required_tool_for_fixture(fixture)
                if self.ctx.active_tool == needed_tool and self.ctx.tool_lock_verified:
                    self.ctx.state = ControlState.CLEANING_FIXTURE
                else:
                    self.ctx.tool_lock_verified = False
                    self.ctx.tool_exchange_retries = 0
                    self.ctx.state = ControlState.TOOL_EXCHANGE
                return self.ctx.state
            if event == SupervisorEvent.ALL_FIXTURES_DONE:
                self.ctx.target_fixture = None
                self.ctx.state = ControlState.FLOOR_SCRUB_RECOVERY
                return self.ctx.state

        if state == ControlState.TOOL_EXCHANGE:
            if event == SupervisorEvent.TOOL_LOCKED:
                if self.ctx.target_fixture is None or tool is None:
                    raise ValueError("TOOL_LOCKED requires active target_fixture and tool")
                expected_tool = required_tool_for_fixture(self.ctx.target_fixture)
                if tool != expected_tool:
                    # Cross-contamination prevention: block mismatched tool engagement
                    self.ctx.state = ControlState.FAULT
                    self.ctx.fault_reason = (
                        f"cross_contamination_block: {tool.value} != {expected_tool.value}"
                    )
                    self.ctx.tool_lock_verified = False
                    return self.ctx.state
                self.ctx.active_tool = tool
                self.ctx.tool_lock_verified = True
                self.ctx.state = ControlState.CLEANING_FIXTURE
                return self.ctx.state
            if event == SupervisorEvent.TOOL_LOCK_FAILED:
                self.ctx.tool_exchange_retries += 1
                self.ctx.tool_lock_verified = False
                if self.ctx.tool_exchange_retries > self.ctx.max_tool_exchange_retries:
                    self.ctx.state = ControlState.FAULT
                    self.ctx.fault_reason = "tool_lock_retry_exhausted"
                return self.ctx.state

        if state == ControlState.CLEANING_FIXTURE and event == SupervisorEvent.CLEANING_PASS_DONE:
            self.ctx.state = ControlState.POST_CLEAN_INSPECTION
            return self.ctx.state

        if (
            state == ControlState.POST_CLEAN_INSPECTION
            and event == SupervisorEvent.INSPECTION_REPORTED
        ):
            if residue_score is None:
                raise ValueError("INSPECTION_REPORTED requires residue_score")
            self.ctx.last_residue_score = residue_score
            if is_surface_clean(residue_score):
                self.ctx.state = ControlState.INSPECTING_FIXTURES
                return self.ctx.state
            if self.ctx.rescrub_attempts < self.ctx.max_rescrub_passes:
                self.ctx.rescrub_attempts += 1
                self.ctx.state = ControlState.CLEANING_FIXTURE
                return self.ctx.state
            # Escalate persistent residue safely without infinite scrubbing loop
            self.ctx.state = ControlState.INSPECTING_FIXTURES
            return self.ctx.state

        if (
            state == ControlState.FLOOR_SCRUB_RECOVERY
            and event == SupervisorEvent.FLOOR_CYCLE_DONE
        ):
            self.ctx.state = ControlState.EXITING_STALL
            return self.ctx.state

        if state == ControlState.EXITING_STALL and event == SupervisorEvent.STALL_EXITED:
            self.ctx.state = ControlState.IDLE
            return self.ctx.state

        raise RuntimeError(f"Invalid transition: state={state.value}, event={event.value}")
