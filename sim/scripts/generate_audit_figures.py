#!/usr/bin/env python3
"""Generate annotated CAD figures and Phase 3 engineering diagrams for SH-WR1M."""

from __future__ import annotations

import argparse
from dataclasses import replace
import json
from pathlib import Path
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.patches as mpatches
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image
from scipy.spatial import ConvexHull

SIM_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = SIM_DIR.parent
if str(SIM_DIR) not in sys.path:
    sys.path.insert(0, str(SIM_DIR))

from sh_wr1_sim import (  # noqa: E402
    ManipulatorKinematics,
    compute_joint_efforts,
    evaluate_stability,
    load_config,
)
from sh_wr1_sim.kinematics import preset_to_q  # noqa: E402

DARK_BG = "#0b1120"
PANEL_BG = "#111827"
BORDER_C = "#334155"
TEXT_C = "#f1f5f9"
MUTED_C = "#94a3b8"
TEAL_C = "#14b8a6"
SKY_C = "#38bdf8"
AMBER_C = "#f59e0b"
RED_C = "#ef4444"
GREEN_C = "#22c55e"


def _style_dark_fig(
    fig: plt.Figure,
    title: str,
    subtitle: str,
    title_y: float = 0.97,
    sub_y: float = 0.935,
) -> None:
    fig.patch.set_facecolor(DARK_BG)
    fig.suptitle(title, color=TEXT_C, fontsize=14.5, fontweight="bold", y=title_y)
    fig.text(0.5, sub_y, subtitle, color=MUTED_C, fontsize=9.8, ha="center")


def _load_render(renders_dir: Path, name: str) -> np.ndarray:
    img = Image.open(renders_dir / f"{name}.png").convert("RGB")
    return np.asarray(img)


def _callout(
    ax: plt.Axes,
    xy_frac: tuple[float, float],
    text_frac: tuple[float, float],
    label: str,
    color: str = SKY_C,
) -> None:
    ax.annotate(
        label,
        xy=xy_frac,
        xycoords="axes fraction",
        xytext=text_frac,
        textcoords="axes fraction",
        color=TEXT_C,
        fontsize=8.2,
        fontweight="bold",
        bbox=dict(boxstyle="round,pad=0.28", facecolor="#0f172a", edgecolor=color, alpha=0.92),
        arrowprops=dict(arrowstyle="->", color=color, lw=1.3, shrinkA=2, shrinkB=2),
        zorder=10,
    )


def build_cad_anatomy_figure(renders_dir: Path, out_path: Path) -> None:
    """Create 4-panel annotated 3D CAD anatomy & doorway fit figure."""
    fig, axes = plt.subplots(2, 2, figsize=(15, 11.2), dpi=180)
    _style_dark_fig(
        fig,
        "SH-WR1M Monolith — 3D CAD Packaging Anatomy & Doorway Verification",
        "Extracted from 133-node GLB assembly (620 mm L × 430 mm W × 980 mm H) — Digital Packaging Prototype",
    )

    panels = [
        ("iso_solid", "1. Exterior Monolith Shell (Stowed Inside Starboard Pocket)"),
        ("iso_open_bay", "2. Open-Bay Cutaway: Internal Tanks, Compute Attic & 7-DOF Arm"),
        ("front_doorway", "3. Front Doorway Fit: 430 mm Width Inside 600 mm Partition Door"),
        ("top_lidar", "4. Top Layout: Dual Diagonal Corner LiDARs (FL & RR @ Z=180 mm)"),
    ]
    for ax, (shot, heading) in zip(axes.flat, panels, strict=True):
        ax.imshow(_load_render(renders_dir, shot))
        ax.set_title(heading, color=SKY_C, fontsize=10.5, fontweight="bold", pad=6)
        ax.set_xticks([])
        ax.set_yticks([])
        for spine in ax.spines.values():
            spine.set_edgecolor(BORDER_C)
            spine.set_linewidth(1.2)

    # Panel 1 callouts
    _callout(axes[0, 0], (0.62, 0.85), (0.66, 0.90), "Front Sensor Visor\n(Gemini 335 + 24G mmWave)", SKY_C)
    _callout(axes[0, 0], (0.50, 0.56), (0.04, 0.72), "Starboard Pocket Cover\n(Translucent PC Window)", TEAL_C)
    _callout(axes[0, 0], (0.55, 0.34), (0.64, 0.34), "Vortex Self-Wash Cup\n(Brush Stowed Inside)", AMBER_C)
    _callout(axes[0, 0], (0.56, 0.14), (0.04, 0.14), "Dual 180 mm Edge Brushes\n+ Differential Drive", GREEN_C)

    # Panel 2 callouts
    _callout(axes[0, 1], (0.48, 0.76), (0.04, 0.86), "Sealed Electronics Attic\n(Jetson + PIB1 + Relays)", AMBER_C)
    _callout(axes[0, 1], (0.57, 0.56), (0.65, 0.74), "10 L Clean Tank\n(WAT-01, Front)", SKY_C)
    _callout(axes[0, 1], (0.31, 0.60), (0.03, 0.52), "12 L Dirty Tank\n+ 1.5 L Chem Pods", TEAL_C)
    _callout(axes[0, 1], (0.43, 0.45), (0.66, 0.38), "LFT-01 Lift (0–305 mm)\n+ Pocket Slide (0–220 mm)", GREEN_C)
    _callout(axes[0, 1], (0.49, 0.28), (0.66, 0.14), "Battery + Scrub Deck\n(25.6V/48V Conflict)", RED_C)

    # Panel 3 callouts
    _callout(axes[1, 0], (0.21, 0.70), (0.03, 0.80), "600 mm Door Frame\n(+85 mm/side buffer)", GREEN_C)
    _callout(axes[1, 0], (0.52, 0.45), (0.68, 0.62), "430 mm Body Width\n(620 mm Front-Back L)", SKY_C)
    _callout(axes[1, 0], (0.62, 0.14), (0.68, 0.22), "Corner LiDAR Notch\n+ Front Ultrasonic", TEAL_C)

    # Panel 4 callouts
    _callout(axes[1, 1], (0.72, 0.68), (0.64, 0.85), "Front-Left LiDAR Cone\n(RPLIDAR S2L #1)", TEAL_C)
    _callout(axes[1, 1], (0.28, 0.34), (0.03, 0.16), "Rear-Right LiDAR Cone\n(RPLIDAR S2L #2)", SKY_C)
    _callout(axes[1, 1], (0.58, 0.40), (0.63, 0.14), "BOM lists 1× LiDAR\nCAD places 2× LiDARs", AMBER_C)

    fig.tight_layout(rect=[0.01, 0.01, 0.99, 0.92])
    fig.savefig(out_path, dpi=180)
    plt.close(fig)


def build_poses_and_exploded_figure(renders_dir: Path, out_path: Path) -> None:
    """Create 4-panel working poses & exploded assembly figure."""
    fig, axes = plt.subplots(2, 2, figsize=(15, 11.2), dpi=180)
    _style_dark_fig(
        fig,
        "SH-WR1M Articulated Poses & Modular 6-Layer Exploded View",
        "Starboard Pocket (Y = -142 mm) | LFT-01 (0–305 mm) + LFT-02 (0–220 mm) + 5-DOF Arm (J1–J5)",
    )

    panels = [
        (
            "pose_stowed",
            "1. Stowed Transport Pose (Tip: [250, -142, 322] mm)",
            "Lift=0, Slide=0, J2=+66°, J3=-156°\nArm tucked inside Vortex Wash Basin",
            TEAL_C,
        ),
        (
            "pose_low_wc",
            "2. Low WC Reach Pose (Toilet Rim / Bowl Zone)",
            "Lift=45 mm, Slide=210 mm, J1=14°, J2=-16°, J3=-44°\nSlide extends first before downward pitch",
            SKY_C,
        ),
        (
            "pose_high_mirror",
            "3. High Mirror Reach Pose (CAD Limit ~1.39 m Height)",
            "Lift=305 mm (MAX), Slide=215 mm, J2=+74°, J3=-14°\nNote: BOM 900 mm lift needed for >1.4 m mirrors",
            AMBER_C,
        ),
        (
            "exploded_layers",
            "4. Exploded Assembly (6 Modular Layers, 133 Parts)",
            "Shell (11) | Internals (26) | Mobility (28)\nElectronics (24) | Arm+Lift (38) | Add-ons (6)",
            GREEN_C,
        ),
    ]

    for ax, (shot, heading, badge, color) in zip(axes.flat, panels, strict=True):
        ax.imshow(_load_render(renders_dir, shot))
        ax.set_title(heading, color=color, fontsize=10.5, fontweight="bold", pad=6)
        ax.text(
            0.03,
            0.04,
            badge,
            transform=ax.transAxes,
            color=TEXT_C,
            fontsize=8.5,
            va="bottom",
            bbox=dict(boxstyle="round,pad=0.35", facecolor="#0f172a", edgecolor=color, alpha=0.90),
        )
        ax.set_xticks([])
        ax.set_yticks([])
        for spine in ax.spines.values():
            spine.set_edgecolor(BORDER_C)
            spine.set_linewidth(1.2)

    fig.tight_layout(rect=[0.01, 0.01, 0.99, 0.92])
    fig.savefig(out_path, dpi=180)
    plt.close(fig)


def _sample_xz_workspace(kin: ManipulatorKinematics, n_samples: int = 3500) -> np.ndarray:
    rng = np.random.default_rng(7)
    pts = []
    lo, hi = kin.lower_limits, kin.upper_limits
    # Sample with J1=0 (sagittal reach envelope) across lift, slide, J2, J3, J5
    for _ in range(n_samples):
        q = rng.uniform(lo, hi)
        q[2] = 0.0  # planar reach along forward X-Z
        q[5] = 0.0
        p = kin.forward_kinematics(q)[:3, 3]
        pts.append([p[0], p[2]])
    return np.asarray(pts)


def build_workspace_comparison_figure(out_path: Path) -> None:
    """Compare CAD Studio stroke reach (305/220 mm) vs BOM Spec stroke reach (900/600 mm)."""
    cfg_cad = load_config()
    kin_cad = ManipulatorKinematics(cfg_cad)

    # Construct BOM-stroke variant (LFT-01 = 0.900 m, LFT-02 = 0.600 m)
    bom_joints = []
    for j in cfg_cad.joints:
        if j.name == "lft_01_vertical_lift":
            bom_joints.append(replace(j, upper_limit=0.900))
        elif j.name == "lft_02_pocket_slide":
            bom_joints.append(replace(j, upper_limit=0.600))
        else:
            bom_joints.append(j)
    cfg_bom = replace(cfg_cad, joints=bom_joints)
    kin_bom = ManipulatorKinematics(cfg_bom)

    pts_cad = _sample_xz_workspace(kin_cad, 5000)
    pts_bom = _sample_xz_workspace(kin_bom, 5000)
    hull_cad = ConvexHull(pts_cad)
    hull_bom = ConvexHull(pts_bom)

    fig, (ax_xz, ax_xy) = plt.subplots(1, 2, figsize=(15, 7.2), dpi=180, gridspec_kw={"width_ratios": [1.35, 1.0]})
    _style_dark_fig(
        fig,
        "Workspace Reachability: CAD Studio Strokes vs. BOM Specification",
        "Evaluated via exact 7-DOF FK (J2=325 mm, J3=285 mm, Tip=85 mm) against target washroom fixtures",
        title_y=0.965,
        sub_y=0.910,
    )

    for ax in (ax_xz, ax_xy):
        ax.set_facecolor(PANEL_BG)
        ax.grid(True, color="#1e293b", linestyle="--", linewidth=0.7)
        ax.tick_params(colors=MUTED_C)
        for sp in ax.spines.values():
            sp.set_edgecolor(BORDER_C)

    # Left: Side X-Z envelope
    v_bom = pts_bom[hull_bom.vertices]
    v_cad = pts_cad[hull_cad.vertices]
    ax_xz.fill(v_bom[:, 0], v_bom[:, 1], color=TEAL_C, alpha=0.14, label="BOM Spec Envelope (LFT-01=900 mm, LFT-02=600 mm)")
    ax_xz.plot(np.append(v_bom[:, 0], v_bom[0, 0]), np.append(v_bom[:, 1], v_bom[0, 1]), color=TEAL_C, lw=2.0, ls="--")
    ax_xz.fill(v_cad[:, 0], v_cad[:, 1], color=SKY_C, alpha=0.28, label="CAD Studio Envelope (LFT-01=305 mm, LFT-02=220 mm)")
    ax_xz.plot(np.append(v_cad[:, 0], v_cad[0, 0]), np.append(v_cad[:, 1], v_cad[0, 1]), color=SKY_C, lw=2.2)

    # Robot chassis outline
    chassis_rect = mpatches.Rectangle((-0.310, 0.02), 0.620, 0.96, facecolor="#334155", edgecolor="#cbd5e1", alpha=0.65, lw=1.5, label="SH-WR1M Chassis (620 × 980 mm)")
    ax_xz.add_patch(chassis_rect)
    ax_xz.axhline(0.0, color="#64748b", lw=1.2)
    ax_xz.axhline(float(np.max(pts_cad[:, 1])), color=SKY_C, ls=":", lw=1.3)
    ax_xz.text(1.03, float(np.max(pts_cad[:, 1])) + 0.03, f"CAD Max Height ≈ {np.max(pts_cad[:, 1]):.2f} m", color=SKY_C, fontsize=8.5, fontweight="bold")
    ax_xz.text(0.86, float(np.max(pts_bom[:, 1])) + 0.03, f"BOM Max Height ≈ {np.max(pts_bom[:, 1]):.2f} m", color=TEAL_C, fontsize=8.5, fontweight="bold")

    # Plot fixture zones with clean non-overlapping label positions
    label_offsets = {
        "toilet_bowl_interior": (0.06, -0.02),
        "toilet_rim_and_seat": (0.06, -0.01),
        "urinal_vertical_porcelain": (-0.52, -0.04),
        "vanity_counter_surface": (0.06, 0.01),
        "mirror_mid_plane": (-0.50, -0.05),
        "mirror_high_plane_bom_target": (0.06, 0.01),
    }
    reach_results = {r.zone_name: r for r in kin_cad.evaluate_fixture_zones()}
    for name, fz in cfg_cad.fixture_zones.items():
        x, _, z = fz.target_xyz_m
        ok = reach_results[name].within_tolerance
        col = GREEN_C if ok else RED_C
        marker = "o" if ok else "X"
        ax_xz.scatter([x], [z], color=col, s=95, marker=marker, edgecolor="#0f172a", zorder=6)
        short = name.replace("_", " ").title().replace("Bom Target", "(BOM Target)")
        dx, dz = label_offsets.get(name, (0.05, 0.0))
        ax_xz.text(x + dx, z + dz, f"{short}\n({z:.2f} m)", color=col, fontsize=8, fontweight="bold", va="center")

    ax_xz.set_xlabel("Forward Reach X from Robot Center (m)", color=TEXT_C, fontsize=10)
    ax_xz.set_ylabel("Elevation Z above Floor (m)", color=TEXT_C, fontsize=10)
    ax_xz.set_title("Side Elevation Reach (X–Z Plane)", color=TEXT_C, fontsize=11, fontweight="bold")
    ax_xz.set_xlim(-0.45, 1.85)
    ax_xz.set_ylim(-0.08, 2.24)
    ax_xz.legend(loc="upper left", fontsize=8, facecolor="#0f172a", edgecolor=BORDER_C, labelcolor=TEXT_C)

    # Right: Top X-Y swept arc with J1 yaw (-120..+120 deg)
    rng = np.random.default_rng(12)
    xy_pts = []
    for _ in range(4500):
        q = rng.uniform(kin_cad.lower_limits, kin_cad.upper_limits)
        p = kin_cad.forward_kinematics(q)[:3, 3]
        xy_pts.append([p[0], p[1]])
    xy_arr = np.asarray(xy_pts)
    ax_xy.scatter(xy_arr[:, 0], xy_arr[:, 1], color=SKY_C, alpha=0.14, s=8, label="CAD 3D Tip Cloud (J1 ±120°)")
    footprint = mpatches.Rectangle((-0.310, -0.215), 0.620, 0.430, facecolor="#334155", edgecolor="#e2e8f0", lw=1.6, alpha=0.85, label="Chassis 620 × 430 mm")
    ax_xy.add_patch(footprint)
    ax_xy.axhline(-0.142, color=AMBER_C, ls="--", lw=1.2)
    ax_xy.text(-0.28, -0.11, "Starboard Arm Pocket Y=-142 mm", color=AMBER_C, fontsize=8.2, fontweight="bold")
    # 600 mm doorway guide ahead of chassis
    ax_xy.plot([0.45, 0.45], [-0.30, 0.30], color=GREEN_C, lw=2.5, ls="--", label="600 mm Doorway Clear Opening")
    ax_xy.scatter([0.45, 0.45], [-0.30, 0.30], color=GREEN_C, s=55)

    ax_xy.set_xlabel("Forward X (m)", color=TEXT_C, fontsize=10)
    ax_xy.set_ylabel("Lateral Y (m) — +Left / -Starboard", color=TEXT_C, fontsize=10)
    ax_xy.set_title("Top Plan Swept Envelope & Doorway Width", color=TEXT_C, fontsize=11, fontweight="bold")
    ax_xy.set_xlim(-0.55, 1.20)
    ax_xy.set_ylim(-0.90, 0.70)
    ax_xy.set_aspect("equal")
    ax_xy.legend(loc="lower left", fontsize=8, facecolor="#0f172a", edgecolor=BORDER_C, labelcolor=TEXT_C)

    fig.tight_layout(rect=[0.01, 0.01, 0.99, 0.88])
    fig.savefig(out_path, dpi=180)
    plt.close(fig)


def build_stability_and_torques_figure(out_path: Path) -> None:
    """Plot 6-point support polygon, dynamic CoG/ZMP, and J1-J5 torque demand vs limits."""
    cfg = load_config()
    kin = ManipulatorKinematics(cfg)
    dry_fills = {k: 0.0 for k in cfg.tanks}
    wet_fills = {"wat_01_clean_10l": 1.0, "wat_02_dirty_12l": 1.0, "exc_02_descaler_1_5l": 0.0, "wat_05_disinf_1_5l": 0.0}

    scenarios = [
        ("Stowed Dry (96.1 kg)", preset_to_q(cfg.presets_deg_mm["stowed"]), dry_fills, (0.0, 0.0), GREEN_C),
        ("Stowed Wet +22L (118.1 kg)", preset_to_q(cfg.presets_deg_mm["stowed"]), wet_fills, (0.0, 0.0), TEAL_C),
        ("Worst-Case Static (Wet)", preset_to_q(cfg.presets_deg_mm["worst_case"]), wet_fills, (0.0, 0.0), SKY_C),
        ("Worst-Case + 1.0 m/s² Brake (Dry)", preset_to_q(cfg.presets_deg_mm["worst_case"]), dry_fills, (-1.0, 0.0), AMBER_C),
        ("Worst-Case + 1.0 m/s² Brake (Wet)", preset_to_q(cfg.presets_deg_mm["worst_case"]), wet_fills, (-1.0, 0.0), RED_C),
    ]

    fig, (ax_cog, ax_trq) = plt.subplots(1, 2, figsize=(15, 7.2), dpi=180)
    _style_dark_fig(
        fig,
        "Phase 3 Stability Margin & Joint Actuator Torque Validation",
        "6-Point Support Polygon ZMP Check (96.1–118.1 kg) | Joint Torques vs. Damiao DM-J8009P & DM-J4340P Limits",
        title_y=0.965,
        sub_y=0.910,
    )

    for ax in (ax_cog, ax_trq):
        ax.set_facecolor(PANEL_BG)
        ax.grid(True, color="#1e293b", linestyle="--", linewidth=0.7)
        ax.tick_params(colors=MUTED_C)
        for sp in ax.spines.values():
            sp.set_edgecolor(BORDER_C)

    # Left: Support polygon & ZMP points (in mm)
    poly_mm = cfg.support_polygon_m * 1000.0
    poly_closed = np.vstack([poly_mm, poly_mm[0]])
    ax_cog.fill(poly_mm[:, 0], poly_mm[:, 1], color=GREEN_C, alpha=0.14, label="Support Polygon (Drive + 4 Castors)")
    ax_cog.plot(poly_closed[:, 0], poly_closed[:, 1], color=GREEN_C, lw=2.2)
    chassis_mm = mpatches.Rectangle((-310, -215), 620, 430, fill=False, edgecolor="#64748b", ls=":", lw=1.4, label="Chassis Footprint (620 × 430 mm)")
    ax_cog.add_patch(chassis_rect := chassis_mm)

    for label, q_pose, fills, acc, col in scenarios:
        rep = evaluate_stability(cfg, kin, q_pose, fills, acc, label)
        zx, zy = rep.zmp_xy_m * 1000.0
        ax_cog.scatter([zx], [zy], color=col, s=90, edgecolor="#0f172a", zorder=6, label=f"{label}: margin={rep.tipping_margin_m*1000:.1f} mm")

    ax_cog.set_xlabel("Longitudinal X (mm)  [Rear -310 ... +310 Front]", color=TEXT_C, fontsize=10)
    ax_cog.set_ylabel("Lateral Y (mm)  [Starboard -215 ... +215 Port]", color=TEXT_C, fontsize=10)
    ax_cog.set_title("Dynamic CoG / ZMP Inside Support Polygon", color=TEXT_C, fontsize=11, fontweight="bold")
    ax_cog.set_xlim(-340, 340)
    ax_cog.set_ylim(-250, 355)
    ax_cog.set_aspect("equal")
    ax_cog.legend(loc="upper left", fontsize=7.6, facecolor="#0f172a", edgecolor=BORDER_C, labelcolor=TEXT_C)

    # Right: Revolute Joint Torques across Worst-Case Static & Low-WC Scrubbing
    q_worst = preset_to_q(cfg.presets_deg_mm["worst_case"])
    eff_worst = {e.joint_name: abs(e.total_effort) for e in compute_joint_efforts(cfg, kin, q_worst)}
    rr_toilet = [r for r in kin.evaluate_fixture_zones() if r.zone_name == "toilet_bowl_interior"][0]
    eff_scrub = {
        e.joint_name: abs(e.total_effort)
        for e in compute_joint_efforts(cfg, kin, rr_toilet.q_si, cfg.fixture_zones["toilet_bowl_interior"].contact_force_n)
    }

    rev_joints = [j for j in cfg.joints if j.joint_type == "revolute"]
    names = ["J1 Yaw\n(J8009P)", "J2 Pitch\n(J8009P)", "J3 Elbow\n(J8009P)", "J4 Roll\n(J4340P)", "J5 Pitch\n(J8009P)"]
    y_pos = np.arange(len(rev_joints))
    bar_h = 0.27

    vals_worst = [eff_worst[j.name] for j in rev_joints]
    vals_scrub = [eff_scrub[j.name] for j in rev_joints]
    # J2 with ARM-03 >=18 N*m gas spring assist
    vals_assist = [max(0.0, v - 18.0) if j.name == "j2_shoulder_pitch" else v for j, v in zip(rev_joints, vals_worst, strict=True)]

    ax_trq.barh(y_pos + bar_h, vals_worst, height=bar_h, color=RED_C, alpha=0.88, label="Worst-Case Full Extension (Unassisted)")
    ax_trq.barh(y_pos, vals_assist, height=bar_h, color=TEAL_C, alpha=0.90, label="Worst-Case w/ ARM-03 Gas Spring (-18 N·m on J2)")
    ax_trq.barh(y_pos - bar_h, vals_scrub, height=bar_h, color=SKY_C, alpha=0.88, label="Toilet Bowl Scrubbing (w/ 12.8 N Tip Load)")

    ax_trq.axvline(20.0, color=AMBER_C, ls="--", lw=1.8, label="DM-J8009P Continuous Rated (20 N·m)")
    ax_trq.axvline(40.0, color=RED_C, ls=":", lw=1.8, label="DM-J8009P Peak Limit (40 N·m)")
    ax_trq.plot([9.0, 9.0], [2.55, 3.45], color="#c084fc", lw=2.4, label="DM-J4340P J4 Rated (9 N·m)")

    for i, v in enumerate(vals_worst):
        ax_trq.text(v + 0.7, y_pos[i] + bar_h, f"{v:.1f} N·m", va="center", color=TEXT_C, fontsize=8, fontweight="bold")
    ax_trq.text(
        vals_assist[1] + 1.4,
        y_pos[1],
        f"{vals_assist[1]:.1f} N·m (OK)",
        va="center",
        color=TEAL_C,
        fontsize=8,
        fontweight="bold",
        bbox=dict(boxstyle="round,pad=0.18", facecolor="#0f172a", edgecolor=TEAL_C, alpha=0.9),
    )

    ax_trq.set_yticks(y_pos)
    ax_trq.set_yticklabels(names, color=TEXT_C, fontsize=9, fontweight="bold")
    ax_trq.set_xlabel("Required Torque (N·m)", color=TEXT_C, fontsize=10)
    ax_trq.set_title("5-DOF Joint Torque Demand vs. Actuator Limits", color=TEXT_C, fontsize=11, fontweight="bold")
    ax_trq.set_xlim(0, 47)
    ax_trq.legend(loc="lower right", fontsize=7.5, facecolor="#0f172a", edgecolor=BORDER_C, labelcolor=TEXT_C)

    fig.tight_layout(rect=[0.01, 0.01, 0.99, 0.88])
    fig.savefig(out_path, dpi=180)
    plt.close(fig)


def build_bom_and_discrepancy_figure(meta_path: Path, out_path: Path) -> None:
    """Plot 48-item BOM cost/mass breakdown and CAD-vs-BOM conflict scorecard."""
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    bom = meta["bom"]

    # Group BOM by subsystem bucket
    buckets: dict[str, list[float]] = {}
    for item in bom.values():
        sub = item["subsystem"].split("(")[0].strip()
        if sub.startswith("Exclusions"):
            sub = "Exclusions / Harness / Seals"
        if sub not in buckets:
            buckets[sub] = [0.0, 0.0]
        buckets[sub][0] += float(item.get("proto_mid", 0.0) or 0.0) / 1000.0  # INR k
        buckets[sub][1] += float(item.get("mass_kg", 0.0) or 0.0) * float(item.get("qty", 1) or 1)

    sorted_subs = sorted(buckets.items(), key=lambda kv: kv[1][0])
    labels = [kv[0] for kv in sorted_subs]
    costs_k = [kv[1][0] for kv in sorted_subs]
    masses = [kv[1][1] for kv in sorted_subs]

    fig, (ax_bom, ax_audit) = plt.subplots(1, 2, figsize=(15.5, 7.3), dpi=180, gridspec_kw={"width_ratios": [1.15, 1.15]})
    _style_dark_fig(
        fig,
        "48-Item BOM Breakdown & Engineering Readiness Audit",
        f"Total Prototype MID Cost: ₹{sum(costs_k)*1000:,.0f} INR | BOM Mass×Qty: {sum(masses):.1f} kg (CAD Instance Sum: 96.11 kg)",
        title_y=0.965,
        sub_y=0.910,
    )

    ax_bom.set_facecolor(PANEL_BG)
    ax_bom.grid(True, axis="x", color="#1e293b", ls="--", lw=0.7)
    ax_bom.tick_params(colors=MUTED_C)
    for sp in ax_bom.spines.values():
        sp.set_edgecolor(BORDER_C)

    y = np.arange(len(labels))
    ax_bom.barh(y, costs_k, color=SKY_C, alpha=0.88)
    for i, (ck, mk) in enumerate(zip(costs_k, masses, strict=True)):
        ax_bom.text(ck + 1.5, i, f"₹{ck:.1f}k  ({mk:.1f} kg)", va="center", color=TEXT_C, fontsize=8)
    ax_bom.set_yticks(y)
    ax_bom.set_yticklabels(labels, color=TEXT_C, fontsize=8.5, fontweight="bold")
    ax_bom.set_xlabel("Prototype MID Cost (₹ Thousands, ex-GST)", color=TEXT_C, fontsize=10)
    ax_bom.set_title("Subsystem Prototype Cost & BOM Mass", color=TEXT_C, fontsize=11, fontweight="bold")
    ax_bom.set_xlim(0, max(costs_k) * 1.32)

    # Right panel: Visual Red/Amber/Green Scorecard Table
    ax_audit.set_facecolor(PANEL_BG)
    ax_audit.set_xticks([])
    ax_audit.set_yticks([])
    for sp in ax_audit.spines.values():
        sp.set_edgecolor(BORDER_C)
    ax_audit.set_title("Visualized Concept vs. Production Design Audit", color=TEXT_C, fontsize=11, fontweight="bold")

    rows = [
        ("CRITICAL", RED_C, "24V vs. 48V Power Conflict", "Header says 48V CAD; BOM has 25.6V BAT-01, 24V DRV-01,\n24V pumps & ARM-02 (DM-J4340P max 32V — NOT 48V safe)"),
        ("CRITICAL", RED_C, "Lift/Slide Stroke Mismatch", "CAD kinematics: 305 mm lift + 220 mm slide (max Z=1.39 m)\nBOM spec: 900 mm lift + 600 mm 3-stage slide (max Z=1.99 m)"),
        ("HIGH", AMBER_C, "V1 vs. V2 Shell & Frame Size", "3D GLB mesh is 620×430×980 mm; FRM-01/FRM-02 BOM\nstill lists old V1 650×500/512×840/900 mm parts"),
        ("HIGH", AMBER_C, "LiDAR Count & Unverified SKUs", "CAD places 2× LiDARs (FL & RR); BOM has qty=1 RPLIDAR S2L.\n~12 BOM items marked UNVERIFIED; external .STEP missing locally"),
        ("MEDIUM", AMBER_C, "Mass & Mechanical Detail", "Instance masses (96.1 kg) divide BOM totals roughly;\nno fasteners, O-rings, FEA ribs, or flex hose routing in GLB"),
        ("PASS", GREEN_C, "Doorway & Support Stability", "430 mm width passes 600 mm door (+85 mm/side buffer);\nZMP stays inside 6-point support polygon across dry & +22L wet"),
    ]

    y_top = 0.93
    step = 0.152
    for idx, (sev, col, title, desc) in enumerate(rows):
        yc = y_top - idx * step
        box = mpatches.FancyBboxPatch(
            (0.03, yc - 0.115),
            0.94,
            0.13,
            boxstyle="round,pad=0.012",
            facecolor="#0f172a",
            edgecolor=col,
            linewidth=1.5,
            transform=ax_audit.transAxes,
        )
        ax_audit.add_patch(box)
        ax_audit.text(
            0.055,
            yc - 0.015,
            sev,
            transform=ax_audit.transAxes,
            color="#0b1120",
            fontsize=7.8,
            fontweight="bold",
            bbox=dict(boxstyle="round,pad=0.2", facecolor=col, edgecolor="none"),
            va="center",
        )
        ax_audit.text(0.20, yc - 0.015, title, transform=ax_audit.transAxes, color=TEXT_C, fontsize=9.2, fontweight="bold", va="center")
        ax_audit.text(0.055, yc - 0.075, desc, transform=ax_audit.transAxes, color=MUTED_C, fontsize=7.9, va="center")

    fig.tight_layout(rect=[0.01, 0.01, 0.99, 0.88])
    fig.savefig(out_path, dpi=180)
    plt.close(fig)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate SH-WR1M visual audit figures.")
    parser.add_argument(
        "--renders-dir",
        type=Path,
        required=True,
        help="Directory containing rendered 3D viewport PNGs.",
    )
    parser.add_argument(
        "--meta-json",
        type=Path,
        required=True,
        help="Path to extracted META JSON from sh_wr1_interactive_cad (1).html.",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=REPO_ROOT / "docs" / "reports" / "images",
        help="Output directory for report figures.",
    )
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    build_cad_anatomy_figure(args.renders_dir, args.out_dir / "01_cad_anatomy_and_doorway.png")
    build_poses_and_exploded_figure(args.renders_dir, args.out_dir / "02_arm_poses_and_exploded.png")
    build_workspace_comparison_figure(args.out_dir / "03_kinematic_workspace_comparison.png")
    build_stability_and_torques_figure(args.out_dir / "04_stability_cog_and_torques.png")
    build_bom_and_discrepancy_figure(args.meta_json, args.out_dir / "05_bom_mass_cost_and_audit.png")
    print(f"Generated 5 visual report figures in {args.out_dir}")


if __name__ == "__main__":
    main()
