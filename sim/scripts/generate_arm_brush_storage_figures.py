#!/usr/bin/env python3
"""Generate engineering schematics for the 16-company, arm/hand & brush storage dossier."""

from __future__ import annotations

import argparse
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.patches as mpatches
import matplotlib.pyplot as plt
import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[2]

BG = "#0b1120"
PANEL = "#111827"
CARD = "#0f172a"
BORDER = "#334155"
TEXT = "#f8fafc"
MUTED = "#94a3b8"
TEAL = "#14b8a6"
SKY = "#38bdf8"
AMBER = "#f59e0b"
RED = "#ef4444"
GREEN = "#22c55e"
PURPLE = "#a855f7"


def _init_fig(figsize: tuple[float, float], title: str, subtitle: str) -> plt.Figure:
    fig = plt.figure(figsize=figsize, dpi=200)
    fig.patch.set_facecolor(BG)
    fig.suptitle(title, color=TEXT, fontsize=14.2, fontweight="bold", y=0.968)
    fig.text(0.5, 0.924, subtitle, color=MUTED, fontsize=9.4, ha="center")
    return fig


def _clean_ax(ax: plt.Axes, border_color: str = BORDER, xlim: tuple[float, float] = (0, 10), ylim: tuple[float, float] = (0, 10)) -> None:
    ax.set_facecolor(PANEL)
    ax.set_xticks([])
    ax.set_yticks([])
    ax.set_xlim(*xlim)
    ax.set_ylim(*ylim)
    for sp in ax.spines.values():
        sp.set_edgecolor(border_color)
        sp.set_linewidth(1.35)


def build_16_companies_taxonomy(out_path: Path) -> None:
    """Figure 10: Complete 16-Company (+3 Bonus Startups) Arm & Brush Storage Taxonomy."""
    fig = _init_fig(
        (16, 10.2),
        "16 Commercial Robots + 3 Specialist Startups: Arm Count, Hand Type & Brush Storage",
        "Complete Classification of UV-C/Mist Bots (0 Arms), Floor Scrubbers (0 Arms), Single-Arm & Dual-Arm Restroom Robots",
    )
    ax = fig.add_axes([0.02, 0.03, 0.96, 0.87])
    _clean_ax(ax, TEAL, xlim=(0, 100), ylim=(0, 100))

    headers = [
        (1.0, "Company / Robot", 17.5),
        (18.8, "Class", 11.2),
        (30.3, "Arms", 7.5),
        (38.1, "Hand / End-Effector", 21.5),
        (59.9, "Brush / Tool Storage Location", 23.0),
        (83.2, "Belly Deck", 15.8),
    ]
    ax.add_patch(mpatches.Rectangle((0.6, 93.2), 98.8, 5.4, facecolor="#1e293b", edgecolor=TEAL, lw=1.2))
    for x, label, _ in headers:
        ax.text(x + 0.4, 95.9, label, color=TEAL, fontsize=8.8, fontweight="bold", va="center")

    rows = [
        # (name, cls, arms, hand, storage, deck, color)
        ("1. Pudu Puductor 2", "UV-C / Mist", "0 Arms", "None (4x UV-C + dry mist)", "No brushes (contactless)", "NO", MUTED),
        ("2. Keenon M2 (Peanut)", "UV-C / Mist", "0 Arms", "None (6-nozzle mist + UV)", "No brushes (contactless)", "NO", MUTED),
        ("3. SESTO HealthGUARD", "UV-C / Spray", "0 Arms", "None (spray + 6x UV-C)", "No brushes (contactless)", "NO", MUTED),
        ("4. Somatic BCR (US12440076)", "Restroom Arm", "1 Arm (6-DOF)", "Quick-change coupler + door mod", "OUTSIDE: Outer-surface tool rack", "NO (wands)", SKY),
        ("5. Primech AI HYTRON", "Restroom Arm", "1 Arm (6-DOF)", "Force-ctrl brush + spot wiper", "INSIDE: Sealed EO/HOCl rinse bay", "NO (spot mop)", GREEN),
        ("6. HiveBotics Abluo Mk2", "Restroom Arm", "1 Arm (6-DOF)", "Fixed 173C steam/chem/vac head", "FIXED TURRET + edge tool dock", "NO", PURPLE),
        ("7. LionsBot T1", "Dual-Arm Bot", "2 Arms", "Dual arms (litter + scrub)", "INSIDE: Onboard tool-rinse bay", "NO (uses R3/R5)", AMBER),
        ("8. Mira Robotics ugo", "Dual-Arm Bot", "2 Arms (7-ax)", "Dual 1-ax parallel grippers", "OUTSIDE: Front/utility tool cart", "NO", AMBER),
        ("9. Wangchao C1", "Hybrid Bot", "1 Arm (VLA)", "Articulated multi-tool EOAT", "INSIDE/REAR modular dock", "YES (scrub/vac)", TEAL),
        ("10. Gausium Phantas", "Floor Scrubber", "0 Arms", "None (floor-only AMR)", "Under-chassis (330 mm deck)", "YES (No Arm)", MUTED),
        ("11. LionsBot R3 Scrub", "Floor Scrubber", "0 Arms", "None (floor-only AMR)", "Under-chassis (370/520 mm)", "YES (No Arm)", MUTED),
        ("12. Pudu CC1", "Floor Scrubber", "0 Arms", "None (floor-only AMR)", "Under-chassis (400 mm roller)", "YES (No Arm)", MUTED),
        ("13. Peppermint SD20", "Floor Scrubber", "0 Arms", "None (India airport scrubber)", "Under-chassis (440+ mm deck)", "YES (No Arm)", MUTED),
        ("14. Karcher KIRA B 50", "Floor Scrubber", "0 Arms", "None (industrial scrubber)", "Under-chassis (550 mm + 2L hop)", "YES (No Arm)", MUTED),
        ("15. Karcher BR 30/4 C", "Cyl. Bench.", "0 Arms", "None (manual upright bench.)", "Under-chassis (300 mm roller)", "YES (Bench.)", MUTED),
        ("16. Sparkoz TN 70", "Cyl. Bench.", "0 Arms", "None (autonomous scrubber)", "Under-chassis (580W floor)", "YES (Bench.)", MUTED),
        ("Bonus A: Loki Robotics", "Startup Arm", "1 Arm (RM)", "Auto quick-change pads/brush", "OUTSIDE: Rear/side exterior rack", "Front mop pad", SKY),
        ("Bonus B: Cleaning Rob. TCR", "Startup Arm", "1 Arm", "Bowl/urinal scrub brush head", "OUTSIDE: Disinfection tool stand", "YES (floor)", SKY),
        ("Bonus C: SH-WR1M (Target)", "Hybrid Clean", "1 Arm (7-DOF)", "J5 IP67 Coupler + 2F Clamp", "INSIDE: Vortex Pocket + Cassette", "YES (Disc->Cyl)", GREEN),
    ]

    y_top = 91.8
    row_h = 4.65
    for idx, (name, cls, arms, hand, storage, deck, col) in enumerate(rows):
        y = y_top - idx * row_h
        bg = "#162032" if idx % 2 == 0 else "#0f172a"
        if "SH-WR1M" in name:
            bg = "#0d2e2b"
        elif idx >= 16:
            bg = "#131c2e"
        ax.add_patch(mpatches.Rectangle((0.6, y - row_h + 0.35), 98.8, row_h - 0.55, facecolor=bg, edgecolor="#1e293b", lw=0.7))

        ax.text(1.4, y - row_h / 2 + 0.1, name, color=TEXT if col == MUTED else col, fontsize=7.9, fontweight="bold", va="center")
        ax.text(19.2, y - row_h / 2 + 0.1, cls, color=MUTED, fontsize=7.5, va="center")
        ax.text(30.7, y - row_h / 2 + 0.1, arms, color=col, fontsize=7.6, fontweight="bold", va="center")
        ax.text(38.5, y - row_h / 2 + 0.1, hand, color=TEXT, fontsize=7.5, va="center")
        ax.text(60.3, y - row_h / 2 + 0.1, storage, color=TEXT if col == MUTED else col, fontsize=7.5, fontweight="bold" if col != MUTED else "normal", va="center")
        ax.text(83.6, y - row_h / 2 + 0.1, deck, color=GREEN if deck.startswith("YES") else MUTED, fontsize=7.5, fontweight="bold", va="center")

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_one_vs_two_hands_and_complications(out_path: Path) -> None:
    """Figure 11: One Hand vs. Two Hands (Autonomous + Brushing) & Engineering Complications."""
    fig = _init_fig(
        (16, 9.8),
        "One Hand vs. Two Hands (Autonomous Picking + Convertible Brushing) & Complications",
        "Evaluating 5-Finger Hands, Dual-Arm Robots, Swappable Wrist Hands, Flip Wrists & SH-WR1 Hybrid J5 Coupler",
    )
    gs = fig.add_gridspec(2, 5, left=0.025, right=0.98, top=0.87, bottom=0.055, height_ratios=[1.22, 0.88], wspace=0.10, hspace=0.22)

    configs = [
        ("A. 5-Finger Autonomous Hand", "FAILS WET TOILETS", RED, "hand5",
         "1 arm + anthropomorphic hand\nthat tries to hold brushes & doors.",
         "- Tendons corrode in HCl/bleach\n- Finger crevices trap bio-soil\n- Slips under 20 N·m scrub torque\n- Very high cost ($3k–$15k)"),
        ("B. Dual-Arm 2-Hand Robot", "LionsBot T1 / Mira ugo", AMBER, "dual",
         "Arm 1 = Autonomous 2F Gripper\nArm 2 = Convertible Brush Arm.",
         "- 2x actuators (+Rs 1.5L–2.2L)\n- +14 kg upper mass raises CoG\n- 550+ mm span hits stall walls\n- Complex dual-arm self-collision"),
        ("C. 1 Arm + Swappable Hands", "Somatic / Modular Dock", SKY, "swaphand",
         "J5 coupler swaps between Gripper\nHand & separate Brush Heads.",
         "+ Low wrist mass per task\n+ True physical hygiene split\n- 10–15 s extra dock swap when\n  opening lid then scrubbing"),
        ("D. 1 Arm + 180-deg Flip Wrist", "Janus Dual-Sided Head", PURPLE, "flip",
         "Side A: 2F Autonomous Gripper\nSide B: Convertible Brush Coupler.",
         "+ 0 s flip from lid to brush\n- Heavy distal mass (+1.2–1.8 kg)\n- Pushes J2 torque > 20 N·m\n- Tighter clearance in WC bowl"),
        ("E. Hybrid J5 Hub + 2F Clamp", "RECOMMENDED (SH-WR1)", GREEN, "hybrid",
         "Recessed 2F utility clamp on wrist\ncollar + front IP67 Brush Coupler.",
         "+ Lifts lids/doors & swaps brushes\n+ Minimal wrist mass (<2.4 kg)\n+ J2 safe (19.2 N·m w/ gas spring)\n+ Zero exposed finger tendons"),
    ]

    for i, (title, badge, col, kind, desc, comp) in enumerate(configs):
        ax = fig.add_subplot(gs[0, i])
        _clean_ax(ax, col)
        ax.text(5.0, 9.3, title, color=TEXT, fontsize=9.0, fontweight="bold", ha="center", va="center")
        ax.text(5.0, 8.35, badge, color=BG, fontsize=7.3, fontweight="bold", ha="center", va="center",
                bbox=dict(boxstyle="round,pad=0.22", facecolor=col, edgecolor="none"))

        # Schematic drawing area (y=4.2..7.6)
        if kind == "hand5":
            ax.add_patch(mpatches.Rectangle((3.7, 5.9), 2.6, 1.4, facecolor="#334155", edgecolor=RED, lw=1.4))
            for fx in [3.5, 4.2, 4.9, 5.6, 6.3]:
                ax.add_patch(mpatches.Rectangle((fx, 4.5), 0.35, 1.35, facecolor="#64748b", edgecolor=RED, lw=1.1))
            ax.text(5.0, 6.6, "Exposed\nTendons", color=TEXT, fontsize=7.0, ha="center", va="center")
            ax.plot([2.5, 7.5], [4.85, 4.60], color=AMBER, lw=3.0)
            ax.text(5.0, 4.18, "Brush slips under load", color=RED, fontsize=7.0, ha="center", fontweight="bold")
        elif kind == "dual":
            ax.add_patch(mpatches.Rectangle((3.8, 4.3), 2.4, 3.0, facecolor="#1e293b", edgecolor=AMBER, lw=1.4))
            ax.plot([3.8, 2.0, 1.8], [6.6, 5.9, 4.6], color=SKY, lw=3.6, solid_capstyle="round")
            ax.plot([6.2, 8.0, 8.2], [6.6, 5.9, 4.6], color=TEAL, lw=3.6, solid_capstyle="round")
            ax.text(1.9, 6.9, "Arm 1:\n2F Hand", color=SKY, fontsize=7.1, ha="center", fontweight="bold")
            ax.text(8.1, 6.9, "Arm 2:\nBrush", color=TEAL, fontsize=7.1, ha="center", fontweight="bold")
            ax.text(5.0, 5.7, "2x\nCost &\nMass", color=AMBER, fontsize=7.6, ha="center", va="center", fontweight="bold")
        elif kind == "swaphand":
            ax.add_patch(mpatches.Rectangle((3.4, 6.7), 3.2, 0.7, facecolor=TEAL, edgecolor=TEXT, lw=1.2))
            ax.text(5.0, 7.05, "J5 Coupler", color=BG, fontsize=7.2, ha="center", va="center", fontweight="bold")
            ax.annotate("", xy=(3.0, 5.6), xytext=(4.5, 6.65), arrowprops=dict(arrowstyle="<->", color=SKY, lw=1.6))
            ax.annotate("", xy=(7.0, 5.6), xytext=(5.5, 6.65), arrowprops=dict(arrowstyle="<->", color=GREEN, lw=1.6))
            ax.add_patch(mpatches.FancyBboxPatch((1.0, 4.3), 3.4, 1.2, boxstyle="round,pad=0.06", facecolor=CARD, edgecolor=SKY, lw=1.2))
            ax.text(2.7, 4.9, "2F Gripper\nHand", color=SKY, fontsize=7.1, ha="center", va="center", fontweight="bold")
            ax.add_patch(mpatches.FancyBboxPatch((5.6, 4.3), 3.4, 1.2, boxstyle="round,pad=0.06", facecolor=CARD, edgecolor=GREEN, lw=1.2))
            ax.text(7.3, 4.9, "WC / Urinal\nBrushes", color=GREEN, fontsize=7.1, ha="center", va="center", fontweight="bold")
        elif kind == "flip":
            ax.add_patch(mpatches.Circle((5.0, 5.9), 1.05, facecolor="#334155", edgecolor=PURPLE, lw=1.5))
            ax.text(5.0, 5.9, "180 deg\nTurret", color=TEXT, fontsize=7.0, ha="center", va="center", fontweight="bold")
            ax.add_patch(mpatches.Rectangle((1.8, 5.55), 1.9, 0.7, facecolor=SKY, alpha=0.85))
            ax.text(2.75, 5.9, "2F Jaw", color=BG, fontsize=6.9, ha="center", va="center", fontweight="bold")
            ax.add_patch(mpatches.Rectangle((6.3, 5.45), 2.1, 0.9, facecolor=TEAL, alpha=0.85))
            ax.text(7.35, 5.9, "Brush", color=BG, fontsize=6.9, ha="center", va="center", fontweight="bold")
            ax.text(5.0, 4.3, "Heavy J5 tip (>3.8 kg)", color=PURPLE, fontsize=7.2, ha="center", fontweight="bold")
        elif kind == "hybrid":
            ax.add_patch(mpatches.Rectangle((3.0, 6.2), 4.0, 0.85, facecolor=TEAL, edgecolor=TEXT, lw=1.3))
            ax.text(5.0, 6.62, "IP67 Bayonet + Fluid", color=BG, fontsize=6.9, ha="center", va="center", fontweight="bold")
            ax.add_patch(mpatches.Rectangle((1.9, 4.7), 0.55, 1.75, facecolor="#cbd5e1", edgecolor=GREEN, lw=1.2))
            ax.add_patch(mpatches.Rectangle((7.55, 4.7), 0.55, 1.75, facecolor="#cbd5e1", edgecolor=GREEN, lw=1.2))
            ax.add_patch(mpatches.Circle((5.0, 4.95), 0.85, facecolor="#1e293b", edgecolor=GREEN, lw=1.6))
            ax.text(5.0, 4.95, "Brush\nHub", color=TEXT, fontsize=7.2, ha="center", va="center", fontweight="bold")
            ax.text(5.0, 7.45, "Recessed 2F Utility Clamp", color=GREEN, fontsize=7.0, ha="center", fontweight="bold")

        ax.add_patch(mpatches.FancyBboxPatch((0.35, 2.75), 9.3, 1.15, boxstyle="round,pad=0.06", facecolor=CARD, edgecolor=BORDER, lw=0.9))
        ax.text(0.6, 3.32, desc, color=TEXT, fontsize=6.9, va="center")
        ax.add_patch(mpatches.FancyBboxPatch((0.35, 0.22), 9.3, 2.35, boxstyle="round,pad=0.06", facecolor=CARD, edgecolor=col, lw=1.0))
        ax.text(0.6, 2.40, "KEY COMPLICATIONS / TRADE-OFF", color=col, fontsize=6.9, fontweight="bold", va="top")
        ax.text(0.6, 2.02, comp, color=MUTED if col != GREEN else TEXT, fontsize=6.7, va="top")

    # Bottom row: Quantified complications chart across the 5 options
    ax_b1 = fig.add_subplot(gs[1, :3])
    pos = ax_b1.get_position()
    ax_b1.set_position([0.155, pos.y0, pos.width - 0.13, pos.height])
    ax_b1.set_facecolor(PANEL)
    for sp in ax_b1.spines.values():
        sp.set_edgecolor(SKY)
        sp.set_linewidth(1.3)
    metrics = ["IP67 & Chem Seal", "430 mm Stall Fit", "J2 Torque (<20 Nm)", "Door/Lid + Scrub", "BOM Cost Value"]
    y = np.arange(len(metrics))
    w = 0.22
    s_5f = [1.0, 4.2, 2.0, 2.5, 1.2]
    s_dual = [3.5, 1.8, 3.0, 4.9, 1.6]
    s_hyb = [4.8, 4.8, 4.3, 4.5, 4.7]
    ax_b1.barh(y + w, s_5f, height=w, color=RED, alpha=0.88, label="A. 5-Finger Hand")
    ax_b1.barh(y, s_dual, height=w, color=AMBER, alpha=0.88, label="B. Dual-Arm 2-Hand")
    ax_b1.barh(y - w, s_hyb, height=w, color=GREEN, alpha=0.92, label="E. 1-Arm Hybrid J5 + 2F Clamp (SH-WR1)")
    ax_b1.set_yticks(y)
    ax_b1.set_yticklabels(metrics, color=TEXT, fontsize=8.2, fontweight="bold")
    ax_b1.set_xlim(0, 5.5)
    ax_b1.set_xlabel("Engineering Readiness Score (1 = Poor/Risk, 5 = Optimal)", color=TEXT, fontsize=8.5)
    ax_b1.set_title("Quantified Comparison: Why Hybrid J5 + 2F Clamp Beats 5-Finger & Dual-Arm for Compact Stalls", color=SKY, fontsize=10.0, fontweight="bold", pad=6)
    ax_b1.grid(True, axis="x", color="#1e293b", ls="--", lw=0.7)
    ax_b1.tick_params(colors=MUTED)
    ax_b1.legend(loc="lower right", facecolor=CARD, edgecolor=BORDER, labelcolor=TEXT, fontsize=7.6)

    ax_b2 = fig.add_subplot(gs[1, 3:])
    _clean_ax(ax_b2, RED)
    ax_b2.set_title("4 Critical Complications of Adding 'Hands'", color=RED, fontsize=10.0, fontweight="bold", pad=6)
    comp_cards = [
        (8.0, RED, "1. Chemical Corrosion & Biofilm", "HCl / bleach mist ruins finger tendons & tactile pads;\ncrevices trap fecal soil between WC & sink cycles."),
        (5.6, AMBER, "2. Distal J5 Mass -> J2 Torque Overload", "Every +1 kg at wrist adds ~6.2 N·m on J2. SH-WR1\nalready needs ARM-03 gas spring (37.2 -> 19.2 N·m)."),
        (3.2, SKY, "3. Rotary Scrub Slip vs. Positive Lock", "Parallel fingers slip on wet handles under 20 N·m\nspin load; bayonet hub locks positively + routes fluid."),
        (0.8, PURPLE, "4. Dual-Arm Collision in 430 mm Stalls", "2 arms widen shoulder span (>520 mm), colliding with\nIndian health-faucet hoses & NBC 900x1200 mm walls."),
    ]
    for yc, cc, ct, cd in comp_cards:
        ax_b2.add_patch(mpatches.FancyBboxPatch((0.35, yc - 0.55), 9.3, 2.0, boxstyle="round,pad=0.08", facecolor=CARD, edgecolor=cc, lw=1.1))
        ax_b2.text(0.6, yc + 1.15, ct, color=cc, fontsize=7.8, fontweight="bold", va="top")
        ax_b2.text(0.6, yc + 0.50, cd, color=TEXT, fontsize=7.1, va="top")

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_arm_and_j5_coupler(out_path: Path) -> None:
    """Figure 12: SH-WR1M 7-DOF Autonomous Arm Architecture & J5 Convertible Brush Hub Cutaway."""
    fig = _init_fig(
        (16, 9.6),
        "SH-WR1M 7-DOF Autonomous Arm Architecture & J5 Convertible Brush Hub",
        "Exact Kinematic Chain (LFT-01 + LFT-02 + J1..J5), Actuator Ratings, Gas Spring Counterbalance & IP67 Quick-Change Cutaway",
    )
    gs = fig.add_gridspec(1, 2, left=0.02, right=0.98, top=0.87, bottom=0.04, width_ratios=[1.12, 0.88], wspace=0.10)

    # Left: Full 7-DOF kinematic chain & unstow envelope
    ax_l = fig.add_subplot(gs[0, 0])
    _clean_ax(ax_l, TEAL, xlim=(0, 1100), ylim=(0, 1650))
    ax_l.set_title("A. 7-DOF Starboard-Pocket Kinematic Chain (mm & Joint Limits)", color=TEAL, fontsize=10.2, fontweight="bold", pad=6)

    # Floor & Chassis outline (620 mm L x 980 mm H)
    ax_l.plot([30, 1070], [80, 80], color="#475569", lw=1.6)
    ax_l.add_patch(mpatches.Rectangle((80, 80), 460, 860, facecolor="#162032", edgecolor="#64748b", lw=1.5))
    ax_l.add_patch(mpatches.Rectangle((120, 350), 390, 390, facecolor="#0b1120", edgecolor=TEAL, lw=1.3, ls="--"))
    ax_l.text(280, 895, "SH-WR1M Chassis\n620 L x 430 W x 980 H", color=MUTED, fontsize=7.8, ha="center", fontweight="bold")
    ax_l.text(230, 410, "Starboard Pocket\n(Y = -142 mm)\nVortex Rinse Bay", color=TEAL, fontsize=7.4, ha="center")

    # Lift & Slide & Arm links (scaled schematic)
    ax_l.plot([390, 390], [360, 720], color=GREEN, lw=4.5)
    ax_l.text(305, 580, "LFT-01 Z-Lift\n305 mm CAD\n(900 mm BOM)", color=GREEN, fontsize=7.2, ha="center", fontweight="bold")

    ax_l.plot([390, 585], [640, 640], color=AMBER, lw=4.5)
    ax_l.text(465, 735, "LFT-02 Slide\n220 mm CAD\n(600 mm BOM)", color=AMBER, fontsize=7.0, ha="center", fontweight="bold")

    # Arm joints J1 -> J2 -> J3 -> J4 -> J5 -> Tool
    pts = [(585, 640), (585, 705), (815, 865), (935, 760), (995, 685), (1035, 585)]
    xs, ys = zip(*pts)
    ax_l.plot(xs[:-1], ys[:-1], color=TEXT, lw=5.0, solid_capstyle="round")
    ax_l.plot(xs[-2:], ys[-2:], color=SKY, lw=4.5, solid_capstyle="round")

    # Gas spring ARM-03 on J2
    ax_l.plot([575, 725], [670, 800], color=RED, lw=2.8, ls="-.")
    ax_l.text(650, 575, "ARM-03 Suspa C16\n>=18 N·m Gas Spring\n(37.2 -> 19.2 N·m)", color=RED, fontsize=6.9, fontweight="bold")

    labels = [
        (585, 640, "J1 Yaw\n+-120 deg\nDM-J8009P", (-45, -135), SKY),
        (585, 705, "J2 Pitch\n-30..+95 deg\nDM-J8009P (20 Nm)", (-35, 115), SKY),
        (815, 865, "J3 Elbow\n-156..+75 deg\n325 mm upper arm", (-25, 95), SKY),
        (935, 760, "J4 Roll (24V!)\n+-180 deg\nDM-J4340P (9 Nm)", (25, 95), AMBER),
        (995, 685, "J5 Wrist Pitch\n-110..+35 deg\n+ SEN-01 + CAM-02", (-145, -125), TEAL),
        (1035, 585, "J5 Quick Coupler\n+ Convertible Brush", (-150, -145), GREEN),
    ]
    for px, py, txt, (dx, dy), cc in labels:
        ax_l.scatter([px], [py], color=cc, s=75, zorder=6, edgecolor=BG)
        ax_l.annotate(txt, xy=(px, py), xytext=(px + dx, py + dy),
                      color=cc, fontsize=6.9, fontweight="bold",
                      arrowprops=dict(arrowstyle="->", color=cc, lw=1.0))

    # Reach height lines
    for hz, htxt, hc in [(220, "Z=220 mm: Toilet Bowl Interior", MUTED), (880, "Z=880 mm: Vanity Counter", SKY),
                         (1320, "Z=1,320 mm: Mirror Mid (305 mm Lift)", AMBER), (1550, "Z=1,550 mm: High Mirror (Needs 900 mm BOM Lift)", RED)]:
        ax_l.plot([550, 1070], [hz, hz], color=hc, lw=0.9, ls=":")
        ax_l.text(555, hz + 18, htxt, color=hc, fontsize=7.0, fontweight="bold")

    # Right: J5 Quick-Change Hub Cutaway + 4 Segregated Convertible Tools
    ax_r = fig.add_subplot(gs[0, 1])
    _clean_ax(ax_r, GREEN)
    ax_r.set_title("B. J5 Convertible Hand Cutaway & 4 Segregated Brushes", color=GREEN, fontsize=10.2, fontweight="bold", pad=6)

    # Cutaway block of J5 coupler
    ax_r.add_patch(mpatches.FancyBboxPatch((1.2, 6.2), 7.6, 3.0, boxstyle="round,pad=0.12", facecolor=CARD, edgecolor=TEAL, lw=1.5))
    ax_r.text(5.0, 8.95, "J5 SEALED QUICK-CHANGE MODULAR INTERFACE (IP67)", color=TEAL, fontsize=8.0, fontweight="bold", ha="center")

    subsystems = [
        (1.5, 7.6, 2.2, 1.0, AMBER, "1. Mechanical Lock\nBayonet + Sensor"),
        (3.9, 7.6, 2.2, 1.0, SKY, "2. Fluid Manifold\nH2O / Chem / Vac"),
        (6.3, 7.6, 2.2, 1.0, PURPLE, "3. Digital ID Pins\nWeipu Power/CAN"),
    ]
    for bx, by, bw, bh, bc, bt in subsystems:
        ax_r.add_patch(mpatches.FancyBboxPatch((bx, by), bw, bh, boxstyle="round,pad=0.06", facecolor="#1e293b", edgecolor=bc, lw=1.2))
        ax_r.text(bx + bw / 2, by + bh / 2, bt, color=TEXT, fontsize=6.7, fontweight="bold", ha="center", va="center")

    ax_r.add_patch(mpatches.FancyBboxPatch((1.5, 6.4), 7.0, 0.9, boxstyle="round,pad=0.06", facecolor="#0d2e2b", edgecolor=GREEN, lw=1.2))
    ax_r.text(5.0, 6.85, "4. Integrated Auxiliary 2-Finger Utility Clamp (Lids, Stall Doors, Floor Debris)", color=GREEN, fontsize=7.1, fontweight="bold", ha="center", va="center")

    # 4 Convertible Brush Attachments below
    tools = [
        (0.5, 3.3, 4.3, 2.4, RED, "TOOL_TOILET_BRUSH\n(Toilet Bowl Only — Isolated)",
         "- Curved J-neck attachment reaches\n  UNDER overhanging ceramic rim\n- Nylon/silicone oscillation + rinse"),
        (5.2, 3.3, 4.3, 2.4, SKY, "TOOL_ROTARY_SCRUBBER\n(Urinals, Basins & Tile Walls)",
         "- 24V high-RPM brushless spin head\n- Integrated water + EO/HOCl spray\n- 10–25 N force control (SEN-01)"),
        (0.5, 0.45, 4.3, 2.4, GREEN, "TOOL_SQUEEGEE_WIPER\n(Mirrors, Glass & Counters)",
         "- Microfiber wipe + mist nozzle\n- Built-in vacuum strip recovery\n- Never shares toilet brush socket"),
        (5.2, 0.45, 4.3, 2.4, AMBER, "STEAM / JET WAND (Optional)\n(Corners & Behind Pedestals)",
         "- Reaches 150 mm behind WC\n- High-pressure rinse / air-dry\n- Feeds from shared manifold"),
    ]
    for tx, ty, tw, th, tc, tt, td in tools:
        ax_r.add_patch(mpatches.FancyBboxPatch((tx, ty), tw, th, boxstyle="round,pad=0.08", facecolor=CARD, edgecolor=tc, lw=1.3))
        ax_r.text(tx + 0.25, ty + th - 0.25, tt, color=tc, fontsize=7.4, fontweight="bold", va="top")
        ax_r.text(tx + 0.25, ty + th - 1.0, td, color=TEXT, fontsize=6.8, va="top")

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_4_storage_locations_cad(out_path: Path) -> None:
    """Figure 13: Exact CAD Placement Map for Inside Body, Top, Side Hook & Front/Rear Hook."""
    fig = _init_fig(
        (16, 9.6),
        "Where Can We Add Convertible Brushes? — 4 Body Locations Mapped on SH-WR1M",
        "Exact Packaging Geometry on 620 (L) x 430 (W) x 980 (H) mm Chassis Inside 600 mm Doorways & 900x1200 mm Stalls",
    )
    gs = fig.add_gridspec(1, 2, left=0.03, right=0.97, top=0.87, bottom=0.04, wspace=0.12)

    # Left: TOP VIEW (Doorway 600 mm check + Side Hook vs Front/Rear Hook vs Inside Pocket)
    ax_t = fig.add_subplot(gs[0, 0])
    _clean_ax(ax_t, SKY, xlim=(-550, 550), ylim=(-430, 430))
    ax_t.set_title("A. Top View (X-Y Plane): 600 mm Doorway & Width Check", color=SKY, fontsize=10.2, fontweight="bold", pad=6)

    # 600 mm Doorway walls at Y = +-300 mm
    ax_t.add_patch(mpatches.Rectangle((-520, 300), 1040, 110, facecolor="#1e293b", edgecolor="#64748b", hatch="//"))
    ax_t.add_patch(mpatches.Rectangle((-520, -410), 1040, 110, facecolor="#1e293b", edgecolor="#64748b", hatch="//"))
    ax_t.plot([-500, 500], [300, 300], color=RED, lw=1.6, ls="--")
    ax_t.plot([-500, 500], [-300, -300], color=RED, lw=1.6, ls="--")
    ax_t.text(0, 345, "600 mm Partition Doorway Limit (+300 mm)", color=RED, fontsize=8.0, ha="center", fontweight="bold")
    ax_t.text(0, -365, "600 mm Partition Doorway Limit (-300 mm)", color=RED, fontsize=8.0, ha="center", fontweight="bold")

    # Main chassis (-310..+310 X, -215..+215 Y)
    ax_t.add_patch(mpatches.Rectangle((-310, -215), 620, 430, facecolor="#0f172a", edgecolor=TEXT, lw=1.8))
    ax_t.text(-60, 95, "Port Tanks\nWAT-01 (10L)\nWAT-02 (12L)", color=MUTED, fontsize=7.6, ha="center", va="center")
    ax_t.text(285, 110, "+X FRONT\n(CAM-01 Visor)", color=SKY, fontsize=7.2, ha="right", va="center", fontweight="bold")

    # Option 1: INSIDE BODY (Starboard pocket + Rear cassette)
    ax_t.add_patch(mpatches.Rectangle((74, -212), 232, 135, facecolor="#0d2e2b", edgecolor=GREEN, lw=2.0))
    ax_t.text(190, -145, "1A. INSIDE\nVortex Bay\n(Y=-142)", color=GREEN, fontsize=7.3, ha="center", va="center", fontweight="bold")
    ax_t.add_patch(mpatches.Rectangle((-306, -210), 125, 130, facecolor="#0d2e2b", edgecolor=GREEN, lw=1.8, ls="--"))
    ax_t.text(-243, -145, "1B. INSIDE\nRear Cassette", color=GREEN, fontsize=7.0, ha="center", va="center", fontweight="bold")

    # Option 3: SIDE HOOKS (+-Y)
    ax_t.add_patch(mpatches.Rectangle((-120, 217), 240, 75, facecolor="#3f161d", edgecolor=RED, lw=1.8))
    ax_t.add_patch(mpatches.Rectangle((-120, -292), 240, 75, facecolor="#3f161d", edgecolor=RED, lw=1.8))
    ax_t.text(0, 254, "3. SIDE HOOK (+80 mm/side -> 590 mm W!)", color=RED, fontsize=7.3, ha="center", va="center", fontweight="bold")
    ax_t.text(0, -254, "3. SIDE HOOK (Door & Health-Faucet Snag!)", color=RED, fontsize=7.3, ha="center", va="center", fontweight="bold")

    # Option 4: FRONT HOOK (+X) vs REAR HOOK (-X)
    ax_t.add_patch(mpatches.Rectangle((312, -160), 85, 320, facecolor="#3b260b", edgecolor=AMBER, lw=1.8))
    ax_t.text(355, 0, "4A. FRONT HOOK\n(+85 mm L)\nBlocks CAM-01", color=AMBER, fontsize=6.9, ha="center", va="center", rotation=90, fontweight="bold")
    ax_t.add_patch(mpatches.Rectangle((-397, -160), 85, 320, facecolor="#172554", edgecolor=SKY, lw=1.8))
    ax_t.text(-355, 0, "4B. REAR HOOK\n(Somatic/Loki)\n0 mm Width Gain", color=SKY, fontsize=6.9, ha="center", va="center", rotation=90, fontweight="bold")

    ax_t.text(0, -15, "430 mm Width\n(+85 mm/side clear)", color=TEXT, fontsize=7.8, ha="center", va="center", fontweight="bold")

    # Right: SIDE VIEW (X-Z Plane: Top vs Inside vs Front vs Rear)
    ax_s = fig.add_subplot(gs[0, 1])
    _clean_ax(ax_s, TEAL, xlim=(-500, 500), ylim=(-50, 1280))
    ax_s.set_title("B. Side View (X-Z Plane): Top Deck vs. Inside Pocket vs. End Hooks", color=TEAL, fontsize=10.2, fontweight="bold", pad=6)

    ax_s.plot([-480, 480], [0, 0], color="#475569", lw=1.8)
    ax_s.add_patch(mpatches.Rectangle((-310, 25), 620, 910, facecolor="#0f172a", edgecolor=TEXT, lw=1.8))
    ax_s.add_patch(mpatches.Rectangle((-310, 725), 620, 210, facecolor="#1e293b", edgecolor=PURPLE, lw=1.2))
    ax_s.text(65, 830, "Upper Sealed Electronics Attic\n(Jetson, PIB1, Relays)", color=PURPLE, fontsize=7.4, ha="center", va="center", fontweight="bold")
    ax_s.add_patch(mpatches.Rectangle((-310, 25), 620, 271, facecolor="#162032", edgecolor="#64748b", lw=1.2))
    ax_s.text(0, 155, "Lower Mobility, Battery & Floor Scrub Deck (Z=0..296 mm)", color=MUTED, fontsize=7.5, ha="center", va="center")

    # Inside pocket + rear cassette
    ax_s.add_patch(mpatches.Rectangle((74, 296), 232, 429, facecolor="#0d2e2b", edgecolor=GREEN, lw=2.0))
    ax_s.text(190, 510, "1A. INSIDE\nStarboard\nPocket\n(3 Tools)", color=GREEN, fontsize=7.6, ha="center", va="center", fontweight="bold")
    ax_s.add_patch(mpatches.Rectangle((-306, 660), 130, 240, facecolor="#0d2e2b", edgecolor=GREEN, lw=1.6, ls="--"))
    ax_s.text(-241, 780, "1B. Rear\nCassette", color=GREEN, fontsize=7.0, ha="center", va="center", fontweight="bold")

    # Option 2: TOP OF ROBOT
    ax_s.add_patch(mpatches.FancyBboxPatch((-160, 945), 320, 215, boxstyle="round,pad=10", facecolor="#3b260b", edgecolor=AMBER, lw=2.0))
    ax_s.text(0, 1052, "2. TOP OF ROBOT CAROUSEL\n(Z = 980..1,180 mm)\n! Raises CoG + Drips onto Electronics", color=AMBER, fontsize=7.5, ha="center", va="center", fontweight="bold")

    # Option 4A Front vs 4B Rear
    ax_s.add_patch(mpatches.Rectangle((312, 340), 82, 340, facecolor="#3b260b", edgecolor=AMBER, lw=1.8))
    ax_s.text(353, 510, "4A. FRONT\nHOOK\nHits Stall\n& Visor", color=AMBER, fontsize=6.9, ha="center", va="center", fontweight="bold")
    ax_s.add_patch(mpatches.Rectangle((-394, 340), 82, 340, facecolor="#172554", edgecolor=SKY, lw=1.8))
    ax_s.text(-353, 510, "4B. REAR\nHOOK\nNeeds J1\n180° Reach", color=SKY, fontsize=6.9, ha="center", va="center", fontweight="bold")

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_4_locations_scorecard(out_path: Path) -> None:
    """Figure 14: Pros & Cons Matrix Comparing All 4 Brush Locations + Recommended Hybrid."""
    fig = _init_fig(
        (16, 9.4),
        "Inside Body vs. Top vs. Side Hook vs. Front/Rear Hook: Engineering Pros & Cons",
        "Quantitative 8-Criterion Trade-Off Scorecard for Commercial Restrooms & Tight Indian Stalls",
    )
    gs = fig.add_gridspec(1, 2, left=0.165, right=0.98, top=0.80, bottom=0.05, width_ratios=[1.05, 0.95], wspace=0.08)

    ax_h = fig.add_subplot(gs[0, 0])
    ax_h.set_facecolor(PANEL)
    for sp in ax_h.spines.values():
        sp.set_edgecolor(TEAL)
        sp.set_linewidth(1.3)

    cols = ["1. Inside\nBody Bay", "2. Top of\nRobot", "3. Side\nHook", "4A. Front\nHook (+X)", "4B. Rear\nHook (-X)", "Hybrid\n(Target)"]
    rows = [
        "600 mm Doorway Fit",
        "900x1200 Stall Maneuver",
        "Drip & Odor Containment",
        "Public Hygiene Aesthetics",
        "Health-Faucet Snag Safety",
        "Arm IK Swap Simplicity",
        "Tank Volume Preservation",
        "Auto-Rinse Sterilization",
    ]
    data = np.array([
        [5, 5, 1, 4, 5, 5],
        [5, 4, 1, 2, 4, 5],
        [5, 2, 1, 1, 2, 5],
        [5, 1, 1, 1, 2, 5],
        [5, 4, 1, 2, 3, 5],
        [3, 3, 4, 5, 4, 4],
        [3, 5, 5, 5, 5, 4],
        [5, 2, 1, 1, 2, 5],
    ])
    im = ax_h.imshow(data, cmap="RdYlGn", vmin=1, vmax=5, aspect="auto")
    ax_h.set_xticks(np.arange(len(cols)))
    ax_h.set_xticklabels(cols, color=TEXT, fontsize=8.3, fontweight="bold")
    ax_h.xaxis.tick_top()
    ax_h.set_yticks(np.arange(len(rows)))
    ax_h.set_yticklabels(rows, color=TEXT, fontsize=8.4, fontweight="bold")
    for r in range(len(rows)):
        for c in range(len(cols)):
            v = data[r, c]
            ax_h.text(c, r, f"{v}/5", color="#0b1120" if 2 <= v <= 4 else ("#052e16" if v == 5 else "#ffffff"),
                      ha="center", va="center", fontsize=8.8, fontweight="bold")
    ax_h.set_title("Engineering Trade-Off Heatmap (5 = Best, 1 = Critical Risk)", color=TEAL, fontsize=9.8, fontweight="bold", pad=28)

    ax_p = fig.add_subplot(gs[0, 1])
    _clean_ax(ax_p, BORDER)
    ax_p.set_title("Summary Pros & Cons by Placement", color=TEXT, fontsize=10.0, fontweight="bold", pad=6)
    items = [
        (8.1, GREEN, "1. INSIDE BODY (Starboard Pocket + Vortex Bay) — BEST FOR TOILET/URINAL",
         "+ Zero snag, zero drip on floor, hides soiled brushes, enables sealed EO/HOCl rinse.\n- Steals ~4–8 L internal volume; tight pocket collision requires slide-out before pitch."),
        (6.1, AMBER, "2. TOP OF ROBOT (Overhead Carousel) — RISKY FOR WET BRUSHES",
         "+ Preserves 430 mm width & lower tank space; easy upper mirror reach.\n- Soiled brushes drip onto electronics/cameras; raises CoG; blocks low vanities."),
        (4.1, RED, "3. SIDE HOOK (Lateral Hanging) — FAIL FOR 430–600 MM STALLS",
         "+ Ultra-cheap brackets; instant arm reach without pocket slide.\n- Adds 80–160 mm width (fails 600 mm doors), snags health faucets, drips visibly."),
        (2.1, SKY, "4. FRONT (+X) vs. REAR (-X) HOOK — REAR IS USED BY SOMATIC / LOKI",
         "+ Preserves 430 mm width & internal tanks; simple external rail swap.\n- Front blocks RGB-D/LiDAR & hits toilets; Rear requires J1 180° swing + drip tray."),
        (0.2, TEAL, "RECOMMENDED HYBRID: Wet/Dirty Inside Vortex + Clean Pad Flush Cassette",
         "Isolate toilet & urinal brushes INSIDE the sealed starboard Vortex rinse pocket;\nrecess clean mirror squeegee in a flush rear cassette (0 mm width overhang)."),
    ]
    for y0, cc, head, body in items:
        ax_p.add_patch(mpatches.FancyBboxPatch((0.3, y0), 9.4, 1.72, boxstyle="round,pad=0.08", facecolor=CARD, edgecolor=cc, lw=1.2))
        ax_p.text(0.55, y0 + 1.50, head, color=cc, fontsize=7.4, fontweight="bold", va="top")
        ax_p.text(0.55, y0 + 1.02, body, color=TEXT, fontsize=6.9, va="top")

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_fixture_workflows(out_path: Path) -> None:
    """Figure 15: Step-by-Step Hand & Brush Exchange Workflows Across All 4 Fixtures."""
    fig = _init_fig(
        (16, 9.8),
        "Step-by-Step Hand Mode & Convertible Brush Workflows Across 4 Washroom Fixtures",
        "Tracing Hand Activation, J5 Coupler Tool Swap, Force-Controlled Scrubbing & Segregated Self-Wash Cycle",
    )
    gs = fig.add_gridspec(2, 2, left=0.03, right=0.97, top=0.87, bottom=0.04, wspace=0.10, hspace=0.18)

    fixtures = [
        ("A. WESTERN COMMODE (EWC) — Toilet Bowl & Under-Rim", RED, [
            ("1. Approach & Lid Lift", "2F Utility Clamp", "CAM-01/02 checks seat & health-faucet hose; 2F clamp lifts toilet lid/seat cleanly."),
            ("2. Dock Swap -> WC Brush", "J5 Coupler Lock", "LFT-02 slides out; J5 snaps onto curved J-neck TOOL_TOILET_BRUSH (Toilet-Only Socket)."),
            ("3. Under-Rim & Bowl Scrub", "Curved J-Brush", "LFT-01 lowers to Z=220 mm; curved neck reaches under rim + EO/HOCl spray (8–10 N)."),
            ("4. Vortex Self-Rinse", "Vortex Rinse Bay", "Arm docks brush into sealed Vortex pocket; high-pressure disinfectant rinse prevents cross-soil."),
        ]),
        ("B. URINAL — Vertical Porcelain & Drain Trap", AMBER, [
            ("1. Scan & Pre-Flush", "RGB-D + Solenoid", "Vision detects urinal rim, splash guard & drain; pre-wets porcelain with descaler/EO water."),
            ("2. Swap -> Rotary Brush", "J5 Coupler Lock", "Arm docks at porcelain rack & locks TOOL_ROTARY_SCRUBBER (Porcelain Zone Only)."),
            ("3. Vertical Rotary Scrub", "High-RPM Disc", "LFT-01 positions at Z=780 mm; SEN-01 holds 12 N normal force sweeping wall & trap."),
            ("4. Rinse & Vacuum Drain", "Manifold + Bay", "Clean water jet rinses foam into urinal trap; brush returns to starboard rinse bay."),
        ]),
        ("C. WASH BASIN & VANITY COUNTER — Sink, Tap & Counter", SKY, [
            ("1. Clear Debris / Soap", "2F Utility Clamp", "Auxiliary 2F clamp picks wet tissue/wrappers into waste bin before scrubbing."),
            ("2. Scrub Basin & Faucet", "TOOL_ROTARY_SCRUBBER", "Swaps to compact soft-bristle rotary pad; scrubs sink basin & around faucet neck (Z=880 mm)."),
            ("3. Swap -> Squeegee Wiper", "J5 Clean Zone", "Swaps to isolated TOOL_SQUEEGEE_WIPER (Clean Glass & Counter Socket Only)."),
            ("4. Vacuum Strip Dry", "Microfiber + Vac", "Squeegee + wet vacuum strip pulls dirty water off counter leaving bone-dry finish."),
        ]),
        ("D. MIRROR & GLASS PARTITION — Streak-Free Elevation", GREEN, [
            ("1. Verify Height Stroke", "LFT-01 Lift Check", "Note: 305 mm CAD lift caps at ~1.38 m; full 1.55 m+ mirrors need 900 mm BOM stage."),
            ("2. Lock Mirror Squeegee", "Clean Glass Socket", "Verifies J5 ID pin for TOOL_SQUEEGEE_WIPER (strictly isolated from toilet/urinal tools)."),
            ("3. Mist & Microfiber Wipe", "Spray + Pad", "Applies fine clean-water/glass mist; SEN-01 holds gentle 8–10 N contact across glass."),
            ("4. Overlapping Vac Pass", "Squeegee Recovery", "Vertical overlapping squeegee passes vacuum droplets away -> zero streaks on mirror."),
        ]),
    ]

    for idx, (title, col, steps) in enumerate(fixtures):
        ax = fig.add_subplot(gs[idx // 2, idx % 2])
        _clean_ax(ax, col)
        ax.set_title(title, color=col, fontsize=10.0, fontweight="bold", pad=6)

        y_positions = [7.8, 5.4, 3.0, 0.6]
        for s_idx, ((st_name, badge, st_desc), y0) in enumerate(zip(steps, y_positions)):
            ax.add_patch(mpatches.FancyBboxPatch((0.4, y0), 9.2, 1.85, boxstyle="round,pad=0.08", facecolor=CARD, edgecolor=col if s_idx in (1, 2) else BORDER, lw=1.2))
            ax.text(0.65, y0 + 1.50, st_name, color=TEXT, fontsize=8.4, fontweight="bold", va="top")
            ax.text(9.35, y0 + 1.48, badge, color=BG, fontsize=7.0, fontweight="bold", ha="right", va="top",
                    bbox=dict(boxstyle="round,pad=0.20", facecolor=col, edgecolor="none"))
            ax.text(0.65, y0 + 0.88, st_desc, color=MUTED, fontsize=7.4, va="top")
            if s_idx < 3:
                ax.annotate("", xy=(5.0, y0 - 0.50), xytext=(5.0, y0 - 0.02), arrowprops=dict(arrowstyle="->", color=col, lw=1.6))

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate 16-company, arm/hand & brush storage diagrams.")
    parser.add_argument("--out-dir", type=Path, default=REPO_ROOT / "docs" / "reports" / "images")
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    build_16_companies_taxonomy(args.out_dir / "10_16_companies_arm_and_storage_taxonomy.png")
    build_one_vs_two_hands_and_complications(args.out_dir / "11_one_vs_two_hands_and_complications.png")
    build_arm_and_j5_coupler(args.out_dir / "12_arm_7dof_and_j5_convertible_hand.png")
    build_4_storage_locations_cad(args.out_dir / "13_brush_storage_4_locations_cad.png")
    build_4_locations_scorecard(args.out_dir / "14_4_locations_pros_cons_scorecard.png")
    build_fixture_workflows(args.out_dir / "15_fixture_step_by_step_workflows.png")
    print(f"Generated 6 arm/brush/storage diagrams in {args.out_dir}")


if __name__ == "__main__":
    main()
