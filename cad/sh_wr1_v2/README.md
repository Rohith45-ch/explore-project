# SH-WR1 V2 Hybrid — 3D CAD Assembly & Interactive Studio

> **Status:** Exploratory 3D CAD prototype for **SH-WR1 V2 Hybrid** (based on [sh-wr1-hybrid-robot-research.md](../../docs/research/sh-wr1-hybrid-robot-research.md)) — ready for team review before generating downstream 3D visualizations/renders.

## Quick Launch (Offline 3D AutoCAD Viewer)

Open [`sh_wr1_v2_autocad_3d_viewer.html`](sh_wr1_v2_autocad_3d_viewer.html) directly in any browser (`file://` double-click or local HTTP server):

```bash
xdg-open cad/sh_wr1_v2/sh_wr1_v2_autocad_3d_viewer.html
# OR serve locally:
python3 -m http.server 8775 --bind 127.0.0.1 --directory cad/sh_wr1_v2
```

## Included Files (`160` Parts • `12` CAD Layers • `660 × 460 × 1,050 mm`)

| File | Description |
| :--- | :--- |
| [`sh_wr1_v2_autocad_3d_viewer.html`](sh_wr1_v2_autocad_3d_viewer.html) | Self-contained offline Three.js 3D AutoCAD editor (`Move/Rot/Scale`, `X-Ray`, `Internals Peel`, `Peel Tanks`, `Explode 0–100%`, 7-DOF lift/slide/arm + 5-tool swap, cylindrical deck lift, port dry-vac shoe deploy, live `CoG`/`ZMP` & `Box3` collision guard, and mm `.STL`/`.DXF` export) |
| [`SH_WR1_V2_Hybrid.glb`](SH_WR1_V2_Hybrid.glb) | Binary glTF 2.0 PBR 3D assembly (`160` named parts) |
| [`SH_WR1_V2_Hybrid.blend`](SH_WR1_V2_Hybrid.blend) | Native Blender 5.3 CAD source file |
| [`SH_WR1_V2_Hybrid.stl`](SH_WR1_V2_Hybrid.stl) | Millimeter-scale undeformed robot-only `.STL` |
| [`SH_WR1_V2_Hybrid.dxf`](SH_WR1_V2_Hybrid.dxf) | Layered AutoCAD `.DXF` (`$INSUNITS = 4` mm, `9,880` `3DFACE` entities across `12` layers) |
| [`SH_WR1_V2_Hybrid.obj`](SH_WR1_V2_Hybrid.obj) / [`SH_WR1_V2_Hybrid.mtl`](SH_WR1_V2_Hybrid.mtl) | Wavefront OBJ + PBR materials |
| [`sh_wr1_v2_parts_manifest.json`](sh_wr1_v2_parts_manifest.json) | Per-part layer, bounding box (`mm`), mass (`kg`), explode vector, and spec metadata |
| [`scripts/build_sh_wr1_v2_cad.py`](scripts/build_sh_wr1_v2_cad.py) | Parametric Blender 5.3 CAD generator & static clearance verifier |
| [`scripts/build_v2_viewer.py`](scripts/build_v2_viewer.py) | Standalone viewer bundler |
| [`scripts/verify_sh_wr1_v2_cad.py`](scripts/verify_sh_wr1_v2_cad.py) | Headless Chrome WebGL CDP QA verifier |

## Rebuilding & Verifying

```bash
blender -b -P cad/sh_wr1_v2/scripts/build_sh_wr1_v2_cad.py
python3 cad/sh_wr1_v2/scripts/build_v2_viewer.py
python3 cad/sh_wr1_v2/scripts/verify_sh_wr1_v2_cad.py
```
