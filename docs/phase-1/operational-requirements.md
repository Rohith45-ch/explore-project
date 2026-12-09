# Phase 1: Operational Requirements Definition (`SH-WR1`)

**Phase Status:** Synchronized with `SH-WR1M` Interactive CAD Reference (`620 mm L × 430 mm W × 980 mm H`)

---

## 1. Target Facility & Environment Constraints

| Requirement ID | Parameter | Baseline / Target Value | Source / Verification Status |
| --- | --- | --- | --- |
| `REQ-ENV-01` | Target Environments | Commercial & institutional multi-stall washrooms | Reference Doc §1 |
| `REQ-ENV-02` | Standard Partition Doorway Width | `600 mm` clear opening | Reference Doc §3.1, `META.door_width_mm` |
| `REQ-ENV-03` | Chassis Overall Envelope | `620 mm (Length, X) × 430 mm (Width, Y) × 980 mm (Height, Z)` | Verified in `ZERO_GLB_B64` (`FRM-02_BUMPER` & beacon) |
| `REQ-ENV-04` | Doorway Traversal Clearance | `85.0 mm` per side (`430 mm` chassis width inside `600 mm` door when edge brushes stow to `Y = 125 mm`) | Passes (`≥ 80 mm/side` buffer) |
| `REQ-ENV-05` | Minimum Stall Interior Width | `TBD` (typical commercial range `850–915 mm`) | Phase 1 facility audit required |
| `REQ-ENV-06` | Door Threshold Step / Transition | `20 mm` threshold climb evaluated (`1.67×` wet traction margin at `96.11 kg` dry) | CAD Studio physics check (`0.40` friction coeff) |
| `REQ-ENV-07` | Surface Typologies | Porcelain (matte/gloss), stainless steel, mirror/glass, ceramic tile, grout | Reference Doc §3.2, §4, §5 |

### Orientation Resolution (`620 mm × 430 mm × 980 mm` vs. `600 mm` Doorway)

- Earlier text documentation phrased the footprint as `620 mm (Width) × 430 mm (Depth)`.
- Inspection of the actual `SH-WR1M` 3D mesh (`ZERO_GLB_B64`) and `META.body_width_mm` confirms **`430 mm` is the lateral width** and **`620 mm` is the front-to-back length** along the primary drive direction (`+X`).
- With dual edge sweeper brushes (`FLR-03`) stowed inward (`Y = 125 mm`), total lateral width stays `430.0 mm`, yielding **`85.0 mm/side`** clearance through a `600 mm` partition doorway. Extending edge brushes to working width (`Y = 165 mm`, `88 mm` radius → `506 mm` span) still clears `600 mm` with `47.0 mm/side` margin.

---

## 2. Target Fixture Envelopes & Kinematic Reach (CAD vs. BOM Stroke Comparison)

| Requirement ID | Fixture / Zone | Typical Elevation | CAD Studio Stroke (`305 mm` Lift + `220 mm` Slide) | BOM Spec Stroke (`900 mm` Lift + `600 mm` Slide) |
| --- | --- | --- | --- | --- |
| `REQ-FIX-01` | Floor scrub & rear recovery | `0 mm` (floor plane) | Covered (`FLR-01` 300 mm disc, `FLR-03` edge, `FLR-04` 450 mm V-squeegee) | Covered |
| `REQ-FIX-02` | Floor-mounted toilets (bowl & rim) | `~220–420 mm` | Reachable (`≤ 0.4 mm` error, `> 39 mm` chassis clearance) | Reachable |
| `REQ-FIX-03` | Urinals (vertical porcelain) | `~450–950 mm` | Reachable (`780 mm` zone `0.34 mm` err; tight pocket roof clearance) | Reachable with higher lift clearance |
| `REQ-FIX-04` | Vanity counters & basins | `~800–900 mm` | Reachable (`880 mm` target requires slide-out before pitch-up to clear pocket roof) | Reachable cleanly |
| `REQ-FIX-05` | Mirrors & glass partitions | `~950–1700 mm` | **Capped at `~1.39 m` max tip height** (cannot reach `1.55 m+` high mirror) | **Reachable up to `~1.99 m`** |

---

## 3. Operational Cycle & Fluid Autonomy Baseline

- **Onboard Tanks (CAD Studio):** `WAT-01` `10 L` Clean Water + `WAT-02` `12 L` Recovery Dirty Water (`+22 L` working payload) + `EXC-02` `1.5 L` Descaler + `WAT-05` `1.5 L` Disinfectant (`EO/HOCl`).
- **Mass & Stability Envelope:** `96.11 kg` dry (`118.11 kg` wet with `+22 L`); static stowed tipping margin `138.0 mm` (`24.8°`) dry / `132.5 mm` (`21.4°`) wet.
- **Ingress Protection:** Wrist silicone bellows (`EXC-05`), sealed electronics attic bay (`≥ IP65`), and Vortex self-wash basin (`EXC-10`) at starboard front pocket (`[250.2, -142.0, 304.3] mm`).
