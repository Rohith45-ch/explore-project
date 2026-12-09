# Phase 2: Subsystem Decomposition, BOM Framework & Bus Architecture

**Phase Status:** Architecture Draft — Component Sourcing & Vendor Freeze Pending  
**Reference CAD Platform:** `SH-WR1M` Monolith

> **Important Note:** In alignment with the SH-WR1 Status Matrix (`AI Architecture: Not yet established`, `Robotics Control Architecture: Not yet established`, `Electronics Architecture: Not yet established`), no vendor part numbers are prematurely locked here. Instead, this document defines the **modular hardware partitions, interface requirements, and selection criteria** needed to finalize the Phase 2 Bill of Materials (BOM).

---

## 1. Self-Contained Hardware Module Decomposition

| Module ID | Subsystem | Core Components | Key Engineering Interfaces |
| --- | --- | --- | --- |
| `MOD-MOB` | Ground Mobility & Floor Deck | Differential brushless hub/gear drives, high-load castors, front active scrub deck, rear squeegee actuator + suction channel, edge brush | CAN/CAN-FD motor commands, wheel encoders, deck lift limit switches, 24V/48V power |
| `MOD-LIFT` | Vertical Lift Carriage (Z-Axis) | Rigid Pocket Slide linear guide, lead/ball screw or belt stage, absolute homing/limit sensors, holding brake | Step/dir or CANopen/EtherCAT servo interface, top/bottom hardware limit interlocks |
| `MOD-ARM` | 5-DOF Manipulator (`J1–J5`) | Shoulder Yaw (`J1`), Shoulder Pitch (`J2`), Elbow Pitch (`J3`), Wrist Roll (`J4`), Wrist Pitch (`J5`) joint actuators + internal cable/fluid routing | Deterministic closed-loop fieldbus (CAN-FD / EtherCAT), joint torque/current sensing |
| `MOD-EE` | Autonomous Hand & Tooling | IP-rated `J5` quick-change lock, multi-channel fluid slip/manifold, telemetry pins, 2-finger rigid utility gripper, 3 tool dock sockets | Digital tool-ID handshake, lock engagement sensor, gripper open/close actuation |
| `MOD-FLU` | Fluid Storage & Delivery Bay | Clean water tank, disinfectant tank, wet recovery vacuum tank, dosing pumps, solenoid manifold, vacuum turbine, level/flow sensors | PWM/MOSFET pump drivers, tank level interlocks, valve manifold control |
| `MOD-SEN` | Perception & Navigation Suite | `360°` 2D/3D LiDAR, RGB-D / stereo cameras (arm/mast), IMU, wheel odometry, multi-spectral / optical cleanliness sensor, ultrasonic/cliff proximity | Gigabit Ethernet (LiDAR/cameras), USB3/MIPI/GMSL2, CAN/SPI (IMU) |
| `MOD-CMP` | Compute & Real-Time Control Core | High-level AI/CV compute node (e.g., Jetson Orin class or rugged industrial x86 + GPU) + real-time safety/motion MCU | Ethernet backbone to compute; deterministic CAN-FD/EtherCAT to actuators & PDU |
| `MOD-PDU` | Power & Safety Interlocks | Battery pack (LiFePO4 / industrial Li-ion, `TBD` Wh), BMS, isolated DC-DC rails, E-Stop loop, STO (Safe Torque Off), leak/tilt interlocks | Hardware E-Stop relay loop independent of compute OS |

---

## 2. Selection Criteria for BOM Sourcing (`TBD` Vendor Freeze)

1. **Manipulator Actuators (`J1–J5` + Z-Lift):**
   - Must support worst-case static + dynamic contact scrubbing torques determined in Phase 3 (`sim/scripts/run_phase3_analysis.py`) with `≥ 1.5×` continuous torque margin and mechanical brake/self-locking on `Z-Lift` and `J2/J3` under power loss.
   - Sealed housing (`≥ IP65` recommended at `J4/J5`) due to washroom chemical spray proximity.
2. **Drive Motors & Castors:**
   - Low-profile brushless hub or compact geared drives sized for zero-radius turning inside stalls on wet tile (`μ_wet` traction compensation).
   - High-load castors rated for total robot wet mass (`dry mass + full tank payload`).
3. **Sensors for Reflective / Glossy Surfaces:**
   - `360°` LiDAR positioned to minimize blind spots around fixture bases (validated via Phase 3 LiDAR FOV layer).
   - Depth sensing strategy evaluated specifically against specular/transparent surfaces (mirrors, glass partitions, wet porcelain), pairing stereo/active-IR or multi-angle fusion with polarization/multi-spectral inspection.

---

## 3. Communication Bus & Power Topology

Detailed machine-readable port/bus mappings live in [`electronics/bus_topology.yaml`](../../electronics/bus_topology.yaml). Summary topology:

- **High-Bandwidth Sensory & Compute Plane (Gigabit Ethernet / GMSL2 / USB3):**
  - `360° LiDAR` → Main Compute (`GbE`)
  - `Vision / Multi-spectral Inspection Cameras` → Main Compute (`GMSL2 / USB3 / GbE`)
- **Deterministic Real-Time Control Plane (CAN-FD or EtherCAT):**
  - Main Compute ↔ Real-Time Motion MCU ↔ (`J1–J5` joints, `Z-Lift`, `Base Left/Right Drives`, `J5 Wrist Tool Interface`, `Fluidics/Deck MCU`)
- **Hardware Safety Interlock Plane (Hardwired 24V Dual-Channel):**
  - Physical E-Stop buttons + bumper/collision switches + fluid leak sensor → Hardware Safety Relay → STO (Safe Torque Off) to drives, arm, Z-lift, and high-pressure pump power rail.
