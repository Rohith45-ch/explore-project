import * as THREE from 'three';
import {
  eng,
  engBox,
  engCylX,
  engCylY,
  engCylZ,
  engExtrudeXZ,
  engBoltRing,
  makeRoundedRectShape,
  createPartGroup,
  finalizePartGroup,
  MM_TO_M,
} from './coords.js';

export const ARM_JOINTS = [
  { key: 'j1', label: 'J1 Base Turn', min: -180, max: 180 },
  { key: 'j2', label: 'J2 Shoulder', min: -45, max: 175 },
  { key: 'j3', label: 'J3 Elbow', min: -165, max: 155 },
  { key: 'j4', label: 'J4 Arm Twist', min: -180, max: 180 },
  { key: 'j5', label: 'J5 Wrist Tilt', min: -145, max: 145 },
  { key: 'j6', label: 'J6 Tool Spin', min: -180, max: 180 },
];

export const ARM_PRESETS = {
  'Ready (Front)': [0, 118, -112, 0, -18, 0],
  'Compact Stow': [0, 146, -152, 0, -80, 0],
  'Operating Front': [0, 42, -72, 0, -24, 0],
  'Reach High': [0, 74, -22, 0, -18, 0],
  'Rear Hover': [180, 108, -76, 0, -32, 0],
  'Rear Pick': [180, 62, -92, 0, -60, 0],
};

function makePipeTube(pointsMm, radiusMm, mat, name) {
  const curve = new THREE.CatmullRomCurve3(pointsMm.map(([x, y, z]) => eng(x, y, z)));
  const geom = new THREE.TubeGeometry(curve, 22, radiusMm * MM_TO_M, 10, false);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = name;
  mesh.userData.noEdge = true;
  return mesh;
}

export function buildArm(mats) {
  const staticParts = [];

  // Arm pedestal mounted on TOP of rounded black lid (X = +85, Y = 0, Z = 770) for max rear-to-front clearance
  const j1Pivot = new THREE.Group();
  j1Pivot.name = 'PIVOT_J1';
  j1Pivot.position.copy(eng(85, 0, 770));

  // ARM-J1: Base Yaw Turret
  const gJ1 = createPartGroup('ARM-J1', [0, 0, 150]);
  gJ1.add(engCylZ(0, 0, 0, 12, 64, 66, mats.armCap, 32, 'j1_base_flange'));
  gJ1.add(engBoltRing([0, 0, 12], 'z', 54, 8, 2.5, 4, mats.fastener, 'j1_base_bolts'));
  gJ1.add(engCylZ(0, 0, 12, 58, 52, 54, mats.armBody, 32, 'j1_turret'));
  gJ1.add(engBox({ x: [-36, 36], y: [-40, -24], z: [52, 92] }, mats.armBody, 'j1_yoke_r'));
  gJ1.add(engBox({ x: [-36, 36], y: [24, 40], z: [52, 92] }, mats.armBody, 'j1_yoke_l'));
  j1Pivot.add(finalizePartGroup(gJ1, mats.cadEdge));

  // J2 Pivot at local Z = +78 mm (world Z = 850)
  const j2Pivot = new THREE.Group();
  j2Pivot.name = 'PIVOT_J2';
  j2Pivot.position.copy(eng(0, 0, 78));
  j1Pivot.add(j2Pivot);

  // ARM-J2: Upper Arm Link (L1 = 330 mm along local +X)
  const gJ2 = createPartGroup('ARM-J2', [-40, 0, 220]);
  gJ2.add(engCylY(0, -46, 46, 0, 40, 40, mats.armCap, 28, 'j2_motor_housing'));
  gJ2.add(engBoltRing([0, 46, 0], 'y', 28, 6, 2, 3, mats.fastener, 'j2_bolts_l'));
  const upperLinkShape = makeRoundedRectShape(-16, 346, -34, 34, 28);
  gJ2.add(engExtrudeXZ(upperLinkShape, -25, 25, mats.armBody, 'l1_sculpted_link', 5, 4));
  const upperInlayShape = makeRoundedRectShape(40, 290, -20, 20, 14);
  gJ2.add(engExtrudeXZ(upperInlayShape, 23, 27, mats.armCap, 'l1_inlay_l', 2, 2));
  gJ2.add(engExtrudeXZ(upperInlayShape, -27, -23, mats.armCap, 'l1_inlay_r', 2, 2));
  j2Pivot.add(finalizePartGroup(gJ2, mats.cadEdge));

  // J3 Pivot at local X = 330 mm
  const j3Pivot = new THREE.Group();
  j3Pivot.name = 'PIVOT_J3';
  j3Pivot.position.copy(eng(330, 0, 0));
  j2Pivot.add(j3Pivot);

  // ARM-J3: Elbow Joint + Proximal Forearm (125 mm to J4)
  const gJ3 = createPartGroup('ARM-J3', [0, 0, 270]);
  gJ3.add(engCylY(0, -42, 42, 0, 35, 35, mats.armCap, 28, 'j3_motor_housing'));
  gJ3.add(engBoltRing([0, -42, 0], 'y', 24, 6, 2, -3, mats.fastener, 'j3_bolts_r'));
  const proxForearmShape = makeRoundedRectShape(-12, 125, -26, 26, 20);
  gJ3.add(engExtrudeXZ(proxForearmShape, -22, 22, mats.armBody, 'l2_proximal_link', 4, 3));
  j3Pivot.add(finalizePartGroup(gJ3, mats.cadEdge));

  // J4 Pivot at local X = 125 mm
  const j4Pivot = new THREE.Group();
  j4Pivot.name = 'PIVOT_J4';
  j4Pivot.position.copy(eng(125, 0, 0));
  j3Pivot.add(j4Pivot);

  // ARM-J4: Forearm Twist + Distal Link (220 mm to J5; total L2 = 345 mm)
  const gJ4 = createPartGroup('ARM-J4', [80, 0, 280]);
  gJ4.add(engCylX(0, 38, 0, 0, 30, 30, mats.armCap, 28, 'j4_roll_housing'));
  gJ4.add(engCylX(38, 198, 0, 0, 22, 26, mats.armBody, 24, 'l2_distal_tube'));
  gJ4.add(engBox({ x: [198, 220], y: [-24, 24], z: [-22, 22] }, mats.armCap, 'j5_wrist_clevis'));
  j4Pivot.add(finalizePartGroup(gJ4, mats.cadEdge));

  // J5 Pivot at local X = 220 mm
  const j5Pivot = new THREE.Group();
  j5Pivot.name = 'PIVOT_J5';
  j5Pivot.position.copy(eng(220, 0, 0));
  j4Pivot.add(j5Pivot);

  // ARM-J5: Wrist Pitch Joint (42 mm to J6)
  const gJ5 = createPartGroup('ARM-J5', [140, 0, 280]);
  gJ5.add(engCylY(0, -24, 24, 0, 24, 24, mats.armCap, 24, 'j5_motor_housing'));
  gJ5.add(engBox({ x: [0, 42], y: [-18, 18], z: [-18, 18] }, mats.armBody, 'j5_wrist_neck'));
  j5Pivot.add(finalizePartGroup(gJ5, mats.cadEdge));

  // J6 Pivot at local X = 42 mm
  const j6Pivot = new THREE.Group();
  j6Pivot.name = 'PIVOT_J6';
  j6Pivot.position.copy(eng(42, 0, 0));
  j5Pivot.add(j6Pivot);

  // ARM-J6: Tool Roll Flange + ISO Coupler Lock
  const gJ6 = createPartGroup('ARM-J6', [180, 0, 280]);
  gJ6.add(engCylX(0, 20, 0, 0, 25, 25, mats.armCap, 24, 'j6_roll_flange'));
  gJ6.add(engBoltRing([20, 0, 0], 'x', 18, 6, 1.8, 3, mats.fastener, 'j6_bolts'));
  j6Pivot.add(finalizePartGroup(gJ6, mats.cadEdge));

  // EOAT-NOZZLE: Wrist Tool Coupler & 6-Pipe Spray Nozzle Manifold
  const gNozzle = createPartGroup('EOAT-NOZZLE', [230, 0, 280]);
  gNozzle.add(engBox({ x: [20, 56], y: [-28, 28], z: [-22, 22] }, mats.armBody, 'coupler_body'));
  gNozzle.add(engCylX(56, 76, 0, 0, 20, 20, mats.cyanAccent, 24, 'iso_tool_coupler'));
  // Side-mounted 6-in-1 precision spray nozzle block
  gNozzle.add(engBox({ x: [28, 64], y: [24, 48], z: [-14, 14] }, mats.aluDark, 'spray_manifold_block'));
  gNozzle.add(engCylX(64, 82, 36, 0, 6, 4, mats.brass, 16, 'spray_nozzle_tip'));
  j6Pivot.add(finalizePartGroup(gNozzle, mats.cadEdge));

  // Tool mount socket on wrist coupler (oriented so tool stem points outward along +X of wrist)
  const toolSocket = new THREE.Group();
  toolSocket.name = 'WRIST_TOOL_SOCKET';
  toolSocket.position.copy(eng(76, 0, 0));
  toolSocket.rotation.z = Math.PI * 0.5;
  j6Pivot.add(toolSocket);

  // Volumetric 3D Spray Fan Cone + Particles with varied force & dispersion per chemical
  const sprayGroup = new THREE.Group();
  sprayGroup.name = 'SPRAY_EFFECT';
  sprayGroup.position.copy(eng(82, 36, 0));
  sprayGroup.visible = false;

  const coneMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const coneGeom = new THREE.ConeGeometry(0.11, 0.44, 24, 1, true);
  coneGeom.translate(0, -0.22, 0);
  coneGeom.rotateZ(Math.PI * 0.5);
  const sprayCone = new THREE.Mesh(coneGeom, coneMat);
  sprayCone.userData.noEdge = true;
  sprayGroup.add(sprayCone);

  const dropMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.82 });
  const drops = [];
  for (let i = 0; i < 28; i += 1) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), dropMat);
    drop.userData.noEdge = true;
    drop.userData.phase = i / 28;
    drop.userData.angle = i * 2.39996;
    drop.userData.radial = 0.22 + ((i * 37) % 100) / 130;
    sprayGroup.add(drop);
    drops.push(drop);
  }
  j6Pivot.add(sprayGroup);

  let sprayProfile = {
    colorHex: 0x38bdf8,
    lengthM: 0.44,
    spreadY: 1.0,
    spreadZ: 1.0,
    speed: 1.8,
    dropScale: 1.0,
    opacity: 0.32,
  };

  // CAM-WRIST: Wrist Stereo Camera Pod above coupler
  const gCam = createPartGroup('CAM-WRIST', [210, 0, 330]);
  gCam.add(engBox({ x: [24, 48], y: [-16, 16], z: [22, 34] }, mats.steel, 'cam_wrist_stalk'));
  gCam.add(engBox({ x: [20, 54], y: [-36, 36], z: [34, 54] }, mats.armBody, 'cam_wrist_pod'));
  gCam.add(engCylX(52, 56, -20, 44, 5.5, 5.5, mats.cyanAccent, 16, 'cam_wrist_lens_r'));
  gCam.add(engCylX(52, 56, 0, 44, 4.5, 4.5, mats.capBlack, 16, 'cam_wrist_lens_c'));
  gCam.add(engCylX(52, 56, 20, 44, 5.5, 5.5, mats.cyanAccent, 16, 'cam_wrist_lens_l'));
  j6Pivot.add(finalizePartGroup(gCam, mats.cadEdge));

  const toolTipMarker = new THREE.Object3D();
  toolTipMarker.name = 'TCP_MARKER';
  toolTipMarker.position.copy(eng(105, 0, 0));
  j6Pivot.add(toolTipMarker);

  // =========================================================================
  // 6 PIPES ATTACHED TO THE ARM + SEPARATE LIGHTWEIGHT PIPE SLEEVE LAYER
  // =========================================================================
  const pipeSpecs = [
    { name: 'water', mat: mats.pipeWater, dy: -15 },
    { name: 'neutral', mat: mats.pipeNeutral, dy: -9 },
    { name: 'hocl', mat: mats.pipeHocl, dy: -3 },
    { name: 'acid', mat: mats.pipeAcid, dy: 3 },
    { name: 'fragrance', mat: mats.pipeFragrance, dy: 9 },
    { name: 'air', mat: mats.pipeAirPurge, dy: 15 },
  ];

  // RTE-ARM-PIPES-6: Parented across arm links so all 6 pipes follow every joint smoothly
  const gPipesRoot = createPartGroup('RTE-ARM-PIPES-6', [0, 0, 0]);
  // Deck riser bundle entering turret base from internal manifold (static relative to robot deck)
  for (const p of pipeSpecs) {
    gPipesRoot.add(makePipeTube([[40, p.dy * 1.4, 735], [48, p.dy * 1.3, 775], [64, p.dy, 815]], 2.6, p.mat, `pipe_base_${p.name}`));
  }
  staticParts.push(finalizePartGroup(gPipesRoot, mats.cadEdge));

  // Upper arm 6-pipe bundle (mounted cleanly along top spine of ARM-J2)
  const pipesJ2 = new THREE.Group();
  for (const p of pipeSpecs) {
    pipesJ2.add(
      makePipeTube(
        [[-18, p.dy, 36], [30, p.dy, 48], [165, p.dy, 48], [305, p.dy, 48], [336, p.dy, 40]],
        2.8,
        p.mat,
        `pipe_j2_${p.name}`
      )
    );
  }
  j2Pivot.add(pipesJ2);

  // Forearm 6-pipe bundle (along top of ARM-J3 -> ARM-J4 -> wrist nozzle)
  const pipesJ4 = new THREE.Group();
  for (const p of pipeSpecs) {
    pipesJ4.add(
      makePipeTube(
        [[-118, p.dy, 36], [-45, p.dy, 42], [60, p.dy, 40], [195, p.dy, 36], [238, p.dy * 0.7 + 16, 22]],
        2.7,
        p.mat,
        `pipe_j4_${p.name}`
      )
    );
  }
  j4Pivot.add(pipesJ4);

  // Wrist bridge pipes into the nozzle manifold block
  const pipesJ6 = new THREE.Group();
  for (const p of pipeSpecs) {
    pipesJ6.add(
      makePipeTube(
        [[-28, p.dy * 0.7 + 16, 20], [10, p.dy * 0.5 + 34, 14], [38, p.dy * 0.4 + 36, 4]],
        2.2,
        p.mat,
        `pipe_j6_${p.name}`
      )
    );
  }
  j6Pivot.add(pipesJ6);

  // Make sure all arm pipe sub-bundles toggle & pick together as RTE-ARM-PIPES-6
  const pipeSubGroups = [gPipesRoot, pipesJ2, pipesJ4, pipesJ6];
  for (const sub of pipeSubGroups) {
    sub.traverse((c) => {
      if (c.isMesh) {
        c.userData.partId = 'RTE-ARM-PIPES-6';
        c.castShadow = true;
      }
    });
  }

  // ARM-PIPE-SLEEVE: Separate ultra-lightweight protective cover layer hiding the 6 pipes!
  // Isolated on low-friction guide clips so it adds zero weight load to arm actuators & stays stable.
  const gSleeveRoot = createPartGroup('ARM-PIPE-SLEEVE', [0, 0, 90]);
  gSleeveRoot.add(engBox({ x: [28, 76], y: [-24, 24], z: [768, 825] }, mats.pipeSleeve, 'sleeve_deck_boot'));
  staticParts.push(finalizePartGroup(gSleeveRoot, mats.cadEdge));

  const sleeveJ2 = new THREE.Group();
  const s2Shape = makeRoundedRectShape(-24, 342, 26, 60, 12);
  sleeveJ2.add(engExtrudeXZ(s2Shape, -25, 25, mats.pipeSleeve, 'sleeve_upper_cover', 2, 3));
  // Lightweight isolation guide clips
  for (const cx of [40, 165, 290]) {
    sleeveJ2.add(engBox({ x: [cx - 6, cx + 6], y: [-28, 28], z: [24, 62] }, mats.aluFrame, `sleeve_clip_j2_${cx}`));
  }
  j2Pivot.add(sleeveJ2);

  const sleeveJ4 = new THREE.Group();
  const s4Shape = makeRoundedRectShape(-122, 224, 22, 52, 10);
  sleeveJ4.add(engExtrudeXZ(s4Shape, -24, 24, mats.pipeSleeve, 'sleeve_forearm_cover', 2, 3));
  for (const cx of [-60, 75, 185]) {
    sleeveJ4.add(engBox({ x: [cx - 6, cx + 6], y: [-27, 27], z: [20, 54] }, mats.aluFrame, `sleeve_clip_j4_${cx}`));
  }
  j4Pivot.add(sleeveJ4);

  const sleeveJ6 = new THREE.Group();
  sleeveJ6.add(engBox({ x: [-30, 46], y: [10, 50], z: [-6, 28] }, mats.pipeSleeve, 'sleeve_wrist_shroud'));
  j6Pivot.add(sleeveJ6);

  const sleeveSubGroups = [gSleeveRoot, sleeveJ2, sleeveJ4, sleeveJ6];
  for (const sub of sleeveSubGroups) {
    sub.traverse((c) => {
      if (c.isMesh) {
        c.userData.partId = 'ARM-PIPE-SLEEVE';
        c.castShadow = true;
      }
    });
  }

  const kinematicParts = [gJ1, gJ2, gJ3, gJ4, gJ5, gJ6, gNozzle, gCam];

  function setJoints(anglesDeg) {
    const [j1, j2, j3, j4, j5, j6] = anglesDeg;
    j1Pivot.rotation.y = THREE.MathUtils.degToRad(j1);
    j2Pivot.rotation.z = THREE.MathUtils.degToRad(j2);
    j3Pivot.rotation.z = THREE.MathUtils.degToRad(j3);
    j4Pivot.rotation.x = THREE.MathUtils.degToRad(j4);
    j5Pivot.rotation.z = THREE.MathUtils.degToRad(j5);
    j6Pivot.rotation.x = THREE.MathUtils.degToRad(j6);
  }

  function setPipesVisible(visible) {
    pipeSubGroups.forEach((g) => { g.visible = Boolean(visible); });
  }

  function setPipeSleeveVisible(visible) {
    sleeveSubGroups.forEach((g) => { g.visible = Boolean(visible); });
  }

  function setPipeSleeveExploreOffset(t) {
    // Lift the protective sleeve away in Explore mode so all 6 pipes become clearly visible!
    sleeveJ2.position.set(0, t * 0.09, 0);
    sleeveJ4.position.set(0, t * 0.09, 0);
    sleeveJ6.position.set(0, t * 0.07, 0);
  }

  function setSprayEffect(active, profile = {}) {
    sprayGroup.visible = Boolean(active);
    if (active) {
      sprayProfile = {
        colorHex: profile.colorHex ?? 0x38bdf8,
        lengthM: profile.lengthM ?? 0.44,
        spreadY: profile.spreadY ?? 1.0,
        spreadZ: profile.spreadZ ?? 1.0,
        speed: profile.speed ?? 1.8,
        dropScale: profile.dropScale ?? 1.0,
        opacity: profile.opacity ?? 0.32,
      };
      coneMat.color.setHex(sprayProfile.colorHex);
      coneMat.opacity = sprayProfile.opacity;
      dropMat.color.setHex(sprayProfile.colorHex);
      sprayCone.scale.set(sprayProfile.lengthM / 0.44, sprayProfile.spreadY, sprayProfile.spreadZ);
    }
  }

  function animateSpray(timeSec) {
    if (!sprayGroup.visible) return;
    for (const d of drops) {
      const t = (d.userData.phase + timeSec * sprayProfile.speed) % 1;
      const dist = 0.02 + t * sprayProfile.lengthM;
      const spreadBase = (dist / 0.44) * 0.11 * d.userData.radial;
      d.position.set(
        dist,
        Math.sin(d.userData.angle + timeSec * 2.2) * spreadBase * sprayProfile.spreadY,
        Math.cos(d.userData.angle + timeSec * 2.2) * spreadBase * sprayProfile.spreadZ
      );
      const s = (0.55 + t * 0.8) * sprayProfile.dropScale;
      d.scale.setScalar(s);
    }
  }

  function getToolTipEngMm() {
    j1Pivot.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    toolTipMarker.getWorldPosition(v);
    return [v.x / MM_TO_M, -v.z / MM_TO_M, v.y / MM_TO_M];
  }

  setJoints(ARM_PRESETS['Ready (Front)']);

  return {
    j1Pivot,
    toolSocket,
    staticParts,
    kinematicParts,
    setJoints,
    setPipesVisible,
    setPipeSleeveVisible,
    setPipeSleeveExploreOffset,
    setSprayEffect,
    animateSpray,
    getToolTipEngMm,
  };
}
