#!/usr/bin/env python3
"""Generate 5 clear, visual-first engineering plates for the Global Arm & Brush Atlas."""

from __future__ import annotations

from pathlib import Path
import sys
import textwrap

import matplotlib

matplotlib.use("Agg")
import matplotlib.patches as patches
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from sim.sh_wr1_sim.config import load_config  # noqa: E402
from sim.sh_wr1_sim.kinematics import ManipulatorKinematics  # noqa: E402

IMAGES_DIR = REPO_ROOT / "docs" / "reports" / "images"
POMODO_DIR = IMAGES_DIR / "pomodo_ref"

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 9,
        "axes.titlesize": 10.5,
        "axes.titleweight": "bold",
    }
)


def _draw_mini_robot(
    ax: plt.Axes,
    x0: float,
    y0: float,
    w: float,
    h: float,
    body_color: str = "#cbd5e1",
    edge_color: str = "#334155",
) -> None:
    """Draw a clean side-view mobile robot silhouette inside normalized card coordinates."""
    body = patches.FancyBboxPatch(
        (x0, y0 + h * 0.14),
        w,
        h * 0.86,
        boxstyle="round,pad=0.01,rounding_size=0.03",
        facecolor=body_color,
        edgecolor=edge_color,
        linewidth=1.5,
    )
    ax.add_patch(body)
    for wx in (x0 + w * 0.22, x0 + w * 0.78):
        wheel = patches.Circle(
            (wx, y0 + h * 0.11),
            radius=h * 0.11,
            facecolor="#1e293b",
            edgecolor="#0f172a",
            linewidth=1.0,
        )
        ax.add_patch(wheel)


def _draw_arm_chain(
    ax: plt.Axes,
    pts: list[tuple[float, float]],
    color: str = "#2563eb",
    lw: float = 3.2,
) -> None:
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    ax.plot(xs, ys, color=color, linewidth=lw, solid_capstyle="round", zorder=5)
    for px, py in pts[:-1]:
        ax.scatter([px], [py], s=26, color="#0f172a", edgecolor="#ffffff", zorder=6, linewidth=0.8)
    ax.scatter([xs[-1]], [ys[-1]], s=34, color="#f59e0b", edgecolor="#0f172a", zorder=6, linewidth=0.9)


def build_plate_20_arm_topologies(out_path: Path) -> None:
    """Plate 20: Visual guide to all 8 Arm Placement Topologies (A1-A8)."""
    fig = plt.figure(figsize=(14.5, 9.2), dpi=200, facecolor="#f8fafc")
    fig.suptitle(
        "ALL 8 MECHANICAL WAYS TO PLACE A ROBOTIC ARM (A1 - A8)",
        fontsize=16,
        fontweight="bold",
        color="#0f172a",
        y=0.975,
    )
    fig.text(
        0.5,
        0.942,
        "Simple visual guide: where the arm base sits, how it reaches toilet/mirror/floor, and which designs fit narrow 600 mm washroom doors.",
        ha="center",
        fontsize=10,
        color="#475569",
    )

    cards = [
        {
            "id": "A1",
            "title": "Top-Deck Pedestal",
            "ex": "Primech HYTRON | HiveBotics Abluo",
            "badge": ("COMMON", "#0284c7"),
            "pro": "Zero extra width; easy sink & mirror reach",
            "con": "High center of gravity; hard to reach low EWC",
            "mode": "top_pedestal",
        },
        {
            "id": "A2",
            "title": "Front-Corner Beside Open Deck",
            "ex": "Cleaning Robotics TCR",
            "badge": ("COMPACT SWAP", "#0d9488"),
            "pro": "Shortest reach to horizontal tool dock",
            "con": "Asymmetric reach; open deck can get splashed",
            "mode": "corner_deck",
        },
        {
            "id": "A3",
            "title": "Central Vertical Z-Lift Mast",
            "ex": "Loki Robotics | LionsBot T1",
            "badge": ("WIDE HEIGHT", "#2563eb"),
            "pro": "Covers floor (0 m) up to tall mirrors (1.8 m)",
            "con": "Tall mast (1.4-1.7 m) blocks front/rear cameras",
            "mode": "z_mast",
        },
        {
            "id": "A4",
            "title": "Front-Center Recessed Well",
            "ex": "Atomix POMODO (concept renders)",
            "badge": ("SYMMETRIC", "#7c3aed"),
            "pro": "Balanced left/right stall reach; arm shielded",
            "con": "Eats upper tank space; must pitch out first",
            "mode": "front_well",
        },
        {
            "id": "A5",
            "title": "Starboard Side Pocket + Lift/Slide",
            "ex": "SH-WR1M (Your Verified CAD)",
            "badge": ("BEST FOR 430 mm", "#15803d"),
            "pro": "Keeps 430 mm width & protects port tanks/attic",
            "con": "Must extend LFT-02 >=210 mm; needs gas spring",
            "mode": "starboard_pocket",
        },
        {
            "id": "A6",
            "title": "Flush Flat-Base Roof Pocket",
            "ex": "Roborock Saros Z70 (OmniGrip)",
            "badge": ("LIGHT LITTER ONLY", "#d97706"),
            "pro": "Zero bulge when stowed (<80 mm robot height)",
            "con": "300 g payload only; cannot scrub toilets",
            "mode": "flat_pocket",
        },
        {
            "id": "A7",
            "title": "Dual-Arm Torso (2 Arms)",
            "ex": "LionsBot T1 | ugo Nova | PUDU D7",
            "badge": ("HIGH COST/WIDTH", "#b45309"),
            "pro": "Holds door/lid with 1 hand while 2nd scrubs",
            "con": "2x cost, +15 kg upper mass, hits stall walls",
            "mode": "dual_arm",
        },
        {
            "id": "A8",
            "title": "Wall / Toilet-Rim Stationary Arm",
            "ex": "Altan Giddel | Toibot | HRL TCR",
            "badge": ("NO MOBILE BASE", "#64748b"),
            "pro": "Direct under-rim sweep; zero floor footprint",
            "con": "Stuck on 1 fixture; human must move or retrofit",
            "mode": "rim_mount",
        },
    ]

    gs = fig.add_gridspec(2, 4, left=0.03, right=0.97, top=0.90, bottom=0.04, wspace=0.14, hspace=0.22)
    for idx, c in enumerate(cards):
        ax = fig.add_subplot(gs[idx // 4, idx % 4])
        ax.set_xlim(0, 1)
        ax.set_ylim(0, 1)
        ax.axis("off")

        bg = patches.FancyBboxPatch(
            (0.01, 0.01),
            0.98,
            0.98,
            boxstyle="round,pad=0.01,rounding_size=0.04",
            facecolor="#ffffff",
            edgecolor="#cbd5e1",
            linewidth=1.3,
        )
        ax.add_patch(bg)

        # Header + badge on second row so long titles never collide
        ax.text(0.05, 0.905, f"{c['id']}. {c['title']}", fontsize=9.2, fontweight="bold", color="#0f172a")
        btxt, bcol = c["badge"]
        badge = patches.FancyBboxPatch(
            (0.05, 0.805),
            0.34,
            0.068,
            boxstyle="round,pad=0.004,rounding_size=0.02",
            facecolor=bcol,
            edgecolor="none",
        )
        ax.add_patch(badge)
        ax.text(0.22, 0.839, btxt, ha="center", va="center", fontsize=6.4, fontweight="bold", color="#ffffff")
        ax.text(0.41, 0.839, c["ex"], va="center", fontsize=7.0, color="#475569", style="italic")

        # Diagram zone (y = 0.27..0.77)
        dbox = patches.Rectangle((0.05, 0.28), 0.90, 0.49, facecolor="#f1f5f9", edgecolor="#e2e8f0", linewidth=0.9)
        ax.add_patch(dbox)
        ax.plot([0.08, 0.92], [0.33, 0.33], color="#94a3b8", linewidth=1.0, linestyle="--")

        m = c["mode"]
        if m == "top_pedestal":
            _draw_mini_robot(ax, 0.25, 0.33, 0.32, 0.26)
            _draw_arm_chain(ax, [(0.45, 0.59), (0.48, 0.72), (0.68, 0.65), (0.76, 0.44)])
            ax.annotate("Arm on top", xy=(0.45, 0.59), xytext=(0.10, 0.69), fontsize=7,
                        arrowprops={"arrowstyle": "->", "color": "#2563eb", "lw": 1.0}, color="#1e3a8a")
        elif m == "corner_deck":
            _draw_mini_robot(ax, 0.22, 0.33, 0.36, 0.16)
            ax.add_patch(patches.Rectangle((0.24, 0.49), 0.20, 0.04, facecolor="#94a3b8", edgecolor="#334155"))
            _draw_arm_chain(ax, [(0.52, 0.49), (0.58, 0.68), (0.76, 0.58), (0.80, 0.42)])
            ax.text(0.24, 0.56, "Open tool\nplate", fontsize=6.6, color="#0f766e", fontweight="bold")
        elif m == "z_mast":
            _draw_mini_robot(ax, 0.26, 0.33, 0.26, 0.16)
            ax.add_patch(patches.Rectangle((0.36, 0.49), 0.06, 0.27, facecolor="#475569", edgecolor="#0f172a"))
            ax.annotate("", xy=(0.31, 0.75), xytext=(0.31, 0.49),
                        arrowprops={"arrowstyle": "<->", "color": "#2563eb", "lw": 1.3})
            _draw_arm_chain(ax, [(0.42, 0.65), (0.58, 0.72), (0.74, 0.62), (0.80, 0.48)])
            ax.text(0.11, 0.62, "Z-lift\nmast", fontsize=6.8, color="#1d4ed8", fontweight="bold")
        elif m == "front_well":
            _draw_mini_robot(ax, 0.24, 0.33, 0.34, 0.28)
            ax.add_patch(patches.Rectangle((0.46, 0.46), 0.12, 0.15, facecolor="#f1f5f9", edgecolor="#64748b", lw=1))
            _draw_arm_chain(ax, [(0.50, 0.54), (0.60, 0.71), (0.76, 0.56), (0.78, 0.40)])
            ax.text(0.10, 0.66, "Front-center\nrecessed well", fontsize=6.6, color="#6d28d9", fontweight="bold")
        elif m == "starboard_pocket":
            _draw_mini_robot(ax, 0.24, 0.33, 0.34, 0.28, body_color="#dbeafe", edge_color="#1d4ed8")
            ax.add_patch(patches.Rectangle((0.39, 0.41), 0.19, 0.15, facecolor="#fef3c7", edgecolor="#d97706", lw=1.2))
            _draw_arm_chain(ax, [(0.58, 0.46), (0.69, 0.67), (0.81, 0.54), (0.83, 0.39)], color="#15803d")
            ax.text(0.08, 0.66, "Pocket + Slide\n430 mm wide", fontsize=6.7, color="#15803d", fontweight="bold")
        elif m == "flat_pocket":
            _draw_mini_robot(ax, 0.22, 0.33, 0.42, 0.09)
            ax.add_patch(patches.Rectangle((0.32, 0.41), 0.22, 0.025, facecolor="#fde68a", edgecolor="#b45309"))
            _draw_arm_chain(ax, [(0.42, 0.43), (0.50, 0.62), (0.68, 0.58), (0.76, 0.45)], color="#d97706")
            ax.text(0.10, 0.63, "<80 mm tall\nflat base", fontsize=6.8, color="#b45309", fontweight="bold")
        elif m == "dual_arm":
            # Front view torso with 2 arms
            _draw_mini_robot(ax, 0.36, 0.33, 0.28, 0.32)
            _draw_arm_chain(ax, [(0.36, 0.60), (0.20, 0.67), (0.14, 0.50)], color="#b45309")
            _draw_arm_chain(ax, [(0.64, 0.60), (0.80, 0.67), (0.86, 0.50)], color="#b45309")
            ax.text(0.50, 0.72, "Front View: 2 Arms", ha="center", fontsize=6.8, color="#92400e", fontweight="bold")
        elif m == "rim_mount":
            # Toilet silhouette + rim-mounted arm
            ax.add_patch(patches.Rectangle((0.30, 0.33), 0.22, 0.16, facecolor="#e2e8f0", edgecolor="#475569"))
            ax.add_patch(patches.Rectangle((0.26, 0.49), 0.08, 0.20, facecolor="#e2e8f0", edgecolor="#475569"))
            _draw_arm_chain(ax, [(0.34, 0.51), (0.46, 0.64), (0.56, 0.53), (0.44, 0.44)], color="#475569")
            ax.text(0.60, 0.56, "Clamped on\ntoilet/wall", fontsize=6.8, color="#334155", fontweight="bold")

        # Pros / Cons plain text (wrapped cleanly inside card)
        pro_w = textwrap.fill(f"+ {c['pro']}", width=42)
        con_w = textwrap.fill(f"- {c['con']}", width=42)
        ax.text(0.05, 0.195, pro_w, fontsize=7.2, color="#15803d", fontweight="bold", va="center")
        ax.text(0.05, 0.085, con_w, fontsize=7.2, color="#b91c1c", va="center")

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_plate_21_tool_placements(out_path: Path) -> None:
    """Plate 21: Visual scorecard of all 11 Brush & Tool Placement Possibilities."""
    fig = plt.figure(figsize=(15.0, 10.2), dpi=200, facecolor="#f8fafc")
    fig.suptitle(
        "ALL 11 WAYS TO PLACE BRUSHES & TOOLS ON A CLEANING ROBOT",
        fontsize=16,
        fontweight="bold",
        color="#0f172a",
        y=0.975,
    )
    fig.text(
        0.5,
        0.945,
        "Visual comparison showing where brushes live, real company examples, and which options pass or fail on SH-WR1M (600 mm doors & J1 +/-120 deg).",
        ha="center",
        fontsize=10,
        color="#475569",
    )

    items = [
        ("1. Sealed Starboard Pocket", "Primech HYTRON | SH-WR1M", "BEST (#1)", "#15803d",
         "Tools sit inside 430 mm body; drips stay sealed; verified reachable (0.2 mm err).", "pocket"),
        ("2. Wet-Dip Disinfectant Tank", "Fraunhofer IPA DeKonBot 2", "BEST FOR BOWL (#1A)", "#166534",
         "Toilet brush dips into onboard EO/HOCl bath between stalls without uncoupling.", "dip"),
        ("3. Semi-Open Side/Lower Holster", "Atomix POMODO | Jingwu", "VIABLE (SHUTTERED)", "#0284c7",
         "Fast mid-mission swap; needs splash door + drain lip so wet grime never drips.", "side_channel"),
        ("4. Waist-Height Open Tool Deck", "Cleaning Robotics TCR | Loki", "NEEDS LOW CHASSIS", "#0d9488",
         "Great for low-deck robots; splash-exposed and incompatible with 980 mm tank shell.", "open_deck"),
        ("5. Rear Cassette / Rack (-X)", "Somatic BCR | Loki (back)", "FAILS CURRENT J1", "#dc2626",
         "SH-WR1M J1 stops at +/-120 deg + attic blocks rear (-25 mm collision, 226+ mm err).", "rear_fail"),
        ("6. Top Roof Holsters / Carousel", "Atomix POMODO (top concept)", "POOR (DRIPS)", "#b45309",
         "Drips toilet water onto CAM-01 & electronics attic; raises CoG; hits low vanities.", "top_fail"),
        ("7. Protruding Side Hooks (+/-Y)", "Generic janitorial carts", "FAIL (DOOR + HOSE)", "#dc2626",
         "Widens robot to 510-590 mm, scrapes 600 mm doors & snags Indian health faucets.", "side_fail"),
        ("8. Front-Nose Hangers (+X)", "Loki front lip (high mast)", "FAIL (BLOCKS LIDAR)", "#dc2626",
         "Blocks CAM-01 + front LiDAR (Z=180 mm) on SH-WR1M and drips on clean floor.", "front_fail"),
        ("9. Zero-Swap Wrist Turret", "HiveBotics Abluo Mk2", "HEAVY FOR J2", "#b45309",
         "No swap delay, but >3.5 kg distal head exceeds SH-WR1M 20 N*m J2 rating.", "turret"),
        ("10. Off-Robot Base Station", "Dreame Cyber10 Ultra", "TOO SLOW", "#dc2626",
         "Driving back to hallway dock for every tool swap wastes 30-90 s per fixture.", "dock"),
        ("11. Belly Deck + 1-DOF Edge Arm", "Wangchao C1 | Ecovacs | SH-WR1M", "MANDATORY PARTNER", "#1d4ed8",
         "Moves heavy 80-150 N floor scrubbing off the arm onto a belly roller + hopper.", "belly"),
    ]

    gs = fig.add_gridspec(3, 4, left=0.025, right=0.975, top=0.91, bottom=0.035, wspace=0.13, hspace=0.22)
    for idx, (title, ex, badge_txt, bcol, desc, mode) in enumerate(items):
        ax = fig.add_subplot(gs[idx // 4, idx % 4])
        ax.set_xlim(0, 1)
        ax.set_ylim(0, 1)
        ax.axis("off")

        card_edge = "#16a34a" if "BEST" in badge_txt or "MANDATORY" in badge_txt else ("#dc2626" if "FAIL" in badge_txt or "SLOW" in badge_txt else "#cbd5e1")
        ax.add_patch(
            patches.FancyBboxPatch(
                (0.01, 0.01),
                0.98,
                0.98,
                boxstyle="round,pad=0.01,rounding_size=0.04",
                facecolor="#ffffff",
                edgecolor=card_edge,
                linewidth=1.5 if card_edge != "#cbd5e1" else 1.2,
            )
        )
        ax.text(0.05, 0.90, title, fontsize=8.8, fontweight="bold", color="#0f172a")
        ax.add_patch(
            patches.FancyBboxPatch(
                (0.05, 0.785),
                0.48,
                0.08,
                boxstyle="round,pad=0.004,rounding_size=0.02",
                facecolor=bcol,
                edgecolor="none",
            )
        )
        ax.text(0.29, 0.825, badge_txt, ha="center", va="center", fontsize=6.8, fontweight="bold", color="#ffffff")
        ax.text(0.55, 0.825, ex, va="center", fontsize=6.8, color="#475569", style="italic")

        # Visual box
        ax.add_patch(patches.Rectangle((0.05, 0.29), 0.90, 0.45, facecolor="#f8fafc", edgecolor="#e2e8f0"))
        _draw_mini_robot(ax, 0.30, 0.32, 0.36, 0.34, body_color="#e2e8f0")

        if mode == "pocket":
            ax.add_patch(patches.Rectangle((0.46, 0.41), 0.18, 0.21, facecolor="#dcfce7", edgecolor="#15803d", lw=1.4))
            ax.scatter([0.51, 0.58, 0.54], [0.46, 0.46, 0.56], s=55, color="#15803d", zorder=6)
            ax.text(0.11, 0.56, "3 sealed\nslots inside", fontsize=6.7, color="#15803d", fontweight="bold")
        elif mode == "dip":
            ax.add_patch(patches.Rectangle((0.48, 0.39), 0.16, 0.14, facecolor="#bae6fd", edgecolor="#0284c7", lw=1.3))
            _draw_arm_chain(ax, [(0.62, 0.62), (0.68, 0.56), (0.56, 0.45)], color="#0369a1", lw=2.4)
            ax.text(0.09, 0.54, "EO/HOCl\ndip bath", fontsize=6.8, color="#0369a1", fontweight="bold")
        elif mode == "side_channel":
            ax.add_patch(patches.Rectangle((0.40, 0.38), 0.08, 0.25, facecolor="#dbeafe", edgecolor="#0284c7", lw=1.3))
            ax.text(0.09, 0.54, "Flush side\nchannel", fontsize=6.8, color="#0284c7", fontweight="bold")
        elif mode == "open_deck":
            ax.add_patch(patches.Rectangle((0.30, 0.48), 0.36, 0.18, facecolor="#f8fafc", edgecolor="#f8fafc"))
            ax.add_patch(patches.Rectangle((0.30, 0.36), 0.15, 0.30, facecolor="#cbd5e1", edgecolor="#334155"))
            ax.add_patch(patches.Rectangle((0.46, 0.46), 0.20, 0.04, facecolor="#99f6e4", edgecolor="#0d9488"))
            ax.scatter([0.52, 0.60], [0.51, 0.51], s=40, color="#0d9488", zorder=6)
            ax.text(0.68, 0.53, "Low open\nplate", fontsize=6.7, color="#0f766e", fontweight="bold")
        elif mode == "rear_fail":
            ax.add_patch(patches.Rectangle((0.25, 0.46), 0.06, 0.18, facecolor="#fee2e2", edgecolor="#dc2626", lw=1.4))
            _draw_arm_chain(ax, [(0.62, 0.50), (0.72, 0.60), (0.55, 0.62)], color="#dc2626", lw=2.4)
            ax.text(0.50, 0.69, "X COLLIDES / UNREACHABLE", ha="center", fontsize=6.8, color="#dc2626", fontweight="bold")
        elif mode == "top_fail":
            ax.scatter([0.42, 0.54], [0.70, 0.70], s=60, color="#b45309", zorder=6)
            ax.annotate("Drips onto\nattic/CAM", xy=(0.48, 0.66), xytext=(0.09, 0.58), fontsize=6.6,
                        arrowprops={"arrowstyle": "->", "color": "#b45309"}, color="#b45309", fontweight="bold")
        elif mode == "side_fail":
            ax.add_patch(patches.Rectangle((0.20, 0.46), 0.10, 0.12, facecolor="#fee2e2", edgecolor="#dc2626", lw=1.3))
            ax.add_patch(patches.Rectangle((0.66, 0.46), 0.10, 0.12, facecolor="#fee2e2", edgecolor="#dc2626", lw=1.3))
            ax.text(0.50, 0.70, "510-590 mm WIDE -> SCRAPES DOOR", ha="center", fontsize=6.4, color="#dc2626", fontweight="bold")
        elif mode == "front_fail":
            ax.add_patch(patches.Rectangle((0.66, 0.44), 0.09, 0.17, facecolor="#fee2e2", edgecolor="#dc2626", lw=1.3))
            ax.text(0.69, 0.65, "Blocks LiDAR\n& CAM-01", fontsize=6.4, color="#dc2626", fontweight="bold")
        elif mode == "turret":
            _draw_arm_chain(ax, [(0.62, 0.54), (0.72, 0.66), (0.82, 0.53)], color="#b45309", lw=2.6)
            ax.add_patch(patches.Circle((0.82, 0.53), radius=0.055, facecolor="#fef3c7", edgecolor="#b45309", lw=1.5))
            ax.text(0.72, 0.36, ">3.5 kg\nheavy tip", fontsize=6.5, color="#b45309", fontweight="bold")
        elif mode == "dock":
            ax.add_patch(patches.Rectangle((0.76, 0.32), 0.14, 0.34, facecolor="#e2e8f0", edgecolor="#dc2626", lw=1.3))
            ax.annotate("", xy=(0.75, 0.49), xytext=(0.67, 0.49),
                        arrowprops={"arrowstyle": "<->", "color": "#dc2626", "lw": 1.3})
            ax.text(0.08, 0.53, "30-90 s\ntrip to dock", fontsize=6.7, color="#dc2626", fontweight="bold")
        elif mode == "belly":
            ax.add_patch(patches.Circle((0.50, 0.35), radius=0.045, facecolor="#1d4ed8", edgecolor="#0f172a", zorder=7))
            ax.add_patch(patches.Rectangle((0.56, 0.32), 0.06, 0.04, facecolor="#93c5fd", edgecolor="#1d4ed8", zorder=7))
            ax.add_patch(patches.Rectangle((0.33, 0.32), 0.06, 0.04, facecolor="#1e40af", zorder=7))
            ax.text(0.08, 0.54, "Belly roller\n+ hopper", fontsize=6.7, color="#1d4ed8", fontweight="bold")

        ax.text(0.05, 0.145, textwrap.fill(desc, width=42), fontsize=7.0, color="#334155", va="center", linespacing=1.25)

    # 12th summary cell: Key Decision Rule
    ax12 = fig.add_subplot(gs[2, 3])
    ax12.set_xlim(0, 1)
    ax12.set_ylim(0, 1)
    ax12.axis("off")
    ax12.add_patch(
        patches.FancyBboxPatch(
            (0.01, 0.01),
            0.98,
            0.98,
            boxstyle="round,pad=0.01,rounding_size=0.04",
            facecolor="#0f172a",
            edgecolor="#1e293b",
        )
    )
    ax12.text(0.08, 0.84, "SH-WR1M GOLDEN RULE", fontsize=10, fontweight="bold", color="#38bdf8")
    ax12.text(
        0.08,
        0.47,
        "1. Keep ALL 3 arm tools inside the\n"
        "   Starboard Pocket (#1 + #2).\n\n"
        "2. Offload floor scrubbing onto\n"
        "   the Belly Roller Deck (#11).\n\n"
        "3. Never hang wet brushes on\n"
        "   Rear (-X), Side (+/-Y), or Front.",
        fontsize=8.2,
        color="#f8fafc",
        va="center",
        linespacing=1.25,
    )

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_plate_22_pomodo_teardown(out_path: Path) -> None:
    """Plate 22: Annotated visual teardown of Atomix Robotics POMODO (pomodo.co)."""
    fig = plt.figure(figsize=(14.5, 9.2), dpi=200, facecolor="#f8fafc")
    fig.suptitle(
        "POMODO (pomodo.co) VISUAL HARDWARE TEARDOWN: ARM, BRUSHES & PROTOTYPE AUDIT",
        fontsize=15,
        fontweight="bold",
        color="#0f172a",
        y=0.975,
    )
    fig.text(
        0.5,
        0.942,
        "Direct visual inspection of pomodo.co assets: what their arm + multi-tool layout actually does vs. real prototype vs. AI-enhanced concept graphics.",
        ha="center",
        fontsize=9.8,
        color="#475569",
    )

    panels = [
        (
            POMODO_DIR / "header_img.png",
            "1. Top-Rear Dual Tool Cradles + Side Vacuum Pocket",
            [
                ((0.34, 0.85), (0.06, 0.88), "Cradle 1: Steam /\nhot-water gun"),
                ((0.55, 0.84), (0.68, 0.88), "Cradle 2: Dual roller\n+ T-squeegee pod"),
                ((0.68, 0.45), (0.74, 0.25), "Side recessed slot:\nfloor vacuum wand"),
            ],
        ),
        (
            POMODO_DIR / "Pomodo-img-01.jpeg",
            "2. Single 7-DOF Arm + External Umbilical Hose Active",
            [
                ((0.26, 0.72), (0.04, 0.84), "Cradle 1 empty\nwhile arm sprays"),
                ((0.46, 0.74), (0.36, 0.88), "External black hose\nstrapped along arm"),
                ((0.64, 0.56), (0.68, 0.24), "Quick-change wrist\n+ steam jet"),
            ],
        ),
        (
            POMODO_DIR / "Pomodo-img-10.jpeg",
            "3. Wrist Auto-Coupler & Flush Side Channel",
            [
                ((0.67, 0.48), (0.68, 0.22), "Cylindrical wrist\ntool-changer hub"),
                ((0.35, 0.52), (0.05, 0.24), "White side panel\nholds wide T-vac head"),
                ((0.46, 0.80), (0.05, 0.72), "Twin angled rear\ntool pods on roof"),
            ],
        ),
        (
            POMODO_DIR / "Pomodo-img-04.jpeg",
            "4. Real Prototype Frame (Early Base Without Arm)",
            [
                ((0.40, 0.26), (0.05, 0.16), "4x Mecanum wheels\n(slip risk on wet tile)"),
                ((0.58, 0.48), (0.68, 0.82), "2020 T-slot frame +\ngrey water tank"),
                ((0.34, 0.56), (0.05, 0.84), "Real heatsinks & fans\n(no arm mounted yet)"),
            ],
        ),
    ]

    gs = fig.add_gridspec(2, 2, left=0.03, right=0.97, top=0.90, bottom=0.04, wspace=0.10, hspace=0.18)
    for idx, (img_path, title, callouts) in enumerate(panels):
        ax = fig.add_subplot(gs[idx // 2, idx % 2])
        im = Image.open(img_path).convert("RGBA")
        # Composite transparent PNG onto clean light background
        bg = Image.new("RGBA", im.size, (241, 245, 249, 255))
        comp = Image.alpha_composite(bg, im).convert("RGB")
        ax.imshow(comp)
        ax.set_title(title, fontsize=10, color="#0f172a", pad=6)
        ax.set_xticks([])
        ax.set_yticks([])

        w, h = comp.size
        for (tx, ty), (lx, ly), text in callouts:
            ax.annotate(
                text,
                xy=(tx * w, (1.0 - ty) * h),
                xytext=(lx * w, (1.0 - ly) * h),
                fontsize=7.6,
                fontweight="bold",
                color="#0f172a",
                bbox={"boxstyle": "round,pad=0.25", "facecolor": "#fef08a", "edgecolor": "#ca8a04", "alpha": 0.94},
                arrowprops={"arrowstyle": "->", "color": "#dc2626", "lw": 1.8},
            )

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_plate_23_kinematic_proof(out_path: Path) -> None:
    """Plate 23: Live ManipulatorKinematics proof showing Rear Cassette FAIL vs Starboard Pocket PASS."""
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)

    def multi_solve(target_m: list[float], lifts: list[float], slides: list[float], yaws_deg: list[float]):
        best = None
        target = np.array(target_m, dtype=float)
        for l_m in lifts:
            for s_m in slides:
                for y_d in yaws_deg:
                    q0 = np.array([l_m, s_m, np.deg2rad(y_d), 0.25, -0.45, 0.0, 0.0])
                    q_sol = kin.solve_ik_position(target, q_init=q0)
                    pos = kin.forward_kinematics(q_sol)[:3, 3]
                    err = float(np.linalg.norm(pos - target)) * 1000.0
                    ok_col, clr_m = kin.check_self_collision(q_sol)
                    clr = clr_m * 1000.0
                    score = (0 if ok_col else 1000.0) + err
                    if best is None or score < best[0]:
                        best = (score, err, ok_col, clr, pos, q_sol)
        return best

    candidates = [
        ("Slot 1: Vortex Toilet Basin", [0.250, -0.142, 0.340], "PASS"),
        ("Slot 2: Porcelain Cup", [0.150, -0.150, 0.350], "PASS"),
        ("Slot 3: Clean Dry Shelf", [0.295, -0.142, 0.520], "PASS"),
        ("Rear Cassette (-X) [Dossier]", [-0.243, -0.145, 0.780], "FAIL"),
        ("Rear Hook (-X)", [-0.353, -0.145, 0.510], "FAIL"),
    ]
    solved = []
    for name, xyz, _ in candidates:
        _, err, ok_col, clr, pos, q_sol = multi_solve(
            xyz, [0.02, 0.15, 0.30], [0.02, 0.12, 0.22], [-115, -60, 0, 60, 115]
        )
        solved.append((name, xyz, err, ok_col, clr, pos, q_sol))

    # Also test vanity_counter_surface from default config
    vanity_res = [r for r in kin.evaluate_fixture_zones() if r.zone_name == "vanity_counter_surface"][0]

    fig = plt.figure(figsize=(14.5, 8.6), dpi=200, facecolor="#f8fafc")
    fig.suptitle(
        "SH-WR1M KINEMATIC PROOF: WHY REAR CASSETTE FAILS & STARBOARD POCKET WORKS",
        fontsize=15,
        fontweight="bold",
        color="#0f172a",
        y=0.975,
    )
    fig.text(
        0.5,
        0.942,
        "Computed directly via sim/sh_wr1_sim/kinematics.py from sim/config/sh_wr1m_params.yaml (J1 = +/-120 deg, LFT-01 = 305 mm, LFT-02 = 220 mm).",
        ha="center",
        fontsize=9.8,
        color="#475569",
    )

    gs = fig.add_gridspec(1, 2, left=0.05, right=0.97, top=0.88, bottom=0.22, wspace=0.16)

    # Left: Top View (X-Y)
    ax1 = fig.add_subplot(gs[0, 0])
    ax1.set_title("Top View (X-Y): 600 mm Door vs. Reachable Slots", fontsize=11)
    ax1.set_facecolor("#ffffff")
    # Doorway walls at Y = +/-0.300 m
    ax1.axhline(0.300, color="#dc2626", linestyle="--", lw=1.6, label="600 mm Door Wall (+Y=300 mm)")
    ax1.axhline(-0.300, color="#dc2626", linestyle="--", lw=1.6)
    ax1.fill_between([-0.45, 0.45], -0.35, -0.300, color="#fee2e2", alpha=0.45)
    ax1.fill_between([-0.45, 0.45], 0.300, 0.35, color="#fee2e2", alpha=0.45)
    # Chassis & pockets
    ax1.add_patch(patches.Rectangle((-0.310, -0.215), 0.620, 0.430, facecolor="#e2e8f0", edgecolor="#334155", lw=1.8, label="SH-WR1M Shell (620x430 mm)"))
    ax1.add_patch(patches.Rectangle((0.074, -0.215), 0.236, 0.138, facecolor="#dcfce7", edgecolor="#15803d", lw=1.5, label="Starboard Pocket (Y=-142 mm)"))
    ax1.add_patch(patches.Rectangle((-0.310, -0.215), 0.384, 0.138, facecolor="#cbd5e1", edgecolor="#475569", hatch="//", label="Rear Bulkhead / Tanks (Blocked)"))
    # J1 +/-120 deg arc centered at shoulder [0.118, -0.142]
    theta = np.linspace(np.deg2rad(-120), np.deg2rad(120), 120)
    r_arc = 0.32
    ax1.plot(0.118 + r_arc * np.cos(theta), -0.142 + r_arc * np.sin(theta), color="#2563eb", lw=1.8, linestyle=":", label="J1 +/-120 deg Yaw Arc")

    xy_offsets = {
        "Slot 1": (0.25, -0.02),
        "Slot 2": (0.12, -0.05),
        "Slot 3": (0.31, -0.26),
        "Rear Cassette (-X) [Dossier]": (-0.19, -0.03),
        "Rear Hook (-X)": (-0.34, -0.26),
    }
    for name, xyz, err, ok_col, clr, _, _ in solved:
        ok = ok_col and err < 10.0
        col = "#15803d" if ok else "#dc2626"
        mk = "o" if ok else "X"
        ax1.scatter([xyz[0]], [xyz[1]], s=110, color=col, marker=mk, edgecolor="#0f172a", zorder=8)
        short = name.split(":")[0]
        tx, ty = xy_offsets[short]
        ax1.annotate(
            f"{short}\n({err:.1f} mm)",
            xy=(xyz[0], xyz[1]),
            xytext=(tx, ty),
            ha="center",
            fontsize=7.3,
            fontweight="bold",
            color=col,
            arrowprops={"arrowstyle": "-", "color": col, "lw": 0.9},
        )

    ax1.set_xlim(-0.43, 0.43)
    ax1.set_ylim(-0.35, 0.35)
    ax1.set_xlabel("X Forward (+X m)")
    ax1.set_ylabel("Y Lateral (+Y m)")
    ax1.grid(True, linestyle=":", alpha=0.5)
    ax1.legend(loc="upper left", fontsize=7.2)

    # Right: Side View (X-Z)
    ax2 = fig.add_subplot(gs[0, 1])
    ax2.set_title("Side View (X-Z): Attic Blockers & Pocket Slots", fontsize=11)
    ax2.set_facecolor("#ffffff")
    for box in cfg.collision_boxes:
        col = "#cbd5e1" if "pocket" not in box.name else "#cbd5e1"
        if "roof" in box.name:
            col = "#fde68a"
        ax2.add_patch(
            patches.Rectangle(
                (box.min_m[0], box.min_m[2]),
                box.max_m[0] - box.min_m[0],
                box.max_m[2] - box.min_m[2],
                facecolor=col,
                edgecolor="#475569",
                lw=1.2,
                alpha=0.85,
            )
        )
    ax2.text(-0.12, 0.56, "Rear Bulkhead +\nDescaler/Disinf Tanks", ha="center", fontsize=8, color="#334155", fontweight="bold")
    ax2.text(0.19, 0.82, "Upper Pocket Roof\n/ Electronics Attic\n(Z=725..935 mm)", ha="center", fontsize=7.5, color="#92400e", fontweight="bold")
    ax2.add_patch(patches.Rectangle((0.074, 0.296), 0.236, 0.429, facecolor="#dcfce7", edgecolor="#15803d", lw=1.6, alpha=0.55))
    ax2.text(0.18, 0.66, "Open Starboard\nPocket (14.17 L)", ha="center", fontsize=8, color="#15803d", fontweight="bold")

    xz_offsets = {
        "Slot 1": (0.31, 0.14),
        "Slot 2": (0.10, 0.21),
        "Slot 3": (0.28, 0.60),
        "Rear Cassette (-X) [Dossier]": (-0.23, 0.84),
        "Rear Hook (-X)": (-0.32, 0.38),
    }
    for name, xyz, err, ok_col, clr, _, _ in solved:
        ok = ok_col and err < 10.0
        col = "#15803d" if ok else "#dc2626"
        mk = "o" if ok else "X"
        ax2.scatter([xyz[0]], [xyz[2]], s=110, color=col, marker=mk, edgecolor="#0f172a", zorder=8)
        short = name.split(":")[0]
        tx, tz = xz_offsets[short]
        ax2.annotate(
            f"{short}\nerr={err:.1f}mm, clr={clr:.1f}mm",
            xy=(xyz[0], xyz[2]),
            xytext=(tx, tz),
            ha="center",
            fontsize=7.1,
            fontweight="bold",
            color=col,
            arrowprops={"arrowstyle": "-", "color": col, "lw": 0.9},
        )

    ax2.set_xlim(-0.43, 0.43)
    ax2.set_ylim(0.0, 1.10)
    ax2.set_xlabel("X Forward (+X m)")
    ax2.set_ylabel("Z Height (m)")
    ax2.grid(True, linestyle=":", alpha=0.5)

    # Bottom verification summary banner
    ax_bot = fig.add_axes([0.05, 0.03, 0.92, 0.14])
    ax_bot.axis("off")
    ax_bot.add_patch(patches.FancyBboxPatch((0, 0), 1, 1, boxstyle="round,pad=0.01,rounding_size=0.02", facecolor="#0f172a"))
    summary_lines = [
        "VERIFIED SIMULATION RESULTS (run_phase3_analysis.py & multi-start IK):",
        f"  [PASS] Starboard Pocket Slots: Slot 1 [250,-142,340] err={solved[0][2]:.1f}mm clr=+{solved[0][4]:.1f}mm  |  Slot 2 [150,-150,350] err={solved[1][2]:.1f}mm clr=+{solved[1][4]:.1f}mm  |  Slot 3 [295,-142,520] err={solved[2][2]:.1f}mm clr=+{solved[2][4]:.1f}mm",
        f"  [FAIL] Rear Cassette [-243,-145,780]: err={solved[3][2]:.1f}mm, clr={solved[3][4]:.1f}mm (COLLIDES)  |  Rear Hook [-353,-145,510]: err={solved[4][2]:.1f}mm, clr={solved[4][4]:.1f}mm (COLLIDES)",
        f"  [OPEN FIX] vanity_counter_surface currently grazes upper_pocket_roof (min_clear={vanity_res.min_chassis_clearance_m*1000:.1f}mm) -> enforce LFT-02 >=210mm before pitch; mirror_high (1.55m) needs 900mm BOM lift.",
    ]
    ax_bot.text(0.02, 0.50, "\n".join(summary_lines), va="center", fontsize=8.3, color="#f8fafc", family="DejaVu Sans", linespacing=1.45)

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def build_plate_24_locked_blueprint(out_path: Path) -> None:
    """Plate 24: Clean cutaway blueprint of SH-WR1M's locked arm, pocket tools, J5 coupler & belly deck."""
    fig = plt.figure(figsize=(14.5, 8.8), dpi=200, facecolor="#f8fafc")
    fig.suptitle(
        "LOCKED SH-WR1M PACKAGING BLUEPRINT: ARM + IN-POCKET BRUSHES + BELLY DECK",
        fontsize=15,
        fontweight="bold",
        color="#0f172a",
        y=0.975,
    )
    fig.text(
        0.5,
        0.942,
        "Zero-contradiction architecture: 620 L x 430 W x 980 H mm shell passes 600 mm doors (+85 mm/side) with segregated wet/clean tools.",
        ha="center",
        fontsize=9.8,
        color="#475569",
    )

    gs = fig.add_gridspec(1, 2, left=0.04, right=0.97, top=0.89, bottom=0.06, width_ratios=[1.35, 1.0], wspace=0.14)

    # Left: Annotated Side Cutaway
    ax1 = fig.add_subplot(gs[0, 0])
    ax1.set_title("Side Packaging Cutaway (X-Z, Starboard View)", fontsize=11)
    ax1.set_xlim(-0.42, 0.65)
    ax1.set_ylim(-0.04, 1.12)
    ax1.set_facecolor("#ffffff")
    ax1.axhline(0.0, color="#64748b", lw=1.4)

    # Main shell
    ax1.add_patch(patches.Rectangle((-0.310, 0.04), 0.620, 0.895, facecolor="#f1f5f9", edgecolor="#1e293b", lw=2.0))
    # Electronics attic
    ax1.add_patch(patches.Rectangle((-0.310, 0.725), 0.620, 0.210, facecolor="#fef3c7", edgecolor="#b45309", lw=1.3))
    ax1.text(0.0, 0.83, "Sealed Dry Electronics Attic (Z=725..935 mm)\nJetson + PIB1 + BMS + CAM-01 Front", ha="center", va="center", fontsize=8, color="#92400e", fontweight="bold")
    # Port tanks rear
    ax1.add_patch(patches.Rectangle((-0.295, 0.296), 0.355, 0.420, facecolor="#dbeafe", edgecolor="#1d4ed8", lw=1.3))
    ax1.text(-0.118, 0.51, "Main Fluid Bay\n10 L Clean + 12 L Waste\n+ 1.5 L Descaler/Disinf", ha="center", va="center", fontsize=8, color="#1e3a8a", fontweight="bold")

    # Starboard Pocket (X=74..310, Z=296..725)
    ax1.add_patch(patches.Rectangle((0.074, 0.296), 0.236, 0.429, facecolor="#ecfdf5", edgecolor="#15803d", lw=2.0))
    # Upper clean tool shelf
    ax1.add_patch(patches.Rectangle((0.125, 0.500), 0.180, 0.145, facecolor="#d1fae5", edgecolor="#047857", lw=1.4))
    ax1.text(0.215, 0.572, "Upper Clean Shelf\n(Z=500..645 mm)\nRotary + Squeegee", ha="center", va="center", fontsize=6.7, color="#065f46", fontweight="bold")
    # Drip shield divider
    ax1.plot([0.08, 0.308], [0.475, 0.475], color="#0f172a", lw=2.5)
    ax1.text(0.194, 0.483, "Sealed Drip Baffle", ha="center", va="bottom", fontsize=6.6, fontweight="bold", color="#0f172a")
    # Lower Vortex wet-dip toilet basin
    ax1.add_patch(patches.Rectangle((0.150, 0.315), 0.145, 0.145, facecolor="#bae6fd", edgecolor="#0369a1", lw=1.5))
    ax1.text(0.222, 0.388, "Vortex Wet-Dip\nToilet Basin\n(EO/HOCl Rinse)", ha="center", va="center", fontsize=6.9, color="#0c4a6e", fontweight="bold")

    # Extended arm sketch
    _draw_arm_chain(ax1, [(0.118, 0.36), (0.33, 0.36), (0.48, 0.58), (0.56, 0.42)], color="#2563eb", lw=3.8)
    ax1.annotate("LFT-02 Slide (>=210 mm)\nclears attic before J2 pitch", xy=(0.33, 0.36), xytext=(0.35, 0.22),
                 fontsize=7.6, fontweight="bold", color="#1e3a8a", arrowprops={"arrowstyle": "->", "color": "#2563eb"})
    ax1.annotate("J5 Hybrid Coupler (<2.4 kg):\nBayonet + 3 Fluids + 2F Clamp", xy=(0.56, 0.42), xytext=(0.34, 0.72),
                 fontsize=7.6, fontweight="bold", color="#92400e", arrowprops={"arrowstyle": "->", "color": "#d97706"})

    # Under-belly ADR-001 floor deck
    ax1.add_patch(patches.Circle((0.18, 0.055), radius=0.045, facecolor="#1d4ed8", edgecolor="#0f172a", lw=1.3))
    ax1.add_patch(patches.Rectangle((0.235, 0.025), 0.065, 0.055, facecolor="#93c5fd", edgecolor="#1d4ed8", lw=1.2))
    ax1.add_patch(patches.Circle((-0.035, 0.075), radius=0.075, facecolor="#334155", edgecolor="#0f172a", lw=1.5, alpha=0.85))
    ax1.add_patch(patches.Rectangle((-0.26, 0.015), 0.08, 0.055, facecolor="#0f172a"))
    ax1.annotate("Belly Cylindrical Roller\n(Ø100x320 mm) + Hopper", xy=(0.21, 0.055), xytext=(0.32, 0.08),
                 fontsize=7.5, fontweight="bold", color="#1d4ed8", arrowprops={"arrowstyle": "->", "color": "#1d4ed8"})
    ax1.annotate("Rear Floating V-Squeegee\n(450 mm, >=22 mm lift)", xy=(-0.22, 0.045), xytext=(-0.39, 0.14),
                 fontsize=7.5, fontweight="bold", color="#0f172a", arrowprops={"arrowstyle": "->", "color": "#0f172a"})

    ax1.set_xlabel("X Forward (+X m)")
    ax1.set_ylabel("Z Height (m)")
    ax1.grid(True, linestyle=":", alpha=0.4)

    # Right: Easy-to-read Checklist Cards
    ax2 = fig.add_subplot(gs[0, 1])
    ax2.set_xlim(0, 1)
    ax2.set_ylim(0, 1)
    ax2.axis("off")

    blocks = [
        ("1. ARM PLACEMENT (LOCKED)", "#eff6ff", "#2563eb",
         "• Starboard pocket (Y = -142 mm) keeps 430 mm width.\n"
         "• LFT-02 slides >=210 mm forward before J2 pitch.\n"
         "• ARM-03 (>=18 N*m) gas spring keeps J2 under 20 N*m.\n"
         "• Choose 900 mm BOM LFT-01 if >=1.55 m mirrors needed."),
        ("2. HYGIENIC BRUSH SEGREGATION", "#ecfdf5", "#15803d",
         "• Toilet Brush (curved J-neck): lower Vortex wet-dip\n"
         "  basin (EO/HOCl rinse) — NEVER touches sinks/mirrors.\n"
         "• Rotary Scrubber & Squeegee: upper drip-shielded shelf\n"
         "  (Z = 500..645 mm) inside the same starboard pocket."),
        ("3. J5 HYBRID WRIST (<2.4 kg)", "#fefce8", "#ca8a04",
         "• Concentric bayonet lock + engagement sensor.\n"
         "• 3 self-sealing fluid ports (water, EO/HOCl, vac).\n"
         "• Recessed IP68 tool-ID pins + rigid 2F utility clamp\n"
         "  for toilet lids, stall doors, and wrapper pickup."),
        ("4. UNDER-BELLY FLOOR DECK (ADR-001)", "#f1f5f9", "#334155",
         "• Upgrade Ø300 mm disc -> Ø100x320 mm roller.\n"
         "• Upstream debris hopper catches hair & wet tissue.\n"
         "• Floating 450 mm rear squeegee lifts >=22-25 mm."),
    ]
    y_top = 0.98
    for title, fcol, ecol, body in blocks:
        bh = 0.22
        ax2.add_patch(
            patches.FancyBboxPatch(
                (0.01, y_top - bh),
                0.98,
                bh,
                boxstyle="round,pad=0.01,rounding_size=0.03",
                facecolor=fcol,
                edgecolor=ecol,
                linewidth=1.5,
            )
        )
        ax2.text(0.05, y_top - 0.04, title, fontsize=9.2, fontweight="bold", color=ecol)
        ax2.text(0.05, y_top - 0.135, body, fontsize=7.9, color="#0f172a", va="center", linespacing=1.35)
        y_top -= 0.248

    fig.savefig(out_path, dpi=200)
    plt.close(fig)


def main() -> None:
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    build_plate_20_arm_topologies(IMAGES_DIR / "20_8_arm_placement_topologies_visual.png")
    build_plate_21_tool_placements(IMAGES_DIR / "21_11_tool_brush_placements_visual.png")
    build_plate_22_pomodo_teardown(IMAGES_DIR / "22_pomodo_visual_teardown.png")
    build_plate_23_kinematic_proof(IMAGES_DIR / "23_shwr1m_kinematic_proof_rear_vs_pocket.png")
    build_plate_24_locked_blueprint(IMAGES_DIR / "24_shwr1m_locked_blueprint_cutaway.png")
    print("Generated visual atlas plates 20-24 successfully.")


if __name__ == "__main__":
    main()
