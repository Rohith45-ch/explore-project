export const OPERATION_MODES = {
  IDLE: { label: 'IDLE', colorHex: 0x3b82f6, badgeClass: 'mode-idle', desc: 'Standby · Arm stowed · Shutter closed · Base stationary' },
  MANUAL: { label: 'MANUAL CONTROL', colorHex: 0xa855f7, badgeClass: 'mode-manual', desc: 'Direct engineering override · Manual joints, drive & pumps' },
  AUTONOMOUS_NAV: { label: 'AUTONOMOUS NAV', colorHex: 0x22d3ee, badgeClass: 'mode-nav', desc: 'Simulated swerve transit · Scrubber lifted +22 mm · CAM-V1 active' },
  FLOOR_CLEANING: { label: 'FLOOR CLEANING (V1)', colorHex: 0x10b981, badgeClass: 'mode-scrub', desc: 'Circular disc scrub · CW + T1 spray · rear wiper to floor drain' },
  DRY_VACUUM: { label: 'DRY VACUUM (V1)', colorHex: 0x06b6d4, badgeClass: 'mode-nav', desc: 'Retractable dry vacuum shoe extended · sucking dust into bottom box' },
  ARM_CLEANING: { label: 'ARM CLEANING (V2)', colorHex: 0x14b8a6, badgeClass: 'mode-arm', desc: 'Base locked (v=0) · Empty stall verified · Targeted dosing stroke' },
  CAMERA_INSPECTION: { label: 'CAMERA INSPECTION', colorHex: 0x3b82f6, badgeClass: 'mode-cam', desc: 'Dual Orbbec 335Le RGB-D inspection · In-memory RAM processing' },
  MAINTENANCE: { label: 'MAINTENANCE', colorHex: 0xf59e0b, badgeClass: 'mode-maint', desc: 'Service access pose · Panels translucent · Pumps off' },
  EMERGENCY_STOP: { label: 'EMERGENCY STOP', colorHex: 0xef4444, badgeClass: 'mode-estop', desc: 'HARDWARE E-STOP SIMULATED · All actuators, pumps & drive halted' },
};

// EXACT 5-TANK CONFIGURATION (31 L TOTAL)
export const TANK_SPECS = {
  'TNK-CW': { name: 'T1 — Fresh Water (15 L)', short: 'Fresh Water', capL: 15.0, rateLps: 0.035, color: '#38bdf8', sprayForce: '7.5 bar High-Force Jet', outlet: 'High-Pressure Rinse & Floor Spray Bar' },
  'TNK-T1': { name: 'T2 — Neutral Cleaner (7 L)', short: 'Neutral Cleaner', capL: 7.0, rateLps: 0.018, color: '#3b82f6', sprayForce: '3.2 bar Wide Fan Wash', outlet: 'Sink, Mirror & Floor Neutral Line' },
  'TNK-T2': { name: 'T3 — HOCl Sanitizer (6 L)', short: 'HOCl Sanitizer', capL: 6.0, rateLps: 0.020, color: '#10b981', sprayForce: '2.5 bar Broad Mist', outlet: 'Dedicated Right HOCl Sanitizer Line' },
  'TNK-T3': { name: 'T4 — Acid Descaler (2 L)', short: 'Acid Descaler', capL: 2.0, rateLps: 0.015, color: '#f97316', sprayForce: '4.5 bar Focused Foam', outlet: 'Dedicated Left PTFE/Viton Acid Line' },
  'TNK-T4': { name: 'T5 — Fragrance (1 L)', short: 'Fragrance', capL: 1.0, rateLps: 0.005, color: '#a855f7', sprayForce: '1.4 bar Light Plume', outlet: 'Fine Air-Mist Fragrance Line' },
};
// NOTE: rateLps values are provisional calibrated simulator rates (NOT validated pump curves).

export const TANK_IDS = Object.keys(TANK_SPECS);
export const allTanks = (v) => Object.fromEntries(TANK_IDS.map((k) => [k, v]));

export const JOINT_LIMITS = [
  { id: 'J1', name: 'J1 (Yaw Turret)', min: -175, max: 175 },
  { id: 'J2', name: 'J2 (Shoulder)', min: -45, max: 175 },
  { id: 'J3', name: 'J3 (Elbow)', min: -165, max: 155 },
  { id: 'J4', name: 'J4 (Forearm Roll)', min: -180, max: 180 },
  { id: 'J5', name: 'J5 (Wrist Pitch)', min: -155, max: 135 },
  { id: 'J6', name: 'J6 (Tool Roll)', min: -180, max: 180 },
];

// Compact Top-mounted 6-DOF Arm Presets (X=62, J2 Z=790 mm, L1=340/L2=355; stowed <= 975 mm)
export const EXTENDED_ARM_POSES = {
  home: { label: 'Home / Stowed', joints_deg: [0, 156, -158, 0, -88, 0], shutterOpen: false, status: 'STOWED ON COMPACT LID (<=975 mm)' },
  safe_folded: { label: 'Safe Folded Lock', joints_deg: [0, 158, -160, 0, -88, 0], shutterOpen: false, status: 'PROVISIONAL / SAFE ENVELOPE' },
  inspection: { label: 'Inspection Pose', joints_deg: [0, 32, -52, 0, 12, 0], shutterOpen: true, status: 'PROVISIONAL / UNVERIFIED KINEMATICS' },
  fixture_clean: { label: 'Cleaning Position', joints_deg: [0, 18, -42, 0, -12, 0], shutterOpen: true, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
  high_mirror: { label: 'High Mirror Wipe', joints_deg: [0, 62, -32, 0, -30, 0], shutterOpen: true, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
  pod_dip: { label: 'Pod Dip (Right Bay)', joints_deg: [-42, 30, -118, 0, -2, 0], shutterOpen: false, status: 'DEMONSTRATION / TOOL CHANGER' },
  extended: { label: 'Extended Forward', joints_deg: [0, 0, 0, 0, 0, 0], shutterOpen: true, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
  side_reach: { label: 'Sideways Reach (-Y)', joints_deg: [-90, 0, 0, 0, 0, 0], shutterOpen: true, status: 'DEMONSTRATION / UNVERIFIED KINEMATICS' },
};

// Configurable Fixture Cleaning & Chemical Dosing Profiles (Requirement #9)
export const FIXTURE_PROFILES = {
  urinal: {
    fixtureId: 'urinal',
    label: 'Urinal',
    operationName: 'Urinal Sanitize & Rinse',
    toolKind: 'urinal',
    toolName: 'Curved Urinal Brush (POD-3)',
    podId: 'POD-3',
    defaultChem: 'TNK-T2',
    compatibleChems: ['TNK-T2', 'TNK-T3', 'TNK-CW'],
    provisionalTargetL: 0.080, // 80 mL PROVISIONAL
    minTargetL: 0.020,
    maxTargetL: 0.300,
    note: 'PROVISIONAL dose pending field validation. Never mix HOCl (T3) and Acid (T4).',
  },
  wc: {
    fixtureId: 'wc',
    label: 'Toilet Bowl (WC)',
    operationName: 'WC Bowl Descale & Rim Scrub',
    toolKind: 'red',
    toolName: 'WC Bowl Brush (POD-2)',
    podId: 'POD-2',
    defaultChem: 'TNK-T3',
    compatibleChems: ['TNK-T3', 'TNK-CW'],
    provisionalTargetL: 0.060, // 60 mL PROVISIONAL
    minTargetL: 0.020,
    maxTargetL: 0.250,
    note: 'PROVISIONAL dose. Acid descaler only on ceramic bowl; isolated PTFE line.',
  },
  sink: {
    fixtureId: 'sink',
    label: 'Sink Basin',
    operationName: 'Sink & Counter Scrub',
    toolKind: 'blue',
    toolName: 'Sink Scrubber Pad (POD-1)',
    podId: 'POD-1',
    defaultChem: 'TNK-T1',
    compatibleChems: ['TNK-T1', 'TNK-CW'],
    provisionalTargetL: 0.070, // 70 mL PROVISIONAL
    minTargetL: 0.020,
    maxTargetL: 0.250,
    note: 'PROVISIONAL dose. Neutral cleaner + water rinse for taps and basin.',
  },
  mirror: {
    fixtureId: 'mirror',
    label: 'Mirror & Glass',
    operationName: 'Mirror Mist & Squeegee Wipe',
    toolKind: 'squeegee',
    toolName: 'Mirror Squeegee (POD-4)',
    podId: 'POD-4',
    defaultChem: 'TNK-T1',
    compatibleChems: ['TNK-T1', 'TNK-CW'],
    provisionalTargetL: 0.040, // 40 mL PROVISIONAL
    minTargetL: 0.010,
    maxTargetL: 0.150,
    note: 'PROVISIONAL dose. Light wide-fan mist followed by rubber squeegee pass.',
  },
};

export function validateChemicalDispense(state, chemId, secondaryChemId = null) {
  if (state.eStopActive) {
    return { ok: false, reason: 'Blocked: E-STOP is active.' };
  }
  if (!chemId || !TANK_SPECS[chemId]) {
    return { ok: false, reason: 'Blocked: Invalid chemical tank ID.' };
  }
  if (state.hoseConnected && state.hoseConnected[chemId] === false) {
    return { ok: false, reason: `Blocked: ${TANK_SPECS[chemId].short} hose/valve is disconnected.` };
  }
  if ((state.tankLevels[chemId] ?? 0) <= 0.002) {
    return { ok: false, reason: `Blocked: ${TANK_SPECS[chemId].name} is empty.` };
  }
  const hasAcid = chemId === 'TNK-T3' || secondaryChemId === 'TNK-T3' || Boolean(state.pumpsActive['TNK-T3']);
  const hasHocl = chemId === 'TNK-T2' || secondaryChemId === 'TNK-T2' || Boolean(state.pumpsActive['TNK-T2']);
  if (hasAcid && hasHocl) {
    return { ok: false, reason: 'SAFETY BLOCK: Acid Descaler (T4) and HOCl (T3) must NEVER mix!' };
  }
  return { ok: true, reason: 'Compatible & ready' };
}

export function createSimulationState(DB) {
  return {
    mode: 'IDLE',
    prevModeBeforeEStop: 'IDLE',
    eStopActive: false,
    simPlaying: false,
    simSpeed: 1.0,
    timelineSec: 0,
    timelineDuration: 60,
    statusLog: 'Simulator ready · Click a Urinal/Fixture in 3D or press Run Full Cleaning.',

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
    showDimensions: false,
    showCG: false,
    showBBox: false,
    showCollisions: false,
    showFK: false,
    showSimEnv: false,
    measureMode: false,
    measurePts: [],
    orthoMode: false,
    repositionMode: false,

    // Arm & Shutter
    armJoints: [...EXTENDED_ARM_POSES.home.joints_deg],
    targetArmJoints: [...EXTENDED_ARM_POSES.home.joints_deg],
    armSmoothing: false,
    shutterOpen: false,
    occupancyState: 'EMPTY',
    isCustomArmPose: false,
    armSleeveVisible: true,

    // Cameras
    showBaseCamFrustum: false,
    showArmCamFrustum: false,
    showDepthGrid: false,

    // Scrubber, Dry Vacuum & Mobility
    brushesEnabled: [true],
    brushesSpinning: false,
    scrubberLifted: false,
    dryVacuumActive: false,
    swerveAngleDeg: 0,
    crabDemo: false,
    driveSpeedMps: 0,
    robotTravelEnabled: false,
    followRobotCamera: false,
    robotWorldX: 0,
    robotWorldZ: 0,
    robotYawRad: 0,

    // Chemicals, Tanks & Configurable Fixture Dosing
    tankLevels: allTanks(1),
    pumpsActive: allTanks(false),
    hoseConnected: allTanks(true),
    selectedFixtureId: null,
    dosingConfig: {
      urinal: { chemId: 'TNK-T2', targetL: 0.080 },
      wc: { chemId: 'TNK-T3', targetL: 0.060 },
      sink: { chemId: 'TNK-T1', targetL: 0.070 },
      mirror: { chemId: 'TNK-T1', targetL: 0.040 },
    },
    activeFixtureJob: null,
    lastCompletedDose: null,
    activeCGCaseId: 'CASE-01',
  };
}

export function enforceSafetyInterlocks(state) {
  if (state.eStopActive) {
    state.simPlaying = false;
    state.brushesSpinning = false;
    state.dryVacuumActive = false;
    state.crabDemo = false;
    state.driveSpeedMps = 0;
    state.shutterOpen = false;
    state.activeFixtureJob = null;
    Object.keys(state.pumpsActive).forEach((k) => {
      state.pumpsActive[k] = false;
    });
    return;
  }

  if (state.occupancyState !== 'EMPTY' && state.shutterOpen) {
    state.shutterOpen = false;
    state.statusLog = `FAIL-CLOSED INTERLOCK: Occupancy ${state.occupancyState} -> Arm shutter locked CLOSED.`;
  }

  if (state.pumpsActive['TNK-T3'] && state.pumpsActive['TNK-T2']) {
    state.pumpsActive['TNK-T2'] = false;
    state.statusLog = 'SEGREGATION INTERLOCK: Acid (T4) and HOCl (T3) cannot dispense together.';
  }

  Object.keys(state.tankLevels).forEach((tid) => {
    if (state.hoseConnected && state.hoseConnected[tid] === false && state.pumpsActive[tid]) {
      state.pumpsActive[tid] = false;
      state.statusLog = `VALVE INTERLOCK: ${TANK_SPECS[tid].short} line disconnected — pump stopped.`;
    }
    if (state.tankLevels[tid] <= 0.002 && state.pumpsActive[tid]) {
      state.pumpsActive[tid] = false;
      state.statusLog = `${TANK_SPECS[tid].short} empty — pump stopped.`;
    }
  });
}

export function applyOperationMode(state, modeKey, callbacks) {
  if (modeKey === 'EMERGENCY_STOP') {
    if (!state.eStopActive) state.prevModeBeforeEStop = state.mode;
    state.eStopActive = true;
    state.mode = 'EMERGENCY_STOP';
    state.statusLog = 'E-STOP ENGAGED: All actuators, vacuum, scrubbers, and pumps halted.';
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
      state.dryVacuumActive = false;
      state.scrubberLifted = false;
      state.driveSpeedMps = 0;
      state.crabDemo = false;
      state.swerveAngleDeg = 0;
      Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
      state.statusLog = 'Mode -> IDLE (arm stowed on top lid, base stationary).';
      break;

    case 'MANUAL':
      state.statusLog = 'Mode -> MANUAL CONTROL (engineer direct control enabled).';
      break;

    case 'AUTONOMOUS_NAV':
      state.targetArmJoints = [...EXTENDED_ARM_POSES.safe_folded.joints_deg];
      state.armSmoothing = true;
      state.shutterOpen = false;
      state.brushesSpinning = false;
      state.dryVacuumActive = false;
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
      state.dryVacuumActive = false;
      state.driveSpeedMps = 0.24;
      state.robotTravelEnabled = true;
      state.pumpsActive['TNK-T1'] = state.tankLevels['TNK-T1'] > 0.01;
      state.pumpsActive['TNK-CW'] = state.tankLevels['TNK-CW'] > 0.01;
      state.pumpsActive['TNK-T2'] = false;
      state.pumpsActive['TNK-T3'] = false;
      state.pumpsActive['TNK-T4'] = false;
      state.statusLog = 'Mode -> FLOOR CLEANING (circular scrubber + T2 Neutral & Water spray).';
      break;

    case 'DRY_VACUUM':
      state.targetArmJoints = [...EXTENDED_ARM_POSES.home.joints_deg];
      state.armSmoothing = true;
      state.shutterOpen = false;
      state.scrubberLifted = true;
      state.brushesSpinning = false;
      state.dryVacuumActive = true;
      state.driveSpeedMps = 0.22;
      Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
      state.statusLog = 'Mode -> DRY VACUUM (nozzle extending smoothly, sucking floor dust into bottom box).';
      break;

    case 'ARM_CLEANING':
      state.driveSpeedMps = 0;
      state.crabDemo = false;
      state.brushesSpinning = false;
      state.dryVacuumActive = false;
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
      state.dryVacuumActive = false;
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
      state.dryVacuumActive = false;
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
