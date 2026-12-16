# Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0 | Interactive 3D Robotics Simulator

> **Backup Notice:** The original Rev 3.0 viewer ([REV3_INTERACTIVE_3D_ROBOT.html](file:///home/rishiraj/Chitti%20Robo/REV3_INTERACTIVE_3D_ROBOT.html), `REV3_3D_MODEL_SOURCE/`) and legacy Rev 2.0 file ([sh_wr1_interactive_cad.html](file:///home/rishiraj/Chitti%20Robo/sh_wr1_interactive_cad.html)) are preserved completely untouched.

---

## Quick Start (100% Offline Standalone)

1. Open [REV3_ADVANCED_ROBOT_SIMULATOR.html](file:///home/rishiraj/Chitti%20Robo/REV3_ADVANCED_ROBOT_SIMULATOR.html) directly in Chrome, Edge, Firefox, or Safari (`file://` or local HTTP).
2. **No internet connection or external CDN is required** — Three.js `v0.187.0`, `RoomEnvironment`, `OrbitControls`, `GLTFExporter`, and `REV3_COMPONENT_DATABASE.json` (all 67 components) are bundled inside the standalone HTML file.

---

## Deliverables

| File / Folder | Purpose |
| :--- | :--- |
| [REV3_ADVANCED_ROBOT_SIMULATOR.html](file:///home/rishiraj/Chitti%20Robo/REV3_ADVANCED_ROBOT_SIMULATOR.html) | Standalone offline interactive 3D robotics simulator |
| `REV3_SIMULATOR_SOURCE/` | Modular ES6 + Three.js PBR model, simulation engine, overlays, and UI source |
| [REV3_SIMULATOR_README.md](file:///home/rishiraj/Chitti%20Robo/REV3_SIMULATOR_README.md) | Simulator documentation, engineering status notes, and build/verification instructions |

---

## Key Simulator Capabilities

1. **Preserved Rev 3.0 Architecture (`640 × 430 × 1120 mm`)**:
   - Single physically integrated mobile manipulator combining the `V1` floor-cleaning mobile base and `V2` 6-DOF upper robotic arm (`960 mm` shoulder mount).
   - Exact geometry, component IDs, masses, and coordinates sourced directly from [REV3_COMPONENT_DATABASE.json](file:///home/rishiraj/Chitti%20Robo/REV3_COMPONENT_DATABASE.json).
2. **Industrial PBR Rendering & Mechanical Detailing**:
   - `RoomEnvironment` PMREM studio IBL reflections, `2048×2048` soft contact shadows, procedural brushed aluminum / powder-coat / tire tread / carbon weave bump maps, socket-head fasteners, busbars, cooling fins, and clear polycarbonate inspection windows.
3. **9-Category Engineering Inspection & Component Hierarchy**:
   - Organized into: *(1) Robotic Arm Assembly, (2) Camera & Perception System, (3) Main Structural Frame, (4) Electronics & Computing, (5) Chemical Storage & Fluidics, (6) Battery & Power Distribution, (7) Floor-Cleaning Assembly, (8) Drive & Steering System, (9) Wastewater Recovery System*.
   - Full raycast hover/select/double-click isolate, parent/connection navigation, bounding-box inspection, and Shell X-Ray pick-through.
4. **Articulated 6-DOF Arm & Forward Kinematics**:
   - Live sliders for `J1..J6` with provisional limit indicators, smooth preset transitions (`Home/Stowed`, `Safe Folded`, `Inspection Pose`, `Cleaning Position`, `High Mirror Wipe`, `Pod Dip`, `Extended`, `Sideways Reach`), and live tool-tip FK triad + trajectory trail.
5. **Floor-Cleaning & Swerve Mobility Simulation**:
   - Individual `B1..B4` counter-rotating brushes, `+22 mm` threshold lift, `-90°..+90°` swerve steering, wheel spin, trailing passive swivel castors, stationary vs. mobile scrubbing, and `330 mm` floor coverage swath visualization.
6. **Segregated Chemical & Fluid System**:
   - Interactive `T1 (6 L Neutral Detergent)`, `T2 (7 L HOCl Disinfectant)`, `T3 (2 L Acid Descaler)`, and `T4 (1 L Glass Cleaner)` level controls, dispensing flow pulses, spray mist cones, and enforced **Acid (`T3`) ≠ HOCl (`T2`) segregation interlock**.
7. **Dual Orbbec Gemini 335Le Perception & Fail-Closed Shutter**:
   - `90° × 65°` FOV viewing frustums on both `CAM-V1` (base brow) and `ARM-CAM` (articulating with `J1..J6`), simulated depth grid, simulated fixture/occupancy obstacle, and fail-closed `ARM-SHT` shutter interlock (`OCCUPIED / UNCERTAIN` forces shutter closed).
8. **Operation Modes, Mission Timeline & E-Stop**:
   - Modes: `IDLE`, `MANUAL`, `AUTONOMOUS_NAV`, `FLOOR_CLEANING`, `ARM_CLEANING`, `CAMERA_INSPECTION`, `MAINTENANCE`, and latched `EMERGENCY_STOP`.
   - 60-second mission playback timeline with `Play / Pause / Reset / Speed (0.25×–2.0×)`.
9. **Engineering Analysis Tools**:
   - Live CG/ZMP & `550 × 310 mm` support polygon, interactive point-to-point 3D distance measurement tool, `X/Y/Z` section-cut plane, `0–100%` exploded view with leader lines, sweep/reach collision envelopes, `.GLB` export, and `.PNG` screenshot.

---

## Engineering & Simulation Disclaimers

- **Software Simulation Only:** This tool is an offline Three.js engineering simulator and does not connect to physical actuators, STM32 firmware, or live ROS 2 hardware nodes.
- **Simulated Camera Feeds:** Camera viewing frustums, depth grids, and obstacle boxes are geometric visualizations — not live Orbbec RGB-D sensor streams.
- **Provisional / Unverified Parameters:** 6-DOF joint order, link lengths (`L1=350, L2=320, L3=120 mm`), joint limits, nominal brush diameter reconciliation, wastewater roller/wringer validation, and 3-pod chemical mapping remain flagged per `REV3_COMPONENT_DATABASE.json`.

---

## Rebuilding & Verifying from Source

```bash
cd "REV3_SIMULATOR_SOURCE"
npm run build    # Builds ../REV3_ADVANCED_ROBOT_SIMULATOR.html
npm run verify   # Verifies all 67 components, 640x430x1120 mm envelope, FK, CG & offline integrity
```
