# Robotics Control & AI Task Supervisor (`control/`)

**Status:** Phase 2–3 Supervisory Control & Recovery Scaffold

## Scope

Coordinates high-level washroom sanitation sequencing, segregated tool-exchange interlocks, post-clean inspection loops, and failure-mode recovery behaviors across navigation, Z-lift/5-DOF arm control, and floor scrub deck operations.

## Modules

- [`sh_wr1_control/sanitation_fsm.py`](sh_wr1_control/sanitation_fsm.py): Deterministic finite-state machine enforcing:
  - Cross-contamination safety (rejects commands using wrong tool for a target fixture zone)
  - Quick-change wrist lock verification before arm actuation or spin-up
  - Post-clean residue re-scrubbing (up to `max_rescrub_passes`)
  - Safe-pause / human-entry yield and hardware fault transitions
