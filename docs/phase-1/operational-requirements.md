# Phase 1: Operational Requirements Definition (`SH-WR1`)

**Phase Status:** Draft — Requirements Freeze Pending Team Sign-Off  
**Reference CAD Baseline:** `SH-WR1M` Monolith (`620 mm W × 430 mm D × 980 mm H`)

---

## 1. Target Facility & Environment Constraints

| Requirement ID | Parameter | Baseline / Target Value | Source / Verification Status |
| --- | --- | --- | --- |
| `REQ-ENV-01` | Target Environments | Commercial & institutional multi-stall washrooms | Reference Doc §1 |
| `REQ-ENV-02` | Standard Partition Doorway Width | `600 mm` clear opening | Reference Doc §3.1 |
| `REQ-ENV-03` | Chassis Overall Footprint | `620 mm (W) × 430 mm (D) × 980 mm (H)` | Reference Doc §3.1 (`SH-WR1M`) |
| `REQ-ENV-04` | Doorway Traversal Clearance | Minimum `≥ 40 mm` total lateral margin (`≥ 20 mm/side`) | Design target (TBD freeze) |
| `REQ-ENV-05` | Minimum Stall Interior Width | `TBD` (typical commercial range `850–915 mm`) | Phase 1 facility audit required |
| `REQ-ENV-06` | Door Threshold Step / Transition | `TBD` (target climb/traverse `≤ 12–15 mm` transition strip) | Phase 1 facility audit required |
| `REQ-ENV-07` | Surface Typologies | Porcelain (matte/gloss), stainless steel, mirror/glass, ceramic tile, grout | Reference Doc §3.2, §4, §5 |

### Critical Geometric Alert: `620 mm` Width vs. `600 mm` Partition Doorway

The `SH-WR1M` Monolith reference dimensions are **`620 mm (Width) × 430 mm (Depth) × 980 mm (Height)`**, while the target partition doorway opening is **`600 mm`**:

- **Broadside / Width-Aligned Entry (`620 mm`):** Exceeds a `600 mm` doorway by `20 mm` (`-20 mm` interference). **Not passable** facing forward if the `620 mm` axis is perpendicular to the forward drive vector.
- **Depth-Aligned / Narrow-Axis Entry (`430 mm`):** Leaves `170 mm` total clearance (`85 mm` per side) through a `600 mm` doorway.
- **Phase 1 Action Item:** Before freezing Prototype v1 chassis dimensions, mechanical & robotics leads must confirm **either**:
  1. The narrow `430 mm` axis is aligned with the primary forward locomotion direction (or the robot executes a `90°` zero-radius turn before doorway entry), **or**
  2. Chassis width is narrowed to `≤ 560 mm` in CAD Rev 2.

*(This check is codified as an automated assertion in `sim/sh_wr1_sim/stability.py`.)*

---

## 2. Target Fixture Envelopes & Kinematic Reach

| Requirement ID | Fixture / Zone | Typical Elevation Envelope | Required Subsystem |
| --- | --- | --- | --- |
| `REQ-FIX-01` | Floor perimeter, wall junctions, corners | `0 mm` (floor plane) | Active scrub deck, rear squeegee + suction, peripheral edge brush |
| `REQ-FIX-02` | Floor-mounted toilets (seat, rim, deep bowl) | `~350–450 mm` rim; bowl interior down to `~150 mm` | Z-lift lowered + `J1–J5` + Nylon/Silicone Profiled Brush + 2-finger utility gripper |
| `REQ-FIX-03` | Urinals (vertical porcelain, lip, trap area) | `~450–950 mm` | Z-lift mid + `J1–J5` + High-RPM Rotary Scrubber + fluid conduit |
| `REQ-FIX-04` | Vanity counters & basins | `~800–900 mm` | Z-lift elevated + `J1–J5` + Combination Squeegee & Microfiber Wiper |
| `REQ-FIX-05` | Mirrors & glass partitions | `~950–1700 mm` | Z-lift full stroke + `J1–J5` + Combination Squeegee & Microfiber Wiper |
| `REQ-FIX-06` | Unlatched stall doors & debris clearance | `~0–1100 mm` | Rigid 2-finger utility hook / parallel clamp |

---

## 3. Operational Cycle & Fluid Autonomy Targets (Phase 1 Baseline Placeholders)

> **Note:** Numeric timing and flow budgets below are **initial Phase 1 design targets** to guide Phase 2 sizing and Phase 3 simulations; validate against facility trials before Prototype v1 freeze.

| Requirement ID | Metric | Target Range (Design Baseline) | Notes |
| --- | --- | --- | --- |
| `REQ-CYC-01` | Per-stall cleaning time budget | `TBD` (target `≤ 5–8 min/stall`) | Includes floor scrub/recovery + fixture sanitation |
| `REQ-CYC-02` | Automated tool exchange cycle | `TBD` (target `≤ 15 s` per dock/undock) | Cross-contamination prevention between toilet vs. vanity tools |
| `REQ-CYC-03` | Fluid bay autonomy | `TBD` (clean solution, chemical disinfectant, wet recovery tanks) | Must preserve dynamic CoG tipping margin across 0%–100% fill states |
| `REQ-ENV-08` | Ingress Protection (IP Rating) | Wrist & exposed lower deck `≥ IP65/IP67`; sealed electronics bay `≥ IP65` | Washdown & chemical mist resistance |
| `REQ-SAF-01` | Wet-floor traction & dynamic stability | Positive tipping margin across all tank fill states + max acceleration + max arm extension | Verified in Phase 3 CoG/ZMP simulation |
