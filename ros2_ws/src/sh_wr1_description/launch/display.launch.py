"""Launch robot_state_publisher and joint_state_publisher for SH-WR1M."""

from pathlib import Path

from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node


def generate_launch_description() -> LaunchDescription:
    pkg_dir = Path(__file__).resolve().parents[1]
    default_urdf = str(pkg_dir / "urdf" / "sh_wr1m.urdf")

    model_arg = DeclareLaunchArgument(
        name="model",
        default_value=default_urdf,
        description="Absolute path to SH-WR1M URDF file",
    )

    with open(default_urdf, "r", encoding="utf-8") as handle:
        robot_desc = handle.read()

    return LaunchDescription(
        [
            model_arg,
            Node(
                package="robot_state_publisher",
                executable="robot_state_publisher",
                parameters=[{"robot_description": robot_desc, "model": LaunchConfiguration("model")}],
            ),
            Node(
                package="joint_state_publisher_gui",
                executable="joint_state_publisher_gui",
            ),
        ]
    )
