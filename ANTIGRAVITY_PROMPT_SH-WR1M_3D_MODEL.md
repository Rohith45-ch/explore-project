# Antigravity prompt — SH-WR1M robot 3D model (build from scratch)

Copy everything below the line into Antigravity.

---

## ROLE AND GOAL

You are a robotics CAD and Three.js engineer. Build, from scratch, an interactive 3D model of ONE robot: the **SH-WR1M autonomous washroom-cleaning robot (Rev 3.1c)**. It is a single, integrated mobile robot: a floor-cleaning base (V1) with a 6-joint robotic arm (V2) inside it. They are NOT two robots.

This is the **robot model only**. Do NOT build a room, fixtures, a cleaning cycle or any simulation. We design the robot first; the simulator comes later.

## HARD RULES

1. Never invent manufacturer specs, prices or part numbers. Use only the values in this prompt.
2. Every size below is **PROVISIONAL** (packaging proposal, not final CAD) unless it is marked CONFIRMED. Show the status of each part in the UI.
3. Where a value is missing, write "NOT SET" (for example most masses). Do not guess.
4. The whole robot MUST fit inside the envelope **640 (L) × 430 (W) × 1120 (H) mm**. Write a check that fails the build if anything sticks out by more than 2 mm.
5. The arm must not pass through any other part of the robot in any preset pose. Write a check for this (see VERIFICATION).
6. Work offline: no CDN links. Bundle Three.js locally.

## TECH STACK AND DELIVERABLES

- Vite + Three.js (r170 or newer) + plain ES modules. One module per subsystem.
- Final build = **one standalone HTML file** (all JS/CSS inlined) that opens by double-click, plus a **.GLB export** of the robot.
- Folder layout:
  - `src/geometry/` → `chassis.js`, `shell.js`, `mobility.js`, `scrubber.js`, `tanks.js`, `electronics.js`, `arm.js`, `pods.js`, `sensors.js`, `routing.js`
  - `src/data/parts.json` → one entry per part: id, name, subsystem, status, size text, centre (mm), mass_kg (or null), specs, connections
  - `src/viewer/` → scene, UI, picking
  - `scripts/check-envelope.mjs`, `scripts/check-arm-clash.mjs`, `scripts/export-glb.mjs`
  - `README.md` with the change log and the list of provisional items

## COORDINATE SYSTEM (use everywhere)

- Units: millimetres in data, metres in Three.js (1 mm = 0.001).
- Origin: floor, centre of the 640 × 430 footprint.
- **+X = forward** (front bumper at +320, rear at −320), **+Y = left** (±215), **+Z = up** (0 to 1120).
- Three.js mapping: three.x = X, three.y = Z, three.z = −Y. Write helpers `eng(x,y,z)`, `engBox({x:[..],y:[..],z:[..]})`, `engCylZ(...)`.

## LAYOUT — PART BY PART (box ranges in mm: X, Y, Z)

### Structure
- **STR-01 main chassis + belly plate**: X −315..315, Y −210..210, Z 75..499 (aluminium frame and belly plate).
- **STR-02 arm mast**: two vertical box columns at Y ±62 (32 mm wide, X −15..30, Z 234..920) with cross braces at Z 380, 560, 740 and 890.
  - Crown deck at Z 905..932, with a **central slot**: rear block X −20..15 (full width), left rail Y 160..190, right rail Y −190..−160 (X 15..205).
  - Brow arches at Y ±168 (16 mm thick, X −18..225, Z 932..1098).
  - Camera crossbar at X 195..295, Z 1084..1098, with CAM-01 hanging below it.
- **STR-SPINE**: 44 mm sealed wall at Y −22..22, X −215..155, Z 234..495. Drip pans either side. It separates the **acid side (left, +Y)** from the **HOCl side (right, −Y)**.
- **STR-03 outer shell (fully enclosed)**:
  - Side panels Y ±206..214 (X −312..312, Z 95..1100)
  - Rear panel X −318..−310
  - Top X −320..320, Z 1100..1118
  - Front lower panel X 310..318, Z 95..612
  - Front frame pillars beside the arm bay
  - Camera band X 310..318, Z 1030..1100, with a dark CAM-01 window at Y ±80, Z 1040..1088
  - Rubber bumper all round at Z 52..95
  - Brand stripes: green #2e8b3a and blue #1c5fae
  - The shell opacity must be adjustable from the UI.
- **Arm bay**: an OPEN front niche at Y ±165, Z 612..1030. There is **no door or shutter in front of the arm**.

### Mobility
- **MOB-SWL / MOB-SWR**: two swerve drive pods at X −95..25, Y ±(75..195), Z 0..167. Wheel radius 52 mm. Each pod steers −90..+90°.
- **MOB-CST-FL/FR/RL/RR**: four passive swivel castors. Front pair at X 237..302, Y ±(128..182); rear pair at X −313..−248. Castor wheel radius 26 mm, height 75 mm.

### Floor scrubber (one round disc)
- **SCR-BRUSH-1**: ONE round disc brush, Ø280 mm, 34 mm thick, centred at X +156, Y 0, Z 22. Use bristle colour.
  - Its size is limited by the swerve pods and front castors (about 5 mm clearance to each). Keep that clearance.
- **SCR-FRAME**: round deck Ø292 at Z 115..132, three lift columns, translucent rubber splash skirt Ø292 at Z 4..58. The whole scrubber lifts 22 mm.
- **SCR-MTR-1**: one disc motor (gearbox flange Ø100 at Z 132..150, motor can Ø88 at Z 150..205). Model NOT SELECTED.
- **SCR-SPRAY**: front spray bar at X 286, Z 62, with 3 nozzles at Y −60, 0 and +60.
- **FLD-SQG**: full-width **rear** squeegee.
  - Blade from (X −200, Y +205) to (X −245, Y −205), 32 mm high rubber, about 6.3° to the Y axis.
  - Water outlet lip at the right (−Y) end.
  - It has its own 22 mm lift, separate from the disc.
- There is NO vacuum and NO dirty-water tank.

### Tanks (modelled liquid volumes; walls 4 mm, 16 mm headspace)
- **TNK-CW water 15 L**: two linked halves either side of the spine, each X −262..38, Y ±(24..192), Z 282..463. A balance pipe runs under the spine.
- **TNK-T1 neutral cleaner 6 L**: X 45..300, Y 24..196, Z 236..404 (left).
- **TNK-T3 acid descaler 2 L**: X 45..300, Y 24..196, Z 422..494 (left, above T1).
- **TNK-T2 HOCl disinfectant 7 L**: X 45..300, Y −196..−24, Z 236..429 (right).
- **TNK-T4 fragrance 1 L**: X 45..300, Y −196..−24, Z 449..494 (right, above T2).
- Each tank needs:
  - a translucent HDPE shell and a coloured liquid inside (water light blue, T1 blue, T2 green, T3 orange, T4 purple)
  - a fill cap, an outlet fitting and a level sight strip
  - a label on the outboard side
- Liquid height must be scalable (0–100 %).
- **CHM-PMP-L** (pumps for T1 + T3) at X −175..35, Y 35..175, Z 495..574. **CHM-PMP-R** (pumps for T2 + T4) mirrored at Y −175..−35.

### Power and electronics
- **PWR-BAT**: 48 V 30 Ah LFP battery (CONFIRMED rating) at X −278..−97, Y ±155, Z 96..264. It sits on a slide-out tray (PWR-BAT-BRK, Z 85..110) and has a connector/BMS port (PWR-BAT-CON).
- **PWR-FUSE**: main fuse holder at X −100..−60, Y 36..66, Z 240..271. Rating NOT SET.
- **ELC-MDRV**: motor driver pack. Two finned modules at X −92..−28, Y ±(4..56), Z 96..132. Model NOT SELECTED.
- **ELC-PWR**: power distribution + main contactor at X −245..−115, Z 595..658.
- **ELC-DCDC**: DC-DC converters (48 V to 24/12/5 V).
- **ELC-B2-ENC**: IP65 electronics enclosure at X −228..−18, Y ±138, Z 665..836. Inside it: **ELC-ORIN** (NVIDIA Jetson Orin Nano), **ELC-STM32** and **ELC-4G**.
- **SEN-TOP**: top pod at X −210..−91, Z 1095..1120, with the E-stop (red), 4G antenna and occupancy sensor.
- **Cable routing** (power red, data yellow) and **chemical tubing**, each tube in its tank's colour. Acid tubing stays only on the left, HOCl tubing only on the right.

### Cameras
- **CAM-V1 (CAM-01)**: Orbbec Gemini 335Le. Depth FOV 90° × 65°, CONFIRMED from the datasheet. Mount at X 215..289, Y ±68, Z 1038..1081 (≈1035 mm height), tilted −35°, looking out through the front window.
- **ARM-CAM (CAM-02)**: on the arm coupler, with a small fail-closed privacy shutter (**ARM-SHT**) over its lenses. Keep this shutter; it is a privacy requirement.
- **LGT-ARM**: two LED light bars on CAM-02. Part NOT SELECTED.

### Tool pods (right half of the bay floor)
- **POD-TRAY**: X 115..302, Y −200..−12, Z 495..512.
- **POD-1** (blue sink/mirror pad) at (165, −150), **POD-2** (red WC/urinal brush) at (255, −150), **POD-3** (green spare) at (210, −60). Each is Ø90 × 102 mm, top at Z 614.
- Show the parked tool head as a coloured disc in the pod mouth, with a toggle per pod.

### 6-joint arm (V2)
- Joint order: **J1 yaw · J2 pitch · J3 pitch · J4 roll · J5 pitch · J6 roll**. This is the same order as common 6-DOF arms (e.g. xArm 6).
- Actuators: RobStride, CONFIRMED by the published specs:
  - J1, J2: **RS04** — 40 N·m rated / 120 N·m peak, 1.42 kg
  - J3, J4: **RS03** — 21 / 60 N·m, 0.90 kg
  - J5, J6: **RS02** — 7 / 17 N·m, 0.38 kg
  - No holding brake is listed.
- Geometry (PROVISIONAL):
  - **ARM-MNT**: mount plate X 95..175, Y ±55, Z 880..902.
  - **J1** axis vertical at X 135, Y 0, Z 935. RS04 drawn as a cylinder R60 × 56 mm.
  - **J2** is offset **100 mm to the left (+Y)** of the J1 axis, at Z 960. This shoulder offset lets the upper arm fold down BESIDE the J1 turret instead of through it.
  - **L1** (upper arm) = 350 mm, J2 to J3.
  - **L2** = 320 mm, J3 to J5 (J4 roll sits 112 mm along it).
  - Tool flange to tool tip = 138 mm (J6 32 + coupler 30 + tool 15 + tip 61).
  - Tool = brush/pad head with a spray nozzle. Colour it red for the WC/urinal brush and blue for the sink/mirror pad. It must be swappable in the UI.
- Joint limits (degrees, demo): J1 ±170 · J2 −135..85 · J3 −165..170 · J4 ±180 · J5 −170..120 · J6 ±180.
- **Stowed pose** = [0, −98, 162, 0, −154, 0]. In this pose the whole arm must stay inside the bay and the envelope.
- **ARM-REST**: padded stow shelf at X 262..300, Y 150..182, Z 788..796, bracketed to the left side frame. It supports the wrist camera end when the arm is stowed, because no brake is listed.
- Preset poses (each must be clash-free):
  - stowed [0,−98,162,0,−154,0]
  - unfolding [0,−55,120,0,−95,0]
  - ready [0,−45,110,0,−90,0]
  - reach up [0,−5,50,0,−45,0]
  - reach down [0,−25,−45,0,−10,0]
  - fully extended [0,0,0,0,0,0]
- Build the arm as a proper parent-child pivot chain, so FK is exact. Show the tool-tip X, Y, Z in mm.

## VIEWER / UI REQUIREMENTS

- **Black environment**: black background, dark floor disc, subtle dark grid, studio lighting with a key light, a cool rim light and soft shadows.
- Top bar (keep it simple):
  - **Cover** opacity slider (5–100 %)
  - **Explode** slider (0–100 %, each part moves along its own explode vector)
  - Arm pose dropdown
  - View buttons: 3D, Front, Side, Top, Rear
  - **Size box** (envelope outline)
  - **Fullscreen** — if the browser or iframe blocks real fullscreen, fall back to a full-window mode with an "Exit" button
  - **↺ Reset robot**
  - **⬇ Download .GLB**
- **Arm control bar** along the bottom: one row per joint with its name (J1 Base turn, J2 Shoulder, J3 Elbow, J4 Forearm roll, J5 Wrist bend, J6 Tool roll), a drag bar, − / + buttons (5° steps) and the live angle. Add a "Stow arm" button and a hide/show toggle.
- **Reset robot** returns everything to the start state:
  - arm stowed
  - cover 100 %
  - explode 0
  - size box off
  - selection cleared
  - camera back to the 3D view
  - tank levels full
  - red tool on the arm, pods back to their start state
- **Parts list**: a slide-in panel opened from an edge arrow, collapsible per subsystem. Clicking a part selects it.
- **Click a part in 3D** to highlight it and open an info card: name, id, subsystem, status badge, size, mass (or NOT SET), specs. Skip the shell when the cover is see-through.
- Smooth joint motion between poses. While the arm is moving, the bars follow it.

## VERIFICATION (must pass before you say "done")

1. `check-envelope`: the overall bounding box is 640 × 430 × 1120 mm (±2) in the stowed pose.
2. `check-arm-clash`: for every preset pose, test every arm mesh vertex against the bounding box of every non-arm mesh (exclude the shell and tubing; the J1 seat on ARM-MNT is allowed). It must report NO CLASH.
3. Parts list ↔ 3D: every id in `parts.json` has a mesh group, and there are no extras.
4. FK check: the fully extended tool tip must be at X = 135 + 350 + 320 + 138 = 943 mm, Y = +100 mm, Z = 960 mm.
5. Headless browser test (Playwright): open the built HTML. There must be no console errors. Move each joint bar, press Reset, and confirm the arm returns to the stowed pose. Take screenshots of the 3D view, an exploded view and cover at 20 %.
6. Export a GLB with the arm stowed and the cover at 100 %, and confirm it loads back into Three.js.

## OUTPUT

- `dist/SH-WR1M_ROBOT_MODEL.html` (standalone)
- `dist/SH-WR1M_robot.glb`
- `src/` and `scripts/` as listed
- `README.md` containing: what was built, check results, and an **open-items list**. Open items: disc size, tank positions, motor driver model, fuse rating, stow shelf vs brake, CAM-02 lens, part masses (NOT SET), squeegee blade material.

Report back with the check outputs and the screenshots. Do not claim anything is validated hardware.
