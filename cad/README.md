# CAD Reference: SH-WR1M Monolith

> **Status:** Digital spatial & packaging prototype (`sh_wr1_interactive_cad (1).html`), **not yet a verified manufacturing release**. See the full illustrated audit in [SH-WR1M CAD & Engineering Audit Report](../docs/reports/sh-wr1m-cad-and-design-audit.md).

## Verified 3D Geometry (`ZERO_GLB_B64`, 133 Components)

- **Overall Envelope:** `620 mm (Length, X) × 430 mm (Width, Y) × 980 mm (Height, Z)`
- **Doorway Clearance:** `430.0 mm` lateral width passes `600 mm` partition doorways straight-on with `85.0 mm/side` buffer (`FLR-03` stowed at `Y = 125 mm`).
- **Starboard-Pocket 7-DOF Manipulator (`Y = -142 mm`):**
  - `LFT-01` Vertical Lift Carriage (`0–305 mm` CAD stroke; BOM specs `900 mm`)
  - `LFT-02` Telescopic Pocket Slide (`0–220 mm` CAD stroke; BOM specs `600 mm` 3-stage)
  - `J1` Yaw (`±120°`), `J2` Pitch (`-30°..95°`, `325 mm` upper arm + `ARM-03` gas spring), `J3` Elbow Pitch (`-156°..75°`, `285 mm` forearm), `J4` Wrist Roll (`±180°`), `J5` Wrist Pitch (`-110°..35°`, `85 mm` brush tip)
- **Mobility, Floor Deck & Sensing:**
  - Differential drive (`DRV-01`/`DRV-02`/`DRV-03`, `364 mm` track) + 4 swivel castors (`DRV-04`) defining a 6-point support polygon
  - `300 mm` active scrub disc (`FLR-01`), dual `180 mm` edge sweepers (`FLR-03`), `450 mm` curved V-squeegee (`FLR-04`) + vacuum cyclone (`FLR-05`)
  - Dual diagonal `FL` & `RR` corner LiDARs (`SEN-02`, `Z = 180 mm`) + head/wrist RGB-D (`CAM-01`/`CAM-02`) + 24 GHz mmWave (`SEN-03`)
- **Native B-Rep Source:** External multi-part STEP path referenced in the CAD Studio (`/home/siva/Downloads/Sanatizing_Bot/sh_wr1_v2_detailed.step`) is not stored in this repository.
