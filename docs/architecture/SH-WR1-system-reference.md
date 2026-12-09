# SH-WR1 Autonomous Washroom-Cleaning Robot — System Reference Document

**Document Type:** Robotic Systems Engineering & AI Architecture Reference Document  
**Reference CAD Platform:** `SH-WR1M` Monolith

---

## 1. Project Background and Team Role

- **Project Name:** SH-WR1 Autonomous Washroom-Cleaning Robot
- **Core Objective:** Development of an autonomous commercial service robot engineered to execute routine, heavy-duty sanitation cycles across institutional and commercial washrooms. The project encompasses an end-to-end engineering pipeline, transitioning from baseline concept definition and multidisciplinary digital design toward a functional physical validation prototype.
- **Team Role:** Co-founder and Technical Lead directing the Artificial Intelligence and Robotics engineering tracks. Primary scope covers multi-axis manipulator kinematics, autonomous ground mobility and navigation, computer vision pipelines for surface profiling, and centralized system control logic.

### Core Engineering Distinction

The project enforces strict boundary demarcations across development stages:

1. **Concept Definition:** Establishing target fixture typologies, operational workflows, and sanitary performance requirements.
2. **Engineering Design:** Formulating mechanical linkages, electronics architecture, control loops, and software topology.
3. **Prototype & Validation:** Hardware fabrication, bench-level actuator verification, and deployment in controlled test cells.

> **Design Status Clarification:** The existing 3D CAD model represents the **SH-WR1M Monolith** design reference. It functions strictly as an evolving spatial, geometric, and functional benchmark rather than a verified, production-ready release.

---

## 2. Current Development Stage and Status Matrix

| Subsystem / Functional Area | Status | Technical Detail & Scope |
| --- | --- | --- |
| Team Formation | Started | Core leadership established; AI & Robotics leads active |
| Project Concept | Under development | Workflows, sanitation strategies, and target environments framed |
| Project Documentation | Available | Functional requirements, system architecture drafts, interface specs |
| 3D CAD Model | Created | `SH-WR1M` Monolith reference complete for packaging study |
| Mechanical Design | Under development | Kinematic layouts complete; structural frame and drive under review |
| AI Architecture | Not yet established | Target compute identified; model topology pending hardware selection |
| Robotics Control Architecture | Not yet established | Joint space trajectories mapped; low-level control loops in design |
| Electronics Architecture | Not yet established | Power distribution and communication bus specs under drafting |
| Physical Prototype | Not yet built | Awaiting hardware procurement and simulation milestones |
| Real-World Testing | Not yet started | Dependent on Prototype v1 fabrication and safety validation |

---

## 3. Current CAD Design Architecture (`SH-WR1M` Reference)

The `SH-WR1M` Monolith reference model balances dense hardware packaging, service reach, and operational maneuverability in constrained washroom environments.

### 3.1 Envelope Dimensions and Spatial Packaging

- **Footprint:** `620 mm (Width) × 430 mm (Depth) × 980 mm (Height)`
- **Accessibility Envelope:** Sized to traverse standard `600 mm` partition doorways and compact cubicle layouts without sacrificing tipping margin or payload capability.

### 3.2 Articulated Manipulator and Vertical Lift

- **Kinematic Chain (5-DOF):** Articulated arm comprising:
  - `J1`: Shoulder Yaw
  - `J2`: Shoulder Pitch
  - `J3`: Elbow Pitch
  - `J4`: Wrist Roll
  - `J5`: Wrist Pitch
- **Vertical Travel (Z-Axis):** Integrated Lift Carriage with a rigid Pocket Slide providing continuous elevation adjustments. This ensures operational reach across floor-mounted sanitary fixtures (toilets, urinals) up to high-plane installations (vanities, counters, mirrors).

### 3.3 Floor Cleaning Deck and Base Mobility

- **Active Scrub Assembly:** Low-profile scrub deck positioned ahead of the drive wheels to tackle stuck residue.
- **Fluid Recovery:** Rear squeegee lift mechanism coupled to a suction pickup channel.
- **Edge Coverage:** Peripheral edge-cleaning brush for wall-junction clearing and corner access.
- **Locomotion Configuration:** Differential base paired with high-load castors optimized for zero-radius turning inside stalls.

### 3.4 Subsystem Packaging Modules

- **Modular Chassis Shell:** Impact-resistant, splash-sealed panels with quick-release service latches.
- **Fluid Storage Bay:** Internal volume allocations for clean solution, chemical disinfectant, and recovery wet tanks.
- **Electronics & Compute Core:** Sealed environmental compartment housing main compute, microcontrollers, and sensory buses.
- **Tool Docking Interface:** Dedicated retention sockets for automated end-effector exchange.

### 3.5 Simulation and Analytical Reference Layers

- **Sensory Coverage:** 360-degree LiDAR field-of-view overlays highlighting blind spots around fixture footprints.
- **Stability Verification:** Centre-of-gravity (CoG) vector projection across dynamic support polygons under accelerated motion and varying fluid volumes.
- **Kinematic Guarding:** Arm envelope boundary projections and digital collision envelopes relative to the chassis frame.
- **Structural Inspection:** Layer-separated explosion states for assembly sequence planning and wiring harness paths.

---

## 4. Main Technical Domains

The SH-WR1 initiative integrates seven distinct technical engineering streams:

1. **Robotics:** Dynamic and kinematic arm modeling, trajectory generation, singularity avoidance, joint torque regulation, and motion coordination.
2. **Artificial Intelligence:** High-level cleaning task planning, situational sequencing, dynamic recovery behaviors, and failure-mode handling.
3. **Computer Vision:** Instance segmentation of sanitary ware, multi-spectral surface cleanliness inspection, and optical feature tracking over transparent, high-gloss, and reflective surfaces.
4. **Autonomous Navigation:** Simultaneous Localization and Mapping (SLAM) within dynamic indoor areas, doorway negotiation, wet-floor traction compensation, and path optimization.
5. **Mechanical Engineering:** Structural chassis finite element analysis (FEA), dynamic stability, sealing up to IP-rated thresholds, and actuation packaging.
6. **Electronics and Embedded Systems:** Power distribution unit (PDU) architecture, CAN/Ethernet bus layouts, motor driver integration, and failsafe interlocks.
7. **System Integration:** Hardware-in-the-loop (HIL) orchestration uniting structural, electromechanical, sensory, and algorithmic subsystems.

---

## 5. End-Effector ("Autonomous Hand") Direction Explored

The `J5` wrist interface demands a balance between mechanical durability, chemical resistance, and dexterity. The system departs from high-complexity anthropomorphic hands in favor of specialized, robust tooling.

- **Sealed Modular Interface:** Avoids multi-finger configurations susceptible to moisture ingress, chemical degradation, and joint failure. Replaced with an IP-rated quick-change coupling providing mechanical lock, fluid pass-through, and digital telemetry.
- **Hygienic Tool Decoupling (Add-On Sockets):** To eliminate cross-contamination risks across sanitary fixtures, the robot utilizes segregated end-effector attachments:
  1. **High-RPM Rotary Scrubber:** For stubborn mineral scale and vertical porcelain surfaces.
  2. **Nylon/Silicone Profiled Brush:** Tailored specifically for deep toilet bowl scrubbing.
  3. **Combination Squeegee & Microfiber Wiper:** Dedicated to mirrors, glass partitions, and horizontal solid counters.
- **Integrated Fluid & Gripping Manifold:**
  - **Multi-Channel Fluid Conduit:** Chassis-routed delivery lines supplying high-pressure water, disinfectant spray, and wet vacuum suction directly through the wrist hub.
  - **Rigid Utility Hook / Parallel Clamp:** Auxiliary, high-stiffness 2-finger utility gripper designed to clear physical debris, open unlatched stall doors, and actuate toilet seats and covers without exposing delicate sensors.

---

## 6. Immediate Engineering Roadmap and Next Milestones

```text
[Phase 1] Requirements Definition
  └── Environments, Fixtures, Cycles, Clearances
        │
        ▼
[Phase 2] Subsystem Decomposition & Sourcing
  └── Compute, Actuators, Sensors, Bus Topology
        │
        ▼
[Phase 3] Kinematic, Stability & Collision Simulation
  └── Reachability, Torques, CoG Tipping, Boundary Envelopes
        │
        ▼
[Phase 4] Subsystem Testing & Prototype v1
  └── Bench-level Validation -> Structural Integration -> Test Cells
```

1. **Operational Requirements Definition:** Establish fixed specifications for target facility profiles, operational constraints, door threshold dimensions, minimum stall widths, and per-stall cleaning time budgets.
2. **Subsystem Decomposition and Component Sourcing:** Partition the platform into self-contained hardware modules; finalize bill of materials (BOM) for joint servos, low-profile brushless hub drives, LiDAR/depth cameras, and industrial compute engines.
3. **Kinematic, Stability, and Collision Simulation:** Execute comprehensive digital workspace evaluations inside Gazebo/Isaac Sim. Verify reachability across 5-DOF arm + Z-lift, calculate worst-case wrist torques, confirm dynamic CoG stability margins across shifting tank levels, and implement self-collision boundary avoidance.
4. **Subsystem Bench Testing and Prototype v1 Build:** Assemble benchtop breadboards to evaluate low-level actuator responsiveness, communication bus latency, and pump flow rates prior to chassis fabrication and mechanical prototype integration.
