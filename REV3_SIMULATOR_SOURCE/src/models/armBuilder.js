import * as THREE from 'three';
import { MM, engToVec3, makeEngBox, makeLabelTexture, registerComponent } from './helpers.js';

function makeRobStrideActuator(radiusMm, lenMm, axis, bodyMat, trimMat, boltMat, labelText) {
  const g = new THREE.Group();
  const r = radiusMm * MM;
  const h = lenMm * MM;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), bodyMat);
  const flangeTop = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, h * 0.15, 32), trimMat);
  flangeTop.position.y = h * 0.425;
  const flangeBot = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, h * 0.15, 32), trimMat);
  flangeBot.position.y = -h * 0.425;
  const hubRing = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.54, h * 1.06, 24), trimMat);
  const innerCollar = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.34, h * 1.1, 20), boltMat);

  // 8-bolt pattern on actuator flange
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, h * 1.09, 6), boltMat);
    bolt.position.set(Math.cos(a) * r * 0.78, 0, Math.sin(a) * r * 0.78);
    g.add(bolt);
  }

  g.add(body, flangeTop, flangeBot, hubRing, innerCollar);

  // Label badge on side
  if (labelText) {
    const tex = makeLabelTexture([labelText, '48V ROBSTRIDE'], '#0f172a', '#e2e8f0', '#38bdf8');
    const lblMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.1, h * 0.55), lblMat);
    badge.position.set(0, 0, r + 0.0012);
    g.add(badge);
  }

  if (axis === 'Z') {
    g.rotation.x = Math.PI / 2;
  } else if (axis === 'X') {
    g.rotation.z = Math.PI / 2;
  }
  return g;
}

export function buildArmSubsystem(mats) {
  const groups = {};
  const pivots = {};

  // ---------------------------------------------------------------------------
  // 1. ARM-MNT: Shoulder Mounting Structure at Z = 960 mm (X=+135, Y=0)
  // ---------------------------------------------------------------------------
  const armMnt = new THREE.Group();
  armMnt.add(makeEngBox({ x: [85, 185], y: [-62, 62], z: [895, 922] }, mats.armHousing));
  const collarRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.072, 0.022, 32),
    mats.stainlessSteel
  );
  collarRing.position.copy(engToVec3(135, 0, 918));
  armMnt.add(collarRing);
  // 6 base mounting bolts on shoulder flange
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.026, 6), mats.fastenerBolt);
    b.position.copy(engToVec3(135 + Math.cos(a) * 58, Math.sin(a) * 58, 918));
    armMnt.add(b);
  }
  registerComponent(armMnt, 'ARM-MNT', { explodeVec_mm: [0, 0, 140] });
  groups['ARM-MNT'] = armMnt;

  // ---------------------------------------------------------------------------
  // 2. ARM-J1: Joint 1 — RS04 #1 Turret Yaw (pivot at 135, 0, 935)
  // ---------------------------------------------------------------------------
  const j1Pivot = new THREE.Group();
  j1Pivot.position.copy(engToVec3(135, 0, 935));
  const j1Visual = new THREE.Group();
  j1Visual.add(makeRobStrideActuator(60, 56, 'Y', mats.actuatorRS04, mats.armHousing, mats.fastenerBolt, 'J1 RS04'));
  const j1Block = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.044, 0.115), mats.armHousing);
  j1Block.position.y = -0.006;
  j1Visual.add(j1Block);
  j1Pivot.add(j1Visual);
  registerComponent(j1Pivot, 'ARM-J1', { explodeVec_mm: [0, 0, 35] });
  groups['ARM-J1'] = j1Pivot;
  pivots.J1 = j1Pivot;
  armMnt.add(j1Pivot);

  // ---------------------------------------------------------------------------
  // 3. ARM-L0: Link 1 — Shoulder Turret Riser Bracket (+25 mm up to J2 Z=960)
  // ---------------------------------------------------------------------------
  const l0 = new THREE.Group();
  const yokeBase = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.024, 0.108), mats.armLink);
  yokeBase.position.y = 0.015;
  const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.058, 0.014), mats.armLink);
  cheekL.position.set(0, 0.025, -0.052);
  const cheekR = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.058, 0.014), mats.armLink);
  cheekR.position.set(0, 0.025, 0.052);
  l0.add(yokeBase, cheekL, cheekR);
  registerComponent(l0, 'ARM-L0', { explodeVec_mm: [0, 0, 20] });
  groups['ARM-L0'] = l0;
  j1Pivot.add(l0);

  // ---------------------------------------------------------------------------
  // 4. ARM-J2: Joint 2 — RS04 #2 Shoulder Pitch (pivot at Z=960 mm)
  // ---------------------------------------------------------------------------
  const j2Pivot = new THREE.Group();
  j2Pivot.position.set(0, 0.025, 0);
  const j2Visual = new THREE.Group();
  j2Visual.add(makeRobStrideActuator(60, 56, 'Z', mats.actuatorRS04, mats.armHousing, mats.fastenerBolt, 'J2 RS04'));
  j2Pivot.add(j2Visual);
  registerComponent(j2Pivot, 'ARM-J2', { explodeVec_mm: [20, 0, 15] });
  groups['ARM-J2'] = j2Pivot;
  pivots.J2 = j2Pivot;
  l0.add(j2Pivot);

  // ---------------------------------------------------------------------------
  // 5. ARM-L1: Link 2 — Upper Arm Structural Link (L1 = 350 mm along +X)
  // ---------------------------------------------------------------------------
  const l1 = new THREE.Group();
  const spar1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.038, 0.014), mats.armLink);
  spar1.position.set(0.175, 0, 0.028);
  const spar2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.038, 0.014), mats.armLink);
  spar2.position.set(0.175, 0, -0.028);
  const coreTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.32, 20), mats.armCarbon);
  coreTube.rotation.z = Math.PI / 2;
  coreTube.position.set(0.175, 0, 0);
  // Machined clamp rings & side cable conduit
  [0.08, 0.175, 0.27].forEach((cx) => {
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.016, 18), mats.stainlessSteel);
    clamp.rotation.z = Math.PI / 2;
    clamp.position.set(cx, 0, 0);
    l1.add(clamp);
  });
  const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.29, 12), mats.cableData);
  sheath.rotation.z = Math.PI / 2;
  sheath.position.set(0.175, 0.024, 0);
  const powerSheath = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.29, 12), mats.cablePower);
  powerSheath.rotation.z = Math.PI / 2;
  powerSheath.position.set(0.175, -0.024, 0);
  l1.add(spar1, spar2, coreTube, sheath, powerSheath);
  registerComponent(l1, 'ARM-L1', { explodeVec_mm: [30, 0, 0] });
  groups['ARM-L1'] = l1;
  j2Pivot.add(l1);

  // ---------------------------------------------------------------------------
  // 6. ARM-J3: Joint 3 — RS03 #1 Elbow Pitch (at 0.350 m along L1)
  // ---------------------------------------------------------------------------
  const j3Pivot = new THREE.Group();
  j3Pivot.position.set(0.350, 0, 0);
  const j3Visual = new THREE.Group();
  j3Visual.add(makeRobStrideActuator(53, 56, 'Z', mats.actuatorRS03, mats.armHousing, mats.fastenerBolt, 'J3 RS03'));
  j3Pivot.add(j3Visual);
  registerComponent(j3Pivot, 'ARM-J3', { explodeVec_mm: [35, 0, 0] });
  groups['ARM-J3'] = j3Pivot;
  pivots.J3 = j3Pivot;
  l1.add(j3Pivot);

  // ---------------------------------------------------------------------------
  // 7. ARM-L2A: Link 3 — Proximal Forearm Link (112 mm)
  // ---------------------------------------------------------------------------
  const l2a = new THREE.Group();
  const fCheek1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.012), mats.armLink);
  fCheek1.position.set(0.056, 0, 0.024);
  const fCheek2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.012), mats.armLink);
  fCheek2.position.set(0.056, 0, -0.024);
  const fHub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.075, 20), mats.armHousing);
  fHub.rotation.z = Math.PI / 2;
  fHub.position.set(0.068, 0, 0);
  l2a.add(fCheek1, fCheek2, fHub);
  registerComponent(l2a, 'ARM-L2A', { explodeVec_mm: [25, 0, 0] });
  groups['ARM-L2A'] = l2a;
  j3Pivot.add(l2a);

  // ---------------------------------------------------------------------------
  // 8. ARM-J4: Joint 4 — RS03 #2 Forearm Roll (at 0.112 m along L2)
  // ---------------------------------------------------------------------------
  const j4Pivot = new THREE.Group();
  j4Pivot.position.set(0.112, 0, 0);
  const j4Visual = new THREE.Group();
  j4Visual.add(makeRobStrideActuator(53, 56, 'X', mats.actuatorRS03, mats.armHousing, mats.fastenerBolt, 'J4 RS03'));
  j4Pivot.add(j4Visual);
  registerComponent(j4Pivot, 'ARM-J4', { explodeVec_mm: [25, 0, 0] });
  groups['ARM-J4'] = j4Pivot;
  pivots.J4 = j4Pivot;
  l2a.add(j4Pivot);

  // ---------------------------------------------------------------------------
  // 9. ARM-L2B: Wrist Link — Distal Forearm Link (208 mm -> total L2 = 320 mm)
  // ---------------------------------------------------------------------------
  const l2b = new THREE.Group();
  const distTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.19, 24), mats.armLink);
  distTube.rotation.z = Math.PI / 2;
  distTube.position.set(0.104, 0, 0);
  const distCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.02, 20), mats.armCarbon);
  distCollar.rotation.z = Math.PI / 2;
  distCollar.position.set(0.11, 0, 0);
  const wCheek1 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.034, 0.01), mats.armHousing);
  wCheek1.position.set(0.195, 0, 0.026);
  const wCheek2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.034, 0.01), mats.armHousing);
  wCheek2.position.set(0.195, 0, -0.026);
  l2b.add(distTube, distCollar, wCheek1, wCheek2);
  registerComponent(l2b, 'ARM-L2B', { explodeVec_mm: [30, 0, 0] });
  groups['ARM-L2B'] = l2b;
  j4Pivot.add(l2b);

  // ---------------------------------------------------------------------------
  // 10. ARM-J5: Joint 5 — RS02 #1 Wrist Pitch (at 0.208 m -> total L2=320 mm)
  // ---------------------------------------------------------------------------
  const j5Pivot = new THREE.Group();
  j5Pivot.position.set(0.208, 0, 0);
  const j5Visual = new THREE.Group();
  j5Visual.add(makeRobStrideActuator(39.25, 45.5, 'Z', mats.actuatorRS02, mats.armHousing, mats.fastenerBolt, 'J5 RS02'));
  j5Pivot.add(j5Visual);
  registerComponent(j5Pivot, 'ARM-J5', { explodeVec_mm: [35, 0, 0] });
  groups['ARM-J5'] = j5Pivot;
  pivots.J5 = j5Pivot;
  l2b.add(j5Pivot);

  // ---------------------------------------------------------------------------
  // 11. ARM-J6: Joint 6 — RS02 #2 Tool Roll (at +0.032 m from J5)
  // ---------------------------------------------------------------------------
  const j6Pivot = new THREE.Group();
  j6Pivot.position.set(0.032, 0, 0);
  const j6Visual = new THREE.Group();
  j6Visual.add(makeRobStrideActuator(39.25, 45.5, 'X', mats.actuatorRS02, mats.armHousing, mats.fastenerBolt, 'J6 RS02'));
  j6Pivot.add(j6Visual);
  registerComponent(j6Pivot, 'ARM-J6', { explodeVec_mm: [25, 0, 0] });
  groups['ARM-J6'] = j6Pivot;
  pivots.J6 = j6Pivot;
  j5Pivot.add(j6Pivot);

  // ---------------------------------------------------------------------------
  // 12. End Effector Assembly (Coupler + Arm Orbbec 335Le + Shutter + Tool)
  // ---------------------------------------------------------------------------
  const cpl = new THREE.Group();
  cpl.position.set(0.03, 0, 0);
  const cplFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.026, 24), mats.stainlessSteel);
  cplFlange.rotation.z = Math.PI / 2;
  const camBracket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.048, 0.046), mats.darkSteel);
  camBracket.position.set(0.004, 0.032, 0);
  cpl.add(cplFlange, camBracket);
  registerComponent(cpl, 'ARM-CPL', { explodeVec_mm: [25, 0, 0] });
  groups['ARM-CPL'] = cpl;
  j6Pivot.add(cpl);

  // 12b. ARM-CAM: Arm-Mounted Orbbec Gemini 335Le (124 x 29 x 50 mm)
  const armCam = new THREE.Group();
  armCam.position.set(0.008, 0.056, 0);
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.029, 0.124), mats.cameraBody);
  const camBezel = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.025, 0.118), mats.stainlessSteel);
  camBezel.position.set(0.024, 0, 0);
  [-0.042, 0, 0.042].forEach((lz, idx) => {
    const r = idx === 1 ? 0.006 : 0.008;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.006, 18), mats.cameraLens);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(0.026, 0, lz);
    armCam.add(lens);
  });
  const m12 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.016, 12), mats.stainlessSteel);
  m12.rotation.z = Math.PI / 2;
  m12.position.set(-0.031, 0, -0.035);
  armCam.add(camBody, camBezel, m12);
  // Camera optical origin anchor (+X local forward)
  const camOpticalAnchor = new THREE.Group();
  camOpticalAnchor.position.set(0.027, 0, 0);
  armCam.add(camOpticalAnchor);
  pivots.armCamOptical = camOpticalAnchor;

  registerComponent(armCam, 'ARM-CAM', { explodeVec_mm: [15, 0, 45] });
  groups['ARM-CAM'] = armCam;
  cpl.add(armCam);

  // 12c. ARM-SHT: Fail-Closed Camera Inspection Shutter
  const shutterPivot = new THREE.Group();
  shutterPivot.position.set(0.028, 0.016, 0);
  const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.134, 12), mats.stainlessSteel);
  hingePin.rotation.x = Math.PI / 2;
  const shutterPlate = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.032, 0.128), mats.shutterOrange);
  shutterPlate.position.set(0.002, -0.016, 0);
  const shutterLip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.128), mats.armHousing);
  shutterLip.position.set(-0.002, -0.030, 0);
  shutterPivot.add(hingePin, shutterPlate, shutterLip);
  registerComponent(shutterPivot, 'ARM-SHT', { explodeVec_mm: [25, 0, 0] });
  groups['ARM-SHT'] = shutterPivot;
  pivots.shutter = shutterPivot;
  armCam.add(shutterPivot);

  // 12d. ARM-TOOL: Cleaning Tool Interface & Interchangeable Brush Head (reaches +0.058 m -> total L3=120 mm from J5)
  const tool = new THREE.Group();
  tool.position.set(0.015, 0, 0);
  const toolShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.032, 18), mats.stainlessSteel);
  toolShaft.rotation.z = Math.PI / 2;
  toolShaft.position.x = 0.016;
  const toolHeadPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 22), mats.podBlue);
  toolHeadPlate.rotation.z = Math.PI / 2;
  toolHeadPlate.position.x = 0.034;
  const toolBristles = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.026, 0.022, 22), mats.bristleBlue);
  toolBristles.rotation.z = Math.PI / 2;
  toolBristles.position.x = 0.050;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.024, 12), mats.stainlessSteel);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(0.038, -0.024, 0);
  tool.add(toolShaft, toolHeadPlate, toolBristles, nozzle);

  // Exact tool tip anchor for FK readout & trajectory visualization
  const toolTipAnchor = new THREE.Group();
  toolTipAnchor.position.set(0.061, 0, 0);
  tool.add(toolTipAnchor);
  pivots.toolTip = toolTipAnchor;

  registerComponent(tool, 'ARM-TOOL', { explodeVec_mm: [45, 0, 0] });
  groups['ARM-TOOL'] = tool;
  cpl.add(tool);

  return { groups, pivots };
}
