export const OPERATION_MODES = {
  IDLE: { label: 'IDLE', colorHex: 0x38bdf8, badgeClass: 'mode-idle', desc: 'Standby · Arm stowed · Shutter closed · Base stationary' },
  MANUAL: { label: 'MANUAL CONTROL', colorHex: 0xa855f7, badgeClass: 'mode-manual', desc: 'Direct engineering override · Manual joints, drive & pumps' },
  AUTONOMOUS_NAV: { label: 'AUTONOMOUS NAV', colorHex: 0x22d3ee, badgeClass: 'mode-nav', desc: 'Simulated swerve transit · Scrubber lifted +22 mm · CAM-V1 active' },
  FLOOR_CLEANING: { label: 'FLOOR CLEANING (V1)', colorHex: 0x10b981, badgeClass: 'mode-scrub', desc: '4-brush active scrub · T1 detergent spray · PVA recovery' },
  ARM_CLEANING: { label: 'ARM CLEANING (V2)', colorHex: 0x14b8a6, badgeClass: 'mode-arm', desc: 'Base locked (v=0) · Empty stall verified · Fixture cleaning stroke' },
  CAMERA_INSPECTION: { label: 'CAMERA INSPECTION', colorHex: 0x3b82f6, badgeClass: 'mode-cam', desc: 'Dual Orbbec 335Le RGB-D inspection · In-memory RAM processing' },
  MAINTENANCE: { label: 'MAINTENANCE', colorHex: 0xf59e0b, badgeClass: 'mode-maint', desc: 'Service access pose · Panels translucent · Pumps off' },
  EMERGENCY_STOP: { label: 'EMERGENCY STOP', colorHex: 0xef4444, badgeClass: 'mode-estop', desc: 'HARDWARE E-STOP SIMULATED · All actuators, pumps & drive halted' },
};

export const TANK_SPECS = {
  'TNK-T1': { name: 'Tank T1 — Neutral Detergent', short: 'T1 Detergent', capL: 6.0, rateLps: 0.015, color: '#3b82f6', outlet: 'Scrubber Spray Bar & Basin Line' },
  'TNK-T2': { name: 'Tank T2 — HOCl Disinfectant', short: 'T2 HOCl', capL: 7.0, rateLps: 0.012, color: '#10b981', outlet: 'Dedicated Right HOCl Mist Line' },
  'TNK-T3': { name: 'Tank T3 — Acid Descaler', short: 'T3 Acid', capL: 2.0, rateLps: 0.008, color: '#f97316', outlet: 'Dedicated Left PTFE/Viton Acid Nozzle' },
  'TNK-T4': { name: 'Tank T4 — Glass Cleaner', short: 'T4 Glass', capL: 1.0, rateLps: 0.006, color: '#a855f7', outlet: 'Dedicated Right Glass Mist Nozzle' },
};

export const JOINT_LIMITS = [
  { id: 'J1', name: 'J1 (RS04 Yaw)', min: -170, max: 170 },
  { id: 'J2', name: 'J2 (RS04 Pitch)', min: -135, max: 85 },
  { id: 'J3', name: 'J3 (RS03 Elbow)', min: -165, max: 170 },
  { id: 'J4', name: 'J4 (RS03 Roll)', min: -180, max: 180 },
  { id: 'J5', name: 'J5 (RS02 Wrist)', min: -170, max: 120 },
  { id: 'J6', name: 'J6 (RS02 Tool)', min: -180, max: 180 },
];

export const EXTENDED_ARM_POSES = {
  home: { label: 'Home / Stowed', joints_deg: [0, -98, 162, 0, -154, 0], shutterOpen: false, status: 'PROPOSED / UNVERIFIED KINEMATICS' },
  safe_folded: { label: 'Safe Folded Lock', joints_deg: [0, -108, 168, 0, -150, 0], shutterOpen: false, status: 'PROVISIONAL / SAFE ENVELOPE' },
  inspection: { label: 'Inspection Pose', joints_deg: [0, -28, 36, 0, -18, 0], shutterOpen: true, status: 'PROVISIONAL / UNVERIFIED KINEMATICS' },
  fixture_clean: { label: 'Cleaning Position', joints_deg: [0, -15, -25, 0, -10, 0], shutterOpen: true, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
  high_mirror: { label: 'High Mirror Wipe', joints_deg: [0, 55, -25, 0, -30, 0], shutterOpen: true, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
  pod_dip: { label: 'Pod Dip (Center)', joints_deg: [0, -72, 118, 0, -136, 0], shutterOpen: false, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
  extended: { label: 'Extended Forward', joints_deg: [0, 0, 0, 0, 0, 0], shutterOpen: true, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
  side_reach: { label: 'Sideways Reach (-Y)', joints_deg: [-90, 0, 0, 0, 0, 0], shutterOpen: true, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
};

export function createSimulationState(DB) {
  return {
    mode: 'IDLE',
    prevModeBeforeEStop: 'IDLE',
    eStopActive: false,
    simPlaying: false,
    simSpeed: 1.0,
    timelineSec: 0,
    timelineDuration: 60,
    statusLog: 'Simulator ready · Software simulation only (no hardware connected).',

    // Selection & Visuals
    selectedId: null,
    hoveredId: null,
    isolatedId: null,
    isolatedSubsystem: null,
    hiddenIds: new Set(),
    transparencyMode: false,
    explodeFactor: 0,
    targetExplodeFactor: 0,
    sectionCutEnabled: false,
    sectionAxis: 'Z',
    sectionPosMm: 600,
    showDimensions: true,
    showCG: true,
    showBBox: false,
    showCollisions: false,
    showFK: true,
    showSimEnv: false,
    measureMode: false,
    measurePts: [],
    orthoMode: false,

    // Arm & Shutter
    armJoints: [...DB.armPoses.stowed.joints_deg],
    targetArmJoints: [...DB.armPoses.stowed.joints_deg],
    armSmoothing: false,
    shutterOpen: false,
    occupancyState: 'EMPTY', // EMPTY | OCCUPIED | UNCERTAIN
    isCustomArmPose: false,

    // Cameras
    showBaseCamFrustum: false,
    showArmCamFrustum: false,
    showDepthGrid: false,

    // Scrubber & Mobility
    brushesEnabled: [true, true, true, true],
    brushesSpinning: false,
    scrubberLifted: false,
    swerveAngleDeg: 0,
    crabDemo: false,
    driveSpeedMps: 0,
    robotTravelEnabled: false,
    followRobotCamera: false,
    robotWorldX: 0,
    robotWorldZ: 0,
    robotYawRad: 0,

    // Chemicals & Tanks
    tankLevels: { 'TNK-T1': 1, 'TNK-T2': 1, 'TNK-T3': 1, 'TNK-T4': 1 },
    pumpsActive: { 'TNK-T1': false, 'TNK-T2': false, 'TNK-T3': false, 'TNK-T4': false },
    activeCGCaseId: 'CASE-01',
  };
}

/**
 * Enforce fail-closed safety interlocks:
 * 1. E-STOP stops everything and closes shutter.
 * 2. Occupancy != EMPTY forces shutter CLOSED (uncertain != empty).
 * 3. Acid (T3) and HOCl (T2) never dispense simultaneously.
 */
export function enforceSafetyInterlocks(state) {
  if (state.eStopActive) {
    state.simPlaying = false;
    state.brushesSpinning = false;
    state.crabDemo = false;
    state.driveSpeedMps = 0;
    state.shutterOpen = false;
    Object.keys(state.pumpsActive).forEach((k) => {
      state.pumpsActive[k] = false;
    });
    return;
  }

  if (state.occupancyState !== 'EMPTY' && state.shutterOpen) {
    state.shutterOpen = false;
    state.statusLog = `FAIL-CLOSED INTERLOCK: Occupancy ${state.occupancyState} -> Arm inspection shutter locked CLOSED.`;
  }

  if (state.pumpsActive['TNK-T3'] && state.pumpsActive['TNK-T2']) {
    state.pumpsActive['TNK-T2'] = false;
    state.statusLog = 'SEGREGATION INTERLOCK: Acid (T3) and HOCl (T2) cannot run together.';
  }

  Object.keys(state.tankLevels).forEach((tid) => {
    if (state.tankLevels[tid] <= 0.002 && state.pumpsActive[tid]) {
      state.pumpsActive[tid] = false;
      state.statusLog = `${TANK_SPECS[tid].short} empty — pump stopped.`;
    }
  });
}

export function applyOperationMode(state, modeKey, callbacks) {
  if (modeKey === 'EMERGENCY_STOP') {
    if (!state.eStopActive) {
      state.prevModeBeforeEStop = state.mode;
    }
    state.eStopActive = true;
    state.mode = 'EMERGENCY_STOP';
    state.statusLog = 'E-STOP ENGAGED: All motors, swerve drives, brushes, and chemical pumps halted.';
    enforceSafetyInterlocks(state);
    callbacks.onSyncAll();
    return;
  }

  if (state.eStopActive) {
    state.statusLog = 'Reset E-STOP before changing operation modes.';
    return;
  }

  state.mode = modeKey;
  switch (modeKey) {
    case 'IDLE':
      state.targetArmJoints = [...EXTENDED_ARM_POSES.home.joints_deg];
      state.armSmoothing = true;
      state.shutterOpen = false;
      state.brushesSpinning = false;
      state.scrubberLifted = false;
      state.driveSpeedMps = 0;
      state.crabDemo = false;
      state.swerveAngleDeg = 0;
      Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
      state.statusLog = 'Mode -> IDLE (stowed, base stationary).';
      break;

    case 'MANUAL':
      state.statusLog = 'Mode -> MANUAL CONTROL (engineer direct control enabled).';
      break;

    case 'AUTONOMOUS_NAV':
      state.targetArmJoints = [...EXTENDED_ARM_POSES.safe_folded.joints_deg];
      state.armSmoothing = true;
      state.shutterOpen = false;
      state.brushesSpinning = false;
      state.scrubberLifted = true;
      state.driveSpeedMps = 0.35;
      state.robotTravelEnabled = true;
      state.showBaseCamFrustum = true;
      Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
      state.statusLog = 'Mode -> AUTONOMOUS NAV (scrubber lifted +22 mm, CAM-V1 active).';
      break;

    case 'FLOOR_CLEANING':
      state.targetArmJoints = [...EXTENDED_ARM_POSES.home.joints_deg];
      state.armSmoothing = true;
      state.shutterOpen = false;
      state.scrubberLifted = false;
      state.brushesSpinning = true;
      state.brushesEnabled = [true, true, true, true];
      state.driveSpeedMps = 0.24;
      state.robotTravelEnabled = true;
      state.pumpsActive['TNK-T1'] = state.tankLevels['TNK-T1'] > 0.01;
      state.pumpsActive['TNK-T2'] = false;
      state.pumpsActive['TNK-T3'] = false;
      state.pumpsActive['TNK-T4'] = false;
      state.statusLog = 'Mode -> FLOOR CLEANING (V1 4-brush active + T1 Detergent spray).';
      break;

    case 'ARM_CLEANING':
      state.driveSpeedMps = 0;
      state.crabDemo = false;
      state.brushesSpinning = false;
      state.scrubberLifted = true;
      state.targetArmJoints = [...EXTENDED_ARM_POSES.fixture_clean.joints_deg];
      state.armSmoothing = true;
      state.shutterOpen = state.occupancyState === 'EMPTY';
      state.showArmCamFrustum = state.shutterOpen;
      state.statusLog = state.shutterOpen
        ? 'Mode -> ARM CLEANING (V2 base locked v=0, occupancy EMPTY, shutter OPEN).'
        : 'Mode -> ARM CLEANING (blocked shutter: occupancy not EMPTY).';
      break;

    case 'CAMERA_INSPECTION':
      state.driveSpeedMps = 0;
      state.brushesSpinning = false;
      state.targetArmJoints = [...EXTENDED_ARM_POSES.inspection.joints_deg];
      state.armSmoothing = true;
      state.shutterOpen = state.occupancyState === 'EMPTY';
      state.showBaseCamFrustum = true;
      state.showArmCamFrustum = state.shutterOpen;
      state.showDepthGrid = true;
      state.statusLog = 'Mode -> CAMERA INSPECTION (Dual Orbbec 335Le FOV/depth visualization).';
      break;

    case 'MAINTENANCE':
      state.driveSpeedMps = 0;
      state.brushesSpinning = false;
      state.scrubberLifted = true;
      state.transparencyMode = true;
      state.targetArmJoints = [...EXTENDED_ARM_POSES.extended.joints_deg];
      state.armSmoothing = true;
      state.shutterOpen = false;
      Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
      state.statusLog = 'Mode -> MAINTENANCE (shell transparent, scrubber lifted, arm accessible).';
      break;
  }
  enforceSafetyInterlocks(state);
  callbacks.onSyncAll();
}

export function stepTimelinePhase(state, tSec) {
  // Deterministic 60s Rev 3.0 mission cycle
  if (tSec < 8) {
    if (state.mode !== 'AUTONOMOUS_NAV') {
      state.mode = 'AUTONOMOUS_NAV';
      state.scrubberLifted = true;
      state.brushesSpinning = false;
      state.driveSpeedMps = 0.32;
      state.swerveAngleDeg = 0;
      state.shutterOpen = false;
      state.showBaseCamFrustum = true;
      state.pumpsActive['TNK-T1'] = false;
      state.targetArmJoints = [...EXTENDED_ARM_POSES.safe_folded.joints_deg];
      state.armSmoothing = true;
      state.statusLog = `[${tSec.toFixed(1)}s] Phase 1: Undock & Autonomous Transit`;
    }
  } else if (tSec < 24) {
    if (state.mode !== 'FLOOR_CLEANING') {
      state.mode = 'FLOOR_CLEANING';
      state.scrubberLifted = false;
      state.brushesSpinning = true;
      state.driveSpeedMps = 0.22;
      state.pumpsActive['TNK-T1'] = state.tankLevels['TNK-T1'] > 0.01;
      state.statusLog = `[${tSec.toFixed(1)}s] Phase 2: Floor Scrubbing (V1) + T1 Detergent`;
    }
    // Gentle swerve crab pass at mid-phase
    if (tSec > 15 && tSec < 20) {
      state.swerveAngleDeg = Math.round(Math.sin((tSec - 15) * 0.63) * 35);
    } else {
      state.swerveAngleDeg = 0;
    }
  } else if (tSec < 30) {
    state.mode = 'IDLE';
    state.driveSpeedMps = 0;
    state.swerveAngleDeg = 0;
    state.brushesSpinning = false;
    state.scrubberLifted = true;
    state.pumpsActive['TNK-T1'] = false;
    state.statusLog = `[${tSec.toFixed(1)}s] Phase 3: Base Alignment & Fail-Closed Occupancy Check`;
  } else if (tSec < 46) {
    if (state.mode !== 'ARM_CLEANING') {
      state.mode = 'ARM_CLEANING';
      state.driveSpeedMps = 0;
      state.shutterOpen = state.occupancyState === 'EMPTY';
      state.showArmCamFrustum = state.shutterOpen;
      state.statusLog = `[${tSec.toFixed(1)}s] Phase 4: Fixture Cleaning (V2 Arm)`;
    }
    // Smooth sinusoidal fixture cleaning stroke
    const u = tSec - 30;
    state.armJoints[0] = Math.sin(u * 0.8) * 18;
    state.armJoints[1] = -15 + Math.sin(u * 1.2) * 8;
    state.armJoints[2] = -25 + Math.cos(u * 1.2) * 10;
    state.armJoints[4] = -10 + Math.sin(u * 1.5) * 12;
    state.armSmoothing = false;
  } else if (tSec < 54) {
    if (state.mode !== 'CAMERA_INSPECTION') {
      state.mode = 'CAMERA_INSPECTION';
      state.targetArmJoints = [...EXTENDED_ARM_POSES.inspection.joints_deg];
      state.armSmoothing = true;
      state.showDepthGrid = true;
      state.statusLog = `[${tSec.toFixed(1)}s] Phase 5: In-Memory Vision Inspection`;
    }
  } else {
    if (state.mode !== 'IDLE') {
      state.mode = 'IDLE';
      state.shutterOpen = false;
      state.showArmCamFrustum = false;
      state.showDepthGrid = false;
      state.targetArmJoints = [...EXTENDED_ARM_POSES.home.joints_deg];
      state.armSmoothing = true;
      state.statusLog = `[${tSec.toFixed(1)}s] Phase 6: Shutter Closed, Stow Arm & Return`;
    }
  }
}
