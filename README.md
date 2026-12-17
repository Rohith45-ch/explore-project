# SH-WR1 Autonomous Washroom-Cleaning Robot

End-to-end engineering repository for **SH-WR1**, an autonomous commercial service robot engineered to execute routine, heavy-duty sanitation cycles across institutional and commercial washrooms.

> **Design Status Clarification:** The **SH-WR1M Monolith** 3D CAD studio (`620 mm L × 430 mm W × 980 mm H`) is an evolving digital packaging prototype rather than a verified, production-ready release. See the full illustrated audit in [`docs/reports/sh-wr1m-cad-and-design-audit.md`](docs/reports/sh-wr1m-cad-and-design-audit.md).

## Repository Categories (Clear-Cut Navigation)

Every subsystem, document, and simulation module is separated by category so you can jump directly to what you need:

### 1. Documentation, Specifications & Reports ([`docs/`](docs/README.md))
| Category | Location | What's Inside | Phase |
| --- | --- | --- | --- |
| **System & Software Architecture** | [`docs/architecture/`](docs/architecture/SH-WR1-system-reference.md) | Master system reference + ROS 2 / AI / perception architecture | Phases 1–2 |
| **Phase 1: Operational Requirements** | [`docs/phase-1/`](docs/phase-1/operational-requirements.md) | Washroom fixtures, `600 mm` doorway rules, sanitation workflows | Phase 1 |
| **Phase 2: BOM & Bus Architecture** | [`docs/phase-2/`](docs/phase-2/subsystem-bom-and-bus-architecture.md) | 48-item BOM (`₹6,90,779`), voltage/stroke reconciliation, buses | Phase 2 |
| **End-Effector & Tooling** | [`docs/end-effector/`](docs/end-effector/autonomous-hand-tooling.md) | `J5` quick-change wrist hub, segregated brushes, utility gripper | Phase 2 |
| **Research & V2 Hybrid Architecture** | [`docs/research/`](docs/research/README.md) | Clean-sheet scrub-deck ADR-001 & [`sh-wr1-hybrid-robot-research.md`](docs/research/sh-wr1-hybrid-robot-research.md) (arm + belly scrubber + side vacuum integration) | Architecture / V2 |
| **Engineering Audits & PDFs** | [`docs/reports/`](docs/reports/README.md) | CAD/BOM audit, Global Benchmark PDF, 16-Company Dossier PDF, Visual Atlas PDF, and categorized `images/` | Phases 1–3 |

### 2. Hardware, CAD & Simulation (`cad/`, `sim/`, `ros2_ws/`)
| Category | Location | What's Inside | Phase |
| --- | --- | --- | --- |
| **3D CAD Reference Notes** | [`cad/`](cad/README.md) | `SH-WR1M` Monolith (`620×430×980 mm`) packaging & inspection layers | Baseline Reference |
| **Kinematics, Stability & Scripts** | [`sim/`](sim/README.md) | `sh_wr1m_params.yaml`, FK/Jacobian/ZMP/torque solvers, URDF generator, and figure/PDF scripts (`sim/scripts/`) | Phase 3 |
| **ROS 2 Description & Control** | [`ros2_ws/`](ros2_ws/README.md) | `sh_wr1_description` URDF/Xacro, `ros2_control` configs, RViz launch files | Phase 3 |

### 3. Autonomy, Electronics & Testing (`perception/`, `control/`, `electronics/`, `tests/`)
| Category | Location | What's Inside | Phase |
| --- | --- | --- | --- |
| **Computer Vision & Inspection** | [`perception/`](perception/README.md) | Fixture segmentation config, specular/mirror depth gating, cleanliness scoring | Phase 2–3 |
| **Sanitation FSM & Recovery** | [`control/`](control/README.md) | Deterministic sanitation cycle FSM, tool-exchange & cross-contamination interlocks | Phase 2–3 |
| **Electronics & Safety Loop** | [`electronics/`](electronics/README.md) | PDU, `CAN-FD`/Ethernet `bus_topology.yaml`, hardware STO safety interlocks | Phase 2 |
| **Automated Verification** | [`tests/`](tests/README.md) | `pytest` suite covering kinematics, ZMP/torques, URDF sync, perception, and FSM | Continuous |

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
