# SH-WR1 Hybrid Autonomous Cleaning Robot — Systems Architecture & Integration Research Report

> **Research Date:** 2026-12-16 | **Target Architecture:** `SH-WR1 V2` (Arm + Belly Cylindrical Scrubber + Side Dry Vacuum) | **Audited Baseline:** `SH-WR1M` (`b1e384a`)
> **Related Study:** [`clean-sheet-scrub-deck-adr-001.md`](clean-sheet-scrub-deck-adr-001.md)

This engineering analysis evaluates how to integrate an **upper-section robotic arm (with 5 zone-segregated interchangeable tools)**, an **underneath floor-scrubbing subsystem**, and a **side-mounted dry vacuum system** into **one compact, commercially practical hybrid mobile robot** (`≤ 500 mm` width for `600–650 mm` washroom entrances).

**Evidence Provenance Legend:**
- `[CONFIRMED REPO]` — Verified directly in the existing workspace files ([README.md](../../README.md)), `pytest` (`12 passed in 0.45s`), and [run_phase3_analysis.py](../../sim/scripts/run_phase3_analysis.py).
- `[VERIFIED EXTERNAL]` — Verified against component datasheets, manufacturer specifications, peer-reviewed papers, or published patents.
- `[PROPOSED V2 DESIGN]` — Recommended integrated hybrid architecture (**SH-WR1 V2**) resolving conflicts in the current `SH-WR1M` baseline and adding side dry vacuuming + 5-tool zoning.
- `[ENGINEERING ASSUMPTION]` — Explicitly bounded parameter where `.STEP` solid geometry or vendor quotes are not yet finalized.
- `[UNVERIFIED / MISSING INPUT]` — Information absent from repository files and public documentation.

---

## 1. Fundamentals & Verification Audit of Existing `SH-WR1M` Baseline

### 1.1 Why One Integrated Hybrid Architecture Must Solve Chemical, Physical, and Geometric Coupling
Per CDC infection-control guidelines cited in [clean-sheet-scrub-deck-adr-001.md](clean-sheet-scrub-deck-adr-001.md#L36-L40) `[CONFIRMED REPO]`, washroom soils (uric-acid salts, soap scum, mud, and bacterial biofilms encased in extracellular polymeric substance matrices) deactivate passive chemical mist and absorb `254 nm` UV-C light. Effective sanitation requires **`Mechanical Friction Scrub → Targeted Disinfectant Dwell → Vacuum Recovery`**. Using the robotic arm to scrub `15–40 m²` washroom floors fails both cycle-time targets (`~1.0–2.0 m²/min` vs `4.5 m²/min` belly deck) and joint thermal limits (`80–150 N` scrub downforce at `0.5–0.8 m` reach demands `40–120 N·m`, exceeding `20 N·m` compact cobot continuous ratings). Therefore, offloading floor scrubbing to an integrated under-chassis deck and dry particulate pickup to a side-mounted vacuum while dedicating the 7-DOF arm (`< 20 N` contact loads) to 3D fixtures is physically sound.

### 1.2 Critical Discrepancies Audited in the Current `SH-WR1M` Baseline `[CONFIRMED REPO]`
Before sizing the hybrid V2 platform, verification against [sh_wr1m_params.yaml](../../sim/config/sh_wr1m_params.yaml), [bus_topology.yaml](../../electronics/bus_topology.yaml), [subsystem-bom-and-bus-architecture.md](../phase-2/subsystem-bom-and-bus-architecture.md), [kinematics.py](../../sim/sh_wr1_sim/kinematics.py), [urdf_generator.py](../../sim/sh_wr1_sim/urdf_generator.py), and [torques.py](../../sim/sh_wr1_sim/torques.py) uncovered eight hard engineering issues that cannot be reused blindly:

1. **True Arm Reach (`695.0 mm`) & Mirror Height Shortfall:** In [sh_wr1m_params.yaml](../../sim/config/sh_wr1m_params.yaml#L121-L178) and [kinematics.py](../../sim/sh_wr1_sim/kinematics.py#L113-L141), `tool_flange.origin_xyz = [0.085, 0, 0]` offsets directly from `J5` (`[0.12825, 0, 0]` from `J4`), rather than stacking onto `j5_wrist_pitch.link_length_m = 0.055`. True `J2 → ee_tool_tip` straight reach is $0.325 + 0.15675 + 0.12825 + 0.085 = \mathbf{695.0\text{ mm}}$ (not `750 mm`). With CAD strokes (`LFT-01 = 305 mm`, `LFT-02 = 220 mm`), `run_phase3_analysis.py` confirms `mirror_high_plane_bom_target` (`Z = 1.55 m`) falls **`225.83 mm` short**. Conversely, a fixed upper-section arm mount at `Z ≈ 0.90–0.93 m` without a Z-lift misses *both* `toilet_bowl_interior` (`Z = 0.22 m`) and `mirror_high_plane` (`Z = 1.55 m`).
2. **Voltage Conflict (`25.6 V` vs `48 V`) & Damiao `52 V` OVP:** `[VERIFIED EXTERNAL]` `DM-J8009P-2EC` accepts `24–48 V` (recommended OVP `≤ 52 V`) and `DM-J4340P-2EC` (`24 V` BOM SKU) has `15–32 V` absolute max (`48 V` SKU triggers OVP `> 52 V` and exits Enable Mode); `Cytron MD30C` (`PWR-02`) is capped at `5–30 V`. A `16S LiFePO4` (`51.2 V` nom) charges to `58.4 V`, and even `15S LiFePO4` (`48.0 V` nom) charges to **`54.75 V`**, before regenerative braking spikes (`ZLAC8015D` handles `24–48 V`, tripping `0x0001h` overvoltage without a dump resistor).
3. **`FLR-05` Brushed Intermittent Vacuum Motor:** `[VERIFIED EXTERNAL]` `Ametek Lamb 116157-00` (`24 V`, `66.4–67.8 CFM`, `43.6–45.8 in H₂O`, `375–390 W`) is a **brushed commutator motor rated for `~500 h` brush life**—unsuitable for multi-hour commercial fleets and incompatible with dry HEPA sharing.
4. **Under-Rated `LFT-01` & `LFT-02` Linear Actuators:** [sh_wr1m_params.yaml](../../sim/config/sh_wr1m_params.yaml#L88-L101) sets `max_effort: 450.0 / 250.0`, masking actual BOM ratings (`LFT-01 = 138.5 N`, `LFT-02 = 48.7 N`). Exact chain weights give `LFT-01` `133.09 N` static (`96.1%`) and **`143.09–145.09 N` (`103.3–104.8%` overload)** in `toilet_bowl_interior`, `toilet_rim_and_seat`, and `vanity_counter_surface`. `LFT-02` carries `102.35 N` (`2.10×`) for `J1..tool`, `116.08 N` (`2.38×`) including slide mass, and **`128.08 N` (`2.63×`)** with `12 N` contact load, plus **`67.09 N·m` static / `82.30 N·m` w/ `16 N` load** at `LFT-01` (jumping to **`131.16 N·m`** if `LFT-02` extends `600 mm` with `15 N` load!).
5. **Pocket Roof Self-Collision (`vanity_counter_surface`):** `run_phase3_analysis.py` flags `collision_free = False` (`-6.77 mm` overlap into `upper_pocket_roof` at IK `LFT-02 = 192.3 mm`). Pinning `LFT-02 = 220 mm` before pitching resolves this to **`+12.54 mm` clearance (`0.41 mm` position error)**.
6. **Underbody & Castor Clashes:** In [urdf_generator.py](../../sim/sh_wr1_sim/urdf_generator.py#L124-L145) and [sh_wr1m_params.yaml](../../sim/config/sh_wr1m_params.yaml#L46-L52): (a) `FLR-01` (`Ø300 mm` at `X = +75 mm`) overlaps `drive_wheel` in X-projection by `115.0 mm` (leaving `13.29 mm` diagonal / `9.5 mm` Y gap) and collides with front castors (`[+135, ±168] mm`) by **`46.61 mm`** at zero trail (`~86.6 mm` w/ swivel offset); (b) swiveling `Ø150×50 mm` front castors `90°` pushes them to `Y = ±243 mm` outside the `430 mm` (`±215 mm`) shell; (c) rear castors (`X ∈ [-330, -180], Y ∈ [117, 167] mm`) directly intersect `rear_squeegee_link` (`X ∈ [-250, -170], Y ∈ [-180, +180] mm`); (d) BOM `DRV-04` specifies `qty = 2` while CAD places 4 castors; and (e) BOM `FLR-04` (`450 mm` squeegee = `±225 mm`) overhangs the `430 mm` shell.
7. **Wet Threshold Friction-Cone Failure (`μ_req = 0.927`):** [operational-requirements.md](../phase-1/operational-requirements.md#L16) cites `1.67×` wet traction margin on a `20 mm` threshold (`μ = 0.40`). For a `R = 75 mm` wheel hitting a sharp `20 mm` vertical step, contact angle $\theta = \arccos((75-20)/75) = 42.83^\circ$ requires Coulomb friction $\mu_{\text{req}} = \tan(42.83^\circ) = \mathbf{0.9271} > 0.40$ (**drive tires slip regardless of torque**), while `2× 60 W` `DRV-01` motors (`~4.58 N·m`) also fall far short of `19.52–23.99 N·m/wheel` step torque.
8. **48-Row BOM Accounting:** In [subsystem-bom-and-bus-architecture.md](../phase-2/subsystem-bom-and-bus-architecture.md#L20-L72), **`37 of 48` rows (`77.1%`) are `EST`** (`11 LIST`). Total cost `₹6,90,779` includes `EXC-06 (qty = 0, ₹9,500)` + off-robot items (`DCK-01 ₹6,780`, `DCK-02 ₹21,500`, `EXC-07 ₹16,000`), giving **`₹6,81,279` clean V1 total / `₹6,36,999` onboard**. True `sum(mass × qty) = 98.36 kg` (`100.86 kg` in [generate_audit_figures.py](../../sim/scripts/generate_audit_figures.py#L440) resulted from `qty or 1` coercing `EXC-06 qty = 0` to `1`).

### 1.3 Baseline `SH-WR1M` vs. Proposed `SH-WR1 V2` Hybrid Target
| Subsystem | Current `SH-WR1M` Baseline `[CONFIRMED REPO]` | Proposed `SH-WR1 V2` Hybrid Target `[PROPOSED V2 DESIGN]` |
| :--- | :--- | :--- |
| **Envelope (`L × W × H`)** | `620 × 430 × 980 mm` | **`660 × 460 × 1,050 mm`** (`≤ 500 mm` max; `+70 mm/side` in `600 mm` doors) |
| **Upper Arm & Lift** | Starboard pocket (`Y = -142 mm`), `LFT-01 = 305 mm`, `LFT-02 = 220 mm`, 5-DOF (`695.0 mm`) | Starboard pocket (`Y = -150 mm`), **`LFT-01 = 900 mm`** (dual `HGR15`+`SFU2005`), **`LFT-02 = 600 mm`** (dual-rail), 5-DOF + `ARM-03` |
| **Tool Storage** | 3 tools in `14.17 L` pocket + collar clamp ([pipeline.py](../../perception/sh_wr1_perception/pipeline.py#L27-L43) overlaps urinal/basin) | **5 segregated tools** (1. Urinal, 2. WC Commode, 3. Basin, 4. Wall/Tile, 5. Mirror) in **Two-Zone Baffled Bay** + recessed 2F clamp |
| **Floor Scrubber** | `Ø300 mm` disc (`FLR-01`) + `450 mm` squeegee (`FLR-04`) + brushed `Ametek` | **`Ø100 × 320 mm` cylindrical roller + `0.8 L` hopper + `410 mm` floating V-squeegee** + `48 V` `Domel 457` bypass turbine |
| **Side Vacuum** | Not present in CAD/BOM | **Port-side (`+Y`) drop shoe (`240 mm`) + `48 V` `Domel 758` thru-flow blower + cyclone + `H13 HEPA` + `3.0 L` dry bin** |
| **Drive & Castors** | `2× 60 W` `DRV-01` (`364 mm` track) + `4× Ø150 mm` castors | **`2× 200 W 48 V` `30:1` planetary BLDC** + `4.5:1` rocker (`390 mm` track) + **`4× Ø75 mm` twin castors** |
| **Power & Fluid** | `25.6 V 30 Ah` vs `48 V` conflict; `10/12 L` tanks; `1×` BOM LiDAR | **`48.0 V (15S) 40 Ah LiFePO4` (`1,920 Wh`)** + regulated `24 V 40 A` arm/aux rail; `12/14 L` tanks + `DCK-02` RO; `2× S2L` LiDARs |

### 1.4 Operating Environment Boundaries (Section 4)
`SH-WR1 V2` is engineered for **indoor corporate offices, high-rise commercial floors, washrooms/restrooms, hard-floor corridors, and low-pile carpeted corridors** (dry vacuuming only). **Do NOT assume** capability on **deep/high-pile carpets** (drag rises `~2.5×` and brush roll torque saturates), **office desks** (workspace clutter and `≥ 750 mm` reach collisions), or **external skyscraper glass façades** (wind loads, harness/suction tether requirements) without dedicated mechanisms and validation.

---

## 2. Subsystem Design Proposals (8-Part Systems Engineering Evaluation)

### Proposal 1: Overall Hybrid Chassis & Vertically Stratified Wet/Dry Packaging (`SH-WR1 V2`)
1. **What it is:** A `660 mm (L) × 460 mm (W) × 1,050 mm (H)` (`X ∈ [-330, +330]`, `Y ∈ [-230, +230]`, `Z ∈ [0, 1,050] mm`) monocoque chassis (`[PROPOSED V2 DESIGN]`) partitioned into Lower Wet/Mobility Bay (`Z = 0–295 mm`), Mid Fluid & Starboard Pocket Bay (`Z = 295–760 mm`), and Upper Sealed Dry Attic (`Z = 760–1,000 mm`, `≥ IP65`, sensor crown to `1,050 mm`).
2. **How it works:** Dense components (`17.5 kg` `48 V 40 Ah` LFP pack, `2× 200 W` gearmotors, cylindrical deck, `Domel` turbines) sit below `Z = 295 mm`, anchoring `CoG_z` at `302.7–338.6 mm`. Mid-chassis separates port (`+Y`: rotomolded `12 L / 14 L / 1.5 L / 1.5 L` tanks + vertical dry-vac cyclone/HEPA tower) from starboard (`-Y`: recessed `Y = -150 mm` arm + 5-tool bay). A sealed `Z = 760 mm` gasketed deck with `IP68` glands keeps all high-voltage/compute electronics dry overhead.
3. **Why it may be useful:** Clears `600 mm` doors (`70 mm/side`) and turns zero-radius inside `900 × 1,200 mm` Indian NBC washroom stalls while protecting electronics from `HCl`/hypochlorite washdown spray.
4. **Advantages:** Gravity-driven leak safety (fluid leaks fall away from compute); centered `CoG` (`174.3–188.5 mm` static tipping margin); conceals dirty toilet tools inside the `460 mm` envelope.
5. **Disadvantages:** Tight internal access requiring hinged/quarter-turn side/rear panels (`FRM-02`); slight dry lateral CoG offset (`CoG_y = -16.0 mm`) from the starboard pocket cutout, countered when filled (`-7.5 mm` clean-start).
6. **Engineering challenges:** Bare `6061` aluminum corrodes rapidly under acidic Indian restroom cleaners; lower wet tub (`Z < 300 mm`) must use **passivated/powder-coated `SS316`**, sealed with **`FKM (Viton)`/`EPDM` gaskets**, and dump `~65 W` upper attic heat through a **bonded aluminum roof cold plate** rather than open vents.
7. **Alternatives:** *A1:* `400–430 mm` ultra-narrow frame (*HYTRON* class — lacks volume for side dry vac + cylindrical deck + `12/14 L` tanks); *A2:* `520–560 mm` wide frame (*PUDU CC1* class — violates `≤ 500 mm` target).
8. **Validation:** Native `.STEP` interference check (`≥ 10 mm` dynamic clearance); `IEC 60529 IP65` spray test (`12.5 L/min @ 30 kPa`) on attic & battery tray; `600 mm` door & `900 × 1,200 mm` stall maneuver trials; `45 °C` thermal chamber attic soak.

### Proposal 2: Upper-Section Arm Placement, Two-Stage `900/600 mm` Z-Lift & `ARM-03` Counterbalance
1. **What it is:** A 7-DOF starboard-pocket manipulator (`X = +82 mm, Y = -150 mm`) upgrading `SH-WR1M` to **`LFT-01` (`900 mm` telescopic vertical lift: dual `HGR15` rails + `SFU2005` ball screw + `48 V` fail-safe EM brake)**, **`LFT-02` (`600 mm` heavy dual-rail telescopic slide)**, and the 5-DOF QDD arm (`695.0 mm` reach; `J1 ±120°`, `J2 -30°..+95°` w/ `ARM-03 ≥ 18 N·m` gas spring, `J3 -156°..+75°`, `J4 ±180°`, `J5 -110°..+35°`).
2. **How it works:** During navigation, `LFT-01 = 0`, `LFT-02 = 0`, `J2 = +66°`, `J3 = -156°` stow the arm inside the pocket. For fixture work, a kinematic interlock forces **`LFT-02 ≥ 220 mm` before pitching `J2`** (eliminating the `-6.77 mm` `upper_pocket_roof` crash), while `LFT-01` elevates `J2` across `Z = 0.05 m` Indian squat pans up to `1.55–1.97 m` mirrors.
3. **Why it may be useful:** Solves both the fixed upper-mount reach defect (missing bowls *and* high mirrors) and the `LFT-01` (`138.5 N`) / `LFT-02` (`48.7 N`) baseline structural overloads while holding `DM-J8009P` rotary joints within `20 N·m` continuous limits.
4. **Advantages:** `ARM-03` reduces worst-case `J2` gravity holding torque from `37.19 N·m` (`186%`) to **`19.19 N·m` (`96%`)**; vertical scrubbing forces resolve axially into the steel `SFU2005` ball screw and `SS316` mast gussets rather than plastic shrouds.
5. **Disadvantages:** Adds `+6.40 kg` upper mass (`LFT-01/02` steel stages); full `600 mm` slide + `695 mm` arm reach generates up to **`131.16 N·m`** root moment at `LFT-01` (with `15 N` load) and causes forward E-stop tip-over (`-11.0 mm` past `+225 mm` castors) if driven at full `3.924 m/s²` braking un-stowed.
6. **Engineering challenges:** Using twin spaced `HGR15` carriages (`≥ 120 mm` pitch, `≥ 250 N·m` moment rating), dual-rail `LFT-02` guides (`≥ 250 N` radial, `≥ 150 N·m` moment), software capping `LFT-02 ≤ 350 mm` when `F_z > 10 N`, and `R ≥ 45–50 mm` drag chains for the `16.66 m` dynamic harness/fluid hoses.
7. **Alternatives:** *A1:* Fixed top pedestal (*HYTRON*/*Abluo* — cannot reach floor squat pans, raises `CoG`); *A2:* Dual arms (*LionsBot T1* — `+₹1.5–2.2 L`, `+14 kg`, widens stall swing); *A3:* Rear `-X` mast (blocks rear LiDAR and collides at `J1 ±120°`).
8. **Validation:** `200 N` static tip droop test (`< 2.0 mm`); 10,000-cycle `LFT-01/02` + drag-chain endurance; `DM-J8009P` thermal soak (`< 75 °C`); `LFT-01` EM brake STO drop check (`< 2.0 mm`); MoveIt 2 self-collision check (`≥ 15 mm` margin across all 6 zones).

### Proposal 3: 5-Tool Hygiene-Segregated Automatic Tool Management & Hybrid `J5` Wrist Hub
1. **What it is:** An IP67 `J5` Hybrid Wrist Hub (`< 2.4 kg` distal payload: `SEN-01` 6-axis F/T, `CAM-02` `Gemini E`, bayonet mechanical lock + 3-port zero-spill fluid manifold, 1-wire EEPROM ID pins, upstream `TLS-01` `0.8 N·m` brush drive, and recessed rigid 2F utility clamp) paired with **all 5 required dedicated tools** in a two-tier starboard pocket rack:
   - **Lower Wet-Dip Tier (`Z = 315–450 mm`, dual `EO/HOCl` Vortex rinse basins):** (1) `TOOL_URINAL_BRUSH` (contoured vertical porcelain scrubber), (2) `TOOL_WC_COMMODE_BRUSH` (curved J-neck under-rim nylon/silicone brush).
   - **Sloped `SS316` Drip Baffle (`Z = 475 mm`):** Channels rinse overspray directly to `WAT-02`.
   - **Upper Clean Dry Shelf (`Z = 500–650 mm`, 3-slot motorized linear/carousel shuttle):** (3) `TOOL_BASIN_BRUSH` (soft radial sink/faucet head), (4) `TOOL_WALL_TILE_BRUSH` (high-RPM tile/grout brush—optionally counter-rotating planetary dual-pad per `SCCRUB` to cancel wrist torque), (5) `TOOL_MIRROR_WIPER` (microfiber pad + silicone squeegee + vac slot).
2. **How it works:** The arm docks along `+X` inside the starboard pocket (`0.2–0.9 mm` IK repeatability vs failing rear `-X` racks). A `1 s` air/vacuum purge clears wrist fluid ports prior to bayonet unlock; `SanitationSupervisor` enforces tool ID verification before spin-up, blocking mismatched tool engagement (`FAULT` state). The permanent recessed 2F collar clamp handles toilet lids, stall doors, and floor trash without extra swaps.
3. **Why it may be useful:** Resolves the repo's 3-tool overlap ([pipeline.py](../../perception/sh_wr1_perception/pipeline.py#L33-L43)) and `14.17 L` 3-slot geometric cap while enforcing strict fecal/urine vs vanity/mirror isolation.
4. **Advantages:** Zero cross-contamination between commode/urinal and sink/mirror heads; keeping `TLS-01` motor upstream inside `J5` makes all 5 tool heads passive, immersible, light (`250–400 g`), and inexpensive (`₹1,000–2,000` spares).
5. **Disadvantages:** Tight `~65 mm` upper tier pitch requires a compact 3-position shuttle; `~10–15 s` tool-exchange overhead per swap (`~60–75 s` per washroom).
6. **Engineering challenges:** Flush-face `Viton` fluid poppets (`≥ 5,000` cycles, `< 0.5 mL / 100` swaps drip); sealing `J5` rotary spline shaft against `HOCl` corrosion; keeping distal `J5` mass `< 2.4 kg` to stay inside `DM-J8009P` `ARM-03` limits.
7. **Alternatives:** *A1:* Fixed multi-nozzle steam/vac turret (*Abluo* — `> 3.5 kg` distal weight overloads `J2`, no physical scale bristles); *A2:* External rear rack (*Somatic* — public bio-exposure + unreachable at `J1 ±120°`); *A3:* Separate swappable 2F gripper tool (adds extra swap cycle per lid/door).
8. **Validation:** 1,000-cycle automated purge/dock/lock endurance (`≥ 99.8%` lock success); ATP bioluminescence / fluorescent dye transfer test from Tools 1–2 to Tools 3–5 confirming zero cross-contamination.

### Proposal 4: Underneath Cylindrical Floor-Scrubbing Subsystem (`ADR-001`)
1. **What it is:** Replacing `V1`’s `Ø300 mm` rotary disc (`FLR-01`) with a **`Ø100 × 320 mm` cylindrical scrub roller (`200 W BLDC`, `1,350 RPM`, `80–100 N` spring-loaded downforce)** ahead of a **removable `0.8 L` debris hopper**, 3-nozzle spray bar, retractable dual `180 mm` edge sweepers (`FLR-03`), and a **floating `410 mm` curved V-squeegee** (`≥ 25 mm` motorized lift) coupled to a **`48 V` continuous BLDC bypass wet turbine (`Domel 457`, `360 W`)**.
2. **How it works:** Counter-rotation (`1,350 RPM`, `~80–100 g/cm²` unit bite) dislodges tile grout soil while throwing hair, grit, and wet paper shreds into the `0.8 L` hopper *before* slurry reaches the `X = -295 mm` V-squeegee. A `32 mm` ID hose routes recovered dirty water to the `14 L` `WAT-02` cyclonic recovery tank.
3. **Why it may be useful:** Frees `~175 mm` longitudinal wheelbase (`125 mm` roller bay `X ∈ [+65, +190]` vs `300 mm` disc), eliminates all V1 wheel/castor/squeegee collisions, and prevents hair/wet-tissue squeegee streaking.
4. **Advantages:** Zero floor-scrub torque on the 7-DOF arm; continuous brushless `Domel 457` turbine removes `Ametek 116157-00` `500 h` brush failures; `410 mm` squeegee stays cleanly inside the `460 mm` V2 shell (`±205 < ±230 mm`).
5. **Disadvantages:** Roller bristles wear (`200–300 h`) and `0.8 L` hair tray requires daily emptying; lower high-gloss stone burnishing ability than wide low-RPM planetary discs.
6. **Engineering challenges:** Positioning rear `Ø75 mm` twin castors (`X = -225, Y = ±160 mm`) strictly ahead of the `X = -295 mm` squeegee so tires never roll through unrecovered dirty water; adding `±15°` castered squeegee swing for tight `900 × 1,200 mm` stall turns.
7. **Alternatives:** *A1:* `Ø300 mm` rotary disc (collides with castors/drive wheels and streaks hair); *A2:* Arm mop/vac wand (*HYTRON* — `1.0–2.0 m²/min`, misses commercial floor productivity targets).
8. **Validation:** Matte ceramic tile recovery (`≥ 88%` single-pass water pickup); hair + shredded wet-tissue anti-streaking run; `20 mm` threshold climb with `25 mm` deck/squeegee lift active.

### Proposal 5: Side-Mounted Dry Vacuum System & Wet/Dry Separation Engineering Proof
1. **What it is:** A physically separate **port-side (`+Y`) dry vacuum assembly** comprising a **`240 mm` floating drop-shoe** (`40 W` brush roll, recessed flush inside `460 mm` width or swinging `+35 mm` to `495 mm ≤ 500 mm` for baseboard edge work), a **`320 W 48 V BLDC` thru-flow blower (`Domel 758`)**, vertical cyclone pre-separator, pleated **`H13 HEPA`** filter, and **`3.0 L` dry dust bin**.
2. **How it works & Why Dry Vacuum and Wet Recovery MUST Be Separate:**
   - *Wet-Pulp Clogging:* Mixing dry dust/paper lint into damp shared tubes/cyclones forms dense sludge plugs inside manifolds and `WAT-03` valves.
   - *HEPA Destruction & Mold:* Wet detergent aerosols instantaneously blind `H13 HEPA` glass-fiber media (`5–10× ΔP` spike), overheating blowers and breeding mold.
   - *Motor Cooling & Chemical Safety:* Wet squeegee recovery requires a **sealed bypass blower** (`Domel 457`) isolating motor windings from `HOCl`/acidic mist; high-efficiency dry vacs use compact **thru-flow cooling** (`Domel 758`).
   - *Aerodynamic Point Mismatch:* High-head water pickup runs `~18 L/s @ 8.4 kPa`, while wide dry floor/carpet pickup runs `~24 L/s @ 6.4 kPa`.
   - *Cross-Hygiene Air Exhaust:* Blowing toilet-recovery exhaust across corporate carpeted offices creates odor/bioaerosol risk.
   - *Wet-to-Carpet Protection:* In wet modes, the side shoe lifts `≥ 25 mm` behind a spring-loaded silicone splash damper; when transitioning onto carpeted corridors, the wet roller & squeegee stay lifted `≥ 25 mm` over a **drip-catch lip** after a `3 s` post-scrub dry suction purge so residual dirty water never stains carpets.
3. **Why it may be useful:** Delivers pre-scrub dry hair/dust pickup in washrooms *plus* dry hard-floor and low-pile carpet vacuuming in office corridors without cross-fouling.
4. **Advantages:** `> 3,000–5,000 h` brushless blower durability; `10–15 mm` wall-edge pickup on the `+Y` port flank; strict dry/wet air-path isolation.
5. **Disadvantages:** Adds `+4.60 kg` and `~7.5 L` port volume (requiring `430 → 460 mm` width expansion); asymmetric port shoe favors clockwise corridor wall-following.
6. **Engineering challenges:** Hydrophobic splash skirt sealing the stowed shoe against `1,350 RPM` cylindrical roller spray; carpet rolling drag (`C_rr ≈ 0.04–0.06` vs `0.015–0.02` tile, `~2.5×` traction current) limiting carpet duty without explicit pile testing; acoustic lining keeping SPL `< 68–70 dBA`.
7. **Alternatives:** *A1:* Single blower + mechanical Y-diverter valve (**rejected** — wet-pulp impeller imbalance + HEPA wetting + chemical leak across flapper); *A2:* Centered belly dry vac (*Phantas* — lacks requested side-mounted module and tight port baseboard sweep).
8. **Validation:** `IEC 62885-2` / `ASTM F608` dust pickup test on tile and low-pile carpet; 24-hour flooded-floor splash-shutter test (`0 mL` moisture in dust bin/HEPA); carpet-transition wet-drip pad test; `1 m` acoustic audit (`≤ 70 dBA`).

### Proposal 6: Hybrid `48 V / 24 V` Electrical Power, Active Regen Clamp & Hardware STO Safety
1. **What it is:** A split-rail `48 V` main / `24 V` regulated architecture powered by a **`48.0 V (15S) 40 Ah LiFePO4` pack (`1,920 Wh`, `100 A` smart BMS)** paired with an **isolated `48 V → 24 V` (`40 A / 960 W`) DC-DC converter**, `5 Ω 100 W` active regen brake chopper, `Albright SW80` `100 A` contactor, `Littelfuse MIDI` fusing, `PIB1` 6-layer PCBA, and dual-channel `G7SA` safety STO relay.
2. **How it works:**
   - *Raw `48 V` (`37.5–54.75 V`) Bus:* Directly drives `ZLAC8015D` (`2× 200 W` traction, clamped `< 54.8 V` via `5 Ω 100 W` regen resistor to prevent `0x0001h` faults), `Domel 457` (`360 W` wet vac), and `Domel 758` (`320 W` dry vac).
   - *Isolated `24.0 V` (`40 A`) Bus:* Supplies `DM-J8009P-2EC` (`J1/J2/J3/J5`), `DM-J4340P-2EC` (`J4`, safe below `32 V` OVP), `LFT-01/02` actuators, `Cytron MD30C` (`5–30 V`), `WAT-03/04/05`, and `FLR-03/06`.
   - *Hardware Safety Loop:* Dual-channel `24 V` `G7SA` relay opens **Safe Torque Off (`STO`)** to traction, Z-lift EM brakes, and arm power on E-stop, bumper impact, or BMS trip—independent of Jetson Linux.
3. **Why it may be useful:** Eliminates all `24 V vs 48 V` / `52 V` Damiao OVP / `30 V` Cytron conflicts while providing `2.5×` energy (`1,920 Wh` vs `768 Wh`) and `4×` lower main-bus `I²R` copper loss on traction and turbines.
4. **Advantages:** Full `20 N·m` rated / `40 N·m` peak arm torque preserved at `24 V` without overvoltage shutdown during `54.75 V` charging or downward arm regen; galvanic isolation protects logic grounds from pump moisture faults.
5. **Disadvantages:** `~6–8%` DC-DC conversion loss on `24 V` loads (`~12–20 W`); adds `~₹11,500` and `+1.1 kg` for the `960 W` converter + regen chopper.
6. **Engineering challenges:** Pre-charging `ZLAC8015D`/`DM-J8009P` input capacitors across `Albright SW80` to prevent contactor contact welding; BMS CAN thermal cutoffs (`0–45 °C` charge envelope).
7. **Alternatives:** *A1:* Pure `24 V (8S 25.6 V)` main bus (`75 Ah` pack adds heavy `42–55 A` continuous / `100 A+` peak bus currents and thick harnesses); *A2:* `14S LiFePO4` (`44.8 V` nom / `51.1 V` charge — still risks `> 52 V` OVP during regen braking and violates standard `48 V` `15S/16S` charger ecosystems).
8. **Validation:** Step-load transient test (`5 A → 35 A`, holding `24.0 V ± 0.5 V`); full-speed `3.924 m/s²` E-stop oscilloscope trace verifying `< 55 V` peak on `48 V` rail; `G7SA` STO drop latency (`< 20 ms`).

### Proposal 7: Clean-Water, Wastewater, Chemical & Auto-Docking Fluidics
1. **What it is:** Port-side rotomolded HDPE tanks (**`12 L` clean**, **`14 L` recovery** with mesh hair strainer + dual float shutoffs) + dual **`1.5 L` pods** (acidic descaler + NaCl brine for a **reverse-polarity `EO/HOCl` flow-through cell**) paired with a utility-closet **`DCK-02` auto-dock** equipped with an **inline RO/softener cartridge**.
2. **How it works:** `WAT-04` 4-way solenoid manifold meters `EO/HOCl` water (`~150–200 ppm` free chlorine) to the belly spray bar (`0.20 L/min`), wrist fixture spray, and dual `Vortex` rinse cups (`0.20 L/rinse` draining into `WAT-02`). Oversized `14 L > 12 L` recovery guarantees zero overflow even when picking up external puddles. In `300–800 ppm` Indian hard water, `DCK-02`'s RO/softener + reverse-polarity cell prevents calcium carbonate electrode passivation.
3. **Why it may be useful:** Enables `~2.45` full `25 m²` washrooms per refill and continuous multi-shift deployment via `DCK-02` without widening the robot to fit `25–30 L` manual tanks.
4. **Advantages:** Rigid HDPE withstands acidic descalers (`SS316` fittings + `FKM` seals) and avoids biofilm trapping common in flexible bladders; eliminates hauling bulk bleach cans.
5. **Disadvantages:** Requires janitor-closet facility plumbing (cold supply + floor/sink drain + `230 VAC`) for `DCK-02`.
6. **Engineering challenges:** Blind-mate self-sealing dock couplers (`±10 mm` mechanical funnel compliance); venting trace `H₂` gas from `WAT-05` via `EXC-02` `PTFE` vent safely outside the sealed attic.
7. **Alternatives:** *A1:* `173 °C` steam generator (*Abluo* — `1.2–1.8 kW` thermal draw drains a `1.9 kWh` battery in `< 1 h` and scales aggressively); *A2:* Manual `22 L` tanks (pushes chassis width `> 520 mm`).
8. **Validation:** 500-cycle automatic dock fluid mate/unmate leak check; 100-hour `600 ppm CaCO₃` water endurance verifying `EO/HOCl` ppm stability; high-level float cutoff test preventing `Domel 457` water ingestion.

### Proposal 8: Common Autonomous Control, Perception & Safety Interlock Architecture
1. **What it is:** Unified **ROS 2 (Humble/Jazzy)** software architecture on `Jetson Orin Nano 8 GB` (`67 TOPS`, `~20 W`) coordinating `Nav2`, `MoveIt 2`, `ros2_control` (`250–500 Hz` `CAN-FD`/`CANopen` via `PIB1`), specular RGB-D perception (`Gemini 335` head + `Gemini E` wrist), and `SanitationSupervisor` FSM ([sanitation_fsm.py](../../control/sh_wr1_control/sanitation_fsm.py)).
2. **How it works:**
   - *Navigation (`Nav2` + Dual Diagonal `RPLIDAR S2L`):* `360°` blind-spot-free LiDAR + wheel odometry + IMU slip estimator (compares wheel speed vs LiDAR/IMU velocity to throttle `a ≤ 1.0 m/s²` on soapy tile).
   - *Manipulation (`MoveIt 2` + `SEN-01` F/T):* Damped Least Squares singularity avoidance (`σ_min ≥ 0.25`), real-time `CoG` guard tracking tank levels, `8–12 N` force-admittance scrubbing, and collision-box + octomap avoidance (including hanging Indian health-faucet hoses).
   - *Privacy & Safe-Stow Interlocks:* `HLK-LD2410B` `24 GHz` mmWave sensors detect human entry while **`EXC-08` hardware `DPDP` switch** kills camera power + privacy LED (`SAFE_PAUSE` + arm retract). Base motion `> 0.15 m/s` is hardware/software interlocked unless `LFT-02 ≤ 50 mm`, `J2/J3` stowed, and floor deck/vac shoe state verified.
3. **Why it may be useful:** Unifies mobility, manipulation, and fluidics under one deterministic state machine so incompatible actions (e.g., high-speed driving with arm extended, wet scrubbing over carpets, or wrong tool engagement) are structurally impossible.
4. **Advantages:** Single `TF` tree and `CAN-FD` bus reduce integration latency; mmWave preserves safety detection even when optical cameras are powered off for restroom privacy.
5. **Disadvantages:** `AI`, `Control`, and `Electronics` firmware stacks are currently only interface-level/unit-tested in the repo ([SH-WR1-system-reference.md](../architecture/SH-WR1-system-reference.md#L35-L37)); `8 GB` Orin Nano limits large multi-modal VLAs.
6. **Engineering challenges:** Deterministic `250–500 Hz` `CAN-FD` loop timing (offloading fast F/T admittance inner loops onto `PIB1`'s MCU); wet-puddle / glass-partition depth dropouts (`planar_prior_fallback` in [pipeline.py](../../perception/sh_wr1_perception/pipeline.py#L69-L77)).
7. **Alternatives:** *A1:* `Jetson Orin NX 16 GB` (`+₹45,000` if running heavy VLAs); *A2:* Human teleoperation fallback (*Mira ugo* — ongoing labor opex).
8. **Validation:** Gazebo/Isaac Sim HIL tests across specular mirrors, `600 mm` doors, and wet slip; `< 2 ms` `CAN-FD` jitter bench check; `< 100 ms` `EXC-08` hardware camera kill-switch latency upon mmWave trigger.

---

## 3. Systems Integration: Sequential vs. Simultaneous Analysis & 15 Focus Topics

### 3.1 Sequential vs. Simultaneous Subsystem Evaluation (Section 3)
| Operational Pairing | Mechanical Interference | Safety Risk | `48 V` Power Demand | `ZMP` Tipping Stability | Engineering Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Sequential Default** (`Dry Vac → Arm Fixtures → Wet Scrub`) | **Zero:** Arm stowed in pocket during drive; side shoe retracted/sealed during wet scrub. | **Lowest:** Base braked stationary (`v = 0`) for arm work; arm stowed for `0.65 m/s` transit. | **`221–661 W`** (`4.6–13.8 A`), `5.24 h` mixed runtime. | **`174.3–188.5 mm`** static, **`88.8–104.5 mm`** E-stop safe. | **PRIMARY OPERATING MODE (`SAFE`)** |
| **2. Simultaneous: Floor Scrub + Side Dry Vac** *(Dual Floor)* | **Low–Med:** Port shoe (`+Y`) stays ahead/outboard of spray bar (`X = +10..+200 mm`) with hydrophobic skirt. | **Medium:** Combined SPL `~72–75 dBA`; wet mist ingress risk to `H13 HEPA` on flooded floors. | **`1,021 W`** (`21.3 A`), cutting runtime to **`1.60 h`** (`1,632 / 1,021`). | **`182–188 mm`** static (arm stowed). | **CONDITIONAL ONLY** on dry-to-damp wide corridors (blocked on wet washroom tile). |
| **3. Simultaneous: Arm + Wet Scrub** *(Moving w/ Arm Extended)* | **HIGH:** Un-stowed `LFT-02` arm/wrist collides with stall partitions/doorframes on turns. | **CRITICAL:** `mmWave` human entry triggers E-stop while arm sweeps porcelain/glass. | **`761 W`** (`15.9 A`) + high surge spikes. | **FAILURE:** Full `900/600 mm` extension + `3.924 m/s²` E-stop yields **`-11.0 mm` tip-over** beyond `+225 mm` castors! | **HARD INTERLOCK PROHIBITED** (`v ≤ 0.15 m/s` creep only when arm un-stowed, deck off). |
| **4. Simultaneous: Arm + Side Dry Vac** | **HIGH:** Base vac travel shifts fixture contact frame (`SEN-01` F/T force spikes). | **HIGH:** Same E-stop/collision hazard as #3. | **`646 W`** (`13.5 A`). | **FAILURE** (`-11.0 mm` E-stop tip-over). | **HARD INTERLOCK PROHIBITED** |

### 3.2 Complete 15-Point Integration Summary (Section 6)
1. **Hybrid Architecture:** Monolithic `660 × 460 × 1,050 mm` 3-layer wet/dry chassis uniting upper 7-DOF arm, belly cylindrical scrubber, and port dry vacuum.
2. **Chassis & Subsystem Positioning:** Pack (`17.5 kg`), `2× 200 W` drives, roller deck, and blowers below `Z = 295 mm`; port fluid tanks + dry cyclone (`+Y`); starboard pocket (`-Y`); dry electronics attic (`Z = 760–1,000 mm`).
3. **Arm Structural Mounting:** `LFT-01` mast at `[+82, -150] mm` bolted into lower `SS316` frame gussets reacting `131.16 N·m` worst-case cantilever moment into the structural tub.
4. **Bottom Scrubber Positioning & Clearance:** `Ø100 × 320 mm` roller (`X ∈ [+65, +190] mm`) + `0.8 L` hopper (`X ∈ [-5, +55] mm`) + `410 mm` floating V-squeegee (`X = -295 mm`) all lift `≥ 25 mm` and clear `[-40, ±195]` drive wheels and `[+225, ±170]` / `[-225, ±160]` `Ø75 mm` castors.
5. **Side Vacuum Positioning & Airflow:** Port (`+Y = +155..+230 mm`) flush drop shoe (`240 mm`, `+35 mm` corridor swing to `495 mm`) → vertical `38 mm` rigid duct → cyclone → `H13 HEPA` → `Domel 758` (`24 L/s @ 6.4 kPa`), exhausting upward at `Z = 680 mm`.
6. **CoG & Stability:** Static `CoG_z = 302.7–338.6 mm` maintains `174.3–188.5 mm` (`29.1°–29.9°`) static tipping margin and `88.8–104.5 mm` E-stop margin (`3.924 m/s²`) when stowed.
7. **Weight Distribution & Payload:** `4.5:1` rocker suspension raises drive-axle normal share from `32.8%` (coplanar) to **`67.4%` (`962.5 N`)** unloaded / **`63.1%` (`901.4 N`)** under `100 N` scrub load; max consumable payload = `31.03 kg` (`130.61 → 161.64 kg`).
8. **Battery & Power Distribution:** `48.0 V (15S) 40 Ah LiFePO4` (`1,920 Wh` / `1,632 Wh` @ `85% DoD`) feeds `48 V` drives/blowers + isolated `24 V 40 A` arm/fluidics rail + `G7SA` STO safety loop.
9. **Water & Wastewater Management:** `12 L` clean + `14 L` recovery + `2× 1.5 L` pods + reverse-polarity `EO/HOCl` + `DCK-02` RO/softener (`2.45` `25 m²` washrooms per clean refill).
10. **Mechanical Interference & Collision Avoidance:** Eliminates V1 `FLR-01`/castor (`46.61 mm`) and rear-castor/squeegee (`70 × 50 mm`) overlaps, cures `vanity_counter_surface` `-6.77 mm` crash (`LFT-02 ≥ 220 mm` pre-extend → `+12.54 mm` clearance), and adds MoveIt 2 octomap + hose exclusion guarding.
11. **Autonomous Movement & Subsystem Coordination:** ROS 2 `Nav2` + dual `RPLIDAR S2L` + `IMU` slip estimation, `MoveIt 2` DLS/admittance, `250–500 Hz` `CAN-FD`, `DPDP` mmWave camera kill switch (`EXC-08`), and safe-stow `v ≤ 0.15 m/s` interlock.
12. **Cleaning Workflow & Task Scheduling:** Standard `25 m²` washroom cycle (`33.5 min`): entry (`1.5 min`, `25 mm` lift) → port side dry pre-vac (`4.0 min`) → stationary arm fixture cycle (`22.0 min`, Tool 1→5 cleanliness/zone sequence) → wet cylindrical scrub (`5.0 min`) → exit/dock (`1.0 min`). Off-hours full deep-clean + midday `12 min` express touch-up (`floor + mirror/basin`).
13. **Hygiene Separation & Automatic Tool Management:** 5 segregated tools across 2 physically baffled pocket tiers (`SS316` drip baffle at `Z = 475 mm`), dual `EO/HOCl` Vortex rinse cups, upstream `J5` spin motor, purge-before-unlatch, and `SanitationSupervisor` lock check.
14. **Maintenance, Reliability & Serviceability:** Tool-less daily pulls (`0.8 L` hopper, `3.0 L` dust bin, Velcro mirror pad); `200–300 h` quick-change rollers/blades; `250–400 h` `H13 HEPA`; `2–4 week` RO/descaler swap; `3,000–5,000 h` brushless blowers (vs `500 h` brushed V1); hinged side/rear panels (`FRM-02`) for manifold/strainer access; graceful degradation if dry vac or a single tool faults.
15. **Manufacturing Feasibility & Total System Cost:** `~75–85%` India-buildable (`SS316`/anodized `6061` frame, rotomolded HDPE tanks, `15S LiFePO4` pack, 6-layer `PIB1` PCBA, `HGR15/SFU2005` mechanics, brushes/squeegees), importing `Damiao` QDDs, `Domel 48 V` turbines, `SEN-01` F/T, and `Orin Nano`/optics. V2 Prototype BOM = **`₹8,78,737` total / `₹8,25,657` onboard** (Section 6.11), targeting `~30–38%` pilot volume reduction (`~₹5.5–6.1 L` at 100 units `[ENGINEERING ASSUMPTION]`).

---

## 4. Detailed Advantages & Disadvantages Evaluation (Section 7)

1. **Advantages of Combining All 3 Systems:** Eliminates multi-robot fleet handoffs (`arm bot → scrubber → vacuum`) inside tight restrooms, amortizes `~₹1.8 L+` of shared compute/LiDAR/RGB-D/battery/dock hardware across all three tasks, and lets one unit perform CDC-compliant pre-vac → fixture scrub → wet floor recovery in a single pass.
2. **Disadvantages of Weight & Complexity:** Total mass climbs from `53–75 kg` (dedicated scrubbers) to **`130.61 kg` dry / `145.64 kg` clean-start / `161.64 kg` peak**, demanding `2× 200 W` gearmotors, `4.5:1` rocker suspension, and `> 55` integrated electromechanical modules.
3. **Space & Packaging Limitations:** Staying `≤ 500 mm` wide (`460 mm`) restricts tanks to `12 L / 14 L` (vs `25–55 L` scrubbers), caps roller width at `320 mm`, carves an asymmetric starboard pocket (`CoG_y = -16.0 mm` dry), and compresses internal maintenance clearance.
4. **Power Consumption & Battery Requirements:** High-power `48 V` floor modes (`471 W` dry vac, `661 W` wet scrub, `1,021 W` simultaneous) render V1's `768 Wh` pack (`~1.16 h` scrub) unviable, forcing a `17.5 kg`, `48 V 40 Ah` (`1,920 Wh`) pack + `15 A` fast charger.
5. **Stability Risks from Robotic Arm:** Extending `LFT-01 = 900 mm` + `LFT-02 = 600 mm` horizontally shifts `CoG` to `[+75.3, -7.5, 401.8] mm` (`145.64 kg`), pushing `3.924 m/s²` E-stop ZMP to `X = 236.0 mm` (**`-11.0 mm` forward tip-over beyond `+225 mm` castors**). Base motion must be hard-interlocked to `v ≤ 0.15 m/s` unless stowed.
6. **Water & Wastewater Challenges:** `300–800 ppm` Indian hard water scales `EO/HOCl` electrodes; `HCl`/bleach degrades NBR seals and bare `6061` Al; `12 L` tank limits autonomy to `2.45` full restrooms without utility-closet `DCK-02` auto-refill/drain.
7. **Vacuum & Wet-Scrubbing Compatibility:** Physically incompatible in one shared air path (wet-pulp lint clogging, `H13 HEPA` wetting/mold, chemical corrosion of thru-flow motor windings, mismatched `ΔP/Q` curves), requiring dual independent `Domel` turbines (`457` bypass + `758` thru-flow) + wet-mode inlet shutter.
8. **Mechanical Interference:** Dense `660 mm` wheelbase creates high collision risk unless `Ø300 mm` disc is swapped for `Ø100 × 320 mm` cylindrical roller (`X ∈ [+65, +190]`), rear castors stay forward of the `X = -295 mm` squeegee, and `LFT-02 ≥ 220 mm` pre-extends before `J2` pitch.
9. **Maintenance & Component Replacement:** Dynamic `16.66 m` cables and 3 wrist fluid hoses flex across `900/600 mm` strokes; daily empty trays (`0.8 L` hopper, `3.0 L` dry bin) and wear heads must be accessible via side doors without dismantling the arm mast.
10. **Cleaning Efficiency vs. Separate Machines:** *Wins* inside `15–40 m²` restrooms (`33.5 min` end-to-end with zero scheduling gaps); *loses* on vast `> 500 m²` open airport halls where a `320 mm` roller (`180–270 m²/h`) is `2–3×` slower than a `550 mm` dedicated scrubber (`500–800 m²/h`) while hauling `~60 kg` of idle arm/lift hardware.
11. **Cost Savings vs. Additional Development Costs:** *CapEx savings:* One `₹8.79 L` BOM (`~₹14–18 L` commercial target `[ENGINEERING ASSUMPTION]`) replaces buying a restroom-arm bot (`~₹15–25 L`) + floor scrubber (`~₹6–12 L`) + dry vac bot (`~₹4–6 L`), saving `~40–55%` CapEx per zone. *R&D penalty:* Adds `~6–12 months` integration/HIL effort across `Nav2 + MoveIt 2 + fluidics + STO`.
12. **Reliability & Failure-Impact (FMEA):**

| Fault Mode | Root Cause | System Impact | V2 Mitigation & Graceful Degradation |
| :--- | :--- | :--- | :--- |
| **Wrist Coupler Drip/Jam** | Scale/hair in poppet | Halts fixture swaps | Flush `Viton` seals + `1 s` air purge + Hall lock verify + `max_retry=2` safe park; floor scrub still runs |
| **`LFT-01/02` Harness Fatigue** | Tight bend `< 40 mm` | `CAN-FD` / `CAM-02` drop | High-flex cables in `R50 mm` dual drag chains + strain reliefs |
| **Wet Turbine Flooding** | Tank foam / overfill | Impeller/ECU corrosion | `14 L > 12 L` tank ratio + dual float cutoff + cyclonic demister + bypass `Domel 457` |
| **Dry Shoe Flood Ingestion** | Unmapped wet washdown | Wet dust blinds `H13 HEPA` | Retracted `+25 mm` w/ mechanical splash shutter unless `Mode == DRY_VACUUM` |
| **Threshold / Doorway Stall** | Soapy tile slip (`μ < 0.40`) | Blocks stall exit | `4.5:1` rocker (`67.4%` drive share) + dual `S2L` LiDAR + `mmWave` pause + chamfered ramp rule |

13. **Scalability for Commercial High-Rise Buildings:** `460 mm` width clears `600 mm` stalls and `800–1,100 mm` elevator doors; `161.6 kg` max weight fits standard `630–1,000+ kg` passenger/service lifts; scales per floor via one janitor-closet `DCK-02` auto-dock + Open-RMF / elevator IoT integration.

---

## 5. Competitor, Academic & Patent Prior-Art Analysis (Section 8)

### 5.1 Commercial & Academic Platforms (10 Required Attributes Per Platform)
*(Tags: `[VERIFIED EXTERNAL]` = manufacturer/published specs; `[CONFIRMED REPO]` = repo benchmarks; `[UNVERIFIED PUBLICLY]` = unconfirmed spec.)*

1. **Primech AI HYTRON (Singapore)** — `[VERIFIED EXTERNAL]`
   - *Capabilities:* Commodes, urinals, sinks, mirrors, spot floors.
   - *Mechanical Architecture:* `653 × 400 × 1,412 mm` (alternate brochure `733 × 409 × 1,311 mm`), `100 kg` dry / `128 kg` operating; 4-Mecanum drive (`200 W`); `Orin NX 16 GB` + dual 2D + 3D LiDAR.
   - *Arm / Tooling:* 1× 6-DOF force-controlled arm + internal `EO/HOCl` self-clean wipe-down bay.
   - *Floor / Vacuum:* Arm-held spot mop/squeegee/blower; **NO belly scrub deck; NO side dry vac**.
   - *Battery / Runtime / Water:* `~2.5 h` (`0.5 h` fast charge; alt `4 h` claim); `10 L` (`8 L` US) fresh / `5 L` waste / `2.5 L` detergent + auto-dock.
   - *Pros/Cons & SH-WR1 Lesson:* Proves `~400–409 mm` stall entry & concealed rinse bay, **but** Mecanum slips on wet steps and arm-only floor wiping is slow on `15–40 m²` floors.

2. **HiveBotics Abluo M1 & Mk2 (Singapore)** — `[VERIFIED EXTERNAL]` & `[CONFIRMED REPO]`
   - *Capabilities:* Toilets, urinals, sinks, floors (`30–40 min/bathroom` steam/chem/vac).
   - *Mechanical Architecture:* **M1:** `775 × 510 × 1,100 mm`, `225 kg` loaded `[VERIFIED EXTERNAL]`. **Mk2:** 6-DOF arm (`0.02 mm` repeat.), 3D SLAM, `AMD Ryzen + Quadro RTX`, swappable batteries *(repo `750×460×1,500 mm, 180–200 kg` is `[UNVERIFIED PUBLICLY]`)*.
   - *Arm / Floor / Vacuum:* 6-DOF arm (`MoveIt Pro`) + fixed multi-nozzle turret (`173 °C` steam, chem jet, vac, air dry) + edge tool dock; **NO belly scrub deck; NO side dry vac**.
   - *Battery / Water:* Li-ion (`4–6 h`, `8–12` rooms/cycle); steam boiler + chem/waste tanks.
   - *Pros/Cons & SH-WR1 Lesson:* Zero swap time (`0 s`), **but** `225 kg` mass, `> 3.5 kg` wrist load, and `173 °C` boiler scales in Indian hard water.

3. **Somatic BCR (`US12440076B2`, USA)** — `[VERIFIED EXTERNAL]`
   - *Capabilities:* Toilets, urinals, sinks, floor spray/vac, autonomous door opening.
   - *Mechanical Architecture:* Compact "mini-fridge" body (`exact mm/kg unpublished`), mobile AMR + elevator API.
   - *Arm / Floor / Vacuum:* 6-DOF arm + **external quick-change tool rack** + door opener (`US12440076B2`); **NO belly scrub deck; NO side dry vac**.
   - *Battery / Water:* `6–8 h` runtime (`16 h/day` w/ auto-dock, `8–12` rooms/charge; liters unpublished).
   - *Pros/Cons & SH-WR1 Lesson:* Validates automatic quick-change hygiene segregation, **but** exposed outer rack leaks dirty odors/drips.

4. **Wangchao / Yuanshi C1 (`CN310188487S`, China)** — `[VERIFIED EXTERNAL]` & `[CONFIRMED REPO]`
   - *Capabilities:* Restroom fixtures + open floor scrubbing/suction.
   - *Architecture / Arm / Floor:* Narrow IP chassis (`mm/kg/Wh unpublished`), 1× VLA articulated arm + inside/rear tool dock + **integrated under-chassis scrub/suction deck** (closest hybrid peer; side dry carpet vac unconfirmed).
   - *Lesson:* Demonstrates narrow-chassis arm + belly scrubber co-packaging is commercially viable.

5. **Atomix Robotics POMODO™ & POMODO-F (USA/Global)** — `[VERIFIED EXTERNAL]` & `[CONFIRMED REPO]`
   - *Capabilities:* Restrooms (`POMODO`) & data-center dust/HEPA (`POMODO-F`).
   - *Architecture / Arm / Floor:* Early proto uses `2020 T-slot` + `4× Mecanum` (`Pomodo-img-04.jpeg`); 7-DOF arm (`external umbilical hose`) + cylindrical wrist QTC + top-rear cradles + side recessed floor-wand slot; **NO fixed belly cylindrical deck** (`mm/kg/Wh unpublished`).
   - *Lesson:* Side recessed tool slots work well, **but** external hoses snag and roof cradles risk drips onto electronics.

6. **LionsBot T1 & R3 Vac / R3 Scrub (Singapore)** — `[VERIFIED EXTERNAL]`
   - *Capabilities:* **T1:** fixtures, doors, litter (`~2 min/fixture`); **R3 Scrub:** floor scrub/mop; **R3 Vac:** carpet/hard-floor dry vac.
   - *Architecture / Dims / Mass:* **T1:** dual-arm torso + tool-rinse bay (`mm/kg unpublished`). **R3 Vac:** `521 × 482 × 655 mm`, `~53 kg`. **R3 Scrub:** `600–635 × 450–570 × 810–825 mm`, `60–85.5 kg`.
   - *Floor / Vac / Battery / Water:* **T1** pairs in fleets with R3/R5 (no belly deck). **R3 Scrub:** `370/520 mm`, `21 L / 24 L`, `3 h scrub / 7 h mop`. **R3 Vac:** `6 L` dry bag, `2.5–3.5 h`.
   - *Lesson:* Dual arms simplify lid/door holding, **but** double arm cost and exceed narrow stall limits.

7. **PUDU CC1 / CC1 Pro (China)** — `[VERIFIED EXTERNAL]`
   - *Capabilities:* 4-in-1 scrub, sweep, vacuum, dust mop (hard floors & carpets); **0 arms**.
   - *Architecture / Floor / Vac:* `629–663 × 552–568 × 682–695 mm`, `75 kg`, diff drive; **`380–400 mm` cylindrical roller** (`500 mm` w/ side brush) + integrated vac/squeegee (`< 70 dBA`).
   - *Battery / Water:* `50 Ah` Li (`69 Ah` Disc), `4–5 h` scrub/vac (`9 h` mop), `< 3–4 h` charge; `15 L / 15 L`.
   - *Lesson:* Proves cylindrical roller + wet/dry versatility, **but** `552–568 mm` width & `0` arms fail narrow stalls/fixtures.

8. **Gausium Phantas, Vacuum 40 & Scrubber 50 (China)** — `[VERIFIED EXTERNAL]`
   - *Capabilities:* **Phantas:** 4-in-1 floor/carpet; **Vac 40:** dry vac/mop; **Scrubber 50:** industrial scrub; **0 arms**.
   - *Architecture / Dims / Mass:* **Phantas:** `585–590 × 445–455 × 619–620 mm`, `65 kg`; **Vac 40:** `800 × 600 × 890 mm`; **Scrubber 50:** `810 × 700 × 1,070 mm`, `148–157 kg`.
   - *Floor / Vac / Battery / Water:* **Phantas:** `330 mm` scrub / `465 mm` sweep-vac + `6 L` dust bag + `1 L` trash + `24 V 40 Ah` (`960 Wh`, `4.5 h`) + `11.5 L / 10.5 L`. **Scrubber 50:** `24 V 60 Ah` (`1,440 Wh`, `3 h`), `30 L / 24 L`. **Vac 40:** `40/60 Ah` (`2–3 h`).
   - *Lesson:* Phantas proves `11.5/10.5 L` wet + `6 L` dry bag + `1 L` trash can coexist cleanly at `445–455 mm` width (`350–700 m²/h`), directly validating SH-WR1 V2's `460 mm` width.

9. **SoftBank Whiz (Japan/USA)** — `[VERIFIED EXTERNAL]`
   - `474 × 455 × 653 mm`, `35 kg` (`30 + 5 kg` battery), dry carpet/tile vac only (`4.0 L` HEPA bag), `25.2 V 23.7 Ah` (`597 Wh`), `1.5–3.0 h` runtime, `0` arms, `0` wet scrub. Confirms `3–4 L` HEPA sizing at `455 mm` width.

10. **Kärcher KIRA B 50 & BR 30/4 C (Germany)** — `[VERIFIED EXTERNAL]`
    - **KIRA B 50:** `1,100 × 750 × 1,200 mm`, `55 L / 55 L`, `24 V 160 Ah` (`3.84 kWh`, `3.5 h`), `550 mm` cylindrical roller + `2 L` hopper, `0` arms. **BR 30/4 C:** `11.5–12.4 kg` manual upright, `820 W`, `300 mm` `1,450 RPM` roller (`100 g/cm²`), `4 L / 4 L`. Quantifies cylindrical roller pressure/RPM targets.

11. **Peppermint SD20 (Pune, India)** — `[VERIFIED EXTERNAL]`
    - `775 × 620 × 995 mm`, `120–135 kg` dry, diff drive, `440+ mm` scrub deck (`0` arms), `24 V 60–100 Ah` Li (`2–3 h`), `20–25 L / 20–28 L`. Proves Indian steel/rotomolded/LFP manufacturing at `120–135 kg` scale.

12. **Academic & Consumer Manipulation References** — `[VERIFIED EXTERNAL]`
    - **Fraunhofer IPA DeKonBot 2:** `Metralabs Scitos X3` + `UR5e` arm + wet-dip brush sterilization bath (`3D` vision for door handles/switches — NOT toilets).
    - **Northeastern Univ. SCCRUB (`arXiv:2507.06053`):** Compliant bristle scrubbing learning; counter-rotating planetary dual-brush heads cancel ~85% of reaction torque (directly useful for `SH-WR1` `J4` wrist).
    - **Amrita HuT Labs SUDHA (India):** Vision-guided commode scrubbing tailored for Indian washrooms.
    - **Roborock Saros Z70:** `353 × 353 × 79.8 mm`, `4.9 kg`, `22,000 Pa` dry vac + foldable 5-axis `OmniGrip` arm (`300 g` payload — validates pocket stow kinematics, far underpowered for scrubbing).

### 5.2 Prior-Art & Patent Search Findings `[VERIFIED EXTERNAL]`
Combining a mobile cleaning chassis, robotic arm, tool changer, and floor/surface cleaning is **NOT globally novel** (`CPC B25J 11/00`, `A47L 11/00`, `E03D 9/00`):
- **`US12440076B2` (*Somatic Holdings Inc.*, "Bathroom cleaning robot"):** Mobile base + robotic arm + interchangeable tool-change module + door-opening module.
- **`CN310188487S` (*Hangzhou Wangchao Innovation*, Wangchao C1):** Articulated arm + under-chassis floor scrub/suction deck inside a narrow restroom platform.
- **`US20210346543A1` (*Brooks et al.*, "Cleaning robot"):** UV-C autonomous disinfection robot with 3D mapping (**NO** wet scrubbing deck — should NOT be mis-cited as an arm + floor scrubber patent).
- **`US8961695B2` / `US8670866B2`:** Compact autonomous wet/dry scrubbers navigating around restroom pedestals.
- **SH-WR1 Specific Differentiator:** Potential patent/IP claims must target the **specific narrow-body mechanical integration** (`≤ 460 mm` frame uniting a starboard-pocket 7-DOF lift/slide manipulator + two-tier drip-baffled 5-tool Vortex rack + `Ø100×320 mm` cylindrical hopper deck + physically isolated flush port dry HEPA drop-shoe), subject to formal FTO clearance against `US12440076B2`.

---

## 6. Quantitative Engineering Analysis (`SH-WR1 V2`)

All calculations below use one internally consistent parametric model (`660 L × 460 W × 1,050 H mm`, `X ∈ [-330, +330]`, `Y ∈ [-230, +230]`, `Z ∈ [0, 1,050] mm`, `g = 9.81 m/s²`, `μ_wet = 0.40`).

### 6.1 Mass & Payload Budget
- **Inputs & Assumptions:** Confirmed `SH-WR1M` dry mass = `96.11 kg` (`82.5435 kg` chassis + `13.5663 kg` arm/lift/tool `[CONFIRMED REPO]`). Proposed V2 subsystem deltas (`[ENGINEERING ASSUMPTION]`):
  - `48 V 40 Ah LiFePO4` (`17.5` vs `6.0 kg`): **`+11.50 kg`** @ `[-20, +25, 165] mm`
  - `SS316` wet sump + `660×460×1,050 mm` shrouds: **`+4.50 kg`** @ `[-10, +10, 340] mm`
  - `LFT-01 (900 mm)` dual `HGR15` + `LFT-02 (600 mm)` dual-rail: **`+6.40 kg`** @ `[+95, -150, 560] mm`
  - 5-Tool shuttle + 2 extra tools + 2nd Vortex basin + baffle: **`+2.40 kg`** @ `[+210, -150, 430] mm`
  - `2× 200 W` planetary BLDC + `4.5:1` rocker + `4× Ø75 mm` twin castors: **`+3.60 kg`** @ `[-45, 0, 85] mm`
  - `Ø100×320 mm` roller/hopper − `Domel 457` vs `Ametek` delta: **`-0.20 kg`** @ `[+125, 0, 90] mm`
  - Port side dry vac (`240 mm` drop-shoe + `Domel 758` + cyclone/HEPA/`3 L` bin): **`+4.60 kg`** @ `[-15, +180, 310] mm`
  - `48→24 V 40 A` DC-DC + regen clamp + 2nd `S2L` LiDAR + tank shell delta: **`+1.70 kg`** @ `[-80, +20, 650] mm`
  - **V2 Dry Mass = `96.11 + 34.50 = 130.61 kg`** (structural frame optimization could shave `~8–10 kg` in detailed `.STEP` design).
- **Consumable Payload (`31.03 kg` max):** Clean `12 L` (`12.00 kg` @ `[+135, +75, 485]`), Dirty `14 L` (`14.00 kg` @ `[-95, +35, 525]`), Descaler `1.5 L × 1.02` (`1.53 kg` @ `[-240, +35, 615]`), Brine `1.5 L` (`1.50 kg` @ `[-240, +35, 450]`), Dry dust + hopper (`2.00 kg` @ `[+40, +140, 200]`).

| Operating State | Clean (`kg`) | Dirty (`kg`) | Chem (`kg`) | Dust/Hopper (`kg`) | Total Mass (`kg`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Dry Stowed** | `0.00` | `0.00` | `0.00` | `0.00` | **`130.61 kg`** |
| **Clean-Start Operating** | `12.00` | `0.00` | `3.03` | `0.00` | **`145.64 kg`** |
| **Mid-Cycle Balanced** | `6.00` | `7.00` | `3.03` | `1.00` | **`147.64 kg`** |
| **End-of-Cycle (Dirty Full)** | `0.00` | `14.00` | `1.01` | `2.00` | **`147.62 kg`** |
| **Peak Structural Bounding** | `12.00` | `14.00` | `3.03` | `2.00` | **`161.64 kg`** |

### 6.2 Centre-of-Gravity (`CoG`) & 6.4 Stability / Tipping Analysis
- **Equations:** $\mathbf{r}_{\text{CoG}} = \frac{\sum m_i \mathbf{r}_i}{\sum m_i}$; Zero-Moment Point $\mathbf{p}_{\text{ZMP}} = [x_{\text{CoG}} - \frac{z_{\text{CoG}}}{g} a_x,\; y_{\text{CoG}} - \frac{z_{\text{CoG}}}{g} a_y]^T$; Tip angle $\theta_{\text{tip}} = \arctan(d_{\text{inward}} / z_{\text{CoG}})$.
- **V2 Support Polygon (CCW):** Front `Ø75 mm` castors `[+225, ±170] mm`, Mid-Axle Drive `[-40, ±195] mm`, Rear `Ø75 mm` castors `[-225, ±160] mm` (all inside `660 × 460 mm` body and ahead of `X = -295 mm` squeegee).

| Scenario | Mass (`kg`) | CoG `[X, Y, Z]` (`mm`) | Static Margin (`mm` / `deg`) | `1.0 m/s²` Brake (`mm`) | `3.924 m/s²` E-Stop (`mm`) | `1.28 m/s²` Turn (`mm`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Dry Stowed** | `130.61` | `[+1.2, -16.0, 302.7]` | `174.3` (`29.9°`) | `171.4` | `102.7` | `135.0` |
| **Clean-Start Stowed** | `145.64` | `[+7.2, -7.5, 322.5]` | `182.3` (`29.5°`) | `179.2` | `88.8` | `140.4` |
| **Mid-Cycle Stowed** | `147.64` | `[-2.6, -7.8, 324.7]` | `182.9` (`29.4°`) | `179.7` | `97.8` | `140.7` |
| **End-of-Cycle Stowed** | `147.62` | `[-9.1, -8.7, 324.0]` | `182.5` (`29.4°`) | `179.4` | `104.5` | `140.5` |
| **Peak Bounding Stowed** | `161.64` | `[-1.3, -2.0, 338.6]` | `188.5` (`29.1°`) | `185.3` | `90.8` | `144.6` |
| **Clean-Start + Full Arm Ext.** (`LFT-01=900, LFT-02=600, J2=J3=0`) | `145.64` | `[+75.3, -7.5, 401.8]` | — | — | **`-11.0 mm` (TIP-OVER!)** | — |

- **Limitations:** Rigid-body formulation ignores tank fluid slosh (baffles required) and `5°` ramp slopes. Extending `LFT-01/02` to full `900/600 mm` shifts ZMP to `X = 236.0 mm` at `3.924 m/s²` E-stop (**`-11.0 mm` past `+225 mm` front castors**), proving the mandatory `v ≤ 0.15 m/s` un-stowed speed interlock.

### 6.3 Weight Distribution per Wheel & Castor
- **Equations:** Linearly elastic contact plane $N_i = k_i(a + b x_i + c y_i)$ solving $\sum N_i = m g - F_{\text{deck}}$, $\sum N_i x_i = m g x_{\text{CoG}} - F_{\text{deck}} x_{\text{deck}}$, $\sum N_i y_i = m g y_{\text{CoG}}$ with cylindrical deck at $x_{\text{deck}} = +125\text{ mm}$, $F_{\text{deck}} = 100\text{ N}$.

| Configuration | Front-L / Front-R Castors (`N`) | Drive-L / Drive-R Wheels (`N`) | Rear-L / Rear-R Castors (`N`) | Drive Axle Share (`%` of `m·g`) | Max Wet Grip (`μ = 0.40`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Clean-Start (`145.64 kg`), Coplanar `1:1:1`** *(Flawed)* | `262.4 / 282.1` | `223.0 / 245.6` | `198.5 / 217.0` | **`32.8%`** (`468.6 N`) | `187.4 N` (`1.29 m/s²`) |
| **Clean-Start, `4.5:1` Rocker, Deck Up (`F=0`)** | `166.7 / 174.8` | `460.4 / 502.1` | `58.6 / 66.2` | **`67.4%`** (`962.5 N`) | `385.0 N` (`2.64 m/s²`) |
| **Clean-Start, `4.5:1` Rocker + `100 N` Scrub** | `140.4 / 148.5` | `429.9 / 471.5` | `65.4 / 73.0` | **`63.1%`** (`901.4 N`) | `360.6 N` (`2.48 m/s²`) |

### 6.5 Mechanical Clearances & Threshold Climb Mechanics
- **Doorways:** `600 mm` door − `460 mm` V2 chassis = `70.0 mm/side` (`95.0 mm/side` in `650 mm` doors). Extended side vacuum shoe (`+35 mm`) = `495 mm ≤ 500 mm`. Deck & side shoe retract `≥ 25 mm` above floor.
- **Sharp Vertical Step (`h = 20 mm, R = 75 mm`):** $\theta = \arccos(55/75) = 42.83^\circ \implies \mu_{\text{req}} = \tan(42.83^\circ) = \mathbf{0.9271} > 0.40$ (slips on wet tile).
- **Chamfered Transition Ramp (`μ_wet = 0.40, f_d = 0.674`):** $\alpha_{\max} = \arctan(\mu_{\text{wet}} f_d) = \arctan(0.40 \times 0.674) = \mathbf{15.09^\circ}$ (`20 mm` rise over `≥ 75 mm` bevel). Required torque per wheel at `15°` climb (`145.64 kg`, `C_rr = 0.02`): $\tau = \frac{m g \sin 15^\circ + 0.02 m g}{2}(0.075) = \mathbf{14.94\text{ N·m/wheel}}$. Selected **`2× 200 W 48 V 30:1` planetary BLDCs** deliver $\tau_{\text{cont}} = \frac{200 \times 0.82}{10.47} = \mathbf{15.66\text{ N·m}}$ continuous (`~40 N·m` peak).

### 6.6 Arm & Mast Mounting Load Estimates
- **Joint Torques (`[CONFIRMED REPO]` + `ARM-03`):** Worst-case `J2` static gravity = `37.19 N·m` (`186%` of `20 N·m` `DM-J8009P` rated); with `ARM-03 ≥ 18 N·m` gas spring → **`19.19 N·m` (`96%`)**. `toilet_bowl_interior` (`[8, 0, 10] N`) = `34.12 N·m` unassisted → **`16.12 N·m`** assisted.
- **Linear Stage Loads (`LFT-01 / LFT-02`):** `LFT-01` carries `133.09 N` static (`+12 N` vertical = `145.09 N > 138.5 N` V1 rating); `LFT-02` carries `116.08 N` chain mass (`+12 N` = `128.08 N = 2.63×` V1 `48.7 N` rating). Worst-case pitch moment at `LFT-01` carriage = `67.09 N·m` static (`220 mm` slide) → `82.30 N·m` w/ `16 N` tip load, rising to **`131.16 N·m`** at `LFT-02 = 600 mm` + `15 N` load — requiring `≥ 250 N·m` dual-rail `HGR15` carriages and `LFT-02 ≤ 350 mm` rule for heavy scrubbing.

### 6.7 Power Budget & Vacuum Airflow Sizing (`48.0 V` Bus)
- **Airflow Equations ($P_{\text{air}} = Q \cdot \Delta P$, $v = Q / A_{\text{duct}}$):**
  - *Wet Squeegee (`410 mm`, `32 mm` ID hose, $A = 8.04\text{ cm}^2$):* `Domel 457` `48 V` bypass (`360 W` input, `42%` eff.): **$Q = 18.0\text{ L/s}$ (`38.1 CFM`) @ $\Delta P = 8.4\text{ kPa}$**, $v_{\text{hose}} = \mathbf{22.38\text{ m/s}}$ (`> 20 m/s` vertical entrainment threshold), $P_{\text{air}} = 151.2\text{ W}$.
  - *Port Side Dry Vac (`240 mm` shoe, `38 mm` ID duct, $A = 11.34\text{ cm}^2$):* `Domel 758` `48 V` thru-flow (`320 W` input, `48%` eff.): **$Q = 24.0\text{ L/s}$ (`50.9 CFM`) @ $\Delta P = 6.4\text{ kPa}$** (incl. cyclone + `H13 HEPA`), $v_{\text{duct}} = \mathbf{21.16\text{ m/s}}$, $P_{\text{air}} = 153.6\text{ W}$.

| Mode | Compute/Sensors (`W`) | Traction (`W`) | Arm / Lift / `TLS-01` (`W`) | Scrub / Pumps / Vac (`W`) | Total `48 V` Load (`W` / `A`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Idle / Standby** | `46 W` (`Orin+PIB1+2×S2L+Cam`) | `0 W` | `0 W` | `0 W` | **`46 W`** (`0.96 A`) |
| **Transit (`0.65 m/s`)** | `46 W` | `110 W` | `0 W` (stowed) | `0 W` | **`156 W`** (`3.25 A`) |
| **Arm Fixture Cleaning** | `46 W` | `0 W` | `140 W` (`J1-5+LFT+TLS+DC-DC`) | `35 W` (`WAT-03/05`) | **`221 W`** (`4.60 A`) |
| **Side Dry Vacuuming** | `46 W` | `70 W` | `0 W` | `355 W` (`Domel 758 + 35 W roll`) | **`471 W`** (`9.81 A`) |
| **Wet Cylindrical Scrub** | `46 W` | `80 W` | `0 W` | `535 W` (`130W roll + 360W Domel 457 + 45W pump`) | **`661 W`** (`13.77 A`) |
| **Simultaneous Scrub + DryVac** | `46 W` | `85 W` | `0 W` | `890 W` | **`1,021 W`** (`21.27 A`) |

*(Limitations: Power draws are `[ENGINEERING ASSUMPTION]` estimates pending bench dynamometer tests; high-pile carpets would add traction/agitator load.)*

### 6.8 Battery Capacity, 6.9 Fluid/Dust Autonomy & 6.10 Runtime / Coverage Productivity
- **Battery (`48.0 V` `15S` `40 Ah` LiFePO4):** Nominal = `1,920 Wh`; usable energy (`85% DoD`) = **`1,632 Wh`**.
- **Standard `25 m²` Washroom Cycle (`4 WCs, 3 urinals, 3 basins, 1 mirror, 18 m² floor`):**
  - Entry/Exit/Dock Transit: `2.5 min @ 156 W = 6.50 Wh`
  - Side Dry Pre-Vac (`18 m²`): `4.0 min @ 471 W = 31.40 Wh`
  - Arm Fixture Cycle: `22.0 min @ 221 W = 81.03 Wh`
  - Wet Cylindrical Scrub (`18 m²` + edges): `5.0 min @ 661 W = 55.08 Wh`
  - **Cycle Total:** **`33.5 min`** (`1.79 rooms/h` gross), Energy = **`174.02 Wh`**, Weighted Avg Power = **`311.67 W`** (`6.49 A`).
- **Runtime (`1,632 Wh` usable):**
  - **Mixed Washroom Cycle:** `1,632 / 311.67 =` **`5.24 hours`** (`9.38` full washrooms per charge).
  - **Continuous Wet Scrubbing:** `1,632 / 661 =` **`2.47 hours`**.
  - **Continuous Dry Vacuuming:** `1,632 / 471 =` **`3.46 hours`**.
- **Water & Dust Capacity:** Clean water per `25 m²` room = `5.0×0.20` (scrub) + `4×0.35` (WCs) + `3×0.25` (urinals) + `3×0.25` (basins) + `5×0.20` (Vortex rinses) = **`4.90 L`** → **`12 L` clean tank covers `2.45` rooms** (`~2` rooms before `DCK-02` refill). Recovery tank inflows (`0.90 L` floor + `1.00 L` Vortex + `0.50 L` vanity/mirror = **`2.40 L`**; bowl rinses flush directly) → **`14 L` dirty tank holds `5.83` rooms**. `3.0 L` dry bin covers `~5–8` washroom/corridor passes.
- **Coverage Productivity:** Nominal stripe ($0.45\text{ m/s} \times 0.32\text{ m}$) $= 8.64\text{ m}^2/\text{min}$ (`518 m²/h`); with `~52%` overlap/turn overhead in tight stalls → **`4.5 m²/min` (`270 m²/h` nominal; `180–210 m²/h` obstructed stalls)**.

### 6.11 Itemized V1 → V2 Prototype BOM Reconciliation (`INR`, ex-GST)
Starting from the clean `SH-WR1M` V1 BOM (`₹6,81,279` total / `₹6,36,999` onboard, removing anomalous `EXC-06 qty=0 ₹9,500` from [subsystem-bom-and-bus-architecture.md](../phase-2/subsystem-bom-and-bus-architecture.md#L20-L72)):

| V2 Upgrade / Conflict Resolution Line `[PROPOSED V2 DESIGN]` / `[ENGINEERING ASSUMPTION]` | Delta (`₹ INR`) | Scope |
| :--- | :---: | :---: |
| `BAT-01` upgrade: `25.6 V 30 Ah` → `48.0 V (15S) 40 Ah LiFePO4` + `100 A` smart BMS | `+34,500` | Onboard |
| `DCK-01` charger upgrade: `29.2 V` → `54.75 V 15 A` LiFePO4 dock charger | `+4,200` | Offboard |
| `48 V → 24 V 40 A` isolated DC-DC + `5 Ω 100 W` regen clamp + TVS/PDU upgrade | `+11,500` | Onboard |
| `DRV-01/05` upgrade: `2× 60 W` → `2× 200 W 48 V` planetary BLDC + `4.5:1` rocker | `+14,500` | Onboard |
| `DRV-04` fix: `qty 2` → `qty 4` `Ø75 mm` twin-wheel `SS316`/PU castors | `+2,800` | Onboard |
| `SEN-02` fix: `qty 1` → `qty 2` `RPLIDAR S2L` (matching dual diagonal CAD) | `+26,358` | Onboard |
| `LFT-01/02` upgrade: `900 mm` dual-`HGR15` + `600 mm` dual-rail slide | `+19,000` | Onboard |
| `FRM-01/02` upgrade: `660×460×1,050 mm` `SS316` wet sump + rotomolded shrouds | `+16,500` | Onboard |
| `FLR-01..05` upgrade: `Ø100×320` cylindrical roller + hopper + `Domel 457 48 V` | `+18,000` | Onboard |
| Port Side Dry Vac module: `240 mm` drop-shoe + `Domel 758 48 V` + cyclone/`H13 HEPA` | `+28,500` | Onboard |
| 5-Tool Hygiene Upgrade: `+2` extra tools + 2nd Vortex basin + `SS316` drip baffle | `+12,000` | Onboard |
| `WAT-01/02/05` upgrade: `12 L / 14 L` HDPE tanks + reverse-polarity `EO/HOCl` cell | `+5,000` | Onboard |
| `DCK-02` upgrade: inline RO/softener pre-treatment cartridge in auto-dock | `+4,600` | Offboard |
| **Projected SH-WR1 V2 Prototype Total** *(Clean V1 `₹6,81,279` + `+₹1,97,458`)* | **`₹8,78,737`** | **Total** |
| **Projected SH-WR1 V2 Onboard Robot Only** *(Clean V1 `₹6,36,999` + `+₹1,88,658`)* | **`₹8,25,657`** | **Onboard** |

---

## 7. Missing Inputs & Prioritized Engineering Next Steps

Before committing hardware POs or finalizing CAD fabrication, resolve these five confirmed data gaps:
1. **Native `.STEP` Solid CAD & True Inertia Tensors:** Export solid-body CAD (`sh_wr1_v2_detailed.step`) with `SS316` sump wall ribs, dual `HGR15`/`LFT-02` brackets, `Ø100×320` roller, `Ø75 mm` twin castors, port dry-vac ducting, and `R50 mm` drag-chain bends (currently absent per [cad/README.md](../../cad/README.md#L17)).
2. **Quoted Datasheets for V2 Electromechanical SKUs:** Obtain vendor P–Q curves, acoustic dBA ratings, and landed quotes for `Domel 457` & `758` `48 V` blowers, `2× 200 W 48 V 30:1` planetary gearmotors, `48 V → 24 V 40 A` isolated converter, and `37` `EST` BOM rows.
3. **Physical Wet-Tile & Carpet Traction / Drag Measurements:** Measure actual `μ_wet` on soapy Indian ceramic/vitrified tile (to confirm whether `α_max` is `15.1°` at `μ=0.40` or lower) and measure carpet rolling resistance `C_rr` before enabling corridor carpet vacuuming.
4. **Update Simulation & Safety Enforcement in Code:** Update [sh_wr1m_params.yaml](../../sim/config/sh_wr1m_params.yaml) (`LFT-01`/`LFT-02` real BOM limits `138.5 N` / `48.7 N` vs V2 upgrades, V2 support polygon, and 5 segregated tools) and enforce `check_self_collision()` + `LFT-02 ≥ 220 mm` pre-extend rules directly inside [kinematics.py](../../sim/sh_wr1_sim/kinematics.py).
5. **Facility & Patent FTO Validation:** Audit 5–10 target commercial buildings (doorway widths, threshold bevels, janitor-closet water/drain access, elevator API) and perform a formal legal Freedom-to-Operate check against `US12440076B2` and `CN310188487S`.