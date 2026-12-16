#!/usr/bin/env python3
"""Compile the SH-WR1 Global Arm & Brush Placement Visual Atlas PDF (~12 A4 pages)."""

from __future__ import annotations

import argparse
from pathlib import Path
import shutil
import subprocess

REPO_ROOT = Path(__file__).resolve().parents[2]
IMAGES_DIR = REPO_ROOT / "docs" / "reports" / "images"
REF_DIR = IMAGES_DIR / "ref_prototypes"
EXT_DIR = IMAGES_DIR / "ref_prototypes_ext"
POMODO_DIR = IMAGES_DIR / "pomodo_ref"
RESEARCH_IMG_DIR = REPO_ROOT / "docs" / "research" / "images"

DEFAULT_PDF = (
    REPO_ROOT / "docs" / "reports" / "SH-WR1-Global-Arm-Brush-Placement-Visual-Atlas.pdf"
)
DOWNLOADS_PDF = (
    Path("/home/rohith/Downloads") / "SH-WR1-Global-Arm-Brush-Placement-Visual-Atlas.pdf"
)


def _img_uri(path: Path) -> str:
    if not path.exists():
        raise FileNotFoundError(f"Missing required visual atlas image: {path}")
    return path.resolve().as_uri()


def _card(img_uri: str, title: str, badge: str, bclass: str, rows: list[tuple[str, str]]) -> str:
    """Render a clean, scannable photo + badge + key-fact card."""
    items_html = "".join(
        f'<div class="kv"><span class="k">{k}:</span> {v}</div>' for k, v in rows
    )
    return f"""
    <div class="pcard">
      <div class="pcard-img-wrap">
        <img src="{img_uri}" alt="{title}"/>
      </div>
      <div class="pcard-body">
        <div class="pcard-head">
          <span class="pcard-title">{title}</span>
          <span class="badge {bclass}">{badge}</span>
        </div>
        {items_html}
      </div>
    </div>"""


def build_html_document() -> str:
    """Return print-ready HTML5 for the visual-first Global Arm & Brush Placement Atlas."""
    # Core plates 20..24 + existing CAD/ADR visuals
    p20 = _img_uri(IMAGES_DIR / "20_8_arm_placement_topologies_visual.png")
    p21 = _img_uri(IMAGES_DIR / "21_11_tool_brush_placements_visual.png")
    p22 = _img_uri(IMAGES_DIR / "22_pomodo_visual_teardown.png")
    p23 = _img_uri(IMAGES_DIR / "23_shwr1m_kinematic_proof_rear_vs_pocket.png")
    p24 = _img_uri(IMAGES_DIR / "24_shwr1m_locked_blueprint_cutaway.png")

    img01 = _img_uri(IMAGES_DIR / "01_cad_anatomy_and_doorway.png")
    img02 = _img_uri(IMAGES_DIR / "02_arm_poses_and_exploded.png")
    slide07 = _img_uri(RESEARCH_IMG_DIR / "slide_07_image-7-1.png")
    slide08 = _img_uri(RESEARCH_IMG_DIR / "slide_08_image-8-1.jpg")

    # Existing ref_prototypes
    r_primech1 = _img_uri(REF_DIR / "primech_hytron_1.jpg")
    r_primech_demo = _img_uri(REF_DIR / "primech_hytron_demo.jpg")
    r_abluo_mk2 = _img_uri(REF_DIR / "hivebotics_abluo_mk2.jpg")
    r_abluo_sink = _img_uri(REF_DIR / "hivebotics_sink.jpg")
    r_loki1 = _img_uri(REF_DIR / "loki_robotics_1.jpg")
    r_loki2 = _img_uri(REF_DIR / "loki_robotics_2.jpg")
    r_tcr = _img_uri(REF_DIR / "cleaning_robotics_tcr.jpg")
    r_lions_t1 = _img_uri(REF_DIR / "lionsbot_t1.jpg")
    r_ugo = _img_uri(REF_DIR / "mira_ugo.jpg")
    r_giddel = _img_uri(REF_DIR / "altan_giddel.jpg")
    r_kira = _img_uri(REF_DIR / "kaercher_kira_b50.jpg")

    # POMODO refs
    r_pomodo1 = _img_uri(POMODO_DIR / "Pomodo-img-01.jpeg")
    r_pomodo_f = _img_uri(POMODO_DIR / "POMODO-and-POMODO-F.jpg")

    # Newly fetched real internet photos
    e_somatic = _img_uri(EXT_DIR / "somatic_bcr.png")
    e_star_x2 = _img_uri(EXT_DIR / "star_species_x2.jpg")
    e_zeeq = _img_uri(EXT_DIR / "zeeqclean_zc01.jpg")
    e_dekon = _img_uri(EXT_DIR / "fraunhofer_dekonbot2.jpg")
    e_sudha = _img_uri(EXT_DIR / "amrita_sudha.jpg")
    e_alac = _img_uri(EXT_DIR / "fonda_alac.jpg")
    e_flashbot = _img_uri(EXT_DIR / "pudu_flashbot_arm.jpg")
    e_d7 = _img_uri(EXT_DIR / "pudu_d7.jpg")
    e_z70_arm = _img_uri(EXT_DIR / "roborock_saros_z70_arm.jpg")
    e_z70_dock = _img_uri(EXT_DIR / "roborock_saros_z70.jpg")
    e_k20 = _img_uri(EXT_DIR / "switchbot_k20_pro.png")
    e_zimmer = _img_uri(EXT_DIR / "zimmer_wmr2000.png")
    e_schunk_a = _img_uri(EXT_DIR / "schunk_aseptic.png")
    e_schunk_c = _img_uri(EXT_DIR / "schunk_cps.png")
    e_onrobot = _img_uri(EXT_DIR / "onrobot_quick_changer.jpg")

    c_primech = _card(
        r_primech1,
        "1. Primech AI — HYTRON (Singapore)",
        "A1 + B1 RECESS",
        "b-green",
        [
            ("Arm", "1x 6-DOF arm on top-front deck (733x409x1,311 mm)"),
            ("Brushes", "4-5 recessed vertical slots behind shoulder + EO rinse"),
            ("Floor", "No belly scrub deck (4-wheel Mecanum)"),
        ],
    )
    c_somatic = _card(
        e_somatic,
        "2. Somatic — BCR-X (USA, US12440076)",
        "FRONT ARM + TOP/REAR RACK",
        "b-blue",
        [
            ("Arm", "1x 6-DOF front arm + door module + corrugated hose"),
            ("Brushes", "Top/outer tool-change rack w/ brass fluid coupler"),
            ("Floor", "Spray/vac wands + blower (no belly roller)"),
        ],
    )
    c_abluo = _card(
        r_abluo_mk2,
        "3. HiveBotics — Abluo Mk2 (Singapore)",
        "NO-BRUSH TURRET",
        "b-amber",
        [
            ("Arm", "1x 6-DOF arm (MoveIt Pro), 750x460x1,500 mm, ~180 kg"),
            ("Tools", "Fixed 173 C steam + chem + vac + dry head (no cloths)"),
            ("Takeaway", "Heavy distal head exceeds SH-WR1M J2 20 N*m limit"),
        ],
    )
    c_loki = _card(
        r_loki2,
        "4. Loki Robotics — Loki (Switzerland)",
        "Z-MAST + 80 PADS",
        "b-blue",
        [
            ("Arm", "RealMan 6-DOF arm on central vertical lift (40x40 cm base)"),
            ("Brushes", "2 waist circular bays + front-lip hangers + 80 pads"),
            ("Takeaway", "Front-lip tools block SH-WR1M's low CAM-01 & LiDAR"),
        ],
    )
    c_tcr = _card(
        r_tcr,
        "5. Cleaning Robotics — TCR (Singapore)",
        "OPEN TOOL DECK",
        "b-teal",
        [
            ("Arm", "6-DOF arm on front-right corner w/ blue fluid umbilical"),
            ("Brushes", "Open stainless plate: left EO cup + 2 QTC mounts + sleeve"),
            ("Floor", "Cleans/dries under fixtures (no wide belly deck)"),
        ],
    )
    c_star = _card(
        e_star_x2,
        "6. Star Species — Star X2 / X2 Pro (China)",
        "3-IN-1 TOOL DOCK",
        "b-blue",
        [
            ("Arm", "1x embodied-AI arm (PCVLM vision + depth)"),
            ("Brushes", "Onboard dock swapping rotary brushes + 3-in-1 wash/dry head"),
            ("Takeaway", "Combines multi-mode turret + quick-change brushes"),
        ],
    )
    c_zeeq = _card(
        e_zeeq,
        "7. ZeeqClean — ZC-01 (Asia)",
        "SPLASH HOOD",
        "b-slate",
        [
            ("Mechanism", "Extendable telescoping spray/UV/hot-air wash arm"),
            ("Hygiene", "Extendable splash-sealing cover + base self-clean"),
            ("Privacy", "Non-camera sensors for public restroom privacy"),
        ],
    )
    c_lions = _card(
        r_lions_t1,
        "8. LionsBot — T1 (Singapore)",
        "DUAL ARM + RINSE BAY",
        "b-amber",
        [
            ("Arm", "2x folding arms flanking central vertical lift torso"),
            ("Brushes", "Internal tool-rinse/sterilization bay"),
            ("Floor", "No belly deck (teams with R3/R5 floor scrubbers)"),
        ],
    )
    c_pomodo_a = _card(
        r_pomodo1,
        "9A. Atomix POMODO (pomodo.co)",
        "CONCEPT RENDER",
        "b-amber",
        [
            ("Arm", "1x 7-DOF arm + wrist QTC + external black hose"),
            ("Tools", "2 top angled cradles (steam + dual-roller/squeegee) + side vac"),
            ("Audit", "Early Mecanum prototype frame lacks arm; renders AI-edited"),
        ],
    )
    c_pomodo_b = _card(
        r_pomodo_f,
        "9B. POMODO & POMODO-F Dual Scene",
        "DATA CENTER + WC",
        "b-amber",
        [
            ("Restroom", "Steams toilet while floor vacuum wand trails behind"),
            ("Data Center", "POMODO F swaps to soft HEPA brush on server racks"),
            ("Lesson", "2-in-1 roller+squeegee pod is smart; top wet holsters drip"),
        ],
    )

    # Academic & Indian cards
    c_dekon = _card(
        e_dekon,
        "10. Fraunhofer IPA — DeKonBot 2 (Germany)",
        "WET-DIP TANK",
        "b-green",
        [
            ("Arm", "UR 6-axis cobot on mobile base w/ stainless box"),
            ("Hygiene", "Brush dips into onboard disinfectant bath between tasks"),
            ("Lesson", "Matches SH-WR1M Vortex EO/HOCl wet-dip toilet cup"),
        ],
    )
    c_sudha = _card(
        e_sudha,
        "11. Amrita HuT Labs — Sudha (INDIA)",
        "EYE-IN-HAND CAM",
        "b-green",
        [
            ("Arm", "Mobile articulated arm w/ wrist camera + 2F pad/brush grip"),
            ("Target", "Built specifically for Indian/Western commode stains"),
            ("Lesson", "Validates SH-WR1M CAM-02 wrist RGB-D stain targeting"),
        ],
    )
    c_alac = _card(
        e_alac,
        "12. Fonda Global & A*STAR — ALAC 2.0 (SG)",
        "SLANTED TOOL DECK",
        "b-teal",
        [
            ("Arm", "Compact folding arm over angled front tool/scanner bay"),
            ("Target", "5-in-1: lifts seat, scans 3D, sprays, scrubs rim & dries"),
            ("Lesson", "Clean compact stall posture; bowl-focused workflow"),
        ],
    )
    c_giddel = _card(
        r_giddel,
        "13. Altan Robotech — Giddel (USA)",
        "CURVED J-NECK",
        "b-slate",
        [
            ("Arm", "Curved telescopic boom clamped onto toilet seat hinge"),
            ("Brush", "Curved brush geometry reaches deep under porcelain rim"),
            ("Lesson", "Borrow curved J-neck brush head for SH-WR1M J5 hub!"),
        ],
    )

    # Dual-arm & modular consumer cards
    c_ugo = _card(
        r_ugo,
        "14. ugo Pro / Nova (Japan)",
        "DUAL 7-DOF",
        "b-amber",
        [
            ("Pro vs Nova", "Pro: 440x580x1,800 mm, ~56 kg; Nova: 350 mm lift, 10 kg"),
            ("Tools", "Parallel grippers pick wands/cloths from cart/tray"),
            ("Lesson", "Dual arms double BOM cost & collide in 430 mm stalls"),
        ],
    )
    c_flash = _card(
        e_flashbot,
        "15. PUDU FlashBot Arm (China)",
        "DH11 5-FINGER",
        "b-red",
        [
            ("Specs", "539x515x1,440 mm, dual 7-DOF arms + 11-DOF 5-finger hands"),
            ("Tools", "15 kg dry delivery bay (no wet toilet scrubbing)"),
            ("Lesson", "5-finger tendon hands corrode in HCl/HOCl & slip on brushes"),
        ],
    )
    c_d7 = _card(
        e_d7,
        "16. PUDU D7 (China)",
        "SEMI-HUMANOID",
        "b-amber",
        [
            ("Specs", "Rotating waist (0-2 m height), 65-80 cm reach, 10 kg/arm"),
            ("Use", "General logistics/service manipulation; wide dual-arm span"),
            ("Lesson", "Overkill & too wide for compact commercial cubicles"),
        ],
    )
    c_z70 = _card(
        e_z70_arm,
        "17. Roborock Saros Z70 — OmniGrip",
        "FLUSH ROOF POCKET",
        "b-teal",
        [
            ("Arm", "5-axis foldable arm hidden inside <80 mm flat top pocket"),
            ("Payload", "300 g light litter pickup; floor brushes stay under belly"),
            ("Lesson", "Great flush stowage concept; far too light for scrubbing"),
        ],
    )
    c_k20 = _card(
        e_k20,
        "18. SwitchBot K20+ Pro — FusionPlatform",
        "MODULAR TOP DECK",
        "b-slate",
        [
            ("Concept", "Mini vac drives under modular top deck (stand/purifier/arm)"),
            ("Status", "Home modularity showcase; unsuitable for wet biohazard tools"),
            ("Lesson", "Keep SH-WR1M rigid bolted pocket, not loose home docks"),
        ],
    )
    c_kira = _card(
        r_kira,
        "19. Kärcher KIRA B 50 (ADR-001 Roller)",
        "BELLY ROLLER + HOPPER",
        "b-green",
        [
            ("Deck", "Compact cylindrical roller + integrated debris hopper + squeegee"),
            ("Speed", "4-6.5 m2/min vs 1-2 m2/min arm scrubbing"),
            ("Lesson", "Exact floor-deck formula adopted in SH-WR1M ADR-001"),
        ],
    )

    # Industrial Quick-Changer Cards
    c_zimmer = _card(
        e_zimmer,
        "Zimmer WMR2000 Pharma",
        "HYGIENIC GOLD STD",
        "b-green",
        [
            ("Build", "Chemical-resistant PET housing (H2O2 safe), sealed gold pins"),
            ("Fit", "Direct model for SH-WR1M J5 bayonet + fluid/ID pins"),
        ],
    )
    c_schunk_a = _card(
        e_schunk_a,
        "SCHUNK Aseptic Changer",
        "WASHDOWN SEALED",
        "b-green",
        [
            ("Build", "Smooth gap-free washdown exterior, stainless alignment pins"),
            ("Fit", "Prevents bio-soil trapping in crevices during spray/rinse"),
        ],
    )
    c_schunk_c = _card(
        e_schunk_c,
        "SCHUNK CPS Series",
        "FLUID PORTS",
        "b-blue",
        [
            ("Build", "Ball-lock mechanical ring + side fluid/pneumatic ports"),
            ("Fit", "Shows how clean water & EO/HOCl pass through wrist hub"),
        ],
    )
    c_onrobot = _card(
        e_onrobot,
        "OnRobot IP67 Quick Changer",
        "LIGHTWEIGHT (~200 g)",
        "b-blue",
        [
            ("Build", "IP67 sealed, <5 s swap, +/-0.02 mm repeatability, 25-30 kg load"),
            ("Fit", "Compact footprint keeps SH-WR1M wrist under <2.4 kg target"),
        ],
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>SH-WR1 Global Arm &amp; Brush Placement Visual Atlas</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 10mm 11mm 12mm 11mm;
    @bottom-left {{
      content: "SH-WR1M Engineering Visual Atlas — Arm & Brush Placement Across 25+ Global Platforms";
      font-size: 7.5pt;
      color: #64748b;
      font-family: "DejaVu Sans", sans-serif;
    }}
    @bottom-right {{
      content: "Page " counter(page) " of " counter(pages);
      font-size: 7.5pt;
      color: #64748b;
      font-family: "DejaVu Sans", sans-serif;
    }}
  }}
  * {{ box-sizing: border-box; }}
  body {{
    font-family: "DejaVu Sans", Arial, sans-serif;
    color: #0f172a;
    margin: 0;
    font-size: 8.5pt;
    line-height: 1.35;
  }}
  .page {{ page-break-after: always; }}
  .page:last-child {{ page-break-after: auto; }}

  .hero {{
    background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
    color: #ffffff;
    border-radius: 10px;
    padding: 14px 18px;
    margin-bottom: 10px;
  }}
  .hero h1 {{ margin: 0 0 4px 0; font-size: 16.5pt; letter-spacing: -0.2px; }}
  .hero p {{ margin: 0; font-size: 8.8pt; color: #cbd5e1; }}

  .sec-bar {{
    background: #0f172a;
    color: #ffffff;
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 10.5pt;
    font-weight: 700;
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }}
  .sec-bar span.sub {{ font-size: 7.8pt; font-weight: 400; color: #94a3b8; }}

  .kpi-row {{
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 10px;
  }}
  .kpi {{
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-top: 3px solid #2563eb;
    border-radius: 7px;
    padding: 7px 9px;
  }}
  .kpi .val {{ font-size: 11.5pt; font-weight: 800; color: #0f172a; }}
  .kpi .lbl {{ font-size: 7.2pt; color: #475569; margin-top: 2px; }}

  .plate {{
    width: 100%;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    display: block;
    margin-bottom: 8px;
  }}

  .callout {{
    border-radius: 7px;
    padding: 8px 11px;
    font-size: 8.1pt;
    margin-bottom: 8px;
  }}
  .c-warn {{ background: #fef2f2; border: 1px solid #fecaca; border-left: 4px solid #dc2626; }}
  .c-ok {{ background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; }}
  .c-info {{ background: #eff6ff; border: 1px solid #bfdbfe; border-left: 4px solid #2563eb; }}

  .grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }}
  .pcard {{
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #ffffff;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    break-inside: avoid;
  }}
  .pcard-img-wrap {{
    height: 122px;
    background: #f1f5f9;
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 1px solid #e2e8f0;
    padding: 4px;
  }}
  .pcard-img-wrap img {{
    max-height: 114px;
    max-width: 100%;
    object-fit: contain;
    border-radius: 4px;
  }}
  .pcard-body {{ padding: 7px 9px; }}
  .pcard-head {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
  }}
  .pcard-title {{ font-weight: 700; font-size: 8.6pt; color: #0f172a; }}
  .badge {{
    font-size: 6.4pt;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 4px;
    color: #ffffff;
    white-space: nowrap;
  }}
  .b-green {{ background: #15803d; }}
  .b-blue {{ background: #2563eb; }}
  .b-teal {{ background: #0d9488; }}
  .b-amber {{ background: #d97706; }}
  .b-red {{ background: #dc2626; }}
  .b-slate {{ background: #475569; }}

  .kv {{ font-size: 7.4pt; color: #334155; margin-bottom: 2px; }}
  .kv .k {{ font-weight: 700; color: #0f172a; }}

  table {{ width: 100%; border-collapse: collapse; font-size: 7.5pt; margin-top: 6px; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; vertical-align: top; }}
  th {{ background: #e2e8f0; color: #0f172a; font-weight: 700; }}
  tr:nth-child(even) td {{ background: #f8fafc; }}
</style>
</head>
<body>

<!-- PAGE 1: COVER & REPO TRUTH LOCK -->
<div class="page">
  <div class="hero">
    <h1>SH-WR1 Global Arm &amp; Brush Placement Visual Atlas</h1>
    <p>Easy-to-understand engineering field guide across 25+ global &amp; Indian robots, pomodo.co teardown, and simulation-verified SH-WR1M layout</p>
  </div>

  <div class="kpi-row">
    <div class="kpi"><div class="val">620 &times; 430 &times; 980 mm</div><div class="lbl">SH-WR1M Shell (clears 600 mm doors by +85 mm/side)</div></div>
    <div class="kpi"><div class="val">8 Arm | 11 Tool Modes</div><div class="lbl">Complete mechanical placement possibilities mapped</div></div>
    <div class="kpi"><div class="val">25+ Real Platforms</div><div class="lbl">Official website &amp; press photos verified visually</div></div>
    <div class="kpi"><div class="val">Starboard Pocket #1</div><div class="lbl">Only 0.2 mm IK error; Rear Cassette (-X) fails!</div></div>
  </div>

  <img class="plate" src="{img01}" alt="SH-WR1M CAD Anatomy and Doorway Check"/>

  <div class="callout c-warn">
    <strong>Critical Correction Fixed Today (Why Earlier Answers Shifted):</strong><br/>
    1. <b>Rear Cassette (-X) Is Unreachable on SH-WR1M:</b> Previous dossier notes suggested a rear upper cassette at <code>X = -310 mm</code>, but <code>sh_wr1m_params.yaml</code> limits <code>J1</code> yaw to <b>&plusmn;120&deg;</b> and places solid tanks + the electronics attic behind the shoulder. Live IK confirms rear targets fail by <b>226–321 mm</b> and collide (<b>-25 mm</b>).<br/>
    2. <b>Starboard Pocket Works:</b> Docking slots inside the starboard pocket (<code>X = 0.16..0.24 m, Y = -0.142 m, Z = 0.34..0.52 m</code>) solve cleanly within <b>0.2–0.39 mm</b>!
  </div>

  <div class="callout c-ok">
    <strong>Single Locked Decision:</strong> Keep the <b>Starboard-Pocket 7-DOF Arm</b> + split the <b>14.17 L pocket</b> into a <b>Lower Vortex Wet-Dip Toilet Basin</b> (<code>Z=340..440 mm</code>) and an <b>Upper Drip-Shielded Shelf</b> for clean tools (<code>Z=500..650 mm</code>) + <b>Under-Belly Cylindrical Roller Deck</b> (ADR-001).
  </div>
</div>

<!-- PAGE 2: ALL 8 ARM PLACEMENT TOPOLOGIES -->
<div class="page">
  <div class="sec-bar"><span>SECTION 1 — ALL 8 MECHANICAL WAYS TO PLACE A ROBOTIC ARM (A1–A8)</span><span class="sub">Visual Topology Guide</span></div>
  <img class="plate" src="{p20}" alt="All 8 Arm Placement Topologies"/>
  <table>
    <tr><th>Topology</th><th>Best Use Case</th><th>Main Engineering Trap</th><th>SH-WR1M Verdict</th></tr>
    <tr><td><b>A1. Top Pedestal</b> (HYTRON, Abluo)</td><td>Tall open-aisle washrooms</td><td>High CoG; long downward reach to 220 mm EWC</td><td>Replaced by Pocket (saves height)</td></tr>
    <tr><td><b>A2. Front-Corner + Open Deck</b> (TCR)</td><td>Low chassis w/ flat QTC deck beside arm</td><td>Open plate catches splashes; split tanks</td><td>Incompatible w/ 980 mm shell</td></tr>
    <tr><td><b>A3. Central Z-Lift Mast</b> (Loki, T1)</td><td>Floor-to-1.8 m mirror vertical reach</td><td>Tall mast blocks central forward cameras</td><td>Not needed if LFT-01 = 900 mm</td></tr>
    <tr><td><b>A4. Front-Center Well</b> (POMODO)</td><td>Symmetric left/right cubicle cleaning</td><td>Steals front tank volume; pitch-out first</td><td>Alternate V3 study only</td></tr>
    <tr><td><b>A5. Starboard Pocket + Slide</b> (SH-WR1M)</td><td>Narrow 430 mm body through 600 mm doors</td><td>Must extend LFT-02 &ge;210 mm; needs ARM-03</td><td><b>LOCKED BASELINE</b></td></tr>
    <tr><td><b>A6–A8. Flat Pocket / Dual Arm / Rim</b></td><td>Light litter (Z70), teleop (ugo), bowl-only (Giddel)</td><td>300 g limit / 2x cost &amp; stall hits / fixed to 1 bowl</td><td>Borrow J-neck brush from A8 only</td></tr>
  </table>
</div>

<!-- PAGE 3: ALL 11 BRUSH & TOOL PLACEMENTS -->
<div class="page">
  <div class="sec-bar"><span>SECTION 2 — ALL 11 WAYS TO PLACE BRUSHES &amp; TOOLS</span><span class="sub">Hygiene, Width &amp; Kinematics</span></div>
  <img class="plate" src="{p21}" alt="All 11 Tool and Brush Placement Possibilities"/>
  <div class="callout c-info">
    <strong>Plain-English Rule for Anyone Reading This Chart:</strong> Never hang wet toilet brushes on the outside sides (widens robot into doors &amp; snags Indian health-faucet hoses), on the front nose (blocks LiDAR/cameras), or on top (drips dirty water onto electronics). Keep 3 segregated arm tools <b>inside the Starboard Pocket (#1 + #2)</b> and move floor scrubbing onto the <b>Under-Belly Roller (#11)</b>.
  </div>
</div>

<!-- PAGE 4: POMODO.CO VISUAL TEARDOWN -->
<div class="page">
  <div class="sec-bar"><span>SECTION 3 — DEEP DIVE: POMODO™ (pomodo.co) ARM &amp; MULTI-BRUSH TEARDOWN</span><span class="sub">Real Hardware vs. Concept Renders</span></div>
  <img class="plate" src="{p22}" alt="POMODO Visual Hardware Teardown"/>
  <div class="grid-2">
    <div class="callout c-ok" style="margin:0;">
      <strong>What POMODO™ Gets Right (Worth Borrowing):</strong><br/>
      • <b>1 Arm + Smart Coupler:</b> Uses one 7-DOF cobot arm instead of expensive dual arms.<br/>
      • <b>2-in-1 Roller + Squeegee Pod (Top Cradle 2):</b> Combines two small scrub rollers + a T-bar wiper on one coupler—cuts swap trips on sinks &amp; mirrors!<br/>
      • <b>Side Vacuum-Drying Wand:</b> Leaves restroom tile dry to prevent slips.
    </div>
    <div class="callout c-warn" style="margin:0;">
      <strong>What to Avoid / Reality Check on pomodo.co:</strong><br/>
      • <b>Concept vs. Prototype Gap:</b> Real bare-frame photos (Panel 4) show a 2020-extrusion Mecanum base <em>without</em> the arm or holsters installed yet; UI/system graphics contain AI-render artifacts.<br/>
      • <b>External Top Holsters &amp; Hose:</b> Exposed roof tools drip on the body; external arm hose limits wrist roll; 4 Mecanum wheels slip on soapy wet tiles.
    </div>
  </div>
</div>

<!-- PAGE 5: REAL INTERNET PHOTOS — COMMERCIAL RESTROOM ROBOTS PART 1 -->
<div class="page">
  <div class="sec-bar"><span>SECTION 4A — REAL COMPANY PROTOTYPES: RESTROOM ARM ROBOTS (1–4)</span><span class="sub">Original Internet Photos</span></div>
  <div class="grid-2">
    {c_primech}
    {c_somatic}
    {c_abluo}
    {c_loki}
  </div>
  <div class="callout c-info" style="margin-top:8px;">
    <strong>Notice the Pattern:</strong> Every leading single-arm restroom startup keeps tools <em>either</em> recessed inside the upper deck (<b>Primech HYTRON</b>), on a compact open/rear plate (<b>Somatic, Loki</b>), or replaces brushes with steam (<b>HiveBotics</b>). None hang wet brushes on protruding side hooks.
  </div>
</div>

<!-- PAGE 6: REAL INTERNET PHOTOS — COMMERCIAL RESTROOM ROBOTS PART 2 -->
<div class="page">
  <div class="sec-bar"><span>SECTION 4B — REAL COMPANY PROTOTYPES: RESTROOM ARM ROBOTS (5–8)</span><span class="sub">Original Internet Photos</span></div>
  <div class="grid-2">
    {c_tcr}
    {c_star}
    {c_zeeq}
    {c_lions}
  </div>
  <div class="callout c-ok" style="margin-top:8px;">
    <strong>Look at Cleaning Robotics TCR (#5) &amp; Star Species (#6):</strong> TCR proves how clean an onboard <b>disinfection cup + 2 quick-change studs</b> works when placed right beside the arm base; Star Species shows how a <b>3-in-1 wash/dry/scrub head</b> minimizes tool-change downtime.
  </div>
</div>

<!-- PAGE 7: POMODO & BENCHMARK COMPARISON GALLERY -->
<div class="page">
  <div class="sec-bar"><span>SECTION 4C — POMODO™ VARIANTS &amp; WANGCHAO / JINGWU BENCHMARK</span><span class="sub">Clean-Sheet Reference</span></div>
  <div class="grid-2">
    {c_pomodo_a}
    {c_pomodo_b}
  </div>
  <img class="plate" src="{slide08}" alt="Global Benchmark Gallery" style="margin-top:8px; max-height:245px; object-fit:contain; background:#fff;"/>
  <table>
    <tr><th>Additional Verified China Systems</th><th>Dimensions / Arm</th><th>Tool &amp; Brush Storage Strategy</th><th>Floor Deck?</th></tr>
    <tr><td><b>Wangchao — C1 (CN310188487S)</b></td><td>1x VLA articulated arm on narrow IP chassis</td><td>Modular multi-tool EOAT + onboard modular tool dock</td><td><b>YES</b> — integrated belly scrub/suction</td></tr>
    <tr><td><b>Jingwu Robotics (景吾智能)</b></td><td>42&times;40&times;104 cm, 10 kg max arm payload</td><td>Internal fuselage storage + vision-guided swap of sprayers, scrapers, brushes &amp; cloths</td><td>Arm/base multi-surface</td></tr>
  </table>
</div>

<!-- PAGE 8: ACADEMIC, INDIAN & FIXTURE-MOUNTED ROBOTS -->
<div class="page">
  <div class="sec-bar"><span>SECTION 5 — ACADEMIC, INDIAN &amp; FIXTURE-MOUNTED SYSTEMS</span><span class="sub">Real Prototype Photos</span></div>
  <div class="grid-2">
    {c_dekon}
    {c_sudha}
    {c_alac}
    {c_giddel}
  </div>
  <table>
    <tr><th>Other Stationary / Rim Platforms</th><th>How Arm &amp; Brushes Mount</th><th>Why SH-WR1M Is Better for Commercial Washrooms</th></tr>
    <tr><td><b>Humanoid Robotics Ltd. (HRL) — TCR</b></td><td>Wall-mounted stationary spray, sweep &amp; dry arm inside bespoke/rail stall</td><td>Cannot move across existing multi-stall buildings without wall remodeling</td></tr>
    <tr><td><b>Toibot / SpinX / Kohler</b></td><td>Motorized rotary scrubbers clamped directly onto toilet rim or seat lid</td><td>Toilet-bowl only; cannot clean urinals, wash basins, mirrors, or wet floors</td></tr>
  </table>
</div>

<!-- PAGE 9: DUAL-ARM SEMI-HUMANOIDS & CONSUMER MODULAR ARMS -->
<div class="page">
  <div class="sec-bar"><span>SECTION 6 — DUAL-ARM SEMI-HUMANOIDS, CONSUMER ARMS &amp; FLOOR DECKS</span><span class="sub">Original Photos</span></div>
  <div class="grid-2">
    {c_ugo}
    {c_flash}
    {c_d7}
    {c_z70}
    {c_k20}
    {c_kira}
  </div>
</div>

<!-- PAGE 10: INDUSTRIAL HYGIENIC QUICK-CHANGERS -->
<div class="page">
  <div class="sec-bar"><span>SECTION 7 — INDUSTRIAL HYGIENIC QUICK-CHANGERS (J5 WRIST REFERENCE)</span><span class="sub">IP67 / Aseptic Hardware</span></div>
  <div class="grid-2">
    {c_zimmer}
    {c_schunk_a}
    {c_schunk_c}
    {c_onrobot}
  </div>
  <div class="callout c-ok" style="margin-top:8px;">
    <strong>What to Build for SH-WR1M's J5 Wrist Hub (&lt;2.4 kg target):</strong><br/>
    Combine <b>OnRobot's compact IP67 footprint</b> + <b>Zimmer WMR's chemical-resistant PET housing &amp; spring pins</b> + <b>SCHUNK's smooth washdown exterior &amp; fluid pass-through ports</b>, plus a rigid <b>2-finger utility clamp</b> on the collar for lifting toilet seats/lids and clearing counter wrappers.
  </div>
  <table>
    <tr><th>Vendor / Model</th><th>Sealing &amp; Chemistry</th><th>Pass-Through Channels</th><th>Direct Lesson for SH-WR1M J5</th></tr>
    <tr><td><b>Zimmer WMR2000 Pharma</b></td><td>H2O2 / disinfectant-safe PET + stainless</td><td>Spring electrical pins + alignment pins</td><td>Use Viton/FKM seals + recessed gold pins</td></tr>
    <tr><td><b>SCHUNK Aseptic / CPS</b></td><td>ISO cleanroom smooth washdown shell</td><td>Integrated fluid/pneumatic ports</td><td>Route clean water, EO/HOCl &amp; vac concentrically</td></tr>
    <tr><td><b>ATI RCS8 / QC Series</b></td><td>SS316 washdown locking ball ring</td><td>M12 IP67 + fluid modules</td><td>Positive mechanical engagement feedback switch</td></tr>
    <tr><td><b>OnRobot Quick Changer</b></td><td>IP67, ~200 g, &plusmn;0.02 mm, 25–30 kg</td><td>Tool ID &amp; compact mechanical lock</td><td>Keep total J5 wrist + clamp mass &lt;2.4 kg</td></tr>
  </table>
</div>

<!-- PAGE 11: SH-WR1M KINEMATIC PROOF -->
<div class="page">
  <div class="sec-bar"><span>SECTION 8 — SH-WR1M KINEMATIC PROOF: REAR CASSETTE FAIL vs. STARBOARD POCKET PASS</span><span class="sub">Live Simulation Results</span></div>
  <img class="plate" src="{p23}" alt="SH-WR1M Kinematic Proof Rear vs Pocket"/>
  <div class="grid-2">
    <div class="callout c-warn" style="margin:0;">
      <strong>3 Active Engineering Blockers Verified in <code>run_phase3_analysis.py</code>:</strong><br/>
      1. <b>Rear Cassette (-X) Rejected:</b> <code>J1 = &plusmn;120&deg;</code> + rear bulkhead/attic makes rear docks miss by <b>226–321 mm</b> (<b>-25 mm</b> collision).<br/>
      2. <b>Vanity Counter Roof Graze:</b> Currently reports <code>min_clear = -6.8 mm</code>; must extend <code>LFT-02 &ge; 210 mm</code> before pitching <code>J2</code>.<br/>
      3. <b>High Mirror (1.55 m):</b> 305 mm CAD lift misses by <b>225.8 mm</b>; pick <b>900 mm BOM LFT-01</b> if tall mirrors are required.
    </div>
    <div class="callout c-ok" style="margin:0;">
      <strong>Verified Reachable Starboard-Pocket Tool Coordinates:</strong><br/>
      • <b>Slot 1 (Vortex Wet-Dip Toilet Cup):</b> <code>[250, -142, 340] mm</code> &rarr; <b>0.2 mm err, +10.4 mm clr</b><br/>
      • <b>Slot 2 (Porcelain Rotary Cup):</b> <code>[150, -150, 350] mm</code> &rarr; <b>0.9 mm err, +12.6 mm clr</b><br/>
      • <b>Slot 3 (Upper Clean Shelf):</b> <code>[295, -142, 520] mm</code> &rarr; <b>0.4 mm err, +40.0 mm clr</b><br/>
      • <b>Optional (If 900 mm Lift Chosen):</b> <code>Top_deck_front [200, 0, 1020]</code> &rarr; <b>5.2 mm err, +55.0 mm clr</b>
    </div>
  </div>
</div>

<!-- PAGE 12: LOCKED PACKAGING BLUEPRINT & ADR-001 -->
<div class="page">
  <div class="sec-bar"><span>SECTION 9 — LOCKED SH-WR1M BLUEPRINT: ARM + POCKET TOOLS + BELLY ROLLER</span><span class="sub">Final Action Plan</span></div>
  <img class="plate" src="{p24}" alt="SH-WR1M Locked Packaging Blueprint"/>
  <div class="grid-2">
    <img class="plate" src="{img02}" alt="SH-WR1M Articulated Poses and Exploded View" style="max-height:200px; object-fit:contain; background:#fff; margin:0;"/>
    <img class="plate" src="{slide07}" alt="ADR-001 Cylindrical Roller vs Disc" style="max-height:200px; object-fit:contain; background:#fff; margin:0;"/>
  </div>
  <div class="callout c-info" style="margin-top:8px; margin-bottom:0;">
    <strong>4-Step Mechanical Lock Before Prototype v1 Ordering:</strong>
    (1) Model the <b>3-tool divider baffle inside the 14.17 L starboard pocket</b> in native <code>.STEP</code> CAD;
    (2) Lock <b>LFT-01 stroke</b> (305 mm vs. 900 mm) &amp; <b>24V vs. 48V bus</b> (protect 32V-max <code>DM-J4340P</code>);
    (3) Keep <b>ARM-03 (&ge;18 N&middot;m)</b> gas spring on J2 (<code>37.2 &rarr; 19.2 N&middot;m</code>);
    (4) Build the <b>&Oslash;100&times;320 mm cylindrical roller + upstream hair hopper</b> under the belly (ADR-001).
  </div>
</div>

</body>
</html>
"""


def compile_pdf(pdf_path: Path, downloads_path: Path | None = DOWNLOADS_PDF) -> None:
    """Compile HTML atlas to print-ready A4 PDF via headless Chrome."""
    html_text = build_html_document()
    html_path = pdf_path.with_suffix(".html")
    html_path.write_text(html_text, encoding="utf-8")

    chrome_bin = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
    if not chrome_bin:
        raise RuntimeError("No Chromium/Google Chrome binary found for PDF compilation.")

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

    if downloads_path is not None:
        downloads_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(pdf_path, downloads_path)

    print(f"Compiled PDF: {pdf_path} ({pdf_path.stat().st_size:,} bytes)")
    if downloads_path is not None:
        print(f"Copied PDF to: {downloads_path}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=DEFAULT_PDF)
    parser.add_argument("--no-downloads-copy", action="store_true")
    args = parser.parse_args()
    compile_pdf(args.out, None if args.no_downloads_copy else DOWNLOADS_PDF)


if __name__ == "__main__":
    main()
