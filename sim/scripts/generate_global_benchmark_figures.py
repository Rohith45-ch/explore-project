#!/usr/bin/env python3
"""Generate custom schematic diagrams for the global benchmark & India feasibility PDF."""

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
    fig.suptitle(title, color=TEXT, fontsize=14.5, fontweight="bold", y=0.965)
    fig.text(0.5, 0.915, subtitle, color=MUTED, fontsize=9.6, ha="center")
    return fig


def _clean_ax(ax: plt.Axes, border_color: str = BORDER) -> None:
    ax.set_facecolor(PANEL)
    ax.set_xticks([])
    ax.set_yticks([])
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    for sp in ax.spines.values():
        sp.set_edgecolor(border_color)
        sp.set_linewidth(1.4)


def build_hands_and_end_effectors(out_path: Path) -> None:
    """Diagram 06: 5 Robotic Hand & End-Effector Variations with Pros/Cons."""
    fig = _init_fig(
        (16, 8.2),
        "Robotic 'Hand' & End-Effector Variations for Washroom Sanitation",
        "Comparing Anthropomorphic Hands, Picking Grippers, Detachable Quick-Change Brushes & Integrated Hybrid Wrists",
    )
    gs = fig.add_gridspec(1, 5, left=0.02, right=0.98, top=0.86, bottom=0.04, wspace=0.10)

    specs = [
        {
            "title": "A. 5-Finger\nAutonomous Hand",
            "badge": "FAIL (Wet Toilets)",
            "color": RED,
            "pros": "+ Human-like dexterity\n+ Holds standard rags,\n  spray bottles & handles",
            "cons": "- Exposed tendons corrode\n  in HCl / bleach mist\n- Weak scrubbing torque\n- High cost (USD 3k–15k)",
            "kind": "hand5",
        },
        {
            "title": "B. 2-Finger Parallel\nPicking Gripper",
            "badge": "PICKING ONLY",
            "color": AMBER,
            "pros": "+ Picks floor trash/tissues\n+ Opens stall doors & lids\n  (e.g. Saros Z70, ugo)",
            "cons": "- Cannot apply rotary\n  scrubbing pressure\n- Slips on wet soap\n  without textured pads",
            "kind": "gripper2",
        },
        {
            "title": "C. Quick-Change\nDetachable Brushes",
            "badge": "STRONG (Hygiene)",
            "color": SKY,
            "pros": "+ Zero cross-contamination\n  (WC vs urinal vs mirror)\n+ IP67 sealed wrist hub\n+ Full 20 N·m spin torque",
            "cons": "- Needs onboard dock bay\n  & 10–15 s swap cycle\n- Cannot pick debris or\n  lift closed toilet seats",
            "kind": "quickchange",
        },
        {
            "title": "D. Hybrid Wrist\n(Coupler + 2F Clamp)",
            "badge": "RECOMMENDED",
            "color": GREEN,
            "pros": "+ Segregated IP67 brushes\n+ Internal water/vac ports\n+ Rigid 2-finger utility\n  clamp for doors & lids",
            "cons": "- Tight wrist packaging\n  (~1.8–2.5 kg tip mass)\n- Needs sealed lock pins\n  & regular rinse cycle",
            "kind": "hybrid",
        },
        {
            "title": "E. Fixed Multi-Nozzle\nTool Turret",
            "badge": "FAST CYCLE (Heavy)",
            "color": PURPLE,
            "pros": "+ 0 s tool-swap overhead\n+ Combines 173°C steam,\n  chem jet & vac (Abluo)\n+ Zero coupler wear",
            "cons": "- Heavy wrist (>3.5 kg)\n  strains J2/J5 torques\n- Cross-contamination risk\n  without thermal rinse",
            "kind": "turret",
        },
    ]

    for idx, sp in enumerate(specs):
        ax = fig.add_subplot(gs[0, idx])
        _clean_ax(ax, sp["color"])
        col = sp["color"]

        ax.text(5.0, 9.25, sp["title"], color=TEXT, fontsize=10, fontweight="bold", ha="center", va="center")
        ax.text(
            5.0,
            8.20,
            sp["badge"],
            color=BG,
            fontsize=8,
            fontweight="bold",
            ha="center",
            va="center",
            bbox=dict(boxstyle="round,pad=0.25", facecolor=col, edgecolor="none"),
        )

        ax.add_patch(mpatches.FancyBboxPatch((3.2, 7.1), 3.6, 0.55, boxstyle="round,pad=0.05", facecolor="#334155", edgecolor=TEXT, lw=1.2))
        ax.text(5.0, 7.38, "J5 Wrist Flange", color=TEXT, fontsize=7.5, ha="center", va="center")

        kind = sp["kind"]
        if kind == "hand5":
            ax.add_patch(mpatches.Rectangle((3.6, 5.5), 2.8, 1.5, facecolor="#475569", edgecolor=col, lw=1.5))
            for fx in [3.5, 4.2, 4.9, 5.6, 6.4]:
                h = 1.1 if fx in (3.5, 6.4) else 1.45
                ax.add_patch(mpatches.Rectangle((fx, 4.1 + (1.4 - h)), 0.36, h, facecolor="#64748b", edgecolor=RED, lw=1.2))
            ax.text(5.0, 6.25, "Tendon\nDrive", color=TEXT, fontsize=7.5, ha="center", va="center")
            ax.text(5.0, 3.85, "Exposed joints + moisture", color=RED, fontsize=7.6, ha="center", fontweight="bold")
        elif kind == "gripper2":
            ax.add_patch(mpatches.Rectangle((3.2, 6.35), 3.6, 0.65, facecolor="#475569", edgecolor=col, lw=1.4))
            ax.add_patch(mpatches.Rectangle((3.3, 4.7), 0.55, 1.65, facecolor="#cbd5e1", edgecolor=col, lw=1.2))
            ax.add_patch(mpatches.Rectangle((6.15, 4.7), 0.55, 1.65, facecolor="#cbd5e1", edgecolor=col, lw=1.2))
            ax.add_patch(mpatches.Circle((5.0, 5.15), 0.55, facecolor=AMBER, alpha=0.55, edgecolor=AMBER))
            ax.text(5.0, 5.15, "Trash/\nLid", color=TEXT, fontsize=7.5, ha="center", va="center", fontweight="bold")
            ax.text(5.0, 3.85, "Parallel jaw clamp", color=AMBER, fontsize=7.6, ha="center", fontweight="bold")
        elif kind == "quickchange":
            ax.add_patch(mpatches.Rectangle((3.5, 6.4), 3.0, 0.6, facecolor=TEAL, edgecolor=TEXT, lw=1.2))
            ax.text(5.0, 6.7, "IP67 Lock", color=BG, fontsize=7.4, ha="center", va="center", fontweight="bold")
            ax.annotate("", xy=(5.0, 5.75), xytext=(5.0, 6.35), arrowprops=dict(arrowstyle="<->", color=SKY, lw=1.8))
            for tx, lbl, tc in [(2.1, "WC\nBrush", AMBER), (5.0, "Rotary\nScrub", SKY), (7.9, "Mirror\nWiper", GREEN)]:
                ax.add_patch(mpatches.FancyBboxPatch((tx - 1.15, 4.35), 2.3, 1.15, boxstyle="round,pad=0.06", facecolor=CARD, edgecolor=tc, lw=1.3))
                ax.text(tx, 4.92, lbl, color=TEXT, fontsize=7.3, ha="center", va="center", fontweight="bold")
            ax.text(5.0, 3.85, "Segregated hygienic sockets", color=SKY, fontsize=7.6, ha="center", fontweight="bold")
        elif kind == "hybrid":
            ax.add_patch(mpatches.Rectangle((3.0, 6.3), 4.0, 0.7, facecolor=TEAL, edgecolor=TEXT, lw=1.3))
            ax.text(5.0, 6.65, "IP67 + Fluid Hub", color=BG, fontsize=7.0, ha="center", va="center", fontweight="bold")
            ax.add_patch(mpatches.Rectangle((2.15, 4.9), 0.45, 1.6, facecolor="#cbd5e1", edgecolor=GREEN, lw=1.2))
            ax.add_patch(mpatches.Rectangle((7.40, 4.9), 0.45, 1.6, facecolor="#cbd5e1", edgecolor=GREEN, lw=1.2))
            ax.add_patch(mpatches.Circle((5.0, 5.05), 0.88, facecolor="#1e293b", edgecolor=TEAL, lw=1.6))
            ax.text(5.0, 5.05, "Swap\nBrush", color=TEXT, fontsize=7.5, ha="center", va="center", fontweight="bold")
            ax.text(5.0, 3.85, "Brush swap + 2F utility hook", color=GREEN, fontsize=7.6, ha="center", fontweight="bold")
        elif kind == "turret":
            ax.add_patch(mpatches.FancyBboxPatch((2.4, 5.3), 5.2, 1.65, boxstyle="round,pad=0.08", facecolor="#334155", edgecolor=PURPLE, lw=1.5))
            ax.text(5.0, 6.12, "Fixed Manifold\n(Steam + Chem + Vac)", color=TEXT, fontsize=7.2, ha="center", va="center", fontweight="bold")
            for nx, nl, nc in [(3.2, "Jet", SKY), (5.0, "173°C", RED), (6.8, "Vac", TEAL)]:
                ax.add_patch(mpatches.Polygon([[nx - 0.35, 5.3], [nx + 0.35, 5.3], [nx + 0.2, 4.4], [nx - 0.2, 4.4]], facecolor=nc, alpha=0.85))
                ax.text(nx, 4.15, nl, color=nc, fontsize=7.2, ha="center", fontweight="bold")

        ax.add_patch(mpatches.FancyBboxPatch((0.35, 1.95), 9.3, 1.55, boxstyle="round,pad=0.08", facecolor=CARD, edgecolor=GREEN, lw=1.0))
        ax.text(0.6, 3.32, "PROS", color=GREEN, fontsize=7.5, fontweight="bold", va="top")
        ax.text(0.6, 2.95, sp["pros"], color=TEXT, fontsize=7.1, va="top")

        ax.add_patch(mpatches.FancyBboxPatch((0.35, 0.20), 9.3, 1.55, boxstyle="round,pad=0.08", facecolor=CARD, edgecolor=RED, lw=1.0))
        ax.text(0.6, 1.58, "CONS", color=RED, fontsize=7.5, fontweight="bold", va="top")
        ax.text(0.6, 1.22, sp["cons"], color=MUTED, fontsize=7.1, va="top")

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_arm_kinematics_and_dual_vs_single(out_path: Path) -> None:
    """Diagram 07: 6 Arm Geometries (including Curved Under-Rim) & 1-Arm vs 2-Arm."""
    fig = _init_fig(
        (16, 9.6),
        "Robotic Arm Architectures: Straight, Curved Under-Rim, Pocket Lift & Dual-Arm Systems",
        "Kinematic Trade-Offs for Reaching Under Toilet Rims, Inside 430–460 mm Stalls & Behind Pedestals",
    )
    gs = fig.add_gridspec(2, 3, left=0.03, right=0.97, top=0.87, bottom=0.04, wspace=0.14, hspace=0.18)

    cards = [
        ("1. Straight 6-DOF Cobot Arm (HYTRON / Abluo)", SKY, "straight",
         "Pros: Standard OTS cobot kinematics; strong 3D orientation.\nCons: Elbow/wrist needs clearance above toilet rim; heavy cantilever."),
        ("2. Curved / Gooseneck Under-Rim Arm (Giddel / J-Offset)", TEAL, "curved",
         "Pros: Curved boom wraps cleanly UNDER toilet rim without wrist collision.\nCons: Specialized to bowls; awkward on flat mirrors & counters."),
        ("3. 7-DOF Z-Lift + Pocket Slide + 5-DOF Arm (SH-WR1M)", GREEN, "pocket",
         "Pros: Stows inside 430 mm width; vertical lift reduces J2 torque.\nCons: Pocket roof requires slide-out before upward pitch."),
        ("4. Folding Chassis-Retractable Arm (Saros Z70 OmniGrip)", AMBER, "folding",
         "Pros: Zero external footprint protrusion when retracted (<8 cm body).\nCons: Light payload (~300 g); picking only, cannot scrub toilets."),
        ("5. Dual-Arm Torso (LionsBot T1 / ugo Nova)", PURPLE, "dual",
         "Pros: Arm 1 holds door/toilet lid while Arm 2 scrubs/sprays simultaneously.\nCons: 2× actuator cost, ~100+ kg weight, wider body in tight stalls."),
        ("6. Single-Arm Hybrid vs. Dual-Arm Quantitative Trade-Off", SKY, "chart",
         "Recommendation: Single 7-DOF + Curved Tool Head for India V1;\nDual-Arm only for large enterprise/teleop budgets (V2+)."),
    ]

    for idx, (heading, col, kind, note) in enumerate(cards):
        ax = fig.add_subplot(gs[idx // 3, idx % 3])
        _clean_ax(ax, col)
        ax.set_title(heading, color=col, fontsize=9.8, fontweight="bold", pad=6)

        if kind != "chart":
            ax.plot([0.5, 9.5], [1.9, 1.9], color="#475569", lw=1.4)
            if kind in ("straight", "curved", "pocket"):
                ax.add_patch(mpatches.Polygon([[6.8, 1.9], [8.8, 1.9], [9.1, 4.1], [6.5, 4.1]], facecolor="#334155", edgecolor="#94a3b8", lw=1.4))
                ax.add_patch(mpatches.Rectangle((6.3, 4.05), 2.9, 0.28, facecolor="#cbd5e1", edgecolor="#94a3b8"))
                ax.text(7.8, 2.9, "Toilet\nBowl", color=TEXT, fontsize=7.5, ha="center", va="center")

            if kind == "straight":
                ax.add_patch(mpatches.Rectangle((1.2, 1.9), 2.4, 3.2, facecolor="#1e293b", edgecolor=SKY, lw=1.4))
                ax.plot([2.4, 4.5, 7.1, 7.6], [5.1, 6.7, 5.1, 3.5], color=TEXT, lw=4.5, solid_capstyle="round")
                ax.scatter([2.4, 4.5, 7.1], [5.1, 6.7, 5.1], color=SKY, s=65, zorder=5)
                ax.text(5.2, 7.2, "Straight links arch\nover rim (high elbow)", color=SKY, fontsize=7.6, ha="center")
            elif kind == "curved":
                ax.add_patch(mpatches.Rectangle((5.4, 4.4), 1.4, 1.2, facecolor="#1e293b", edgecolor=TEAL, lw=1.4))
                t = np.linspace(0.0, 1.0, 30)
                cx = 6.1 + 1.8 * np.sin(t * 2.2)
                cy = 4.4 - 1.5 * t + 0.4 * np.sin(t * np.pi)
                ax.plot(cx, cy, color=TEAL, lw=5.0, solid_capstyle="round")
                ax.scatter([7.7], [3.75], color=AMBER, s=90, zorder=6)
                ax.text(2.8, 5.5, "Curved boom reaches\nUNDER overhanging\nporcelain rim cleanly", color=TEAL, fontsize=7.8, ha="center", fontweight="bold")
            elif kind == "pocket":
                ax.add_patch(mpatches.Rectangle((1.2, 1.9), 2.3, 4.2, facecolor="#1e293b", edgecolor=GREEN, lw=1.4))
                ax.plot([2.5, 2.5], [2.4, 5.5], color=GREEN, lw=3.5)
                ax.plot([2.5, 4.0], [4.5, 4.5], color=AMBER, lw=3.5)
                ax.plot([4.0, 5.9, 7.5], [4.5, 5.4, 3.6], color=TEXT, lw=4.2, solid_capstyle="round")
                ax.scatter([4.0, 5.9, 7.5], [4.5, 5.4, 3.6], color=GREEN, s=60, zorder=5)
                ax.text(2.35, 6.45, "Z-Lift + Slide\ninside pocket", color=GREEN, fontsize=7.6, ha="center", fontweight="bold")
            elif kind == "folding":
                ax.add_patch(mpatches.FancyBboxPatch((1.3, 1.9), 4.0, 1.1, boxstyle="round,pad=0.08", facecolor="#1e293b", edgecolor=AMBER, lw=1.5))
                ax.plot([3.8, 4.9, 6.7, 7.2], [2.8, 4.3, 3.8, 2.4], color=TEXT, lw=3.8, solid_capstyle="round")
                ax.add_patch(mpatches.Circle((7.3, 2.15), 0.35, facecolor=AMBER, alpha=0.8))
                ax.text(7.3, 3.0, "300 g\nLitter", color=AMBER, fontsize=7.6, ha="center", fontweight="bold")
                ax.text(3.3, 4.9, "Folds flat inside\nlow-profile base", color=AMBER, fontsize=7.6, ha="center")
            elif kind == "dual":
                ax.add_patch(mpatches.Rectangle((3.5, 1.9), 2.2, 4.6, facecolor="#1e293b", edgecolor=PURPLE, lw=1.5))
                ax.add_patch(mpatches.Circle((4.6, 7.0), 0.55, facecolor="#334155", edgecolor=PURPLE, lw=1.4))
                ax.plot([3.5, 2.0, 1.8], [5.8, 5.0, 3.7], color=SKY, lw=4.0, solid_capstyle="round")
                ax.plot([5.7, 7.2, 7.8], [5.8, 5.2, 3.8], color=TEAL, lw=4.0, solid_capstyle="round")
                ax.text(1.7, 6.2, "Arm 1:\nHold Lid/Door", color=SKY, fontsize=7.5, ha="center", fontweight="bold")
                ax.text(7.7, 6.2, "Arm 2:\nScrub / Spray", color=TEAL, fontsize=7.5, ha="center", fontweight="bold")
        else:
            metrics = ["BOM Cost Savings", "Narrow Stall Fit", "Simple Sealing", "Door/Seat Assist", "Cycle Parallelism"]
            single_scores = [4.5, 4.6, 4.3, 3.2, 3.0]
            dual_scores = [1.8, 2.5, 2.2, 4.9, 4.8]
            y0 = np.linspace(2.6, 8.0, len(metrics))
            for i, (m, s1, s2) in enumerate(zip(metrics, single_scores, dual_scores, strict=True)):
                ax.text(0.4, y0[i] + 0.12, m, color=TEXT, fontsize=7.7, fontweight="bold", va="center")
                ax.barh(y0[i] - 0.12, s1 * 1.05, left=4.0, height=0.28, color=GREEN, alpha=0.9)
                ax.barh(y0[i] - 0.44, s2 * 1.05, left=4.0, height=0.28, color=PURPLE, alpha=0.85)
            ax.add_patch(mpatches.Rectangle((3.4, 8.9), 0.45, 0.3, facecolor=GREEN))
            ax.text(3.98, 9.05, "Single 7-DOF", color=GREEN, fontsize=7.4, va="center", fontweight="bold")
            ax.add_patch(mpatches.Rectangle((6.8, 8.9), 0.45, 0.3, facecolor=PURPLE))
            ax.text(7.38, 9.05, "Dual-Arm", color=PURPLE, fontsize=7.4, va="center", fontweight="bold")

        ax.text(
            5.0,
            0.92,
            note,
            color=MUTED,
            fontsize=7.3,
            ha="center",
            va="center",
            bbox=dict(boxstyle="round,pad=0.28", facecolor=CARD, edgecolor=col, lw=1.0),
        )

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_tanks_body_and_brushes(out_path: Path) -> None:
    """Diagram 08: Visual Schematics for Tanks, Body/Mobility & Brush Variations."""
    fig = _init_fig(
        (16, 8.8),
        "Subsystem Variations Across International Robots: Tanks, Body Drives & Brushes",
        "Visualizing Rigid vs. Bladder Tanks, Mecanum vs. Differential Bases & Cylindrical vs. Disc Scrubbers",
    )
    gs = fig.add_gridspec(1, 3, left=0.025, right=0.975, top=0.86, bottom=0.04, wspace=0.11)

    cols = [
        ("1. Water Tank & Fluid Architectures", SKY),
        ("2. Body Shell & Wheel Drive Topologies", TEAL),
        ("3. Floor & Fixture Brush Mechanisms", AMBER),
    ]
    axes = []
    for i, (title, col) in enumerate(cols):
        ax = fig.add_subplot(gs[0, i])
        _clean_ax(ax, col)
        ax.set_title(title, color=col, fontsize=10.5, fontweight="bold", pad=8)
        axes.append(ax)

    # Helper to draw miniature icon inside right side (x=7.2..9.3) of each card
    def _card(ax: plt.Axes, y_bot: float, c: str, title: str, text: str) -> None:
        ax.add_patch(mpatches.FancyBboxPatch((0.35, y_bot), 9.3, 2.75, boxstyle="round,pad=0.08", facecolor=CARD, edgecolor=c, lw=1.3))
        ax.text(0.6, y_bot + 2.40, title, color=c, fontsize=8.3, fontweight="bold", va="top")
        ax.text(0.6, y_bot + 1.80, text, color=TEXT, fontsize=7.4, va="top")

    # Column 1: Tanks + schematic icons
    ax1 = axes[0]
    _card(ax1, 6.85, SKY, "A. Twin Rigid HDPE Tanks (SH-WR1M / R3)",
          "10–25 L clean + 12–28 L dirty.\n+ Local rotomolding; acid-proof.\n- Unused void as clean empties.")
    ax1.add_patch(mpatches.Rectangle((7.3, 7.1), 0.9, 1.5, facecolor=SKY, alpha=0.5, edgecolor=SKY, lw=1.2))
    ax1.add_patch(mpatches.Rectangle((8.4, 7.1), 0.9, 1.5, facecolor="#475569", alpha=0.8, edgecolor=MUTED, lw=1.2))
    ax1.text(7.75, 7.85, "Clean", color=TEXT, fontsize=6.5, ha="center", va="center")
    ax1.text(8.85, 7.85, "Dirty", color=TEXT, fontsize=6.5, ha="center", va="center")

    _card(ax1, 3.65, TEAL, "B. Flexible Internal Bladder (Shared Shell)",
          "TPU liner expands as clean drains.\n+ Saves ~35% volume in 430 mm.\n- Hair sludge traps; hard to wash.")
    ax1.add_patch(mpatches.Rectangle((7.3, 3.9), 2.0, 1.5, facecolor="#1e293b", edgecolor=TEAL, lw=1.3))
    ax1.add_patch(mpatches.Ellipse((8.0, 4.65), 1.1, 1.15, facecolor=SKY, alpha=0.45, edgecolor=SKY))
    ax1.add_patch(mpatches.Ellipse((8.65, 4.65), 0.85, 0.9, facecolor=AMBER, alpha=0.45, edgecolor=AMBER))
    ax1.text(8.3, 4.1, "Shared", color=TEXT, fontsize=6.4, ha="center")

    _card(ax1, 0.45, AMBER, "C. EO/HOCl Cell + 173°C Boiler (HYTRON/Abluo)",
          "On-demand sanitizer / flash steam.\n+ Fewer chemical tank refills.\n- Scales fast in India hard water.")
    ax1.add_patch(mpatches.FancyBboxPatch((7.35, 0.85), 1.9, 1.1, boxstyle="round,pad=0.05", facecolor="#334155", edgecolor=AMBER))
    ax1.plot([7.7, 7.7], [1.0, 1.8], color=SKY, lw=2.0)
    ax1.plot([8.3, 8.3], [1.0, 1.8], color=RED, lw=2.0)
    ax1.plot([8.9, 8.9], [1.0, 1.8], color=SKY, lw=2.0)
    ax1.text(8.3, 0.68, "Ti Electrodes", color=AMBER, fontsize=6.2, ha="center")

    # Column 2: Body & Mobility + schematic icons
    ax2 = axes[1]
    _card(ax2, 6.85, PURPLE, "A. 4-Wheel Mecanum (HYTRON / ugo Nova)",
          "400–460 mm crabs sideways.\n+ Lateral shift beside bowls.\n- Omni rollers slip on soapy steps.")
    ax2.add_patch(mpatches.Rectangle((7.5, 7.2), 1.5, 1.3, facecolor="#1e293b", edgecolor=PURPLE))
    for rx, ry in [(7.3, 8.2), (9.1, 8.2), (7.3, 7.3), (9.1, 7.3)]:
        ax2.add_patch(mpatches.Rectangle((rx - 0.12, ry - 0.2), 0.24, 0.4, facecolor=PURPLE))
    ax2.annotate("", xy=(9.4, 7.85), xytext=(7.1, 7.85), arrowprops=dict(arrowstyle="<->", color=PURPLE, lw=1.2))

    _card(ax2, 3.65, GREEN, "B. Mid-Axle Diff Drive + 4 Castors (SH-WR1M)",
          "Rubber tires + 4 castors (430 mm).\n+ Grips 20 mm wet steps under load.\n- Needs 450+ mm turn clearance.")
    ax2.add_patch(mpatches.Rectangle((7.5, 4.0), 1.5, 1.3, facecolor="#1e293b", edgecolor=GREEN))
    ax2.add_patch(mpatches.Rectangle((7.25, 4.45), 0.25, 0.45, facecolor=GREEN))
    ax2.add_patch(mpatches.Rectangle((9.0, 4.45), 0.25, 0.45, facecolor=GREEN))
    for cx, cy in [(7.6, 4.1), (8.9, 4.1), (7.6, 5.15), (8.9, 5.15)]:
        ax2.add_patch(mpatches.Circle((cx, cy), 0.1, facecolor=SKY))

    _card(ax2, 0.45, SKY, "C. Sealed Wet/Dry Split Monocoque",
          "Compute attic sealed above tanks.\n+ Protects Jetson/PIB1 from spray.\n- Needs drag-chains for lower deck.")
    ax2.add_patch(mpatches.Rectangle((7.4, 0.75), 1.8, 1.45, facecolor="#1e293b", edgecolor=SKY))
    ax2.add_patch(mpatches.Rectangle((7.5, 1.65), 1.6, 0.45, facecolor=AMBER, alpha=0.55))
    ax2.add_patch(mpatches.Rectangle((7.5, 0.85), 1.6, 0.65, facecolor=TEAL, alpha=0.45))
    ax2.text(8.3, 1.87, "Dry CPU", color=TEXT, fontsize=6.2, ha="center", va="center")
    ax2.text(8.3, 1.18, "Wet Bay", color=TEXT, fontsize=6.2, ha="center", va="center")

    # Column 3: Brushes + schematic icons
    ax3 = axes[2]
    _card(ax3, 6.85, GREEN, "A. Cylindrical Roller + Hair Hopper (KIRA/CC1)",
          "Ø100 mm @ 1,400 RPM (80–100 g/cm²).\n+ 60% shorter; traps hair/tissue.\n+ Zero rear squeegee streaks.")
    ax3.add_patch(mpatches.Circle((7.7, 7.65), 0.45, facecolor=GREEN, alpha=0.75, edgecolor=TEXT))
    ax3.add_patch(mpatches.Polygon([[8.35, 7.25], [9.2, 7.25], [9.05, 8.0], [8.5, 8.0]], facecolor=AMBER, alpha=0.75))
    ax3.annotate("", xy=(8.6, 7.95), xytext=(7.8, 8.05), arrowprops=dict(arrowstyle="->", color=AMBER, lw=1.4))
    ax3.text(8.78, 7.02, "Hopper", color=AMBER, fontsize=6.2, ha="center")

    _card(ax3, 3.65, RED, "B. Flat Ø300 mm Rotary Disc (SH-WR1M V1)",
          "Flat spinning pad under chassis.\n+ Simple drive; strong spot scrub.\n- Pushes hair into rear squeegee.")
    ax3.add_patch(mpatches.Rectangle((7.3, 4.35), 1.7, 0.25, facecolor=RED, alpha=0.85, edgecolor=TEXT))
    ax3.add_patch(mpatches.Rectangle((8.0, 4.60), 0.3, 0.55, facecolor="#94a3b8"))
    ax3.plot([9.2, 9.2], [4.1, 4.9], color=AMBER, lw=2.5)
    ax3.text(8.15, 4.05, "Hair → Squeegee", color=RED, fontsize=6.2, ha="center")

    _card(ax3, 0.45, AMBER, "C. Silicone Bowl Brush & Curved V-Squeegee",
          "Profiled J-brush + 450 mm squeegee.\n+ Silicone resists HCl & sheds soil.\n- Edge brushes tuck <430 mm for doors.")
    ax3.add_patch(mpatches.Arc((8.1, 1.35), 1.6, 0.9, theta1=15, theta2=165, color=SKY, lw=3.0))
    ax3.text(8.1, 1.05, "V-Squeegee", color=SKY, fontsize=6.3, ha="center")
    ax3.add_patch(mpatches.Circle((8.9, 1.75), 0.32, facecolor=AMBER, alpha=0.75, edgecolor=TEXT))

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_india_feasibility_and_sourcing(out_path: Path) -> None:
    """Diagram 09: Indian Washroom Challenges & Local vs Import Component Sourcing."""
    fig = _init_fig(
        (16.5, 8.6),
        "India Deployment Reality Check & Hardware Supply-Chain Possibilities",
        "Adapting International Washroom Robotics to Indian Fixtures (NBC 2016), Hard Water (TDS), Acids & Local Sourcing",
    )
    # Give wide wspace between left cards and right bar chart y-tick labels
    gs = fig.add_gridspec(1, 2, left=0.02, right=0.98, top=0.85, bottom=0.09, width_ratios=[0.95, 1.05], wspace=0.44)

    ax_l = fig.add_subplot(gs[0, 0])
    _clean_ax(ax_l, AMBER)
    ax_l.set_title("Indian Washroom Constraints vs. Western Robots", color=AMBER, fontsize=10.8, fontweight="bold", pad=8)

    challenges = [
        (8.35, RED, "1. Mixed EWC + Indian Squat Pans (Orissa Pans)",
         "NBC 2016 stalls (900×1200 mm) mix EWCs with floor-level squat pans.\nImpact: Arm must reach Z=0–150 mm; floor drains flood wheels."),
        (6.48, AMBER, "2. Hanging Health Faucets (Jet Spray Hoses)",
         "Flexible bidet hoses hang beside EWCs across Indian washrooms.\nImpact: Major snag hazard for arms; CV hose detection required."),
        (4.62, SKY, "3. Wet Flooded Floors & 15–25 mm Granite Steps",
         "Indian restrooms are wet-washed; doorways have raised stone strips.\nImpact: Mecanum wheels slip; rubber diff drive + 25 mm lift required."),
        (2.76, TEAL, "4. High TDS Hard Water (300–800+ ppm Ca/Mg)",
         "Groundwater rapidly coats titanium EO/HOCl cells & steam boilers.\nImpact: Auto-dock MUST use RO/softener + reverse-polarity cell."),
        (0.90, PURPLE, "5. Harsh Acidic Cleaners (HCl / Hypochlorite)",
         "Common Indian cleaners attack bare 6061 aluminum & NBR seals.\nImpact: Mandate SS316 fasteners, HDPE tanks, Viton/EPDM & silicone."),
    ]
    for y, c, t, desc in challenges:
        ax_l.add_patch(mpatches.FancyBboxPatch((0.32, y - 0.65), 9.36, 1.48, boxstyle="round,pad=0.1", facecolor=CARD, edgecolor=c, lw=1.3))
        ax_l.text(0.55, y + 0.55, t, color=c, fontsize=8.5, fontweight="bold")
        ax_l.text(0.55, y - 0.14, desc, color=TEXT, fontsize=7.5, va="center")

    ax_r = fig.add_subplot(gs[0, 1])
    ax_r.set_facecolor(PANEL)
    for sp in ax_r.spines.values():
        sp.set_edgecolor(GREEN)
        sp.set_linewidth(1.4)

    items = [
        ("Rotomolded HDPE Tanks", 95, "India Local (Pune/GJ/BLR)"),
        ("CNC 6061 + SS316 Frame", 95, "India Local Fabrication"),
        ("24V/48V LiFePO4 + BMS", 90, "India Assembly (Imp. Cells)"),
        ("6-Layer PCBA (PIB1) + Loom", 90, "India EMS / Harness"),
        ("Linear Rails + Ball Screws", 85, "India Stockists (Hiwin/THK)"),
        ("Diaphragm Pumps & Valves", 85, "India Industrial OEMs"),
        ("Brush Molding & Squeegees", 95, "India Local Brush OEMs"),
        ("Jetson, LiDAR, Gemini RGB-D", 75, "India Distributors (Imp. SKU)"),
        ("IP67 Quick Wrist Coupler", 40, "Custom CNC + FOUK/Weipu"),
        ("Damiao QDD (DM-J8009P)", 15, "Direct Import (China)"),
        ("6-Axis F/T + Vac Turbine", 25, "Import / Specialized OEM"),
        ("Anti-Scale EO/HOCl + RO", 50, "India RO + Imported Cell"),
    ]
    y_pos = np.arange(len(items))
    scores = [it[1] for it in items]
    colors = [GREEN if s >= 75 else (AMBER if s >= 40 else RED) for s in scores]

    ax_r.barh(y_pos, scores, color=colors, alpha=0.88, height=0.64)
    for i, (_, sc, note) in enumerate(items):
        ax_r.text(sc + 1.8, i, f"{sc}% ({note})", va="center", color=TEXT, fontsize=7.4, fontweight="bold")

    ax_r.set_yticks(y_pos)
    ax_r.set_yticklabels([it[0] for it in items], color=TEXT, fontsize=8.1, fontweight="bold")
    ax_r.set_xlabel("Current India Sourcing / Manufacturing Feasibility (%)", color=TEXT, fontsize=9.5)
    ax_r.set_title("Subsystem Sourcing: India Local vs. Import Requirement", color=GREEN, fontsize=10.8, fontweight="bold", pad=8)
    ax_r.set_xlim(0, 172)
    ax_r.grid(True, axis="x", color="#1e293b", ls="--", lw=0.7)
    ax_r.tick_params(colors=MUTED)

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate global benchmark & India feasibility diagrams.")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=REPO_ROOT / "docs" / "reports" / "images",
        help="Output directory for generated PNG diagrams.",
    )
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    build_hands_and_end_effectors(args.out_dir / "06_hands_and_end_effectors.png")
    build_arm_kinematics_and_dual_vs_single(args.out_dir / "07_arm_kinematics_and_dual_vs_single.png")
    build_tanks_body_and_brushes(args.out_dir / "08_tanks_body_and_brushes.png")
    build_india_feasibility_and_sourcing(args.out_dir / "09_india_feasibility_and_sourcing.png")
    print(f"Generated 4 benchmark schematic figures in {args.out_dir}")


if __name__ == "__main__":
    main()
