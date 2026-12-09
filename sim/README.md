# Phase 3: Kinematics, Stability & Collision Simulation (`sim/`)

This directory implements the Phase 3 digital evaluation suite for the **SH-WR1M** Monolith reference platform prior to Gazebo / Isaac Sim HIL deployment and Prototype v1 hardware freeze.

## Single Source of Truth

All geometric dimensions, joint kinematics, mass budgets, fluid tank configurations, and target washroom fixture zones are defined in:

- [`config/sh_wr1m_params.yaml`](config/sh_wr1m_params.yaml)

> **Parameter Provenance:** The overall chassis envelope (`620 mm × 430 mm × 980 mm`), `600 mm` partition doorway requirement, 5-DOF + Z-lift chain (`J1–J5` + Pocket Slide), differential drive + castors layout, and three fluid tank volumes come from the SH-WR1 System Reference Document. Detailed link lengths, link masses, tank liter capacities, and actuator torque ratings are **Phase 3 initial simulation baselines** pending final CAD export and BOM freeze.

## Analytical Modules (`sh_wr1_sim/`)

- `config.py`: Loads and validates `sh_wr1m_params.yaml`.
- `kinematics.py`: Homogeneous-transform forward kinematics (`4×4` SE(3)), numerical/geometric `6×6` Jacobian for `Z-lift + J1–J5`, manipulability / singularity proximity (`σ_min`), workspace reachability checking across target washroom fixture zones, and capsule-vs-chassis self-collision guarding.
- `stability.py`: Dynamic Centre-of-Gravity (CoG) & Zero-Moment Point (ZMP) tipping margin over the wheel/castor support polygon under variable fluid tank fill states, arm configurations, and base linear accelerations, plus `600 mm` doorway orientation clearance analysis.
- `torques.py`: Static gravity + external contact-force torque computation for `J1–J5` and axial load on `Z-lift` using `J^T * F_ext` and link gravity moments.
- `urdf_generator.py`: Generates `ros2_ws/src/sh_wr1_description/urdf/sh_wr1m.urdf` directly from `sh_wr1m_params.yaml` so simulation and ROS 2 descriptions stay strictly synchronized.

## Running the Phase 3 Analysis

```bash
python3 sim/scripts/run_phase3_analysis.py
```
