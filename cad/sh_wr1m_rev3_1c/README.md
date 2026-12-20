# SH-WR1M Autonomous Washroom-Cleaning Robot (Rev 3.1c) — 3D CAD Model

Standalone, offline-capable Vite + Three.js (r187) 3D CAD assembly, interactive viewer, and `.GLB` exporter for the **SH-WR1M (Rev 3.1c)** integrated mobile washroom-cleaning robot (`640 × 430 × 1120 mm`), built from [ANTIGRAVITY_PROMPT_SH-WR1M_3D_MODEL.md](../../ANTIGRAVITY_PROMPT_SH-WR1M_3D_MODEL.md).

> **Engineering Notice:** All dimensions and packaging layouts are **PROVISIONAL** unless explicitly marked **CONFIRMED**. Nothing in this digital CAD package constitutes validated physical hardware.

---

## What Was Built

### Deliverables
- [`dist/SH-WR1M_ROBOT_MODEL.html`](dist/SH-WR1M_ROBOT_MODEL.html) — Self-contained standalone HTML viewer (all JS/CSS & Three.js bundled inline via Vite + `vite-plugin-singlefile`, zero CDN/network URLs).
- [`dist/SH-WR1M_robot.glb`](dist/SH-WR1M_robot.glb) — Binary glTF 2.0 export of the stowed robot at 100% cover opacity.
- [`src/data/parts.json`](src/data/parts.json) — 57-part structured catalog (`id`, `name`, `subsystem`, `status`, `size`, `centre_mm`, `mass_kg`, `specs`, `connections`).
- `src/geometry/` — One ES module per subsystem (`coords.js`, `materials.js`, `chassis.js`, `shell.js`, `mobility.js`, `scrubber.js`, `tanks.js`, `electronics.js`, `pods.js`, `sensors.js`, `routing.js`, `arm.js`, `robotAssembly.js`).
- `src/viewer/` — `scene.js`, `picking.js`, `ui.js`, `styles.css`.
- `scripts/` — `check-envelope.mjs`, `check-arm-clash.mjs`, `export-glb.mjs`, `verify-browser.mjs`.

### Interactive Viewer Features
- **Studio Black Environment:** Dark floor disc, subtle dark grid, hemisphere + warm key + cool rim lighting with soft shadows.
- **Top Bar Controls:** Cover opacity (`5–100%`), Explode (`0–100%`), Arm pose dropdown (`stowed`, `unfolding`, `ready`, `reach up`, `reach down`, `fully extended`), Camera view presets (`3D`, `Front`, `Side`, `Top`, `Rear`), `640×430×1120` Size box overlay, Fullscreen (with full-window fallback + `Exit` button), `↺ Reset robot`, and `⬇ Download .GLB`.
- **6-DOF Arm Control Bar:** Per-joint sliders and `−`/`+` (`5°`) buttons, live angles, live FK tool-tip `(X, Y, Z)` mm readout, smooth pose interpolation, `Stow arm`, and `Hide`/`Show` toggle.
- **Parts Drawer & Picking:** Slide-in collapsible parts list by subsystem, subsystem controls (red/blue arm tool swap, tank liquid level `0–100%`, `POD-1/2/3` parked head toggles), and 3D click selection (skips `STR-03` when cover opacity `< 100%`) displaying an info card with status badge (`CONFIRMED` / `PROVISIONAL`).

---

## Verification Results

Run from `cad/sh_wr1m_rev3_1c/`:

```bash
npm run build
npm run check:envelope
npm run check:clash
npm run export:glb
node scripts/verify-browser.mjs
```

- **Parts Parity (`src/data/parts.json` ↔ 3D):** `57` catalog entries / `57` 3D part groups (`Missing: NONE`, `Extra: NONE`).
- **Stowed Envelope (`check-envelope`):** `X -320.00..320.00` (`640.00 mm`), `Y -215.00..215.00` (`430.00 mm`), `Z 0.00..1120.00` (`1120.00 mm`) — within `640 × 430 × 1120 mm (±2 mm)`.
- **Arm Clash (`check-arm-clash`):** `NO CLASH` across all 6 preset poses (`stowed`, `unfolding`, `ready`, `reach up`, `reach down`, `fully extended`).
- **Forward Kinematics (`fully extended [0,0,0,0,0,0]`):** Measured `(943.000, 100.000, 960.000) mm` vs expected `(943, 100, 960) mm` (`0.0000 mm` error).
- **GLB Export & Reload (`export-glb`):** Exported `dist/SH-WR1M_robot.glb` and verified reload via `GLTFLoader` (`265` meshes, bounds `640.0 × 430.0 × 1120.0 mm`).
- **Headless Browser QA (`verify-browser`):** Opened `dist/SH-WR1M_ROBOT_MODEL.html` via `file://` in headless Chrome/Playwright, moved all 6 joint sliders, pressed Reset (arm returned to `[0, -98, 162, 0, -154, 0]`), `0` console/page errors.

---

## Provisional & Open-Items List

The following items remain **PROVISIONAL** or **NOT SET / NOT SELECTED** pending mechanical detail design and vendor selection:

1. **Disc size (`SCR-BRUSH-1` / `SCR-FRAME`):** Currently provisional Ø280 mm brush / Ø292 mm frame (~5 mm clearance to swerve pods and front castors).
2. **Tank positions & packaging (`TNK-CW`, `TNK-T1..T4`):** Provisional split saddle and dual-stack chemical tank geometry.
3. **Motor driver model (`ELC-MDRV`):** Model `NOT SELECTED`.
4. **Main fuse rating (`PWR-FUSE`):** Rating `NOT SET`.
5. **Stow shelf vs holding brake (`ARM-REST`):** RobStride RS04/RS03/RS02 specs list no holding brake; padded stow shelf `ARM-REST` vs mechanical brake strategy remains open.
6. **CAM-02 lens (`ARM-CAM`):** Lens selection `NOT SET`; `LGT-ARM` LED bars `NOT SELECTED`.
7. **Part masses (`mass_kg`):** `NOT SET` (`null`) for all non-actuator parts (only RobStride actuator masses `1.42 / 0.90 / 0.38 kg` are confirmed).
8. **Squeegee blade material (`FLD-SQG`):** Blade material `NOT SET`; `SCR-MTR-1` disc motor model `NOT SELECTED`.

---

## Change Log

- **Rev 3.1c (2026-12-19):** Built standalone Vite + Three.js CAD assembly (`57` parts across 9 subsystems), offline single-file HTML viewer (`dist/SH-WR1M_ROBOT_MODEL.html`), binary `.GLB` export (`dist/SH-WR1M_robot.glb`), and automated envelope, arm-clash, FK, GLB-reload, and Playwright browser QA verification scripts.
