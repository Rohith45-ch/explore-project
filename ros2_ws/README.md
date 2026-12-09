# ROS 2 Workspace (`ros2_ws/`)

Target distribution: **ROS 2 Humble / Jazzy** (`ament_cmake` + `ros2_control`).

## Packages

- [`src/sh_wr1_description`](src/sh_wr1_description/package.xml): Robot URDF/Xacro model (`SH-WR1M`), `ros2_control` controller configuration for the differential drive base, Z-axis Pocket Slide, and 5-DOF arm (`J1–J5`), plus RViz/state-publisher launch description.

## Build & Visualize (when ROS 2 is sourced)

```bash
cd ros2_ws
colcon build --packages-select sh_wr1_description
source install/setup.bash
ros2 launch sh_wr1_description display.launch.py
```

To regenerate the standalone URDF from `sim/config/sh_wr1m_params.yaml`:

```bash
PYTHONPATH=sim python3 -m sh_wr1_sim.urdf_generator
```
