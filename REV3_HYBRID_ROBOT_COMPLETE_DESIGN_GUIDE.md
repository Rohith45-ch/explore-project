# Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0: Complete Engineering Design Guide

> **Document Scope:** Master Engineering Presentation & Design Reference (`Rev 3.0`)  
> **Primary Sources:** [PROJECT_ARCHITECTURE_REV3.md](file:///home/rishiraj/Chitti%20Robo/PROJECT_ARCHITECTURE_REV3.md), [REV3_PHYSICAL_PACKAGING_STUDY.md](file:///home/rishiraj/Chitti%20Robo/REV3_PHYSICAL_PACKAGING_STUDY.md), [REV3_TANK_CAPACITY_CALCULATION.md](file:///home/rishiraj/Chitti%20Robo/REV3_TANK_CAPACITY_CALCULATION.md), [REV3_WEIGHT_AND_CG_ANALYSIS.md](file:///home/rishiraj/Chitti%20Robo/REV3_WEIGHT_AND_CG_ANALYSIS.md), [REV3_PHYSICAL_LAYOUT.md](file:///home/rishiraj/Chitti%20Robo/REV3_PHYSICAL_LAYOUT.md), [REV3_PHYSICAL_LAYOUT.html](file:///home/rishiraj/Chitti%20Robo/REV3_PHYSICAL_LAYOUT.html)  
> **PDF Companion:** [REV3_HYBRID_ROBOT_COMPLETE_DESIGN_GUIDE.pdf](file:///home/rishiraj/Chitti%20Robo/REV3_HYBRID_ROBOT_COMPLETE_DESIGN_GUIDE.pdf)  
> **Legacy Notice:** [sh_wr1_interactive_cad.html](file:///home/rishiraj/Chitti%20Robo/sh_wr1_interactive_cad.html) is an earlier **Rev 2.0 / 48 V transition** CAD viewer and is **not** authoritative for Rev 3.0.

---

## Status Classification Key
- **`[CONFIRMED]`** Verified Rev 3.0 baseline requirements or manufacturer datasheet dimensions.
- **`[PROPOSED]`** Engineering packaging, layout, or mechanism proposals awaiting hardware prototype validation.
- **`[ESTIMATE]`** Calculated mass, CG, stability, or per-task chemical estimates derived from engineering proxies.
- **`[UNVERIFIED / PENDING]`** Parameters not yet finalized (must be frozen before detailed CAD/URDF and procurement).

---

## 1. What Makes the Robot Hybrid (One Integrated Machine)

The **Hybrid Autonomous Washroom Cleaning Robot (Rev 3.0)** is **ONE physically integrated autonomous mobile manipulator** combining two cleaning capabilities inside the same `640 × 430 × 1120 mm` chassis:
1. **Floor Cleaning (`V1` subsystem):** Powered mobile base with two swerve wheel pods and a bottom-mounted **four-brush floor scrubber** (`Z = 0..135 mm`).
2. **Bathroom Fixture Cleaning (`V2` subsystem):** An upper **six-joint, six-degree-of-freedom (6-DOF) articulated robotic arm** (`960 mm` shoulder height) equipped with an **Orbbec 335Le** camera and dedicated cleaning tools for Western toilets, urinals, washbasins, taps, and mirrors.

**Important Boundary Rule:** `V1` and `V2` are internal functional subsystem labels only. They are **not** two separate robots and never operate independently. Both share one `48 V, 30 Ah` battery, one Board 2 compute/control unit, one `16 L` chemical bay, three colour-coded cleaning pods, and one safety architecture.

![Conceptual 3D Isometric Cutaway](rev3_illustrations/fig01_hero_isometric.png)

---

## 2. Confirmed Rev 3.0 Specifications & Architecture

| Parameter | Rev 3.0 Specification | Status |
| :--- | :--- | :--- |
| **Robot Type** | Integrated hybrid autonomous mobile manipulator | `[CONFIRMED]` |
| **Overall Envelope** | `640 × 430 × 1120 mm` (`L × W × H`) | `[CONFIRMED]` |
| **Battery** | `48 V, 30 Ah` (`~1.44–1.54 kWh`; est. `10–14 kg`) | `[CONFIRMED SPEC / EST. MASS]` |
| **Mobility** | Two swerve wheel pods (crab movement capable) | `[CONFIRMED]` |
| **Additional Support** | Four passive corner swivel castors (`±275, ±155 mm`) | `[PROPOSED]` |
| **Robotic Arm** | Six-joint, six-degree-of-freedom (6-DOF) articulated arm | `[CONFIRMED]` |
| **Arm Actuators** | `2 × RS04`, `2 × RS03`, `2 × RS02` (RobStride 48 V) | `[CONFIRMED]` |
| **Shoulder Mounting Height** | `960 mm` above floor | `[CONFIRMED]` |
| **Arm Joint Order / Links** | Exact order, axis orientations, link lengths & limits | `[UNVERIFIED / PENDING]` |
| **Cameras** | Two `Orbbec Gemini 335Le` (`124×29×50 mm, 220 g, IP67, PoE`) | `[CONFIRMED / DATASHEET]` |
| **Main Computer** | `NVIDIA Jetson Orin Nano` on Board 2 (CM5 removed) | `[CONFIRMED]` |
| **Embedded Controller & Comms** | `STM32` microcontroller + `4G modem` on Board 2 | `[CONFIRMED]` |
| **Floor Cleaning** | Four-brush bottom-mounted scrubber | `[CONFIRMED]` |
| **Wastewater Recovery** | Floating PVA/microfiber pickup roller + active wringer + sealed drawer | `[PROPOSED / UNTESTED]` |
| **Chemical Storage Target** | `16 L` (`6 L` Det, `7 L` HOCl, `2 L` Acid, `1 L` Glass) | `[PROVISIONAL]` |
| **Cleaning Pods** | Three colour-coded pods (replaces shared self-wash cup) | `[CONFIRMED]` |

![Integrated 5-Pillar Architecture](rev3_illustrations/fig09_integrated_architecture.png)

---

## 3. Strict Vertical Physical Arrangement (`640 × 430 × 1120 mm`)

| Vertical Zone | Elevation `Z` (`mm`) | Subsystems & Packaging Intent |
| :--- | :---: | :--- |
| **Upper Section** | `620 .. 1120` | **6-joint, 6-DOF articulated arm** mounted at `Z = 960 mm` (`X = +135, Y = 0`), stowed inside front-upper bay (`Z = 620..990 mm`, `93 mm` clear of front bumper), plus base **Orbbec 335Le** brow (`Z = 1035..1095`). |
| **Middle Section** | `495 .. 850` | Structural mast, **Board 2** (`Jetson Orin Nano + STM32 + 4G`) inside an IP65 rear attic (`Z = 675..830`), power distribution (`Z = 595..665`), Left/Right isolated pump manifolds (`Z = 495..585`), and **three colour-coded pods** (`Z = 495..615`). |
| **Lower Internal Section** | `85 .. 485` | Rear-low `48 V, 30 Ah` battery (`Z = 85..265`), front-low wastewater drawer (`Z = 145..225`), and **4 isolated chemical tanks** (`T3/T4` `Z = 235..405`, `T1/T2` `Z = 275..485`) split symmetrically `8 L` Left / `8 L` Right across a `44 mm` central drip spine. |
| **Bottom Section** | `0 .. 165` | **Four-brush floor scrubber** (`X = +40..+225, Y = ±165, Z = 0..135`), **2 swerve wheel pods** (`(-35, ±135)`), and **4 proposed corner castors** (`(±275, ±155)`). |

![Orthographic and Vertical Section Layout](rev3_illustrations/fig02_orthographic_vertical.png)

---

## 4. Upper Section: Six-Joint, 6-DOF Articulated Robotic Arm

- **Confirmed Hardware:** Six articulated joints driven by `2 × RS04` (`120 × 120 × 56 mm`, `1.42 kg`, `40/120 N·m`), `2 × RS03` (`106 × 106 × 56 mm`, `~0.89 kg`, `20–21/60 N·m`), and `2 × RS02` (`78.5 × 78.5 × 45.5 mm`, `0.405 kg` std / `~0.49 kg` IP67, `6/17 N·m`), mounted at `960 mm` shoulder height, carrying an **Orbbec 335Le** camera with a fail-closed inspection shutter.
- **Target Fixtures:** Western toilets (bowl, rim, seat, exterior), urinals, washbasins, taps, and mirrors.
- **Unverified Kinematics Notice:** Exact joint order, axis orientation, actuator-to-joint mapping, link lengths, and joint hard-stops are **not yet confirmed**. The `L1 = 350 / L2 = 320 / L3 = 120 mm` (`790 mm` reach) envelope shown in diagrams is a **conceptual placeholder** used to bound CG and collision clearances.

![6-DOF Robotic Arm Reach and Actuators](rev3_illustrations/fig03_six_dof_arm_reach.png)

---

## 5. Bottom Section: Four-Brush Scrubber & Wheel-Clearance Study

- **Four-Brush Arrangement `[CONCEPT]`:** Counter-rotating staggered `2 × 2` disc brushes (`X = +40..+225, Y = -165..+165 mm`) give `~330 mm` scrub width while cancelling net floor-scrubbing yaw torque on the swerve drive.
- **Clearance & Thresholds:** Lift actuator retracts brushes `+22 mm` above the floor for `20 mm` washroom sill crossing; a `360°` EPDM splash skirt lifts for tool-free brush access.
- **Wheel-to-Scrubber Interference Check:** Swerve pod steering sweep (`X ≤ +25 mm`) maintains a **`15 mm` hard gap** to the scrubber (`X ≥ +40 mm`), and front swivel castors (`X ≥ +239 mm`) maintain a **`14 mm` hard gap** (`X ≤ +225 mm`) at all `360°` steering angles.

![Bottom Scrubber and Wheel Clearance](rev3_illustrations/fig04_bottom_scrubber_clearance.png)

---

## 6. Four Chemical Tanks & 10-Day Validation (`16 L` Target)

| Tank | Chemical | Prelim. Cap. | Bay Side | Target Surfaces & Delivery Path |
| :-: | :--- | :---: | :--- | :--- |
| **`T1`** | Neutral Detergent | `6 L` | Left (`+Y`) | Floor scrubber + washbasins + toilet exteriors (dedicated Pump 1 / Line 1 / Nozzle 1) |
| **`T2`** | HOCl Disinfectant | `7 L` | Right (`-Y`) | Compatible fixture touch/sanitizing mist (dedicated Pump 2 / Line 2 / Nozzle 2) |
| **`T3`** | Acid Descaler | `2 L` | Left (`+Y`) | Toilet bowls & urinals for urine scale (Viton/PTFE Pump 3 / Line 3 / Nozzle 3) |
| **`T4`** | Glass Cleaner | `1 L` | Right (`-Y`) | Mirrors & glass surfaces (dedicated Pump 4 / Line 4 / Nozzle 4) |

- **Critical Chemical Safety:** Solutions are pre-diluted to approved working strength before loading (no onboard dilution). `T3` (Acid) and `T2` (HOCl) sit on **opposite sides of a `44 mm` central sealed drip spine** and share zero tanks, manifolds, pumps, or nozzles—preventing toxic chlorine gas generation.
- **10-Day Autonomy Finding (`[ESTIMATE]`):** Because all liquids are RTU working solutions, floor scrubbing (`~25 mL/m²` est.) dominates consumption. In a **Medium Public Washroom** (`2 cycles/day`, `25 m²`, `4 sinks, 3 toilets, 2 urinals, 3 mirrors`), **`T1` (`6 L`) empties in `~3.4 days`** (needs `17.7 L` net / `20.36 L` w/ 15% reserve over 10 days). `16 L` only achieves `10 days` in small single-daily-clean washrooms (`~15 m²`, `1 cycle/day`). Practical options (rebalancing to `9 / 3.5 / 2.5 / 1 L`, dock auto-refill for `T1`, or revisiting concentrate dosing) are detailed in [REV3_TANK_CAPACITY_CALCULATION.md](file:///home/rishiraj/Chitti%20Robo/REV3_TANK_CAPACITY_CALCULATION.md).

![Chemical Tanks and 10-Day Validation](rev3_illustrations/fig05_chemical_tanks_10day.png)

---

## 7. Battery, Board 2 Electronics, Mobility & Dual Orbbec 335Le Cameras

- **`48 V, 30 Ah` Battery (`Z = 85..265 mm`):** Low-rear sealed tray beneath an overhanging sloped drip pan, balancing front scrubber and upper arm mass.
- **Board 2 (`Z = 675..830 mm`):** Integrates `NVIDIA Jetson Orin Nano` (CM5 removed), `STM32` real-time MCU, and `4G modem` inside an IP65 upper-middle bay isolated above all liquids.
- **Dual `Orbbec Gemini 335Le` (`124 × 29 × 50 mm, 220 g, IP67, M12 PoE`):** Base camera (`Z = 1065 mm`) supports navigation/obstacles; arm camera behind a fail-closed shutter inspects fixtures/dirt in RAM only (no identifiable imagery saved; uncertain occupancy never treated as empty).

![Board 2 Electronics, Battery and Dual Cameras](rev3_illustrations/fig08_electronics_cameras_mobility.png)

---

## 8. Weight Distribution, Centre of Gravity & Support Polygon

- **Mass Estimates (`1.0 kg/L` water-density proxy):** `68.18 kg` dry / `84.18 kg` full `16 L` wet.
- **Liquid Depletion Invariance:** Lowering the symmetric `8 L + 8 L` tank bays puts liquid CG at `(-53.1, -0.2, 365.3) mm`, so Full → Empty shifts `CGz` by only **`1.3 mm`** (`371.0 → 372.3 mm`).
- **Support Polygon Requirement:** Two swerve pods alone cannot stand statically; adding **4 passive corner swivel castors (`±275, ±155 mm`)** creates a **`550 × 310 mm` rectangular support polygon**. Worst-case lateral reach (`Empty + Sideways Max + 25 N lateral pull`) retains **`73.1 mm` margin (`10.6°` tilt)**. Base travel must lock (`v = 0`) whenever the arm leaves stow.

![CG and Support Polygon Stability](rev3_illustrations/fig06_cg_support_polygon.png)

---

## 9. Proposed Floor-Cleaning & Wastewater Recovery System

> **Status:** `[PROPOSED / UNTESTED]` — Requires wet-tile prototype testing. Rev 2.0's `12 L` dirty tank and vacuum turbine are removed.

**Recovery Chain:** `Four-brush scrubber → Floating PVA/microfiber pickup roller → Active pinch wringer → Sealed 2.5–3.0 L front slide-out collection cartridge` (`Z = 145..225 mm`). Eliminates vacuum noise/aerosols and isolates contaminated floor slurry completely below the clean chemical bay.

![Proposed Wastewater Recovery Pipeline](rev3_illustrations/fig07_wastewater_recovery.png)

---

## 10. Complete Coordinated Operational Workflow (14 Steps)

1. Start & system self-check (battery, tanks, arm stowed, shutter closed). → 2. Navigate washroom via swerve pods. → 3. Detect obstacles & fixtures. → 4. Clean floor using bottom 4-brush scrubber + roller recovery. → 5. Crab-position & lock base at target fixture. → 6. Verify stall occupancy (fail-closed). → 7. Open arm camera shutter **only** if empty verified. → 8. Use 6-joint arm + 335Le to inspect fixture. → 9. Select matching colour-coded pod/isolated chemical line. → 10. Perform controlled cleaning. → 11. Inspect result in memory (retry if needed, discard frames). → 12. Close shutter, rinse tool, stow arm. → 13. Repeat for remaining fixtures. → 14. Return to dock, recharge `48 V` pack, and send 4G status summary.

![14-Step Coordinated Operational Workflow](rev3_illustrations/fig10_operational_workflow.png)

---

## 11. Advantages, Disadvantages & Engineering Trade-offs of Rev 3.0

> **Assessment Principle:** This evaluation balances genuine engineering advantages against real limitations, complexity, and risks. **Confirmed benefits** (established by geometry/datasheet specs) are separated from **engineering expectations** and **unverified claims** requiring prototype testing. Proposed mitigations are engineering directions—not yet proven solutions.

### 11.1 Subsystem-by-Subsystem Engineering Trade-offs

#### 1. Integrated Hybrid Architecture (One Chassis: Floor + Fixture Cleaning)
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| Eliminates managing, charging, and coordinating two separate robots in tight `600 mm` stalls; shares `48 V 30 Ah` battery, Board 2, navigation, and `16 L` bay (`CONFIRMED` architectural integration). | Tight internal packaging (`640 × 430 × 1120 mm`), higher single-point failure coupling (a scrubber or arm fault can sideline the whole robot), and harder repair access than single-purpose machines. | Modular sub-assemblies (slide-out battery/wastewater drawers, gull-wing tank doors, bolted `960 mm` V2 shoulder flange) + degraded-mode scheduling (floor-only fallback if arm faults). |

#### 2. Six-Joint, 6-DOF Articulated Robotic Arm (`2×RS04, 2×RS03, 2×RS02` @ `960 mm`)
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| Full 6-DOF orientation flexibility to reach inside toilet bowls, around taps/basins, across urinals, and up to mirrors (`EXPECTATION`); high torque margin (`120 N·m` RS04 peak, `DATASHEET`). | High actuator BOM cost & mass (`~10.0 kg` total arm estimate), elevated `960 mm` mount shifts CG outward (`+45 mm` Fwd / `-46 mm` Sideways) during reach, and kinematics/links remain unverified. | Lock base travel (`v = 0`) when arm exits stow; favor `±30°` forward approaches over `90°` side reach; freeze joint order/link lengths via reachability & torque simulation before CAD freeze. |

#### 3. Bottom-Mounted Four-Brush Floor Scrubber
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| Counter-rotating staggered pairs (`~330 mm` swath) provide balanced scrubbing torque without yaw drift (`EXPECTATION`); low bottom placement keeps deck mass near `Z = 67.5 mm`. | Limited `20 mm` wet threshold clearance unless lifted; hair/grit entanglement on bristles; splash risk near low electronics/wheels; awkward underside service in tight spaces. | Motorized `+22 mm` lift actuator for thresholds, `360°` liftable EPDM splash skirt, tool-free quick-release brush hubs accessible from the front, and `14–15 mm` hard radial gaps to all wheels. |

#### 4. Four Chemical Tanks (`16 L` Provisional: `6+7+2+1 L` RTU)
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| Independent tanks, pumps, valves, and lines prevent Acid (`T3`) and HOCl (`T2`) mixing (`CONFIRMED` safety requirement); pre-diluted RTU removes onboard mixing pumps; `8 L + 8 L` split gives `0 mm` lateral bias. | `16 L` RTU **cannot** achieve 10 days in medium/high traffic (`T1` empties in `~3.4 days` estimate); `16 kg` liquid mass consumes payload; acid (`T3`) requires Viton/PTFE wetted parts and shelf-life tracking (HOCl degrades over time). | Rebalance allocation (`9/3.5/2.5/1 L`) for `~5-day` service, add dock auto-refill for `T1` (or revisit concentrate dosing), use UV-opaque HDPE for HOCl, and enforce SDS material compatibility checks. |

#### 5. Vertical Physical Arrangement (`Arm Top → Electronics Mid → Tanks/Bat Low → Scrubber Bottom`)
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| Places heavy battery (`~12 kg`) and liquids (`16 kg`) low (`CGz ≈ 371 mm`), isolates Board 2 (`Z = 675..830 mm`) above all fluids, and keeps the `960 mm` arm cleanly above tanks and pods (`CALCULATED`). | `960 mm` shoulder must still reach down to `~228 mm` toilet bowls without colliding with the front pods (`Z = 495..615 mm`) or scrubber; stacked bays complicate mid-chassis wiring/tubing routing. | Keep stowed arm behind pods at elbow (`X = 86 mm`) and above pods at wrist (`Z = 781..901 mm`); enforce software keep-out zones and dedicated vertical cable/hose channels. |

#### 6. Two Swerve Wheel Pods + Four Proposed Passive Corner Castors
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| Sideways crab motion enables tight stall entry and lateral alignment with urinals/basins without wide turning arcs (`CONFIRMED` capability). | Two swerve pods alone cannot stand statically; requires 4 passive castors (`550 × 310 mm` polygon), adding steering actuator complexity, potential scrubbing drag on uneven/grouted floors, and wheel-load sensitivity. | Spring-loaded swerve suspension (`~65–70%` static preload) to maintain wet-tile traction over grout/drains; cap lateral crab acceleration at `≤ 1.5 m/s²` (`≥ 98 mm` margin). |

#### 7. Board 2 (`Jetson Orin Nano + STM32 + 4G Modem`) Architecture
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| Combines GPU AI/vision (`Orin Nano`) with deterministic real-time motor/safety loops (`STM32`) and remote telemetry (`4G`) on one protected upper-mid board (`CONFIRMED` topology; removes CM5 complexity). | High compute + depth camera thermal load inside an IP65 splash-protected attic; Jetson↔STM32 link dropouts or software hangs could stall arm/base coordination; Board 1 power split remains undefined. | Filtered thermal ducting with temperature derating, hardware STM32 heartbeat watchdog (`< 50 ms` safe-stop on Jetson timeout), and formal Board 1/2 Interface Control Document (ICD). |

#### 8. Dual `Orbbec Gemini 335Le` Cameras & Fail-Closed Privacy Shutter
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| `IP67` dust/waterproof Gigabit Ethernet PoE eliminates fragile USB-C arm cables (`DATASHEET`); enables obstacle nav + close-range fixture inspection + RAM-only privacy (`CONFIRMED` design intent). | Wet ceramic specular glare, washroom mirrors (false depth reflections), low-light stalls, and arm self-occlusion degrade stereo depth; mechanical shutter adds a wear/jam point. | Combine dual 335Le streams with polarized/angle-aware inspection poses, keep secondary LiDAR/mmWave under evaluation for mirror/occupancy robustness, and use spring-return fail-closed shutter hardware. |

#### 9. Proposed Wastewater Recovery System (`PVA Roller + Active Wringer + Sealed Drawer`)
| Advantages | Disadvantages | Proposed Mitigation |
| :--- | :--- | :--- |
| Replaces heavy/noisy `12 L` vacuum & turbine (`~3.4 kg` saved), prevents exhaust aerosols in public restrooms, and stays compact (`Z = 145..225 mm`) (`PROPOSED`). | **Completely untested (`UNVERIFIED`):** `2.5–3.0 L` drawer fills faster on very wet floors, PVA roller can smear if saturated or fouled by hair/grit, and wringer pinch load adds drive friction. | Build a wet-tile bench rig before CAD freeze to measure pickup efficiency, wringer torque, hair-shedding behavior, and overfill float-switch cutoffs. |

---

### 11.2 Overall Rev 3.0 Summary & Triage

#### Five Biggest Advantages of the Complete Rev 3.0 Robot
1. **True Single-Machine Floor + Fixture Automation:** Eliminates multi-robot handoffs inside cramped `600 mm` washroom stalls (`CONFIRMED` concept).
2. **Narrow-Doorway Swerve Agility:** `430 mm` width + sideways crab movement unlocks tight stall & urinal alignment (`CONFIRMED` envelope/mobility).
3. **Liquid-Invariant Low Centre of Gravity:** Symmetric `8 L + 8 L` lower tank bays keep `CGz` within `1.3 mm` (`371.0 → 372.3 mm`) from Full to Empty (`CALCULATED ESTIMATE`).
4. **Hardware-Isolated Chemical & Electrical Safety:** Opposite-side Acid (`T3`) vs. HOCl (`T2`) separation (`44 mm` spine) + IP65 Board 2 attic well above all fluids (`PROPOSED` packaging).
5. **Ruggedized PoE Perception & Privacy-by-Design:** `IP67` M12 PoE `Orbbec 335Le` cameras + fail-closed shutter + RAM-only processing (`CONFIRMED` hardware/policy).

#### Five Biggest Engineering Challenges
1. **10-Day RTU Chemical Shortfall:** `16 L` pre-diluted capacity empties `T1 (6 L)` in `~3.4 days` on medium washrooms (`CALCULATED ESTIMATE`).
2. **Unverified Wastewater Recovery Performance:** No physical test data yet on PVA roller pickup efficiency on grouted, hair-bearing public toilet floors (`UNVERIFIED`).
3. **Lateral Tipping Margin Under Elevated Sideways Reach:** `430 mm` width limits lateral support half-track (`±155 mm`), dropping worst-case margin (`Case 12`) to `73.1 mm / 10.6°` (`CALCULATED ESTIMATE`).
4. **Unfrozen 6-DOF Arm Kinematics & Tooling:** Exact joint order, link lengths, counterbalance/torque margins, and 3-pod tool interfaces are not yet defined (`UNVERIFIED`).
5. **High Packaging Density & Thermal/Service Coupling:** Fitting 6-DOF arm stowage, 4 tanks, 4 pumps, 3 pods, battery, swerve pods, and scrubber inside `640 × 430 × 1120 mm` leaves tight service margins (`PROPOSED`).

#### Engineering Readiness Triage

| Acceptable Limitations (Manageable) | Must Resolve Before Manufacturing | Requires Prototype Testing |
| :--- | :--- | :--- |
| • `v = 0` drive lock while arm is deployed (`safety-positive`).<br>• Favoring `±30°` forward cleaning poses via swerve crab alignment.<br>• Manual daily/shift emptying of `2.5–3.0 L` wastewater drawer (if dock drain omitted). | • Freeze **6-DOF arm** joint order, axis directions, link lengths & limits.<br>• Finalize **swerve pod** OEM dimensions, **4 corner castors**, and **`48 V 30 Ah`** battery pack SKU.<br>• Resolve **`16 L` RTU refill cadence** against actual site counts & SDS.<br>• Specify **Board 1/2 ICD**, E-stop/STO, and **secondary occupancy sensors** (LiDAR/mmWave). | • **PVA pickup roller + active wringer** efficiency on wet, grouted washroom tile.<br>• **6-DOF arm reachability & wrist torque** on real Western toilets, urinals, taps & mirrors.<br>• **Swerve + 4-castor threshold crossing** (`20 mm` wet sill) & traction.<br>• **Dual `335Le`** mirror glare & fail-closed shutter durability. |

#### Balanced Engineering Assessment
Rev 3.0 is a **coherent, physically viable single-robot mobile manipulator architecture**: removing the Rev 2.0 pocket-lift rail, CM5, shared wash cup, and bulky vacuum cleanly simplifies the system into a strict vertical stack (`Upper 6-DOF Arm → Middle Protected Electronics/Pods → Lower Battery/Tanks → Bottom 4-Brush Scrubber`) with a well-centered static CG (`~371 mm`). However, the robot is **not ready for manufacturing release**. Its commercial viability and operational reliability hinge on three unresolved engineering gates: **(1)** validating the untested PVA roller/wringer wastewater concept on real washroom tiles, **(2)** freezing the 6-DOF kinematic chain and swerve/castor hardware SKUs, and **(3)** reconciling the `16 L` RTU chemical volume limit against real-world multi-cycle washroom consumption.

---

## 12. Conflicts, Unresolved Specifications & Next Engineering Steps

- **Legacy Conflicts (`sh_wr1_interactive_cad.html` vs. Rev 3.0):** Legacy CAD has `620×430×980 mm` envelope, pocket-lift rail + telescopic slide, 5-DOF Damiao arm, differential drive, CM5 + Jetson, shared vortex wash cup, and `12 L` vacuum recovery. **None** of those are valid in Rev 3.0.
- **Decisions Required Before CAD/Code Freeze:**
  1. Confirm **6-DOF arm joint order, axis orientation, actuator mapping, link lengths, and joint limits**.
  2. Freeze **swerve pod OEM specs** (`≤ Ø120 mm` sweep), **4 passive castor selection**, and **`48 V 30 Ah` battery dimensions**.
  3. Prototype-test the **PVA roller + active wringer wastewater cartridge**.
  4. Supply actual **washroom fixture counts, floor area (`m²`), daily cycles, and chemical TDS/SDS** to resolve the `16 L` RTU runtime limit.
  5. Finalize **3-pod colour-to-chemical mapping**, **privacy shutter hardware**, and **secondary navigation/occupancy sensors** (LiDAR/mmWave retention TBD).
