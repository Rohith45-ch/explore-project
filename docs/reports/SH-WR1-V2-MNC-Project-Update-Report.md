# SH-WR1 Project Update Report: MNC/Skyscraper Pivot, V2 Hybrid CAD, 4 Architecture Versions & Target Top-Arm Stack

> **Report Date:** 2026-12-20 | **Target Environment:** Grade-A MNC Offices, High-Rise Skyscrapers & Shopping Malls  
> **Compiled PDF:** [`SH-WR1-V2-MNC-Project-Update-Report.pdf`](SH-WR1-V2-MNC-Project-Update-Report.pdf)  
> **Interactive 3D Studios:** [4-Version 3D Visualizer](../../cad/sh_wr1_v2/sh_wr1_v2_versions_visualizer.html) • [V2 Full AutoCAD 3D Viewer](../../cad/sh_wr1_v2/sh_wr1_v2_autocad_3d_viewer.html) • [Wet & Dry Vacuum Visualizer](../../cad/sh_wr1_v2/sh_wr1_v2_vacuum_only_viewer.html)  
> **Preview Tip:** Press **`Ctrl+Shift+V`** in VS Code to inspect this report with all engineering plates and 3D CAD renders inline.

---

## 1. Executive Summary & What Changed

Between the baseline **`SH-WR1M` Monolith** (`620 × 430 × 980 mm`, `96.11 kg`) and today's consolidated engineering review, four major shifts reshaped the **SH-WR1** roadmap:

1. **Operating Environment Pivot (Wet-India → Grade-A MNC, Skyscraper & Mall "Dry-Restroom" Standard):**
   * Earlier documentation assumed floor-level Orissa squat pans (`Z = 0.05 m`), `20 mm` sharp granite doorway steps, harsh `HCl` acid washdowns, and floor-drain water dumping.
   * **Updated target reality:** Grade-A corporate offices, high-rise towers, and malls use **wall-hung WCs and sensor urinals**, **granite/quartz vanities + full-width mirrors**, **flat zero-threshold tile/stone floors**, and **no floor drains inside stalls**. Pushing water toward drains creates slip-and-fall liability and slab leak risk. Housekeeping follows a strict **Dry Pickup First → Fixture Sanitation → Low-Moisture Scrub + Instant Bone-Dry Recovery** cycle.
2. **`SH-WR1 V2` Hybrid CAD Built & Verified (`160` Parts, `12` Layers):**
   * Resolved 8 critical discrepancies in `SH-WR1M` (voltage conflict, `LFT-01/02` under-rating, `-6.77 mm` pocket-roof crash, `Ø300 mm` disc castor clash, `Ametek` `500 h` brushed turbine, and `1.55 m` mirror reach shortfall) inside [build_sh_wr1_v2_cad.py](../../cad/sh_wr1_v2/scripts/build_sh_wr1_v2_cad.py) (`660 × 460 × 1,050 mm`, `130.61 kg` dry / `161.64 kg` peak).
3. **Wet + Dry Vacuum Engineering Reality & 4 Architectural Versions (`V1`–`V4`):**
   * Verified in 3D that dry `HEPA` vacuuming and wet washroom recovery **cannot share one blower or filter**—requiring two isolated air paths (`Domel 758` dry thru-flow vs. `Domel 457` wet bypass) or replacing the dry `HEPA` tower with a single-deck dry-sweep hopper.
   * Built an interactive **4-Version 3D Comparison Studio** ([sh_wr1_v2_versions_visualizer.html](../../cad/sh_wr1_v2/sh_wr1_v2_versions_visualizer.html)) comparing **V1 (`Washroom Lite`)**, **V2 (`Full Hybrid`)**, **V3 (`Modular Pod`)**, and **V4 (`Split-Fleet`)**.
4. **Team Convergence & Rohith's Selected Target Stack (`Dry Vac + Disc Scrub + Siva-Inspired Top-Layer Arm`):**
   * Reviewed teammate Siva's `SANIBOT-X1` CAD (`Psiva-creator/Sanatizing_Bot_V1_V2`: `764 × 452 × 1,414 mm`, `691` parts) featuring a **top-mounted 6-DOF arm** and **4-slot rear detachable brush rack**.
   * Rohith locked in four core preferences for the next build: **(a) Dry Vacuum**, **(b) Rotary Disc Scrubber**, **(c) Top-layer arm with detachable/attachable brushes inspired by Siva**, and **(d) a "vacuum hand / ejection" capability** (two specific geometry choices remain open to lock before final CAD freeze—detailed in Section 5).

---

## 2. Paradigm Shift: Grade-A MNC, Skyscraper & Mall Standards

![MNC Dry-Restroom Paradigm Shift and Disc Scrub Packaging Options](images/29_mnc_dry_restroom_and_disc_vs_roller.png)

### How Target Washroom Constraints Changed
| Design Parameter | Retired Wet-India Assumptions | Updated MNC / Skyscraper / Mall Standard | Engineering Impact on `SH-WR1` |
| --- | --- | --- | --- |
| **Toilets & Urinals** | Floor-level squat pans (`Z = 0.05 m`) + hanging health-faucet hoses | Wall-hung EWCs (concealed cisterns) & wall-hung sensor urinals | Removes extreme `Z = 0.05 m` floor-dip arm reach; simplifies bowl geometry |
| **Floor Drainage** | Floor drain (`nahani` trap) inside wet room | **No stall floor drains**; pooling water is a slip/leak hazard | **Cannot squeegee water into a floor hole**; active vacuum recovery to `14 L` tank is mandatory |
| **Door Thresholds** | `20 mm` sharp granite step (`μ_req = 0.927 > 0.40` wet slip) | Flat zero-threshold / ADA-beveled entrances (`600–650 mm` doors) | Eliminates `20 mm` wet-step stall crisis; improves traction predictability |
| **Chemical Regime** | Harsh `HCl` acid / heavy bleach washdowns | Mild commercial disinfectants / `EO/HOCl` + glass cleaner | Lowers seal/frame corrosion severity; still retain `SS316` & `FKM` lower wet bay |
| **Service & Multi-Floor** | Manual bucket / ground-level servicing | Dedicated janitor closet per floor (`DCK-02` dock) + service lifts | Width `≤ 460 mm` (`≤ 500 mm`) and dry mass `≤ 135 kg` ease elevator & closet fit |

> **Critical Operational Rule:** Because MNC and mall floors accumulate **dry dust, hair, and torn paper towels** before wetting, **dry pickup MUST run before wet scrubbing** so paper and dust never smear into mud across polished stone or tile.

---

## 3. Baseline Audit (`SH-WR1M`) vs. `SH-WR1 V2` Hybrid & Siva Reference (`SANIBOT-X1`)

### 3.1 `SH-WR1 V2` Internals & Mirror-Reach Verification
The `SH-WR1 V2 Hybrid` CAD ([SH_WR1_V2_Hybrid.blend](../../cad/sh_wr1_v2/SH_WR1_V2_Hybrid.blend)) resolved all eight engineering defects audited in `SH-WR1M` ([sh-wr1-hybrid-robot-research.md](../research/sh-wr1-hybrid-robot-research.md)):

![SH-WR1 V2 Hybrid CAD Internals Cutaway and 1.70 m Mirror Reach Verification](images/27_v2_cad_internals_and_mirror_reach.png)

* **Full Reach Verified in WebGL (`0` Collisions):** `LFT-01` (`900 mm` dual-`HGR15` lift) + `LFT-02` (`600 mm` dual-rail slide) elevates `Tool 5` (`Mirror Microfiber Wiper`) to **`Z = 1,704.9 mm`** (`[846.2, -100.2, 1,704.9] mm`, **`+12.5 mm+` roof clearance**, **`CLEAR +6.0 mm OK`**).
* **Electrical & Actuator Conflicts Fixed:** Split **`48.0 V (15S) 40 Ah LiFePO4` (`1,920 Wh`)** main bus (for `2× 200 W` planetary drives, `Domel 457`, and `Domel 758`) from an **isolated `24.0 V 40 A` DC-DC bus** (protecting `DM-J4340P` `32 V` OVP and `Cytron MD30C` `30 V` limits), plus `ARM-03` (`≥ 18 N·m` gas spring) dropping worst-case `J2` gravity torque from `37.19 N·m` (`186%`) to `19.19 N·m` (`96%`).
* **Mobility & Stability Verified:** `4.5:1` rocker suspension raises drive-axle weight share from `32.8%` to **`67.4%` (`962.5 N`)** unloaded / **`63.1%` (`901.4 N`)** under `100 N` scrub load; stowed E-stop ZMP margin holds **`+85.0 mm SAFE`** (`+55.1 mm` at Tool 1 commode reach, with a mandatory `v ≤ 0.15 m/s` base lock when un-stowed at high reach).

### 3.2 Team Reference: Siva's `SANIBOT-X1` (`Psiva-creator/Sanatizing_Bot_V1_V2`)
Reviewing teammate Siva's latest CAD (`691` parts across `18` AutoCAD layers, `764 × 452 × 1,414 mm`, `121.9 kg` dry / `137.6 kg` loaded) surfaced the exact top-layer mechanical layout Rohith selected as inspiration:

![Team Reference Siva SANIBOT-X1 Top-Layer Arm and Detachable Brush Rack](images/28_siva_sanibot_top_arm_reference.png)

| Engineering Comparison | `SH-WR1M` (`b1e384a`) | `SH-WR1 V2 Hybrid` (`f2c171b`) | Siva `SANIBOT-X1` (`d025375`) |
| --- | --- | --- | --- |
| **Envelope (`L × W × H`)** | `620 × 430 × 980 mm` | `660 × 460 × 1,050 mm` | `764 × 452 × 1,414 mm` |
| **Dry / Operating Mass** | `96.11 kg` / `118.11 kg` | `130.61 kg` / `161.64 kg` peak | `121.9 kg` / `137.6 kg` loaded |
| **Arm Placement** | Starboard pocket (`Y = -142 mm`) + `305/220 mm` lift/slide | Starboard pocket (`Y = -150 mm`) + `900/600 mm` lift/slide | **Top-deck mounted 6-DOF arm** (`900 mm`-class reach) |
| **Detachable Brushes** | 3 pocket slots + `J5` hub | 5 two-tier pocket slots + drip baffle | **4-slot rear U-fork rack + `ISO` quick-changer** |
| **Floor Scrub / Recovery** | `Ø300 mm` disc (clashed) + `450 mm` squeegee + `Ametek` | `Ø100×320 mm` cylindrical roller + `0.8 L` hopper + `410 mm` squeegee + `Domel 457` | Dual wiper squeegee + `1.2 L` peristaltic cassette (**no rotary disc, no dry vac**) |
| **Dry Vacuum** | None | Port `240 mm` drop shoe + `Domel 758` + cyclone + `H13 HEPA` + `3.0 L` bin | None |
| **Drivetrain & Fluidics** | Diff drive + `4× Ø150 mm` castors; `10/12 L` + `2× 1.5 L` | `4.5:1` rocker diff drive + `4× Ø75 mm` twin castors; `12/14 L` + `2× 1.5 L` | `4× 83 mm` Mecanum pods; 5 tanks (`15.7 L`) + `7.5 bar` booster / `5.5 bar` air-assist |

---

## 4. Dual Wet + Dry Vacuum Proof & 4 Architecture Versions (`V1`–`V4`)

### 4.1 Why Wet Recovery & Dry Vacuum Must Be Physically Isolated
![SH-WR1 V2 Wet and Dry Vacuum 3D Separation Cutaway](images/26_vacuum_wet_vs_dry_3d_cutaway.png)

As verified in [sh_wr1_v2_vacuum_only_viewer.html](../../cad/sh_wr1_v2/sh_wr1_v2_vacuum_only_viewer.html), combining wet floor recovery and dry `HEPA` vacuuming inside `460 mm` width forces **two independent air paths** separated by a physical wet/dry divider wall:

1. **Mud/Sludge Clogging & `H13 HEPA` Ruin:** Any washroom moisture hitting a dry dust/lint line turns debris into mud plugs and blinds `H13 HEPA` glass-fiber pleats (`5–10× ΔP` spike + mold growth).
2. **Incompatible Motor Cooling & Aerodynamics:**
   * **Dry Vacuum (`VAC_Domel758_DryBlower`):** `48 V`, `320 W` **thru-flow** blower (`24.0 L/s @ 6.4 kPa`) pulling through a `240 mm` port drop shoe → `38 mm` duct → `3.0 L` dust bin → cyclone → `H13 HEPA`.
   * **Wet Recovery (`FLR_Domel457_WetTurbine`):** `48 V`, `360 W` **sealed bypass** turbine (`18.0 L/s @ 8.4 kPa`) pulling through a `410 mm` V-squeegee → `32 mm` riser → `14 L` cyclonic recovery tank (protecting windings from disinfectant mist).
3. **Packaging & Power Cost of Carrying Both:** Keeping both adds **`+4.60 kg`**, **`~7.5 L`**, **`+₹28,500` onboard BOM**, tight internal clearances (**`8.8 mm`** rear squeegee-to-castors, **`11.0 mm`** cyclone-to-dirty-tank, **`12.0 mm`** drop-shoe-to-drive-tire), and **`1,021 W`** (`1.60 h` runtime) if operated simultaneously.

### 4.2 The 4 Evaluated Architecture Versions (3D Visual Comparison)

![4-Version 3D Architecture Comparison: V1 Washroom Lite, V2 Full Hybrid, V3 Modular Pod, V4 Split-Fleet](images/25_v2_4versions_3d_comparison.png)

| Metric / Attribute | **V1: `V2-Washroom Lite`** *(Best MVP)* | **V2: `V2-Full Hybrid`** *(Current CAD)* | **V3: `V2-Modular Pod`** *(Best Roadmap)* | **V4: `Split-Fleet`** *(2 Separate Bots)* |
| --- | --- | --- | --- | --- |
| **Included Systems** | Arm + Wet Scrub Deck + **`0.8 L` Dry Sweep Hopper** (NO port `HEPA` vac) | Arm + Wet Scrub Deck + **Port Dry `HEPA` Vac** | V1 Core + **Bolt-On 9-Part Port Dry-Vac Pod** (`48 V + CAN-FD`) | **Bot A:** Arm Only (no deck) + **Bot B:** Floor Only (no arm) |
| **Dry Mass (`kg`)** | **`~126.0 kg`** (`-4.60 kg`) | `130.61 kg` (`161.64 kg` peak) | `126.0 → 130.6 kg` | `~175 kg` combined (2 bases) |
| **Lateral Width (`mm`)** | **`435–445 mm`** (`+77.5–85/side` in `600 mm` door) | `460 mm` (`495 mm` shoe deployed) | `445 → 460 mm` | `~420 mm` (Bot A) + `460 mm` (Bot B) |
| **Est. Onboard BOM (`₹`)** | **`₹7,97,157`** (`-₹28,500`) | `₹8,25,657` (`₹8,78,737` w/ dock) | `₹7,97,157 → ₹8,25,657` | **`+40–55%` CapEx** (`2×` docks/compute/LiDAR) |
| **Primary Strength** | Zero `HEPA` wet-clog risk; handles washroom dry tissue/hair + bone-dry scrub | Single robot handles restrooms **and** carpeted MNC corridors | Ship reliable V1 now; add corridor dry-vac SKU later without frame redesign | Fast open-hall speed (`>500 m²` mega-malls) |
| **Primary Trade-Off** | No dry carpeted office corridors | Tight `8.8–12 mm` clearances; 2 debris bins + `HEPA` | Must pre-route port `48 V` + `CAN-FD` harness in V1 frame | High fleet cost; two robots crowd small restrooms |

---

## 5. Rohith's Selected Target Stack & Open Decisions to Lock

![Rohith Selected 3-Layer Target Stack and Quantitative Version Metrics](images/30_rohith_target_stack_and_version_metrics.png)

Based on your latest design decisions, the team is converging on a **custom hybrid configuration** combining elements from **V2/V3** and **Siva's `SANIBOT-X1`**:

### 5.1 What Is Locked in Your Target Stack
1. **Top Layer — Siva-Inspired Top-Mounted Arm + Detachable/Attachable Brushes:**
   * Mounting the 6-DOF arm on the **top deck** (`Z ≈ 950–1,000 mm`) reaches `1.55 m+` full-height MNC mirrors naturally without a tall `900 mm` vertical lift column, freeing the entire mid/lower chassis for symmetric tanks and vacuum/scrub hardware.
   * Paired with a sealed **`ISO` / `J5` quick-change wrist hub** and a **rear multi-slot detachable brush rack** (Toilet Brush, Urinal/Porcelain Brush, Basin/Wall Brush, Mirror Wiper).
   * *Required MNC/Mall Refinement:* Add a **hinged enclosure door, drip tray, and Vortex rinse cup** around Siva's rear U-fork rack so wet toilet tools stay hidden and drip-free in corporate/mall spaces. Also enforce `~850–900 mm` arm link reach + dynamic `CoG` speed interlocks so the top-mounted arm can reach down into wall-hung WCs without tipping.
2. **Mid Layer — Strict Wet/Dry Separation + Sealed Compute Attic:**
   * Upper `≥ IP65` dry electronics attic (`Jetson Orin Nano`, `PIB1` MCU, `48 V → 24 V` isolated DC-DC, `G7SA` safety STO relays) above separated wet tanks (`12 L / 14 L` or modular chemical array) and isolated dry-vac cyclone/`H13 HEPA`/`3.0 L` bin.
3. **Bottom Layer — Dry Vacuum + Rotary Disc Scrub + Wet Recovery:**
   * Runs **Dry Vacuum FIRST** (removing hair, dust, and paper scraps before liquid touches the floor), followed by **Rotary Disc Scrubbing** and **rear V-squeegee + `Domel 457` bypass wet recovery** so tiles dry in one pass.

### 5.2 Two Open Engineering Decisions Before Final 3D CAD Freeze
Before generating the new dedicated Blender/Three.js CAD for this exact stack, two specific choices need your sign-off:

1. **Rotary Disc Packaging (`Ø300 mm` Collision Fix — see Figure 29B):**
   * *Why it matters:* `SH-WR1M`'s single `Ø300 mm` disc (`FLR-01`) collided with front castors by `46.61 mm` inside a `620 mm` body.
   * **Choice A (Compact `~660 mm` length):** Use **Twin `Ø165–175 mm` counter-rotating discs side-by-side** (cuts front-to-back span from `300 mm` to `175 mm`, clears drive wheels/castors, cancels sideways torque pull, and leaves room up front for the Dry Vacuum intake).
   * **Choice B (Extended `~740–764 mm` length, matching Siva's `SANIBOT-X1`):** Stretch the chassis length to `~750 mm` so the **Dry Vacuum intake → Single `Ø300 mm` Disc → Drive Wheels → Rear Castors → V-Squeegee** align cleanly with zero overlaps.
2. **Clarifying `"Vacuum Hand / Ejecting"` (`3` Possible Mechanisms):**
   * **Option 1 (AI Vision Detecting):** Front/wrist RGB-D + ToF detects dry dust/paper vs. wet puddles so the robot automatically selects **Dry Vacuum** vs. **Disc Scrub**.
   * **Option 2 (Detachable Arm Vacuum Hand/Wand):** A suction nozzle/wand attachment in the rear rack that the top arm picks up to vacuum tight corners, vanity ledges, and behind toilet pedestals.
   * **Option 3 (Auto-Ejecting Bin / `7.5 bar` Wrist Jet):** Motorized dust-bin trapdoor ejection at the dock, or Siva-style `7.5 bar` rinse + `5.5 bar` air-assist ejection on the wrist hub.

---

## 6. Power, Safety, Autonomy & Current Verification Status

### 6.1 Core Electrical, Safety & Privacy Baseline (Carried Across All Versions)
* **Split `48 V / 24 V` Power Architecture:** `48.0 V (15S) 40 Ah LiFePO4` (`1,920 Wh`, `1,632 Wh` usable @ `85% DoD`) feeds high-draw traction (`2× 200 W 30:1` planetary BLDCs) and `48 V` vacuum blowers (`Domel 457` / `Domel 758`), clamped by an active `5 Ω 100 W` regen brake chopper; an isolated `48 V → 24 V 40 A` DC-DC powers actuators, pumps, and `24 V` arm joints safely below `32 V` OVP limits.
* **Hardware Safety & Privacy (`DPDP` Compliance):** Dual-channel `24 V` `G7SA` safety relay cuts **Safe Torque Off (`STO`)** independently of Linux/Jetson on E-stop, bumper trigger, or BMS fault. `HLK-LD2410B` `24 GHz` mmWave detects human entry while `EXC-08` hardware privacy relay kills optical camera power during occupancy (`SAFE_PAUSE`).

### 6.2 Verified Repository Checks (Observed `2026-12-20`)
| Check / Verification Suite | Scope & Tool | Observed Result |
| --- | --- | --- |
| **Automated Python Unit & Config Suite** | `pytest` (`tests/`) | **`12 passed in 0.56s`** (kinematics, Jacobian, ZMP/torques, URDF sync, perception, FSM) |
| **Phase 3 Kinematics & Stability Solver** | `python3 sim/scripts/run_phase3_analysis.py` | Verified `430 mm` baseline `85.0 mm/side` margin, `225.83 mm` V1 mirror gap, and `37.19 N·m` (`186%`) `J2` need for `ARM-03` |
| **V2 Full CAD WebGL QA** | `verify_sh_wr1_v2_cad.py` (Chrome CDP) | **`160` parts, `12` layers, `0` console errors, `0` JS exceptions**, Tool 5 `Z = 1,704.9 mm` `CLEAR +6.0 mm OK` |
| **4-Version 3D Visualizer QA** | Chrome CDP (`1600×1000` WebGL) | **`152` non-dock templates loaded, `0` console errors, `0` JS exceptions** ([sh_wr1_v2_versions_visualizer.html](../../cad/sh_wr1_v2/sh_wr1_v2_versions_visualizer.html)) |

---

## 7. Actionable Next-Step Roadmap

1. **Lock Final 2 Design Choices:** Confirm **Twin `Ø170 mm` Discs (`~660 mm`) vs. Single `Ø300 mm` Disc (`~750 mm`)** and clarify **"Vacuum Hand / Ejecting"** (Vision Detecting, Arm Vacuum Wand, Auto-Eject/Jet, or combination).
2. **Generate Target Custom 3D CAD & Viewer:** Build the unified Blender + Three.js CAD combining **Siva's top-layer detachable-brush arm + enclosed rear rack + Dry Vacuum + Disc Scrub** and verify zero collisions and `CoG` stability across `1.6 m+` mirror and `0.40 m` wall-hung WC reaches.
3. **Validate in 2 Isolated Hardware Rigs Before Full Integration:**
   * **Rig A (Base Mobility + Floor Deck):** Prove `48 V` rocker drive + Pass 1 Dry Vacuum pickup (dust/hair/paper) + Pass 2 Disc Scrub + bone-dry V-squeegee tile recovery (`≥ 88%` pickup, zero wet streaks).
   * **Rig B (Top-Layer 6-DOF Arm + Enclosed Brush Rack):** Prove wall-hung WC, urinal, vanity, and `1.55 m+` mirror reach, `< 20 N·m` continuous joint load, and drip-free brush swaps.
4. **Integrate Rig A + Rig B + `DCK-02` Closet Dock** for single-floor MNC/mall pilot testing before scaling multi-floor elevator integration.
