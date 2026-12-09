"""SH-WR1 Phase 3 kinematics, stability, torque, and URDF generation package."""

from .config import RobotConfig, load_config
from .kinematics import ManipulatorKinematics
from .stability import evaluate_doorway_clearance, evaluate_stability
from .torques import compute_joint_efforts

__all__ = [
    "ManipulatorKinematics",
    "RobotConfig",
    "compute_joint_efforts",
    "evaluate_doorway_clearance",
    "evaluate_stability",
    "load_config",
]
