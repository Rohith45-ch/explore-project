import * as THREE from 'three';
import { eng, engBox, engCylX, engCylY, engCylZ, engBoltRing, createPartGroup, finalizePartGroup, MM_TO_M } from './coords.js';

export const ARM_JOINTS = [
  { key: 'j1', label: 'J1 Base turn', min: -170, max: 170, unit: 'deg' },
  { key: 'j2', label: 'J2 Shoulder', min: -135, max: 85, unit: 'deg' },
  { key: 'j3', label: 'J3 Elbow', min: -165, max: 170, unit: 'deg' },
  { key: 'j4', label: 'J4 Forearm roll', min: -180, max: 180, unit: 'deg' },
  { key: 'j5', label: 'J5 Wrist bend', min: -170, max: 120, unit: 'deg' },
  { key: 'j6', label: 'J6 Tool roll', min: -180, max: 180, unit: 'deg' },
];

export const ARM_PRESETS = {
  stowed: [0, -98, 162, 0, -154, 0],
  unfolding: [0, -55, 120, 0, -95, 0],
  ready: [0, -45, 110, 0, -90, 0],
  'reach up': [0, -5, 50, 0, -45, 0],
  'reach down': [0, -25, -45, 0, -10, 0],
  'fully extended': [0, 0, 0, 0, 0, 0],
};

export function buildArm(mats) {
  const staticParts = [];

  // ARM-MNT: mount plate X 95..175, Y +/-55, Z 880..902
  const mnt = createPartGroup('ARM-MNT', [0, 0, 120]);
  mnt.add(engBox({ x: [95, 175], y: [-55, 55], z: [880, 896] }, mats.steel, 'arm_mount_plate'));
  mnt.add(engCylZ(135, 0, 896, 902, 52, 52, mats.aluDark, 32, 'arm_mount_spigot'));
  mnt.add(engBoltRing([135, 0, 896], 'z', 44, 6, 3, 5, mats.fastener, 'arm_mnt_bolts'));
  staticParts.push(finalizePartGroup(mnt, mats.cadEdge));

  // ARM-REST: padded stow shelf at X 262..300, Y 150..182, Z 788..796, bracketed to left side frame
  const rest = createPartGroup('ARM-REST', [40, 140, 40]);
  rest.add(engBox({ x: [262, 300], y: [150, 182], z: [792, 796] }, mats.rubberPad, 'arm_rest_pad'));
  rest.add(engBox({ x: [262, 300], y: [150, 206], z: [788, 792] }, mats.aluDark, 'arm_rest_bracket'));
  rest.add(engBox({ x: [268, 294], y: [198, 206], z: [768, 788] }, mats.steel, 'arm_rest_gusset'));
  staticParts.push(finalizePartGroup(rest, mats.cadEdge));

  const j1Pivot = new THREE.Group();
  j1Pivot.name = 'PIVOT_J1';
  j1Pivot.position.copy(eng(135, 0, 935));

  // ARM-J1: RS04 cylinder R60 x 56 mm at J1 + shoulder offset arm to J2 (+100 mm +Y, Z 960)
  const gJ1 = createPartGroup('ARM-J1', [0, 0, 160]);
  gJ1.add(engCylZ(0, 0, -28, 28, 60, 60, mats.armActuator, 32, 'j1_rs04_can'));
  gJ1.add(engCylZ(0, 0, -33, -28, 52, 52, mats.armAccent, 32, 'j1_rs04_flange'));
  gJ1.add(engBoltRing([0, 0, 28], 'z', 48, 8, 2.5, 4, mats.fastener, 'j1_bolts'));
  gJ1.add(engBox({ x: [-34, 34], y: [-12, 74], z: [10, 40] }, mats.armLink, 'j1_shoulder_bridge'));
  gJ1.add(engBox({ x: [-28, 28], y: [50, 74], z: [14, 36] }, mats.aluDark, 'j1_shoulder_clevis'));
  j1Pivot.add(finalizePartGroup(gJ1, mats.cadEdge));

  // J2 pivot at +100 mm left (+Y) and +25 mm Z (= world Z 960)
  const j2Pivot = new THREE.Group();
  j2Pivot.name = 'PIVOT_J2';
  j2Pivot.position.copy(eng(0, 100, 25));
  j1Pivot.add(j2Pivot);

  // ARM-J2: RS04 shoulder + upper arm L1 = 350 mm
  const gJ2 = createPartGroup('ARM-J2', [0, 90, 180]);
  gJ2.add(engCylY(0, -28, 28, 0, 52, 52, mats.armActuator, 32, 'j2_rs04_can'));
  gJ2.add(engCylY(0, -30, -26, 0, 46, 46, mats.armAccent, 32, 'j2_rs04_cap'));
  gJ2.add(engBoltRing([0, 28, 0], 'y', 42, 8, 2.5, 3, mats.fastener, 'j2_bolts'));
  gJ2.add(engBox({ x: [0, 38], y: [-22, 22], z: [-22, 22] }, mats.aluDark, 'l1_root_clevis'));
  gJ2.add(engCylX(38, 52, 0, 0, 27, 27, mats.steel, 24, 'l1_root_collar'));
  gJ2.add(engCylX(52, 302, 0, 0, 23, 23, mats.armLink, 24, 'l1_upper_arm_tube'));
  gJ2.add(engCylX(302, 316, 0, 0, 27, 27, mats.steel, 24, 'l1_distal_collar'));
  gJ2.add(engBox({ x: [316, 350], y: [-22, 22], z: [-20, 20] }, mats.aluDark, 'l1_distal_clevis'));
  j2Pivot.add(finalizePartGroup(gJ2, mats.cadEdge));

  // J3 pivot at local X = 350 mm
  const j3Pivot = new THREE.Group();
  j3Pivot.name = 'PIVOT_J3';
  j3Pivot.position.copy(eng(350, 0, 0));
  j2Pivot.add(j3Pivot);

  // ARM-J3: RS03 elbow + proximal forearm (112 mm to J4)
  const gJ3 = createPartGroup('ARM-J3', [70, 90, 140]);
  gJ3.add(engCylY(0, -24, 24, 0, 40, 40, mats.armActuator, 28, 'j3_rs03_can'));
  gJ3.add(engCylY(0, 22, 26, 0, 34, 34, mats.armAccent, 28, 'j3_rs03_cap'));
  gJ3.add(engBoltRing([0, -24, 0], 'y', 32, 6, 2, -3, mats.fastener, 'j3_bolts'));
  gJ3.add(engCylX(18, 34, 0, 0, 26, 26, mats.steel, 24, 'l2_prox_collar'));
  gJ3.add(engCylX(34, 112, 0, 0, 21, 21, mats.armLink, 24, 'l2_proximal_tube'));
  j3Pivot.add(finalizePartGroup(gJ3, mats.cadEdge));

  // J4 pivot at local X = 112 mm
  const j4Pivot = new THREE.Group();
  j4Pivot.name = 'PIVOT_J4';
  j4Pivot.position.copy(eng(112, 0, 0));
  j3Pivot.add(j4Pivot);

  // ARM-J4: RS03 roll actuator + distal forearm (208 mm to J5; total L2 = 320 mm)
  const gJ4 = createPartGroup('ARM-J4', [110, 90, 120]);
  gJ4.add(engCylX(0, 48, 0, 0, 36, 36, mats.armActuator, 28, 'j4_rs03_can'));
  gJ4.add(engCylX(48, 52, 0, 0, 32, 32, mats.armAccent, 28, 'j4_rs03_ring'));
  gJ4.add(engBoltRing([48, 0, 0], 'x', 28, 6, 2, 4, mats.fastener, 'j4_bolts'));
  gJ4.add(engCylX(52, 184, 0, 0, 18.5, 18.5, mats.armLink, 24, 'l2_distal_tube'));
  gJ4.add(engBox({ x: [184, 208], y: [-18, 18], z: [-18, 18] }, mats.aluDark, 'j5_fork_mount'));
  j4Pivot.add(finalizePartGroup(gJ4, mats.cadEdge));

  // J5 pivot at local X = 208 mm
  const j5Pivot = new THREE.Group();
  j5Pivot.name = 'PIVOT_J5';
  j5Pivot.position.copy(eng(208, 0, 0));
  j4Pivot.add(j5Pivot);

  // ARM-J5: RS02 wrist pitch + 32 mm wrist fork to J6 flange
  const gJ5 = createPartGroup('ARM-J5', [140, 90, 90]);
  gJ5.add(engCylY(0, -20, 20, 0, 28, 28, mats.armActuator, 24, 'j5_rs02_can'));
  gJ5.add(engCylY(0, -22, -18, 0, 23, 23, mats.armAccent, 24, 'j5_rs02_cap'));
  gJ5.add(engBox({ x: [0, 32], y: [-16, 16], z: [-16, 16] }, mats.aluFrame, 'j5_to_j6_neck'));
  j5Pivot.add(finalizePartGroup(gJ5, mats.cadEdge));

  // J6 pivot at local X = 32 mm; flange-to-tip = 138 mm from J5 (32 + 30 + 15 + 61)
  const j6Pivot = new THREE.Group();
  j6Pivot.name = 'PIVOT_J6';
  j6Pivot.position.copy(eng(32, 0, 0));
  j5Pivot.add(j6Pivot);

  const gJ6 = createPartGroup('ARM-J6', [180, 90, 60]);
  gJ6.add(engCylX(0, 14, 0, 0, 24, 24, mats.armActuator, 24, 'j6_rs02_flange'));
  gJ6.add(engCylX(14, 22, 0, 0, 26, 26, mats.armAccent, 24, 'j6_lock_collar'));
  gJ6.add(engCylX(22, 30, 0, 0, 22, 22, mats.steel, 24, 'j6_quick_coupler'));
  gJ6.add(engBoltRing([22, 0, 0], 'x', 18, 4, 1.8, 3, mats.fastener, 'j6_coupler_bolts'));
  const toolBaseMesh = engCylX(30, 45, 0, 0, 26, 26, mats.toolRed, 24, 'tool_base');
  const toolHeadMesh = engCylX(45, 106, 0, 0, 22, 16, mats.toolRed, 24, 'tool_brush_head');
  const toolNozzleMesh = engCylX(45, 98, 0, 24, 3.5, 2.5, mats.brass, 12, 'tool_spray_nozzle');
  gJ6.add(toolBaseMesh, toolHeadMesh, toolNozzleMesh);
  j6Pivot.add(finalizePartGroup(gJ6, mats.cadEdge));

  const toolTipMarker = new THREE.Object3D();
  toolTipMarker.name = 'TOOL_TIP_MARKER';
  toolTipMarker.position.copy(eng(106, 0, 0));
  j6Pivot.add(toolTipMarker);

  // ARM-CAM (CAM-02) on coupler
  const gArmCam = createPartGroup('ARM-CAM', [180, 130, 60]);
  gArmCam.add(engBox({ x: [4, 30], y: [18, 44], z: [-14, 14] }, mats.aluDark, 'cam02_housing'));
  gArmCam.add(engCylX(28, 32, 26, 0, 5, 5, mats.armAccent, 16, 'cam02_lens_l'));
  gArmCam.add(engCylX(28, 32, 37, 0, 5, 5, mats.armAccent, 16, 'cam02_lens_r'));
  j6Pivot.add(finalizePartGroup(gArmCam, mats.cadEdge));

  // ARM-SHT: fail-closed privacy shutter over CAM-02 lenses
  const gArmSht = createPartGroup('ARM-SHT', [190, 145, 60]);
  gArmSht.add(engBox({ x: [31, 35], y: [19, 43], z: [-9, 9] }, mats.eStopRed, 'cam02_privacy_shutter'));
  j6Pivot.add(finalizePartGroup(gArmSht, mats.cadEdge));

  // LGT-ARM: two LED light bars flanking CAM-02
  const gArmLgt = createPartGroup('LGT-ARM', [180, 150, 75]);
  gArmLgt.add(engBox({ x: [12, 30], y: [20, 42], z: [14, 20] }, mats.ledGlow, 'cam02_led_top'));
  gArmLgt.add(engBox({ x: [12, 30], y: [20, 42], z: [-20, -14] }, mats.ledGlow, 'cam02_led_bot'));
  j6Pivot.add(finalizePartGroup(gArmLgt, mats.cadEdge));

  const kinematicParts = [gJ1, gJ2, gJ3, gJ4, gJ5, gJ6, gArmCam, gArmSht, gArmLgt];

  function setJoints(anglesDeg) {
    const [j1, j2, j3, j4, j5, j6] = anglesDeg;
    j1Pivot.rotation.y = THREE.MathUtils.degToRad(j1);
    j2Pivot.rotation.z = THREE.MathUtils.degToRad(j2);
    j3Pivot.rotation.z = THREE.MathUtils.degToRad(j3);
    j4Pivot.rotation.x = THREE.MathUtils.degToRad(j4);
    j5Pivot.rotation.z = THREE.MathUtils.degToRad(j5);
    j6Pivot.rotation.x = THREE.MathUtils.degToRad(j6);
  }

  function setToolHead(toolColor) {
    const mat = toolColor === 'blue' ? mats.toolBlue : mats.toolRed;
    toolBaseMesh.material = mat;
    toolHeadMesh.material = mat;
  }

  function getToolTipEngMm() {
    j1Pivot.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    toolTipMarker.getWorldPosition(v);
    return [v.x / MM_TO_M, -v.z / MM_TO_M, v.y / MM_TO_M];
  }

  setJoints(ARM_PRESETS.stowed);

  return {
    staticParts,
    kinematicParts,
    j1Pivot,
    setJoints,
    setToolHead,
    getToolTipEngMm,
  };
}
