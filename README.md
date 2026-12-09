# SH-WR1 Autonomous Washroom-Cleaning Robot

End-to-end engineering repository for **SH-WR1**, an autonomous commercial service robot engineered to execute routine, heavy-duty sanitation cycles across institutional and commercial washrooms.

> **Design Status Clarification:** The existing **SH-WR1M Monolith** 3D CAD model (`620 mm × 430 mm × 980 mm`) is an evolving spatial, geometric, and functional reference benchmark rather than a verified, production-ready release. All numerical parameters in `sim/config/sh_wr1m_params.yaml` not explicitly fixed by the baseline CAD envelope are **Phase 1–3 engineering simulation estimates** pending final BOM sourcing and CAD mass-property export.

## Repository Structure

| Directory | Purpose | Phase |
| --- | --- | --- |
| [`docs/`](docs/architecture/SH-WR1-system-reference.md) | System reference, Phase 1 requirements, Phase 2 BOM/bus specs, AI/ROS 2 architecture, end-effector tooling | Phases 1–2 |
| [`cad/`](cad/README.md) | `SH-WR1M` Monolith CAD reference notes, packaging envelopes, inspection layers | Baseline Reference |
| [`sim/`](sim/README.md) | Parametric `SH-WR1M` configuration, 5-DOF + Z-lift FK/Jacobian kinematics, dynamic CoG stability, joint torque & self-collision checks | Phase 3 |
| [`ros2_ws/`](ros2_ws/README.md) | ROS 2 workspace containing `sh_wr1_description` URDF/Xacro, `ros2_control` configs, and launch files | Phase 3 |
| [`perception/`](perception/README.md) | Computer vision & multi-spectral surface inspection interfaces (transparent/reflective surface handling) | Phase 2–3 |
| [`control/`](control/README.md) | Sanitation cycle finite-state machine, tool-exchange sequencing, and recovery policy scaffold | Phase 2–3 |
| [`electronics/`](electronics/README.md) | Power distribution unit (PDU), CAN/Ethernet bus topology, safety interlock specification | Phase 2 |
| [`tests/`](tests/) | Automated `pytest` verification for kinematics, CoG tipping margin, joint torques, URDF validity, perception, and control FSM | Continuous |

## Development Status Matrix

| Subsystem / Functional Area | Status | Technical Detail & Scope |
| --- | --- | --- |
| Team Formation | Started | Core leadership established; AI & Robotics leads active |
| Project Concept | Under development | Workflows, sanitation strategies, and target environments framed |
| Project Documentation | Available | Functional requirements, system architecture drafts, interface specs |
| 3D CAD Model | Created | `SH-WR1M` Monolith reference complete for packaging study |
| Mechanical Design | Under development | Kinematic layouts complete; structural frame and drive under review |
| AI Architecture | Not yet established | Baseline software topology drafted; model topology pending compute/sensor freeze |
| Robotics Control Architecture | Not yet established | Joint-space & Z-lift kinematics modeled; low-level control loops in design |
| Electronics Architecture | Not yet established | Power distribution and CAN/Ethernet bus topology drafted |
| Physical Prototype | Not yet built | Awaiting Phase 3 simulation sign-off and Phase 4 hardware procurement |
| Real-World Testing | Not yet started | Dependent on Prototype v1 fabrication and safety validation |

## Quickstart (Simulation & Tests)

Run the automated test suite and Phase 3 kinematic/stability analysis from the repository root:

```bash
pytest
python3 sim/scripts/run_phase3_analysis.py
```

To regenerate the standalone URDF (`ros2_ws/src/sh_wr1_description/urdf/sh_wr1m.urdf`) from `sim/config/sh_wr1m_params.yaml`:

```bash
python3 -m sh_wr1_sim.urdf_generator
```
