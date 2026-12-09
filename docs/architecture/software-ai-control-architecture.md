# Software, AI, Perception & Control Architecture (`SH-WR1`)

**Status:** Baseline Architecture Specification (ROS 2 Humble / Jazzy Target)

This document defines the unified software topology integrating autonomous navigation, 5-DOF + Z-lift manipulation, reflective-surface computer vision, AI sanitation sequencing, and Hardware-in-the-Loop (HIL) simulation.

---

## 1. End-to-End System Topology

```mermaid
flowchart TD
    AI["AI Task Planner & Behavior Tree<br/>(Sanitation Sequence & Recovery)"] --> NAV["Autonomous Navigation<br/>(Nav2 + SLAM + Wet-Floor Traction)"]
    AI --> ARM["Manipulator & Z-Lift Control<br/>(MoveIt 2 + Singularity Avoidance)"]
    AI --> DECK["Floor Deck & Fluidics Controller<br/>(Scrub, Squeegee, Pumps, Tool Lock)"]
    CV["Computer Vision & Surface Profiling<br/>(Segmentation, Cleanliness, Specular Filter)"] --> AI
    CV --> ARM
    CV --> NAV
    NAV --> HAL["Real-Time Hardware / HIL Bridge<br/>(ros2_control + CAN-FD / Gazebo / Isaac Sim)"]
    ARM --> HAL
    DECK --> HAL
    SAF["Safety & Interlock Supervisor<br/>(CoG Guard, Self-Collision, E-Stop)"] --> HAL
```

---

## 2. Core Software Streams

### 2.1 Autonomous Navigation (`Nav2` + SLAM)
- **Localization & Mapping:** `360°` LiDAR SLAM fused with IMU and differential wheel odometry.
- **Constrained Maneuvering:** Zero-radius in-place rotation inside washroom stalls; doorway negotiation controller verifying footprint orientation against `600 mm` partition openings.
- **Wet-Floor Traction Compensation:** Slip estimator comparing wheel encoder velocity against IMU/LiDAR odometry to throttle acceleration/deceleration ramps and prevent CoG destabilization on wet tile.

### 2.2 Manipulator & Z-Lift Kinematics (`MoveIt 2` + Custom Guarding)
- **6-Axis Composite Chain:** `z_lift_joint` (prismatic Pocket Slide) + `j1_shoulder_yaw` → `j2_shoulder_pitch` → `j3_elbow_pitch` → `j4_wrist_roll` → `j5_wrist_pitch`.
- **Singularity Avoidance & Damped Least Squares (DLS):** Continuous Jacobian conditioning monitor (`σ_min(J)`) triggering Z-lift elevation re-centering before wrist/shoulder singularities occur.
- **Kinematic Guarding:** Dynamic self-collision distance check against the `620 × 430 × 980 mm` chassis envelope and fixture collision octomap/mesh.
- **Dynamic CoG Guard:** Real-time tipping-margin check incorporating active fluid tank fill estimates before committing high-extension trajectories.

### 2.3 Computer Vision & Surface Profiling (`perception/`)
- **Sanitary Ware Instance Segmentation:** Classifies floor, wall junctions, toilet bowls/seats, urinals, vanity counters, basins, mirrors, glass partitions, stall doors, and physical debris.
- **Reflective / Transparent Surface Handling:** Fuses RGB/depth confidence filtering with geometric plane priors (mirror/glass normal estimation) to prevent phantom depth holes from corrupting arm approach trajectories.
- **Multi-Spectral Cleanliness Inspection:** Pre-clean vs. post-clean surface residue scoring to decide re-scrub loops vs. cycle completion.

### 2.4 High-Level AI Task Planner & Recovery (`control/`)
- **State Machine / Behavior Tree:** Orchestrates facility entry → obstacle/debris check → stall door actuation → fixture inspection → segregated tool dock/exchange → sanitation execution → post-clean inspection → floor scrub & squeegee exit.
- **Failure-Mode Handling & Dynamic Recovery:**
  - Tool lock verification failure → re-seat retry → safe abort & dock alert.
  - Persistent residue after `N` passes → adjust contact pressure / dwell time or flag manual intervention.
  - Unexpected person entry / doorway occlusion → immediate safe-pause, arm retract to home envelope, exit yield.

---

## 3. ROS 2 Interface Summary

| Node / Subsystem | Primary Topics / Actions | Rate / Mode | Implementation Path |
| --- | --- | --- | --- |
| `sh_wr1_description` | `/robot_description`, `/tf`, `/tf_static` | Continuous | `ros2_ws/src/sh_wr1_description/` |
| `ros2_control` Hardware / Sim | `/joint_states`, `/arm_controller/follow_joint_trajectory`, `/z_lift_controller/commands`, `/diff_drive_controller/cmd_vel` | `100–500 Hz` | `ros2_ws/src/sh_wr1_description/config/ros2_controllers.yaml` |
| Perception Pipeline | `/perception/fixtures`, `/perception/cleanliness_score`, `/perception/debris_detections` | `10–30 Hz` | `perception/sh_wr1_perception/` |
| Sanitation Supervisor | `/sanitation/state`, `/sanitation/execute_cycle` | Event / `10 Hz` | `control/sh_wr1_control/` |
