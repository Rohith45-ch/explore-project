#!/usr/bin/env python3
"""Generate Figures 25-30 for the SH-WR1 V2 & MNC Project Update Report.

Outputs into docs/reports/images/:
  - 25_v2_4versions_3d_comparison.png
  - 26_vacuum_wet_vs_dry_3d_cutaway.png
  - 27_v2_cad_internals_and_mirror_reach.png
  - 28_siva_sanibot_top_arm_reference.png
  - 29_mnc_dry_restroom_and_disc_vs_roller.png
  - 30_rohith_target_stack_and_version_metrics.png
"""

from __future__ import annotations

import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch
import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[2]
IMAGES_DIR = REPO_ROOT / "docs" / "reports" / "images"
CAD_DIR = REPO_ROOT / "cad" / "sh_wr1_v2"

SCRATCH_CUR = Path("/home/rohith/.gemini/antigravity-cli/brain/3799ce5b-edbc-458f-8f65-6ba345d82248/scratch")
SCRATCH_SIVA = Path("/home/rohith/.gemini/antigravity-cli/brain/3f4c1872-4664-42e3-8cbb-759db8a10206/scratch/Sanatizing_Bot_V1_V2/siva_version_v1/renders")


def _load_font(size: int, bold: bool = False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for c in candidates:
        if Path(c).exists():
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def compose_two_panel(
    left_path: Path,
    right_path: Path,
    out_path: Path,
    banner_title: str,
    banner_sub: str,
    left_title: str,
    left_caption: str,
    right_title: str,
    right_caption: str,
    accent_left: tuple[int, int, int] = (56, 189, 248),
    accent_right: tuple[int, int, int] = (52, 211, 153),
):
    """Compose a clean 2-panel annotated engineering plate from two existing renders."""
    img_l = Image.open(left_path).convert("RGB")
    img_r = Image.open(right_path).convert("RGB")

    panel_w, panel_h = 960, 600
    pad = 24
    header_h = 86
    card_head = 46
    card_foot = 54
    total_w = pad * 3 + panel_w * 2
    total_h = header_h + pad + card_head + panel_h + card_foot + pad

    canvas = Image.new("RGB", (total_w, total_h), (8, 13, 24))
    draw = ImageDraw.Draw(canvas)

    f_title = _load_font(28, bold=True)
    f_sub = _load_font(17, bold=False)
    f_ctitle = _load_font(19, bold=True)
    f_cfoot = _load_font(15, bold=False)

    # Header bar
    draw.rectangle([0, 0, total_w, header_h], fill=(13, 21, 38))
    draw.line([(0, header_h), (total_w, header_h)], fill=(38, 53, 77), width=2)
    draw.text((pad, 16), banner_title, fill=(241, 245, 249), font=f_title)
    draw.text((pad, 52), banner_sub, fill=(148, 163, 184), font=f_sub)

    for idx, (im, x0, title, cap, acc) in enumerate([
        (img_l, pad, left_title, left_caption, accent_left),
        (img_r, pad * 2 + panel_w, right_title, right_caption, accent_right),
    ]):
        y0 = header_h + pad
        box_h = card_head + panel_h + card_foot
        # Card frame
        draw.rounded_rectangle(
            [x0, y0, x0 + panel_w, y0 + box_h],
            radius=12, fill=(15, 23, 42), outline=acc, width=2,
        )
        # Card header
        draw.rectangle([x0 + 2, y0 + 2, x0 + panel_w - 2, y0 + card_head], fill=(19, 30, 51))
        draw.text((x0 + 16, y0 + 12), title, fill=acc, font=f_ctitle)

        # Fit image preserving aspect ratio
        im_fit = im.copy()
        im_fit.thumbnail((panel_w - 4, panel_h - 4), Image.Resampling.LANCZOS)
        paste_x = x0 + (panel_w - im_fit.width) // 2
        paste_y = y0 + card_head + (panel_h - im_fit.height) // 2
        canvas.paste(im_fit, (paste_x, paste_y))

        # Card footer
        fy = y0 + card_head + panel_h
        draw.line([(x0 + 2, fy), (x0 + panel_w - 2, fy)], fill=(38, 53, 77), width=1)
        draw.text((x0 + 16, fy + 16), cap, fill=(203, 213, 225), font=f_cfoot)

    canvas.save(out_path, quality=95)
    print("GENERATED:", out_path)


def generate_fig29_mnc_and_disc_vs_roller(out_path: Path):
    """Generate Fig 29: MNC Dry-Restroom Shift + Disc Scrub Packaging Options."""
    plt.rcParams["font.sans-serif"] = ["DejaVu Sans", "Liberation Sans"]
    fig = plt.figure(figsize=(16, 9.2), dpi=150, facecolor="#080d18")

    fig.text(
        0.03, 0.955,
        "SH-WR1 ENGINEERING UPDATE: GRADE-A MNC WASHROOMS & DISC SCRUB PACKAGING",
        color="#f8fafc", fontsize=17, fontweight="bold",
    )
    fig.text(
        0.03, 0.925,
        "Left: Shift from wet-India floor assumptions to MNC/Skyscraper/Mall Dry-Restroom workflow   •   Right: Solving Ø300 mm Rotary Disc castor collisions",
        color="#94a3b8", fontsize=11,
    )

    # Panel A (Left): Old Wet-India vs MNC Dry-Restroom Workflow
    ax1 = fig.add_axes([0.03, 0.06, 0.45, 0.82], facecolor="#0f172a")
    ax1.set_xlim(0, 10)
    ax1.set_ylim(0, 10)
    ax1.axis("off")
    ax1.add_patch(FancyBboxPatch((0.05, 0.05), 9.9, 9.9, boxstyle="round,pad=0.1,rounding_size=0.25",
                                 fc="#0f172a", ec="#334155", lw=1.5))

    ax1.text(0.4, 9.45, "A. FACILITY PARADIGM SHIFT (MNC / SKYSCRAPER / MALL)", color="#38bdf8",
             fontsize=12.5, fontweight="bold")

    # Old Box
    ax1.add_patch(FancyBboxPatch((0.4, 6.75), 9.2, 2.35, boxstyle="round,pad=0.08,rounding_size=0.2",
                                 fc="#2b1219", ec="#f87171", lw=1.4))
    ax1.text(0.65, 8.75, "PREVIOUS ASSUMPTIONS (Legacy Wet-India Spec — Retired for MNCs)",
             color="#fca5a5", fontsize=10.5, fontweight="bold")
    old_lines = [
        "• Floor-level Orissa squat pans (Z = 0.05 m) forcing deep downward arm reach",
        "• 20 mm sharp wet granite doorway steps (slip friction mu_req = 0.927 > 0.40)",
        "• Harsh HCl acid washdowns + pushing flood water into stall floor drain holes",
        "• Result: Heavy wet puddles, drain hair clogs, unnecessary mechanical complexity",
    ]
    for i, ln in enumerate(old_lines):
        ax1.text(0.65, 8.30 - i * 0.40, ln, color="#fecdd3", fontsize=9.5)

    # Arrow down
    ax1.annotate("", xy=(5.0, 6.05), xytext=(5.0, 6.68),
                 arrowprops=dict(arrowstyle="->,head_width=0.35,head_length=0.3", color="#34d399", lw=2.5))
    ax1.text(5.25, 6.28, "Updated Target: Grade-A Commercial Buildings", color="#6ee7b7",
             fontsize=9.5, fontweight="bold")

    # New MNC Box
    ax1.add_patch(FancyBboxPatch((0.4, 3.45), 9.2, 2.50, boxstyle="round,pad=0.08,rounding_size=0.2",
                                 fc="#0c2924", ec="#34d399", lw=1.5))
    ax1.text(0.65, 5.60, "NEW MNC / SKYSCRAPER / MALL STANDARD (\"Dry-Restroom\" Construction)",
             color="#6ee7b7", fontsize=10.5, fontweight="bold")
    new_lines = [
        "• Wall-hung WCs & sensor urinals (off-floor) + granite vanities + full mirrors",
        "• Flat zero-threshold / ADA tile & stone floors — NO floor drains inside stalls",
        "• Cannot push water into drain holes (instant slip liability & slab leak risk)",
        "• Janitor closet per floor (DCK-02 auto-dock) + service elevator multi-floor link",
    ]
    for i, ln in enumerate(new_lines):
        ax1.text(0.65, 5.15 - i * 0.40, ln, color="#d1fae5", fontsize=9.5)

    # 3-Pass Housekeeping Flow
    ax1.text(0.45, 2.95, "REQUIRED 3-PASS HOUSEKEEPING SEQUENCE", color="#fde68a",
             fontsize=11, fontweight="bold")
    passes = [
        ("PASS 1: DRY PICKUP", "Dry dust, hair & torn\npaper towels FIRST\n(no mud smearing)", "#f59e0b", "#2a1d08", 0.40),
        ("PASS 2: FIXTURES", "Top-layer arm swaps\nsegregated brushes:\nWC -> Urinal -> Mirror", "#a78bfa", "#1e1633", 3.55),
        ("PASS 3: BONE-DRY", "Metered scrub +\nV-squeegee suction\n(tile dry in seconds)", "#2dd4bf", "#0a2a28", 6.70),
    ]
    for title, body, ec, fc, x0 in passes:
        ax1.add_patch(FancyBboxPatch((x0, 0.35), 2.9, 2.35, boxstyle="round,pad=0.08,rounding_size=0.18",
                                     fc=fc, ec=ec, lw=1.4))
        ax1.text(x0 + 1.45, 2.35, title, color=ec, fontsize=9.8, fontweight="bold", ha="center")
        ax1.text(x0 + 1.45, 1.30, body, color="#e2e8f0", fontsize=9.2, ha="center", va="center", linespacing=1.4)

    # Panel B (Right): Disc Scrub Packaging Options (Top-Down Schematic Comparison)
    ax2 = fig.add_axes([0.51, 0.06, 0.46, 0.82], facecolor="#0f172a")
    ax2.set_xlim(0, 10)
    ax2.set_ylim(0, 10)
    ax2.axis("off")
    ax2.add_patch(FancyBboxPatch((0.05, 0.05), 9.9, 9.9, boxstyle="round,pad=0.1,rounding_size=0.25",
                                 fc="#0f172a", ec="#334155", lw=1.5))

    ax2.text(0.4, 9.45, "B. DISC SCRUB PACKAGING FIX (SOLVING SH-WR1M COLLISION)", color="#38bdf8",
             fontsize=12.5, fontweight="bold")

    # 3 Horizontal Sub-boxes showing top-down chassis layouts
    layouts = [
        {
            "y": 6.45, "h": 2.65, "fc": "#24131a", "ec": "#f87171",
            "title": "1. BROKEN: SH-WR1M (620x430) + Single Ø300 Disc",
            "verdict": "COLLISION (-46.6 mm)", "vcol": "#fca5a5",
            "len_w": 5.4, "body_w": 2.2, "disc_mode": "clash",
            "notes": [
                "• Ø300 mm disc (FLR-01) hits front",
                "  castors by 46.61 mm (9.5 mm wheel gap)",
                "• 450 mm squeegee overhangs 430 mm body",
                "• Flings wet hair straight into squeegee",
            ],
        },
        {
            "y": 3.45, "h": 2.65, "fc": "#0c2433", "ec": "#38bdf8",
            "title": "2. FIX A (~660 mm): Twin Ø170 Counter-Rotating Discs",
            "verdict": "CLEAR (Compact)", "vcol": "#7dd3fc",
            "len_w": 5.7, "body_w": 2.35, "disc_mode": "twin",
            "notes": [
                "• 2x Ø170 discs cut length 300 -> 175 mm",
                "• Counter-rotation cancels lateral pull",
                "• Leaves room ahead for Dry Vac intake",
                "• Clears mid wheels & castors cleanly",
            ],
        },
        {
            "y": 0.45, "h": 2.65, "fc": "#0e2622", "ec": "#34d399",
            "title": "3. FIX B (~750 mm Siva Frame): Single Ø300 Disc",
            "verdict": "CLEAR (Full Ø300)", "vcol": "#6ee7b7",
            "len_w": 6.4, "body_w": 2.35, "disc_mode": "long",
            "notes": [
                "• Matches Siva SANIBOT-X1 (764 x 452 mm)",
                "• Separates Dry Vac -> Ø300 disc -> Wheels",
                "• Rear V-squeegee fits behind rear castors",
                "• Easy mount for top 6-DOF arm + tanks",
            ],
        },
    ]

    for lay in layouts:
        y0 = lay["y"]
        ax2.add_patch(FancyBboxPatch((0.35, y0), 9.3, lay["h"], boxstyle="round,pad=0.06,rounding_size=0.18",
                                     fc=lay["fc"], ec=lay["ec"], lw=1.4))
        ax2.text(0.55, y0 + lay["h"] - 0.34, lay["title"], color="#f8fafc", fontsize=9.2, fontweight="bold")
        ax2.text(9.45, y0 + lay["h"] - 0.34, lay["verdict"], color=lay["vcol"], fontsize=8.8, fontweight="bold", ha="right")

        # Top-down robot footprint schematic on left (x=0.6..6.8 -> scaled)
        cx, cy = 0.65, y0 + 0.30
        bw = lay["len_w"] * 0.72
        bh = lay["body_w"] * 0.74
        ax2.add_patch(FancyBboxPatch((cx, cy), bw, bh, boxstyle="round,pad=0.02,rounding_size=0.12",
                                     fc="#1e293b", ec="#94a3b8", lw=1.2))
        # Drive wheels (rear-mid)
        wx = cx + bw * 0.38
        ax2.add_patch(mpatches.Rectangle((wx - 0.28, cy + bh - 0.14), 0.56, 0.14, fc="#475569", ec="#cbd5e1", lw=0.8))
        ax2.add_patch(mpatches.Rectangle((wx - 0.28, cy), 0.56, 0.14, fc="#475569", ec="#cbd5e1", lw=0.8))

        if lay["disc_mode"] == "clash":
            # Front castors + huge overlapping disc
            ax2.add_patch(mpatches.Circle((cx + bw - 0.45, cy + 0.28), 0.14, fc="#fbbf24", ec="#fef08a"))
            ax2.add_patch(mpatches.Circle((cx + bw - 0.45, cy + bh - 0.28), 0.14, fc="#fbbf24", ec="#fef08a"))
            ax2.add_patch(mpatches.Circle((cx + bw * 0.68, cy + bh / 2), 0.72, fc=(0.97, 0.44, 0.44, 0.35), ec="#f87171", lw=1.8))
            ax2.text(cx + bw * 0.68, cy + bh / 2, "Ø300\nCLASH!", color="#fecaca", fontsize=7.5, fontweight="bold", ha="center", va="center")
            # Squeegee overhang
            ax2.plot([cx + 0.12, cx - 0.06, cx + 0.12], [cy - 0.06, cy + bh / 2, cy + bh + 0.06], color="#f87171", lw=2.2)
        elif lay["disc_mode"] == "twin":
            # Front dry vac strip + twin discs + inside castors + inside squeegee
            ax2.add_patch(mpatches.Rectangle((cx + bw - 0.36, cy + 0.22), 0.22, bh - 0.44, fc="#38bdf8", ec="#bae6fd", alpha=0.75))
            r = 0.36
            ax2.add_patch(mpatches.Circle((cx + bw * 0.63, cy + bh * 0.31), r, fc=(0.22, 0.74, 0.97, 0.32), ec="#38bdf8", lw=1.5))
            ax2.add_patch(mpatches.Circle((cx + bw * 0.63, cy + bh * 0.69), r, fc=(0.22, 0.74, 0.97, 0.32), ec="#38bdf8", lw=1.5))
            ax2.text(cx + bw * 0.63, cy + bh * 0.31, "Ø170", color="#bae6fd", fontsize=7, fontweight="bold", ha="center", va="center")
            ax2.text(cx + bw * 0.63, cy + bh * 0.69, "Ø170", color="#bae6fd", fontsize=7, fontweight="bold", ha="center", va="center")
            ax2.plot([cx + 0.16, cx + 0.04, cx + 0.16], [cy + 0.10, cy + bh / 2, cy + bh - 0.10], color="#2dd4bf", lw=2.2)
        elif lay["disc_mode"] == "long":
            # Front dry vac + clear Ø300 disc + rear wheels/castors + inside squeegee
            ax2.add_patch(mpatches.Rectangle((cx + bw - 0.34, cy + 0.20), 0.20, bh - 0.40, fc="#38bdf8", ec="#bae6fd", alpha=0.75))
            ax2.add_patch(mpatches.Circle((cx + bw * 0.66, cy + bh / 2), 0.64, fc=(0.20, 0.83, 0.60, 0.30), ec="#34d399", lw=1.6))
            ax2.text(cx + bw * 0.66, cy + bh / 2, "Ø300\nCLEAR", color="#a7f3d0", fontsize=7.5, fontweight="bold", ha="center", va="center")
            ax2.plot([cx + 0.16, cx + 0.04, cx + 0.16], [cy + 0.10, cy + bh / 2, cy + bh - 0.10], color="#2dd4bf", lw=2.2)

        ax2.text(cx + bw / 2, cy - 0.20, "REAR (-X)          FRONT (+X) →", color="#94a3b8", fontsize=7.2, ha="center")

        # Notes column on right
        for ni, nline in enumerate(lay["notes"]):
            ax2.text(5.35, y0 + 1.85 - ni * 0.38, nline, color="#cbd5e1", fontsize=8.4)

    fig.savefig(out_path, facecolor="#080d18")
    plt.close(fig)
    print("GENERATED:", out_path)


def generate_fig30_target_stack_and_metrics(out_path: Path):
    """Generate Fig 30: Rohith's Selected 3-Layer Stack + 4-Version Quantitative Comparison."""
    plt.rcParams["font.sans-serif"] = ["DejaVu Sans", "Liberation Sans"]
    fig = plt.figure(figsize=(16, 9.2), dpi=150, facecolor="#080d18")

    fig.text(
        0.03, 0.955,
        "SH-WR1 TARGET SYSTEM ARCHITECTURE & QUANTITATIVE VERSION COMPARISON",
        color="#f8fafc", fontsize=17, fontweight="bold",
    )
    fig.text(
        0.03, 0.925,
        "Left: Rohith's Selected Stack (Siva Top-Layer Detachable Arm + Dry Vac + Disc Scrub)   •   Right: Mass, Width & BOM across V1–V4",
        color="#94a3b8", fontsize=11,
    )

    # Panel A (Left): 3-Layer Target Stack Diagram
    ax1 = fig.add_axes([0.03, 0.06, 0.46, 0.82], facecolor="#0f172a")
    ax1.set_xlim(0, 10)
    ax1.set_ylim(0, 10)
    ax1.axis("off")
    ax1.add_patch(FancyBboxPatch((0.05, 0.05), 9.9, 9.9, boxstyle="round,pad=0.1,rounding_size=0.25",
                                 fc="#0f172a", ec="#334155", lw=1.5))
    ax1.text(0.4, 9.45, "A. ROHITH'S SELECTED STACK (INSPIRED BY SIVA + DRY VAC + DISC)", color="#fbbf24",
             fontsize=11.8, fontweight="bold")

    layers = [
        {
            "y": 6.75, "h": 2.35, "fc": "#241b0c", "ec": "#fbbf24",
            "title": "TOP LAYER — Siva-Inspired Arm + Detachable/Attachable Brushes",
            "lines": [
                "• Top-mounted 6-DOF arm (~900 mm reach): clears 1.55 m+ mirrors without 900 mm mast",
                "• Sealed quick-change wrist hub (ISO / J5 bayonet + zero-spill fluid/telemetry)",
                "• Rear enclosed 4-to-5 slot brush bay + drip tray + rinse cup (WC, Urinal, Sink, Mirror)",
                "• Needs ~900 mm reach + CoG limit to dip down into wall-hung WCs safely",
            ],
        },
        {
            "y": 4.10, "h": 2.35, "fc": "#121f36", "ec": "#38bdf8",
            "title": "MID LAYER — Strict Wet/Dry Separation & Sealed Compute Attic",
            "lines": [
                "• Upper IP65 Attic: Jetson Orin Nano, PIB1 MCU, 48V->24V isolated DC-DC, G7SA STO",
                "• Wet Bay: 12L Clean + 14L Recovery + EO/HOCl + Descaler (or Siva 5-tank array)",
                "• Isolated Dry-Vac Tower: Cyclone pre-separator + H13 HEPA + 3.0L dust bin",
                "• Privacy: HLK-LD2410B mmWave + EXC-08 hardware camera power kill switch",
            ],
        },
        {
            "y": 1.45, "h": 2.35, "fc": "#0c2824", "ec": "#2dd4bf",
            "title": "BOTTOM LAYER — Dry Vacuum + Disc Scrubber + Instant Recovery",
            "lines": [
                "• Pass 1 (Dry Vac): Domel 758 (320W) removes dry dust, hair & paper towels first",
                "• Pass 2 (Disc Scrub): Twin Ø170 mm discs (compact) OR Ø300 mm disc (~750 mm frame)",
                "• Pass 3 (Recovery): Rear V-squeegee + Domel 457 (360W bypass) leaves tile bone-dry",
                "• Mobility: 4.5:1 rocker differential drive (2x 200W 48V) + 4x Ø75 mm twin castors",
            ],
        },
    ]

    for lay in layers:
        y0 = lay["y"]
        ax1.add_patch(FancyBboxPatch((0.35, y0), 9.3, lay["h"], boxstyle="round,pad=0.06,rounding_size=0.18",
                                     fc=lay["fc"], ec=lay["ec"], lw=1.5))
        ax1.text(0.58, y0 + lay["h"] - 0.34, lay["title"], color=lay["ec"], fontsize=10.0, fontweight="bold")
        for i, ln in enumerate(lay["lines"]):
            ax1.text(0.58, y0 + lay["h"] - 0.78 - i * 0.40, ln, color="#e2e8f0", fontsize=8.9)

    # Open clarification banner at bottom of Panel A
    ax1.add_patch(FancyBboxPatch((0.35, 0.18), 9.3, 1.05, boxstyle="round,pad=0.05,rounding_size=0.15",
                                 fc="#2c1421", ec="#fb7185", lw=1.3))
    ax1.text(0.58, 0.94, "OPEN LOCK NEEDED (\"Vacuum Hand to Dejecting\"):", color="#fda4af", fontsize=9.3, fontweight="bold")
    ax1.text(0.58, 0.50, "Confirm: (1) Vision AI Detecting dry vs. wet, (2) Arm Vacuum Wand for corners,\nor (3) Auto-Ejecting dry dust bin / Siva-style 7.5 bar wrist jet ejection",
             color="#ffe4e6", fontsize=8.5, va="center", linespacing=1.35)

    # Panel B (Right): 3 Quantitative Sub-charts across V1-V4
    versions = ["V1: Washroom\nLite ★", "V2: Full\nHybrid", "V3: Modular\nPod (Core)", "V4: Split-Fleet\n(2 Bots)"]
    colors = ["#34d399", "#38bdf8", "#a78bfa", "#fbbf24"]
    x = np.arange(len(versions))

    # B1: Dry Mass (kg)
    ax_m = fig.add_axes([0.55, 0.64, 0.42, 0.22], facecolor="#0f172a")
    masses = [126.0, 130.61, 126.0, 175.0]  # V4 est combined ~175 kg
    bars_m = ax_m.bar(x, masses, width=0.52, color=colors, edgecolor="#e2e8f0", linewidth=0.8)
    ax_m.set_title("Dry Mass Comparison (kg) — Lower Is Better for Elevators & Ramps", color="#f1f5f9", fontsize=10.5, fontweight="bold", pad=8)
    ax_m.set_xticks(x)
    ax_m.set_xticklabels(versions, color="#cbd5e1", fontsize=8.8)
    ax_m.tick_params(axis="y", colors="#94a3b8", labelsize=8.5)
    ax_m.set_ylim(0, 210)
    ax_m.grid(axis="y", color="#1e293b", linestyle="--", linewidth=0.8)
    for b, val, lbl in zip(bars_m, masses, ["~126.0 kg", "130.61 kg", "126→130.6", "~175 kg\n(2 Bots)"]):
        ax_m.text(b.get_x() + b.get_width() / 2, val + 5, lbl, ha="center", va="bottom", color="#f8fafc", fontsize=8.5, fontweight="bold")

    # B2: Width & Doorway Margin (mm inside 600 mm door)
    ax_w = fig.add_axes([0.55, 0.35, 0.42, 0.21], facecolor="#0f172a")
    widths = [440, 460, 445, 460]
    bars_w = ax_w.bar(x, widths, width=0.52, color=colors, edgecolor="#e2e8f0", linewidth=0.8)
    ax_w.axhline(600, color="#f87171", linestyle="--", linewidth=1.4, label="600 mm Partition Door Limit")
    ax_w.axhline(500, color="#fbbf24", linestyle=":", linewidth=1.4, label="500 mm Target Max Width")
    ax_w.set_title("Chassis Lateral Width (mm) vs. 600 mm Partition Doorway", color="#f1f5f9", fontsize=10.5, fontweight="bold", pad=8)
    ax_w.set_xticks(x)
    ax_w.set_xticklabels(versions, color="#cbd5e1", fontsize=8.8)
    ax_w.tick_params(axis="y", colors="#94a3b8", labelsize=8.5)
    ax_w.set_ylim(0, 680)
    ax_w.grid(axis="y", color="#1e293b", linestyle="--", linewidth=0.8)
    ax_w.legend(loc="upper right", fontsize=8, facecolor="#080d18", edgecolor="#334155", labelcolor="#e2e8f0")
    for b, val, lbl in zip(bars_w, widths, ["435–445 mm", "460 mm\n(495 shoe)", "445→460 mm", "~420 + 460"]):
        ax_w.text(b.get_x() + b.get_width() / 2, val * 0.55, lbl, ha="center", va="center", color="#070c17", fontsize=8.5, fontweight="bold")

    # B3: Onboard BOM Cost (INR Lakhs)
    ax_c = fig.add_axes([0.55, 0.07, 0.42, 0.20], facecolor="#0f172a")
    costs = [7.97, 8.26, 7.97, 12.0]  # V4 reflects +40-55% CapEx (~1.45x of 8.26L = ~12.0L)
    bars_c = ax_c.bar(x, costs, width=0.52, color=colors, edgecolor="#e2e8f0", linewidth=0.8)
    ax_c.set_title("Onboard Prototype BOM Cost (₹ Lakhs, ex-GST)", color="#f1f5f9", fontsize=10.5, fontweight="bold", pad=8)
    ax_c.set_xticks(x)
    ax_c.set_xticklabels(versions, color="#cbd5e1", fontsize=8.8)
    ax_c.tick_params(axis="y", colors="#94a3b8", labelsize=8.5)
    ax_c.set_ylim(0, 14.5)
    ax_c.grid(axis="y", color="#1e293b", linestyle="--", linewidth=0.8)
    for b, val, lbl in zip(bars_c, costs, ["₹7.97 L", "₹8.26 L", "₹7.97→8.26 L", "~₹11.5–12.8 L\n(+40–55%)"]):
        ax_c.text(b.get_x() + b.get_width() / 2, val + 0.35, lbl, ha="center", va="bottom", color="#f8fafc", fontsize=8.2, fontweight="bold")

    fig.savefig(out_path, facecolor="#080d18")
    plt.close(fig)
    print("GENERATED:", out_path)


def main():
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    # Fig 25: 4-Up 3D Comparison
    shutil.copy2(CAD_DIR / "sh_wr1_v2_versions_overview.png", IMAGES_DIR / "25_v2_4versions_3d_comparison.png")
    print("COPIED:", IMAGES_DIR / "25_v2_4versions_3d_comparison.png")

    # Fig 26: Vacuum Wet vs Dry 3D Cutaway
    shutil.copy2(SCRATCH_CUR / "vac_viewer_compare.png", IMAGES_DIR / "26_vacuum_wet_vs_dry_3d_cutaway.png")
    print("COPIED:", IMAGES_DIR / "26_vacuum_wet_vs_dry_3d_cutaway.png")

    # Fig 27: V2 CAD Internals Peel + Tool 5 Mirror High Reach
    compose_two_panel(
        left_path=SCRATCH_CUR / "v2_cad_shots/qa_02_internals_peel.png",
        right_path=SCRATCH_CUR / "v2_cad_shots/qa_04_tool5_mirror_high.png",
        out_path=IMAGES_DIR / "27_v2_cad_internals_and_mirror_reach.png",
        banner_title="SH-WR1 V2 HYBRID CAD: INTERNALS CUTAWAY & 1.70 m MIRROR REACH VERIFICATION",
        banner_sub="Extracted from 160-part SH_WR1_V2_Hybrid.glb via headless Chrome WebGL QA (0 JS/Console errors)",
        left_title="A. Internals Peel + DCK-02 Utility Closet Dock",
        left_caption="Stowed CoG [0.5, -16.9, 361.3] mm • E-Stop +85.0 mm SAFE • CLEAR +5.2 mm OK",
        right_title="B. Tool 5 Mirror High Reach (Z = 1,704.9 mm)",
        right_caption="LFT-01=880 mm, LFT-02=260 mm, Port Shoe 495 mm • Roof +12.5 mm+ • Base v<=0.15 m/s lock",
        accent_left=(45, 212, 191),
        accent_right=(56, 189, 248),
    )

    # Fig 28: Siva SANIBOT-X1 Top-Layer Arm & Detachable Brush Rack Reference
    compose_two_panel(
        left_path=SCRATCH_SIVA / "v4_shaded.png",
        right_path=SCRATCH_SIVA / "v4_brush.png",
        out_path=IMAGES_DIR / "28_siva_sanibot_top_arm_reference.png",
        banner_title="TEAM REFERENCE (SIVA / SANIBOT-X1): TOP-LAYER ARM & DETACHABLE BRUSH ARCHITECTURE",
        banner_sub="Source: Psiva-creator/Sanatizing_Bot_V1_V2 (764 x 452 x 1,414 mm, 691 CAD parts) — Inspiration for Top-Layer Arm",
        left_title="A. Top-Mounted 6-DOF Arm & Sealed Exterior",
        left_caption="Arm mounted on top deck (Z~1,000 mm+) freeing mid chassis for 5 tanks & 7.5 bar ejection",
        right_title="B. Rear 4-Slot Detachable Brush Rack + ISO Wrist",
        right_caption="Arm grabs Toilet Brush, Sponge, Squeegee & Mop; MNC upgrade encloses rack with drip shutter",
        accent_left=(251, 191, 36),
        accent_right=(167, 139, 250),
    )

    # Fig 29: MNC Dry-Restroom Shift & Disc Scrub Packaging Fix
    generate_fig29_mnc_and_disc_vs_roller(IMAGES_DIR / "29_mnc_dry_restroom_and_disc_vs_roller.png")

    # Fig 30: Rohith Target Stack & Quantitative Version Comparison
    generate_fig30_target_stack_and_metrics(IMAGES_DIR / "30_rohith_target_stack_and_version_metrics.png")


if __name__ == "__main__":
    main()
