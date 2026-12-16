#!/usr/bin/env python3
"""Compile the SH-WR1 16-Company, Autonomous Arm & Convertible Brush Storage PDF."""

from __future__ import annotations

import argparse
from pathlib import Path
import shutil
import subprocess

REPO_ROOT = Path(__file__).resolve().parents[2]
IMAGES_DIR = REPO_ROOT / "docs" / "reports" / "images"
REF_DIR = IMAGES_DIR / "ref_prototypes"
RESEARCH_IMG_DIR = REPO_ROOT / "docs" / "research" / "images"
DEFAULT_PDF = (
    REPO_ROOT / "docs" / "reports" / "SH-WR1-16Company-Arm-Brush-Exchange-Dossier.pdf"
)
DOWNLOADS_PDF = (
    Path("/home/rohith/Downloads") / "SH-WR1-16Company-Arm-Brush-Exchange-Dossier.pdf"
)


def _img_uri(path: Path) -> str:
    if not path.exists():
        raise FileNotFoundError(f"Missing required report image: {path}")
    return path.resolve().as_uri()


def build_html_document() -> str:
    """Return print-ready HTML5 document with official prototype photos, CAD schematics & step visuals."""
    # Core existing CAD / benchmark visuals
    img01 = _img_uri(IMAGES_DIR / "01_cad_anatomy_and_doorway.png")
    img02 = _img_uri(IMAGES_DIR / "02_arm_poses_and_exploded.png")
    img03 = _img_uri(IMAGES_DIR / "03_kinematic_workspace_comparison.png")
    img04 = _img_uri(IMAGES_DIR / "04_stability_cog_and_torques.png")
    slide08 = _img_uri(RESEARCH_IMG_DIR / "slide_08_image-8-1.jpg")

    # New engineering schematics (10..15)
    img10 = _img_uri(IMAGES_DIR / "10_16_companies_arm_and_storage_taxonomy.png")
    img11 = _img_uri(IMAGES_DIR / "11_one_vs_two_hands_and_complications.png")
    img12 = _img_uri(IMAGES_DIR / "12_arm_7dof_and_j5_convertible_hand.png")
    img13 = _img_uri(IMAGES_DIR / "13_brush_storage_4_locations_cad.png")
    img14 = _img_uri(IMAGES_DIR / "14_4_locations_pros_cons_scorecard.png")
    img15 = _img_uri(IMAGES_DIR / "15_fixture_step_by_step_workflows.png")

    # Visual demonstration sheets (17..19)
    vis17 = _img_uri(IMAGES_DIR / "17_visual_one_vs_two_hands_concepts.jpg")
    vis18 = _img_uri(IMAGES_DIR / "18_visual_4_brush_storage_concepts.jpg")
    vis19 = _img_uri(IMAGES_DIR / "19_visual_fixture_cleaning_steps.jpg")

    # Real official website / press prototype images
    r_primech1 = _img_uri(REF_DIR / "primech_hytron_1.jpg")
    r_primech_demo = _img_uri(REF_DIR / "primech_hytron_demo.jpg")
    r_abluo_mk2 = _img_uri(REF_DIR / "hivebotics_abluo_mk2.jpg")
    r_abluo_sink = _img_uri(REF_DIR / "hivebotics_sink.jpg")
    r_lions_t1 = _img_uri(REF_DIR / "lionsbot_t1.jpg")
    r_ugo = _img_uri(REF_DIR / "mira_ugo.jpg")
    r_loki1 = _img_uri(REF_DIR / "loki_robotics_1.jpg")
    r_loki2 = _img_uri(REF_DIR / "loki_robotics_2.jpg")
    r_tcr = _img_uri(REF_DIR / "cleaning_robotics_tcr.jpg")
    r_giddel = _img_uri(REF_DIR / "altan_giddel.jpg")

    # Non-arm 10 platforms from the 16-company table
    r_pudu2 = _img_uri(REF_DIR / "pudu_puductor2.jpg")
    r_keenon = _img_uri(REF_DIR / "keenon_m2.jpg")
    r_sesto = _img_uri(REF_DIR / "sesto_healthguard.jpg")
    r_phantas = _img_uri(REF_DIR / "gausium_phantas.jpg")
    r_r3 = _img_uri(REF_DIR / "lionsbot_r3.jpg")
    r_cc1 = _img_uri(REF_DIR / "pudu_cc1.jpg")
    r_sd20 = _img_uri(REF_DIR / "peppermint_sd20.jpg")
    r_kira = _img_uri(REF_DIR / "kaercher_kira_b50.jpg")
    r_br30 = _img_uri(REF_DIR / "kaercher_br30_4c.jpg")
    r_tn70 = _img_uri(REF_DIR / "sparkoz_tn70.jpg")

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>SH-WR1 16-Company Benchmark, Autonomous Arm, One vs. Two Hands &amp; Brush Storage Dossier</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 12mm 12mm 14mm 12mm;
    @bottom-right {{
      content: "Page " counter(page) " of " counter(pages);
      font-size: 8pt;
      color: #64748b;
      font-family: "DejaVu Sans", sans-serif;
    }}
    @bottom-left {{
      content: "SH-WR1 Autonomous Arm, Hands, Brush Storage & 16-Company Prototype Dossier";
      font-size: 8pt;
      color: #64748b;
      font-family: "DejaVu Sans", sans-serif;
    }}
  }}
  @page :first {{
    margin: 11mm 12mm 13mm 12mm;
    @bottom-left {{ content: none; }}
    @bottom-right {{ content: none; }}
  }}
  * {{ box-sizing: border-box; }}
  body {{
    font-family: "DejaVu Sans", "Liberation Sans", Arial, sans-serif;
    color: #0f172a;
    font-size: 8.9pt;
    line-height: 1.40;
    margin: 0;
  }}
  .cover {{
    background: linear-gradient(135deg, #0b1120 0%, #0f2942 60%, #0d4b56 100%);
    color: #f8fafc;
    border-radius: 10px;
    padding: 18px 22px;
    margin-bottom: 10px;
    border: 1.5px solid #14b8a6;
  }}
  .cover-tag {{
    display: inline-block;
    background: #14b8a6;
    color: #0b1120;
    font-weight: 700;
    font-size: 7.5pt;
    padding: 3px 8px;
    border-radius: 4px;
    letter-spacing: 0.6px;
    text-transform: uppercase;
  }}
  .cover h1 {{
    font-size: 17.2pt;
    margin: 7px 0 5px 0;
    line-height: 1.18;
    color: #ffffff;
  }}
  .cover p {{
    font-size: 9.2pt;
    color: #cbd5e1;
    margin: 0 0 9px 0;
  }}
  .kpi-row {{
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 7px;
  }}
  .kpi {{
    background: rgba(15, 23, 42, 0.82);
    border: 1px solid #334155;
    border-radius: 6px;
    padding: 6px 8px;
  }}
  .kpi .k-lbl {{ font-size: 7.0pt; color: #94a3b8; text-transform: uppercase; font-weight: 700; }}
  .kpi .k-val {{ font-size: 10.6pt; color: #14b8a6; font-weight: 700; margin-top: 2px; }}
  .kpi .k-sub {{ font-size: 7.1pt; color: #cbd5e1; margin-top: 1px; }}

  h2 {{
    font-size: 12.2pt;
    color: #0f2942;
    border-bottom: 2px solid #14b8a6;
    padding-bottom: 3px;
    margin: 12px 0 7px 0;
    page-break-after: avoid;
  }}
  h3 {{
    font-size: 9.8pt;
    color: #0d4b56;
    margin: 9px 0 5px 0;
    page-break-after: avoid;
  }}
  p {{ margin: 0 0 6px 0; }}
  ul {{ margin: 3px 0 6px 15px; padding: 0; }}
  li {{ margin-bottom: 2.5px; }}
  code {{
    background: #f1f5f9;
    color: #0f2942;
    padding: 0.5px 3.5px;
    border-radius: 3px;
    font-size: 8.0pt;
  }}

  .fig-box {{
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 7px;
    padding: 6px;
    margin: 6px 0 9px 0;
    text-align: center;
    break-inside: avoid;
  }}
  .fig-box img {{
    width: 100%;
    height: auto;
    border-radius: 4px;
    display: block;
  }}
  .fig-cap {{
    font-size: 7.7pt;
    color: #475569;
    margin-top: 4px;
    font-weight: 600;
  }}

  .photo-grid-4 {{
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 7px;
    margin: 6px 0 9px 0;
    break-inside: avoid;
  }}
  .photo-grid-5 {{
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
    margin: 6px 0 9px 0;
    break-inside: avoid;
  }}
  .p-card {{
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 5px;
    text-align: center;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }}
  .p-card img {{
    width: 100%;
    height: 36mm;
    object-fit: contain;
    background: #f8fafc;
    border-radius: 4px;
  }}
  .p-card.tall img {{
    height: 30mm;
  }}
  .p-title {{
    font-size: 7.6pt;
    font-weight: 700;
    color: #0f2942;
    margin-top: 4px;
  }}
  .p-sub {{
    font-size: 6.8pt;
    color: #475569;
    line-height: 1.25;
    margin-top: 2px;
  }}

  .two-col {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 9px;
    break-inside: avoid;
  }}
  .card {{
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-left: 3.5px solid #0d9488;
    border-radius: 6px;
    padding: 7px 9px;
  }}
  .card.warn {{ border-left-color: #d97706; background: #fffbeb; }}
  .card.danger {{ border-left-color: #dc2626; background: #fef2f2; }}
  .card h4 {{
    margin: 0 0 3px 0;
    font-size: 8.9pt;
    color: #0f172a;
  }}

  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 5px 0 8px 0;
    font-size: 7.6pt;
    break-inside: avoid;
  }}
  th {{
    background: #0f2942;
    color: #ffffff;
    text-align: left;
    padding: 4.5px 5.5px;
    border: 1px solid #1e293b;
    font-weight: 700;
  }}
  td {{
    padding: 4px 5.5px;
    border: 1px solid #cbd5e1;
    vertical-align: top;
  }}
  tr:nth-child(even) td {{ background: #f8fafc; }}
  .badge-good {{ background: #dcfce7; color: #166534; font-weight: 700; padding: 1px 4px; border-radius: 3px; }}
  .badge-warn {{ background: #fef3c7; color: #92400e; font-weight: 700; padding: 1px 4px; border-radius: 3px; }}
  .badge-bad {{ background: #fee2e2; color: #991b1b; font-weight: 700; padding: 1px 4px; border-radius: 3px; }}
  .page-break {{ page-break-before: always; }}
</style>
</head>
<body>

<div class="cover">
  <span class="cover-tag">SH-WR1 Engineering &amp; Global Prototype Dossier</span>
  <h1>Autonomous Arm, One vs. Two Hands, Convertible Brush Exchange &amp; Storage Analysis</h1>
  <p>Complete architectural &amp; prototype study across all <b>16 benchmark cleaning robots</b> (+3 specialist brush-exchanging startups), comparing <b>Inside-Body</b>, <b>Top-Deck</b>, <b>Side-Hook</b>, and <b>Front/Rear-Hook</b> brush mounting plus step-by-step demonstrations for <b>Western Commodes</b>, <b>Urinals</b>, <b>Wash Basins</b>, and <b>Mirrors</b>.</p>
  <div class="kpi-row">
    <div class="kpi">
      <div class="k-lbl">Industry Scope</div>
      <div class="k-val">16 + 3 Startups</div>
      <div class="k-sub">6 chart arm-bots + 3 brush startups + 10 non-arm bots</div>
    </div>
    <div class="kpi">
      <div class="k-lbl">Recommended Hand</div>
      <div class="k-val">1 Arm Hybrid J5</div>
      <div class="k-sub">IP67 Brush Hub + recessed 2F utility clamp</div>
    </div>
    <div class="kpi">
      <div class="k-lbl">Best Brush Storage</div>
      <div class="k-val">Inside Body Bay</div>
      <div class="k-sub">Vortex rinse pocket + flush rear cassette</div>
    </div>
    <div class="kpi">
      <div class="k-lbl">Chassis Clearance</div>
      <div class="k-val">430 mm Width</div>
      <div class="k-sub">+85 mm/side margin in 600 mm stall doors</div>
    </div>
  </div>
</div>

<h2>1. Complete 16-Company Benchmark (+3 Startups): Arms, Hands &amp; Brush Storage</h2>
<p>Of the 16 commercial platforms in the industry benchmark table, <b>10 have zero arms</b> (3 contactless UV-C/mist towers and 7 floor-only scrubbers) and <b>6 carry articulated arms</b> (4 single-arm, 2 dual-arm). Adding 3 specialist brush-exchanging startups (<i>Loki Robotics</i>, <i>Cleaning Robotics TCR</i>, <i>Altan Giddel</i>) reveals every real-world strategy for storing and swapping washroom brushes.</p>

<div class="fig-box">
  <img src="{img10}" alt="16 Companies + 3 Startups Taxonomy" style="max-height: 112mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 1.1 — Classification of all 16 commercial robots + 3 specialist startups by arm count (0 / 1 / 2), hand architecture, and brush storage location.</div>
</div>

<h3>1.1 Official Website &amp; Press Prototype Gallery — Arm-Equipped Startups</h3>
<div class="photo-grid-4">
  <div class="p-card">
    <img src="{r_primech1}" alt="Primech AI HYTRON"/>
    <div class="p-title">Primech AI HYTRON (SG)</div>
    <div class="p-sub"><b>1 Arm (6-DOF)</b> | <b>INSIDE BAY:</b> Arm folds into sealed top/side EO/HOCl self-clean pocket.</div>
  </div>
  <div class="p-card">
    <img src="{r_abluo_mk2}" alt="HiveBotics Abluo Mk2"/>
    <div class="p-title">HiveBotics Abluo Mk2 (SG)</div>
    <div class="p-sub"><b>1 Arm (6-DOF)</b> | <b>FIXED TURRET:</b> 173&deg;C steam, chem jet &amp; vac; edge tools in body bay.</div>
  </div>
  <div class="p-card">
    <img src="{r_lions_t1}" alt="LionsBot T1"/>
    <div class="p-title">LionsBot T1 (SG)</div>
    <div class="p-sub"><b>2 Arms (Dual)</b> | <b>INSIDE BAY:</b> Litter + scrub arms w/ onboard tool-rinse bay.</div>
  </div>
  <div class="p-card">
    <img src="{r_ugo}" alt="Mira Robotics ugo"/>
    <div class="p-title">Mira Robotics ugo (JP)</div>
    <div class="p-sub"><b>2 Arms (7-axis)</b> | <b>OUTSIDE CART:</b> Dual 1-axis grippers use front utility cart tools.</div>
  </div>
</div>

<div class="photo-grid-4">
  <div class="p-card">
    <img src="{r_abluo_sink}" alt="HiveBotics Sink Cleaning"/>
    <div class="p-title">Abluo Live Sink Action</div>
    <div class="p-sub">Close-up of fixed multi-nozzle wrist turret servicing a commercial wash basin.</div>
  </div>
  <div class="p-card">
    <img src="{r_loki1}" alt="Loki Robotics"/>
    <div class="p-title">Loki Robotics (CH — Bonus)</div>
    <div class="p-sub"><b>1 Arm (RealMan)</b> | <b>TOP/SIDE SOCKETS:</b> Circular top tool bays + lower rear pad rack.</div>
  </div>
  <div class="p-card">
    <img src="{r_loki2}" alt="Loki Top-Down Tool Bays"/>
    <div class="p-title">Loki Dual Tool Bays</div>
    <div class="p-sub">Top-down view showing swappable brush sockets beside the vertical Z-mast.</div>
  </div>
  <div class="p-card">
    <img src="{r_tcr}" alt="Cleaning Robotics TCR"/>
    <div class="p-title">Cleaning Robotics TCR (EU)</div>
    <div class="p-sub"><b>1 Arm</b> | <b>TOP-SIDE STAND:</b> Auto quick-change tool plate mounted beside toilet arm.</div>
  </div>
</div>

<div class="two-col">
  <div class="card">
    <h4>Somatic BCR (US12440076B2) &amp; Wangchao C1 (CN310188487S)</h4>
    <ul>
      <li><b>Somatic BCR (USA):</b> 1 Arm (6-DOF) + dedicated door-opening module; stores spray, scrub &amp; vacuum wands on an <b>outer-surface tool-change rack</b> (<code>US12440076B2</code>). No belly floor deck.</li>
      <li><b>Wangchao C1 (China):</b> 1 VLA Arm + <b>integrated belly floor scrub/suction deck</b> inside a narrow IP chassis (<code>CN310188487S</code>), targeting standalone multi-fixture + floor cleaning.</li>
      <li><b>Altan Giddel (USA):</b> Portable bowl-mounted curved telescopic arm (shown right) proving curved under-rim geometry works without complex wrists.</li>
    </ul>
  </div>
  <div class="fig-box" style="margin:0;">
    <div style="display:grid; grid-template-columns: 0.55fr 1.45fr; gap:6px; align-items:center;">
      <img src="{r_giddel}" alt="Altan Giddel" style="height:31mm; object-fit:contain; background:#fff;"/>
      <img src="{slide08}" alt="3 Mechanical Archetypes" style="height:31mm; object-fit:contain; background:#fff;"/>
    </div>
    <div class="fig-cap">Left: Altan Giddel curved under-rim arm. Right: Somatic/HYTRON (arm-only) vs. Floor Scrubbers vs. Wangchao/SH-WR1 Hybrid.</div>
  </div>
</div>

<div class="page-break"></div>

<h3>1.2 Non-Arm Platforms in the 16-Robot Chart (3 UV-C Towers + 7 Floor Scrubbers)</h3>
<p>None of these 10 machines have an articulated arm or interchangeable fixture brushes; they serve as the contactless sanitization baseline and the under-chassis cylindrical floor-deck benchmarks (such as Pudu CC1 and K&auml;rcher KIRA B 50).</p>

<div class="photo-grid-5">
  <div class="p-card tall"><img src="{r_pudu2}" alt="Pudu Puductor 2"/><div class="p-title">Pudu Puductor 2</div><div class="p-sub">0 Arms | 15L dry mist + 4&times;36W UV-C</div></div>
  <div class="p-card tall"><img src="{r_keenon}" alt="Keenon M2"/><div class="p-title">Keenon M2</div><div class="p-sub">0 Arms | 6-nozzle mist + 4 UV-C sets</div></div>
  <div class="p-card tall"><img src="{r_sesto}" alt="SESTO HealthGUARD"/><div class="p-title">SESTO HealthGUARD</div><div class="p-sub">0 Arms | Magnus AMR + spray + UV-C</div></div>
  <div class="p-card tall"><img src="{r_phantas}" alt="Gausium Phantas"/><div class="p-title">Gausium Phantas</div><div class="p-sub">0 Arms | 330 mm 4-in-1 floor AMR</div></div>
  <div class="p-card tall"><img src="{r_r3}" alt="LionsBot R3 Scrub"/><div class="p-title">LionsBot R3 Scrub</div><div class="p-sub">0 Arms | 370/520 mm; pairs w/ T1</div></div>
</div>
<div class="photo-grid-5">
  <div class="p-card tall"><img src="{r_cc1}" alt="Pudu CC1"/><div class="p-title">Pudu CC1 (Cutaway)</div><div class="p-sub">0 Arms | 400 mm cylindrical roller</div></div>
  <div class="p-card tall"><img src="{r_sd20}" alt="Peppermint SD20"/><div class="p-title">Peppermint SD20 (IN)</div><div class="p-sub">0 Arms | 440+ mm Pune airport deck</div></div>
  <div class="p-card tall"><img src="{r_kira}" alt="Karcher KIRA B 50"/><div class="p-title">K&auml;rcher KIRA B 50</div><div class="p-sub">0 Arms | 550 mm roller + 2L hopper</div></div>
  <div class="p-card tall"><img src="{r_br30}" alt="Karcher BR 30/4 C"/><div class="p-title">K&auml;rcher BR 30/4 C</div><div class="p-sub">0 Arms | 300 mm 1,450 RPM roller</div></div>
  <div class="p-card tall"><img src="{r_tn70}" alt="Sparkoz TN 70"/><div class="p-title">Sparkoz TN 70</div><div class="p-sub">0 Arms | 580W floor scrubber (70/50L)</div></div>
</div>

<h2>2. One Hand vs. Two Hands (Autonomous + Brushing) &amp; Engineering Complications</h2>
<p>Can we equip a washroom robot with <b>two hands</b> — one autonomous picking/door hand and one convertible brushing hand? Yes, in four distinct mechanical ways, each with sharply different corrosion, torque, cost, and stall-clearance trade-offs:</p>

<div class="fig-box">
  <img src="{vis17}" alt="Visual Comparison of One vs Two Hands" style="max-height: 98mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 2.1 — Visual comparison: (A) 5-finger dexterous hand failing wet, (B) Dual-arm 2-hand stall collision risk, (C) 180&deg; flip dual wrist, and (D) Recommended IP67 hybrid J5 quick-change hub + recessed 2F clamp.</div>
</div>

<div class="fig-box" style="padding:4px; margin:4px 0 6px 0;">
  <img src="{img11}" alt="One vs Two Hands Engineering Analysis" style="max-height: 82mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 2.2 — Quantified engineering scorecard and the 4 critical complications of adding robotic hands in wet, corrosive washrooms.</div>
</div>

<h3 style="margin:5px 0 3px 0;">2.1 Startup &amp; Commercial Arm Prototype Comparison: Arm Count &amp; Brush Placement</h3>
<table style="font-size: 7.0pt; margin: 3px 0 4px 0;">
  <thead>
    <tr>
      <th>Company / Robot</th>
      <th>Arms &amp; DOF</th>
      <th>Hand / Brush Swap Strategy</th>
      <th>Where Brushes Are Stored</th>
      <th>Key Pros &amp; Cons</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>Primech AI HYTRON</b> (SG)</td>
      <td>1 Arm (6-DOF)</td>
      <td>Force-controlled brush + spot wiper</td>
      <td><span class="badge-good">Inside Body</span> Sealed EO/HOCl bay</td>
      <td><b>+</b> Clean hidden stow; auto-sanitizes brush.<br><b>-</b> 100–128 kg Mecanum; no belly scrub deck.</td>
    </tr>
    <tr>
      <td><b>Somatic BCR</b> (USA)</td>
      <td>1 Arm (6-DOF)</td>
      <td>Quick-change coupler + door module</td>
      <td><span class="badge-warn">Outside Body</span> Outer tool-swap rack</td>
      <td><b>+</b> Segregates WC vs. sink wands (<code>US12440076B2</code>).<br><b>-</b> Exposed rack; no belly floor deck.</td>
    </tr>
    <tr>
      <td><b>HiveBotics Abluo Mk2</b> (SG)</td>
      <td>1 Arm (6-DOF)</td>
      <td>Fixed 173&deg;C steam/chem/vac turret</td>
      <td><span class="badge-warn">Fixed Turret</span> + body edge-tool dock</td>
      <td><b>+</b> 0 s swap; high-temp steam sterilizes head.<br><b>-</b> Heavy wrist (&gt;3.5 kg); 180–200 kg mass.</td>
    </tr>
    <tr>
      <td><b>LionsBot T1</b> (SG)</td>
      <td>2 Arms (Dual)</td>
      <td>Dual arms (litter + scrub)</td>
      <td><span class="badge-good">Inside Body</span> Onboard tool-rinse bay</td>
      <td><b>+</b> Bimanual lid/trash + scrub; teleop fallback.<br><b>-</b> High cost; pairs w/ R3/R5 for open floors.</td>
    </tr>
    <tr>
      <td><b>Mira Robotics ugo</b> (JP)</td>
      <td>2 Arms (7-axis)</td>
      <td>Dual 1-axis parallel grippers</td>
      <td><span class="badge-warn">Outside Cart</span> Utility tool tray</td>
      <td><b>+</b> Opens doors &amp; handles building chores.<br><b>-</b> Tall ~100 kg mast; relies on remote operators.</td>
    </tr>
    <tr>
      <td><b>Wangchao C1</b> (CN)</td>
      <td>1 Arm (VLA)</td>
      <td>Articulated EOAT + belly deck</td>
      <td><span class="badge-good">Inside/Rear</span> Modular chassis dock</td>
      <td><b>+</b> True hybrid (arm + belly scrub/vac deck).<br><b>-</b> Tight internal packaging limits water tanks.</td>
    </tr>
    <tr>
      <td><b>Loki Robotics</b> (CH — Bonus)</td>
      <td>1 Arm (RM)</td>
      <td>Auto quick-change pads &amp; brush</td>
      <td><span class="badge-warn">Top/Side &amp; Rear</span> Open dual bays</td>
      <td><b>+</b> Ultra-compact 40&times;40 cm base; fast pad swap.<br><b>-</b> Exposed pads/toilet brush visible publicly.</td>
    </tr>
    <tr>
      <td><b>Cleaning Rob. TCR</b> (EU — Bonus)</td>
      <td>1 Arm</td>
      <td>Auto quick-change bowl brush</td>
      <td><span class="badge-warn">Top-Side Stand</span> Disinfection dock</td>
      <td><b>+</b> Automated brush disinfection stand.<br><b>-</b> Open stand requires splash containment.</td>
    </tr>
    <tr>
      <td><b>SH-WR1M Target</b> (IN)</td>
      <td>1 Arm (7-DOF)</td>
      <td>J5 IP67 Coupler + 2F Utility Clamp</td>
      <td><span class="badge-good">Inside Body</span> Vortex Bay + Cassette</td>
      <td><b>+</b> 430 mm door fit, 0 snag, segregated rinse.<br><b>-</b> Needs ARM-03 gas spring &amp; 900 mm lift check.</td>
    </tr>
  </tbody>
</table>

<div class="page-break"></div>

<h2>3. Complete SH-WR1M 7-DOF Autonomous Arm &amp; J5 Convertible Hub</h2>
<p>Instead of fragile multi-finger hands or expensive dual arms, <b>SH-WR1M</b> places a single <b>7-DOF manipulator</b> inside a starboard recessed pocket (<code>Y = -142 mm</code>) so the chassis stays <b>430 mm wide</b> while reaching from toilet bowls (<code>Z = 220 mm</code>) up to mirrors (<code>1,320–1,550+ mm</code>).</p>

<div class="fig-box">
  <img src="{img12}" alt="7-DOF Arm Architecture and J5 Cutaway" style="max-height: 82mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 3.1 — Exact SH-WR1M 7-DOF kinematic chain (LFT-01 + LFT-02 + J1..J5), ARM-03 gas spring assist, and J5 convertible brush hub cutaway.</div>
</div>

<div class="two-col">
  <div class="card">
    <h4>7-DOF Joint &amp; Actuator Chain (<code>sh_wr1m_params.yaml</code>)</h4>
    <ul>
      <li><b><code>LFT-01</code> &amp; <code>LFT-02</code>:</b> Prismatic pocket rails; <b>must extend <code>LFT-02 &ge; 210 mm</code> before pitching <code>J2</code></b> to clear pocket roof (<code>Z = 725 mm</code>).</li>
      <li><b><code>J1 / J2 / J3 / J5</code>:</b> Damiao <code>DM-J8009P-2EC</code> QDD (<code>20 N&middot;m</code> cont / <code>40 N&middot;m</code> peak); <b><code>ARM-03</code> Suspa C16 gas spring</b> drops <code>J2</code> gravity load from <code>37.2</code> to <code>19.2 N&middot;m</code>.</li>
      <li><b><code>J4</code> Roll (<code>DM-J4340P-2EC</code>, <code>9 N&middot;m</code>):</b> Max <code>32V</code> — needs dedicated <code>24V</code> rail. Paired w/ <code>SEN-01</code> F/T + <code>CAM-02</code> RGB-D + IP67 bellows.</li>
    </ul>
    <div style="margin-top:5px; padding:5px 7px; background:#fffbeb; border-left:3px solid #d97706; font-size:7.6pt;">
      <b>Open Conflict:</b> CAD uses <code>305/220 mm</code> stroke (ceiling <code>~1.38 m</code>, missing <code>1.55 m</code> mirrors); BOM specifies <code>900/600 mm</code> (ceiling <code>~1.97 m</code>). Freeze before Prototype v1 PO.
    </div>
  </div>
  <div class="two-col" style="grid-template-columns:1fr; gap:6px;">
    <div class="fig-box" style="margin:0;">
      <img src="{img02}" alt="SH-WR1M Poses and Exploded View" style="max-height: 41mm; width: auto; margin: 0 auto;"/>
      <div class="fig-cap">Figure 3.2 — Stowed (Vortex bay), Low WC, High Mirror &amp; 6-layer exploded CAD.</div>
    </div>
    <div class="fig-box" style="margin:0;">
      <img src="{img03}" alt="Workspace Reachability CAD vs BOM" style="max-height: 41mm; width: auto; margin: 0 auto;"/>
      <div class="fig-cap">Figure 3.3 — Workspace reachability: 305/220 mm CAD vs. 900/600 mm BOM.</div>
    </div>
  </div>
</div>

<div class="page-break"></div>

<div class="fig-box">
  <img src="{img04}" alt="CoG Stability and Joint Torques" style="max-height: 76mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 3.4 — Base tipping margin across dry (96.1 kg) &amp; wet (118.1 kg) loads plus J2 gas-spring torque reduction (37.2 &rarr; 19.2 N&middot;m).</div>
</div>

<h2>4. Where to Add Convertible Brushes: Inside Body vs. Top vs. Side Hook vs. Front/Rear Hook</h2>
<p>Evaluating every candidate mounting zone on the <code>620 (L) &times; 430 (W) &times; 980 (H) mm</code> shell inside standard <code>600 mm</code> restroom doors and <code>900 &times; 1200 mm</code> Indian NBC 2016 cubicles:</p>

<div class="fig-box">
  <img src="{vis18}" alt="Visual 4 Brush Storage Concepts" style="max-height: 92mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 4.1 — Visual industrial design comparison of all 4 brush storage placements on a compact washroom robot.</div>
</div>

<div class="page-break"></div>

<div class="fig-box">
  <img src="{img13}" alt="CAD 4 Locations Map" style="max-height: 82mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 4.2 — Exact Top (X-Y) and Side (X-Z) packaging zones on SH-WR1M showing 600 mm doorway limits and snag envelopes.</div>
</div>

<div class="fig-box">
  <img src="{img14}" alt="Pros and Cons Scorecard" style="max-height: 78mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 4.3 — 8-criterion engineering heatmap &amp; pros/cons summary: Inside-Body Vortex Pocket + Flush Rear Cassette wins decisively.</div>
</div>

<table>
  <thead>
    <tr>
      <th>Location</th>
      <th>Chassis Coordinates</th>
      <th>Doorway &amp; Snag Impact</th>
      <th>Contamination &amp; Verdict</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>1. Inside Body (Vortex + Cassette)</b></td>
      <td><code>X=+74..306</code>, <code>Y=-212..-77</code></td>
      <td><code>430 mm</code> preserved (+85 mm/side margin)</td>
      <td><span class="badge-good">RECOMMENDED</span> Captures drips; hidden &amp; auto-rinsed.</td>
    </tr>
    <tr>
      <td><b>2. Top of Robot Carousel</b></td>
      <td><code>Z=980..1,180 mm</code></td>
      <td><code>430 mm</code> width ok; raises CoG</td>
      <td><span class="badge-warn">POOR WET</span> Drips onto electronics/cameras; eye-level soil.</td>
    </tr>
    <tr>
      <td><b>3. Side Hanging Hooks</b></td>
      <td><code>Y=&plusmn;217..295 mm</code></td>
      <td><code>510–590 mm</code> width! Snags health faucets</td>
      <td><span class="badge-bad">FAIL</span> Scrapes 600 mm doors &amp; stalls; visible drips.</td>
    </tr>
    <tr>
      <td><b>4A/B. Front (+X) / Rear (-X) Hook</b></td>
      <td><code>X=+312..397</code> / <code>-312..-397</code></td>
      <td>Front blocks RGB-D; Rear keeps 430 mm width</td>
      <td><span class="badge-warn">REAR ONLY IF SHROUDED</span> Used by Somatic/Loki; needs drip tray.</td>
    </tr>
  </tbody>
</table>

<div class="page-break"></div>

<h2>5. Step-by-Step Hand Mode &amp; Brush Exchange Across All 4 Fixtures</h2>
<p>Each washroom fixture triggers a strict sequence across the <b>Auxiliary 2F Utility Clamp ("Hand 1")</b> and the <b><code>J5</code> Quick-Change Convertible Brush Hub ("Hand 2")</b>, enforcing physical socket segregation so the toilet-bowl brush never touches sinks or mirrors.</p>

<div class="fig-box" style="padding:4px; margin:4px 0 6px 0;">
  <img src="{vis19}" alt="Visual Step by Step Fixture Cleaning" style="max-height: 67mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 5.1 — Visual step-by-step demonstration of the arm swapping hands &amp; brushes across Western Commode, Urinal, Wash Basin, and Mirror.</div>
</div>

<div class="fig-box" style="padding:4px; margin:4px 0 6px 0;">
  <img src="{img15}" alt="Detailed Fixture Workflow Diagram" style="max-height: 67mm; width: auto; margin: 0 auto;"/>
  <div class="fig-cap">Figure 5.2 — Engineering state flow (Approach/Prep Hand &rarr; Dock Brush Swap &rarr; F/T Controlled Scrub/Vac &rarr; Vortex Rinse) for all 4 fixtures.</div>
</div>

<table style="font-size: 7.1pt; margin: 3px 0 0 0;">
  <thead>
    <tr>
      <th>Step / Fixture</th>
      <th>Active Hand / Tool ID</th>
      <th>Target Pose (<code>Z</code>) &amp; Force</th>
      <th>Storage Socket &amp; Hygiene Rule</th>
      <th>Key India / Field Guardrail</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>1. Western Commode (EWC)</b></td>
      <td><b>2F Clamp</b> (lid) &rarr; <code>TOOL_TOILET_BRUSH</code> (Curved J-neck)</td>
      <td><code>Z = 220–420 mm</code><br><code>8–10 N</code> F/T load</td>
      <td><span class="badge-good">Inside Vortex Bay</span><br>Toilet-Only isolated socket + EO/HOCl spin rinse</td>
      <td>RGB-D detects hanging <b>health-faucet hose</b> to prevent snagging wall plumbing.</td>
    </tr>
    <tr>
      <td><b>2. Urinal</b></td>
      <td><code>TOOL_ROTARY_SCRUBBER</code> (High-RPM disc + spray)</td>
      <td><code>Z = 780 mm</code><br><code>12 N</code> normal force</td>
      <td><span class="badge-good">Inside Porcelain Rack</span><br>Separate from EWC socket; rinses into drain</td>
      <td>Descaler pod + reverse-polarity EO/HOCl prevents hard-water scale clogging jets.</td>
    </tr>
    <tr>
      <td><b>3. Wash Basin &amp; Counter</b></td>
      <td><b>2F Clamp</b> (trash) &rarr; <code>TOOL_ROTARY_SCRUBBER</code> &rarr; <code>TOOL_SQUEEGEE_WIPER</code></td>
      <td><code>Z = 880 mm</code><br><code>4–12 N</code> downward</td>
      <td><span class="badge-good">Clean Socket / Cassette</span><br>Never shares toilet/urinal tools</td>
      <td>Vacuum strip recovers counter puddles before mirror wipe begins.</td>
    </tr>
    <tr>
      <td><b>4. Mirror &amp; Glass</b></td>
      <td><code>TOOL_SQUEEGEE_WIPER</code> (Microfiber + mist + vac strip)</td>
      <td><code>Z = 1,320–1,550+ mm</code><br><code>8–10 N</code> glass contact</td>
      <td><span class="badge-warn">Lift Stroke Gate</span><br>Needs <code>900 mm</code> BOM lift for <code>1.55 m+</code></td>
      <td>Overlapping vertical vac-squeegee passes prevent hard-water streaks.</td>
    </tr>
  </tbody>
</table>

</body>
</html>
"""


def compile_pdf(pdf_out: Path, copy_to_downloads: bool = True) -> Path:
    """Write HTML build file and print to PDF via headless Google Chrome."""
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
    parser = argparse.ArgumentParser(description="Compile SH-WR1 16-company, arm & brush-storage PDF.")
    parser.add_argument("--out", type=Path, default=DEFAULT_PDF, help="Output PDF path")
    parser.add_argument("--no-downloads-copy", action="store_true", help="Skip copying to ~/Downloads")
    args = parser.parse_args()

    out = compile_pdf(args.out, copy_to_downloads=not args.no_downloads_copy)
    print(f"Compiled PDF: {out} ({out.stat().st_size} bytes)")
    if not args.no_downloads_copy and DOWNLOADS_PDF.exists():
        print(f"Copied PDF to Downloads: {DOWNLOADS_PDF} ({DOWNLOADS_PDF.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
