# Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0 | 3D Engineering Model

Interactive, component-level 3D Three.js engineering model of the **Hybrid Autonomous Washroom Cleaning Robot – Rev 3.0** (`640 × 430 × 1120 mm` integrated mobile manipulator).

> **Single Integrated Machine Rule:** `V1` (mobile base & bottom 4-brush floor scrubber) and `V2` (upper 6-DOF robotic arm @ `960 mm`) are internal functional subsystem designations within ONE physically integrated robot. Legacy Rev 2.0 CAD (`sh_wr1_interactive_cad.html`) is excluded and untouched.

---

## Quick Start (Offline Browser)

1. Open [REV3_INTERACTIVE_3D_ROBOT.html](file:///home/rishiraj/Chitti%20Robo/REV3_INTERACTIVE_3D_ROBOT.html) directly in any modern desktop or mobile browser (Chrome, Firefox, Edge, Safari).
2. **No internet connection or local web server is required** — Three.js (`v0.187.0`), OrbitControls, GLTFExporter, and the full Rev 3.0 component database are bundled directly inside the HTML file.

---

## Deliverable Files

| File / Folder | Purpose |
| :--- | :--- |
| [REV3_INTERACTIVE_3D_ROBOT.html](file:///home/rishiraj/Chitti%20Robo/REV3_INTERACTIVE_3D_ROBOT.html) | Standalone offline interactive 3D engineering viewer |
| [REV3_COMPONENT_DATABASE.json](file:///home/rishiraj/Chitti%20Robo/REV3_COMPONENT_DATABASE.json) | Structured database of all 67 components, dimensions, masses, coordinates, connections, CG cases, and status tags |
| `REV3_3D_MODEL_SOURCE/` | Modular Three.js & ES6 source code + build/export scripts |
| `REV3_EXPORTS/hybrid_robot_rev3.glb` | Exported binary glTF 2.0 3D model (1 unit = 1 m, `+Y` up) |
| `REV3_EXPORTS/hybrid_robot_rev3.gltf` | Exported JSON glTF 2.0 3D model with full component node hierarchy |
| [REV3_MODEL_README.md](file:///home/rishiraj/Chitti%20Robo/REV3_MODEL_README.md) | This documentation |

---

## Interactive Controls & Engineering Features

### Viewport & Camera Navigation
- **Orbit / Rotate:** Left-click drag (or 1-finger drag on touch devices)
- **Pan:** Right-click drag (or 2-finger drag on touch devices)
- **Zoom:** Scroll wheel (or pinch on touch devices)
- **Quick Camera Views:** `Complete Robot`, `Front (+X → -X)`, `Side (-Y → +Y)`, `Top (+Z → 0)`, `Bottom (0 → +Z)`, `Isometric`
- **Projection Toggle:** Switch seamlessly between **Perspective** and **Orthographic** views

### Component Inspection & Hierarchy
- **Hover:** Highlights the component and displays a tooltip with its name, ID, subsystem, and engineering status
- **Click / Tap:** Selects the component, highlights it in the 3D scene and Component Tree, and opens its technical card (`ID`, `Subsystem`, `Status`, `Purpose`, `Dimensions`, `Mass`, `Specifications`, and clickable `Connected Components`)
- **Double-Click / Double-Tap:** Isolates the selected component by ghosting all surrounding geometry; click **Restore Full Assembly** to return
- **Component Tree & Search:** Filter by ID, name, or subsystem; hide/show (`👁`) or isolate (`◎`) individual parts or whole subsystems

### Assembly & Cutaway Modes
- **Exploded View:** Separates assemblies along natural assembly vectors with dashed leader lines and a `0–100%` slider
- **Transparency Mode:** Renders outer chassis panels (`STR-03`) translucent so internal tanks, battery, pumps, Board 2 electronics, and harnesses remain visible in place (and allows picking internal parts directly behind the shell)
- **Section Cut Mode:** Interactive WebGL clipping plane with selectable axis (`Z Vertical`, `Y Left/Right`, `X Front/Rear`) and position slider (`mm`)
- **Reset Assembly:** Restores full visibility, clears isolation/cutaway/explosion, returns the arm to stowed pose, and resets swerve steering

### Demonstration & Engineering Panels
- **6-DOF Arm Demo:** Presets (`Stowed`, `Extended Forward`, `Fixture Clean`, `High Mirror Wipe`, `Pod Dip`, `Sideways Reach`), `6` independent joint sliders (`J1..J6`), `Reset to Stowed`, and fail-closed `Inspection Shutter` toggle *(clearly flagged as UNVERIFIED / NOT FINAL CAD)*
- **4-Brush Scrubber Demo:** Individual rotating brushes (counter-rotating CW/CCW pairs), `+22 mm` threshold lift toggle, isolate/hide scrubber controls
- **Swerve Mobility Demo:** `-90° .. +90°` steering angle slider and animated crab-steering toggle
- **Chemical Tanks & Weight/CG Panel:** Toggle All Full (`16 L`) vs. All Empty (`0 L`) or select documented operating conditions from `REV3_WEIGHT_AND_CG_ANALYSIS.md` to inspect `CG`, `ZMP`, `550 × 310 mm` support polygon, minimum tipping margin, and static tilt limit
- **BOM & Export Tab:** Filterable Bill of Materials table, **Download `.GLB`**, and **Save Screenshot (`.png`)**

---

## Rebuilding from Source

Requires Node.js `v18+`:

```bash
cd "REV3_3D_MODEL_SOURCE"
npm install
npm run build   # Rebuilds ../REV3_INTERACTIVE_3D_ROBOT.html
npm run export  # Regenerates ../REV3_EXPORTS/hybrid_robot_rev3.glb & .gltf
npm run all     # Runs both build and export
```

---

## Engineering Status & Provisional Geometry Notes

Every component is classified using four tags:
- **`CONFIRMED`**: Verified Rev 3.0 baseline requirements or manufacturer datasheet specs (`640 × 430 × 1120 mm` envelope, `960 mm` shoulder height, `48 V 30 Ah` battery spec, `2×RS04 + 2×RS03 + 2×RS02`, dual `Orbbec Gemini 335Le`, `Jetson Orin Nano + STM32 + 4G`, 3 colour-coded pods, 4-brush floor scrubber, 2 swerve pods).
- **`PROPOSED`**: Packaging layout and mechanical concepts from `REV3_PHYSICAL_PACKAGING_STUDY.md` (4 corner castors, `44 mm` spine, pump manifolds, gull-wing shell).
- **`ESTIMATE`**: Calculated masses, CG/ZMP values, and water-density (`1.0 kg/L`) tank payloads from `REV3_WEIGHT_AND_CG_ANALYSIS.md`.
- **`UNVERIFIED`**: Parameters pending CAD/prototype freeze (**NOT FINAL CAD**), specifically:
  1. **6-DOF Arm Kinematics:** Exact joint order, axis directions, actuator-to-joint mapping, link lengths (`L1=350, L2=320, L3=120 mm` placeholder), joint limits, and wrist tool coupler are unverified.
  2. **Scrubber Brush Diameter vs. Deck Width:** `REV3_PHYSICAL_PACKAGING_STUDY.md` lists a `185 × 330 mm` (`X=+40..+225, Y=-165..+165`) deck alongside `Ø130–145 mm` nominal brushes; to prevent physical brush-to-brush and wheel overlap in 3D, conceptual `Ø88 mm` non-overlapping staggered brushes are modeled pending OEM brush/deck reconciliation.
  3. **Wastewater Recovery:** PVA pickup roller, pinch wringer, and `2.5–3.0 L` front drawer cartridge are proposed concepts awaiting wet-tile bench testing.
  4. **3-Pod Chemical Mapping & Secondary Sensors:** Pod-to-chemical assignment and retention of secondary LiDAR/mmWave sensors remain TBD.
