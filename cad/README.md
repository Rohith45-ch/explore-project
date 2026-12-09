# CAD Reference: SH-WR1M Monolith

> **Status:** Spatial, geometric, and functional benchmark only — not a verified, production-ready manufacturing release.

## Baseline Envelope & Packaging

- **Overall Envelope:** `620 mm (Width) × 430 mm (Depth) × 980 mm (Height)`
- **Target Doorway Constraint:** Standard `600 mm` commercial partition doorways and compact stall cubicles
  *(Note: See [Phase 1 Operational Requirements](../docs/phase-1/operational-requirements.md) and the Phase 3 geometric doorway check regarding `620 mm` width vs `600 mm` doorways — forward entry requires width reduction below `600 mm` in CAD rev 2, or `90°` sideways/depth-aligned traversal using the `430 mm` dimension.)*
- **Kinematic Chain:** Integrated Z-axis Lift Carriage (`Pocket Slide`) + 5-DOF articulated arm:
  - `J1` Shoulder Yaw
  - `J2` Shoulder Pitch
  - `J3` Elbow Pitch
  - `J4` Wrist Roll
  - `J5` Wrist Pitch
- **Floor Cleaning Deck & Base:**
  - Low-profile active scrub assembly ahead of drive wheels
  - Rear squeegee lift mechanism + suction pickup channel
  - Peripheral edge-cleaning brush
  - Differential drive wheels + high-load castors for zero-radius turning
- **Subsystem Bays:**
  - Modular splash-sealed chassis shell with quick-release service latches
  - Fluid storage bay (clean solution, chemical disinfectant, recovery wet tanks)
  - Sealed electronics & compute core
  - Dedicated tool docking retention sockets for automated end-effector exchange

## Simulation & Analytical Reference Layers

The CAD reference tracks four analytical inspection layers mirrored in `sim/`:

1. **Sensory Coverage:** `360°` LiDAR FOV overlays highlighting blind spots around fixture footprints.
2. **Stability Verification:** CoG vector projection across dynamic support polygons under acceleration and varying tank volumes.
3. **Kinematic Guarding:** Arm reach envelope projections and digital self-collision envelopes relative to the chassis.
4. **Structural Inspection:** Layer-separated explosion states for assembly sequencing and wiring harness routing.

*Place STEP/IGES/SolidWorks/Fusion export packages or lightweight mesh STL/DAE exports for simulation inside `cad/` subdirectories when exported from CAD.*
