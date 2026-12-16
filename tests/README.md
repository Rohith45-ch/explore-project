# Automated Verification Suite (`tests/`)

Automated `pytest` test modules verifying SH-WR1M kinematics, stability, URDF synchronization, perception gating, and sanitation FSM interlocks.

| Test File | What It Verifies |
| --- | --- |
| [`test_kinematics.py`](test_kinematics.py) | `SE(3)` forward kinematics, `6×6` Jacobian, manipulability, workspace reachability, and chassis self-collision guarding |
| [`test_stability_and_torques.py`](test_stability_and_torques.py) | CoG/ZMP support-polygon tipping margins across tank fill states, `600 mm` doorway clearance, and `J1–J5` joint torque limits |
| [`test_urdf_and_configs.py`](test_urdf_and_configs.py) | Synchronization between `sim/config/sh_wr1m_params.yaml` and generated `sh_wr1m.urdf`, plus YAML config schemas |
| [`test_perception_and_fsm.py`](test_perception_and_fsm.py) | Specular depth confidence filtering, fixture-to-tool routing, and cross-contamination / wrist-lock FSM safety interlocks |

## Run All Tests

```bash
pytest
```
