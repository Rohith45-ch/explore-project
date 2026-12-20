#!/usr/bin/env python3
"""Generate the formal 15-section SH-WR1 Project Report (Markdown + A4 Portrait PDF)
strictly aligned with Project_Report_Characteristics_and_Contents.pdf.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import shutil
import subprocess

REPO_ROOT = Path(__file__).resolve().parents[2]
IMAGES_DIR = REPO_ROOT / "docs" / "reports" / "images"
DEFAULT_PDF = REPO_ROOT / "docs" / "reports" / "SH-WR1-Formal-Project-Report.pdf"
DEFAULT_MD = REPO_ROOT / "docs" / "reports" / "SH-WR1-Formal-Project-Report.md"


def _img_uri(fname: str) -> str:
    p = IMAGES_DIR / fname
    if not p.exists():
        raise FileNotFoundError(f"Missing required image: {p}")
    return p.resolve().as_uri()


def build_html() -> str:
    """Return print-ready A4 Portrait HTML covering Sections 1-15 with matching Index."""
    f04 = _img_uri("04_stability_cog_and_torques.png")
    f25 = _img_uri("25_v2_4versions_3d_comparison.png")
    f26 = _img_uri("26_vacuum_wet_vs_dry_3d_cutaway.png")
    f27 = _img_uri("27_v2_cad_internals_and_mirror_reach.png")
    f28 = _img_uri("28_siva_sanibot_top_arm_reference.png")
    f29 = _img_uri("29_mnc_dry_restroom_and_disc_vs_roller.png")
    f30 = _img_uri("30_rohith_target_stack_and_version_metrics.png")

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>SH-WR1 Autonomous Washroom-Cleaning Robot — Formal Project Report</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 12mm 13mm 14mm 13mm;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    font-family: "DejaVu Sans", "Liberation Sans", Arial, sans-serif;
    color: #0f172a;
    background: #ffffff;
    font-size: 9.1pt;
    line-height: 1.42;
  }}
  .page {{
    page-break-after: always;
    position: relative;
    min-height: 264mm;
    padding-bottom: 12mm;
  }}
  .page:last-child {{ page-break-after: auto; }}
  .run-head {{
    display: flex; justify-content: space-between; align-items: center;
    font-size: 7.5pt; color: #64748b; border-bottom: 1px solid #cbd5e1;
    padding-bottom: 3px; margin-bottom: 8px;
  }}
  .run-foot {{
    position: absolute; bottom: 0; left: 0; right: 0;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 7.5pt; color: #64748b; border-top: 1px solid #cbd5e1;
    padding-top: 3px;
  }}
  h1.doc-title {{ font-size: 21pt; color: #14532d; font-weight: 800; line-height: 1.2; margin-bottom: 6px; }}
  h2.sec-title {{
    font-size: 12pt; color: #14532d; font-weight: 800;
    border-left: 4px solid #16a34a; background: #f0fdf4;
    padding: 5px 10px; margin-bottom: 7px; border-radius: 3px;
  }}
  h3.sub-title {{ font-size: 9.8pt; color: #166534; font-weight: 700; margin: 7px 0 4px 0; }}
  p {{ margin-bottom: 5px; }}
  ul {{ padding-left: 16px; margin-bottom: 6px; }}
  li {{ margin-bottom: 2.5px; }}
  table {{ width: 100%; border-collapse: collapse; font-size: 8.1pt; margin-bottom: 7px; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; vertical-align: top; }}
  th {{ background: #15803d; color: #ffffff; font-weight: 700; }}
  tr:nth-child(even) td {{ background: #f8fafc; }}
  .cover-box {{
    border: 2px solid #15803d; border-radius: 8px; padding: 18px 20px;
    background: linear-gradient(180deg, #f0fdf4 0%, #ffffff 42%);
    margin-top: 14px; margin-bottom: 14px;
  }}
  .cover-kicker {{
    font-size: 9pt; font-weight: 700; color: #15803d; text-transform: uppercase;
    letter-spacing: 0.8px; margin-bottom: 6px;
  }}
  .cover-sub {{ font-size: 10.5pt; color: #334155; margin-bottom: 12px; }}
  .callout {{
    border-radius: 5px; padding: 7px 10px; font-size: 8.4pt; line-height: 1.38; margin-bottom: 7px;
  }}
  .c-green {{ background: #f0fdf4; border: 1px solid #86efac; border-left: 4px solid #16a34a; color: #14532d; }}
  .c-amber {{ background: #fffbeb; border: 1px solid #fcd34d; border-left: 4px solid #d97706; color: #78350f; }}
  .c-blue {{ background: #f0f9ff; border: 1px solid #7dd3fc; border-left: 4px solid #0284c7; color: #0c4a6e; }}
  .grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 6px; }}
  .card {{ border: 1px solid #cbd5e1; border-radius: 5px; padding: 7px 9px; background: #f8fafc; }}
  .card h4 {{ font-size: 8.8pt; color: #14532d; margin-bottom: 3px; border-bottom: 1px solid #e2e8f0; padding-bottom: 2px; }}
  .fig {{
    width: 100%; max-height: 108mm; object-fit: contain;
    border: 1px solid #334155; border-radius: 5px; background: #080d18;
    display: block; margin: 4px auto 3px auto;
  }}
  .fig-sm {{
    width: 100%; max-height: 82mm; object-fit: contain;
    border: 1px solid #334155; border-radius: 5px; background: #080d18;
    display: block; margin: 3px auto 3px auto;
  }}
  .cap {{ font-size: 7.7pt; color: #475569; text-align: center; margin-bottom: 6px; font-style: italic; }}
  code {{ background: #e2e8f0; padding: 0 3px; border-radius: 3px; font-size: 7.7pt; font-family: "DejaVu Sans Mono", monospace; }}
  .num {{ text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }}
</style>
</head>
<body>

<!-- PAGE 1: SECTION 1 - TITLE PAGE -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <div class="cover-box">
    <div class="cover-kicker">Formal Engineering Project Report (15-Section Standard)</div>
    <h1 class="doc-title">SH-WR1 Autonomous Washroom-Cleaning Robot</h1>
    <div class="cover-sub">
      Grade-A MNC, High-Rise Skyscraper &amp; Mall Hybrid Architecture Update — Integrating Baseline Audit (<code>SH-WR1M</code>),
      160-Part V2 Hybrid CAD, Wet/Dry Vacuum Separation Proof, 4 Architecture Versions (V1–V4), and Top-Layer Detachable-Brush Stack (Inspired by Siva's <code>SANIBOT-X1</code>)
    </div>
    <table>
      <tr><th style="width:28%">Document Field</th><th>Details</th></tr>
      <tr><td><b>Project Name</b></td><td>SH-WR1 Autonomous Commercial Washroom-Cleaning Robot (V1/V2/Target Hybrid)</td></tr>
      <tr><td><b>Client / Target Segment</b></td><td>Grade-A MNC Corporate Offices, High-Rise Skyscrapers &amp; Shopping Malls</td></tr>
      <tr><td><b>Prepared By</b></td><td>SH-WR1 Robotics &amp; Systems Engineering Team (Rohith Kumar C., Siva P., &amp; Contributors)</td></tr>
      <tr><td><b>Report Number</b></td><td><code>SH-WR1-PR-2026-V2</code> (Revision 2.0)</td></tr>
      <tr><td><b>Issue Date</b></td><td>2026-12-20</td></tr>
      <tr><td><b>Project Stage</b></td><td>Phase 3 Simulation &amp; Digital CAD Verification (Pre-Hardware Rig Procurement)</td></tr>
    </table>
  </div>

  <h3 class="sub-title">Purpose of This Report</h3>
  <p>
    This report provides management, engineering reviewers, and project sponsors with a complete, source-verified record of the
    SH-WR1 robot project: operational background, measurable objectives, updated scope for Grade-A commercial facilities,
    technical architecture across four evaluated versions, phased schedule, item-wise budget, resource plan, risk mitigation,
    safety compliance, quantitative findings, and recommended next actions.
  </p>

  <h3 class="sub-title">Document Control &amp; Verification Basis</h3>
  <table>
    <thead><tr><th>Verification Source</th><th>Status / Evidence</th><th>Reference</th></tr></thead>
    <tbody>
      <tr><td>Automated Test Suite (<code>pytest</code>)</td><td><b>12 passed in 0.49 s</b> (kinematics, Jacobian, ZMP, torques, URDF, perception, FSM)</td><td><code>tests/</code></td></tr>
      <tr><td>Phase 3 Kinematic &amp; Stability Analysis</td><td>Verified <code>SH-WR1M</code> baseline limits, mirror shortfall (<code>225.83 mm</code>), <code>ARM-03</code> requirement</td><td><code>sim/scripts/run_phase3_analysis.py</code></td></tr>
      <tr><td>V2 Hybrid CAD &amp; 4-Version WebGL QA</td><td><code>160</code> parts / <code>12</code> layers &amp; <code>152</code> non-dock templates verified via Chrome CDP (<code>0</code> JS errors)</td><td><code>cad/sh_wr1_v2/</code></td></tr>
      <tr><td>Siva Team CAD Reference</td><td>Reviewed <code>SANIBOT-X1</code> (<code>764&times;452&times;1,414 mm</code>, <code>691</code> parts, top-mounted 6-DOF arm)</td><td><code>Psiva-creator/Sanatizing_Bot_V1_V2</code></td></tr>
    </tbody>
  </table>

  <div class="callout c-green">
    <strong>Provenance &amp; Consistency Standard:</strong> All currency values use Indian Rupee format (<code>&#8377;X,XX,XXX</code> ex-GST).
    Confirmed CAD/test figures are separated explicitly from engineering assumptions (<code>[EST]</code>) and open user decisions (<code>[PENDING]</code>).
  </div>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 1 of 12</span></div>
</div>

<!-- PAGE 2: SECTION 2 - INDEX -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">2. Index (Table of Contents)</h2>
  <p>All section page numbers below match the final paginated layout of this 12-page report.</p>
  <table>
    <thead>
      <tr><th style="width:10%">Section</th><th style="width:36%">Section Title</th><th style="width:44%">Contents Covered</th><th style="width:10%; text-align:center">Page</th></tr>
    </thead>
    <tbody>
      <tr><td><b>1</b></td><td>Title Page</td><td>Project name, client segment, authors, report number, date, verification basis</td><td style="text-align:center"><b>1</b></td></tr>
      <tr><td><b>2</b></td><td>Index</td><td>Complete section directory synchronized to final page numbers</td><td style="text-align:center"><b>2</b></td></tr>
      <tr><td><b>3</b></td><td>Executive Summary</td><td>One-page summary: project scope, cost, duration, key findings, recommendation</td><td style="text-align:center"><b>3</b></td></tr>
      <tr><td><b>4</b></td><td>Introduction and Background</td><td>Problem need, MNC/skyscraper/mall washroom shift, prior team work</td><td style="text-align:center"><b>4</b></td></tr>
      <tr><td><b>5</b></td><td>Objectives</td><td>Measurable engineering, cleaning, doorway, runtime, and safety targets</td><td style="text-align:center"><b>4</b></td></tr>
      <tr><td><b>6</b></td><td>Scope of Work</td><td>Included capabilities vs. explicit exclusions (plus MNC workflow plate)</td><td style="text-align:center"><b>5</b></td></tr>
      <tr><td><b>7</b></td><td>Methodology / Technical Details</td><td>Design basis, V2 CAD, Siva top-arm reference, Rohith target stack &amp; open locks</td><td style="text-align:center"><b>6–7</b></td></tr>
      <tr><td><b>8</b></td><td>Project Plan and Schedule</td><td>4-phase execution plan, milestones, durations, and sequence</td><td style="text-align:center"><b>8</b></td></tr>
      <tr><td><b>9</b></td><td>Cost Estimate and Budget</td><td>Item-wise BOM (V1 clean, V2 deltas, V2-Lite vs V2-Full), funding &amp; payment gates</td><td style="text-align:center"><b>9</b></td></tr>
      <tr><td><b>10</b></td><td>Resources</td><td>Manpower roles, engineering equipment, materials, and responsibility matrix</td><td style="text-align:center"><b>8</b></td></tr>
      <tr><td><b>11</b></td><td>Risk Assessment</td><td>Technical, safety, cost, and schedule risks with concrete mitigations</td><td style="text-align:center"><b>10</b></td></tr>
      <tr><td><b>12</b></td><td>Safety, Quality &amp; Statutory Compliance</td><td>Hardware STO, DPDP privacy kill switch, IP65/IP67, quality gates, approvals</td><td style="text-align:center"><b>10</b></td></tr>
      <tr><td><b>13</b></td><td>Findings and Analysis</td><td>Wet/dry vacuum proof, 4-version 3D comparison, verified calculations &amp; tests</td><td style="text-align:center"><b>11</b></td></tr>
      <tr><td><b>14</b></td><td>Conclusions and Recommendations</td><td>Decision summary and prioritized action plan (P0–P3)</td><td style="text-align:center"><b>12</b></td></tr>
      <tr><td><b>15</b></td><td>Annexures &amp; Sign-Off</td><td>Calculations summary, visual figure index, reference docs, review sign-off block</td><td style="text-align:center"><b>12</b></td></tr>
    </tbody>
  </table>

  <div class="callout c-blue">
    <strong>Interactive 3D Companion Viewers (Included in Repository):</strong>
    <ul style="margin-top:4px; margin-bottom:0">
      <li><code>cad/sh_wr1_v2/sh_wr1_v2_versions_visualizer.html</code> — 4-Version synchronized 3D comparison studio (V1–V4).</li>
      <li><code>cad/sh_wr1_v2/sh_wr1_v2_autocad_3d_viewer.html</code> — Full 160-part V2 interactive AutoCAD studio with live FK, CoG &amp; .STL/.DXF export.</li>
      <li><code>cad/sh_wr1_v2/sh_wr1_v2_vacuum_only_viewer.html</code> — Isolated wet &amp; dry vacuum airflow and clearance visualizer.</li>
    </ul>
  </div>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 2 of 12</span></div>
</div>

<!-- PAGE 3: SECTION 3 - EXECUTIVE SUMMARY (ONE PAGE) -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">3. Executive Summary</h2>
  <p>
    <strong>Project Overview:</strong> SH-WR1 is an autonomous commercial washroom-cleaning robot engineered to clean
    multi-stall restrooms in <b>Grade-A MNC offices, high-rise skyscrapers, and shopping malls</b>. It combines floor cleaning
    and 3D fixture sanitation (wall-hung WCs, urinals, vanity counters, mirrors) inside a narrow chassis (<code>&le; 460 mm</code> body width)
    capable of clearing standard <code>600 mm</code> partition doorways and docking inside floor-level janitor closets (<code>DCK-02</code>).
  </p>

  <table>
    <thead><tr><th style="width:24%">Summary Parameter</th><th>Verified Baseline / Target Status</th></tr></thead>
    <tbody>
      <tr><td><b>Target Environment</b></td><td>Grade-A MNCs, skyscrapers &amp; malls ("Dry-Restroom" standard: wall-hung fixtures, zero-threshold floors, <b>no stall floor drains</b>).</td></tr>
      <tr><td><b>Prototype Budget (ex-GST)</b></td><td>Clean V1 baseline: <code>&#8377;6,81,279</code> total (<code>&#8377;6,36,999</code> onboard). V2-Lite (no port dry HEPA): <code>&#8377;7,97,157</code> onboard. V2-Full Hybrid: <code>&#8377;8,25,657</code> onboard / <code>&#8377;8,78,737</code> total (incl. dock). Pilot 100-unit target: <code>~&#8377;5,50,000–&#8377;6,10,000</code> <code>[EST]</code>.</td></tr>
      <tr><td><b>Schedule &amp; Duration</b></td><td>Estimated <b>20–24 weeks</b> across 4 gated phases from spec lock &amp; CAD freeze (Weeks 1–4) through dual test rigs (Weeks 5–14) to integrated prototype &amp; MNC pilot (Weeks 15–24) <code>[EST]</code>.</td></tr>
      <tr><td><b>Current Readiness</b></td><td>Phase 3 simulation &amp; 3D digital CAD verified (<code>12/12 pytest</code> passing; <code>160</code>-part V2 CAD &amp; <code>152</code>-template 4-version 3D studio verified with <code>0</code> WebGL errors). Physical hardware not yet fabricated.</td></tr>
    </tbody>
  </table>

  <h3 class="sub-title">Main Engineering Findings</h3>
  <ul>
    <li><b>Drain-Dumping Does Not Work in MNCs/Malls:</b> Multi-story commercial stalls generally lack floor drains, and leaving wet tile causes slip liability. Cleaning must run <b>Pass 1 Dry Pickup &rarr; Pass 2 Fixtures &rarr; Pass 3 Low-Moisture Scrub + Bone-Dry Squeegee Vacuum</b>.</li>
    <li><b>Wet Recovery &amp; Dry Vacuum Cannot Share One Filter/Blower:</b> Mixing damp lint into dry suction creates sludge plugs and ruins <code>H13 HEPA</code> filters. V2 uses separate blowers (<code>Domel 758</code> dry thru-flow vs. <code>Domel 457</code> wet bypass), adding <code>+4.60 kg</code> and <code>&#8377;28,500</code> with tight <code>8.8–12.0 mm</code> clearances.</li>
    <li><b>V1-Lite vs. V3 Modular Pod vs. Selected Top-Arm Stack:</b> Dropping the port dry-HEPA tower saves <code>4.60 kg</code> and <code>&#8377;28,500</code> (using a <code>0.8 L</code> dry hopper instead). However, the latest project direction locks in <b>Dry Vacuum + Rotary Disc Scrub + a Siva-inspired Top-Layer 6-DOF Arm with Detachable Brushes</b>.</li>
    <li><b>Disc Scrub Collision Must Be Solved Before Fabrication:</b> A <code>&Oslash;300 mm</code> disc clashed with front castors by <code>46.61 mm</code> in <code>SH-WR1M</code> (<code>620&times;430 mm</code>). Using either <b>Twin &Oslash;170 mm discs</b> (<code>~660 mm</code> frame) or a <b>Single &Oslash;300 mm disc on a ~750 mm frame</b> resolves the collision cleanly.</li>
  </ul>

  <div class="callout c-green">
    <strong>Primary Recommendation:</strong> (1) Immediately lock the two remaining design choices — <b>Twin &Oslash;170 mm vs. Single &Oslash;300 mm disc</b> and the exact meaning of <b>"Vacuum Hand / Ejecting"</b>; (2) freeze the unified Top-Layer Arm + Dry Vac + Disc Scrub CAD with an enclosed rear brush door; and (3) validate mobility/floor cleaning (<b>Rig A</b>) and arm/brush exchange (<b>Rig B</b>) independently before building the full chassis.
  </div>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 3 of 12</span></div>
</div>

<!-- PAGE 4: SECTION 4 - INTRODUCTION & BACKGROUND + SECTION 5 - OBJECTIVES -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">4. Introduction and Background</h2>
  <p>
    Commercial restrooms in <b>MNC corporate campuses, high-rise office towers, and shopping malls</b> demand frequent sanitation
    cycles to eliminate urine drips, soap film, tracked-in dust, hair, and paper-towel litter. Conventional autonomous robots force
    facility teams to buy separate floor scrubbers (e.g., <i>Phantas</i>, <i>Pudu CC1</i>, <i>Peppermint SD20</i>) and fixture-arm robots
    (e.g., <i>Primech HYTRON</i>, <i>HiveBotics Abluo</i>, <i>Somatic BCR</i>), increasing CapEx and crowding narrow restroom bays.
  </p>
  <p>
    <b>Previous Project Work &amp; Evolution:</b>
  </p>
  <ul>
    <li><b>Phase 1–2 Baseline (<code>SH-WR1M</code> Monolith):</b> Created a <code>620 &times; 430 &times; 980 mm</code> (<code>96.11 kg</code>) 133-part CAD prototype and 48-item BOM (<code>&#8377;6,90,779</code> raw / <code>&#8377;6,81,279</code> clean). Audits uncovered 8 blockers (voltage conflict, <code>LFT-01/02</code> overloads, <code>225.83 mm</code> mirror shortfall, and <code>&Oslash;300 mm</code> disc castor overlap).</li>
    <li><b>V2 Hybrid Upgrade (<code>SH-WR1 V2</code>):</b> Resolved all 8 audit blockers inside a <code>660 &times; 460 &times; 1,050 mm</code> (<code>130.61 kg</code>) 160-part CAD model adding a cylindrical scrub deck, port dry HEPA vacuum, <code>48 V / 24 V</code> split power, and 5-tool starboard pocket.</li>
    <li><b>Team Reference (Siva's <code>SANIBOT-X1</code>):</b> Teammate Siva (<code>Psiva-creator/Sanatizing_Bot_V1_V2</code>) developed a <code>764 &times; 452 &times; 1,414 mm</code>, 691-part CAD with a <b>top-mounted 6-DOF arm</b>, <code>ISO</code> quick-changer, 4-slot rear brush rack, and <code>7.5 bar</code> ejection fluidics.</li>
    <li><b>2026-12-19/20 Operational Pivot:</b> Clarified that the target market is <b>MNCs, skyscrapers, and malls</b> (not wet-flooded squat-pan washrooms), and converged on combining <b>Dry Vacuum + Disc Scrub + Siva-inspired Top-Layer Detachable Arm</b>.</li>
  </ul>

  <h2 class="sec-title" style="margin-top:8px">5. Objectives (Measurable Targets)</h2>
  <table>
    <thead><tr><th style="width:24%">Objective Area</th><th style="width:32%">Measurable Target / KPI</th><th style="width:44%">Verification Criterion</th></tr></thead>
    <tbody>
      <tr><td><b>Doorway &amp; Stall Access</b></td><td>Body width <code>&le; 460 mm</code> (target <code>&le; 500 mm</code> max)</td><td>Clears <code>600 mm</code> partition doors with <code>&ge; 70 mm/side</code>; turns inside commercial stalls.</td></tr>
      <tr><td><b>3D Fixture Reach</b></td><td><code>Z = 0.35 m</code> WC bowl up to <code>Z &ge; 1.55 m</code> mirror</td><td>IK tip error <code>&le; 1.0 mm</code> (<code>1.70 m</code> verified in V2 CAD); zero self-collision.</td></tr>
      <tr><td><b>Dry + Wet Floor Quality</b></td><td>Dry pickup first + <code>&ge; 88%</code> water pickup</td><td>Removes hair/dust/tissue prior to scrub; tile dries in single pass with zero puddles.</td></tr>
      <tr><td><b>Cycle Time &amp; Runtime</b></td><td><code>~33.5 min</code> / <code>25 m&sup2;</code> room; <code>&ge; 4.5 h</code> mixed</td><td><code>48 V 40 Ah</code> (<code>1,920 Wh</code> / <code>1,632 Wh</code> usable); <code>&ge; 2</code> rooms per <code>12 L</code> refill via <code>DCK-02</code>.</td></tr>
      <tr><td><b>Hygiene Segregation</b></td><td><code>0%</code> fecal-to-vanity cross-transfer</td><td>Dedicated detachable brushes per fixture zone + enclosed drip-guarded storage + rinse bay.</td></tr>
      <tr><td><b>Safety &amp; Privacy</b></td><td>Zero uncommanded motion; <code>DPDP</code> compliant</td><td>Dual-channel <code>G7SA</code> hardware STO; <code>mmWave</code> occupancy + hardware camera power cut.</td></tr>
    </tbody>
  </table>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 4 of 12</span></div>
</div>

<!-- PAGE 5: SECTION 6 - SCOPE OF WORK -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">6. Scope of Work</h2>
  <div class="grid-2">
    <div class="card">
      <h4>Included in Project Scope</h4>
      <ul>
        <li><b>Grade-A Commercial Restrooms:</b> Wall-hung EWCs, sensor urinals, granite/quartz vanity counters, basins, chrome faucets, mirrors, and tile/stone floors.</li>
        <li><b>Sequential Dry &amp; Wet Floor Cleaning:</b> Pre-scrub dry dust/hair/tissue vacuuming followed by rotary disc scrubbing and instant V-squeegee recovery.</li>
        <li><b>Top-Layer Arm &amp; Detachable Tooling:</b> Top-mounted 6-DOF manipulator with quick-change wrist hub and zone-segregated brush heads.</li>
        <li><b>Utility-Closet Auto-Docking (<code>DCK-02</code>):</b> Automated <code>54.75 V 15 A</code> charging, clean water refill, wastewater drain, and optional RO/softener.</li>
        <li><b>Optional Corridor Dry Vacuuming:</b> Hard-floor mall walkways and low-pile carpeted corporate corridors (when port dry HEPA module is fitted).</li>
        <li><b>Autonomy, Safety &amp; Digital Twin:</b> ROS 2 navigation/manipulation stack, simulation verification, and interactive 3D CAD studios.</li>
      </ul>
    </div>
    <div class="card">
      <h4>Explicitly Excluded from Scope</h4>
      <ul>
        <li><b>Stall Floor-Drain Dumping:</b> Pushing bulk wash water into floor drain holes (absent in most high-rise stalls; causes slip hazards and drain clogs).</li>
        <li><b>Traditional Squat Pans &amp; <code>20 mm</code> Wet Steps:</b> Floor-level Orissa pans (<code>Z = 0.05 m</code>) and sharp flooded granite thresholds are excluded from MNC scope.</li>
        <li><b>Deep / High-Pile Carpets:</b> Rolling drag rises <code>~2.5&times;</code> and brush motors saturate without dedicated carpet-pile validation.</li>
        <li><b>Office Desks &amp; Cluttered Workstations:</b> Workstation wiping and personal item handling remain outside robot scope.</li>
        <li><b>External Skyscraper Glass Fa&ccedil;ades:</b> High-rise exterior curtain-wall cleaning requires wind/tether rigs and is excluded.</li>
        <li><b>Harsh <code>HCl</code> Acid Washdowns:</b> Restricted to approved neutral/mild commercial disinfectants and electrolysed <code>EO/HOCl</code> water.</li>
      </ul>
    </div>
  </div>
  <img class="fig" style="max-height:112mm" src="{f29}" alt="MNC Dry-Restroom Shift and Disc Scrub Packaging Fix"/>
  <div class="cap">Figure 1 (Plate 29): Shift from retired wet-India assumptions to MNC/Skyscraper/Mall Dry-Restroom workflow, plus Disc Scrub castor-collision solutions.</div>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 5 of 12</span></div>
</div>

<!-- PAGE 6: SECTION 7 - METHODOLOGY / TECHNICAL DETAILS (PART A) -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">7. Methodology / Technical Details (Part A: Design Basis &amp; CAD References)</h2>
  <p>
    <b>Design &amp; Engineering Standards:</b> Per CDC infection-control guidelines cited in <code>clean-sheet-scrub-deck-adr-001.md</code>,
    organic washroom soils shield microbes against passive UV-C or chemical mist alone; therefore, SH-WR1 uses
    <b>Mechanical Friction &rarr; Targeted Disinfectant &rarr; Vacuum Recovery</b>. Structural wet zones use passivated <code>SS316</code>
    and rotomolded <code>HDPE</code> with chemical-resistant <code>FKM (Viton)</code> / <code>EPDM</code> seals; the upper compute attic
    is sealed to <code>&ge; IP65</code> and the quick-change wrist hub to <code>IP67</code>.
  </p>
  <img class="fig-sm" src="{f27}" alt="V2 CAD Internals and Mirror Reach"/>
  <div class="cap">Figure 2 (Plate 27): Verified 160-part SH-WR1 V2 Hybrid CAD cutaway with DCK-02 dock (left) and Tool 5 reaching Z = 1,704.9 mm mirror plane with 0 collisions (right).</div>
  <img class="fig-sm" src="{f28}" alt="Siva SANIBOT-X1 Top-Arm Reference"/>
  <div class="cap">Figure 3 (Plate 28): Team reference SANIBOT-X1 (Psiva-creator) demonstrating the top-mounted 6-DOF arm and 4-slot rear detachable brush rack architecture.</div>
  <div class="callout c-blue">
    <strong>Key CAD Design Rules Derived:</strong> (1) Keep center of gravity low (<code>Z &approx; 303–339 mm</code>) via bottom-mounted <code>17.5 kg</code> <code>48 V 40 Ah</code> pack and gearmotors; (2) enforce <code>v &le; 0.15 m/s</code> base motion lock whenever the arm is un-stowed; and (3) enclose rear detachable brushes with a drip tray for mall corridors.
  </div>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 6 of 12</span></div>
</div>

<!-- PAGE 7: SECTION 7 - METHODOLOGY / TECHNICAL DETAILS (PART B) -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">7. Methodology / Technical Details (Part B: Target 3-Layer Stack &amp; Open Choices)</h2>
  <table>
    <thead><tr><th style="width:18%">Subsystem Layer</th><th style="width:44%">Selected Technical Specification</th><th style="width:38%">Engineering Rationale / Guardrail</th></tr></thead>
    <tbody>
      <tr>
        <td><b>Top Layer: Arm &amp; Detachable Brushes</b></td>
        <td>Top-deck <code>6-DOF</code> arm (<code>~850–900 mm</code> reach, Siva <code>SANIBOT-X1</code> style) + <code>ISO</code>/bayonet quick-change wrist + enclosed rear 4-to-5 slot brush rack (WC, Urinal, Basin/Wall, Mirror).</td>
        <td>Reaches <code>1.55 m+</code> mirrors without a <code>900 mm</code> Z-lift mast; rear enclosure + drip baffle prevents public bio-exposure in MNC hallways.</td>
      </tr>
      <tr>
        <td><b>Mid Layer: Power, Compute &amp; Fluidics</b></td>
        <td><code>48.0 V (15S) 40 Ah LiFePO4</code> + isolated <code>48 V &rarr; 24 V 40 A</code> DC-DC + <code>Jetson Orin Nano 8 GB</code> + <code>PIB1</code> MCU + <code>12 L / 14 L</code> HDPE tanks + isolated dry cyclone/<code>H13 HEPA</code>/<code>3.0 L</code> bin.</td>
        <td>Eliminates <code>32 V</code> <code>DM-J4340P</code> OVP conflict; physical divider wall protects dry <code>HEPA</code> media from wet-bay condensation/mist.</td>
      </tr>
      <tr>
        <td><b>Bottom Layer: Dry Vac &amp; Disc Scrub</b></td>
        <td>Front dry-vac intake (<code>Domel 758</code> <code>320 W</code> thru-flow) + Rotary Disc Scrubber + rear V-squeegee (<code>Domel 457</code> <code>360 W</code> bypass) + <code>4.5:1</code> rocker differential drive (<code>2&times; 200 W 48 V</code>).</td>
        <td>Pass 1 Dry Vac removes hair/paper before Pass 2 Disc Scrub; rocker keeps <code>63.1–67.4%</code> normal load on drive tires for wet-tile grip.</td>
      </tr>
    </tbody>
  </table>
  <img class="fig" style="max-height:105mm" src="{f30}" alt="Rohith Selected Stack and Version Metrics"/>
  <div class="cap">Figure 4 (Plate 30): Rohith's selected 3-layer target stack (left) and quantitative dry mass, lateral width, and onboard BOM comparison across V1–V4 (right).</div>

  <div class="callout c-amber">
    <strong>Two Open Design Locks Required Before Final CAD Generation <code>[PENDING]</code>:</strong>
    <ul style="margin-top:3px; margin-bottom:0">
      <li><b>Open Lock 1 — Disc Scrub Layout:</b> Confirm <b>Twin &Oslash;170 mm counter-rotating discs</b> (fits compact <code>~660 mm</code> body) vs. <b>Single &Oslash;300 mm disc</b> (requires stretching frame to <code>~750 mm</code> like Siva's <code>764 mm</code> chassis to clear front castors).</li>
      <li><b>Open Lock 2 — "Vacuum Hand / Ejecting" Definition:</b> Confirm whether this specifies (1) AI Vision/sensor <b>detecting</b> dry vs. wet waste, (2) a detachable <b>arm vacuum wand</b> for tight corners, (3) <b>auto-ejecting</b> dust bin / Siva-style <code>7.5 bar</code> wrist jet ejection, or a combination.</li>
    </ul>
  </div>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 7 of 12</span></div>
</div>

<!-- PAGE 8: SECTION 8 - PROJECT PLAN & SCHEDULE + SECTION 10 - RESOURCES -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">8. Project Plan and Schedule (Gated 4-Phase Roadmap <code>[EST]</code>)</h2>
  <p>
    <i>Note: Start/finish windows are expressed in relative project weeks from design-lock approval (<code>T0</code>) because formal procurement PO dates are pending sponsor budget release.</i>
  </p>
  <table>
    <thead><tr><th style="width:14%">Phase</th><th style="width:24%">Key Activities &amp; Sequence</th><th style="width:14%">Window <code>[EST]</code></th><th style="width:24%">Exit Milestone</th><th style="width:24%">Lead Owner</th></tr></thead>
    <tbody>
      <tr>
        <td><b>Phase 1:<br/>Spec &amp; CAD Lock</b></td>
        <td>Lock Disc layout &amp; Vacuum Hand spec; export native <code>.STEP</code> w/ true inertia; finalize vendor quotes for <code>37</code> <code>EST</code> BOM rows.</td>
        <td>Weeks 1–4<br/>(4 weeks)</td>
        <td>Zero-clash <code>.STEP</code> CAD + frozen BOM &amp; wiring schematic.</td>
        <td>Mechanical / CAD Lead + Systems Lead</td>
      </tr>
      <tr>
        <td><b>Phase 2:<br/>Rig A &amp; Rig B Build</b></td>
        <td><b>Rig A:</b> Base rocker drive + Dry Vac + Disc Scrub + V-squeegee.<br/><b>Rig B:</b> Top 6-DOF arm + enclosed brush rack bench rig.</td>
        <td>Weeks 5–12<br/>(8 weeks)</td>
        <td>Rig A clears <code>&ge; 88%</code> water pickup; Rig B completes <code>1,000</code> tool swaps.</td>
        <td>Mechatronics + Controls &amp; Tooling Leads</td>
      </tr>
      <tr>
        <td><b>Phase 3:<br/>Integration &amp; HIL</b></td>
        <td>Combine Rig A + Rig B into IP65 chassis; flash <code>PIB1</code> firmware, <code>ROS 2</code> Nav2/MoveIt 2, <code>G7SA</code> STO &amp; <code>DPDP</code> mmWave kill switch.</td>
        <td>Weeks 13–18<br/>(6 weeks)</td>
        <td>Full-system static/dynamic ZMP, thermal &amp; <code>IP65</code> spray sign-off.</td>
        <td>Robotics Software + Electronics Leads</td>
      </tr>
      <tr>
        <td><b>Phase 4:<br/>Dock &amp; MNC Pilot</b></td>
        <td>Build <code>DCK-02</code> closet dock; run endurance trials in mock/partner MNC washroom (wall-hung WC, urinal, vanity, mirror).</td>
        <td>Weeks 19–24<br/>(6 weeks)</td>
        <td><code>33.5 min</code> end-to-end washroom cycle validated cleanly.</td>
        <td>Full Team + Facility Pilot Partner</td>
      </tr>
    </tbody>
  </table>

  <h2 class="sec-title" style="margin-top:8px">10. Resources (Manpower, Equipment, Materials &amp; Ownership)</h2>
  <table>
    <thead><tr><th style="width:22%">Resource Category</th><th style="width:48%">Required Personnel / Equipment / Materials</th><th style="width:30%">Primary Responsibility</th></tr></thead>
    <tbody>
      <tr>
        <td><b>Core Engineering Team</b></td>
        <td>1 Mechanical/CAD Engineer, 1 Embedded/Power Engineer, 1 ROS 2/Controls Engineer, 1 AI/Perception Engineer, 1 Integration/QA Lead (<code>5</code> core contributors).</td>
        <td>CAD freeze, <code>PIB1</code> harness, firmware/<code>Nav2</code>/<code>MoveIt 2</code>, vision gating, and HIL testing.</td>
      </tr>
      <tr>
        <td><b>Lab &amp; Bench Equipment</b></td>
        <td>Bench power supply (<code>48 V 30 A</code>), oscilloscope, torque/force gauge, tile test-rig frame, <code>3D</code> printer, multimeter, Chrome/Gazebo workstation.</td>
        <td>Rig A wet recovery &amp; Rig B arm torque/tool-swap verification before chassis assembly.</td>
      </tr>
      <tr>
        <td><b>Key Fabrication Materials</b></td>
        <td>Passivated <code>SS316</code> sheet/tubing, CNC <code>6061-T6</code> links, rotomolded <code>HDPE</code> tanks, <code>FKM/EPDM</code> seals, 6-layer <code>ENIG</code> <code>PIB1</code> PCB, <code>15S LiFePO4</code> cells.</td>
        <td>Chemical resistance, structural stiffness, and India-local manufacturing (<code>~75–85%</code> feasible).</td>
      </tr>
    </tbody>
  </table>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 8 of 12</span></div>
</div>

<!-- PAGE 9: SECTION 9 - COST ESTIMATE AND BUDGET -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">9. Cost Estimate and Budget (INR ₹, ex-GST)</h2>
  <p>
    All monetary values below are harmonized in <b>Indian Rupees (₹, ex-GST)</b> from the 48-row baseline BOM
    (<code>subsystem-bom-and-bus-architecture.md</code>) and the V2 reconciliation in <code>sh-wr1-hybrid-robot-research.md</code>.
    Note that <code>11</code> of <code>48</code> baseline rows are <code>LIST</code> quotes and <code>37</code> rows are engineering estimates (<code>EST</code>) pending formal vendor RFQs.
  </p>

  <table>
    <thead><tr><th style="width:16%">Baseline / Upgrade Item</th><th style="width:52%">Scope &amp; Included Hardware</th><th style="width:16%" class="num">Amount (₹)</th><th style="width:16%">Basis / Scope</th></tr></thead>
    <tbody>
      <tr><td><b>Clean V1 Baseline</b></td><td>47 active rows from <code>SH-WR1M</code> BOM (removes anomalous <code>EXC-06 qty=0 &#8377;9,500</code>; includes <code>DCK-01/02</code> &amp; bench fixtures <code>&#8377;44,280</code>)</td><td class="num"><b>&#8377;6,81,279</b></td><td>Total (<code>&#8377;6,36,999</code> onboard)</td></tr>
      <tr><td><code>BAT-01 + DCK-01</code></td><td>Upgrade <code>25.6 V 30 Ah</code> &rarr; <code>48.0 V (15S) 40 Ah LiFePO4</code> + <code>100 A BMS</code> + <code>54.75 V 15 A</code> charger</td><td class="num">+&#8377;38,700</td><td><code>&#8377;34,500</code> on + <code>&#8377;4,200</code> dock</td></tr>
      <tr><td><code>48V&rarr;24V</code> &amp; Protection</td><td>Isolated <code>48 V &rarr; 24 V 40 A</code> DC-DC + <code>5 &Omega; 100 W</code> regen brake clamp + TVS/PDU upgrade</td><td class="num">+&#8377;11,500</td><td><code>EST</code> / Onboard</td></tr>
      <tr><td><code>DRV-01/04/05</code></td><td><code>2&times; 200 W 48 V</code> planetary BLDC + <code>4.5:1</code> rocker + fix <code>DRV-04</code> to <code>4&times; &Oslash;75 mm</code> twin castors</td><td class="num">+&#8377;17,300</td><td><code>EST</code> / Onboard</td></tr>
      <tr><td><code>SEN-02</code> Fix</td><td><code>qty 1 &rarr; qty 2</code> <code>RPLIDAR S2L</code> (matching dual diagonal CAD corners)</td><td class="num">+&#8377;26,358</td><td><code>LIST</code> / Onboard</td></tr>
      <tr><td><code>LFT-01/02 + FRM</code></td><td><code>900 mm</code> dual-<code>HGR15</code> + <code>600 mm</code> dual-rail + <code>660&times;460&times;1,050 mm</code> <code>SS316</code> sump/shrouds <i>(reduced if top arm removes mast)</i></td><td class="num">+&#8377;35,500</td><td><code>EST</code> / Onboard</td></tr>
      <tr><td>Wet Deck &amp; Tooling</td><td>Scrub deck + <code>Domel 457 48 V</code> + 5-tool two-tier upgrade + <code>12/14 L</code> HDPE tanks &amp; RO cell</td><td class="num">+&#8377;35,000</td><td><code>EST</code> / Onboard</td></tr>
      <tr><td><code>DCK-02</code> RO Cartridge</td><td>Inline RO/softener pre-treatment cartridge inside janitor-closet dock</td><td class="num">+&#8377;4,600</td><td><code>EST</code> / Offboard</td></tr>
      <tr style="background:#ecfdf5"><td><b>Subtotal: V1-Lite (No Port Dry HEPA)</b></td><td><b>Washroom-only build using <code>0.8 L</code> dry hopper + wet deck (excludes port dry HEPA pod)</b></td><td class="num"><b>&#8377;7,97,157</b></td><td><b>Onboard (<code>&#8377;8,50,237</code> total)</b></td></tr>
      <tr><td>Port Dry Vac Module</td><td><code>240 mm</code> drop shoe + <code>Domel 758 48 V</code> + cyclone + <code>H13 HEPA</code> + <code>3.0 L</code> bin + <code>38 mm</code> duct</td><td class="num">+&#8377;28,500</td><td><code>EST</code> / Onboard</td></tr>
      <tr style="background:#f0f9ff"><td><b>Total: V2-Full Hybrid</b></td><td><b>Complete Hybrid Robot (<code>&#8377;8,25,657</code> onboard + <code>&#8377;53,080</code> dock &amp; test fixtures)</b></td><td class="num"><b>&#8377;8,78,737</b></td><td><b>Total Prototype Budget</b></td></tr>
    </tbody>
  </table>

  <div class="grid-2">
    <div class="card">
      <h4>Funding Source &amp; Pilot Cost Trajectory</h4>
      <ul>
        <li><b>Funding Source:</b> Internal Project Team / Sponsor Capital (formal commercial allocation <code>[PENDING]</code>).</li>
        <li><b>Pilot Volume Reduction:</b> Target <code>~30–38%</code> BOM reduction at <code>100</code>-unit pilot scale (<code>~&#8377;5,50,000–&#8377;6,10,000</code> <code>[EST]</code>).</li>
      </ul>
    </div>
    <div class="card">
      <h4>Recommended Staged Payment / PO Schedule</h4>
      <ul>
        <li><b>Gate 1 (35%):</b> Rig A &amp; Rig B actuators, <code>48 V</code> battery, blowers &amp; compute after CAD freeze.</li>
        <li><b>Gate 2 (45%):</b> <code>SS316</code> frame, rotomolded tanks, <code>PIB1</code> PCBA &amp; brackets after Rig A/B pass.</li>
        <li><b>Gate 3 (20%):</b> <code>DCK-02</code> dock, spare brushes/HEPA &amp; pilot consumables at Phase 4 start.</li>
      </ul>
    </div>
  </div>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 9 of 12</span></div>
</div>

<!-- PAGE 10: SECTION 11 - RISK ASSESSMENT + SECTION 12 - SAFETY, QUALITY & COMPLIANCE -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">11. Risk Assessment (Technical, Safety, Cost &amp; Schedule)</h2>
  <table>
    <thead><tr><th style="width:16%">Risk Category</th><th style="width:28%">Failure / Risk Mode</th><th style="width:12%">Severity</th><th style="width:44%">Mitigation &amp; Control Strategy</th></tr></thead>
    <tbody>
      <tr>
        <td><b>Technical (Floor)</b></td>
        <td><code>&Oslash;300 mm</code> rotary disc hits castors/wheels; hair streaks rear squeegee</td>
        <td><b>HIGH</b></td>
        <td>Run Dry Vacuum first; switch to <b>Twin &Oslash;170 mm discs</b> or extend chassis to <code>~750 mm</code>; position rear castors ahead of squeegee.</td>
      </tr>
      <tr>
        <td><b>Technical (Vac)</b></td>
        <td>Washroom splash wets dry dust, blinding <code>H13 HEPA</code> &amp; causing mold</td>
        <td><b>HIGH</b></td>
        <td>Strict physical divider wall + <code>Domel 457/758</code> separation + spring splash gate + <code>3 s</code> post-scrub purge (or drop HEPA in V1-Lite).</td>
      </tr>
      <tr>
        <td><b>Safety (Stability)</b></td>
        <td>Top-arm / <code>900 mm</code> reach causes E-stop tip-over (<code>-11.0 mm</code> at full ext.)</td>
        <td><b>CRITICAL</b></td>
        <td>Hardware/software interlock locks base speed <code>v &le; 0.15 m/s</code> unless arm is stowed; <code>G7SA</code> STO cuts motion independently.</td>
      </tr>
      <tr>
        <td><b>Cost / Supply</b></td>
        <td><code>37/48</code> BOM rows are <code>EST</code>; imported QDDs/<code>Domel</code> lead times slip schedule</td>
        <td><b>MEDIUM</b></td>
        <td>Issue RFQs before Gate 1 PO; build Rig A &amp; Rig B concurrently; maximize India-local sourcing (<code>75–85%</code> frame/tanks/BMS/PCB).</td>
      </tr>
      <tr>
        <td><b>Legal / IP (FTO)</b></td>
        <td>Overlap with <code>US12440076B2</code> (Somatic) &amp; <code>CN310188487S</code> (Wangchao)</td>
        <td><b>MEDIUM</b></td>
        <td>Conduct formal Freedom-to-Operate check; differentiate via enclosed two-tier/top-rack packaging &amp; modular wet/dry interface.</td>
      </tr>
    </tbody>
  </table>

  <h2 class="sec-title" style="margin-top:8px">12. Safety, Quality and Statutory Compliance</h2>
  <div class="grid-2">
    <div class="card">
      <h4>Hardware Safety &amp; Privacy Architecture</h4>
      <ul>
        <li><b>Hardware STO Loop:</b> Dual-channel <code>24 V</code> <code>G7SA</code> safety relay opens power to drive motors, lift brakes, and arm joints on E-stop, bumper impact, or BMS trip (&lt; <code>20 ms</code> target, independent of Linux).</li>
        <li><b>Privacy-by-Design (<code>DPDP</code>):</b> <code>HLK-LD2410B</code> <code>24 GHz</code> mmWave detects human entry (<code>UNKNOWN == OCCUPIED</code>), triggering <code>SAFE_PAUSE</code> + <code>EXC-08</code> hardware relay killing camera power + LED.</li>
        <li><b>Electrical &amp; Laser Safety:</b> <code>100 A</code> smart BMS + <code>Albright SW80</code> contactor + <code>5 &Omega; 100 W</code> regen clamp (&lt; <code>55 V</code>); Class 1 eye-safe <code>RPLIDAR S2L</code>; UN 38.3 certified <code>LiFePO4</code> cells required for procurement.</li>
      </ul>
    </div>
    <div class="card">
      <h4>Quality Gates &amp; Facility Approvals</h4>
      <ul>
        <li><b>Ingress Protection:</b> Upper compute attic <code>&ge; IP65</code> (tested to <code>IEC 60529</code>); quick-change wrist hub <code>IP67</code>; lower bay passivated <code>SS316</code> + <code>FKM</code> seals.</li>
        <li><b>Automated Software QA:</b> Continuous <code>pytest</code> suite (<code>12/12</code> passing), URDF/YAML single-source sync, and headless Chrome WebGL collision checks.</li>
        <li><b>Required Facility Approvals:</b> Building management sign-off for janitor-closet plumbing/drain tap (<code>DCK-02</code>), <code>230 VAC</code> charger outlet, elevator IoT/API clearance, and off-hours floor schedule.</li>
      </ul>
    </div>
  </div>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 10 of 12</span></div>
</div>

<!-- PAGE 11: SECTION 13 - FINDINGS AND ANALYSIS -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">13. Findings and Analysis</h2>
  <img class="fig-sm" style="max-height:70mm" src="{f26}" alt="Wet vs Dry Vacuum 3D Cutaway"/>
  <div class="cap">Figure 5 (Plate 26): Isolated dual vacuum circuit audit showing Domel 758 (24 L/s @ 6.4 kPa) vs Domel 457 (18 L/s @ 8.4 kPa) and critical 8.8–12 mm margins.</div>
  <img class="fig-sm" style="max-height:70mm" src="{f25}" alt="4-Version 3D Architecture Comparison"/>
  <div class="cap">Figure 6 (Plate 25): Live 4-Version 3D CAD Comparison (V1 Washroom Lite, V2 Full Hybrid, V3 Modular Pod, V4 Split-Fleet) rendered with 0 WebGL errors.</div>

  <table>
    <thead><tr><th style="width:24%">Analytical / Test Finding</th><th style="width:36%">Observed Metric / Calculation</th><th style="width:40%">Engineering Implication</th></tr></thead>
    <tbody>
      <tr><td><b>Wet/Dry Air Separation</b></td><td><code>Domel 457</code>: <code>22.38 m/s</code> in <code>32 mm</code> hose; <code>Domel 758</code>: <code>21.16 m/s</code> in <code>38 mm</code> duct</td><td>Both clear <code>20 m/s</code> entrainment velocity, but cannot share ductwork without blinding <code>H13 HEPA</code>.</td></tr>
      <tr><td><b>Mixed Washroom Energy</b></td><td><code>33.5 min</code> / <code>25 m&sup2;</code> room = <code>174.02 Wh</code> (<code>311.7 W</code> avg); <code>1,632 Wh</code> usable = <code>5.24 h</code></td><td>Covers <code>~9.4</code> rooms per charge; <code>12 L</code> clean tank covers <code>2.45</code> rooms before <code>DCK-02</code> refill.</td></tr>
      <tr><td><b><code>4.5:1</code> Rocker Traction</b></td><td>Drive-axle weight share rises <code>32.8% &rarr; 67.4%</code> unloaded (<code>63.1%</code> @ <code>100 N</code>)</td><td>Provides <code>360.6–385.0 N</code> wet grip (<code>&mu; = 0.40</code>); <code>2&times; 200 W 30:1</code> drives deliver <code>15.66 N&middot;m</code> cont.</td></tr>
      <tr><td><b>Software &amp; CAD QA</b></td><td><code>pytest</code>: <code>12 passed in 0.49 s</code>; Chrome CDP: <code>0</code> JS/console errors</td><td>All baseline kinematics, ZMP, URDF sync, perception, FSM, and 3D viewers pass continuously.</td></tr>
    </tbody>
  </table>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 11 of 12</span></div>
</div>

<!-- PAGE 12: SECTION 14 - CONCLUSIONS & RECOMMENDATIONS + SECTION 15 - ANNEXURES -->
<div class="page">
  <div class="run-head"><span>SH-WR1 Autonomous Sanitation Robotics</span><span>Report No: SH-WR1-PR-2026-V2</span></div>
  <h2 class="sec-title">14. Conclusions and Recommendations (In Order of Priority)</h2>
  <ol style="padding-left:18px; margin-bottom:7px; font-size:8.6pt;">
    <li><b>Priority 0 — Lock Open Geometry Decisions:</b> Confirm (a) <b>Twin &Oslash;170 mm discs (<code>~660 mm</code>) vs. Single &Oslash;300 mm disc (<code>~750 mm</code> Siva-length)</b>, and (b) the exact <b>"Vacuum Hand / Ejecting"</b> mechanism (AI Vision Detecting, Arm Vacuum Wand, or Auto-Eject/<code>7.5 bar</code> Jet).</li>
    <li><b>Priority 1 — Freeze Unified Top-Layer CAD &amp; Enclosed Brush Bay:</b> Combine Siva's top-mounted <code>6-DOF</code> arm + enclosed rear detachable brush rack with isolated Dry Vacuum + Disc Scrub + V-Squeegee in native <code>.STEP</code>.</li>
    <li><b>Priority 2 — Validate Rig A &amp; Rig B Independently:</b> Prove floor dry-vacuum + disc scrub + bone-dry recovery (<b>Rig A</b>) and top-arm wall-hung fixture reach + drip-free swaps (<b>Rig B</b>) before full chassis integration.</li>
    <li><b>Priority 3 — Adopt V3 Modularity for Commercial Scale:</b> Keep the dry-vacuum subsystem modular where possible so washroom-only and washroom+corridor SKUs share one core chassis and <code>DCK-02</code> dock.</li>
  </ol>

  <h2 class="sec-title">15. Annexures &amp; Formal Review Sign-Off</h2>
  <div class="grid-2">
    <div>
      <img class="fig-sm" style="max-height:66mm" src="{f04}" alt="Phase 3 Stability Margin and Joint Torque Validation"/>
      <div class="cap">Annexure A (Plate 04): Phase 3 ZMP stability polygon &amp; J2 torque validation (showing ARM-03 requirement: 37.19 &rarr; 19.19 N&middot;m).</div>
    </div>
    <div>
      <table>
        <thead><tr><th>Annexure Reference Documents</th><th>Repository Path</th></tr></thead>
        <tbody>
          <tr><td>Phase 1 Operational Requirements</td><td><code>docs/phase-1/operational-requirements.md</code></td></tr>
          <tr><td>Phase 2 48-Item BOM &amp; Bus Architecture</td><td><code>docs/phase-2/subsystem-bom-and-bus-architecture.md</code></td></tr>
          <tr><td>V2 Hybrid Architecture Research Report</td><td><code>docs/research/sh-wr1-hybrid-robot-research.md</code></td></tr>
          <tr><td>Clean-Sheet Scrub Deck ADR-001</td><td><code>docs/research/clean-sheet-scrub-deck-adr-001.md</code></td></tr>
          <tr><td>MNC Update Report &amp; Visual Plates (25–30)</td><td><code>docs/reports/SH-WR1-V2-MNC-Project-Update-Report.md</code></td></tr>
          <tr><td>4-Version &amp; V2 3D Interactive CAD Viewers</td><td><code>cad/sh_wr1_v2/sh_wr1_v2_versions_visualizer.html</code></td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <h3 class="sub-title">Document Review &amp; Approval Sign-Off</h3>
  <table>
    <thead><tr><th style="width:22%">Role</th><th style="width:28%">Name / Team</th><th style="width:28%">Status / Signature</th><th style="width:22%">Date</th></tr></thead>
    <tbody>
      <tr><td><b>Prepared By</b></td><td>SH-WR1 Engineering Team (Rohith Kumar C.)</td><td>Compiled &amp; Verified</td><td>2026-12-20</td></tr>
      <tr><td><b>CAD / Mechanical Review</b></td><td>SH-WR1 Hardware &amp; CAD Team (Siva P. / Team)</td><td>Pending Open Lock Sign-Off</td><td>2026-12-20</td></tr>
      <tr><td><b>Approved By (Client / Lead)</b></td><td>Project Lead / Sponsor Authority</td><td>Pending Client Approval</td><td>Pending Issue Sign-Off</td></tr>
    </tbody>
  </table>
  <div class="run-foot"><span>SH-WR1-PR-2026-V2 • Issue Date: 2026-12-20</span><span>Page 12 of 12</span></div>
</div>

</body>
</html>
"""


def build_markdown() -> str:
    """Return companion Markdown version of the formal 15-section project report."""
    return """# SH-WR1 Autonomous Washroom-Cleaning Robot — Formal Project Report

**Report No:** `SH-WR1-PR-2026-V2` (Rev 2.0) | **Issue Date:** `2026-12-20`  
**Compiled A4 Portrait PDF (with synchronized 12-page Index):** [`SH-WR1-Formal-Project-Report.pdf`](SH-WR1-Formal-Project-Report.pdf)

---

## 1. Title Page & Document Control

- **Project Name:** SH-WR1 Autonomous Commercial Washroom-Cleaning Robot (V1 / V2 / Target Hybrid)
- **Client / Target Segment:** Grade-A MNC Corporate Offices, High-Rise Skyscrapers & Shopping Malls
- **Prepared By:** SH-WR1 Robotics & Systems Engineering Team (Rohith Kumar C., Siva P., & Contributors)
- **Project Stage:** Phase 3 Simulation & Digital CAD Verification (Pre-Hardware Rig Procurement)
- **Verification Basis:** `pytest` (`12 passed in 0.49s`), `sim/scripts/run_phase3_analysis.py`, `cad/sh_wr1_v2/` WebGL Chrome CDP QA (`160` parts, `0` JS errors), and Siva `SANIBOT-X1` CAD review (`Psiva-creator/Sanatizing_Bot_V1_V2`).

---

## 2. Index

1. Title Page & Document Control
2. Index
3. Executive Summary
4. Introduction and Background
5. Objectives
6. Scope of Work
7. Methodology / Technical Details
8. Project Plan and Schedule
9. Cost Estimate and Budget
10. Resources
11. Risk Assessment
12. Safety, Quality and Statutory Compliance
13. Findings and Analysis
14. Conclusions and Recommendations
15. Annexures & Review Sign-Off

*(See [`SH-WR1-Formal-Project-Report.pdf`](SH-WR1-Formal-Project-Report.pdf) Page 2 for exact paginated PDF page numbers 1–12.)*

---

## 3. Executive Summary

SH-WR1 is an autonomous commercial washroom-cleaning robot designed for **Grade-A MNC offices, high-rise skyscrapers, and shopping malls**, uniting floor cleaning and 3D fixture sanitation in a narrow chassis (`≤ 460 mm` body width) for `600 mm` partition doors and `DCK-02` janitor-closet docks.

- **Prototype Budget (ex-GST):** Clean V1 baseline `₹6,81,279` total (`₹6,36,999` onboard); `V2-Lite` (no port dry HEPA) `₹7,97,157` onboard; `V2-Full Hybrid` `₹8,25,657` onboard / `₹8,78,737` total (incl. dock).
- **Schedule (`[EST]`):** 20–24 weeks across 4 gated phases (Spec/CAD Lock → Rig A & Rig B Bench Validation → Integration/HIL → `DCK-02` & MNC Pilot).
- **Key Findings:** MNC/mall stalls lack floor drains and require bone-dry floors (`Pass 1 Dry Pickup → Pass 2 Fixtures → Pass 3 Low-Moisture Scrub + Squeegee Vacuum`). Wet recovery and dry `HEPA` vacuuming must be isolated (`Domel 457` bypass vs. `Domel 758` thru-flow). Rohith's target stack combines **Dry Vacuum + Rotary Disc Scrub + Siva-inspired Top-Layer 6-DOF Arm with Detachable Brushes**.
- **Recommendation:** Lock the two remaining choices (**Twin `Ø170 mm` vs. Single `Ø300 mm` disc** and **"Vacuum Hand / Ejecting"** scope), freeze the unified `.STEP` CAD with an enclosed rear brush rack, and validate Rig A and Rig B independently before full build.

---

## 4. Introduction and Background

- **Why Needed:** High-traffic commercial restrooms require frequent sanitation without buying separate floor-scrubber and toilet-arm fleets.
- **Previous Work:** `SH-WR1M` (`620×430×980 mm`, `96.11 kg`) → `SH-WR1 V2 Hybrid` (`660×460×1,050 mm`, `130.61 kg`, `160` parts) → Siva's `SANIBOT-X1` (`764×452×1,414 mm`, `691` parts, top-mounted 6-DOF arm & 4-slot rear brush rack) → 2026-12-19/20 MNC/Skyscraper/Mall dry-restroom pivot.

## 5. Objectives

| Area | Measurable Target | Verification Criterion |
| --- | --- | --- |
| **Doorway Access** | Width `≤ 460 mm` (`≤ 500 mm` max) | Clears `600 mm` doors with `≥ 70 mm/side` margin |
| **Fixture Reach** | `Z = 0.35 m` WC to `Z ≥ 1.55 m` mirror | IK error `≤ 1.0 mm` (`1.70 m` verified in V2 CAD) |
| **Floor Dryness** | Dry pickup first + `≥ 88%` water pickup | Tile dry in single pass; zero slip puddles |
| **Cycle & Autonomy** | `~33.5 min` / `25 m²`; `≥ 4.5 h` mixed | `48 V 40 Ah` (`1,920 Wh`); `≥ 2` rooms per `12 L` refill |
| **Hygiene & Safety** | `0%` cross-contamination; hardware STO | Segregated brushes + enclosed drip rack + `G7SA` STO + `DPDP` mmWave |

---

## 6. Scope of Work

- **Included:** Wall-hung EWCs, sensor urinals, granite vanities/basins, full mirrors, zero-threshold tile/stone floors, `DCK-02` janitor-closet auto-docking, optional dry carpeted corridors (with port HEPA pod), ROS 2 autonomy, and 3D CAD digital twin.
- **Excluded:** Pushing bulk water into stall floor drains, floor-level Indian squat pans (`Z = 0.05 m`), `20 mm` flooded granite thresholds, deep/high-pile carpets, office desks, external skyscraper glass façades, and harsh `HCl` acid washdowns.

![MNC Dry-Restroom Shift and Disc Scrub Packaging Fix](images/29_mnc_dry_restroom_and_disc_vs_roller.png)

---

## 7. Methodology / Technical Details

1. **Top Layer (Siva-Inspired):** Top-deck 6-DOF arm (`~850–900 mm` reach) + `ISO`/bayonet quick-change wrist + enclosed rear detachable brush rack with drip baffle & rinse cup.
2. **Mid Layer:** `48.0 V 40 Ah LiFePO4` + isolated `48 V → 24 V 40 A` DC-DC + `Jetson Orin Nano 8 GB` + `PIB1` MCU + `12 L / 14 L` HDPE tanks + isolated dry cyclone/`H13 HEPA`/`3.0 L` dust bin.
3. **Bottom Layer:** Front dry-vac intake (`Domel 758`) + Rotary Disc Scrubber (**Twin `Ø170 mm`** compact or **Single `Ø300 mm`** on `~750 mm` frame) + rear V-squeegee (`Domel 457`) + `4.5:1` rocker differential drive.
4. **Open Decisions `[PENDING]`:** (a) Twin `Ø170 mm` vs. Single `Ø300 mm` disc layout; (b) `"Vacuum Hand / Ejecting"` mechanism (AI vision detecting, arm vacuum wand, or auto-eject/`7.5 bar` wrist jet).

![V2 CAD Internals and Mirror Reach](images/27_v2_cad_internals_and_mirror_reach.png)
![Siva SANIBOT-X1 Top-Arm Reference](images/28_siva_sanibot_top_arm_reference.png)
![Rohith Selected 3-Layer Stack and Version Metrics](images/30_rohith_target_stack_and_version_metrics.png)

---

## 8. Project Plan and Schedule & 10. Resources

| Phase | Window `[EST]` | Milestone | Lead |
| --- | --- | --- | --- |
| **Phase 1: Spec & CAD Lock** | Weeks 1–4 | Frozen `.STEP` CAD + vendor quotes | Mechanical + Systems Leads |
| **Phase 2: Rig A & Rig B** | Weeks 5–12 | Rig A `≥ 88%` pickup; Rig B `1,000` swaps | Mechatronics + Controls Leads |
| **Phase 3: Integration & HIL** | Weeks 13–18 | Full IP65, ZMP, `STO` & `DPDP` HIL pass | Robotics SW + Electronics Leads |
| **Phase 4: Dock & MNC Pilot** | Weeks 19–24 | `33.5 min` washroom cycle w/ `DCK-02` | Full Team + Facility Partner |

- **Resources:** 5 core engineering roles (Mechanical/CAD, Embedded/Power, ROS 2/Controls, AI/Perception, QA/Integration), bench test rig & oscilloscope/torque instruments, and India-local `SS316`/`HDPE`/`6061`/PCB/LFP fabrication (`~75–85%` feasible).

---

## 9. Cost Estimate and Budget (`₹ INR`, ex-GST)

| Line Item | Scope | Amount (`₹`) | Basis |
| --- | --- | ---: | --- |
| **Clean V1 Baseline** | 47 active `SH-WR1M` rows (excl. `EXC-06 qty=0`) | `₹6,81,279` | `11 LIST / 37 EST` |
| **V2 Core Upgrades (excl. port dry vac)** | `48 V 40 Ah`, `48→24 V`, `2× 200 W` rocker, `2× S2L`, `LFT-01/02`, `SS316`, deck/tools/tanks, `DCK-02` RO | `+₹1,68,958` | `EST` / `LIST` |
| **Subtotal: V1-Lite (Washroom Only)** | Onboard `₹7,97,157` + Offboard `₹53,080` | **`₹8,50,237`** | Total (`₹7,97,157` onboard) |
| **Port Dry Vac Module** | `240 mm` shoe + `Domel 758` + cyclone + `H13 HEPA` + `3.0 L` bin | `+₹28,500` | `EST` / Onboard |
| **Total: V2-Full Hybrid** | **Onboard `₹8,25,657` + Offboard `₹53,080`** | **`₹8,78,737`** | **Prototype Total** |

- **Funding & Payment Gates:** Internal / Sponsor Capital (`[PENDING]`); staged POs: `35%` Gate 1 (Rig A/B core) → `45%` Gate 2 (chassis/tanks/PCB) → `20%` Gate 3 (`DCK-02`/spares).

---

## 11. Risk Assessment & 12. Safety, Quality and Compliance

- **Top Risks:** `Ø300 mm` disc castor clash (solved by Twin `Ø170 mm` or `~750 mm` body), wet `HEPA` blinding (solved by physical wall + dual blowers or `0.8 L` hopper), top-arm E-stop tipping (mitigated by `v ≤ 0.15 m/s` interlock), `37` unquoted `EST` items, and FTO vs. `US12440076B2` / `CN310188487S`.
- **Safety & Compliance:** Hardware `G7SA` `STO` loop (`< 20 ms`), `HLK-LD2410B` mmWave + `EXC-08` hardware `DPDP` camera kill switch, `IP65` attic / `IP67` wrist, `Class 1` LiDAR, `UN 38.3` LFP cells, and facility plumbing/elevator sign-offs.

---

## 13. Findings and Analysis

![Wet vs Dry Vacuum 3D Cutaway](images/26_vacuum_wet_vs_dry_3d_cutaway.png)
![4-Version 3D Comparison](images/25_v2_4versions_3d_comparison.png)

- `Domel 457` (`22.38 m/s` in `32 mm` hose) and `Domel 758` (`21.16 m/s` in `38 mm` duct) both clear `20 m/s` vertical entrainment velocity while remaining incompatible in a shared filter path.
- `4.5:1` rocker suspension raises drive-axle weight share from `32.8%` to `67.4%` unloaded (`63.1%` @ `100 N` scrub), enabling reliable wet-tile traction.
- `pytest` (`12 passed in 0.49s`), Phase 3 analysis, and Chrome CDP WebGL verification (`0` JS/console errors across V2 CAD & 4-Version visualizer) all pass.

---

## 14. Conclusions, Recommendations & 15. Annexures

1. **P0:** Lock Disc Scrub geometry (`Twin Ø170 mm` vs. `Single Ø300 mm`) and `"Vacuum Hand / Ejecting"` specification.
2. **P1:** Freeze unified Top-Layer Arm + Enclosed Brush Bay + Dry Vac + Disc Scrub `.STEP` CAD.
3. **P2:** Build & pass Rig A (Floor/Mobility) and Rig B (Arm/Tooling) independently.
4. **P3:** Integrate full prototype + `DCK-02` for single-floor MNC/mall pilot.

![Phase 3 Stability and Torque Validation](images/04_stability_cog_and_torques.png)

| Role | Team / Name | Status | Date |
| --- | --- | --- | --- |
| Prepared By | SH-WR1 Engineering Team (Rohith Kumar C.) | Compiled & Verified | 2026-12-20 |
| CAD / Technical Review | SH-WR1 Hardware & CAD Team (Siva P. / Team) | Pending Open Lock Sign-Off | 2026-12-20 |
| Approved By | Project Lead / Sponsor Authority | Pending Approval | — |
"""


def compile_pdf(pdf_path: Path, md_path: Path) -> None:
    md_path.write_text(build_markdown(), encoding="utf-8")
    html_text = build_html()
    html_path = pdf_path.with_suffix(".html")
    html_path.write_text(html_text, encoding="utf-8")

    chrome_bin = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
    if not chrome_bin:
        raise RuntimeError("No Chromium/Google Chrome binary found.")

    pdf_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        chrome_bin,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--allow-file-access-from-files",
        "--print-to-pdf-no-header",
        f"--print-to-pdf={pdf_path}",
        html_path.resolve().as_uri(),
    ]
    subprocess.run(cmd, check=True)
    html_path.unlink(missing_ok=True)
    print(f"GENERATED_MD: {md_path}")
    print(f"COMPILED_PDF: {pdf_path} ({pdf_path.stat().st_size:,} bytes)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=DEFAULT_PDF)
    parser.add_argument("--md", type=Path, default=DEFAULT_MD)
    args = parser.parse_args()
    compile_pdf(args.out, args.md)


if __name__ == "__main__":
    main()
