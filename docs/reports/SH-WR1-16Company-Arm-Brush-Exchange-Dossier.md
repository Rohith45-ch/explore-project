# SH-WR1 Complete 16-Company Benchmark, Autonomous Arm, One vs. Two Hands & Brush-Storage Dossier

> **PDF Version:** Open [SH-WR1-16Company-Arm-Brush-Exchange-Dossier.pdf](SH-WR1-16Company-Arm-Brush-Exchange-Dossier.pdf) (also copied to `/home/rohith/Downloads/`).  
> **Preview in VS Code:** Press **`Ctrl+Shift+V`** to inspect this complete engineering dossier with all official website prototype photos, CAD schematics, and step-by-step demonstration sheets inline.

---

## 1. Executive Summary & Core Engineering Answers

This dossier answers five critical mechanical and architectural questions for the **SH-WR1** (`SH-WR1M` Monolith, `620 L × 430 W × 980 H mm`) autonomous washroom-cleaning robot using verified data across **all 16 commercial platforms** from the industry benchmark table plus **3 specialist brush-exchanging startups** (*Loki Robotics*, *Cleaning Robotics TCR*, *Altan Robotech Giddel*):

1. **How Other Companies Build Arms (`0` vs. `1` vs. `2` Arms) & Store Brushes:**
   - **10 of 16** robots have **0 arms** (3 contactless UV-C/mist towers + 7 floor-only scrubbers).
   - **4 of 6** arm-bots in the benchmark (**Somatic BCR**, **Primech AI HYTRON**, **HiveBotics Abluo Mk2**, **Wangchao C1**) plus **3 specialist startups** (**Loki Robotics**, **Cleaning Robotics TCR**, **Altan Giddel**) use **1 articulated arm**.
   - **2 of 6** arm-bots (**LionsBot T1**, **Mira Robotics ugo**) use **2 arms** (dual-arm torso for simultaneous lid/door/litter handling + fixture scrubbing or teleoperated tasks).
   - **Where companies place brushes:** *Primech HYTRON* and *LionsBot T1* enclose tools inside an **internal self-clean/rinse bay**; *Somatic BCR* and *Loki Robotics* mount swappable tools on **outer/rear/top chassis racks**; *HiveBotics Abluo* eliminates brush swapping with a **fixed multi-nozzle 173°C steam turret**; *Cleaning Robotics TCR* uses a **top/side automated tool-changer stand**.
2. **Can We Add "Two Hands" (Autonomous Utility Hand + Convertible Brushing Hand)?**
   - **Recommended Answer:** **YES — functionally, on ONE `7-DOF` arm**, using an **Integrated Dual-Zone Hybrid `J5` Wrist** (a **recessed 2-finger utility clamp/hook** on the wrist collar for opening doors, lifting toilet lids, and clearing litter *plus* a **front IP67 bayonet + fluid quick-change hub** for snapping onto segregated brushes).
   - Adding a **5-finger anthropomorphic hand** fails in wet toilets (acid/bleach corrosion on tendons, bio-soil traps, torque slip under `20 N·m` scrubbing). Adding **two separate full arms** doubles actuator cost (`+₹1.5L–2.2L`), adds `~14 kg` upper mass, and widens shoulder span past `430 mm` narrow stall clearance.
3. **Where Should We Add Convertible Brushes on `SH-WR1M`? (Inside vs. Top vs. Side Hook vs. Front/Rear Hook)**
   - **Inside Body (`Starboard Vortex Pocket` + `Flush Rear Cassette`) WINS** on doorway clearance (`430 mm` through `600 mm` doors), Indian health-faucet snag safety, drip/odor containment, public aesthetics, and automated `EO/HOCl` sterilization.
   - **Side Hooks FAIL** (`+80–160 mm` width blows past `430 mm`, scrapes `600 mm` doorways, and snags hanging health-faucet hoses).
   - **Top-of-Robot Carousels** drip dirty water over the `PIB1`/camera attic and raise CoG.
   - **Front (`+X`) Hooks** block `CAM-01`/LiDAR and collide with toilets; **Rear (`-X`) Hooks** (*Somatic/Loki* pattern) preserve `430 mm` width but expose wet brushes publicly unless enclosed.

![16 Commercial Robots + 3 Specialist Startups Arm and Brush Storage Taxonomy](images/10_16_companies_arm_and_storage_taxonomy.png)

---

## 2. All 16 Benchmark Platforms (+3 Specialist Startups): Prototypes, Arms & Brush Storage

### 2.1 Group A — Restroom Arm & Dual-Arm Robots (Real Prototype References)

| Company / Model | Arms & DOF | Hand / Coupler Architecture | Brush / Tool Storage Location | Key Engineering Pros & Cons |
| --- | --- | --- | --- | --- |
| **Primech AI HYTRON** *(Singapore)* | **1 Arm** (`6-DOF` force-controlled) | Force-controlled rotary brush + spot wiper/blower | **INSIDE BODY:** Sealed top/side wipe-down self-clean bay w/ `EO/HOCl` rinse | **+** Clean hidden silhouette; auto-sanitizes brush between stalls.<br>**-** `100–128 kg` Mecanum base slips on wet steps; no belly scrub deck. |
| **Somatic BCR (`US12440076`)** *(USA)* | **1 Arm** (`6-DOF`) | Quick-change tool coupler + separate door-opening module | **OUTSIDE / ON-BODY RACK:** Outer-surface tool-change rack swapping spray/scrub/vac wands | **+** Physically segregates toilet vs. sink/wall wands (`US12440076`).<br>**-** No belly floor deck; outer rack exposes tools unless shrouded. |
| **HiveBotics Abluo Mk2** *(Singapore)* | **1 Arm** (`6-DOF` MoveIt Pro) | **Fixed Multi-Nozzle Turret** (`173°C` steam + chem jet + vac) + edge tools | **FIXED TURRET** (main work = zero swap) + body dock for edge tools | **+** `0 s` swap delay; high-temp steam sterilizes nozzles.<br>**-** Heavy distal wrist (`>3.5 kg`); `180–200 kg` mass; no belly floor deck. |
| **LionsBot T1** *(Singapore)* | **2 Arms** (Dual-Arm) | Dual articulated arms ("floor-to-mirror": litter + scrub) | **INSIDE BODY:** Onboard tool-rinse / sanitization bay | **+** True bimanual work (hold lid/litter + scrub); teleop fallback.<br>**-** High cost & complexity; pairs with `R3/R5` for open floors. |
| **Mira Robotics ugo** *(Japan)* | **2 Arms** (`Dual 7-axis`, `843 mm` reach) | Dual 1-axis parallel grippers holding standard tools | **OUTSIDE CART:** Utility/front tool tray & avatar setup | **+** Versatile door opening, inspection & multi-floor building chores.<br>**-** `~100 kg` tall mast; relies on remote human avatar operators. |
| **Wangchao C1** *(China)* | **1 Arm** (`VLA` articulated) | Modular EOAT brush/sprayer + **Belly Floor Scrub/Vac Deck** | **INSIDE/REAR** modular tool dock on narrow IP chassis | **+** True standalone hybrid (arm for fixtures + belly deck for tile).<br>**-** Tight internal packaging limits tank capacity. |
| **Loki Robotics** *(Switzerland — Bonus)* | **1 Arm** (RealMan RM) | Automatic quick-change tool plate (pads + toilet brush) | **OUTSIDE / TOP-REAR RACK:** Dual circular sockets + lower rear bays on `40×40 cm` base | **+** Ultra-compact `40×40 cm` stall footprint; rapid pad swaps.<br>**-** Exposed exterior pads/brush visible in public washrooms. |
| **Cleaning Robotics TCR** *(EU — Bonus)* | **1 Arm** | Quick-change bowl/urinal scrub brush head | **CHASSIS TOP-SIDE STAND:** Automated brush disinfection dock (`maxres` ref.) | **+** Compact dedicated toilet-bowl disinfection cycle.<br>**-** Top/side open changer plate needs drip & splash containment. |
| **Altan Robotech Giddel** *(USA — Bonus)* | **1 Arm** (Curved telescopic) | Single non-spinning curved under-rim brush w/ 3D memory-touch | **PORTABLE / BOWL-MOUNTED:** Clips onto toilet seat bracket | **+** Reaches directly under overhanging porcelain rim.<br>**-** Toilet-bowl only; manual human transfer between stalls. |

#### Official Website & Press Prototype Gallery — Arm-Equipped Platforms

| Primech AI HYTRON (6-DOF + Internal Bay) | HiveBotics Abluo Mk2 & Sink Turret | LionsBot T1 (Dual Folding Arms) | Mira Robotics ugo (Dual 7-Axis) |
| :---: | :---: | :---: | :---: |
| ![Primech HYTRON](images/ref_prototypes/primech_hytron_1.jpg) | ![HiveBotics Sink Arm](images/ref_prototypes/hivebotics_sink.jpg) | ![LionsBot T1](images/ref_prototypes/lionsbot_t1.jpg) | ![Mira ugo](images/ref_prototypes/mira_ugo.jpg) |

| Loki Robotics (RealMan Arm + Tool Sockets) | Loki Top-Down Tool Bays | Cleaning Robotics TCR (Auto Tool Changer) | Altan Giddel (Curved Under-Rim) |
| :---: | :---: | :---: | :---: |
| ![Loki Robotics](images/ref_prototypes/loki_robotics_1.jpg) | ![Loki Tool Bays](images/ref_prototypes/loki_robotics_2.jpg) | ![Cleaning Robotics TCR](images/ref_prototypes/cleaning_robotics_tcr.jpg) | ![Altan Giddel](images/ref_prototypes/altan_giddel.jpg) |

*(Note: Official image URLs for **Somatic BCR (`US12440076B2`)** and **Wangchao C1 (`CN310188487S`)** timed out or returned HTTP `403` during automated retrieval, so their architectural layouts are illustrated in Schematic Figures 10–11 and `slide_08_image-8-1.jpg` rather than unverified substitutes.)*

### 2.2 Group B — Non-Arm Platforms in the 16-Robot Chart (UV-C Towers & Floor Scrubbers)

| Platform | Category | Official Prototype Photo | Arm / Brush Configuration |
| --- | --- | :---: | --- |
| **Pudu Puductor 2** | UV-C / Mist | ![Puductor 2](images/ref_prototypes/pudu_puductor2.jpg) | **0 Arms, 0 Brushes.** `15 L` dry mist + `4×36W` UV-C; zero biofilm scrub friction. |
| **Keenon M2 (Peanut)** | UV-C / Mist | ![Keenon M2](images/ref_prototypes/keenon_m2.jpg) | **0 Arms, 0 Brushes.** `15 L` 6-nozzle mist + 4 UV-C sets; shadowed behind toilets. |
| **SESTO HealthGUARD** | UV-C / Spray | ![SESTO Base](images/ref_prototypes/sesto_healthguard.jpg) | **0 Arms, 0 Brushes.** Magnus AMR base + spray + `6×254 nm` UV-C. |
| **Gausium Phantas** | Floor Scrubber | ![Gausium Phantas](images/ref_prototypes/gausium_phantas.jpg) | **0 Arms.** `330 mm` 4-in-1 floor scrub/vac/sweep (`11.5/10.5 L`), no 3D fixture reach. |
| **LionsBot R3 Scrub** | Floor Scrubber | ![LionsBot R3](images/ref_prototypes/lionsbot_r3.jpg) | **0 Arms.** `370 mm` scrub / `520 mm` mop (`21/24 L`); pairs with `T1` in fleets. |
| **Pudu CC1** | Floor Scrubber | ![Pudu CC1](images/ref_prototypes/pudu_cc1.jpg) | **0 Arms.** `400 mm` **cylindrical roller** + side brush (`15/15 L`), floor-only. |
| **Peppermint SD20** | Floor Scrubber (India) | ![Peppermint SD20](images/ref_prototypes/peppermint_sd20.jpg) | **0 Arms.** Pune-built `440+ mm` industrial floor scrubber-dryer (`25/28 L`). |
| **Kärcher KIRA B 50** | Floor Scrubber | ![KIRA B 50](images/ref_prototypes/kaercher_kira_b50.jpg) | **0 Arms.** `550 mm` cylindrical roller + `2 L` debris hopper (`55/55 L`). |
| **Kärcher BR 30/4 C** | Cyl. Benchmark | ![BR 30/4 C](images/ref_prototypes/kaercher_br30_4c.jpg) | **0 Arms.** `300 mm`, `1,450 RPM` (`100 g/cm²`) manual roller benchmark. |
| **Sparkoz TN 70** | Cyl. Benchmark | ![Sparkoz TN70](images/ref_prototypes/sparkoz_tn70.jpg) | **0 Arms.** `580 W` autonomous scrubber (`70/50 L`), floor-only. |

---

## 3. One Hand vs. Two Hands (Autonomous + Brushing) & Complications

![One Hand vs Two Hands and Complications](images/11_one_vs_two_hands_and_complications.png)

![Visual Comparison One vs Two Hands](images/17_visual_one_vs_two_hands_concepts.jpg)

### Comparing the 5 Possible "Hand" Architectures
1. **A. 5-Finger Dexterous Autonomous Hand (`FAIL`):** Tendons, miniature encoders, and tactile skins corrode rapidly in `HCl`, hypochlorite, and `EO/HOCl` mist. Finger crevices trap fecal/urine bio-soil across tasks, and `1–3 N·m` pinch friction slips when spinning a wet brush under `10–25 N` load (`USD 3k–15k`).
2. **B. Dual-Arm 2-Hand Robot (*LionsBot T1 / Mira ugo*):** Uses Arm 1 (2F autonomous gripper) for doors, toilet lids, and trash while Arm 2 runs convertible brushes. **Complications:** `2×` actuator BOM (`+₹1.5L–2.2L`), `+12–18 kg` upper mass raising CoG, `520–600 mm` shoulder width causing stall partition collisions in `430 mm` cubicles, and dual-arm self-collision planning.
3. **C. One Arm + Swappable Hands at `J5`:** `J5` quick-changer swaps between a dedicated `HAND_UTILITY_GRIPPER` (2F parallel jaw) and convertible brush heads. Safe and clean, but adds `10–15 s` extra docking time every time the robot opens a toilet lid and then picks up the bowl brush.
4. **D. One Arm + `180°` Flip ("Janus") Wrist:** Gripper on side A, brush coupler on side B (`0 s` switch). **Complication:** Heavy distal tip mass (`>3.5–3.8 kg`) multiplies `J2` shoulder gravity torque past `DM-J8009P-2EC`'s `20 N·m` continuous limit.
5. **E. Integrated Hybrid `J5` Wrist (`SH-WR1` Recommended):** One `7-DOF` arm carries a **sealed IP67 bayonet + fluid quick-change hub** on the nose *plus* a **recessed rigid 2-finger utility clamp/hook** on the wrist collar (`<2.4 kg` target). Delivers autonomous door/lid/litter capability + convertible brush swapping with zero exposed tendons and safe `J2` torque (`19.2 N·m` assisted).

---

## 4. Complete `SH-WR1M` 7-DOF Arm & `J5` Convertible Brush Architecture

![SH-WR1M 7-DOF Arm and J5 Coupler Cutaway](images/12_arm_7dof_and_j5_convertible_hand.png)

![SH-WR1M Articulated Poses and Exploded View](images/02_arm_poses_and_exploded.png)

### Exact `SH-WR1M` Manipulator Specifications (`sim/config/sh_wr1m_params.yaml`)
- **Pocket Offset & Chain:** Starboard recessed pocket at `Y = -142 mm` (`X = 74..310 mm`, `Z = 296..725 mm`).
- **7-DOF Joints:**
  - `LFT-01` Vertical Z-Lift (`305 mm` CAD / `900 mm` BOM `SFU1605` + dual `HGR15`, `450 N` max)
  - `LFT-02` Telescopic Pocket Slide (`220 mm` CAD / `600 mm` BOM 3-stage, `250 N` max) — **Rule:** must extend `≥ 210 mm` before `J2` pitches to clear the pocket roof (`Z = 725 mm`).
  - `J1` Shoulder Yaw (`±120°`, `DM-J8009P-2EC`, `20 N·m` cont / `40 N·m` peak)
  - `J2` Shoulder Pitch (`-30°..+95°`, `DM-J8009P-2EC` + mandatory **`ARM-03` Suspa C16 `≥18 N·m` gas spring** reducing worst-case gravity torque from `37.2 N·m` down to `19.2 N·m`)
  - `J3` Elbow Pitch (`-156°..+75°`, `325 mm` upper arm, `DM-J8009P-2EC`)
  - `J4` Wrist Roll (`±180°`, `DM-J4340P-2EC`, `9 N·m` cont — **max `32V`**, requires dedicated `24V` rail if bus moves to `48V`)
  - `J5` Wrist Pitch (`-110°..+35°`, `DM-J8009P-2EC`) + `SEN-01` 6-axis F/T sensor (`DYMH-103`/`RFT40`) + `CAM-02` wrist RGB-D (`Orbbec Gemini E`) + `IP67` silicone bellows.
- **`J5` Convertible Modular Hub:** Combines (1) **Bayonet/kinematic mechanical lock** + engagement sensor, (2) **3-channel self-sealing fluid manifold** (clean water jet, `EO/HOCl`/descaler spray, wet vacuum), (3) **Recessed `Weipu` IP68 power/telemetry ID pins**, and (4) **Integrated 2F utility clamp**.

---

## 5. Where to Add Convertible Brushes: Inside Body vs. Top vs. Side Hook vs. Front/Rear Hook

![4 Brush Storage Locations Mapped on SH-WR1M](images/13_brush_storage_4_locations_cad.png)

![Visual Comparison of 4 Brush Storage Locations](images/18_visual_4_brush_storage_concepts.jpg)

![Inside vs Top vs Side vs Front/Rear Engineering Scorecard](images/14_4_locations_pros_cons_scorecard.png)

| Storage Location | Exact `SH-WR1M` Coordinates / Concept | Pros | Cons & Risks | Verdict |
| --- | --- | --- | --- | --- |
| **1. Inside Body** (`Starboard Vortex Pocket` — Lower Wet-Dip + Upper Drip-Shielded Shelf) | `X = +150..+295 mm`, `Y = -150..-142 mm`, `Z = 340..650 mm` *(Note: rear `-X` cassette is unreachable under `J1 ±120°`)* | Preserves `430 mm` width (`+85 mm/side` margin in `600 mm` doors); zero snag; hides dirty toilet brushes; captures drips into recovery tank; enables sealed `EO/HOCl` Vortex rinse; verified `0.2–0.9 mm` IK error. | Requires a physical drip-shielded divider baffle separating lower wet toilet basin (`Z=340..440 mm`) from upper clean shelf (`Z=500..650 mm`); requires `LFT-02` slide-out before pitch. | **BEST (Verified Reachable)** |
| **2. Top of Robot** (Overhead Carousel) | `Z = 980..1,180 mm` roof-mounted rotary tool turret | Keeps `430 mm` width & lower tank volume untouched; short reach to mirrors/upper walls. | **Drip hazard** onto `PIB1`/Jetson attic & `CAM-01` visor; raises CoG; soiled toilet brush sits at human eye level; hits low vanity overhangs. | **POOR for Wet Brushes** |
| **3. Side Hook** (Lateral Hanging Brackets) | `Y = ±217..±295 mm` exterior side rails | Ultra-low BOM cost; `0 s` pocket slide needed to grab tool. | Widens robot from `430 mm` to **`510–590 mm`**, violating `600 mm` doors & snagging Indian health-faucet hoses & stall partitions; visible public drips. | **FAIL (Do Not Use)** |
| **4A. Front Hook (`+X`)** | `X = +312..+397 mm` nose hanging rail | Very fast `J1/J2` reach directly in front of shoulder. | Blocks `CAM-01` RGB-D & `SEN-02` front LiDAR FOV; adds `+85 mm` nose overhang inside tight stalls; drips on freshly scrubbed floor. | **FAIL on Front Nose** |
| **4B. Rear Hook (`-X`)** (*Somatic / Loki style*) | `X = -312..-397 mm` rear bulkhead rack | Preserves `430 mm` width (`0 mm` lateral penalty) & internal tank volume; simple external pickup. | Needs `J1` `180°` swing or base turn to swap; exposes wet brushes publicly & needs rear drip tray; vulnerable to tampering. | **Viable Only w/ Shroud** |

---

## 6. Step-by-Step Hand Mode & Brush Exchange Across All 4 Washroom Fixtures

![Step-by-Step Fixture Workflows Diagram](images/15_fixture_step_by_step_workflows.png)

![Visual Step-by-Step Fixture Cleaning Demonstration](images/19_visual_fixture_cleaning_steps.jpg)

1. **Step 1 — Western Commode (EWC, `Z = 220–420 mm`):**
   - *Prep Hand:* `CAM-01/02` verifies lid state & locates hanging Indian health-faucet hose (`avoidance corridor`). The **auxiliary 2F utility clamp** lifts the toilet seat/lid cleanly.
   - *Brush Convert:* `LFT-02` extends `≥ 210 mm`, `J5` docks at the **isolated Toilet-Only Vortex Socket** and locks `TOOL_TOILET_BRUSH` (curved J-neck geometry).
   - *Scrub & Sanitize:* `LFT-01` lowers to `Z = 220 mm`; curved neck sweeps **under the inner overhanging porcelain rim** (`8–10 N` F/T control) with `EO/HOCl`/descaler spray, then returns directly to the `Vortex` self-wash basin (`EO/HOCl` spin rinse).
2. **Step 2 — Urinal (`Z = 780 mm`):**
   - *Brush Convert:* `J5` swaps to `TOOL_ROTARY_SCRUBBER` (Porcelain Zone socket — never touches toilet bowl interior).
   - *Scrub & Rinse:* Pre-wets porcelain with descaler/`EO` spray, sweeps vertical porcelain basin & drain trap at `12 N` normal force (`SEN-01`), rinses cleanly into urinal drain, and returns brush to rinse bay.
3. **Step 3 — Wash Basin & Vanity Counter (`Z = 880 mm`):**
   - *Prep Hand:* Auxiliary 2F clamp clears soap wrappers / wet tissues from counter into onboard waste bin.
   - *Brush Convert 1 → 2:* Locks `TOOL_ROTARY_SCRUBBER` (soft pad head) to scrub basin bowl & around faucet base; then swaps to the **Clean Glass/Counter Socket** (`TOOL_SQUEEGEE_WIPER` — strictly segregated from toilet/urinal tools) to vacuum-strip water off the vanity dry.
4. **Step 4 — Mirror & Glass Partition (`Z = 1,320–1,550+ mm`):**
   - *Stroke Check:* Current CAD `LFT-01` (`305 mm`) reaches `1,320 mm` (`~1.38 m` ceiling); full **`1.55 m+` high mirrors require the `900 mm` BOM vertical stage** (tracked blocker).
   - *Wipe & Dry:* Verifies `TOOL_SQUEEGEE_WIPER` ID pin, mists glass solution, holds `8–10 N` microfiber wipe, and executes overlapping vertical vacuum-squeegee passes for streak-free drying.
