"""Generate standalone URDF from sh_wr1m_params.yaml as single source of truth."""

from __future__ import annotations

from pathlib import Path
from xml.dom import minidom
import xml.etree.ElementTree as ET

from .config import RobotConfig, load_config

DEFAULT_URDF_OUTPUT = (
    Path(__file__).resolve().parents[2]
    / "ros2_ws"
    / "src"
    / "sh_wr1_description"
    / "urdf"
    / "sh_wr1m.urdf"
)


def _fmt(vals: list[float] | tuple[float, ...]) -> str:
    return " ".join(f"{float(v):.5f}" for v in vals)


def _add_box_visual_and_collision(
    link_el: ET.Element,
    size_xyz: tuple[float, float, float],
    origin_xyz: tuple[float, float, float],
    material_name: str,
) -> None:
    for tag in ("visual", "collision"):
        el = ET.SubElement(link_el, tag)
        ET.SubElement(el, "origin", xyz=_fmt(origin_xyz), rpy="0 0 0")
        geom = ET.SubElement(el, "geometry")
        ET.SubElement(geom, "box", size=_fmt(size_xyz))
        if tag == "visual":
            ET.SubElement(el, "material", name=material_name)


def _add_cylinder_visual_and_collision(
    link_el: ET.Element,
    radius: float,
    length: float,
    origin_xyz: tuple[float, float, float],
    origin_rpy: tuple[float, float, float],
    material_name: str,
) -> None:
    for tag in ("visual", "collision"):
        el = ET.SubElement(link_el, tag)
        ET.SubElement(el, "origin", xyz=_fmt(origin_xyz), rpy=_fmt(origin_rpy))
        geom = ET.SubElement(el, "geometry")
        ET.SubElement(geom, "cylinder", radius=f"{radius:.5f}", length=f"{length:.5f}")
        if tag == "visual":
            ET.SubElement(el, "material", name=material_name)


def _add_inertial(
    link_el: ET.Element,
    mass_kg: float,
    com_xyz: tuple[float, float, float],
) -> None:
    inertial = ET.SubElement(link_el, "inertial")
    ET.SubElement(inertial, "origin", xyz=_fmt(com_xyz), rpy="0 0 0")
    ET.SubElement(inertial, "mass", value=f"{mass_kg:.4f}")
    ixx = max(1e-4, 0.02 * mass_kg)
    ET.SubElement(
        inertial,
        "inertia",
        ixx=f"{ixx:.5f}",
        ixy="0.0",
        ixz="0.0",
        iyy=f"{ixx:.5f}",
        iyz="0.0",
        izz=f"{ixx:.5f}",
    )


def build_urdf_xml(config: RobotConfig) -> str:
    """Build a valid REP-103 URDF string matching SH-WR1M CAD dimensions & joints."""
    robot = ET.Element("robot", name="sh_wr1m")

    materials = {
        "chassis_white": "0.88 0.90 0.92 1.0",
        "dark_slate": "0.18 0.22 0.26 1.0",
        "accent_teal": "0.05 0.58 0.62 1.0",
        "rubber_black": "0.10 0.10 0.12 1.0",
    }
    for name, rgba in materials.items():
        mat = ET.SubElement(robot, "material", name=name)
        ET.SubElement(mat, "color", rgba=rgba)

    ET.SubElement(robot, "link", name="base_footprint")

    base_link = ET.SubElement(robot, "link", name="base_link")
    _add_inertial(base_link, config.dry_mass_kg, tuple(config.dry_cog_m))
    for box in config.collision_boxes:
        size = tuple(box.max_m - box.min_m)
        center = tuple(0.5 * (box.max_m + box.min_m))
        mat_name = "chassis_white" if box.name == "lower_chassis_and_bumper" else "dark_slate"
        _add_box_visual_and_collision(base_link, size, center, mat_name)

    j_base = ET.SubElement(robot, "joint", name="base_footprint_to_base_link", type="fixed")
    ET.SubElement(j_base, "parent", link="base_footprint")
    ET.SubElement(j_base, "child", link="base_link")
    ET.SubElement(j_base, "origin", xyz="0 0 0", rpy="0 0 0")

    for side, sign in (("left", 1.0), ("right", -1.0)):
        wlink = ET.SubElement(robot, "link", name=f"{side}_wheel_link")
        _add_inertial(wlink, 2.7, (0.0, 0.0, 0.0))
        _add_cylinder_visual_and_collision(
            wlink,
            config.wheel_radius_m,
            config.wheel_width_m,
            (0.0, 0.0, 0.0),
            (1.5708, 0.0, 0.0),
            "rubber_black",
        )
        wjoint = ET.SubElement(robot, "joint", name=f"{side}_wheel_joint", type="continuous")
        ET.SubElement(wjoint, "parent", link="base_link")
        ET.SubElement(wjoint, "child", link=f"{side}_wheel_link")
        ET.SubElement(
            wjoint,
            "origin",
            xyz=f"{config.drive_wheel_x_m:.5f} {sign * config.wheel_track_m / 2.0:.5f} {config.wheel_radius_m:.5f}",
            rpy="0 0 0",
        )
        ET.SubElement(wjoint, "axis", xyz="0 1 0")

    # Front rotary floor scrub deck & rear curved V-squeegee
    scrub = ET.SubElement(robot, "link", name="scrub_deck_link")
    _add_inertial(scrub, 5.5, (0.0, 0.0, 0.0))
    _add_cylinder_visual_and_collision(scrub, 0.150, 0.050, (0.0, 0.0, 0.025), (0.0, 0.0, 0.0), "accent_teal")
    j_scrub = ET.SubElement(robot, "joint", name="scrub_deck_fixed_joint", type="fixed")
    ET.SubElement(j_scrub, "parent", link="base_link")
    ET.SubElement(j_scrub, "child", link="scrub_deck_link")
    ET.SubElement(j_scrub, "origin", xyz="0.075 0 0", rpy="0 0 0")

    squeegee = ET.SubElement(robot, "link", name="rear_squeegee_link")
    _add_inertial(squeegee, 1.6, (0.0, 0.0, 0.0))
    _add_box_visual_and_collision(squeegee, (0.08, 0.36, 0.05), (0.0, 0.0, 0.025), "dark_slate")
    j_sq = ET.SubElement(robot, "joint", name="rear_squeegee_fixed_joint", type="fixed")
    ET.SubElement(j_sq, "parent", link="base_link")
    ET.SubElement(j_sq, "child", link="rear_squeegee_link")
    ET.SubElement(j_sq, "origin", xyz="-0.21 0 0", rpy="0 0 0")

    # Dual diagonal LiDAR frames (FL & RR) from CAD Studio
    for lidar in config.lidars:
        l_link = ET.SubElement(robot, "link", name=lidar.name)
        _add_inertial(l_link, 0.19, (0.0, 0.0, 0.0))
        _add_cylinder_visual_and_collision(l_link, 0.0385, 0.0385, (0.0, 0.0, 0.0), (0.0, 0.0, 0.0), "accent_teal")
        l_joint = ET.SubElement(robot, "joint", name=f"{lidar.name}_joint", type="fixed")
        ET.SubElement(l_joint, "parent", link="base_link")
        ET.SubElement(l_joint, "child", link=lidar.name)
        ET.SubElement(l_joint, "origin", xyz=_fmt(lidar.xyz_m), rpy="0 0 0")

    # 7-DOF starboard-pocket kinematic chain: LFT-01 + LFT-02 + J1..J5
    parent_link = "base_link"
    for joint in config.joints:
        link_el = ET.SubElement(robot, "link", name=joint.link_name)
        _add_inertial(link_el, joint.link_mass_kg, tuple(joint.link_com_local_m))
        if joint.name in {"lft_01_vertical_lift", "j1_shoulder_yaw"}:
            _add_cylinder_visual_and_collision(
                link_el,
                joint.capsule_radius_m,
                joint.link_length_m,
                (0.0, 0.0, joint.link_length_m / 2.0),
                (0.0, 0.0, 0.0),
                "dark_slate" if "lft" in joint.name else "accent_teal",
            )
        else:
            _add_cylinder_visual_and_collision(
                link_el,
                joint.capsule_radius_m,
                joint.link_length_m,
                (joint.link_length_m / 2.0, 0.0, 0.0),
                (0.0, 1.5708, 0.0),
                "accent_teal" if "wrist" in joint.name else "dark_slate",
            )

        j_el = ET.SubElement(robot, "joint", name=joint.name, type=joint.joint_type)
        ET.SubElement(j_el, "parent", link=parent_link)
        ET.SubElement(j_el, "child", link=joint.link_name)
        ET.SubElement(j_el, "origin", xyz=_fmt(joint.origin_xyz), rpy="0 0 0")
        ET.SubElement(j_el, "axis", xyz=_fmt(joint.axis_xyz))
        ET.SubElement(
            j_el,
            "limit",
            lower=f"{joint.lower_limit:.5f}",
            upper=f"{joint.upper_limit:.5f}",
            effort=f"{joint.max_effort:.2f}",
            velocity="1.5",
        )
        parent_link = joint.link_name

    # Quick-change end-effector tip
    ee_link = ET.SubElement(robot, "link", name=config.tool_link_name)
    _add_inertial(ee_link, config.tool_mass_kg, tuple(config.tool_com_local_m))
    _add_cylinder_visual_and_collision(
        ee_link,
        config.tool_capsule_radius_m,
        0.085,
        (-0.0425, 0.0, 0.0),
        (0.0, 1.5708, 0.0),
        "accent_teal",
    )
    j_ee = ET.SubElement(robot, "joint", name="ee_tool_mount_joint", type="fixed")
    ET.SubElement(j_ee, "parent", link=parent_link)
    ET.SubElement(j_ee, "child", link=config.tool_link_name)
    ET.SubElement(j_ee, "origin", xyz=_fmt(config.tool_origin_xyz), rpy="0 0 0")

    raw_xml = ET.tostring(robot, encoding="unicode")
    pretty = minidom.parseString(raw_xml).toprettyxml(indent="  ")
    return "\n".join(line for line in pretty.splitlines() if line.strip()) + "\n"


def write_urdf(
    config: RobotConfig | None = None,
    output_path: str | Path | None = None,
) -> Path:
    """Generate and write SH-WR1M URDF file, returning its path."""
    cfg = config if config is not None else load_config()
    out = Path(output_path) if output_path is not None else DEFAULT_URDF_OUTPUT
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(build_urdf_xml(cfg), encoding="utf-8")
    return out


if __name__ == "__main__":
    written = write_urdf()
    print(f"Wrote SH-WR1M URDF to {written}")
