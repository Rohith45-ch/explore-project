# REV 3.0 – Physical Layout Blueprints & Conceptual Drawings

> **Scope:** Integrated Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0 (`640 × 430 × 1120 mm`, ONE Integrated Machine)  
> **Vertical Intent:** **Upper Section** (6-Joint, 6-DOF Articulated Arm @ `960 mm`) → **Middle Section** (Structure, Fluidics, Pods & Protected Board 2) → **Lower Internal Section** (`48 V 30 Ah` Battery & 4 Isolated Tanks) → **Lowermost Section** (4-Brush Floor Scrubber)  
> **Interactive Companion Viewer:** [REV3_PHYSICAL_LAYOUT.html](file:///home/rishiraj/Chitti%20Robo/REV3_PHYSICAL_LAYOUT.html) (legacy [sh_wr1_interactive_cad.html](file:///home/rishiraj/Chitti%20Robo/sh_wr1_interactive_cad.html) is **not** used).

---

## 1. Front View (Arm Above, Scrubber Below — Looking `+X → -X`, `430 × 1120 mm`)

```text
           |<--------- 430 mm (Y = +215 to -215) --------->|      [600 mm Door: 85 mm/side]
    Z (mm)
    1120   +-----------------------------------------------+
    1065   |          [ Base Orbbec 335Le (124x29) ]       |  UPPER SECTION (Z=620..1120)
     960   |-----------------(J1/J2 RS04)------------------|  <-- 6-DOF Arm Shoulder @ 960 mm
     901   |                 [J5/J6 2xRS02]                |
     781   |                 [335Le + Tool]                |  <-- Stowed Arm Inside Front Bay
     675   |   [ Protected Board 2 Attic (Behind Mast) ]   |  MIDDLE SECTION (Z=495..850)
     615   |  +-------------+-------------+-------------+  |      (X=-225..-20)
     495   |  |  Pod 1 (L)  |  Pod 2 (C)  |  Pod 3 (R)  |  |  <-- 3 Colour-Coded Pods
     485   |  +-------------------+ | +-----------------+  |  LOWER INTERNAL (Z=85..485)
           |  | T1 Det (6L) +     | | | T2 HOCl (7L) +  |  |      44 mm Central Drip Spine
     235   |  | T3 Acid (2L)      | | | T4 Glass (1L)   |  |      (8 L Left / 8 L Right)
     145   |  +-----[ Wastewater Roller + Drawer ]------+  |  <-- Z=145..225
     135   |  [C-FL]  [ 4-Brush Floor Scrubber ]   [C-FR]  |  BOTTOM SECTION (Z=0..135)
       0   +==[O]=======[====][====][====][====]======[O]==+  <-- Floor Contact Interface
```

---

## 2. Side View (Vertical Separation — Looking `-Y → +Y`, `640 × 1120 mm`)

```text
    Z (mm)  REAR (-320)                                            FRONT (+320)
    1120    +-------------------------------------------------------+
    1065    | [4G Ant]                          [Base 335Le 215..295]|  UPPER
     960    |                    +-------------------+ (J1/J2 RS04) |<-- Shoulder @ X=+135, Z=960
     901    |    +---------------+                   |   /    \     |
     781    |    | BOARD 2 ATTIC |   Structural      |  L1    [J5]  |<-- Stowed Arm (X=45..285)
     675    |    | Orin+STM32+4G |   Mast            |  |     [EE]  |    (Tip Z=781, J3 Z=613)
     595    |    +---------------+                   | [J3]         |  MIDDLE
     495    |    | PowerDist | Pumps/Valves (L&R)    | +---------+  |
     485    |    +-----------+-----------------------+ | 3 Pods  |  |<-- Pods X=170..295, Z=495..615
            |    | T2 HOCl (7L)        | T4 Glass    | +---------+  |  LOWER INTERNAL
     235    |    | (X=-205..+25)       | (1L +45..135)--------------+
     145    |  +-------------------+   [Wastewater Drawer 145..225] |
      85    |  | 48V 30Ah Battery  |   +----------------------------+  BOTTOM
       0    +==[C-R]===[Swerve -35]====[===4-Brush Scrubber===]==[C-F]+
              -275      -35   (+25)   (+40)                 (+225) +275  X (mm)
                         |<--- 15mm -->|                     |<-14mm->|
```

---

## 3. Top View (Tank & Battery Distribution + Support Polygon, `640 × 430 mm`)

```text
                        LEFT (+Y = +215 mm)
        -320      -275    -205   -35  +25  +40   +145  +225 +275  +320 (X mm)
    +215 +----------------------------------------------------------+
         |         (RL)                                       (FL)  |
    +187 |        +-----+  +-----------+  +----+  +---------+       |
         |        |     |  | T1 Det    |  | T3 |  |         |       |
    +135 |  REAR  | BAT |  | (6 L)     |  |Acid|  | 4-BRUSH |       |
         |  (-X)  | 48V |  +-----------+  |2 L |  |SCRUBBER | FRONT |
       0 |        |30Ah |== CENTRAL SPINE (44 mm) | (330mm) | (+X)  |
         |        |     |  +-----------+  +----+  |  DECK   |       |
    -135 |        |     |  | T2 HOCl   |  | T4 |  |         |       |
    -187 |        +-----+  | (7 L)     |  |Glss|  +---------+       |
         |         (RR)    +-----------+  +----+              (FR)  |
    -215 +----------------------------------------------------------+
                    ^        ^             ^        ^          ^
              Castors(-275) Swerve(-35)  T3/T4   Scrub(40..225) Castors(+275)
              Support Polygon: 550 x 310 mm Rectangle (Corners ±275, ±155)
```

---

## 4. Isometric Integrated Robot Concept

```text
                      +-----------------------------------+
                     /  [4G/E-Stop]        [Base 335Le]  /|
                    /       [Board 2 Attic Z=675..830]  / |
                   +-----------------------------------+  |
                   |            (J1/J2 RS04 @ Z=960)   |  | <-- UPPER: 6-DOF Articulated Arm
                   |               /      \            |  |     (Stowed Z=620..990)
                   |             [J3]    [J5+Tool]     |  |
                   |          +--------------------+   |  | <-- MIDDLE: Pumps + 3 Colour Pods
                   |          |   3 Colour Pods    |   |  |     (Z=495..615)
                   |          +--------------------+   |  |
                   |  [T1 6L | Spine | T2 7L]          | /  <-- LOWER: 4 Tanks (Z=235..485)
                   |  [48V Battery] [Wastewater Tray]  |/       + Battery (Z=85..265)
                   +--[O]-------[Swerve]----[4-Brush]-[O]+  <-- BOTTOM: Scrubber (Z=0..135)
```

---

## 5. Vertical Section Showing All Component Heights (`Z = 0 .. 1120 mm`)

| Vertical Band | Elevation `Z` (`mm`) | Subsystems Occupying Band | Vertical Separation / Barrier |
| :--- | :---: | :--- | :--- |
| **Upper Crown** | `1035 .. 1120` | Base `Orbbec 335Le` (`1035..1095`), 4G antenna / E-stop (`1080`) | Above shoulder turret swing |
| **Upper Arm Mount** | `895 .. 1020` | 6-DOF Arm shoulder (`J1/J2 RS04` centered at **`Z = 960 mm`**) | Bolted onto upper structural crown |
| **Upper Stowed Arm** | `620 .. 960` | Conceptual `L1/J3/J4/L2/J5/J6/335Le/Tool` stowed (`X = 45..285`) | `128 mm` clear above highest tank; behind/above pods |
| **Middle Electronics** | `675 .. 830` | **Board 2** (`Jetson Orin Nano + STM32 + 4G`) inside IP65 attic | Rear bay (`X = -225..-20`), sealed above fluidics |
| **Middle Power/Fluidics** | `495 .. 665` | Power dist. (`595..665`), Left/Right pumps (`495..585`), 3 Pods (`495..615`) | Drip tray isolates pods & manifolds from tanks |
| **Lower Chemical Bay** | `235 .. 485` | `T1` (`275..480`), `T2` (`275..485`), `T3` (`235..390`), `T4` (`235..355`) | `44 mm` central spine + sloped drip pan (`Z = 270`) |
| **Lower Battery/Waste** | `85 .. 265` | `48 V, 30 Ah` battery (`85..265`), Wastewater drawer (`145..225`) | Battery waterproof tray above rear castors |
| **Bottom Cleaning/Drive** | `0 .. 165` | 4-Brush Floor Scrubber (`0..135`), Swerve pods (`0..165`), Castors (`0..75`) | `+22 mm` scrub lift; `14–15 mm` radial wheel gaps |

---

## 6. Centre-of-Gravity & Support-Polygon Illustration

```text
    Top-Down Support Polygon (550 x 310 mm Rectangle):
    Y (mm)
    +155  [C-RL]-----------------------------------------[C-FL]
            |      . (SideMax-Full -37.3)                   |
       0    |---*(Full -13.2)--(Empty -3.8)--(FwdMax +40.0)-|--> +X
            |          . (SideMax-Empty -46.1)              |
    -155  [C-RR]-------x (Worst Case 12: -81.9 -> 73.1 mm)-[C-FR]
          -275         0                                +275  X (mm)
```

- **Full (`16 L`, `84.18 kg`):** `CG = (-13.2, 0.0, 371.0) mm` (`155.0 mm` margin, `22.7°` tilt).
- **Empty (`0 L`, `68.18 kg`):** `CG = (-3.8, 0.0, 372.3) mm` (`155.0 mm` margin, `22.6°` tilt).
- **Worst Static+Force (`Empty + Sideways Max + 25 N lateral drag`):** `ZMP = (-6.1, -81.9) mm` (`73.1 mm` margin, `10.6°` tilt).

---

## 7. Arm Movement, Collision-Clearance & Scrubber-Wheel Clearance Summary

- **Arm Clearance (`6-DOF @ Z = 960 mm`):** Stowed envelope stays strictly inside `Z = 620..990 mm`, `X = 45..285 mm`—`93 mm` behind the front bumper (`+320`), `135 mm` above the tanks (`Z ≤ 485`), clear of the front pods (`X ≥ 170, Z ≤ 615`), and clear of the head `335Le` (`Z ≥ 1035`). Note: exact joint order, axis orientation, link lengths, and limits are **unverified** placeholders pending CAD freeze.
- **Scrubber-Wheel Clearance (`Bottom Z = 0..135 mm`):** Swerve pod swing (`X ∈ [-95, +25]`) clears scrubber (`X ≥ +40`) by **`15 mm`**; front swivel castors (`X ∈ [+239, +311]`) clear scrubber (`X ≤ +225`) by **`14 mm`** at all `360°` wheel orientations. Lift stage provides **`+22 mm`** transit ground clearance over `20 mm` thresholds.
- **Service & Refill Access:** Gull-wing Left (`T1/T3`) & Right (`T2/T4`) side refill doors (`Z = 235..495`), front lower pull-out wastewater drawer (`Z = 145..225`), lift-skirt front access for the 4 floor brushes (`Z = 0..135`), rear slide-out `48 V` battery door (`Z = 85..265`), and rear-top gasketed hatch for Board 2 (`Z = 675..830`).
