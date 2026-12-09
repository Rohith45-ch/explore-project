#!/usr/bin/env python3
"""Compile the comprehensive SH-WR1 Global Benchmark & India Feasibility PDF."""

from __future__ import annotations

import argparse
from pathlib import Path
import shutil
import subprocess

REPO_ROOT = Path(__file__).resolve().parents[2]
IMAGES_DIR = REPO_ROOT / "docs" / "reports" / "images"
RESEARCH_IMG_DIR = REPO_ROOT / "docs" / "research" / "images"
DEFAULT_PDF = (
    REPO_ROOT / "docs" / "reports" / "SH-WR1-Global-Benchmark-Hands-Tanks-India-Feasibility.pdf"
)
DOWNLOADS_PDF = (
    Path("/home/rohith/Downloads") / "SH-WR1-Global-Benchmark-Hands-Tanks-India-Feasibility.pdf"
)


def _img_uri(path: Path) -> str:
    if not path.exists():
        raise FileNotFoundError(f"Missing required report image: {path}")
    return path.resolve().as_uri()


def build_html_document() -> str:
    """Return print-ready HTML5 document embedding all diagrams and tables."""
    img01 = _img_uri(IMAGES_DIR / "01_cad_anatomy_and_doorway.png")
    img02 = _img_uri(IMAGES_DIR / "02_arm_poses_and_exploded.png")
    img03 = _img_uri(IMAGES_DIR / "03_kinematic_workspace_comparison.png")
    img04 = _img_uri(IMAGES_DIR / "04_stability_cog_and_torques.png")
    img05 = _img_uri(IMAGES_DIR / "05_bom_mass_cost_and_audit.png")
    img06 = _img_uri(IMAGES_DIR / "06_hands_and_end_effectors.png")
    img07 = _img_uri(IMAGES_DIR / "07_arm_kinematics_and_dual_vs_single.png")
    img08 = _img_uri(IMAGES_DIR / "08_tanks_body_and_brushes.png")
    img09 = _img_uri(IMAGES_DIR / "09_india_feasibility_and_sourcing.png")
    s05 = _img_uri(RESEARCH_IMG_DIR / "slide_05_image-5-1.png")
    s07 = _img_uri(RESEARCH_IMG_DIR / "slide_07_image-7-1.png")
    s09 = _img_uri(RESEARCH_IMG_DIR / "slide_09_image-9-1.jpg")
    s10 = _img_uri(RESEARCH_IMG_DIR / "slide_10_image-10-1.png")

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>SH-WR1 Global Robotics Benchmark, Subsystems &amp; India Feasibility</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 13mm 13mm 15mm 13mm;
    @bottom-right {{
      content: "Page " counter(page) " of " counter(pages);
      font-size: 8.2pt;
      color: #64748b;
      font-family: "DejaVu Sans", sans-serif;
    }}
    @bottom-left {{
      content: "SH-WR1 Autonomous Washroom-Cleaning Robot — Global Engineering Dossier";
      font-size: 8.2pt;
      color: #64748b;
      font-family: "DejaVu Sans", sans-serif;
    }}
  }}
  @page :first {{
    margin: 12mm 13mm 14mm 13mm;
    @bottom-left {{ content: none; }}
    @bottom-right {{ content: none; }}
  }}
  * {{ box-sizing: border-box; }}
  body {{
    font-family: "DejaVu Sans", "Liberation Sans", Arial, sans-serif;
    color: #0f172a;
    font-size: 9.2pt;
    line-height: 1.42;
    margin: 0;
  }}
  .cover {{
    background: linear-gradient(135deg, #0b1120 0%, #0f2942 60%, #0d4b56 100%);
    color: #f8fafc;
    border-radius: 10px;
    padding: 20px 24px;
    margin-bottom: 12px;
    border: 1.5px solid #14b8a6;
  }}
  .cover-tag {{
    display: inline-block;
    background: #14b8a6;
    color: #0b1120;
    font-weight: 700;
    font-size: 7.8pt;
    padding: 3px 9px;
    border-radius: 4px;
    letter-spacing: 0.6px;
    text-transform: uppercase;
  }}
  .cover h1 {{
    font-size: 18.5pt;
    margin: 8px 0 6px 0;
    line-height: 1.2;
    color: #ffffff;
  }}
  .cover p {{
    font-size: 9.6pt;
    color: #cbd5e1;
    margin: 0 0 10px 0;
  }}
  .kpi-row {{
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-top: 8px;
  }}
  .kpi {{
    background: rgba(15, 23, 42, 0.80);
    border: 1px solid #334155;
    border-radius: 6px;
    padding: 7px 9px;
  }}
  .kpi .num {{ font-size: 11.2pt; font-weight: 700; color: #5eead4; white-space: nowrap; }}
  .kpi .lbl {{ font-size: 7.5pt; color: #94a3b8; margin-top: 2px; }}

  h2 {{
    font-size: 13pt;
    color: #0f172a;
    border-bottom: 2.2px solid #0d9488;
    padding-bottom: 3px;
    margin: 12px 0 7px 0;
    page-break-after: avoid;
    break-after: avoid;
  }}
  h3 {{
    font-size: 10.2pt;
    color: #0369a1;
    margin: 9px 0 4px 0;
    page-break-after: avoid;
    break-after: avoid;
  }}
  p {{ margin: 0 0 6px 0; }}
  ul {{ margin: 4px 0 7px 17px; padding: 0; }}
  li {{ margin-bottom: 3px; }}

  .page-break {{ page-break-before: always; break-before: page; }}

  .callout {{
    background: #f0fdfa;
    border-left: 4px solid #0d9488;
    border-radius: 4px;
    padding: 7px 10px;
    margin: 7px 0 9px 0;
    font-size: 8.8pt;
    break-inside: avoid;
  }}
  .callout-warn {{
    background: #fffbeb;
    border-left: 4px solid #d97706;
  }}
  .callout b {{ color: #0f172a; }}

  .fig-box {{
    background: #0b1120;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 5px;
    margin: 6px 0 8px 0;
    break-inside: avoid;
    page-break-inside: avoid;
  }}
  .fig-box-light {{
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 5px;
    margin: 6px 0 8px 0;
    break-inside: avoid;
    page-break-inside: avoid;
  }}
  .fig-box img, .fig-box-light img {{
    width: 100%;
    height: auto;
    display: block;
    border-radius: 4px;
  }}
  .fig-cap {{
    font-size: 8.0pt;
    color: #475569;
    font-style: italic;
    margin-top: 3px;
    text-align: center;
  }}
  .fig-box .fig-cap {{
    color: #cbd5e1;
  }}

  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0 8px 0;
    font-size: 7.7pt;
    break-inside: avoid;
  }}
  table.compact {{
    font-size: 7.25pt;
  }}
  table.compact th, table.compact td {{
    padding: 3.3px 5px;
  }}
  th {{
    background: #0f172a;
    color: #f8fafc;
    text-align: left;
    padding: 4.5px 6px;
    border: 1px solid #334155;
    font-weight: 700;
  }}
  td {{
    padding: 4px 6px;
    border: 1px solid #cbd5e1;
    vertical-align: top;
  }}
  tr:nth-child(even) td {{ background: #f8fafc; }}
  .badge-ok {{ color: #15803d; font-weight: 700; }}
  .badge-warn {{ color: #b45309; font-weight: 700; }}
  .badge-bad {{ color: #b91c1c; font-weight: 700; }}

  .two-col {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 9px;
    break-inside: avoid;
  }}
  .card {{
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 7px 9px;
    font-size: 8.7pt;
    break-inside: avoid;
  }}
  .card h4 {{
    margin: 0 0 4px 0;
    font-size: 9.1pt;
    color: #0f172a;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 2px;
  }}
</style>
</head>
<body>

<!-- PAGE 1: COVER + EXECUTIVE SCOPE + TOC -->
<div class="cover">
  <span class="cover-tag">SH-WR1 Technical Research &amp; Engineering Dossier</span>
  <h1>Global Autonomous Washroom Robotics Benchmark, Subsystems Deep-Dive &amp; India Deployment Feasibility</h1>
  <p>End-to-end engineering comparison of 18+ international and Indian cleaning robots across robotic hands, straight vs. curved &amp; dual-arm manipulators, fluid tanks, chassis mobility, brush decks, and practical India adaptation &amp; sourcing.</p>
  <div class="kpi-row">
    <div class="kpi"><div class="num">18+ Models</div><div class="lbl">US, SG, EU, CN, JP &amp; India</div></div>
    <div class="kpi"><div class="num">5 Hands / 6 Arms</div><div class="lbl">End-Effector &amp; Arm Kinematics</div></div>
    <div class="kpi"><div class="num">620×430×980 mm</div><div class="lbl">SH-WR1M (Fits 600 mm Door)</div></div>
    <div class="kpi"><div class="num">75–95% Local</div><div class="lbl">India Frame, Tank &amp; PCB Share</div></div>
  </div>
</div>

<h2>1. Executive Overview &amp; SH-WR1M Current Baseline</h2>
<p>The <b>SH-WR1 Autonomous Washroom-Cleaning Robot</b> targets standalone commercial sanitation across <b>15–40 m² multi-stall washrooms</b>—combining open-floor scrubbing with 3D fixture cleaning (toilets, urinals, vanity counters, sinks, mirrors). Auditing our digital 3D CAD assembly (<code>SH-WR1M</code> Monolith, 133 parts) alongside global commercial benchmarks confirms strong physical packaging while exposing three pre-prototype conflicts that must be locked before hardware procurement:</p>

<div class="two-col">
  <div class="card">
    <h4>Verified SH-WR1M Geometry &amp; Physics</h4>
    <ul>
      <li><b>Envelope:</b> <code>620 mm (L) × 430 mm (W) × 980 mm (H)</code>; 430 mm lateral width passes 600 mm stall doorways straight-on (+85 mm/side buffer).</li>
      <li><b>7-DOF Starboard Pocket Arm:</b> Recessed at <code>Y = -142 mm</code> (<code>LFT-01</code> lift + <code>LFT-02</code> slide + <code>J1–J5</code>), stowing cleanly inside a Vortex self-wash basin.</li>
      <li><b>Dynamic Stability:</b> 96.1 kg dry / 118.1 kg wet (+22 L) remains strictly inside the 6-point support polygon (138 mm stowed / 49 mm braking margin).</li>
    </ul>
  </div>
  <div class="card">
    <h4>Critical Pre-Prototype Conflicts</h4>
    <ul>
      <li><span class="badge-bad">24V vs. 48V Conflict:</span> CAD labels cite 48V, yet BOM specs 25.6V <code>BAT-01</code>, 24V motors/pumps, and <code>DM-J4340P</code> J4 (15–32V max, NOT 48V safe).</li>
      <li><span class="badge-bad">Stroke Mismatch:</span> 305/220 mm CAD travel caps height at ~1.38 m; 1.55 m+ mirrors require the 900 mm BOM stage.</li>
      <li><span class="badge-warn">Gas Spring Mandatory:</span> Unassisted <code>J2</code> sees 37.2 N·m static torque vs. 20 N·m rated; <code>ARM-03</code> (≥18 N·m) drops it to 19.2 N·m.</li>
    </ul>
  </div>
</div>

<h3>What This Dossier Covers</h3>
<table>
  <thead>
    <tr><th>Section</th><th>Engineering Focus</th><th>Key Takeaways for SH-WR1 Team</th></tr>
  </thead>
  <tbody>
    <tr><td><b>Sec. 1 &amp; 2</b></td><td>CAD Anatomy, BOM Audit &amp; 18+ Global Models</td><td>How HYTRON, Abluo, Somatic, LionsBot T1, Wangchao C1, ugo, Giddel, CC1, KIRA B 50 &amp; Peppermint compare</td></tr>
    <tr><td><b>Sec. 3</b></td><td>Robotic "Hands" (End-Effectors) Deep Dive</td><td>Why 5-finger hands fail in wet toilets &amp; why <b>IP67 Quick-Change Brushes + Rigid 2F Utility Clamp</b> wins</td></tr>
    <tr><td><b>Sec. 4</b></td><td>Arm Variations (Straight, Curved, Dual-Arm)</td><td>Under-rim curved J-brush geometry, 7-DOF pocket reachability, and single vs. dual-arm trade-offs</td></tr>
    <tr><td><b>Sec. 5</b></td><td>Tanks, Chassis Mobility &amp; Brush Systems</td><td>Twin rigid HDPE vs. bladder tanks; Mecanum slip vs. rubber diff drive; <b>cylindrical roller + hopper</b> upgrade</td></tr>
    <tr><td><b>Sec. 6</b></td><td>India Feasibility &amp; Supply Chain Matrix</td><td>Squat pans, health-faucet hoses, 15–25 mm wet granite steps, hard water TDS RO dock &amp; India sourcing %</td></tr>
  </tbody>
</table>

<div class="page-break"></div>

<!-- PAGE 2: CAD ANATOMY + BOM SUMMARY -->
<h2>1.1 SH-WR1M 3D Packaging Anatomy &amp; Prototype BOM Audit</h2>
<div class="fig-box">
  <img src="{img01}" alt="SH-WR1M 3D CAD Anatomy and Doorway Check"/>
  <div class="fig-cap">Figure 1.1 — SH-WR1M 3D CAD packaging anatomy: exterior shell, open-bay tank/electronics cutaway, 600 mm doorway clearance, and dual diagonal corner LiDARs.</div>
</div>

<div class="fig-box">
  <img src="{img05}" alt="SH-WR1M 48-Item BOM Cost and Readiness Audit"/>
  <div class="fig-cap">Figure 1.2 — 48-item BOM breakdown (₹6,90,779 INR Prototype MID ex-GST; 96.11 kg CAD dry mass) and V1/V2 discrepancy scorecard.</div>
</div>

<div class="page-break"></div>

<!-- PAGE 3: GLOBAL BENCHMARK CHARTS -->
<h2>2. Global Benchmark: 18+ Commercial &amp; Research Robot Models</h2>
<p>International restroom and floor-care robots split into <b>five architectural archetypes</b>: (1) Restroom Fixture Arm Bots, (2) Dual-Arm Service/Teleop Bots, (3) Compact Specialty/Picking Arms, (4) Autonomous Floor Scrubbers, and (5) Contactless UV-C/Mist Bots. Because <b>CDC infection-control rules require mechanical friction</b> to strip urine/soap-scum biofilms (EPS matrix) before disinfection, contactless UV-C/mist bots fail on soiled public washrooms.</p>

<div class="fig-box-light">
  <img src="{s05}" alt="Global Benchmark Footprints and Fluid Capacities"/>
  <div class="fig-cap">Figure 2.1 — Global benchmark: chassis width vs. length (left) and fluid tank volume vs. total machine mass (right). Arm bots carry heavy hardware with tiny water budgets; dedicated scrubbers hold 2–3× more water.</div>
</div>

<div class="fig-box-light">
  <img src="{s07}" alt="First Principles Physics Coverage Time and Torque"/>
  <div class="fig-cap">Figure 2.2 — First-principles physics: on 15–40 m² washrooms, arm-only floor wiping takes 15–30 min and drives 64–120 N·m shoulder torque (vs. 20–40 N·m cobot limit), proving why an under-deck floor module is physically mandatory.</div>
</div>

<div class="page-break"></div>

<!-- PAGE 4: FULL 16+ ROBOT MATRIX + CALLOUT -->
<h3>2.1 Complete Specification Matrix Across International &amp; Indian Robots</h3>
<table class="compact">
  <thead>
    <tr>
      <th>Model / Company</th>
      <th>Category &amp; Origin</th>
      <th>Dimensions (L×W×H mm)</th>
      <th>Weight</th>
      <th>Tanks (Clean / Waste)</th>
      <th>Mobility &amp; Arm / End-Effector</th>
      <th>Floor Cleaning &amp; Key Distinction</th>
    </tr>
  </thead>
  <tbody>
    <tr><td><b>Primech AI HYTRON</b></td><td>Restroom Arm (SG)</td><td>733 × 409 × 1,311</td><td>100 / 128 kg</td><td>8–10 L / 5 L (+1.5–2.5 L)</td><td>4-Mecanum + 6-axis force-controlled arm; Jetson Orin NX</td><td>No belly brush; spot wand/blower &amp; EO water self-clean bay</td></tr>
    <tr><td><b>HiveBotics Abluo Mk1/Mk2</b></td><td>Restroom Arm (SG)</td><td>750 × 460 × 1,500</td><td>180–225 kg</td><td>Steam/Chem + Vac</td><td>Mobile base (3D SLAM) + 6-DOF arm (MoveIt Pro) w/ turret</td><td><b>173°C steam</b> + chemical jet + vacuum + blow-dry; 30–40 min/room</td></tr>
    <tr><td><b>Somatic BCR</b></td><td>Restroom Arm (USA)</td><td>Compact 'mini-fridge'</td><td>Unpub.</td><td>8–12 rooms / chg</td><td>Mobile AMR (VR-trained) + 6-DOF arm + <b>quick-change tools</b></td><td>No belly brush; swaps spray/scrub/vac wands; opens doors</td></tr>
    <tr><td><b>LionsBot T1</b></td><td>Dual-Arm Bot (SG)</td><td>Unpub.</td><td>Unpub.</td><td>Tool rinse bay</td><td>Mobile base + AI + teleop fallback + <b>Dual Arms</b></td><td>"Floor-to-mirror" + litter pickup; pairs w/ LionsBot R3/R5</td></tr>
    <tr><td><b>Wangchao / Yuanshi C1</b></td><td>Hybrid Arm+Deck (CN)</td><td>Narrow IP chassis</td><td>Unpub.</td><td>Spray + Recovery</td><td>Compact narrow waterproof base + articulated VLA arm</td><td><b>Hybrid:</b> combines articulated fixture arm + belly floor deck</td></tr>
    <tr><td><b>ugo Pro / ugo Nova</b></td><td>Dual-Arm Utility (JP)</td><td>H: 1,260–1,620</td><td>~100 kg</td><td>External cart / caddy</td><td>4-Mecanum + lift waist (22 DoF) + <b>Dual 7-axis arms</b> (843 mm)</td><td>1-axis parallel grippers for facility inspection, doors &amp; wiping</td></tr>
    <tr><td><b>Altan Robotech Giddel</b></td><td>Toilet Bot (USA)</td><td>Portable seat-mount</td><td>Compact</td><td>Bowl water</td><td>Clamps to toilet seat bracket; <b>curved telescopic arm</b></td><td>Non-spinning curved arm maps &amp; scrubs inner rim/bowl</td></tr>
    <tr><td><b>Roborock Saros Z70</b></td><td>Home/Light (CN)</td><td>~79.8 mm slim disc</td><td>Compact</td><td>Micro onboard tank</td><td>Diff drive + 5-axis foldable <b>OmniGrip</b> picking arm (300 g)</td><td>Picks light floor litter (socks/tissues) + 22,000 Pa vacuum</td></tr>
    <tr><td><b>Gausium Phantas</b></td><td>Floor Scrubber (CN)</td><td>585 × 445 × 619</td><td>65 kg</td><td>11.5 L / 10.5 L</td><td>Diff drive + castors; <b>NO arm</b></td><td>330 mm 4-in-1 scrub/vac/sweep (350–700 m²/h); tight spaces</td></tr>
    <tr><td><b>LionsBot R3 Scrub</b></td><td>Floor Scrubber (SG)</td><td>521 × 482 × 655</td><td>53–60 kg</td><td>21 L / 24 L</td><td>Diff drive + castors; <b>NO arm</b></td><td>370 mm scrub / 520 mm mop (500–800 m²/h)</td></tr>
    <tr><td><b>Pudu CC1 / CC1 Pro</b></td><td>Floor Scrubber (CN)</td><td>629 × 552 × 695</td><td>75 kg</td><td>15 L / 15 L (30 L dock)</td><td>Diff drive + castors; <b>NO arm</b></td><td>380–400 mm <b>cylindrical roller</b> + side brush + auto-dock</td></tr>
    <tr><td><b>Peppermint SD20 / SD45</b></td><td>Floor Scrubber (<b>India</b>)</td><td>775 × 620 (SD20)</td><td>Industrial</td><td>25 L / 28 L</td><td>Heavy-duty differential AMR; <b>NO arm</b></td><td>440 mm+ scrubber-dryer deployed across Indian airports &amp; plants</td></tr>
    <tr><td><b>Kärcher KIRA B 50</b></td><td>Floor Scrubber (DE)</td><td>1,100 × 750</td><td>Walk-behind</td><td>55 L / 55 L (24V 160Ah)</td><td>Traction drive; <b>NO arm</b></td><td><b>550 mm roller</b> (1,350 RPM, 80 g/cm²) + <b>2 L debris hopper</b></td></tr>
    <tr><td><b>Kärcher BR 30/4 C</b></td><td>Cyl. Benchmark (DE)</td><td>Compact upright</td><td>12.4 kg</td><td>4 L / 4 L</td><td>Manual upright push; <b>NO arm</b></td><td>300 mm 1,450 RPM roller (100 g/cm²) + dual rubber squeegees</td></tr>
    <tr><td><b>Puductor 2 / Keenon M2</b></td><td>Mist / UV-C (CN)</td><td>500–544 × 1,350</td><td>60–70 kg</td><td>15 L / 0 L</td><td>Diff AMR; <b>NO arm, NO deck</b></td><td>&lt;10 µm dry mist + 254 nm UV-C (cannot scrub soil or biofilm)</td></tr>
    <tr><td><b>SH-WR1M (This Project)</b></td><td><b>Hybrid (India Target)</b></td><td><b>620 × 430 × 980</b></td><td><b>96.1 kg dry</b></td><td><b>10 L / 12 L (+3 L)</b></td><td>Mid-axle diff + 4 castors + <b>7-DOF pocket arm</b></td><td>V1 Ø300 mm disc → <b>V2 Cylindrical roller + hopper</b></td></tr>
  </tbody>
</table>

<div class="callout">
  <b>Key Fleet vs. Standalone Insight:</b> Enterprise arm-only leaders (<i>Somatic, HYTRON, Abluo, LionsBot T1</i>) omit belly brushes because they either clean only fixture surrounds or pair in multi-robot fleets with dedicated floor scrubbers (<i>LionsBot R3/R5, Gausium</i>). For a <b>single standalone robot</b> in 15–40 m² Indian commercial washrooms, combining a <b>compact cylindrical roller deck</b> (for 85% open tile) with a <b>7-DOF arm</b> (for bowls, urinals, sinks, and behind-pedestal halos) is physically required.
</div>

<div class="page-break"></div>

<!-- PAGE 5 & 6: HANDS / END-EFFECTORS -->
<h2>3. Deep Dive: Robotic "Hands" (End-Effectors) — All Variations, Pros &amp; Cons</h2>
<p>A washroom robot's wrist operates millimeters from toilet bowls, aerosolized microbes, harsh acids (HCl/bleach), and pressurized water jets. Selecting the right wrist architecture governs hygiene compliance, seal durability, scrubbing torque, and BOM cost.</p>

<div class="fig-box" style="margin:4px 0 6px 0;">
  <img src="{img06}" alt="5 Robotic Hand and End-Effector Variations" style="max-height: 92mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 3.1 — Architectural comparison of 5 robotic "hand" and end-effector setups across sealing integrity, cross-contamination, torque, and cost.</div>
</div>

<table class="compact" style="margin-top:6px;">
  <thead>
    <tr>
      <th>End-Effector Type</th>
      <th>Real-World Examples</th>
      <th>Mechanical &amp; Sealing Design</th>
      <th>Pros</th>
      <th>Cons</th>
      <th>Verdict</th>
    </tr>
  </thead>
  <tbody>
    <tr><td><b>A. 5-Finger Autonomous Hand</b></td><td>Humanoid / tendon hands (Inspire / Unitree class)</td><td>12–20 micro actuators/tendons in fingers; exposed phalangeal gaps</td><td>Human-like grasp on trigger spray bottles, towels &amp; odd latches</td><td>Corrodes rapidly in HCl/moisture; traps bacteria in crevices; weak rotary torque; USD 3k–15k cost</td><td><span class="badge-bad">DO NOT USE</span></td></tr>
    <tr><td><b>B. 2-Finger Parallel Gripper</b></td><td><i>Roborock Saros Z70</i> (OmniGrip), <i>ugo Nova</i></td><td>Single linear/rack actuator driving rigid parallel rubberized jaws</td><td>Picks floor tissues/trash (300 g–2 kg); lifts toilet lids &amp; opens stall doors</td><td>Cannot spin a rotary brush or maintain planar mirror wipe pressure; slips on soapy film</td><td><span class="badge-warn">AUXILIARY ONLY</span></td></tr>
    <tr><td><b>C. Quick-Change Detachable Brushes</b></td><td><i>Somatic BCR</i>, <i>FOUK QTC</i> (IP67), <i>SH-WR1M</i></td><td>IP67 bayonet/ball-lock wrist hub w/ water/vac ports &amp; sealed ID pins</td><td><b>100% cross-contamination isolation</b> (WC brush never touches counters); full 20 N·m torque</td><td>Needs 3 onboard retention sockets + 10–15 s swap cycle; cannot pick litter or open doors alone</td><td><span class="badge-ok">STRONG BASELINE</span></td></tr>
    <tr><td><b>D. Integrated Hybrid Wrist</b></td><td><b>SH-WR1M Target</b> (Coupler + Rigid 2F Clamp)</td><td>IP67 tool hub + internal fluid conduit + rigid side-mounted 2F utility clamp</td><td>Combines segregated brushes + water/vac spray + rigid jaw for seats, doors &amp; debris</td><td>Higher distal wrist mass (~1.8–2.5 kg); tighter hose/wire routing across J4/J5</td><td><span class="badge-ok">BEST OVERALL</span></td></tr>
    <tr><td><b>E. Fixed Multi-Nozzle Turret</b></td><td><i>HiveBotics Abluo Mk2</i> (Steam/Chem/Vac head)</td><td>Non-detaching manifold combining 173°C steam, chem jet &amp; vac pickup</td><td>Zero tool-swap time; zero mechanical coupler wear or alignment drift</td><td>Heavy distal wrist (&gt;3.5 kg) raises J2/J3 torque; relies on thermal rinse to avoid contamination</td><td><span class="badge-warn">HEAVY ARM ONLY</span></td></tr>
  </tbody>
</table>

<div class="callout">
  <b>Recommended Segregated Tooling Set for Quick-Change Wrist Hubs:</b> (1) <b>Profiled Nylon/Silicone Bowl Brush</b> (isolated toilet socket + Vortex self-wash basin), (2) <b>High-RPM Rotary Scrubber</b> (urinal porcelain &amp; mineral scale), (3) <b>Combination Squeegee &amp; Microfiber Wiper</b> (mirrors, glass &amp; vanity counters), plus (4) the <b>Rigid 2-Finger Utility Hook/Clamp</b> to lift toilet seats, pull unlatched doors, and remove floor debris.
</div>

<div class="page-break"></div>

<!-- PAGE 7: ARM VARIATIONS -->
<h2>4. Robotic Arm Variations: Straight vs. Curved vs. Pocket Lift vs. Dual-Arm</h2>
<p>The manipulator's link geometry determines whether the robot can scrub <b>under overhanging inner toilet rims</b> without wrist collision, fit inside <b>430–460 mm wide cubicles</b>, and reach 1.4–1.8 m mirrors without overloading shoulder servos.</p>

<div class="fig-box">
  <img src="{img07}" alt="6 Robotic Arm Geometries and Single vs Dual Arm Trade-off"/>
  <div class="fig-cap">Figure 4.1 — Comparing straight 6-DOF cobot arms, curved under-rim gooseneck arms, pocket lift+slide arms, folding picking arms, and dual-arm torsos.</div>
</div>

<ul>
  <li><b>Straight 6-DOF Arm vs. Curved / Gooseneck Under-Rim Arm:</b> Straight cobot links (<i>HYTRON</i>, <i>Abluo</i>) excel on mirrors, sinks, and doors, but straight wrists hit the toilet's overhanging rim when reaching inside. Purely curved telescopic arms (<i>Altan Giddel</i>) reach effortlessly under toilet rims with zero lip collision, yet struggle to wipe flat vertical mirrors. <b>Recommended Hybrid Solution:</b> Keep a standard 5-DOF straight arm + Z-lift on the robot, and build a <b>curved / offset J-neck directly onto the detachable <code>TOOL_TOILET_BRUSH</code> head</b>!</li>
  <li><b>Vertical Lift + Telescopic Pocket Slide (<code>SH-WR1M</code>):</b> Elevating the shoulder carriage vertically reduces static moment arm during floor/mirror transitions and tucks the arm flush inside a 430 mm wide body.</li>
  <li><b>One Arm vs. Two Arms (<i>LionsBot T1</i> / <i>ugo Nova</i>):</b> Dual 6/7-DOF arms allow one hand to hold an unlatched door or toilet lid while the second scrubs/sprays, and support intuitive VR teleoperation—but double actuator cost (+₹1.2L–2.0L), increase mass (&gt;100–160 kg), and widen stall footprint. For Prototype v1, a <b>single 7-DOF hybrid arm + rigid 2F utility clamp</b> wins cleanly.</li>
</ul>

<div class="page-break"></div>

<!-- PAGE 8: STABILITY + REACHABILITY CHARTS & SUMMARY -->
<h3>4.1 Phase 3 Reachability, Stability &amp; Counterbalance Verification (SH-WR1M)</h3>
<div class="fig-box">
  <img src="{img03}" alt="Workspace Reachability CAD vs BOM"/>
  <div class="fig-cap">Figure 4.2 — Workspace reachability comparing current CAD Studio travel (305 mm lift + 220 mm slide, max ~1.38 m) vs. BOM specification (900 mm lift + 600 mm slide, max ~1.97 m).</div>
</div>

<div class="fig-box">
  <img src="{img04}" alt="SH-WR1M Stability Margin and Joint Torque Validation"/>
  <div class="fig-cap">Figure 4.3 — Dynamic CoG/ZMP margin inside 6-point support polygon (left) and J1–J5 gravity/contact torque demand vs. Damiao limits (right).</div>
</div>

<div class="callout">
  <b>Quantitative Torque Takeaway:</b> At full horizontal stretch (<code>worst_case</code>), unassisted <code>J2</code> gravity torque reaches <b>37.2 N·m</b>—exceeding the 20 N·m continuous rating of <code>DM-J8009P-2EC</code>. Adding the <b><code>ARM-03</code> Suspa C16 gas spring (≥18 N·m counterbalance)</b> lowers <code>J2</code> demand to <b>19.2 N·m</b>, keeping it safely within continuous thermal limits.
</div>

<div class="page-break"></div>

<!-- PAGE 9: TANKS, BODY & BRUSHES -->
<h2>5. Tanks, Fluidics, Body Shells &amp; Brush Systems Across Global Robots</h2>
<p>Field failures in restroom robotics overwhelmingly trace back to <b>water leaks, hair-jammed squeegees, Mecanum wheel slip, and tank starvation</b> rather than software bugs. Figure 5.1 maps the global design space across fluid storage, chassis drives, and floor/fixture brush mechanics.</p>

<div class="fig-box">
  <img src="{img08}" alt="Subsystem Variations Tanks Body Drives and Brushes"/>
  <div class="fig-cap">Figure 5.1 — Subsystem taxonomy across tank designs, base drive topologies, and floor/fixture brush geometries.</div>
</div>

<div class="two-col">
  <div class="fig-box-light" style="margin:0;">
    <img src="{s09}" alt="Rotary Disc vs Cylindrical Roller Deck"/>
    <div class="fig-cap">Figure 5.2 — Why a Ø100 mm cylindrical roller + upstream debris hopper beats a Ø300 mm rotary disc in narrow washroom wheelbases.</div>
  </div>
  <div class="fig-box-light" style="margin:0;">
    <img src="{s10}" alt="4-Archetype Decision Heatmap"/>
    <div class="fig-cap">Figure 5.3 — Capability heatmap across the 4 industrial robot archetypes (ADR-001 study).</div>
  </div>
</div>

<div class="page-break"></div>

<!-- PAGE 10: SUBSYSTEM TABLE + ADR-001 WORKFLOW & GATES -->
<h3>5.1 Subsystem Selection Matrix &amp; Clean-Sheet ADR-001 Decision Gates</h3>
<table>
  <thead>
    <tr>
      <th>Subsystem</th>
      <th>Variation A</th>
      <th>Variation B</th>
      <th>Variation C</th>
      <th>Engineering Winner for SH-WR1</th>
    </tr>
  </thead>
  <tbody>
    <tr><td><b>Water Tanks</b></td><td><b>Twin Rigid HDPE</b> (10–25 L clean + 12–28 L dirty; <i>R3, CC1, SH-WR1M</i>)</td><td><b>Flexible TPU Bladder</b> inside one shared outer shell (~35% space gain)</td><td><b>Minimal Tanks + 173°C Steam</b> (<i>Abluo</i>) or mist-only</td><td><b>Twin Rigid HDPE + Auto-Dock Refill/Drain</b> (India hard water &amp; hair sludge make bladders hard to clean)</td></tr>
    <tr><td><b>Chassis &amp; Wheels</b></td><td><b>4-Wheel Mecanum</b> (<i>HYTRON, ugo Nova</i>): crabs sideways inside stalls</td><td><b>Mid-Axle Diff Drive + 4 Castors</b> (<i>SH-WR1M, CC1, Phantas</i>)</td><td><b>Wide Walk-Behind Base</b> (<i>KIRA B50, SD20</i>: 620–750 mm)</td><td><b>Mid-Axle Diff Rubber Drive + 4 Castors</b> (grips 20 mm wet granite steps without omni-roller slip)</td></tr>
    <tr><td><b>Floor Scrub Brush</b></td><td><b>Cylindrical Roller + Hopper</b> (Ø100 mm @ 1,350–1,450 RPM; <i>KIRA, CC1</i>)</td><td><b>Flat Rotary Disc</b> (Ø300–370 mm; <i>Phantas, R3, SH-WR1M V1</i>)</td><td><b>No Belly Brush</b> (arm-held pad/wand only; <i>Somatic, HYTRON</i>)</td><td><b>Ø100 × 320 mm Cylindrical Roller + Debris Hopper</b> (60% shorter deck; prevents hair streaks on squeegee)</td></tr>
    <tr><td><b>Arm Stowing</b></td><td><b>External Rear/Top Pedestal</b> (<i>HYTRON, Abluo</i>: 1,311–1,500 mm tall)</td><td><b>Carved Starboard Pocket</b> (<i>SH-WR1M</i>: 980 mm tall, Vortex cup)</td><td><b>Under-Hood Folding</b> (<i>Saros Z70</i>: light picking only)</td><td><b>Starboard Pocket w/ Vortex Self-Wash Basin</b> (keeps 430 mm width &amp; protects brush during travel)</td></tr>
  </tbody>
</table>

<h3>5.2 Clean-Sheet Packaging &amp; Open Engineering Gates (G-01 to G-03)</h3>
<div class="two-col">
  <div class="card">
    <h4>5-Step Operational Duty Split (ADR-001)</h4>
    <ul>
      <li><b>1. Threshold Climb:</b> Lift roller deck &amp; V-squeegee ≥22–25 mm across doorway strips.</li>
      <li><b>2. Open-Floor Scrub:</b> Belly roller cleans 85% open tile at 4–6.5 m²/min; hopper traps hair; rear vac dries floor.</li>
      <li><b>3. Fixture Sanitation:</b> 7-DOF arm cleans bowls, urinals, sinks &amp; mirrors (&lt;20–30 N loads).</li>
      <li><b>4. Behind-WC Halos:</b> Arm wand cleans 150 mm behind-pedestal corners.</li>
      <li><b>5. Auto-Dock Cycle:</b> Return to closet dock for waste dump, RO refill &amp; charging.</li>
    </ul>
  </div>
  <div class="card">
    <h4>Architectural Gates Before Clean-Sheet CAD</h4>
    <ul>
      <li><b>G-01 Width Envelope:</b> <code>440–460 mm</code> (tight cubicle fit, 10–12 L tanks) vs. <code>480–520 mm</code> (350–400 mm roller, 15–18 L tanks).</li>
      <li><b>G-02 Drive Topology:</b> Mid-axle rubber diff drive + 4 castors (wet threshold grip) vs. Mecanum (sideways stall shift, wet slip risk).</li>
      <li><b>G-03 Water Servicing:</b> Auto-dock refill/drain (enables 10–12 L compact body) vs. manual 18–22 L shift tanks.</li>
    </ul>
  </div>
</div>

<div class="callout" style="margin-top:8px;">
  <b>Prototype v1 vs. V2 Clean-Sheet Summary:</b> Keeping V1 on the existing <code>SH-WR1M</code> Monolith envelope (430 mm width, 96.1 kg dry) validates navigation, doorway clearance, and 7-DOF quick-change fixture scrubbing quickly; V2 transitions the underbody from the Ø300 mm disc to the ADR-001 <b>Ø100 × 320 mm cylindrical roller + hair hopper</b>.
</div>

<div class="page-break"></div>

<!-- PAGE 11: INDIA FEASIBILITY + SOURCING + ROADMAP -->
<h2>6. India Feasibility &amp; Supply Chain: Can We Build &amp; Deploy This in India?</h2>
<p>Most Western/Singapore restroom robots (<i>Somatic, HYTRON, Abluo</i>) assume dry carpeted corridors, wall-hung EWCs only, soft low-TDS water, and zero hanging bidet hoses. Deploying successfully in India requires deliberate adaptation—and <b>~75–95% of structural, tank, fluidic, and PCB hardware can be manufactured or sourced locally in India</b>.</p>

<div class="fig-box">
  <img src="{img09}" alt="India Deployment Reality Check and Sourcing Matrix"/>
  <div class="fig-cap">Figure 6.1 — Five critical Indian washroom realities (left) mapped against local Indian manufacturing vs. import feasibility (right).</div>
</div>

<table style="margin-top:8px;">
  <thead>
    <tr>
      <th>Indian Washroom Challenge</th>
      <th>Technical Impact on Imported Designs</th>
      <th>Mandatory SH-WR1 Engineering Adaptation</th>
    </tr>
  </thead>
  <tbody>
    <tr><td><b>Mixed EWC + Indian Squat Pans (Orissa Pans)</b></td><td>Standard NBC 2016 stalls (900×1200 mm) mix floor-level squat pans and open drains with EWCs.</td><td>Lower arm travel down to <code>Z = 0–150 mm</code>; IP67 lower chassis skirt; water-tight wheel shaft seals.</td></tr>
    <tr><td><b>Hanging Health Faucets (Jet Spray Hoses)</b></td><td>Flexible handheld bidet hoses hang beside almost every Indian EWC—major arm snag hazard.</td><td>Train CV segmentation (<code>CAM-01/02</code>) to map hoses as no-go zones; add wrist F/T (<code>SEN-01</code>) snag cutoff.</td></tr>
    <tr><td><b>Wet Flooded Floors &amp; 15–25 mm Granite Steps</b></td><td>Indian restrooms are wet-washed; raised granite doorway strips stall Mecanum omni-wheels.</td><td>Use <b>rubber mid-axle differential tires</b> + <code>≥22–25 mm</code> mechanical lift on roller deck &amp; V-squeegee.</td></tr>
    <tr><td><b>High TDS Hard Water (300–800+ ppm)</b></td><td>Borewell/municipal hardness rapidly scales titanium <code>EO/HOCl</code> cells and 173°C boilers.</td><td>Add <b>inline RO / softener cartridge</b> inside Auto-Dock (<code>DCK-02</code>) + reverse-polarity self-cleaning EO cell.</td></tr>
    <tr><td><b>Harsh HCl &amp; Hypochlorite Cleaners</b></td><td>Strong acidic toilet cleaners pit bare 6061 aluminum and swell standard NBR O-rings.</td><td>Use <b>HDPE/PP</b> tanks, <b>SS316</b> fasteners, <b>Viton (FKM)/EPDM</b> seals, and silicone wrist bellows (<code>EXC-05</code>).</td></tr>
  </tbody>
</table>

<div class="page-break"></div>

<h3>6.1 India Manufacturing Possibilities &amp; Phased SH-WR1 Execution Roadmap</h3>
<div class="two-col" style="margin-bottom:8px;">
  <div class="card">
    <h4>Build / Source in India Today (75–95% Local)</h4>
    <ul>
      <li><b>Local Manufacturing:</b> Custom rotomolded HDPE tanks (Pune/Gujarat/Bengaluru/Chennai), <code>SS316</code> &amp; CNC 6061-T6 chassis, <code>24V/48V LiFePO4</code> battery packs, 6-layer <code>PIB1</code> PCBAs + wire harnesses, nylon/silicone brush heads &amp; rubber V-squeegees.</li>
      <li><b>Local Industrial Distributors:</b> <code>HGR15</code> rails &amp; <code>SFU1605</code> screws (Hiwin/THK), <code>24V</code> diaphragm pumps &amp; valves, <i>Jetson Orin Nano</i>, <i>RPLIDAR S2L</i>, <i>Orbbec Gemini 335</i>. (Indian AMR leader <b>Peppermint Robotics, Pune</b> proves viability.)</li>
    </ul>
  </div>
  <div class="card">
    <h4>Import / Custom Hybrid &amp; Recommended Execution</h4>
    <ul>
      <li><b>Import Items:</b> <i>Damiao</i> QDD actuators (<code>DM-J8009P-2EC</code>), 6-axis wrist F/T sensors, 2-stage wet vac turbines (<i>Ametek Lamb</i>), reverse-polarity <code>EO/HOCl</code> cells, and <i>Weipu</i> IP68 pins (pair with Indian CNC bayonet ring to cut coupler cost ~65%).</li>
      <li><b>Phased Build:</b> <b>V1</b> locks 24V/48V rail + <code>ARM-03</code> gas spring + curved J-brush + rigid 2F utility clamp; <b>V2</b> upgrades floor deck to <b>Ø100 mm cylindrical roller + hair hopper + RO Auto-Dock</b>.</li>
    </ul>
  </div>
</div>

<div class="fig-box">
  <img src="{img02}" alt="SH-WR1M Articulated Poses and Exploded Architecture" style="max-height: 112mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 6.2 — Reference SH-WR1M working pose sequence (Stowed inside Vortex basin, Low WC reach, High Mirror reach) and 6-layer exploded assembly.</div>
</div>

</body>
</html>
"""


def compile_pdf(pdf_out: Path, copy_to_downloads: bool = True) -> Path:
    """Write HTML to temporary build file and print to PDF via headless Chrome."""
    pdf_out.parent.mkdir(parents=True, exist_ok=True)
    tmp_html = pdf_out.with_suffix(".build.html")
    tmp_html.write_text(build_html_document(), encoding="utf-8")

    cmd = [
        "google-chrome",
        "--headless=new",
        "--disable-gpu-sandbox",
        "--no-pdf-header-footer",
        f"--print-to-pdf={pdf_out}",
        tmp_html.resolve().as_uri(),
    ]
    subprocess.run(cmd, check=True, capture_output=True, text=True)
    tmp_html.unlink(missing_ok=True)

    if copy_to_downloads and DOWNLOADS_PDF.parent.exists():
        shutil.copy2(pdf_out, DOWNLOADS_PDF)
    return pdf_out


def main() -> None:
    parser = argparse.ArgumentParser(description="Compile SH-WR1 comprehensive benchmark PDF.")
    parser.add_argument("--out", type=Path, default=DEFAULT_PDF, help="Output PDF path")
    parser.add_argument("--no-downloads-copy", action="store_true", help="Skip copying to ~/Downloads")
    args = parser.parse_args()

    out = compile_pdf(args.out, copy_to_downloads=not args.no_downloads_copy)
    print(f"Compiled PDF: {out} ({out.stat().st_size} bytes)")
    if not args.no_downloads_copy and DOWNLOADS_PDF.exists():
        print(f"Copied PDF to Downloads: {DOWNLOADS_PDF} ({DOWNLOADS_PDF.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
