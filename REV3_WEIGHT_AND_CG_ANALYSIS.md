# REV 3.0 – Weight, Centre of Gravity (CG) & Stability Analysis

> **Robot:** Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0 (`640 × 430 × 1120 mm` envelope, ONE Integrated Machine)  
> **Vertical Layout:** Upper 6-DOF Arm (`960 mm` mount) · Middle Structure & Protected Electronics · Lower Battery & 4 Tanks · Bottom 4-Brush Scrubber  
> **Origin `(0, 0, 0)`:** Floor center (`+X` Forward `[-320..+320]`, `+Y` Left `[-215..+215]`, `+Z` Up `[0..1120]`)  
> **Liquid Density Assumption:** `1.00 kg/L` **water-density preliminary approximation** for all four working solutions (manufacturer SDS specific gravities—especially for acid descaler—must replace this before freeze).

---

## 1. Revised Component Mass & Coordinate Inventory

### A. Bottom Scrubber, Lower Battery/Tanks & Middle Protected Electronics (`V1` + Shared)
| ID | Component | Mass `m_i` (`kg`) | `x_i` (`mm`) | `y_i` (`mm`) | `z_i` (`mm`) | Basis / Source Tag |
| :-: | :--- | :---: | :---: | :---: | :---: | :--- |
| `STR-01` | Lower chassis frame & belly plate (Al/SS) | `9.50` | `-15.0` | `0.0` | `140.0` | `ESTIMATE` |
| `STR-02` | Middle structural mast & columns (to `960 mm`) | `6.00` | `+45.0` | `0.0` | `620.0` | `ESTIMATE` |
| `STR-03` | Outer shell, drip spine, seals & bumper | `6.80` | `-5.0` | `0.0` | `520.0` | `ESTIMATE` |
| `PWR-BAT` | `48 V, 30 Ah` battery pack (lower rear tray) | `12.00` | `-187.5` | `0.0` | `175.0` | `ESTIMATE` (typical 48–51.2V 30Ah LiFePO4 `10–14 kg`) |
| `MOB-SWL` | Swerve wheel pod Left (`(-35, +135)`) | `3.20` | `-35.0` | `+135.0` | `82.5` | `ESTIMATE` (Rev 3.0 pod SKU TBD) |
| `MOB-SWR` | Swerve wheel pod Right (`(-35, -135)`) | `3.20` | `-35.0` | `-135.0` | `82.5` | `ESTIMATE` (Rev 3.0 pod SKU TBD) |
| `MOB-CST` | 4× Passive corner swivel castors (`±275, ±155`) | `1.60` | `0.0` | `0.0` | `37.5` | `ESTIMATE` (`0.40 kg × 4`, symmetric) |
| `FLR-SCR` | Bottom 4-brush floor scrubber + motors + lift | `5.20` | `+132.5` | `0.0` | `67.5` | `ESTIMATE` |
| `FLR-WST` | Wastewater pickup roller/wringer & drawer (dry) | `2.20` | `+132.5` | `0.0` | `185.0` | `ESTIMATE` (`+2.5–3.0 kg` full; evaluated in Sec. 4) |
| `ELC-B2` | Board 2 (`Jetson Orin Nano + STM32 + 4G` + encl) | `0.65` | `-122.5` | `0.0` | `752.5` | `PARTIAL` (Orin Nano `0.176 kg` BOM + carrier/STM32/4G est.) |
| `ELC-PWR` | Power dist., contactor, DC-DC bucks & harness | `2.40` | `-180.0` | `0.0` | `630.0` | `ESTIMATE` |
| `CHM-TNK` | 4× Empty HDPE chemical tanks + brackets | `1.80` | `-35.0` | `0.0` | `355.0` | `ESTIMATE` |
| `CHM-PMP` | 4× Chemical pumps, valves & isolated lines | `1.50` | `-70.0` | `0.0` | `540.0` | `ESTIMATE` |
| `POD-3X` | 3× Colour-coded cleaning pods + drain tray | `1.40` | `+232.5` | `0.0` | `555.0` | `ESTIMATE` |
| `CAM-V1` | Base `Orbbec 335Le` + upper brow mount | `0.26` | `+255.0` | `0.0` | `1065.0` | `DATASHEET` (`335Le = 0.220 kg ± 3 g` + `0.04 kg` bracket) |
| `SEN-TOP` | 4G antenna, E-stop, occupancy sensors | `0.45` | `-180.0` | `0.0` | `1080.0` | `ESTIMATE` |
| **Subtotal** | **Dry Base & Shared Systems (excl. Arm & Liquid)** | **`58.16 kg`** | — | — | — | — |

### B. Six-Joint, 6-DOF Articulated Robotic Arm (`V2` — Shoulder at `(X = +135, Y = 0, Z = 960) mm`)
> **Unverified Kinematic Notice:** Exact joint order, axis orientations, actuator-to-joint mapping, link lengths, and joint limits remain **unverified** and pending CAD freeze. The conceptual placeholder (`J1/J2 = 2×RS04`, `J3/J4 = 2×RS03`, `J5/J6 = 2×RS02`, `L1 = 350 mm`, `L2 = 320 mm`, `L3 = 120 mm`) is used solely to bound arm mass distribution and reach/CG effects.

| ID | Component | Mass `m_i` (`kg`) | Stowed `(x, y, z) mm` | Basis / Source Tag |
| :-: | :--- | :---: | :---: | :--- |
| `ARM-J1` | `RS04` proximal actuator #1 + turret housing | `1.87` | `(135.0, 0.0, 935.0)` | `DATASHEET` (`RS04 = 1.42 kg` + `0.45 kg` housing est.) |
| `ARM-J2` | `RS04` proximal actuator #2 + shoulder bracket | `1.72` | `(135.0, 0.0, 960.0)` | `DATASHEET` (`RS04 = 1.42 kg` + `0.30 kg` bracket est.) |
| `ARM-L1` | Upper arm structural link + harness | `1.10` | `(110.7, 0.0, 786.7)` | `ESTIMATE` |
| `ARM-J3` | `RS03` mid actuator #1 + elbow housing | `1.14` | `(86.3, 0.0, 613.4)` | `DATASHEET` (`RS03 = 0.89 kg` + `0.25 kg` housing est.) |
| `ARM-J4` | `RS03` mid actuator #2 + forearm housing | `1.09` | `(135.4, 0.0, 714.1)` | `DATASHEET` (`RS03 = 0.89 kg` + `0.20 kg` housing est.) |
| `ARM-L2` | Forearm structural link + tubing | `0.85` | `(170.5, 0.0, 786.0)` | `ESTIMATE` |
| `ARM-J56` | `2 × RS02` distal wrist actuators + yoke | `1.33` | `(226.6, 0.0, 901.0)` | `DATASHEET` (`RS02 IP67 = 0.49 kg × 2` + `0.35 kg` yoke est.) |
| `ARM-EE` | Arm `Orbbec 335Le` + shutter + coupler + brush | `0.92` | `(226.6, 0.0, 817.0)` | `DATASHEET` (`335Le = 0.22 kg`) + `0.70 kg` shutter/tool est. |
| **Subtotal** | **Complete V2 6-Joint Articulated Arm** | **`10.02 kg`** | — | — |

### C. Lower Chemical Payloads (`16.00 L` Full at `1.0 kg/L` Preliminary Water-Density Proxy)
| Tank | Chemical | Full Mass (`kg`) | `x_i` (`mm`) | `y_i` (`mm`) | `z_i` (`mm`) | Side |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: |
| `T1` | Neutral Detergent (`6 L`) | `6.00` | `-82.5` | `+104.5` | `377.5` | Left (`+Y`) |
| `T3` | Acid Descaler (`2 L`) | `2.00` | `+92.5` | `+97.0` | `312.5` | Left (`+Y`) |
| `T2` | HOCl Disinfectant (`7 L`) | `7.00` | `-90.0` | `-104.5` | `380.0` | Right (`-Y`) |
| `T4` | Glass Cleaner (`1 L`) | `1.00` | `+90.0` | `-92.0` | `295.0` | Right (`-Y`) |
| **Subtotal** | **Full Liquid Load (`16 L`)** | **`16.00 kg`** | **`-53.12`** | **`-0.16`** | **`365.31`** | **Balanced (`8 kg` L / `8 kg` R)** |

**Summary Masses:**
- **Total Dry Weight (`0 L` tanks, with 6-DOF Arm):** **`68.18 kg`**
- **Total Wet Weight (`16 L` full, with 6-DOF Arm):** **`84.18 kg`**

---

## 2. Two-Swerve-Pod Support Polygon Design Decision

> **Mandatory Stability Rule:** Two swerve wheel pods alone form only a 1D contact line and **cannot stand statically**. Four passive corner swivel castors (`Ø 50–60 mm` at `(±275, ±155) mm`) are paired with the two spring-loaded swerve pods (`(-35, ±135) mm`, carrying `~65–70%` preload for wet-tile traction) to create a **`550 × 310 mm` rectangular support polygon** (`X ∈ [-275, +275]`, `Y ∈ [-155, +155]`).

---

## 3. Reproducible CG & Stability Calculations Across 16 Operating Conditions

Governing equations:
$$\text{CG}_x = \frac{\sum m_i x_i}{\sum m_i}, \quad \text{CG}_y = \frac{\sum m_i y_i}{\sum m_i}, \quad \text{CG}_z = \frac{\sum m_i z_i}{\sum m_i}$$
$$N = M g - F_z, \qquad \text{ZMP}_x = \frac{M g \,\text{CG}_x - M a_x \,\text{CG}_z + p_z F_x - p_x F_z}{N}, \qquad \text{ZMP}_y = \frac{M g \,\text{CG}_y - M a_y \,\text{CG}_z - p_y F_z + p_z F_y}{N}$$
$$\text{Margin} = \min(275 - \text{ZMP}_x,\; \text{ZMP}_x + 275,\; 155 - \text{ZMP}_y,\; \text{ZMP}_y + 155), \qquad \theta_{\text{tilt}} = \arctan\!\left(\frac{\text{Margin}}{\text{CG}_z}\right)$$

| # | Operating Condition | Mass (`kg`) | `CGx` (`mm`) | `CGy` (`mm`) | `CGz` (`mm`) | `ZMPx` (`mm`) | `ZMPy` (`mm`) | Min Margin (`mm`) | Static Tilt (`°`) | F/R Split (`%`) | L/R Split (`%`) |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **All Tanks Full (`16 L`) + Arm Stowed** | `84.18` | `-13.2` | `0.0` | `371.0` | `-13.2` | `0.0` | `155.0` | `22.7°` | `47.6 / 52.4` | `50.0 / 50.0` |
| **2** | **All Tanks Empty (`0 L`) + Arm Stowed** | `68.18` | `-3.8` | `0.0` | `372.3` | `-3.8` | `0.0` | `155.0` | `22.6°` | `49.3 / 50.7` | `50.0 / 50.0` |
| **3** | **Only `T2` (`7 L` HOCl) Full + Stowed** | `75.18` | `-11.9` | `-9.7` | `373.0` | `-11.9` | `-9.7` | `145.3` | `21.3°` | `47.8 / 52.2` | `46.9 / 53.1` |
| **4** | **Only `T1` (`6 L` Det) Full + Stowed** | `74.18` | `-10.2` | `+8.5` | `372.7` | `-10.2` | `+8.5` | `146.5` | `21.5°` | `48.1 / 51.9` | `52.7 / 47.3` |
| **5** | **Uneven (`T1=0.5, T2=6.5, T3=2, T4=1 L`)** | `78.18` | `-7.8` | `-6.7` | `370.4` | `-7.8` | `-6.7` | `148.3` | `21.8°` | `48.6 / 51.4` | `47.8 / 52.2` |
| **6** | **Full + Arm Fwd Mid (`Fixture Clean`)** | `84.18` | `+18.3` | `0.0` | `370.7` | `+18.3` | `0.0` | `155.0` | `22.7°` | `53.3 / 46.7` | `50.0 / 50.0` |
| **7** | **Full + Arm Fwd Max Reach (`X=925 mm`)** | `84.18` | `+22.3` | `0.0` | `385.4` | `+22.3` | `0.0` | `155.0` | `21.9°` | `54.0 / 46.0` | `50.0 / 50.0` |
| **8** | **Empty + Arm Fwd Max Reach** | `68.18` | `+40.0` | `0.0` | `390.1` | `+40.0` | `0.0` | `155.0` | `21.7°` | `57.3 / 42.7` | `50.0 / 50.0` |
| **9** | **Full + Arm Sideways Max (`-Y = -790 mm`)** | `84.18` | `-15.0` | `-37.3` | `385.4` | `-15.0` | `-37.3` | `117.7` | `17.0°` | `47.3 / 52.7` | `38.0 / 62.0` |
| **10** | **Empty + Arm Sideways Max (`-Y = -790 mm`)** | `68.18` | `-6.1` | `-46.1` | `390.1` | `-6.1` | `-46.1` | `108.9` | `15.6°` | `48.9 / 51.1` | `35.1 / 64.9` |
| **11** | **Full + High Mirror (`Z=1407`) + `25 N` Push** | `84.18` | `+10.2` | `0.0` | `411.4` | `-32.3` | `0.0` | `155.0` | `20.6°` | `44.1 / 55.9` | `50.0 / 50.0` |
| **12** | **Empty + Side Max (`-Y`) + `25 N` Lateral Drag** | `68.18` | `-6.1` | `-46.1` | `390.1` | `-6.1` | **`-81.9`** | **`73.1`** | **`10.6°`** | `48.9 / 51.1` | `23.6 / 76.4` |
| **13** | **Full + Fwd Mid + `30 N` Down Scrub Force** | `84.18` | `+18.3` | `0.0` | `370.7` | `-11.0` | `0.0` | `155.0` | `22.7°` | `48.0 / 52.0` | `50.0 / 50.0` |
| **14** | **Full + Stowed + Floor Scrub Drag (`-40 N @ Z=30`)** | `84.18` | `-13.2` | `0.0` | `371.0` | `-14.7` | `0.0` | `155.0` | `22.7°` | `47.3 / 52.7` | `50.0 / 50.0` |
| **15** | **Full + Stowed + Crab Stop (`ay = 1.5 m/s²`)** | `84.18` | `-13.2` | `0.0` | `371.0` | `-13.2` | `-56.8` | `98.2` | `14.8°` | `47.6 / 52.4` | `31.7 / 68.3` |
| **16** | **Empty + Stowed + Crab Stop (`ay = 1.5 m/s²`)** | `68.18` | `-3.8` | `0.0` | `372.3` | `-3.8` | `-56.9` | `98.1` | `14.8°` | `49.3 / 50.7` | `31.6 / 68.4` |

---

## 4. Stability & Dynamic Interlock Conclusions

1. **Near-Invariant Liquid CG:** Lowering the 4 chemical tanks into `Z = 235..485 mm` puts the `16 kg` liquid CG at `(-53.1, -0.2, 365.3) mm`, so going from **Full (`84.18 kg`) to Empty (`68.18 kg`)** shifts `CGz` by only **`1.3 mm`** (`371.0 → 372.3 mm`) and `CGx` by `9.4 mm`.
2. **Wastewater Cartridge Effect:** Adding `+2.5 kg` recovered water inside the lower-front drawer (`X = +132.5, Z = 185 mm`) pulls `CGz` down slightly further (`~365.7 mm`) and moves `CGx` by `+4.2 mm`—beneficial for stability.
3. **Governing Tipping Envelope:** Lateral tipping (`±155 mm` castor track) remains tighter than longitudinal tipping (`±275 mm` wheelbase). Worst-case `Case 12` (`Empty + Side Max + 25 N lateral pull`) retains `73.1 mm` margin (`10.6°` tilt).
4. **Control Interlocks Required:**
   - Lock wheel/swerve drive velocity (`v = 0`) whenever the 6-DOF arm leaves its stowed envelope.
   - Cap lateral crab acceleration/braking at `≤ 1.5 m/s²` (`≥ 98 mm` lateral margin).
   - Prefer base rotation/crabbing to face fixtures within `±30°` of `+X` rather than full `90°` sideways scrubbing.
