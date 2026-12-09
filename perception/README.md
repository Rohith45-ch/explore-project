# Computer Vision & Surface Profiling (`perception/`)

**Status:** Phase 2–3 Architecture & Interface Baseline (model weights pending compute/sensor hardware selection)

## Scope

1. **Sanitary Ware Instance Segmentation:** Detects toilets, seats/lids, urinals, vanity counters, basins, mirrors, glass partitions, stall doors, and floor debris.
2. **Reflective & Transparent Surface Handling:** Applies specular confidence filtering and planar normal estimation for mirrors, glass partitions, and glossy wet porcelain so missing/noisy depth readings do not distort arm contact planning.
3. **Multi-Spectral Cleanliness Inspection:** Evaluates pre-clean vs. post-clean residue scores (`0.0` clean to `1.0` soiled) to trigger re-scrub loops when thresholds are not met.

## Files

- [`config/pipeline_config.yaml`](config/pipeline_config.yaml): Fixture classes, hygienic tool routing, specular handling flags, and cleanliness thresholds.
- [`sh_wr1_perception/pipeline.py`](sh_wr1_perception/pipeline.py): Core data structures, specular depth confidence gating, and fixture-to-tool routing logic.
