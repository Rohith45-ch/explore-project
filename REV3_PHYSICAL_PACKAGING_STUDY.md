# REV 3.0 – Physical Packaging & Integration Study

> **System:** Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0 (ONE Integrated Mobile Manipulator)  
> **Overall Envelope (Confirmed):** `640 × 430 × 1120 mm` (`L × W × H`)  
> **Vertical Architecture:** **Upper Section** (6-DOF Articulated Arm @ `960 mm`) → **Middle Section** (Structure, Fluidics, Pods & Protected Board 2 Electronics) → **Lower Internal Section** (`48 V, 30 Ah` Battery & 4 Isolated Chemical Tanks) → **Lowermost/Bottom Section** (4-Brush Floor Scrubber & Mobility Interface)  
> **Legacy Exclusion:** Does **not** reuse Rev 2.0 pocket-lift rail, telescopic slide, Damiao actuators, Raspberry Pi CM5, shared vortex wash cup, or 12 L vacuum recovery tank from [sh_wr1_interactive_cad.html](file:///home/rishiraj/Chitti%20Robo/sh_wr1_interactive_cad.html).

---

## 1. Strict Vertical Packaging & Coordinate System

### Robot Coordinate Frame (`mm`)
- **Origin `(0, 0, 0)`:** Floor plane (`Z = 0`), geometric center of the `640 × 430 mm` footprint.
- **`+X` (Forward):** `-320 mm` (rear bumper) to `+320 mm` (front bumper).
- **`+Y` (Left):** `-215 mm` (right side) to `+215 mm` (left side). Clears a `600 mm` doorway with `85 mm` margin per side.
- **`+Z` (Up):** `0 mm` (floor) to `1120 mm` (crown top).

### Vertical Zoning Stack (TOP → BOTTOM)

```text
TOP (Z = 1120 mm)
│
├── UPPER SECTION (Z = 620 .. 1120 mm) — 6-Joint, 6-DOF Articulated Robotic Arm & Head Vision
│   ├── Shoulder mount confirmed at Z = 960 mm (X = +135, Y = 0 mm)
│   ├── Six articulated joints / six actuators: 2 × RS04, 2 × RS03, 2 × RS02
│   ├── Stowed arm envelope (Z = 620 .. 990 mm) folded strictly in upper-front bay
│   └── Base Orbbec 335Le forward brow (Z = 1035 .. 1095 mm)
│
├── MIDDLE SECTION (Z = 495 .. 850 mm) — Structure, Protected Electronics, Fluidics & Pods
│   ├── Board 2 IP65 attic: Jetson Orin Nano + STM32 + 4G modem (Z = 675 .. 830 mm)
│   ├── Sealed power distribution / contactor / DC-DC bay (Z = 595 .. 665 mm)
│   ├── Left & Right isolated chemical pump/solenoid manifolds (Z = 495 .. 585 mm)
│   └── Three colour-coded cleaning pods in recessed front-chest drip bay (Z = 495 .. 615 mm)
│
├── LOWER INTERNAL SECTION (Z = 85 .. 485 mm) — Battery & Four Isolated Chemical Tanks
│   ├── Four isolated chemical tanks (16 L total provisional):
│   │   • Left (+Y): T1 Neutral Detergent (6 L) + T3 Acid Descaler (2 L)  [Z = 235 .. 480 mm]
│   │   • Right (-Y): T2 HOCl Disinfectant (7 L) + T4 Glass Cleaner (1 L) [Z = 235 .. 485 mm]
│   ├── 48 V, 30 Ah battery pack in sealed low-rear tray (Z = 85 .. 265 mm)
│   └── Wastewater roller/wringer & removable drawer cassette (Z = 145 .. 225 mm)
│
└── LOWERMOST / BOTTOM SECTION (Z = 0 .. 165 mm) — Floor-Scrubbing & Mobility Interface
    ├── Four-brush floor-scrubbing assembly at very bottom front-underbelly (Z = 0 .. 135 mm)
    ├── Two spring-loaded swerve wheel pods (X = -35, Y = ±135 mm, Z = 0 .. 165 mm)
    └── Four passive corner swivel castors (X = ±275, Y = ±155 mm, Z = 0 .. 75 mm)
BOTTOM (Z = 0 mm — Floor Contact / Cleaning Interface)
```

---

## 2. Complete 3D Component Placement & Zero-Overlap Verification

Every bounding box below was verified via script for **0 mm unintended overlap** inside `[-320..+320] × [-215..+215] × [0..1120] mm`:

| Vertical Zone | Component / Assembly | Status | X Range (`mm`) | Y Range (`mm`) | Z Range (`mm`) | Key Design Function |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **Bottom** | 4-Brush Floor Scrubber Deck + Lift | `CONCEPT` | `+40 .. +225` | `-165 .. +165` | `0 .. 135` | Very bottom front-underside cleaning zone (`330 mm` swath) |
| **Bottom** | Swerve Pod Left (`100–120 mm` wheel) | `CONCEPT` | `-95 .. +25` | `+75 .. +195` | `0 .. 165` | Center `(-35, +135)`, `Ø120 mm` steering sweep |
| **Bottom** | Swerve Pod Right (`100–120 mm` wheel) | `CONCEPT` | `-95 .. +25` | `-195 .. -75` | `0 .. 165` | Center `(-35, -135)`, `Ø120 mm` steering sweep |
| **Bottom** | 4× Passive Corner Swivel Castors | `DECISION REQ` | `±239 .. ±311` | `±119 .. ±191` | `0 .. 75` | Centers `(±275, ±155)`, forms `550 × 310 mm` support polygon |
| **Lower Internal** | `48 V, 30 Ah` Battery Pack (sealed tray) | `CONFIRMED SPEC / CONCEPT DIMS` | `-270 .. -105` | `-155 .. +155` | `85 .. 265` | Low-rear heavy ballast; rear door slide-out service |
| **Lower Internal** | Wastewater Roller/Wringer & Drawer | `DECISION REQ` | `+40 .. +225` | `-145 .. +145` | `145 .. 225` | Sealed `2.5–3.0 L` pull-out cassette above scrubber |
| **Lower Internal** | `T1` Neutral Detergent (`6 L` / `7.27 L` box) | `PRELIM ALLOC` | `-190 .. +25` | `+22 .. +187` | `275 .. 480` | Left-rear low tank bay; `215 × 165 × 205 mm` |
| **Lower Internal** | `T3` Acid Descaler (`2 L` / `2.44 L` box) | `PRELIM ALLOC` | `+40 .. +145` | `+22 .. +172` | `235 .. 390` | Left-front low bay; Viton/PTFE acid-rated wetted path |
| **Lower Internal** | `T2` HOCl Disinfectant (`7 L` / `7.97 L` box) | `PRELIM ALLOC` | `-205 .. +25` | `-187 .. -22` | `275 .. 485` | Right-rear low bay; isolated from Acid (`T3`) by `44 mm` spine |
| **Lower Internal** | `T4` Glass Cleaner (`1 L` / `1.51 L` box) | `PRELIM ALLOC` | `+45 .. +135` | `-162 .. -22` | `235 .. 355` | Right-front low bay |
| **Middle** | Left Manifold (Detergent + Acid Pumps) | `CONCEPT` | `-175 .. +35` | `+35 .. +175` | `495 .. 585` | Isolated pumps, check valves & solenoids |
| **Middle** | Right Manifold (HOCl + Glass Pumps) | `CONCEPT` | `-175 .. +35` | `-175 .. -35` | `495 .. 585` | Physically separated from Left manifold |
| **Middle** | Power Dist., Contactor & DC-DC Bucks | `CONCEPT` | `-245 .. -115` | `-125 .. +125` | `595 .. 665` | Sealed middle-rear enclosure above battery |
| **Middle** | 3 × Colour-Coded Cleaning Pods Bay | `CONFIRMED / CONCEPT POS` | `+170 .. +295` | `-165 .. +165` | `495 .. 615` | Recessed front-chest bay w/ gravity drain catch |
| **Middle** | **Board 2** (`Orin Nano + STM32 + 4G`) | `CONFIRMED / CONCEPT POS` | `-225 .. -20` | `-135 .. +135` | `675 .. 830` | IP65 upper-middle attic, isolated above all liquids |
| **Upper** | 6-DOF Arm Shoulder Base (`960 mm`) | `CONFIRMED HT / CONCEPT ENV` | `+85 .. +200` | `-65 .. +65` | `895 .. 1020` | Centered at `Y = 0` (`X = +135, Z = 960 mm`) |
| **Upper** | 6-DOF Arm Stowed Envelope (`J3..J6+Tool`) | `CONCEPT ENV` | `+45 .. +285` | `-65 .. +65` | `620 .. 960` | Stows completely above tanks (`+135 mm` clear) & clear of pods |
| **Upper** | Base `Orbbec 335Le` (`124×29×50 mm`) | `CONFIRMED / DATASHEET` | `+215 .. +295` | `-70 .. +70` | `1035 .. 1095` | Top forward perception brow (`PoE M12`) |

---

## 3. Six-Joint, Six-DOF Articulated Robotic Arm Study (Upper Section)

### Confirmed Specification vs. Unverified Kinematic Parameters
- **Confirmed Baseline:**
  - **Architecture:** **Six-joint, six-degree-of-freedom (6-DOF) articulated robotic arm** (six articulated joints driven by six corresponding actuators).
  - **Actuators:** `2 × RS04` (`1.42 kg` ea, `40 N·m` rated / `120 N·m` peak, `120 × 120 × 56 mm`), `2 × RS03` (`0.89 kg` avg, `20–21 N·m` rated / `60 N·m` peak, `106 × 106 × 56 mm`), `2 × RS02` (`0.405 kg` std / `~0.49 kg` IP67, `6 N·m` rated / `17 N·m` peak, `78.5 × 78.5 × 45.5 mm`).
  - **Shoulder Mounting Height:** **`960 mm`** above floor (`Z = 960 mm`), mounted symmetrically on the upper structural crown (`X = +135 mm, Y = 0 mm`).
  - **Arm Camera:** `Orbbec Gemini 335Le` (`124 × 29 × 50 mm`, `0.220 kg`, IP67, PoE M12) with fail-closed inspection shutter.
- **Unverified / Pending Freeze (Do NOT treat as final CAD specs):**
  - Exact joint order (`J1..J6`), joint axis orientations, actuator-to-joint mapping, link lengths, and mechanical joint limits are **not yet confirmed**.
  - For CG bounding and collision clearance verification in this study, a **conceptual placeholder 6-DOF envelope** is used (`J1/J2 = 2×RS04` proximal shoulder, `J3/J4 = 2×RS03` elbow/forearm, `J5/J6 = 2×RS02` wrist, `L1 = 350 mm`, `L2 = 320 mm`, `L3 = 120 mm`, total reach `790 mm`).

### Arm Movement & Collision-Clearance Study (Conceptual Envelope)

| Motion / Target | Elbow `J3` `(X, Y, Z)` | Wrist `J5` `(X, Y, Z)` | Tool Tip `(X, Y, Z)` | Clearance Check Against Robot & Environment |
| :--- | :---: | :---: | :---: | :--- |
| **Stowed Inside Envelope** | `(86.3, 0, 613.4)` | `(226.6, 0, 901.0)` | `(226.6, 0, 781.0)` | `J3` sits behind pods (`X=86 < 170`); `J5`/Tool sit `166 mm` above pods (`781 > 615`), `93 mm` inside bumper (`227 < 320`), `134 mm` below head `335Le` (`Z≥1035`), and `128 mm` above tanks (`Z≤485`). |
| **Pod Dip (3 Colour Pods)** | `(26.8, 0, 627.1)` | `(314.5, 0, 767.4)` | `(314.5, 0, 647.4)` | With `J1` yaw `0° / ±24°`, wrist dips vertically into Left (`Y=+110`), Center (`Y=0`), or Right (`Y=-110`) pod bay (`Z=495..615`) without hitting tanks or side shell. |
| **Low Toilet Bowl** | `(310.0, 0, 656.9)` | `(392.8, 0, 347.8)` | `(392.8, 0, 227.8)` | Clears front bumper (`+320`) by `+72.8 mm`; reaches over `~400 mm` Western toilet rim down to `228 mm` bowl depth without lower scrubber (`Z≤135`) colliding with toilet pedestal. |
| **Washbasin / Tap / Urinal** | `(473.1, 0, 869.4)` | `(718.2, 0, 663.7)` | `(795.3, 0, 571.8)` | `475 mm` reach past bumper clears vanity apron (`Z ~ 800 mm`) and reaches rear faucet/tap (`Z ~ 950–1050 mm`). |
| **High Mirror** | `(335.8, 0, 1246.7)` | `(612.9, 0, 1406.7)` | `(732.9, 0, 1406.7)` | Reaches `~1.41 m` comfortably (up to `~1.73 m` at steeper pitch) while `L1` clears the `Z = 1095 mm` head camera brow (`J2` forward pitch stays clear of top visor). |
| **Full Sideways Reach (`-Y`)** | `(135.0, -350, 960)` | `(135.0, -670, 960)` | `(135.0, -790, 960)` | Completely outside `±215 mm` body width; software keep-out zone prevents swinging below `Z = 620 mm` inside `Y ∈ [-225, +225]` so arm never hits side tank doors or scrubber. |

---

## 4. Floor Scrubber Ground-Clearance & Wheel-Interference Study (Bottom Section)

### A. Four-Brush Arrangement & Placement
- **Location:** Bottom front-underside cleaning zone: `X ∈ [+40, +225] mm` (`185 mm` long), `Y ∈ [-165, +165] mm` (`330 mm` wide), `Z ∈ [0, 135] mm`.
- **Brush Topology:** **Four counter-rotating low-profile disc brushes** arranged in a staggered `2 × 2` pattern (e.g., front pair at `X = +175, Y = ±75 mm`; rear-of-deck pair at `X = +90, Y = ±95 mm`, `Ø 130–145 mm` nominal brush diameter—exact OEM brush diameter TBD). Counter-rotation cancels net yaw scrub torque on the swerve pods.
- **Contact Pressure & Ground Clearance:**
  - **Scrubbing Mode:** Linear lift carriage lowers brushes to `Z = 0` with spring compliance maintaining `~30–50 N` total normal scrub load (`~7.5–12.5 N` per brush), leaving `> 85%` of static robot weight on the wheels (`≥ 60%` on the 2 swerve pods) for wet-tile traction.
  - **Transit / Threshold Mode:** Lift mechanism retracts brushes **`+22 mm` above floor (`Z_min = 22 mm`)**, clearing `20 mm` washroom thresholds and floor drains without dragging wet bristles.
  - **Splash Protection & Service:** Flexible `360°` EPDM perimeter skirt (`Z = 3..45 mm`) surrounds the 4 brushes. Pulling up the front magnetic/quick-latch skirt exposes all 4 brush hubs from the front/bottom for tool-free replacement.

### B. Wheel-to-Scrubber Non-Interference Proof
| Mobility Element | Center `(X, Y) mm` | Dynamic Sweep Radius | Occupied Footprint (`X, Y mm`) | Hard Radial Clearance to Scrubber (`X=40..225, Y=±165`) |
| :--- | :---: | :---: | :---: | :--- |
| **Swerve Pod Left** | `(-35, +135)` | `60 mm` (`Ø120 mm` pod) | `X ∈ [-95, +25], Y ∈ [+75, +195]` | **`+15 mm` longitudinal gap** (`+40 - 25 = 15 mm`) at **all** `360°` steering angles. |
| **Swerve Pod Right** | `(-35, -135)` | `60 mm` (`Ø120 mm` pod) | `X ∈ [-95, +25], Y ∈ [-195, -75]` | **`+15 mm` longitudinal gap** (`+40 - 25 = 15 mm`) at **all** `360°` steering angles. |
| **Front Castors (FL/FR)** | `(+275, ±155)` | `36 mm` (`Ø50–60 mm` swivel) | `X ∈ [+239, +311], Y ∈ [±119, ±191]` | **`+14 mm` longitudinal gap** (`+239 - 225 = 14 mm`) at **all** `360°` castor swivel angles. |
| **Rear Castors (RL/RR)** | `(-275, ±155)` | `36 mm` | `X ∈ [-311, -239], Y ∈ [±119, ±191]` | `315 mm` clear of scrubber (`10 mm` clear of battery tray `Z ≥ 85`). |

---

## 5. Wastewater Recovery Trade Study (Integrated Above Scrubber)

Since Rev 3.0 removed the dirty-water tank and vacuum turbine, contaminated washroom floor water is handled directly above the 4-brush scrubber in the lower-front bay (`X ∈ [+40, +225], Y ∈ [-145, +145], Z ∈ [145, 225] mm`):

- **Recommended Solution:** **Floating PVA/Microfiber Pickup Roller + Active Pinch Wringer feeding a Sealed `2.5–3.0 L` Slide-Out Front Cartridge**.
- **Why It Fits Rev 3.0:** Zero vacuum turbine noise or high-power draw, collects hair/grit/urine slurry off grout lines better than a passive wiper tray, stays completely sealed below the `Z = 235 mm` tank drip pan, and slides out from the front lower hatch for daily emptying without touching the clean chemical bays.

---

## 6. Chemical Storage, Battery & Protected Middle Electronics

- **Lower Chemical Bay (`Z = 235..485 mm`):**
  - **Left (`+Y`):** `T1` Neutral Detergent (`6 L`, `215×165×205 mm`) + `T3` Acid Descaler (`2 L`, `105×150×155 mm`) = **`8 L`**.
  - **Right (`-Y`):** `T2` HOCl Disinfectant (`7 L`, `230×165×210 mm`) + `T4` Glass Cleaner (`1 L`, `90×140×120 mm`) = **`8 L`**.
  - **Safety Segregation:** `44 mm` central sealed spine (`Y ∈ [-22, +22]`) physically separates Left (`T1/T3`) and Right (`T2/T4`) bays so Acid (`T3`) and HOCl (`T2`) never share tanks, drip pans, pumps, manifolds, valves, tubing, or nozzles.
- **Lower Battery Bay (`Z = 85..265 mm`):** `48 V, 30 Ah` pack sits low and rearward (`X = -270..-105`), beneath a sloped waterproof drip shield (`Z = 270 mm`) that channels any tank spill outboard away from battery terminals.
- **Middle Protected Electronics (`Z = 595..830 mm`):** Power distribution/contactors (`Z = 595..665`) and **Board 2** (`Jetson Orin Nano + STM32 + 4G modem`, `Z = 675..830 mm`) are enclosed in an IP65 top-middle compartment completely above all chemical reservoirs (`Z ≤ 485`) and pump manifolds (`Z ≤ 585`).

---

## 7. Unresolved Decisions Requiring Engineering Freeze

1. **6-DOF Arm Kinematic Definition (Critical):** Confirm exact joint order (`J1..J6`), axis orientations, `RS04/RS03/RS02` assignment, link lengths (`L1, L2, L3`), joint hard-stops, and wrist tool-coupler geometry.
2. **Support Polygon Castors:** Confirm `4 ×` passive corner swivel castors (`±275, ±155 mm`) with the `2` spring-loaded swerve pods.
3. **Wastewater Recovery Hardware:** Finalize absorbent roller + wringer + `2.5–3.0 L` front drawer cartridge design.
4. **Swerve Pod & Battery OEM SKUs:** Lock exact swerve pod steering sweep (`≤ Ø120 mm`) and `48 V, 30 Ah` pack dimensions (`≤ 165 × 310 × 180 mm`).
5. **16 L Tank Capacity vs. 10-Day Target:** Address the `~3.4 day` detergent bottleneck in medium public washrooms identified in [REV3_TANK_CAPACITY_CALCULATION.md](file:///home/rishiraj/Chitti%20Robo/REV3_TANK_CAPACITY_CALCULATION.md).
6. **3-Pod Colour Mapping & Secondary Sensors:** Finalize pod-to-chemical assignment and confirm whether 2D LiDAR / mmWave occupancy sensors are included alongside the dual `Orbbec 335Le` cameras.
