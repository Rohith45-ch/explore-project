# Clean-Sheet Architecture Study & ADR-001: Under-Chassis Scrub Deck vs. Arm-Only Floor Cleaning

> **Source Document:** `Clean_Sheet_Scrub_Deck_Research_and_Architecture.pptx` (12 slides, prepared 2026-12-09)  
> **Preview Tip:** Press **`Ctrl+Shift+V`** in VS Code to read this study with all 5 benchmark figures and mechanical diagrams inline.

---

## 1. Executive Verdict (ADR-001)

| Study Parameter | Specification / Finding |
| --- | --- |
| **Target Environment** | `15–40 m²` public washrooms (multi-stall, heavy mud, urine soil & spills) |
| **Required Capability** | Standalone single robot executing **both** open-floor scrubbing AND 3D fixture cleaning |
| **Benchmark Scope** | 16 commercial sanitizing, restroom-arm, floor-scrubbing, and cylindrical benchmark platforms + CDC infection control guidelines |
| **Core Decision** | **YES — an under-deck floor scrub module IS physically required**, **BUT NOT a bulky `Ø300 mm` rotary disc**. Use a **Compact Cylindrical Roller Deck (`Ø90–110 × 300–350 mm`) + Upstream Debris Hopper + Floating Rear Vacuum Squeegee**, while the 6-DOF arm cleans 3D fixtures and tight behind-pedestal corners. |

### Why Arm-Only Fails Standalone `15–40 m²` Washrooms
1. **Speed Trap:** Stop-sweep-vac arm workflows average **`~1.0–2.0 m²/min`**, taking **`10–40 min`** on a `15–40 m²` floor *before* cleaning a single toilet (`4–6.5 m²/min` with a belly deck cuts this to **`~2.5–10 min`**).
2. **Torque Overload:** Heavy floor scrubbing (`80–150 N` downforce) at `0.5–0.8 m` arm reach induces **`40–120 N·m`** cantilever shoulder/base torque—exceeding **`20–40 N·m`** compact cobot joint limits.
3. **Hose & Pad Saturation:** Stiff `25–32 mm` wet-vacuum hoses kink across 6 articulated joints, and arm-held mop pads saturate every `2–4 m²`.

### Recommended Duty Split
- **Under-Chassis Cylindrical Deck (`85%` open tile):** `Ø100 × 300–350 mm` roller (`~60%` shorter along wheelbase than a `Ø300 mm` disc), counter-rotating debris hopper ahead of the rear vacuum squeegee so hair and wet tissue never streak.
- **6-DOF Arm (`<20–30 N` fixture & corner work):** Cleans toilet bowls, rims, urinals, sinks, mirrors, and tight `150 mm` halos behind pedestals where the base cannot fit.

---

## 2. Market Archetypes & CDC Infection Control Science

### Four Industrial Sanitizing Archetypes
1. **Archetype 1 — Contactless UV-C / Mist Bots** (*Pudu Puductor 2, Keenon M2, SESTO HealthGUARD*): No arm, no scrub deck (`15 L` mist + UV-C). Zero mud/urine-crust removal; UV-C is blocked by shadows behind toilets and under basins.
2. **Archetype 2 — Arm-Only Restroom Bots** (*Somatic BCR, Primech HYTRON, HiveBotics Abluo Mk2, LionsBot T1, Mira ugo*): 6-DOF / dual arms with spray/steam/vac wands; **no belly scrub deck**. Designed for fixtures + spot floors (`<10 m²`), or paired in enterprise fleets with dedicated floor scrubbers.
3. **Archetype 3 — Industrial Floor Scrubbers** (*Gausium Phantas, LionsBot R3, Pudu CC1, Peppermint SD20, Sparkoz TN70, Kärcher KIRA B 50*): Belly brush + rear vacuum squeegee + `11–70 L` tanks; **no arm**. `0%` capability on toilets, urinals, sinks, or mirrors.
4. **Archetype 4 — Hybrid Arm + Belly Floor Deck** (*Wangchao C1 & Clean-Sheet Target Model*): Narrow waterproof chassis + compact cylindrical floor deck/vac + 6-DOF arm for standalone `15–40 m²` washrooms.

### CDC Mandatory Mechanical Scrubbing Rule
- **Biofilm Shielding (EPS Matrix):** Washroom soil (urine salts, soap scum, mud) forms dry biofilms encased in extracellular polymeric substances (EPS) that physically deactivate chemical mist and absorb `254 nm` UV-C photons.
- **Physical Friction First:** CDC infection-control guidelines require physical detergent + mechanical scrubbing *before* disinfection; scrubbing physically removes `~80–90%` of microbes.
- **Line-of-Sight Failure:** `254 nm` UV-C cannot reach inside bowl rims, behind toilet pedestals, or under wall-hung sinks.
- **Required Sequence:** `Mechanical Scrub → Targeted Disinfectant Dwell → Vacuum Pickup / Dry`.

---

## 3. Verified 16-Robot Industry Benchmark Matrix

| Robot / Company | Category | Footprint (`L × W × H mm`) | Mass | Tanks (`Clean / Waste`) | Floor & Cleaning Mechanism | Belly Deck? |
| --- | --- | --- | --- | --- | --- | --- |
| **Pudu Puductor 2** | UV-C / Mist | `544 × 538 × 1,290` | `~60 kg` | `15 L / 0 L` | `≤10 µm` dry mist (`≤2 L/h`) + `4×36W` UV-C | NO |
| **Keenon M2 (Peanut)** | UV-C / Mist | `500 × 500 × 1,350` | `60–70 kg` | `15 L / 0 L` | `<10 µm` 6-nozzle mist + 4 UV-C sets | NO |
| **SESTO HealthGUARD** | UV-C / Spray | Modular AMR (unpub.) | Unpub. | Multi-nozzle (unpub.) | Spray (occupied) + `6× 254 nm` UV-C | NO |
| **Somatic BCR (`US12440076`)** | Restroom Arm | Compact "mini-fridge" | Unpub. | `8–12 rooms/chg` | 6-DOF tool-swap spray/scrub/vac wands + blower | NO |
| **Primech AI HYTRON** | Restroom Arm | `653 × 400 × 1,412` | `100 / 128 kg` | `10 L / 5 L (+2.5 L)` | 4-Mecanum + 6-DOF arm + spot mop/squeegee/blower | NO |
| **HiveBotics Abluo Mk2** *(Mk1: `775×510 mm, 225 kg`)* | Restroom Arm | `750 × 460 × 1,500` | `180 / 200 kg` | Steam/Chem + Vac | 6-DOF arm, `173°C` steam, chem jet, vac, edge tools | NO |
| **LionsBot T1 / Mira ugo** | Dual-Arm Bot | Unpublished | Unpub. | Tool rinse bay / cart | Dual arms; `T1` pairs w/ LionsBot `R3/R5` scrubbers | NO |
| **Wangchao C1** | Hybrid Arm+Deck | Narrow IP chassis | Unpub. | Spray + Recovery | Articulated arm + floor scrub/suction deck (VLA) | **YES** |
| **Gausium Phantas** | Floor Scrubber | `585 × 445 × 619` | `65 kg` | `11.5 L / 10.5 L` | `330 mm` 4-in-1 scrub/vac/sweep (`350–700 m²/h`) | YES (No Arm) |
| **LionsBot R3 Scrub** | Floor Scrubber | `521 × 482 × 655` | `53–60 kg` | `21 L / 24 L` | `370 mm` scrub / `520 mm` mop (`500–800 m²/h`) | YES (No Arm) |
| **Pudu CC1** | Floor Scrubber | `646 × 560 × 690` (typ.) | `75 kg` | `15 L / 15 L` | `400 mm` cylindrical roller (`500 mm` w/ side brush) | YES (No Arm) |
| **Peppermint SD20 / Kärcher KIRA B 50** | Floor Scrubber | `775×620` / `1100×750` | Unpub. | `25/28 L` & `55/55 L` | `440–550 mm` deck (`KIRA`: roller + `2 L` hopper) | YES (No Arm) |
| **Kärcher BR 30/4 C / Sparkoz TN70** | Cyl. Benchmark | `BR30/4`: `335 W` / `TN70`: `580 W` | `12.4 kg` (`BR`) | `4/4 L` & `70/50 L` | `300 mm`, `1,450 RPM` roller (`100 g/cm²`) + squeegee | YES (Bench.) |

*(Speaker notes also cite **Altan Giddel** portable toilet-bowl robot and **Sparkoz TN70-Pro** in reference comparisons.)*

---

## 4. Visual Benchmarks & Engineering Physics

### 4.1 Footprints, Fluid Budgets & Machine Mass
![Industry Benchmark Footprints and Fluid Tank Mass Trade-off](images/slide_05_image-5-1.png)

- **Width vs. Length (Panel A):** Arm bots shrink width (`400–460 mm`) to squeeze into narrow toilet stalls (`460 mm` narrow stall line vs. `600 mm` standard doorway); dedicated floor scrubbers widen to `445–620 mm` to house brush decks.
- **Water vs. Mass (Panel B):** Arm bots carry heavy actuator/arm hardware with tiny water budgets (*HYTRON*: `100 kg` dry with only `10 L / 5 L`), whereas dedicated scrubbers carry `2–3×` more fluid at lower machine mass (*LionsBot R3*: `56.5 kg` with `21 L / 24 L`). Pairing an arm + belly deck on `15–40 m²` washrooms requires compact packaging + **auto-docking refill/drain**.

### 4.2 Why Restroom Arm Bots Normally Omit Belly Scrub Decks
1. **Narrow Stall Envelope (`400–460 mm`):** A `Ø300–400 mm` rotary disc + shrouds + wide rear squeegee pushes chassis width to `480–570 mm` or clashes with drive wheels.
2. **Mecanum & Wet-Threshold Slip:** Mecanum bots (e.g., *HYTRON*) crab sideways inside stalls; pushing a deck downward at `100–150 N` unloads omni rollers on wet tile and snags `20 mm` doorway strips.
3. **Fluid Volume & Weight Starvation:** 6-DOF arms and tool bays consume internal volume (`100–200 kg` mass), starving `5–10 L` recovery tanks on large open floors.
4. **Hair & Wet-Paper Squeegee Streaks:** Without upstream sweeping, flat disc scrubbers push hair and wet paper shreds straight under the rear squeegee lip, causing dirty streaks.
5. **Fleet Specialization Economics:** Large venues (e.g., Changi Airport via Open-RMF, *LionsBot T1 + R3/R5*) pair cheap high-speed floor scrubbers (`350–800 m²/h`) with arm-only fixture bots.

---

### 4.3 First-Principles Physics: Coverage Speed & Cantilever Torque
![First-Principles Engineering Physics Arm-Only vs Under-Deck Scrubbing](images/slide_07_image-7-1.png)

- **Coverage Speed (Panel A):** On `15–40 m²` washrooms, arm stop-sweep-vac (`~1.33 m²/min`, range `1.0–2.0 m²/min`) blows past a practical `10 min` floor budget (`15–30 min` at `30 m²` before touching fixtures). An under-deck scrubber (`~5.0 m²/min`, range `4.0–6.5 m²/min`) finishes `30 m²` in **`4.5–7.5 min`**.
- **Cantilever Torque (Panel B):** Scrubbing dried mud requires `80–150 N` downward force. At `0.8 m` reach, an arm sustains **`64–120 N·m`** (`40–75 N·m` at `0.5 m`), exceeding typical **`20–40 N·m`** cobot rated torques—whereas a chassis-mounted belly deck applies **`0 N·m`** to the arm joints.

---

### 4.4 Side-by-Side Architecture & Cylindrical Roller Advantage
![Three Mechanical Layouts Side-by-Side Cutaway](images/slide_08_image-8-1.jpg)

![Traditional Rotary Disc vs Compact Cylindrical Roller Deck](images/slide_09_image-9-1.jpg)

- **Why Cylindrical Beats Rotary Disc in Narrow Wheelbases:**
  - A `Ø300 mm` rotary disc consumes `300–340 mm` between front castor and drive wheel and pushes hair/wet tissue straight under the rear squeegee lip.
  - A **`Ø100 × 320 mm` cylindrical roller** needs `~60%` less longitudinal wheelbase (`~110–140 mm` barrel bay), delivers high grout bite (`~1,200–1,450 RPM`, `~100 g/cm²`), and flicks hair & wet paper into a **removable upstream debris hopper** before the floating rear vacuum squeegee dries the tile.

---

### 4.5 Four-Archetype Decision Matrix
![Decision Matrix 4 Industrial Sanitizing Archetypes Heatmap](images/slide_10_image-10-1.png)

Only **Column 4 (Hybrid Standalone: Arm + Cylindrical Deck)** scores green (`4–5/5`) across every cleaning and safety row (biofilm/mud removal, `15–40 m²` speed, puddle-free pickup, 3D fixture sanitation, behind-pedestal reach, and narrow stall fit), trading off only higher packaging complexity + auto-dock requirement (`2/5`).

---

## 5. ADR-001 Integrated Workflow, Packaging Rules & Decision Gates

### 5-Step Operational Workflow & Duty Split
1. **Entry & Threshold:** Cylindrical brush and rear squeegee lift `≥ 20–25 mm` to clear doorway transition strips cleanly.
2. **Open-Floor Scrub:** Belly roller scrubs `85%` open tile at `4–6.5 m²/min`; upstream hopper traps hair/tissue; rear vacuum squeegee leaves floor dry.
3. **Fixture Sanitization:** Base parks at toilet, urinal, or sink; 6-DOF arm cleans bowls, rims, faucets, counters, and mirrors (`<20–30 N` contact loads).
4. **Behind-WC Corners:** Arm spray/vac wand cleans tight `150 mm` halos behind pedestals where the chassis cannot fit.
5. **Exit & Auto-Dock:** Final dry squeegee exit pass; return to utility-closet dock for waste dump, clean refill, and `48V` charging.

### Clean-Sheet Packaging & Synergy Rules
- **Chassis Around Belly Deck First:** Reserve the lower center bay for `Ø90–110 mm` cylindrical roller + slide-out debris hopper + floating rear squeegee *before* placing battery & castors.
- **Strict Wet / Dry Separation:** Seal compute, motor drives & `48V` logic above the clean/waste tanks; keep floor vacuum routing short and straight beneath the deck.
- **Shared E-Water / Sanitizer Manifold:** One `12–15 L+` solution manifold feeds both the cylindrical deck spray bar and the arm nozzle.

### Open Engineering Gates (`G-01` to `G-03`) Before Clean-Sheet CAD

| Gate ID | Architectural Choice | Option A (Narrow Stall Priority) | Option B (High Autonomy Priority) | Primary Engineering Trade-Off |
| --- | --- | --- | --- | --- |
| **`G-01`** | **Chassis Width Envelope** | `440–460 mm` (`~300–320 mm` roller, `10–12 L` tanks) | `480–520 mm` (`~350–400 mm` roller, `15–18 L` tanks) | Tight cubicle access (*HYTRON / Abluo Mk2* class) vs. fewer dock refill stops on `30–40 m²` |
| **`G-02`** | **Mobile Base Drive Topology** | **Mid-Axle Differential Drive + 4 Corner Castors** | 4-Wheel Omni / Mecanum Drive | Rubber differential tires grip wet `20 mm` thresholds under `100+ N` deck force; Mecanum crabs sideways inside stalls but slips on wet thresholds |
| **`G-03`** | **Water Servicing Model** | **Auto-Dock Refill & Drain** (`10–12 L` tanks) | Manual Shift Tanks (`18–22 L` onboard) | Auto-dock unlocks compact stall footprint; manual tanks force a wider/heavier body |

**4-Stage Clean-Sheet Roadmap:** `Stage 1: Lock Gates G-01..03` → `Stage 2: Subsystem Budgets (roller, turbine, 48V pack, tanks, 6-DOF arm)` → `Stage 3: 2D/3D Belly Deck + Hopper + Arm Packaging` → `Stage 4: Parametric Clean-Sheet CAD + Tipping, Torque & Wet Checks`.

---

## 6. Relevance to Current `SH-WR1M` Monolith Baseline

Comparing this clean-sheet study directly against the current [`SH-WR1M` CAD Audit](../reports/sh-wr1m-cad-and-design-audit.md) highlights immediate design alignment and one major mechanical upgrade candidate:

- **Already Aligned with Clean-Sheet ADR-001:**
  - `SH-WR1M` uses **mid-axle differential rubber drive wheels + 4 swivel castors** (`G-02 Option A`), **`430 mm` narrow body width** (`G-01 Option A` class), **`10 L / 12 L` compact tanks + Auto-Dock (`DCK-02`)** (`G-03 Option A`), and **strictly separated upper electronics attic** above the water tanks.
- **Direct Upgrade Opportunity Identified (`FLR-01` → Cylindrical Roller + Hopper):**
  - Current `SH-WR1M` CAD uses a **`Ø300 mm` flat rotary disc brush (`FLR-01`)** ahead of the rear curved V-squeegee (`FLR-04`) with no upstream hair hopper—exactly the layout shown in **Figure 4 (Left)** that steals wheelbase length and causes hair/tissue squeegee streaks.
  - Replacing `FLR-01` with a **`Ø90–110 × 300–320 mm` cylindrical roller + slide-out debris tray** in the next CAD revision frees longitudinal underbody length while protecting the rear squeegee and `FLR-05` vacuum turbine.
