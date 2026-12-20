#!/usr/bin/env python3
"""Compile the SH-WR1 V2 & MNC Project Update Report PDF via headless Chrome."""

from __future__ import annotations

import argparse
from pathlib import Path
import shutil
import subprocess

REPO_ROOT = Path(__file__).resolve().parents[2]
IMAGES_DIR = REPO_ROOT / "docs" / "reports" / "images"
DEFAULT_PDF = REPO_ROOT / "docs" / "reports" / "SH-WR1-V2-MNC-Project-Update-Report.pdf"


def _img_uri(fname: str) -> str:
    p = IMAGES_DIR / fname
    if not p.exists():
        raise FileNotFoundError(f"Missing required report figure: {p}")
    return p.resolve().as_uri()


def build_html() -> str:
    """Build print-ready A4 HTML for SH-WR1 V2 & MNC Project Update Report."""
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
<title>SH-WR1 Project Update Report — MNC Pivot, V2 Hybrid CAD, 4 Versions &amp; Target Stack</title>
<style>
  @page {{
    size: A4 landscape;
    margin: 10mm 11mm 11mm 11mm;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    font-family: "DejaVu Sans", "Liberation Sans", Arial, sans-serif;
    color: #0f172a;
    background: #ffffff;
    font-size: 9.2pt;
    line-height: 1.42;
  }}
  .page {{
    page-break-after: always;
    position: relative;
    padding-bottom: 14px;
  }}
  .page:last-child {{ page-break-after: auto; }}
  .hero {{
    background: linear-gradient(135deg, #0b1324 0%, #152542 65%, #0f3a47 100%);
    color: #f8fafc;
    border-radius: 8px;
    padding: 16px 20px;
    margin-bottom: 10px;
    border-left: 6px solid #34d399;
  }}
  .hero h1 {{ font-size: 16.5pt; font-weight: 800; margin-bottom: 4px; }}
  .hero .sub {{ font-size: 9.5pt; color: #cbd5e1; }}
  .meta-row {{
    display: flex; gap: 10px; margin-top: 9px; flex-wrap: wrap;
  }}
  .chip {{
    background: rgba(255,255,255,0.10); border: 1px solid rgba(148,163,184,0.35);
    border-radius: 4px; padding: 2px 8px; font-size: 8pt; color: #e2e8f0;
  }}
  .sec-bar {{
    background: #0f172a; color: #f8fafc;
    padding: 6px 12px; border-radius: 5px;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 10pt; font-weight: 700; margin-bottom: 8px;
    border-left: 5px solid #38bdf8;
  }}
  .sec-bar .tag {{ font-size: 8.2pt; color: #7dd3fc; font-weight: 600; }}
  .grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 8px; }}
  .grid-4 {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 8px; }}
  .card {{
    background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px;
  }}
  .card h3 {{ font-size: 9.5pt; color: #0f172a; margin-bottom: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; }}
  .card ul {{ padding-left: 14px; font-size: 8.4pt; color: #334155; }}
  .card li {{ margin-bottom: 3px; }}
  .kpi {{
    background: #0f172a; color: #f8fafc; border-radius: 6px; padding: 7px 10px;
    border-top: 3px solid #34d399;
  }}
  .kpi small {{ display: block; font-size: 7.5pt; color: #94a3b8; text-transform: uppercase; }}
  .kpi b {{ font-size: 11.5pt; color: #34d399; }}
  .kpi span {{ display: block; font-size: 7.6pt; color: #cbd5e1; margin-top: 2px; }}
  table {{
    width: 100%; border-collapse: collapse; font-size: 8.1pt; margin-bottom: 8px;
  }}
  th, td {{
    border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; vertical-align: top;
  }}
  th {{ background: #1e293b; color: #f8fafc; font-weight: 700; }}
  tr:nth-child(even) td {{ background: #f8fafc; }}
  .plate {{
    width: 100%; max-height: 410px; object-fit: contain;
    border-radius: 6px; border: 1px solid #334155; background: #080d18;
    display: block; margin: 4px auto 6px auto;
  }}
  .plate-tall {{
    width: 100%; max-height: 465px; object-fit: contain;
    border-radius: 6px; border: 1px solid #334155; background: #080d18;
    display: block; margin: 2px auto 6px auto;
  }}
  .callout {{
    border-radius: 5px; padding: 7px 10px; font-size: 8.3pt; line-height: 1.38; margin-top: 4px;
  }}
  .c-ok {{ background: #ecfdf5; border: 1px solid #34d399; border-left: 5px solid #059669; color: #064e3b; }}
  .c-warn {{ background: #fffbeb; border: 1px solid #fbbf24; border-left: 5px solid #d97706; color: #78350f; }}
  .c-info {{ background: #f0f9ff; border: 1px solid #38bdf8; border-left: 5px solid #0284c7; color: #0c4a6e; }}
  code {{
    background: #e2e8f0; padding: 0 3px; border-radius: 3px; font-size: 7.8pt;
    font-family: "DejaVu Sans Mono", monospace;
  }}
  .foot {{
    position: absolute; bottom: 0; left: 0; right: 0;
    font-size: 7.4pt; color: #64748b; display: flex; justify-content: space-between;
    border-top: 1px solid #e2e8f0; padding-top: 3px;
  }}
</style>
</head>
<body>

<!-- PAGE 1: EXECUTIVE SUMMARY & MNC PIVOT -->
<div class="page">
  <div class="hero">
    <h1>SH-WR1 Project Update Report: MNC/Skyscraper Pivot, V2 Hybrid CAD &amp; Target Architecture</h1>
    <div class="sub">Consolidated engineering synthesis covering Grade-A MNC/Mall restroom requirements, 160-part V2 CAD &amp; vacuum isolation proof, 4-version interactive comparison, Siva's SANIBOT-X1 reference, and Rohith's locked target direction.</div>
    <div class="meta-row">
      <span class="chip">Date: 2026-12-20</span>
      <span class="chip">Target Facilities: Grade-A MNCs, High-Rise Towers &amp; Malls</span>
      <span class="chip">V2 CAD: 660 × 460 × 1,050 mm (160 Parts)</span>
      <span class="chip">Verified Checks: 12/12 pytest + 0 CDP WebGL Errors</span>
    </div>
  </div>

  <div class="grid-4">
    <div class="kpi"><small>Operating Standard</small><b>Dry-Restroom</b><span>Wall-hung fixtures, zero-threshold tile, no stall floor drains</span></div>
    <div class="kpi" style="border-top-color:#38bdf8"><small>V2 Hybrid Envelope</small><b style="color:#38bdf8">660×460×1,050</b><span>Passes 600 mm doors (+70 mm/side); 130.61 kg dry</span></div>
    <div class="kpi" style="border-top-color:#a78bfa"><small>V1 Lite vs V2 Hybrid</small><b style="color:#a78bfa">₹7.97L / ₹8.26L</b><span>Dropping port HEPA saves 4.6 kg, ~7.5 L &amp; ₹28.5k</span></div>
    <div class="kpi" style="border-top-color:#fbbf24"><small>Target Stack Pivot</small><b style="color:#fbbf24">Top Arm + Disc</b><span>Dry Vac + Disc Scrub + Siva-inspired detachable brushes</span></div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:18%">Project Dimension</th>
        <th style="width:38%">Retired Wet-India Assumptions (Legacy Baseline)</th>
        <th style="width:44%">Updated MNC / High-Rise Skyscraper / Mall Standard</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>Fixtures &amp; Surfaces</b></td>
        <td>Floor-level squat pans (<code>Z = 0.05 m</code>), hanging health-faucet hoses, rough ceramic tiles.</td>
        <td>Wall-hung WCs (concealed cisterns), wall-hung sensor urinals, granite/quartz vanities, full-width mirrors.</td>
      </tr>
      <tr>
        <td><b>Water &amp; Floor Drainage</b></td>
        <td>Wet bucket washdowns; pushing water toward a floor drain (<code>nahani</code> trap).</td>
        <td><b>No stall floor drains</b>; pooling water causes slip-and-fall liability &amp; slab seepage. Must vacuum tile <b>bone-dry</b>.</td>
      </tr>
      <tr>
        <td><b>Thresholds &amp; Chemicals</b></td>
        <td><code>20 mm</code> sharp granite steps (<code>&mu;_req = 0.927</code> slip failure); harsh <code>HCl</code> acid.</td>
        <td>Flat zero-threshold / ADA entrances; mild commercial disinfectants / <code>EO/HOCl</code>; <code>DCK-02</code> janitor-closet dock + service lift.</td>
      </tr>
      <tr>
        <td><b>Cleaning Sequence</b></td>
        <td>Heavy wet scrub first (risks turning hair &amp; paper scraps into streaks).</td>
        <td><b>Pass 1: Dry Pickup First</b> (hair/dust/paper towels) &rarr; <b>Pass 2: Fixture Arm</b> &rarr; <b>Pass 3: Low-Moisture Scrub + Bone-Dry Squeegee</b>.</td>
      </tr>
    </tbody>
  </table>

  <div class="callout c-ok">
    <strong>Core Takeaway:</strong> In Grade-A MNCs, skyscrapers, and malls, you <b>cannot</b> squeeze floor water into drain holes. Every washroom pass must leave tile dry within seconds, preceded by dry pickup of dust, hair, and paper scraps so debris never smears into mud.
  </div>
  <div class="foot"><span>SH-WR1 Autonomous Sanitation Robotics • Engineering Update Report</span><span>Page 1 of 6</span></div>
</div>

<!-- PAGE 2: FACILITY SHIFT & DISC SCRUB PACKAGING FIX -->
<div class="page">
  <div class="sec-bar"><span>SECTION 1 — MNC DRY-RESTROOM SHIFT &amp; DISC SCRUB COLLISION RESOLUTION</span><span class="tag">Figure 29</span></div>
  <img class="plate-tall" src="{f29}" alt="MNC Dry-Restroom Shift and Disc Scrub Packaging Fix"/>
  <div class="callout c-warn">
    <strong>Disc Scrub Packaging Guardrail:</strong> In <code>SH-WR1M</code> (<code>620&times;430 mm</code>), the single <code>&Oslash;300 mm</code> rotary disc (<code>FLR-01</code>) overlapped front castors by <code>46.61 mm</code>. Keeping a rotary disc cleanly requires either <b>Fix A: Twin &Oslash;170 mm counter-rotating discs</b> (<code>~660 mm</code> compact body) or <b>Fix B: Single &Oslash;300 mm disc on an extended ~750 mm frame</b> (matching Siva's <code>764 mm</code> chassis), always paired with dry pickup first.
  </div>
  <div class="foot"><span>SH-WR1 Autonomous Sanitation Robotics • Engineering Update Report</span><span>Page 2 of 6</span></div>
</div>

<!-- PAGE 3: V2 HYBRID CAD & SIVA SANIBOT-X1 REFERENCE -->
<div class="page">
  <div class="sec-bar"><span>SECTION 2 — SH-WR1 V2 HYBRID CAD VERIFICATION &amp; SIVA SANIBOT-X1 REFERENCE</span><span class="tag">Figures 27 &amp; 28</span></div>
  <div class="grid-2">
    <div>
      <img class="plate" style="max-height:335px" src="{f27}" alt="SH-WR1 V2 Internals and Tool 5 Mirror Reach"/>
      <div class="card">
        <h3>SH-WR1 V2 Hybrid Fixes (<code>160</code> Parts • <code>660&times;460&times;1,050 mm</code>)</h3>
        <ul>
          <li><b>Mirror &amp; Bowl Reach:</b> <code>LFT-01</code> (<code>900 mm</code>) + <code>LFT-02</code> (<code>600 mm</code>) lifts Tool 5 to <code>Z = 1,704.9 mm</code> (<code>CLEAR +6.0 mm OK</code>, <code>+12.5 mm+</code> roof clearance).</li>
          <li><b>Power &amp; Torque Fixed:</b> Split <code>48 V 40 Ah</code> (<code>1,920 Wh</code>) + isolated <code>24 V 40 A</code> DC-DC (protects <code>32 V</code>-max <code>DM-J4340P</code>) + <code>ARM-03</code> gas spring (<code>37.19 &rarr; 19.19 N&middot;m</code>).</li>
          <li><b>Mobility:</b> <code>4.5:1</code> rocker raises drive-axle weight share to <code>67.4%</code>; stowed E-stop ZMP <code>+85.0 mm SAFE</code>.</li>
        </ul>
      </div>
    </div>
    <div>
      <img class="plate" style="max-height:335px" src="{f28}" alt="Siva SANIBOT-X1 Top-Layer Arm Reference"/>
      <div class="card">
        <h3>Siva Reference: <code>SANIBOT-X1</code> (<code>764&times;452&times;1,414 mm</code> • <code>691</code> Parts)</h3>
        <ul>
          <li><b>Top-Layer 6-DOF Arm:</b> Mounted on top deck (<code>Z &approx; 1,000 mm+</code>) with <code>900 mm</code>-class reach—clears mirrors directly without a <code>900 mm</code> lift column.</li>
          <li><b>Detachable/Attachable Brushes:</b> <code>ISO</code> quick-changer swaps 4 tools (Toilet Brush, Sponge, Squeegee, Floor Mop) from a rear U-fork rack.</li>
          <li><b>High-Force Fluidics &amp; MNC Upgrade:</b> Uses 5 tanks (<code>15.7 L</code>) + <code>7.5 bar</code> booster / <code>5.5 bar</code> air-assist ejection; needs an <b>enclosed drip door</b> for mall hygiene.</li>
        </ul>
      </div>
    </div>
  </div>
  <div class="foot"><span>SH-WR1 Autonomous Sanitation Robotics • Engineering Update Report</span><span>Page 3 of 6</span></div>
</div>

<!-- PAGE 4: DUAL WET + DRY VACUUM SEPARATION PROOF -->
<div class="page">
  <div class="sec-bar"><span>SECTION 3 — DUAL WET &amp; DRY VACUUM ENGINEERING PROOF (3D CLEARANCE AUDIT)</span><span class="tag">Figure 26</span></div>
  <img class="plate" style="max-height:385px" src="{f26}" alt="SH-WR1 V2 Wet vs Dry Vacuum 3D Cutaway"/>
  <div class="grid-2">
    <div class="callout c-info">
      <strong>Why Two Separate Vacuum Circuits Are Mandatory:</strong>
      (1) Mixing damp lint/dust into a dry path causes sludge plugs and instantly blinds <code>H13 HEPA</code> media (<code>5–10&times; &Delta;P</code> spike + mold);
      (2) Wet recovery needs a sealed <b>bypass</b> turbine (<code>Domel 457</code>, <code>360 W</code>, <code>18 L/s @ 8.4 kPa</code>, <code>32 mm</code> riser &rarr; <code>14 L</code> tank), whereas dry vacuuming uses a <b>thru-flow</b> blower (<code>Domel 758</code>, <code>320 W</code>, <code>24 L/s @ 6.4 kPa</code>, <code>38 mm</code> duct &rarr; cyclone &rarr; <code>H13 HEPA</code> &rarr; <code>3.0 L</code> bin).
    </div>
    <div class="callout c-warn">
      <strong>Verified Packaging Margins &amp; Load Penalty:</strong>
      Carrying both inside <code>460 mm</code> width adds <code>+4.60 kg</code>, <code>~7.5 L</code>, <code>+&#8377;28,500</code>, leaves tight clearances (<b><code>8.8 mm</code></b> rear squeegee-to-castors, <b><code>11 mm</code></b> cyclone-to-dirty-tank, <b><code>12 mm</code></b> drop-shoe-to-wheel), and draws <code>1,021 W</code> if both blowers run simultaneously (<code>1.60 h</code> runtime vs. <code>5.24 h</code> sequential).
    </div>
  </div>
  <div class="foot"><span>SH-WR1 Autonomous Sanitation Robotics • Engineering Update Report</span><span>Page 4 of 6</span></div>
</div>

<!-- PAGE 5: 4 ARCHITECTURE VERSIONS 3D COMPARISON -->
<div class="page">
  <div class="sec-bar"><span>SECTION 4 — 4 ARCHITECTURE VERSIONS EVALUATED IN INTERACTIVE 3D</span><span class="tag">Figure 25</span></div>
  <img class="plate" style="max-height:360px" src="{f25}" alt="4-Version 3D Comparison"/>
  <table>
    <thead>
      <tr>
        <th style="width:18%">Version</th>
        <th style="width:11%">Dry Mass</th>
        <th style="width:14%">Width (600 Door)</th>
        <th style="width:13%">Onboard BOM</th>
        <th style="width:44%">Engineering Verdict</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>V1: Washroom Lite ★</b></td>
        <td><code>~126.0 kg</code></td>
        <td><code>435–445 mm</code></td>
        <td><code>&#8377;7,97,157</code></td>
        <td><b>Best Washroom MVP:</b> Drops port dry-HEPA tower; 1 deck does Pass 1 dry sweep (<code>0.8 L</code> hopper) + Pass 2 bone-dry squeegee. Zero HEPA wet-clog risk.</td>
      </tr>
      <tr>
        <td><b>V2: Full Hybrid</b></td>
        <td><code>130.61 kg</code></td>
        <td><code>460 (495) mm</code></td>
        <td><code>&#8377;8,25,657</code></td>
        <td><b>Current V2 CAD:</b> Keeps both wet deck &amp; port dry HEPA vac. Necessary only if same robot also vacuums carpeted office corridors.</td>
      </tr>
      <tr>
        <td><b>V3: Modular Pod</b></td>
        <td><code>126 &rarr; 130.6 kg</code></td>
        <td><code>445 &rarr; 460 mm</code></td>
        <td><code>&#8377;7.97 &rarr; 8.26 L</code></td>
        <td><b>Best Strategic Roadmap:</b> Ship V1 core first with pre-wired <code>48 V + CAN-FD</code> bulkhead; bolt on 9-part Dry-Vac Pod later without frame redesign.</td>
      </tr>
      <tr>
        <td><b>V4: Split-Fleet</b></td>
        <td><code>~175 kg</code> (2 bots)</td>
        <td><code>~420 + 460 mm</code></td>
        <td><code>+40–55% CapEx</code></td>
        <td><b>Mega-Mall Option Only:</b> Separates Arm Bot A &amp; Floor Bot B; doubles chassis, batteries, LiDARs, and <code>DCK-02</code> docks.</td>
      </tr>
    </tbody>
  </table>
  <div class="foot"><span>SH-WR1 Autonomous Sanitation Robotics • Engineering Update Report</span><span>Page 5 of 6</span></div>
</div>

<!-- PAGE 6: ROHITH'S SELECTED STACK, VERIFICATION & ROADMAP -->
<div class="page">
  <div class="sec-bar"><span>SECTION 5 — ROHITH'S SELECTED TARGET STACK, VERIFICATION &amp; NEXT-STEP ROADMAP</span><span class="tag">Figure 30</span></div>
  <img class="plate" style="max-height:340px" src="{f30}" alt="Rohith Selected Stack and Quantitative Version Metrics"/>
  <div class="grid-2">
    <div class="card">
      <h3>Verified Repository &amp; QA Checks (<code>2026-12-20</code>)</h3>
      <ul>
        <li><b><code>pytest</code> Suite:</b> <code>12 passed in 0.56s</code> (FK/Jacobian, doorway, ZMP, torques, URDF sync, perception, FSM).</li>
        <li><b>Phase 3 Analysis:</b> Confirmed <code>SH-WR1M</code> <code>430 mm</code> doorway pass, <code>225.83 mm</code> V1 mirror shortfall, and <code>ARM-03</code> requirement.</li>
        <li><b>WebGL 3D Viewers (Chrome CDP):</b> V2 AutoCAD Studio (<code>160</code> parts, <code>0</code> errors) + 4-Version Visualizer (<code>152</code> templates, <code>0</code> errors).</li>
        <li><b>Safety Baseline:</b> Dual-channel <code>G7SA</code> STO relay + <code>HLK-LD2410B</code> mmWave + <code>EXC-08</code> hardware DPDP camera kill switch.</li>
      </ul>
    </div>
    <div class="card">
      <h3>Immediate Action Plan (Lock &rarr; CAD &rarr; Dual Test Rigs)</h3>
      <ul>
        <li><b>1. Lock Disc Layout:</b> Choose <b>Twin &Oslash;170 mm</b> (<code>~660 mm</code> compact) vs. <b>Single &Oslash;300 mm</b> (<code>~750 mm</code> Siva-length frame).</li>
        <li><b>2. Lock "Vacuum Hand / Ejecting":</b> Confirm (1) AI Vision Detecting, (2) Detachable Arm Vacuum Wand, or (3) Auto-Ejecting Bin / <code>7.5 bar</code> jet.</li>
        <li><b>3. Build Unified 3D CAD:</b> Merge Siva's top-mounted 6-DOF arm + enclosed rear brush rack + Dry Vac + Disc Scrub + bone-dry V-squeegee.</li>
        <li><b>4. Validate Rig A &amp; Rig B Separately:</b> Rig A (<code>48 V</code> rocker + Dry Vac + Disc + Squeegee) and Rig B (Top Arm + Brush Rack) before full enclosure integration.</li>
      </ul>
    </div>
  </div>
  <div class="foot"><span>SH-WR1 Autonomous Sanitation Robotics • Engineering Update Report</span><span>Page 6 of 6</span></div>
</div>

</body>
</html>
"""


def compile_pdf(pdf_path: Path) -> None:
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
    print(f"COMPILED_PDF: {pdf_path} ({pdf_path.stat().st_size:,} bytes)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=DEFAULT_PDF)
    args = parser.parse_args()
    compile_pdf(args.out)


if __name__ == "__main__":
    main()
