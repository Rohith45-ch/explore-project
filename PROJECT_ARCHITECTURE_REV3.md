# Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0 Architecture

> **Status:** Authoritative Rev 3.0 Baseline & Project Context  
> **Scope:** Single physically integrated autonomous mobile manipulator  
> **Legacy Notice:** [sh_wr1_interactive_cad.html](file:///home/rishiraj/Chitti%20Robo/sh_wr1_interactive_cad.html) is an earlier **Rev 2.0 / 48 V transition** CAD viewer (`sh_wr1_v2_detailed.step`) and is **not** authoritative for Rev 3.0.

---

## 1. Core Definition of the Hybrid Robot

The **Hybrid Autonomous Washroom Cleaning Robot (Rev 3.0)** is **ONE physically integrated autonomous machine** (a mobile manipulator) combining two functional systems in the same chassis:

- **Floor-Cleaning System (`V1` subsystem):** Integrated into the robot's mobile base; provides locomotion and navigation, cleans the washroom floor, and structurally supports the rest of the integrated machine.
- **Robotic-Arm System (`V2` subsystem):** Physically bolted onto the same robot at a `960 mm` shoulder mounting height; cleans Western toilets, urinals, washbasins, taps, mirrors, and compatible fixtures using an arm-mounted camera and dedicated cleaning tools in coordination with the mobile base.

**Hybrid = Floor-cleaning functionality + Robotic-arm fixture-cleaning functionality in ONE integrated robot.**

### Subsystem Boundary Rule (`V1` vs. `V2`)
- `V1` and `V2` are **internal subsystem identifiers**, not separate machines.
- `V1` is **not** a separate floor-cleaning robot.
- `V2` is **not** a separate robotic-arm robot and is never brought to or docked onto another robot.
- Power, computing, navigation, chemical storage, cleaning pods, water/wastewater handling, and safety interlocks are **shared robot-wide systems** serving the entire machine.

---

## 2. Integrated System Architecture (Rev 3.0)

```text
HYBRID AUTONOMOUS WASHROOM CLEANING ROBOT (Rev 3.0 — Single Machine)
│
├── Mobile Base and Floor-Cleaning Subsystem (V1 — Bottom & Lower Chassis)
│   ├── Chassis and mobility (640 × 430 × 1120 mm overall robot envelope)
│   ├── Two swerve wheel pods (supporting sideways crab movement) + passive support castors
│   ├── Bottom four-brush floor-cleaning mechanism (underside/front-bottom cleaning zone)
│   └── Base navigation sensors (includes base Orbbec 335Le)
│
├── Robotic-Arm and Fixture-Cleaning Subsystem (V2 — Upper Section)
│   ├── Six-joint, six-degree-of-freedom (6-DOF) articulated robotic arm (2 × RS04, 2 × RS03, 2 × RS02 @ 960 mm shoulder height; no pocket-lift rail)
│   ├── Arm-mounted camera (Orbbec 335Le + inspection shutter)
│   ├── Cleaning tools
│   └── Fixture-cleaning operations
│
├── Shared Power and Electronics (Lower Battery + Protected Middle Electronics)
│   ├── 48 V, 30 Ah battery (positioned low in lower chassis)
│   ├── Board 2: NVIDIA Jetson Orin Nano (CM5 removed; protected middle section)
│   ├── Board 2: STM32 microcontroller
│   └── Board 2: 4G modem
│
├── Shared Cleaning Infrastructure
│   ├── Chemical storage and delivery (16 L provisional space; strictly isolated chemical lines)
│   ├── Three colour-coded cleaning pods (replaces earlier shared self-wash cup)
│   └── Water and wastewater systems (dirty-water tank & vacuum removed; recovery alternative TBD)
│
└── Shared Intelligence and Safety
    ├── Navigation and whole-body coordination
    ├── Computer vision (Jetson Orin Nano + dual Orbbec 335Le; in-memory privacy processing)
    ├── Occupancy verification (fail-closed stall check; uncertain != empty)
    └── Emergency and safety interlocks
```

```mermaid
flowchart TB
    subgraph ROBOT["HYBRID AUTONOMOUS WASHROOM CLEANING ROBOT — REV 3.0 (One Integrated Machine)"]
        direction TB
        subgraph SUB_TOP["Coordinated Functional Subsystems"]
            direction LR
            V1["Mobile Base & Floor-Cleaning Subsystem (V1)<br/>• Bottom 4-Brush Floor Scrubber (Z=0..135 mm)<br/>• 2 × Swerve Wheel Pods + Passive Castors<br/>• Lower Chassis (640 × 430 × 1120 mm)<br/>• Base Navigation Sensors (Orbbec 335Le)"]
            V2["Robotic-Arm & Fixture-Cleaning Subsystem (V2)<br/>• Upper Section @ 960 mm Shoulder Mount (No Pocket-Lift Rail)<br/>• 6-Joint, 6-DOF Articulated Arm: 2×RS04, 2×RS03, 2×RS02<br/>• Arm Orbbec 335Le + Inspection Shutter<br/>• Cleaning Tools & Fixture Operations"]
            V1 <-->|"Rigid Structural Mount @ 960 mm<br/>+ Coordinated Base-Arm Positioning"| V2
        end

        subgraph SHARED["Shared Robot-Wide Infrastructure & Intelligence"]
            direction LR
            PWR["Shared Power & Electronics<br/>• 48 V, 30 Ah Battery<br/>• Board 2: Jetson Orin Nano<br/>• Board 2: STM32<br/>• Board 2: 4G Modem<br/>(CM5 Removed)"]
            CLN["Shared Cleaning Infrastructure<br/>• 16 L Chemical Storage (Provisional)<br/>• Isolated Chemical Pumps/Lines/Outlets<br/>• 3 × Colour-Coded Cleaning Pods<br/>• Engineered Wastewater Recovery (TBD)"]
            INT["Shared Intelligence & Safety<br/>• Navigation & Whole-Body Coordination<br/>• In-Memory Computer Vision<br/>• Fail-Closed Occupancy Verification<br/>• E-Stop & Chemical/Shutter Interlocks"]
        end

        PWR --- V1 & V2
        CLN --- V1 & V2
        INT --- V1 & V2
    end
```

---

## 3. Confirmed Rev 3.0 Baseline Specifications

| Domain | Confirmed Rev 3.0 Baseline | Notes / Verification Status |
| :--- | :--- | :--- |
| **Overall Envelope** | `640 × 430 × 1120 mm` | Verify against final Rev 3.0 mechanical CAD. |
| **Battery** | `48 V, 30 Ah` | Cell chemistry, BMS limits, and charging interface TBD. |
| **Mobility** | Two swerve wheel pods (crab movement capable) | Wheel/steering SKUs, drivers, and passive support castors/skids TBD. |
| **Robotic Arm** | **Six-joint, six-degree-of-freedom (6-DOF) articulated robotic arm**: `2 × RS04`, `2 × RS03`, `2 × RS02` | Occupies upper section (`960 mm` shoulder mounting height). Pocket-lift rail removed. Exact joint order, axis orientation, actuator assignment, link lengths, joint limits, and tool coupler must be verified before finalizing CAD/URDF. |
| **Compute & Control** | Board 2: `Jetson Orin Nano` + `STM32` + `4G modem` | `Raspberry Pi CM5` removed. Exact MCU/Orin SKUs and Board 1 (if present) TBD. |
| **Cameras** | Two `Orbbec 335Le` RGB-D cameras | Arm camera includes inspection shutter gated by empty-stall check. |
| **Cleaning Pods** | Three colour-coded cleaning pods | Replaces earlier shared self-wash cup. Pod-to-chemical mapping TBD. |
| **Chemical Storage** | `16 L` space (provisional: `6 L` neutral detergent, `7 L` HOCl disinfectant, `2 L` acid descaler, `1 L` glass cleaner) | Preliminary allocation only; must be validated against SDS, concentrations, and consumption. Separate lines mandatory; **never mix acid descaler with HOCl/chlorine disinfectants**. |
| **Wastewater Recovery** | Dirty-water tank and vacuum removed | Engineered alternative for collecting contaminated wastewater is **required and TBD**. |

---

## 4. Coordinated Operational Workflow (Single Machine)

Floor cleaning (`V1`) and fixture cleaning (`V2`) are coordinated phases executed by the **same integrated robot**:

1. **Undock & Enter Washroom:** Robot departs its charging/docking station with the arm stowed and shutter closed.
2. **Environment & Occupancy Check:** Shared intelligence uses onboard sensors to verify obstacles, doors, and stall/room occupancy (`uncertain != empty`).
3. **Floor-Cleaning Operations (`V1`):** The robot navigates the washroom using its swerve pods (including crab motion near walls/stalls) and cleans the floor while managing contaminated wastewater via the engineered recovery system.
4. **Base Alignment for Fixture Cleaning (`V1` → `V2` coordination):** The robot positions itself at the required standoff pose in front of a toilet, urinal, washbasin, tap, or mirror and locks/stabilizes the base.
5. **Fail-Closed Occupancy Gate & Shutter Open:** Shared safety logic verifies the stall is empty; only then does the arm camera's inspection shutter open.
6. **Vision-Guided Fixture Cleaning (`V2`):** The arm-mounted `Orbbec 335Le` identifies the fixture and dirt/stains/scale in memory, accesses the matching colour-coded pod/isolated chemical line, and executes controlled cleaning strokes.
7. **Post-Cleaning Inspection & Retry:** The vision system inspects the cleaned surface in memory (discarding frames for privacy) and triggers a retry pass if needed, then closes the shutter, rinses/stores the tool in the appropriate colour-coded pod, and stows the arm.
8. **Return to Dock:** Once floor and fixture tasks are complete, the robot navigates back to its designated docking/charging station and reports status over the 4G modem (without identifiable images or video).

---

## 5. Legacy Conflict Log (`sh_wr1_interactive_cad.html` vs. Rev 3.0)

[sh_wr1_interactive_cad.html](file:///home/rishiraj/Chitti%20Robo/sh_wr1_interactive_cad.html) represents an older **Rev 2.0 / 48 V transition** snapshot (`SH-WR1M Monolith`, `sh_wr1_v2_detailed.step`) and contradicts Rev 3.0 in the following areas:

- **Dimensions:** `620 × 430 × 980 mm` UI / `650 × 500 × 840 mm` frame vs. Rev 3.0 `640 × 430 × 1120 mm`.
- **Mobility:** Differential drive wheels + castors (`DRV-01..DRV-04`) vs. Rev 3.0 two swerve wheel pods.
- **Arm & Lift:** Pocket-lift rail (`LFT-01`) + telescopic slide (`LFT-02`) + 5-DOF Damiao arm (`DM-J8009P` / `DM-J4340P`) vs. Rev 3.0 pocket-lift removed + 6-motor `RS04/RS03/RS02` arm at `960 mm`.
- **Compute:** `CMP-01_CM5_ORIN` + `CMP-01_JETSON` + `PIB1` (`24 V` max) vs. Rev 3.0 Board 2 (`Jetson Orin Nano + STM32 + 4G`, `CM5` removed).
- **Cameras:** `Orbbec Gemini 335` + `Gemini E` / `335LE` vs. Rev 3.0 dual `Orbbec 335Le`.
- **Wash & Tanks:** Shared `EXC-10_VORTEX_WASH_CUP`, `10 L` clean + `12 L` dirty tank + `WS9290`/`116157` vacuum vs. Rev 3.0 three colour-coded pods, `16 L` chemical space, and dirty-water tank/vacuum removed.

---

## 6. Open Engineering Decisions & Missing Specifications (TBD)

1. **Wastewater Recovery Alternative:** Engineered mechanism to replace the removed dirty-water tank and vacuum.
2. **Swerve Pod & Support Geometry:** Pod actuators, steering limits, motor drivers, and passive support castors/skids for static/dynamic stability with a `960 mm` arm mount (`1120 mm` height, `430 mm` width).
3. **6-DOF Arm Kinematics:** Joint order, link lengths, tool coupler, and whether wrist force/torque sensing is included.
4. **Board 2 & Electrical Topology:** Exact Jetson Orin Nano and STM32 variants, Board 1 (if any), CAN buses, E-stop/STO safety circuit, and power distribution from `48 V, 30 Ah`.
5. **Secondary Navigation/Occupancy Sensors:** Whether 2D LiDARs, mmWave presence radar, or ultrasonic sensors remain alongside the dual `Orbbec 335Le` cameras.
6. **Chemical Validation & 3-Pod Assignment:** Confirmed pre-dilutions, acid-compatible wetted components, and exact chemical-to-pod mapping.
7. **Software Stack:** ROS 2 packages, STM32 firmware, perception models, and fail-closed shutter interlock implementation (none present in workspace yet).
