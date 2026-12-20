# Rev 3.2 Redesign (20 Dec 2026) — Cleanibot-C5 Compacted Rounded Product & CG Balancing

1. **Compact Zero-Gap Rounded Body (`STR-BASE`, `STR-03`, `STR-01`)**: Compacted to **`600 × 406 × 976 mm`** (`-300..+300` X × `-203..+203` Y × `0..976` Z) with a seamless rounded white outer shell, glossy black front sensor visor, blue LED upper-front perimeter strip, beveled black rounded top lid, rounded rear stainless holding bar, and molded black EPDM rubber perimeter bumper (`STR-BASE`).
2. **Top-Mounted Industrial 6-DOF Arm (`ARM-MNT..ARM-TOOL`) + 6-Hose Protective Sleeve (`ARM-HOSE-6`, `ARM-SLEEVE`)**: Mounted on the rounded top deck pedestal (`X=+62, Y=0, Z=738 mm`, J2 shoulder `Z=790 mm` with `+75 mm` offset, `L1=340 / L2=355 / tool=145 mm`). All 6 color-coded fluid lines flex inside a slim cylindrical dress-pack sleeve (`ARM-SLEEVE`, toggleable via `Sleeve` or `X-Ray`). Default wrist starts **empty** with all 4 brushes parked cleanly inside their water rinse boxes.
3. **Embedded Front Tank Monitor (`DSP-TANKS`) Below Front Camera (`CAM-V1`)**: Mid-front rounded `CAM-V1` housing sits directly above a recessed backlit OLED chemical monitor + 5 translucent sight-glass tubes (`DSP-TANKS`) integrated cleanly into the front chest.
4. **Exact 31 L Rounded 5-Tank Configuration**:
   - `TNK-CW`: Fresh Water **15 L** (`7.5 bar` high-force rinse)
   - `TNK-T1`: Neutral Cleaner **7 L** (`3.2 bar` wide fan wash)
   - `TNK-T2`: HOCl Sanitizer **6 L** (`2.5 bar` sanitizing mist) — isolated on Right (`-Y`)
   - `TNK-T3`: Acid Descaler **2 L** (`4.5 bar` focused foam) — isolated on Left (`+Y`)
   - `TNK-T4`: Fragrance **1 L** (`1.4 bar` light deodorizing plume)
5. **Sized Water-Filled Brush Rinse Boxes (`POD-1..4`) & ~2.0 s Tool Exchange**: Four distinct rounded water-filled rinse pods sized per brush (`POD-1` Sink Pad, `POD-2` WC Bowl Brush, `POD-3` Urinal Brush, `POD-4` Mirror Squeegee) with stainless holding bar and post-use water refill from `TNK-CW`.
6. **Center-of-Gravity Balancing & `Auto-Balance` / `Show CG`**: Counterbalanced `PWR-BAT` pack and `492 × 284 mm` castor support polygon (`[±246, ±142] mm`, swerves at `X=-35, Y=±126`) deliver static stability margins `>= 124 mm` across empty/full tanks (`BALANCED (110.9 kg) · CG (14, 7, 386) mm · L/R 52/48% · Margin 135 mm` at idle, with toggleable active pitch/roll suspension trim and X-ray CG plumb/polygon visualizer).
7. **Lower Chassis Vacuum, Dirt Collector, Round Scrubber & Wiper (`VAC-BOX`, `VAC-NOZ`, `VAC-DUCT`, `VAC-MTR`, `SCR-BRUSH-1`, `FLD-SQG`)**: Fixed rounded clear-window `VAC-BOX` dirt collector (`Z=86..162 mm`) sits above the Ø230 mm circular floor scrubber (`SCR-BRUSH-1`). Activating **Dry Vacuum** smoothly extends the wide `208 mm` rounded floor nozzle through the bumper gate and guides dust particles up `VAC-DUCT` directly inside `VAC-BOX` until emptied (`Empty Dust`), while the angled rear rubber squeegee (`FLD-SQG`) operates separately behind the swerve pods.
8. **Pure 3D Robot Model (`REV3_ROBOT_MODEL.html`) & `2.4×` Explore Mode**: Opens the standalone 3D robot viewer (`DB = 70`, `3D = 70`) with `2.4×` **✦ Explore** component separation, `Move (W)` / `Rotate (E)` manual repositioning (`TransformControls`), **Fixture** (`Urinal`, `WC`, `Sink`, `Mirror`) smooth tool pickup + chemical spray, **Auto-Balance**, **Show CG**, and `.GLB` export.

### Remaining Engineering Uncertainties (Rev 3.2)
- Physical tank shell wall/baffle mass (`TNK-CW`, `DSP-TANKS`, `VAC-*`, `STR-BASE`, `FLD-SQG`) remains unpopulated (`NOT SET`) pending CAD/supplier mass quotes; dry total is an estimate.
- Initial fixture target doses (`80 mL` Urinal, `60 mL` WC, `70 mL` Sink, `40 mL` Mirror), pump `rateLps`, and `~1.8–2.0 s` tool-exchange cycle times are **PROVISIONAL** software targets not yet empirically validated on physical hardware.
- RobStride RS02/RS03/RS04 power-off holding-brake availability and wet-tile wiper slip traction require bench/prototype validation.
- At full horizontal reach with a `20 N` assumed tip press, static J2 torque reaches `48.2 N·m` (above RS04 continuous `40 N·m` rated torque, well below `120 N·m` peak), so pressing forces at extreme horizontal extension must stay software-limited.

---

# Rev 3.1c Update (19 Dec 2026) — Final review fixes

1. **Floor routine = 2 passes:** pass 1 sprays cleaner (water + T1 + fragrance) and the disc scrubs it in with the squeegee UP so it dwells; pass 2 sprays clean water, scrubs again and the squeegee (now with its own lift) drags everything into the floor drain. Demo result: ~99 % of floor soil removed, 100 % of the water ends in the drain. Drain moved to the end of the last lane.
2. **Camera stand-off:** before every fixture the robot stops ~0.5 m short (front ~0.6 m from the fixture, outside CAM-01's 0.43 m blind zone) for a CAM-01 depth scan + occupancy check, then approaches. Working gaps widened where the arm reach allows (urinal +40 mm, mirror +20 mm; WC kept, it is at the reach limit).
3. **Roller door removed** — the arm bay is an open front niche. The small CAM-02 privacy shutter on the wrist camera is kept (privacy requirement).
4. **Brush change checked:** the parked tool heads now show in the pods (red brush appears in pod 2 after the drop, blue pad leaves pod 1 on the pick). Tool insertion verified clash-free.
5. Camera views follow the robot reliably; "Robot view" now looks from the arm side and clears the fixtures.
6. Mission 249 s. Checks: all targets reachable, no arm-vs-robot clash, no arm-vs-fixture hits (IK model), static tip margin ≥ 135 mm.

---

# Rev 3.1b Update (19 Dec 2026) — Covered Robot, One Disc Scrubber, 15 L Water, New Order

1. **Fully enclosed shell** (`STR-03`) with a **Cover opacity slider** (5–100 %). Only openings: arm-bay **roller door** (`STR-DOOR`, opens when the arm deploys) and the CAM-01 window.
2. **One round disc scrubber**: O280 mm (provisional), centred X=+156. Limited by the swerve pods and front castors (~5 mm clearance each). Swath 280 mm. Full-width rear squeegee (−200,+205)→(−245,−205) channels water to the right-hand outlet → floor drain.
3. **Liquids**: water 15 L (two linked 7.5 L halves either side of the spine, rear-mid) · T1 neutral 6 L · T2 HOCl 7 L · T3 acid 2 L · T4 fragrance 1 L (front-mid stack, acid left / HOCl right of the spine). Glass cleaner removed: mirror uses diluted T1 + pad.
4. **Arm**: joint order yaw-pitch-pitch-roll-pitch-roll (same as common 6-DOF arms). RobStride data used: RS04 40/120 N·m, 1.42 kg · RS03 21/60 N·m, 0.90 kg · RS02 7/17 N·m, 0.38 kg. No holding brake listed → stow shelf. **100 mm shoulder offset** added so the upper arm folds beside the J1 turret (it used to pass through the mount). Deck/brow/gussets re-cut for clearance; tool pods moved to the right half of the bay.
5. **Mission order** (187 s): WC (T3 + rinse) → urinal (T2) → tool change in the bay → mirror → sink → **floor last** → drain → dock. Base parks 100 mm right of each fixture to centre the arm.
6. **Checks** (`node scripts/check_mission.mjs`): IK error 0.00 mm; all targets reachable; no arm-vs-robot mesh clash at any sampled frame; no arm-vs-fixture hits in the IK model. Static tip margin ≥ 135 mm (tanks full or empty). J2 gravity torque at full horizontal reach 30.8 N·m (RS04 rated 40); with an assumed 20 N press at full reach ~47 N·m → over rated, so limit press force at long reach.
7. **UI**: one main row (Run · Cover · Room/Robot view · Fullscreen · E-STOP · More tools ▾). Parts list and controls slide in from the edge tabs. Fullscreen falls back to a full-window mode where the browser blocks it. No room walls (fixtures sit on slim mounting panels).

---

# Rev 3.1 Update (19 Dec 2026) — Fluid Direction Change, Full Washroom Cycle, Gap Parts

**What changed (software visualisation only — not validated hardware):**

1. **New fluid direction:** roller, wringer and wastewater cartridge (`WST-*`) removed. No vacuum, no dirty-water tank.
   - `FLD-SQG` angled rear squeegee: blade line (66,+158) → (46,-158) mm, channels slurry to the right (-Y) side. PROVISIONAL.
   - `TNK-CW` clean-water tank in the freed envelope X=+46..+225, Y=±145, Z=140..228 mm → 4.57 L gross, ~3.8 L usable (4 mm walls). Size PROVISIONAL until the tank calculation is done.
2. **Gap parts added (all marked NOT SELECTED / mass NOT SET):** `ELC-MDRV` motor driver pack, `PWR-FUSE` main battery fuse, `ARM-REST` passive stow cradle (arm hold on power loss — concept), `LGT-ARM` CAM-02 LED bars (on only while the shutter is open).
3. **Component count 67 → 70.** DB `massSummary` updated (−2.20 kg wastewater assembly; +3.8 L water). New-part masses are NOT SET, so the dry mass is under-estimated.
4. **CG panel now always shows the live proxy.** The documented CG table (REV3_WEIGHT_AND_CG_ANALYSIS.md) is STALE after the fluid change. Live proxy (all tanks full, arm extended): CG X ≈ +25 mm, Z ≈ 381 mm, 85.8 kg. The clean-water mass sits in FRONT of the swerve axle (X ≈ +135 vs pods at X ≈ −35), same side the old waste cartridge was in this model.
5. **Full Washroom Cycle (150 s)** in a demo room (layout is NOT site data): serpentine floor scrub (clean water + T1 spray → 4 brushes → squeegee), final pass drags water to the floor drain, then arm press-and-wipe at sink (T1), mirror (T4), WC inner front rim (T3 acid), urinal (T2 HOCl), CAM-02 check, return to dock.
   - Arm targets solved by planar IK on the provisional link lengths (shoulder 135/960 mm, L1 350, L2 320, tool 138 mm). IK verified against the model FK (0.0 mm error at test points).
   - Press = arm drives 4–5 mm into the surface and the tool bristles compress (demo value, not a force spec).
   - Mission HOLDS with arm stowed and shutter closed if stall occupancy ≠ EMPTY. E-stop halts everything.
   - Floor dirt / wet film / drain flow, fixture soiling that fades as the arm wipes, spray particles.
6. **Manual keyboard drive:** W/S forward/back, A/D crab, Q/E rotate. New "Room" camera view.

**Known limits:** room layout, press depth, pump rates and soil levels are demo values. No collision checking between arm and fixtures/robot. Upper mirror area (above ~1.28 m) is outside the arm's reach from the sink pose in this geometry.

---

# Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0 | Interactive 3D Robotics Simulator

> **Backup Notice:** The original Rev 3.0 viewer ([REV3_INTERACTIVE_3D_ROBOT.html](file:///home/rishiraj/Chitti%20Robo/REV3_INTERACTIVE_3D_ROBOT.html), `REV3_3D_MODEL_SOURCE/`) and legacy Rev 2.0 file ([sh_wr1_interactive_cad.html](file:///home/rishiraj/Chitti%20Robo/sh_wr1_interactive_cad.html)) are preserved completely untouched.

---

## Quick Start (100% Offline Standalone)

1. Open [REV3_ADVANCED_ROBOT_SIMULATOR.html](file:///home/rishiraj/Chitti%20Robo/REV3_ADVANCED_ROBOT_SIMULATOR.html) or [REV3_ROBOT_MODEL.html](file:///home/rishiraj/Chitti%20Robo/REV3_ROBOT_MODEL.html) directly in Chrome, Edge, Firefox, or Safari (`file://` or local HTTP).
2. **No internet connection or external CDN is required** — Three.js `v0.187.0`, `RoomEnvironment`, `OrbitControls`, `TransformControls`, `GLTFExporter`, and `REV3_COMPONENT_DATABASE.json` (all 69 components) are bundled inside the standalone HTML file.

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
npm run build              # Builds ../REV3_ADVANCED_ROBOT_SIMULATOR.html
node scripts/build_model.mjs  # Builds ../REV3_ROBOT_MODEL.html
npm run verify             # Verifies all 69 components, 640x430x1120 mm envelope, FK, CG & offline integrity
node scripts/check_clash.mjs
node scripts/check_mission.mjs
```
