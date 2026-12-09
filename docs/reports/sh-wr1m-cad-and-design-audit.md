# SH-WR1M Monolith — Visual CAD & Engineering Audit Report

> **Open in Preview Mode:** In VS Code, press **`Ctrl+Shift+V`** (or click the **Open Preview to the Side** icon at the top right) to view this document with all 3D renders and engineering diagrams inline.

---

## Executive Verdict: Visualized Concept vs. Real Engineering

| Aspect | Current Reality in `sh_wr1_interactive_cad (1).html` | Status |
| --- | --- | --- |
| **3D Geometry & Packaging** | Real **133-part GLB assembly** (`4.10 MB`), exact **`620 mm (L) × 430 mm (W) × 980 mm (H)`** shell, carved starboard arm pocket (`Y = -142 mm`), dual corner LiDAR notches, Vortex self-wash basin | **Geometrically Real** |
| **Doorway & Base Stability** | **`430 mm` lateral width** passes `600 mm` partition doorways (`+85 mm/side` margin); CoG/ZMP stays inside the 6-point support polygon across dry (`96.1 kg`) & wet (`118.1 kg`) states | **Passes Check** |
| **Electrical & Voltage Bus** | UI header/instances say **`48V`**, while BOM lists **`25.6V` battery**, **`24V` drive/pumps**, and **`DM-J4340P` wrist (`max 32V`, NOT 48V safe)** | **Conflict — Must Fix** |
| **Lift & Slide Travel** | CAD kinematics have **`305 mm` lift + `220 mm` slide** (capped at `~1.38 m` height); BOM specifies **`900 mm` lift + `600 mm` slide** (`~1.97 m` height) | **Conflict — Must Fix** |
| **Frame & Sensor BOM Sync** | GLB shell is `620×430×980 mm` with **2× diagonal LiDARs**; BOM still lists older **V1 `650×512×900 mm`** frame/panels and **`qty = 1` LiDAR** | **Out of Sync** |
| **Manufacturing Readiness** | Masses (`96.11 kg`) divide BOM chunks roughly; `~12` items are marked `UNVERIFIED`; no fasteners, seals, FEA ribs, or native `.STEP` file in repo | **Pre-Design Benchmark** |

---

## 1. 3D CAD Packaging Anatomy & Doorway Check

![SH-WR1M Monolith 3D CAD Packaging Anatomy and Doorway Verification](images/01_cad_anatomy_and_doorway.png)

### Key Takeaways From the 3D Model
- **Orientation Resolved (`620 L × 430 W × 980 H`):** The text summary wrote *"620 mm (Width) × 430 mm (Depth)"*, which looked too wide for a `600 mm` partition doorway. The actual 3D GLB mesh proves **`430 mm` is the side-to-side width** and **`620 mm` is the front-to-back length** along the drive direction—giving **`85 mm` clearance on each side** through a `600 mm` doorway when the `180 mm` edge brushes tuck inward (`Y = 125 mm`).
- **Packed Internal Layout:**
  - **Lower Chassis (`Z = 0..296 mm`):** `300 mm` front rotary scrub disc (`FLR-01`), dual `180 mm` edge sweepers (`FLR-03`), `450 mm` rear curved V-squeegee (`FLR-04`), vacuum turbine (`FLR-05`), `25.6V` LiFePO4 battery bay, and differential drive (`364 mm` track + 4 swivel castors).
  - **Mid Bay (`Z = 296..725 mm`):** Port side houses the `10 L` clean water tank (`WAT-01`), `12 L` dirty recovery tank (`WAT-02`), and dual `1.5 L` chemical/descaler pods (`WAT-05`, `EXC-02`); starboard side carves out the recessed arm pocket (`Y = -142 mm`) with the `Vortex` brush wash basin (`EXC-10`) at the front.
  - **Upper Attic (`Z = 725..935 mm`):** Sealed electronics bay (`Jetson Orin Nano`, `PIB1` 6-layer board, `Albright SW80` contactor, `G7SA` safety relays) and front sensor visor (`Gemini 335` RGB-D + `24 GHz` mmWave + privacy shutter).

---

## 2. How the 7-DOF Arm & Pocket Mechanism Move

![SH-WR1M Articulated Poses and Modular 6-Layer Exploded View](images/02_arm_poses_and_exploded.png)

- **Stowed Pose (`Tip = [250, -142, 322] mm`):** `J2 = +66°`, `J3 = -156°` folds the forearm straight down into the `Vortex` self-wash basin while remaining strictly inside the `430 mm` width.
- **Collision-Safe Unstow Rule:** Because the arm sits inside a tight starboard pocket (`pocket roof Z = 725 mm`, `rear wall X = 74 mm`, `port bulkhead Y = -77 mm`), **`LFT-02` must slide forward (`~210–220 mm`) before pitching `J2` upward or downward**—otherwise the upper arm hits the pocket roof or tank bulkhead.
- **Exploded Architecture:** All 133 CAD components cleanly separate into 6 functional layers (`Outer Shell`, `Internals & Tanks`, `Mobility & Deck`, `Electronics & Sensors`, `Lift & 5-DOF Arm`, `Add-on Sockets`).

---

## 3. Workspace Reachability: CAD (`305/220 mm`) vs. BOM (`900/600 mm`)

![Workspace Reachability CAD Studio Strokes vs BOM Specification](images/03_kinematic_workspace_comparison.png)

| Washroom Fixture Target | Target XYZ (`m`) | CAD Studio (`305 / 220 mm`) | BOM Spec (`900 / 600 mm`) |
| --- | --- | --- | --- |
| **Toilet Bowl Interior** | `[0.78, -0.05, 0.22]` | **Reachable** (`0.36 mm` err, `40.0 mm` clear) | **Reachable** |
| **Toilet Rim & Seat** | `[0.76, -0.05, 0.42]` | **Reachable** (`0.39 mm` err, `39.3 mm` clear) | **Reachable** |
| **Urinal Vertical Porcelain** | `[0.80, -0.05, 0.78]` | **Reachable** (`0.34 mm` err, tight `0.3 mm` clear) | **Reachable** |
| **Vanity Counter Surface** | `[0.78, -0.05, 0.88]` | **Reachable** (`0.36 mm` err; grazes pocket roof unless extended first) | **Reachable** |
| **Mirror Mid Plane** | `[0.68, -0.05, 1.32]` | **Reachable** (`19.0 mm` err, near max ceiling) | **Reachable** |
| **Mirror High Plane** | `[0.68, -0.05, 1.55]` | **Out of Reach** (`225.8 mm` short; CAD ceiling `~1.38 m`) | **Reachable** (ceiling `~1.97 m`) |

> **Action Needed:** Decide whether Prototype v1 only needs mirror reach up to `~1.35 m` (keeping the compact `305 mm` lift + `220 mm` slide) **or** requires `1.55 m+` full-height mirror cleaning (requiring the taller `900 mm` BOM stage / external top-mounted column).

---

## 4. Stability Margin & Joint Actuator Torques

![Phase 3 Stability Margin and Joint Actuator Torque Validation](images/04_stability_cog_and_torques.png)

### Stability Summary (6-Point Support Polygon)
- **Stowed Dry (`96.11 kg`):** `138.0 mm` tipping margin (`24.8°`), `81.2%` weight over main drive axle.
- **Stowed Wet (`+22 L = 118.11 kg`):** `132.5 mm` tipping margin (`21.4°`) — stays deeply centered inside the support polygon.
- **Worst-Case Full Arm Extension + `1.0 m/s²` Braking:** Still stable (`47.5 mm` dry / `49.1 mm` wet margin inside the front castor boundary), **provided** braking deceleration is capped on wet floors (`μ = 0.40`).

### Why the Gas Spring (`ARM-03`) Is Mandatory on `J2`
- At full horizontal extension (`worst_case` pose, `325 mm` upper arm + `285 mm` forearm + `3.67 kg` wrist/camera/F-T/brush assembly), **`J2` Shoulder Pitch requires `37.2 N·m` just to hold gravity**—nearly **2× the `20 N·m` continuous rating** of `DM-J8009P-2EC` (and close to its `40 N·m` stall peak).
- Adding the **`ARM-03` Suspa C16 Gas Spring (`≥ 18 N·m` counterbalance)** cuts `J2` continuous demand down to **`19.2 N·m`** (safe inside the `20 N·m` continuous limit). During heavy downward toilet-bowl scrubbing (`34.1 N·m` unassisted), reducing wrist payload (`~3.67 kg` total at `J5`) or adding a second small counterbalance strut gives vital thermal safety margin.

---

## 5. BOM Cost/Mass & Critical Pre-Prototype Fixes

![48-Item BOM Breakdown and Engineering Readiness Audit](images/05_bom_mass_cost_and_audit.png)

- **Prototype BOM Baseline:** `48` line items totaling **`₹6,90,779` INR (ex-GST, Prototype MID)** and **`100.9 kg`** BOM mass×qty (`96.11 kg` summed in CAD instances). Highest cost drivers are the 5-DOF arm (`₹161.4k`), harness/seals/brackets (`₹75.3k`), RGB-D cameras (`₹52.5k`), Jetson compute (`₹49.6k`), and chassis/enclosure (`₹42.0k`).

### Top 5 Fixes Before Prototype v1 Ordering
1. **Freeze Power Architecture (`24V` vs. `48V`):** Replace `DM-J4340P` (`max 32V`) or supply a dedicated high-efficiency `48V → 24V` isolated buck converter for `J4`, `DRV-01`, `WAT-03/04/05`, and `FLR-02/03/05`—or standardize Prototype v1 on `25.6V` LiFePO4 (`BAT-01`).
2. **Freeze Lift/Slide Travel (`305/220 mm` vs. `900/600 mm`):** Align CAD pocket rails and BOM purchasing so mechanical stroke matches target washroom fixture heights.
3. **Update `FRM-01`/`FRM-02` BOM for V2 `620×430×980 mm`:** Remove leftover V1 `650×500/512 mm` frame notes and export real solid-body mass/inertia from the native `.STEP` (`sh_wr1_v2_detailed.step`).
4. **Confirm LiDAR Quantity (`1×` vs. `2× RPLIDAR S2L`):** Either add a second `S2L` to the BOM (`+₹26,358`) or verify single-corner blind spots in Gazebo/Nav2.
5. **Complete Detailed Mechanical CAD:** Add fasteners, dynamic hose/drag-chain bend radii across `LFT-01`/`LFT-02`, IP65/IP67 lip-seal grooves, and FEA on the `LFT-02` cantilevered slide.
6. **Evaluate Cylindrical Roller Upgrade (ADR-001):** See the full benchmark study in [Clean-Sheet Scrub Deck Research & ADR-001](../research/clean-sheet-scrub-deck-adr-001.md) on replacing the `Ø300 mm` `FLR-01` rotary disc with a `Ø100 × 320 mm` cylindrical roller + upstream hair hopper to prevent rear squeegee streaking.

---

### Reproducibility
All 5 figures in this report can be regenerated from the synchronized repository configuration via:
```bash
python3 sim/scripts/run_phase3_analysis.py
python3 sim/scripts/generate_audit_figures.py --renders-dir <renders_dir> --meta-json <meta_json>
```
