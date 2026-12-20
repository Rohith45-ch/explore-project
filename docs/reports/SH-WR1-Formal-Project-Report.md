# SH-WR1 Autonomous Washroom-Cleaning Robot — Formal Project Report

**Report No:** `SH-WR1-PR-2026-V2` (Rev 2.0) | **Issue Date:** `2026-12-20`  
**Compiled A4 Portrait PDF (with synchronized 12-page Index):** [`SH-WR1-Formal-Project-Report.pdf`](SH-WR1-Formal-Project-Report.pdf)

---

## 1. Title Page & Document Control

- **Project Name:** SH-WR1 Autonomous Commercial Washroom-Cleaning Robot (V1 / V2 / Target Hybrid)
- **Client / Target Segment:** Grade-A MNC Corporate Offices, High-Rise Skyscrapers & Shopping Malls
- **Prepared By:** SH-WR1 Robotics & Systems Engineering Team (Rohith Kumar C., Siva P., & Contributors)
- **Project Stage:** Phase 3 Simulation & Digital CAD Verification (Pre-Hardware Rig Procurement)
- **Verification Basis:** `pytest` (`12 passed in 0.49s`), `sim/scripts/run_phase3_analysis.py`, `cad/sh_wr1_v2/` WebGL Chrome CDP QA (`160` parts, `0` JS errors), and Siva `SANIBOT-X1` CAD review (`Psiva-creator/Sanatizing_Bot_V1_V2`).

---

## 2. Index

1. Title Page & Document Control
2. Index
3. Executive Summary
4. Introduction and Background
5. Objectives
6. Scope of Work
7. Methodology / Technical Details
8. Project Plan and Schedule
9. Cost Estimate and Budget
10. Resources
11. Risk Assessment
12. Safety, Quality and Statutory Compliance
13. Findings and Analysis
14. Conclusions and Recommendations
15. Annexures & Review Sign-Off

*(See [`SH-WR1-Formal-Project-Report.pdf`](SH-WR1-Formal-Project-Report.pdf) Page 2 for exact paginated PDF page numbers 1–12.)*

---

## 3. Executive Summary

SH-WR1 is an autonomous commercial washroom-cleaning robot designed for **Grade-A MNC offices, high-rise skyscrapers, and shopping malls**, uniting floor cleaning and 3D fixture sanitation in a narrow chassis (`≤ 460 mm` body width) for `600 mm` partition doors and `DCK-02` janitor-closet docks.

- **Prototype Budget (ex-GST):** Clean V1 baseline `₹6,81,279` total (`₹6,36,999` onboard); `V2-Lite` (no port dry HEPA) `₹7,97,157` onboard; `V2-Full Hybrid` `₹8,25,657` onboard / `₹8,78,737` total (incl. dock).
- **Schedule (`[EST]`):** 20–24 weeks across 4 gated phases (Spec/CAD Lock → Rig A & Rig B Bench Validation → Integration/HIL → `DCK-02` & MNC Pilot).
- **Key Findings:** MNC/mall stalls lack floor drains and require bone-dry floors (`Pass 1 Dry Pickup → Pass 2 Fixtures → Pass 3 Low-Moisture Scrub + Squeegee Vacuum`). Wet recovery and dry `HEPA` vacuuming must be isolated (`Domel 457` bypass vs. `Domel 758` thru-flow). Rohith's target stack combines **Dry Vacuum + Rotary Disc Scrub + Siva-inspired Top-Layer 6-DOF Arm with Detachable Brushes**.
- **Recommendation:** Lock the two remaining choices (**Twin `Ø170 mm` vs. Single `Ø300 mm` disc** and **"Vacuum Hand / Ejecting"** scope), freeze the unified `.STEP` CAD with an enclosed rear brush rack, and validate Rig A and Rig B independently before full build.

---

## 4. Introduction and Background

- **Why Needed:** High-traffic commercial restrooms require frequent sanitation without buying separate floor-scrubber and toilet-arm fleets.
- **Previous Work:** `SH-WR1M` (`620×430×980 mm`, `96.11 kg`) → `SH-WR1 V2 Hybrid` (`660×460×1,050 mm`, `130.61 kg`, `160` parts) → Siva's `SANIBOT-X1` (`764×452×1,414 mm`, `691` parts, top-mounted 6-DOF arm & 4-slot rear brush rack) → 2026-12-19/20 MNC/Skyscraper/Mall dry-restroom pivot.

## 5. Objectives

| Area | Measurable Target | Verification Criterion |
| --- | --- | --- |
| **Doorway Access** | Width `≤ 460 mm` (`≤ 500 mm` max) | Clears `600 mm` doors with `≥ 70 mm/side` margin |
| **Fixture Reach** | `Z = 0.35 m` WC to `Z ≥ 1.55 m` mirror | IK error `≤ 1.0 mm` (`1.70 m` verified in V2 CAD) |
| **Floor Dryness** | Dry pickup first + `≥ 88%` water pickup | Tile dry in single pass; zero slip puddles |
| **Cycle & Autonomy** | `~33.5 min` / `25 m²`; `≥ 4.5 h` mixed | `48 V 40 Ah` (`1,920 Wh`); `≥ 2` rooms per `12 L` refill |
| **Hygiene & Safety** | `0%` cross-contamination; hardware STO | Segregated brushes + enclosed drip rack + `G7SA` STO + `DPDP` mmWave |

---

## 6. Scope of Work

- **Included:** Wall-hung EWCs, sensor urinals, granite vanities/basins, full mirrors, zero-threshold tile/stone floors, `DCK-02` janitor-closet auto-docking, optional dry carpeted corridors (with port HEPA pod), ROS 2 autonomy, and 3D CAD digital twin.
- **Excluded:** Pushing bulk water into stall floor drains, floor-level Indian squat pans (`Z = 0.05 m`), `20 mm` flooded granite thresholds, deep/high-pile carpets, office desks, external skyscraper glass façades, and harsh `HCl` acid washdowns.

![MNC Dry-Restroom Shift and Disc Scrub Packaging Fix](images/29_mnc_dry_restroom_and_disc_vs_roller.png)

---

## 7. Methodology / Technical Details

1. **Top Layer (Siva-Inspired):** Top-deck 6-DOF arm (`~850–900 mm` reach) + `ISO`/bayonet quick-change wrist + enclosed rear detachable brush rack with drip baffle & rinse cup.
2. **Mid Layer:** `48.0 V 40 Ah LiFePO4` + isolated `48 V → 24 V 40 A` DC-DC + `Jetson Orin Nano 8 GB` + `PIB1` MCU + `12 L / 14 L` HDPE tanks + isolated dry cyclone/`H13 HEPA`/`3.0 L` dust bin.
3. **Bottom Layer:** Front dry-vac intake (`Domel 758`) + Rotary Disc Scrubber (**Twin `Ø170 mm`** compact or **Single `Ø300 mm`** on `~750 mm` frame) + rear V-squeegee (`Domel 457`) + `4.5:1` rocker differential drive.
4. **Open Decisions `[PENDING]`:** (a) Twin `Ø170 mm` vs. Single `Ø300 mm` disc layout; (b) `"Vacuum Hand / Ejecting"` mechanism (AI vision detecting, arm vacuum wand, or auto-eject/`7.5 bar` wrist jet).

![V2 CAD Internals and Mirror Reach](images/27_v2_cad_internals_and_mirror_reach.png)
![Siva SANIBOT-X1 Top-Arm Reference](images/28_siva_sanibot_top_arm_reference.png)
![Rohith Selected 3-Layer Stack and Version Metrics](images/30_rohith_target_stack_and_version_metrics.png)

---

## 8. Project Plan and Schedule & 10. Resources

| Phase | Window `[EST]` | Milestone | Lead |
| --- | --- | --- | --- |
| **Phase 1: Spec & CAD Lock** | Weeks 1–4 | Frozen `.STEP` CAD + vendor quotes | Mechanical + Systems Leads |
| **Phase 2: Rig A & Rig B** | Weeks 5–12 | Rig A `≥ 88%` pickup; Rig B `1,000` swaps | Mechatronics + Controls Leads |
| **Phase 3: Integration & HIL** | Weeks 13–18 | Full IP65, ZMP, `STO` & `DPDP` HIL pass | Robotics SW + Electronics Leads |
| **Phase 4: Dock & MNC Pilot** | Weeks 19–24 | `33.5 min` washroom cycle w/ `DCK-02` | Full Team + Facility Partner |

- **Resources:** 5 core engineering roles (Mechanical/CAD, Embedded/Power, ROS 2/Controls, AI/Perception, QA/Integration), bench test rig & oscilloscope/torque instruments, and India-local `SS316`/`HDPE`/`6061`/PCB/LFP fabrication (`~75–85%` feasible).

---

## 9. Cost Estimate and Budget (`₹ INR`, ex-GST)

| Line Item | Scope | Amount (`₹`) | Basis |
| --- | --- | ---: | --- |
| **Clean V1 Baseline** | 47 active `SH-WR1M` rows (excl. `EXC-06 qty=0`) | `₹6,81,279` | `11 LIST / 37 EST` |
| **V2 Core Upgrades (excl. port dry vac)** | `48 V 40 Ah`, `48→24 V`, `2× 200 W` rocker, `2× S2L`, `LFT-01/02`, `SS316`, deck/tools/tanks, `DCK-02` RO | `+₹1,68,958` | `EST` / `LIST` |
| **Subtotal: V1-Lite (Washroom Only)** | Onboard `₹7,97,157` + Offboard `₹53,080` | **`₹8,50,237`** | Total (`₹7,97,157` onboard) |
| **Port Dry Vac Module** | `240 mm` shoe + `Domel 758` + cyclone + `H13 HEPA` + `3.0 L` bin | `+₹28,500` | `EST` / Onboard |
| **Total: V2-Full Hybrid** | **Onboard `₹8,25,657` + Offboard `₹53,080`** | **`₹8,78,737`** | **Prototype Total** |

- **Funding & Payment Gates:** Internal / Sponsor Capital (`[PENDING]`); staged POs: `35%` Gate 1 (Rig A/B core) → `45%` Gate 2 (chassis/tanks/PCB) → `20%` Gate 3 (`DCK-02`/spares).

---

## 11. Risk Assessment & 12. Safety, Quality and Compliance

- **Top Risks:** `Ø300 mm` disc castor clash (solved by Twin `Ø170 mm` or `~750 mm` body), wet `HEPA` blinding (solved by physical wall + dual blowers or `0.8 L` hopper), top-arm E-stop tipping (mitigated by `v ≤ 0.15 m/s` interlock), `37` unquoted `EST` items, and FTO vs. `US12440076B2` / `CN310188487S`.
- **Safety & Compliance:** Hardware `G7SA` `STO` loop (`< 20 ms`), `HLK-LD2410B` mmWave + `EXC-08` hardware `DPDP` camera kill switch, `IP65` attic / `IP67` wrist, `Class 1` LiDAR, `UN 38.3` LFP cells, and facility plumbing/elevator sign-offs.

---

## 13. Findings and Analysis

![Wet vs Dry Vacuum 3D Cutaway](images/26_vacuum_wet_vs_dry_3d_cutaway.png)
![4-Version 3D Comparison](images/25_v2_4versions_3d_comparison.png)

- `Domel 457` (`22.38 m/s` in `32 mm` hose) and `Domel 758` (`21.16 m/s` in `38 mm` duct) both clear `20 m/s` vertical entrainment velocity while remaining incompatible in a shared filter path.
- `4.5:1` rocker suspension raises drive-axle weight share from `32.8%` to `67.4%` unloaded (`63.1%` @ `100 N` scrub), enabling reliable wet-tile traction.
- `pytest` (`12 passed in 0.49s`), Phase 3 analysis, and Chrome CDP WebGL verification (`0` JS/console errors across V2 CAD & 4-Version visualizer) all pass.

---

## 14. Conclusions, Recommendations & 15. Annexures

1. **P0:** Lock Disc Scrub geometry (`Twin Ø170 mm` vs. `Single Ø300 mm`) and `"Vacuum Hand / Ejecting"` specification.
2. **P1:** Freeze unified Top-Layer Arm + Enclosed Brush Bay + Dry Vac + Disc Scrub `.STEP` CAD.
3. **P2:** Build & pass Rig A (Floor/Mobility) and Rig B (Arm/Tooling) independently.
4. **P3:** Integrate full prototype + `DCK-02` for single-floor MNC/mall pilot.

![Phase 3 Stability and Torque Validation](images/04_stability_cog_and_torques.png)

| Role | Team / Name | Status | Date |
| --- | --- | --- | --- |
| Prepared By | SH-WR1 Engineering Team (Rohith Kumar C.) | Compiled & Verified | 2026-12-20 |
| CAD / Technical Review | SH-WR1 Hardware & CAD Team (Siva P. / Team) | Pending Open Lock Sign-Off | 2026-12-20 |
| Approved By | Project Lead / Sponsor Authority | Pending Approval | — |
