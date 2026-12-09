# SH-WR1 Global Robotics Benchmark: Hands, Arms, Tanks, Brushes & India Feasibility

> **PDF Version:** Download or open [SH-WR1-Global-Benchmark-Hands-Tanks-India-Feasibility.pdf](SH-WR1-Global-Benchmark-Hands-Tanks-India-Feasibility.pdf) (also saved locally to `/home/rohith/Downloads/`).  
> **Preview in VS Code:** Press **`Ctrl+Shift+V`** to view this complete research guide with all inline figures.

---

## 1. Executive Context & SH-WR1 Baseline

The **SH-WR1 Autonomous Washroom-Cleaning Robot** (`SH-WR1M` Monolith) targets standalone heavy-duty sanitation across commercial and institutional restrooms (`15–40 m²`). Combining our internal 3D CAD audit ([sh-wr1m-cad-and-design-audit.md](sh-wr1m-cad-and-design-audit.md)) and our 16-robot clean-sheet study ([clean-sheet-scrub-deck-adr-001.md](../research/clean-sheet-scrub-deck-adr-001.md)), this dossier answers four core engineering questions for the team:

1. **What international commercial models exist**, and how do their body, tank, arm, and brush designs differ?
2. **Which robotic "hand" (end-effector) and arm architecture** works best in wet, corrosive washrooms (anthropomorphic hands vs. parallel pickers vs. detachable quick-change brushes vs. curved under-rim arms vs. single vs. dual arms)?
3. **What tank, chassis, and brush variations** work best inside tight `430–460 mm` stalls?
4. **Can these international architectures work in India today**, and which parts can be locally manufactured vs. imported?

![SH-WR1M 3D CAD Packaging Anatomy and Doorway Fit](images/01_cad_anatomy_and_doorway.png)

---

## 2. Global Benchmark: 18+ International & Indian Robot Models

![Industry Benchmark Footprints and Fluid Tank Mass Trade-off](../research/images/slide_05_image-5-1.png)

| Robot / Company | Origin & Class | Envelope (`L×W×H mm`) | Mass | Tanks (`Clean/Waste`) | Mobility | Arm & End-Effector | Floor Deck / Cleaning Method |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Primech AI HYTRON** | Singapore (Restroom Arm) | `733 × 409 × 1,311` | `100 / 128 kg` | `8–10 L / 5 L (+1.5–2.5 L)` | 4-Mecanum (`200W`) | 6-axis force-controlled arm + self-clean bay | Spot wand / blower (`NO belly scrub deck`); Orin NX |
| **HiveBotics Abluo Mk1/Mk2** | Singapore (Restroom Arm) | `750×460×1500` (Mk2) | `180–225 kg` | Steam/Chem + Vac | Mobile base + 3D SLAM | 6-DOF arm (MoveIt Pro) + integrated turret | `173°C` high-pressure steam, chem jet, vac & blow dry |
| **Somatic BCR** | USA (Restroom Arm) | Compact "mini-fridge" | Unpub. | `8–12 rooms/chg` | Mobile AMR + VR-trained | 6-DOF arm + **quick-change tools** | Spray/scrub/vac wands + blower (`NO belly scrub deck`) |
| **LionsBot T1** | Singapore (Dual-Arm) | Unpub. | Unpub. | Tool rinse bay | Mobile base + teleop fallback | **Dual arms** ("floor-to-mirror") | Picks litter, scrubs fixtures; pairs w/ `R3/R5` scrubbers |
| **Wangchao / Yuanshi C1** | China (Hybrid) | Narrow IP chassis | Unpub. | Spray + Recovery | Compact narrow base | Single articulated arm (VLA) | **YES** — integrated floor scrub/suction deck |
| **ugo Pro / ugo Nova** | Japan (Mira Robotics) | Height `1,260–1,620 mm` | `~100 kg` | Utility/cart | 4-Mecanum + lift waist | **Dual 7-axis arms** (`843 mm` reach, `22 DoF` sys) | 1-axis grippers for doors, inspection & cleaning |
| **Altan Robotech Giddel** | USA (Toilet Arm) | Portable bowl-mounted | Compact | Uses bowl water | Seat-bracket mount | **Telescopic curved under-rim arm** | Non-spinning curved brush w/ 3D memory-touch |
| **Roborock Saros Z70** | China (Home/Light) | `~79.8 mm` tall disc | Compact | Micro mop tank | Differential base | 5-axis foldable **OmniGrip** arm (`300 g`) | Light litter pickup (`socks/tissues`) + `22,000 Pa` vac |
| **Gausium Phantas** | China (Floor Scrubber) | `585 × 445 × 619` | `65 kg` | `11.5 L / 10.5 L` | Differential + castors | None | `330 mm` 4-in-1 scrub/vac/sweep (`350–700 m²/h`) |
| **LionsBot R3 Scrub** | Singapore (Scrubber) | `521 × 482 × 655` | `53–60 kg` | `21 L / 24 L` | Differential + castors | None | `370 mm` scrub / `520 mm` mop (`500–800 m²/h`) |
| **Pudu CC1 / CC1 Pro** | China (Floor Scrubber) | `629 × 552 × 695` | `75 kg` | `15 L / 15 L` | Differential + castors | None | `380–400 mm` **cylindrical roller** + side brush |
| **Peppermint SD20 / SD45** | **India — Pune** (Scrubber) | `775 × 620` (SD20) | Unpub. | `25 L / 28 L` | Differential industrial | None | `440 mm+` heavy-duty scrubber-dryer (airports/hospitals) |
| **Kärcher KIRA B 50** | Germany (Scrubber) | `1,100 × 750` | Heavy walk-behind | `55 L / 55 L` | Traction drive | None | **`550 mm` roller** (`1,350 RPM`, `80 g/cm²`) + **`2 L` hopper** |
| **Kärcher BR 30/4 C** | Germany (Benchmark) | Compact upright | `12.4 kg` | `4 L / 4 L` | Manual push | None | `300 mm` `1,450 RPM` roller (`100 g/cm²`) + dual squeegee |
| **Puductor 2 / Keenon M2 / SESTO** | China / SG (Mist/UV) | `500–544 mm` wide | `60–70 kg` | `15 L / 0 L` | Diff base | None | Dry mist + `254 nm` UV-C (`fails CDC biofilm friction`) |
| **SH-WR1M (Current Repo)** | **India Target (Hybrid)** | `620 × 430 × 980` | `96.1 kg` dry | `10 L / 12 L (+3 L)` | Mid-axle diff + 4 castors | 7-DOF pocket lift+slide+arm + quick coupler | `Ø300 mm` rotary disc (V1) → **Cylindrical roller (V2)** |

---

## 3. Robotic "Hands" (End-Effectors): All Variations, Pros & Cons

![Robotic Hand and End-Effector Variations](images/06_hands_and_end_effectors.png)

### Detailed Trade-Off Analysis
1. **Autonomous Anthropomorphic 5-Finger Hand (`FAIL for Wet Washrooms`):** Tendon cables, miniature encoders, and tactile skins rapidly corrode under `HCl`, hypochlorite, and `EO/HOCl` mist; payload torque is far too low for mineral-scale scrubbing, and crevices trap biological soil (`USD 3k–15k`).
2. **2-Finger Parallel Picking Gripper (`Auxiliary Only`):** Used on *Saros Z70* and *ugo* to clear floor debris, unlatch stall doors, and lift toilet lids. Cannot spin a scrubbing brush or maintain flat porcelain contact without wrist compliance.
3. **Normal Arm + IP67 Quick-Change Detachable Brushes (`Strong Hygiene`):** Adopted by *Somatic BCR* and industrial `FOUK QTC` (`IP67`, `±0.015 mm` repeatability) couplers. Enforces **physical segregation** (toilet bowl brush never touches vanity counters or mirrors), delivers full `20 N·m` rotary drive, and seals electronics behind EPDM/Viton rings.
4. **Integrated Hybrid Wrist Hub (`RECOMMENDED for SH-WR1`):** Combines an **IP67 mechanical/fluid quick-change coupler** (water jet, disinfectant spray, wet vacuum suction + tool ID pins) with an **auxiliary high-stiffness 2-finger utility clamp/hook** recessed on the wrist frame so the robot can both open stall doors / lift toilet seats AND swap segregated scrubbers.
5. **Fixed Multi-Nozzle Turret (`Fast Cycle, Heavy Wrist`):** Used on *HiveBotics Abluo* (`173°C` steam + chem jet + vac in one fixed head). Eliminates tool-swap dock delays (`0 s`) but pushes distal wrist mass (`>3.5 kg`), straining `J2/J5` motors unless heavily counterbalanced.

---

## 4. Arm Architectures: Straight vs. Curved Under-Rim vs. Dual-Arm

![Robotic Arm Architectures Straight Curved Pocket and Dual-Arm](images/07_arm_kinematics_and_dual_vs_single.png)

- **Straight 6-DOF Cobot Arm (*HYTRON*, *Abluo*):** Maximum open-space versatility, easy inverse kinematics (`MoveIt 2`), but needs elbow clearance above the toilet rim to pitch downward into the bowl.
- **Curved / Gooseneck Under-Rim Arm (*Altan Giddel* & Curved Wrist Adapters):** A curved boom or J-offset wrist collar wraps **under the overhanging inner porcelain rim** without the wrist joint hitting the ceramic lip. **Best practice for `SH-WR1`:** keep a standard 5-DOF straight arm for mirrors/sinks/doors, and build the **curved J-neck geometry directly into the detachable `TOOL_TOILET_BRUSH` attachment**!
- **7-DOF Vertical Pocket Lift + Telescopic Slide + 5-DOF Arm (`SH-WR1M`):** Keeps the entire arm stowed inside a `430 mm` wide frame (`Y = -142 mm`), while `LFT-01` vertical lift lowers `J2` down to toilet level (`Z = 0.22 m`) and raises up to counters/mirrors (`Z = 1.38–1.97 m`). As shown in [04_stability_cog_and_torques.png](images/04_stability_cog_and_torques.png), `ARM-03` (`≥18 N·m` gas spring) is mandatory so `J2` stays below `DM-J8009P`'s `20 N·m` continuous limit (`37.2 N·m` unassisted → `19.2 N·m` assisted).
- **Single-Arm Hybrid vs. Dual-Arm (*LionsBot T1* / *ugo Nova*):**
  - *Dual-Arm* excels at holding a stall door or toilet seat open while simultaneously scrubbing, and supports bimanual teleoperation—but doubles actuator cost (`+₹1.2L–2.0L+`), increases weight (`100–160+ kg`), and widens stall footprint.
  - *Single 7-DOF Hybrid Arm + Cylindrical Deck* wins on cost, `430–460 mm` narrow stall clearance, and simpler sealing for Prototype v1.

---

## 5. Tanks, Chassis Body & Brush Mechanisms

![Subsystem Variations Tanks Body Drives and Brushes](images/08_tanks_body_and_brushes.png)

![Traditional Rotary Disc vs Compact Cylindrical Roller Deck](../research/images/slide_09_image-9-1.jpg)

| Subsystem | International Options | Recommended for `SH-WR1` | Key Reason |
| --- | --- | --- | --- |
| **Fluid Tanks** | Rigid Twin HDPE (`10/12 L`) vs. Shared Flexible TPU Bladder vs. `173°C` Boiler | **Twin Rigid Rotomolded HDPE + Auto-Dock (`DCK-02`)** | Bladder liners trap hair sludge and are hard to sanitize; rigid HDPE lasts years against acids and is cheap to rotomold in India. |
| **Sanitizer** | Pre-mixed chemical pods vs. `EO/HOCl` flow cell vs. `173°C` steam | **Dual-mode (`1.5 L` Descaler Pod + Reverse-Polarity `EO/HOCl` w/ RO Dock)** | Cuts chemical transport cost while protecting electrodes from Indian hard water scaling. |
| **Base Mobility** | 4-Wheel Mecanum (*HYTRON*, *ugo*) vs. Mid-Axle Differential + 4 Castors | **Mid-Axle Differential Rubber Tires + 4 Castors** | Mecanum rollers slip on soapy wet tile and `20 mm` thresholds; mid-axle differential climbs wet steps reliably (`1.67×` grip margin). |
| **Floor Brush** | `Ø300 mm` Flat Rotary Disc vs. `Ø100 × 320 mm` Cylindrical Roller + Hopper | **Cylindrical Roller (`~1,350 RPM`) + Removable Hair Hopper** | `~60%` shorter wheelbase and flicks hair/wet tissue into a tray so the `450 mm` rear V-squeegee never leaves dirty streaks. |

---

## 6. India Feasibility & Local Sourcing Reality Check

![India Deployment Reality Check and Sourcing Matrix](images/09_india_feasibility_and_sourcing.png)

### Can International Restroom Robots Be Used Directly in India?
**Mostly NO without adaptation.** Importing a US/Singapore Mecanum + high-purity water robot straight into typical Indian public/institutional washrooms fails on five local realities:
1. **Mixed Fixtures (Indian Squat Pans + EWCs):** Under **NBC 2016** (`900×1200 mm` standard stalls), many Indian washrooms mix floor-level Orissa squat pans with European WCs—requiring arm reach down to `Z = 0–150 mm` and waterproof lower seals (`IP67`) against flooded washdowns.
2. **Hanging Health Faucets (Jet Sprays):** Flexible handheld spray hoses hang directly beside almost every Indian EWC; an unguarded arm risks hooking the hose and ripping wall plumbing. Computer vision must detect and avoid/route around hanging hoses.
3. **Wet Flooded Floors & `15–25 mm` Granite Door Thresholds:** Indian restrooms are routinely wet-washed; Mecanum omni wheels lose traction on wet thresholds whereas rubber differential tires with `≥ 22–25 mm` deck/squeegee lift climb cleanly.
4. **High TDS Hard Water (`300–800+ ppm` Ca/Mg):** Municipal/borewell water rapidly deposits scale inside titanium `EO/HOCl` cells and `173°C` steam boilers unless the auto-dock (`DCK-02`) includes an **inline RO/softener cartridge** and the cell uses **reverse-polarity self-cleaning**.
5. **Harsh Acidic Cleaners (`HCl` / Hypochlorite):** Common Indian cleaners corrode bare `6061` aluminum and dissolve NBR rubber; wetted parts must use **HDPE/PP/PTFE**, **`SS316`** fasteners, **Viton (`FKM`)/`EPDM`** seals, and **silicone** arm bellows.

### India Local Manufacturing vs. Import Feasibility
- **Build / Source in India Today (`75–95%` feasible):** Custom rotomolded HDPE tanks (Pune/Gujarat/Bengaluru/Chennai), `CNC 6061/7075` & `SS316` sheet chassis, `24V/48V LiFePO4` packs with custom BMS, 6-layer `PIB1` PCBAs + 15-trunk harnesses, `HGR15` rails & `SFU1605` ball screws (Hiwin/THK stockists), `24V` diaphragm pumps & solenoid valves, custom nylon/silicone brush heads & rubber V-squeegees, plus local distributor procurement for `Jetson Orin Nano`, `RPLIDAR S2L`, and `Orbbec Gemini 335`. *(Indian AMR pioneer **Peppermint Robotics, Pune** already proves commercial Indian scrubber viability at airports & hospitals.)*
- **Import / Custom Engineer (`15–50%` local):** `Damiao DM-J8009P-2EC` QDD actuators (import from China/Foxtech), `6-axis` F/T wrist sensors (`DYMH-103`/`RFT40`), `IP67` quick-change wrist couplers (custom CNC bayonet + `Weipu` sealed pins or `FOUK QTC`), high-suction 2-stage wet vac turbines (`Ametek Lamb`), and reverse-polarity `EO/HOCl` electrolysis modules.

---

## 7. Actionable Design Blueprint for `SH-WR1`

| Phase | Target Architecture | Key Upgrades Over Current Baseline |
| --- | --- | --- |
| **Prototype v1 (Immediate Bench & Test Cell)** | `SH-WR1M` (`620×430×980 mm`, Mid-Axle Diff + 4 Castors) | Freeze `24V` vs `48V` bus (replace or isolate `24V`-only `ARM-02`); validate `ARM-03` gas spring on `J2`; verify `900/600 mm` vs `305/220 mm` stroke for mirrors; add `Weipu` IP67 wrist coupler + curved J-brush attachment |
| **V2 Commercial India Release** | **Clean-Sheet Hybrid (ADR-001)** (`440–460 mm` wide, `SS316` + Viton seals) | Swap `Ø300 mm` disc (`FLR-01`) → **`Ø100×320 mm` cylindrical roller + slide-out hair hopper**; integrate **RO/softener pre-treatment** in `DCK-02` auto-dock; train CV model on Indian squat pans + hanging health-faucet hoses |
