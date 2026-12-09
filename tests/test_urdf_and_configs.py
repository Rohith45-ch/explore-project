"""Tests validating URDF synchronization and YAML/XML repository configs."""

from __future__ import annotations

from pathlib import Path
import xml.etree.ElementTree as ET

import yaml

from sh_wr1_sim import load_config
from sh_wr1_sim.urdf_generator import DEFAULT_URDF_OUTPUT, build_urdf_xml

REPO_ROOT = Path(__file__).resolve().parents[1]


def test_urdf_matches_yaml_single_source_of_truth() -> None:
    cfg = load_config()
    expected_xml = build_urdf_xml(cfg)
    actual_xml = DEFAULT_URDF_OUTPUT.read_text(encoding="utf-8")
    assert actual_xml == expected_xml

    root = ET.fromstring(actual_xml)
    joint_map = {j.attrib["name"]: j for j in root.findall("joint")}
    for spec in cfg.joints:
        assert spec.name in joint_map
        j_el = joint_map[spec.name]
        assert j_el.attrib["type"] == spec.joint_type
        xyz = [float(v) for v in j_el.find("origin").attrib["xyz"].split()]
        assert xyz == [round(float(v), 5) for v in spec.origin_xyz]

    for lidar in cfg.lidars:
        assert f"{lidar.name}_joint" in joint_map


def test_xml_and_yaml_configs_parse_cleanly() -> None:
    xml_files = [
        REPO_ROOT / "ros2_ws/src/sh_wr1_description/package.xml",
        REPO_ROOT / "ros2_ws/src/sh_wr1_description/urdf/sh_wr1m.urdf",
        REPO_ROOT / "ros2_ws/src/sh_wr1_description/urdf/sh_wr1m.urdf.xacro",
    ]
    for path in xml_files:
        ET.parse(path)

    yaml_files = [
        REPO_ROOT / "sim/config/sh_wr1m_params.yaml",
        REPO_ROOT / "electronics/bus_topology.yaml",
        REPO_ROOT / "perception/config/pipeline_config.yaml",
        REPO_ROOT / "ros2_ws/src/sh_wr1_description/config/ros2_controllers.yaml",
    ]
    for path in yaml_files:
        data = yaml.safe_load(path.read_text(encoding="utf-8"))
        assert isinstance(data, dict) and len(data) > 0
