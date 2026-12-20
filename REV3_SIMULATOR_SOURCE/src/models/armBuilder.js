import * as THREE from 'three';
import {
  MM,
  engToVec3,
  makeEngBox,
  makeEngTube,
  makeLabelTexture,
  registerComponent,
} from './helpers.js';

function makeIndustrialJointDrum(radiusMm, lenMm, axis, bodyMat, ringMat, boltMat, labelText) {
  const g = new THREE.Group();
  const r = radiusMm * MM;
  const h = lenMm * MM;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), bodyMat);
  const bezelTop = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.04, h * 0.14, 32), ringMat);
  bezelTop.position.y = h * 0.43;
  const bezelBot = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.04, h * 0.14, 32), ringMat);
  bezelBot.position.y = -h * 0.43;
  const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, h * 1.05, 24), ringMat);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, h * 1.08, 6), boltMat);
    bolt.position.set(Math.cos(a) * r * 0.76, 0, Math.sin(a) * r * 0.76);
    g.add(bolt);
  }
  g.add(body, bezelTop, bezelBot, centerHub);

  if (labelText) {
    const tex = makeLabelTexture([labelText, '48V INDUSTRIAL'], '#0b101b', '#e2e8f0', '#38bdf8');
    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 0.95, h * 0.42),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })
    );
    lbl.position.set(0, 0, r + 0.0012);
    g.add(lbl);
  }

  if (axis === 'Z') g.rotation.x = Math.PI / 2;
  else if (axis === 'X') g.rotation.z = Math.PI / 2;
  return g;
}

function buildUniqueToolHead(kind, mats) {
  const g = new THREE.Group();
  // Heavy-duty Stainless Catch Rod + Grooved Collar Button for Parallel-Jaw Rod Gripper
  const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.044, 16), mats.stainlessSteel);
  rodShaft.rotation.z = Math.PI / 2;
  rodShaft.position.x = 0.022;
  const rodCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.007, 18), mats.darkSteel);
  rodCollar.rotation.z = Math.PI / 2;
  rodCollar.position.x = 0.012;
  const rodKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0078, 0.006, 18), mats.stainlessSteel);
  rodKnob.rotation.z = Math.PI / 2;
  rodKnob.position.x = 0.002;
  g.add(rodShaft, rodCollar, rodKnob);

  if (kind === 'red') {
    // Elongated WC / Toilet Bowl Brush with domed radial bristles + under-rim tuft
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.010, 0.012, 18), mats.darkSteel);
    bell.rotation.z = Math.PI / 2;
    bell.position.x = 0.046;
    const matBristle = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.85 });
    const headBase = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.042, 16), mats.darkSteel);
    headBase.rotation.z = Math.PI / 2;
    headBase.position.x = 0.068;
    g.add(bell, headBase);
    for (let r = 0; r < 3; r += 1) {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + r * 0.4;
        const tuft = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.0042, 0.022, 7), matBristle);
        tuft.position.set(0.056 + r * 0.013, Math.cos(a) * 0.016, Math.sin(a) * 0.016);
        tuft.rotation.x = a;
        tuft.rotation.z = -0.35;
        g.add(tuft);
      }
    }
    const rimTuft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.022, 12), matBristle);
    rimTuft.position.set(0.062, 0.022, 0);
    g.add(rimTuft);
  } else if (kind === 'urinal') {
    // Curved sanitary urinal brush with angled crescent scrub head
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.014), mats.darkSteel);
    neck.position.set(0.054, -0.006, 0);
    neck.rotation.z = -0.32;
    const matTeal = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.84 });
    const crescent = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.020, 18, 1, false, 0, Math.PI), matTeal);
    crescent.rotation.z = Math.PI / 2;
    crescent.position.set(0.072, -0.008, 0);
    const tipPad = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), matTeal);
    tipPad.scale.set(0.85, 1.1, 1.0);
    tipPad.position.set(0.080, -0.008, 0);
    g.add(neck, crescent, tipPad);
  } else if (kind === 'squeegee') {
    // Cast Y-frame mirror & glass squeegee with wide tapered rubber blade
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.024), mats.darkSteel);
    hub.position.x = 0.048;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.007, 0.007), mats.stainlessSteel);
    armL.position.set(0.062, 0, 0.022);
    armL.rotation.y = -0.55;
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.007, 0.007), mats.stainlessSteel);
    armR.position.set(0.062, 0, -0.022);
    armR.rotation.y = 0.55;
    const channel = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.010, 0.064), mats.stainlessSteel);
    channel.position.x = 0.072;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.005, 0.068), mats.squeegeeRubber);
    blade.position.x = 0.082;
    g.add(hub, armL, armR, channel, blade);
  } else {
    // 'blue': Contoured oval dual-layer sink & counter scrubber pad (Ø <= 59 mm to spin freely inside POD-1)
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.024, 12), mats.darkSteel);
    knuckle.rotation.x = Math.PI / 2;
    knuckle.position.x = 0.048;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 22), mats.stainlessSteel);
    plate.rotation.z = Math.PI / 2;
    plate.scale.set(1, 1, 1.22);
    plate.position.x = 0.056;
    const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.016, 22), mats.podBlue);
    foam.rotation.z = Math.PI / 2;
    foam.scale.set(1, 1, 1.22);
    foam.position.x = 0.068;
    const scour = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.007, 22), mats.batteryAccent);
    scour.rotation.z = Math.PI / 2;
    scour.scale.set(1, 1, 1.20);
    scour.position.x = 0.079;
    g.add(knuckle, plate, foam, scour);
  }
  return g;
}

export function buildArmSubsystem(mats) {
  const groups = {};
  const pivots = {};

  // ---------------------------------------------------------------------------
  // 1. ARM-MNT: Cylindrical Rounded Top-Deck Mounting Pedestal (Moved Back to X=18, Y=0, Z=732..754)
  // ---------------------------------------------------------------------------
  const armMnt = new THREE.Group();
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.016, 32), mats.armHousing);
  baseDisc.position.copy(engToVec3(18, 0, 738));
  const collarRing = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.014, 32), mats.stainlessSteel);
  collarRing.position.copy(engToVec3(18, 0, 750));
  armMnt.add(baseDisc, collarRing);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.018, 6), mats.fastenerBolt);
    b.position.copy(engToVec3(18 + Math.cos(a) * 44, Math.sin(a) * 44, 748));
    armMnt.add(b);
  }
  registerComponent(armMnt, 'ARM-MNT', { explodeVec_mm: [0, 0, 140] });
  groups['ARM-MNT'] = armMnt;

  // ---------------------------------------------------------------------------
  // 2. ARM-J1: Base Yaw Turret (pivot at X=18, Y=0, Z=764)
  // ---------------------------------------------------------------------------
  const j1Pivot = new THREE.Group();
  j1Pivot.position.copy(engToVec3(18, 0, 764));
  const j1Visual = new THREE.Group();
  j1Visual.add(makeIndustrialJointDrum(48, 44, 'Y', mats.actuatorRS04, mats.armHousing, mats.fastenerBolt, 'J1 YAW'));
  j1Pivot.add(j1Visual);
  registerComponent(j1Pivot, 'ARM-J1', { explodeVec_mm: [0, 0, 50] });
  groups['ARM-J1'] = j1Pivot;
  pivots.J1 = j1Pivot;
  armMnt.add(j1Pivot);

  // ---------------------------------------------------------------------------
  // 3. ARM-L0: Sculpted Shoulder Offset Bracket (+26 mm up to Z=790, +75 mm +Y offset)
  // ---------------------------------------------------------------------------
  const l0 = new THREE.Group();
  const yokeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.026, 24), mats.armLink);
  yokeBase.position.y = 0.016;
  const offsetArm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.082, 20), mats.armLink);
  offsetArm.rotation.x = Math.PI / 2;
  offsetArm.position.set(0, 0.026, -0.038);
  l0.add(yokeBase, offsetArm);
  registerComponent(l0, 'ARM-L0', { explodeVec_mm: [0, 0, 35] });
  groups['ARM-L0'] = l0;
  j1Pivot.add(l0);

  // ---------------------------------------------------------------------------
  // 4. ARM-J2: Shoulder Pitch Actuator (pivot at Z=790 mm, Y=+75 mm)
  // ---------------------------------------------------------------------------
  const j2Pivot = new THREE.Group();
  j2Pivot.position.set(0, 0.026, -0.075);
  const j2Visual = new THREE.Group();
  j2Visual.add(makeIndustrialJointDrum(50, 52, 'Z', mats.actuatorRS04, mats.armHousing, mats.fastenerBolt, 'J2 SHOULDER'));
  j2Pivot.add(j2Visual);
  registerComponent(j2Pivot, 'ARM-J2', { explodeVec_mm: [20, 0, 30] });
  groups['ARM-J2'] = j2Pivot;
  pivots.J2 = j2Pivot;
  l0.add(j2Pivot);

  // ---------------------------------------------------------------------------
  // 5. ARM-L1: Black Sculpted Industrial Upper Arm Link (L1 = 310 mm along +X)
  // ---------------------------------------------------------------------------
  const l1 = new THREE.Group();
  const l1Tube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.290, 24), mats.armCarbon);
  l1Tube.rotation.z = Math.PI / 2;
  l1Tube.position.set(0.155, 0, 0);
  const l1Spine = new THREE.Mesh(new THREE.BoxGeometry(0.280, 0.050, 0.040), mats.armLink);
  l1Spine.position.set(0.155, 0, 0);
  [0.055, 0.155, 0.255].forEach((cx) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 20), mats.darkSteel);
    ring.rotation.z = Math.PI / 2;
    ring.position.set(cx, 0, 0);
    l1.add(ring);
  });
  l1.add(l1Tube, l1Spine);
  registerComponent(l1, 'ARM-L1', { explodeVec_mm: [40, 0, 20] });
  groups['ARM-L1'] = l1;
  j2Pivot.add(l1);

  // ---------------------------------------------------------------------------
  // 6. ARM-J3: Elbow Pitch Actuator (at +0.310 m along L1)
  // ---------------------------------------------------------------------------
  const j3Pivot = new THREE.Group();
  j3Pivot.position.set(0.310, 0, 0);
  const j3Visual = new THREE.Group();
  j3Visual.add(makeIndustrialJointDrum(44, 48, 'Z', mats.actuatorRS03, mats.armHousing, mats.fastenerBolt, 'J3 ELBOW'));
  j3Pivot.add(j3Visual);
  registerComponent(j3Pivot, 'ARM-J3', { explodeVec_mm: [45, 0, 25] });
  groups['ARM-J3'] = j3Pivot;
  pivots.J3 = j3Pivot;
  l1.add(j3Pivot);

  // ---------------------------------------------------------------------------
  // 7. ARM-L2A: Proximal Forearm Housing (120 mm)
  // ---------------------------------------------------------------------------
  const l2a = new THREE.Group();
  const fBody = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.035, 0.120, 22), mats.armLink);
  fBody.rotation.z = Math.PI / 2;
  fBody.position.set(0.060, 0, 0);
  l2a.add(fBody);
  registerComponent(l2a, 'ARM-L2A', { explodeVec_mm: [35, 0, 15] });
  groups['ARM-L2A'] = l2a;
  j3Pivot.add(l2a);

  // ---------------------------------------------------------------------------
  // 8. ARM-J4: Forearm Roll Actuator (at 0.120 m)
  // ---------------------------------------------------------------------------
  const j4Pivot = new THREE.Group();
  j4Pivot.position.set(0.120, 0, 0);
  const j4Visual = new THREE.Group();
  j4Visual.add(makeIndustrialJointDrum(40, 46, 'X', mats.actuatorRS03, mats.armHousing, mats.fastenerBolt, 'J4 ROLL'));
  j4Pivot.add(j4Visual);
  registerComponent(j4Pivot, 'ARM-J4', { explodeVec_mm: [30, 0, 15] });
  groups['ARM-J4'] = j4Pivot;
  pivots.J4 = j4Pivot;
  l2a.add(j4Pivot);

  // ---------------------------------------------------------------------------
  // 9. ARM-L2B: Tapered Distal Forearm Link (245 mm -> total L2 = 365 mm)
  // ---------------------------------------------------------------------------
  const l2b = new THREE.Group();
  const distTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.031, 0.235, 24), mats.armLink);
  distTube.rotation.z = Math.PI / 2;
  distTube.position.set(0.123, 0, 0);
  const wFork1 = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.009), mats.armHousing);
  wFork1.position.set(0.234, 0, 0.022);
  const wFork2 = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.009), mats.armHousing);
  wFork2.position.set(0.234, 0, -0.022);
  l2b.add(distTube, wFork1, wFork2);
  registerComponent(l2b, 'ARM-L2B', { explodeVec_mm: [35, 0, 15] });
  groups['ARM-L2B'] = l2b;
  j4Pivot.add(l2b);

  // ---------------------------------------------------------------------------
  // 10. ARM-J5: Wrist Pitch (at 0.245 m -> total L2=365 mm)
  // ---------------------------------------------------------------------------
  const j5Pivot = new THREE.Group();
  j5Pivot.position.set(0.245, 0, 0);
  const j5Visual = new THREE.Group();
  j5Visual.add(makeIndustrialJointDrum(34, 38, 'Z', mats.actuatorRS02, mats.armHousing, mats.fastenerBolt, 'J5 WRIST'));
  j5Pivot.add(j5Visual);
  registerComponent(j5Pivot, 'ARM-J5', { explodeVec_mm: [35, 0, 15] });
  groups['ARM-J5'] = j5Pivot;
  pivots.J5 = j5Pivot;
  l2b.add(j5Pivot);

  // ---------------------------------------------------------------------------
  // 11. ARM-J6: Tool Roll Actuator (at +0.028 m)
  // ---------------------------------------------------------------------------
  const j6Pivot = new THREE.Group();
  j6Pivot.position.set(0.028, 0, 0);
  const j6Visual = new THREE.Group();
  j6Visual.add(makeIndustrialJointDrum(32, 36, 'X', mats.actuatorRS02, mats.armHousing, mats.fastenerBolt, 'J6 TOOL'));
  j6Pivot.add(j6Visual);
  registerComponent(j6Pivot, 'ARM-J6', { explodeVec_mm: [30, 0, 15] });
  groups['ARM-J6'] = j6Pivot;
  pivots.J6 = j6Pivot;
  j5Pivot.add(j6Pivot);

  // ---------------------------------------------------------------------------
  // 12. Quick-Change Tool Coupler, Wrist Camera, Shutter, Light & Unique Tools
  // ---------------------------------------------------------------------------
  // Parallel Two-Finger V-Groove Industrial Rod Gripper + Quick-Change Lock Ring
  const cpl = new THREE.Group();
  cpl.position.set(0.024, 0, 0);
  const cplFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.018, 24), mats.stainlessSteel);
  cplFlange.rotation.z = Math.PI / 2;
  const gripperRail = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.062), mats.darkSteel);
  gripperRail.position.x = 0.006;
  const latchRing = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.006, 24), mats.podBlue);
  latchRing.rotation.z = Math.PI / 2;
  latchRing.position.x = 0.004;
  // Two articulated clamping fingers catching brush rod collar cleanly!
  const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.015, 0.008), mats.stainlessSteel);
  jawL.position.set(0.020, 0, 0.016);
  const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.015, 0.008), mats.stainlessSteel);
  jawR.position.set(0.020, 0, -0.016);
  const camBracket = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.040, 0.042), mats.darkSteel);
  camBracket.position.set(0.004, 0.028, 0);
  cpl.add(cplFlange, gripperRail, latchRing, jawL, jawR, camBracket);
  pivots.latchRing = latchRing;
  pivots.jawL = jawL;
  pivots.jawR = jawR;
  registerComponent(cpl, 'ARM-CPL', { explodeVec_mm: [30, 0, 15] });
  groups['ARM-CPL'] = cpl;
  j6Pivot.add(cpl);

  // 12b. ARM-CAM (Mounted symmetrically atop J5 pivot so bottom face stays >= 24 mm above Z=736 lid during pod plunges!)
  const armCam = new THREE.Group();
  armCam.position.set(0.002, 0.044, 0);
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.024, 0.110), mats.cameraBody);
  const camBezel = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.020, 0.104), mats.stainlessSteel);
  camBezel.position.set(0.019, 0, 0);
  [-0.036, 0, 0.036].forEach((lz, idx) => {
    const r = idx === 1 ? 0.005 : 0.0075;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.006, 16), mats.cameraLens);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(0.021, 0, lz);
    armCam.add(lens);
  });
  const camOpticalAnchor = new THREE.Group();
  camOpticalAnchor.position.set(0.022, 0, 0);
  armCam.add(camBody, camBezel, camOpticalAnchor);
  pivots.armCamOptical = camOpticalAnchor;
  registerComponent(armCam, 'ARM-CAM', { explodeVec_mm: [20, 0, 50] });
  groups['ARM-CAM'] = armCam;
  j5Pivot.add(armCam);

  // 12c. ARM-SHT
  const shutterPivot = new THREE.Group();
  shutterPivot.position.set(0.023, 0.014, 0);
  const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.116, 12), mats.stainlessSteel);
  hingePin.rotation.x = Math.PI / 2;
  const shutterPlate = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.026, 0.110), mats.shutterOrange);
  shutterPlate.position.set(0.002, -0.013, 0);
  shutterPivot.add(hingePin, shutterPlate);
  registerComponent(shutterPivot, 'ARM-SHT', { explodeVec_mm: [25, 0, 0] });
  groups['ARM-SHT'] = shutterPivot;
  pivots.shutter = shutterPivot;
  armCam.add(shutterPivot);

  // 12d. ARM-TOOL: Holds all 4 distinct realistic tool geometries (toggled by setTool(kind)) + precision 6-line nozzle
  const tool = new THREE.Group();
  tool.position.set(0.012, 0, 0);
  const toolKinds = {
    red: buildUniqueToolHead('red', mats),
    urinal: buildUniqueToolHead('urinal', mats),
    blue: buildUniqueToolHead('blue', mats),
    squeegee: buildUniqueToolHead('squeegee', mats),
  };
  Object.entries(toolKinds).forEach(([k, grp]) => {
    grp.visible = k === 'red';
    grp.traverse((o) => { if (o.isMesh) o.userData.forceHidden = k !== 'red'; });
    tool.add(grp);
  });
  pivots.toolKinds = toolKinds;

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0045, 0.026, 12), mats.stainlessSteel);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(0.036, -0.022, 0);
  tool.add(nozzle);
  const nozzleTip = new THREE.Group();
  nozzleTip.position.set(0.050, -0.022, 0);
  tool.add(nozzleTip);
  pivots.nozzleTip = nozzleTip;

  const toolTipAnchor = new THREE.Group();
  toolTipAnchor.position.set(0.083, 0, 0); // total J5->tip = 28 + 24 + 12 + 83 = 147 mm (approx ~135-145)
  tool.add(toolTipAnchor);
  pivots.toolTip = toolTipAnchor;

  registerComponent(tool, 'ARM-TOOL', { explodeVec_mm: [50, 0, 0] });
  groups['ARM-TOOL'] = tool;
  cpl.add(tool);

  // 12e. LGT-ARM (also mounted cleanly on J5 wrist pitch beside ARM-CAM)
  const lgt = new THREE.Group();
  lgt.position.set(0.002, 0.044, 0);
  const ledMat = mats.ledRing;
  [0.016, -0.016].forEach((ly) => {
    const barBody = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.005, 0.092), mats.armHousing);
    barBody.position.set(0.018, ly, 0);
    const barLens = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0035, 0.086), ledMat);
    barLens.position.set(0.023, ly, 0);
    lgt.add(barBody, barLens);
  });
  const spot = new THREE.SpotLight(0xfff7d6, 0, 1.2, Math.PI / 5, 0.5, 1.5);
  spot.position.set(0.026, 0, 0);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0.5, 0, 0);
  lgt.add(spot, spotTarget);
  spot.target = spotTarget;
  pivots.ledSpot = spot;
  registerComponent(lgt, 'LGT-ARM', { explodeVec_mm: [20, 0, 70] });
  pivots.ledMats = [];
  lgt.traverse((o) => { if (o.isMesh && o.geometry.parameters.width === 0.002) pivots.ledMats.push(o.material); });
  groups['LGT-ARM'] = lgt;
  j5Pivot.add(lgt);

  // ---------------------------------------------------------------------------
  // 13. ARM-HOSE-6 & ARM-SLEEVE: 6 Fluid Hoses Flexing Along Joints + Lightweight Protective Sleeve
  // ---------------------------------------------------------------------------
  const hoseMats = [
    mats.tankClearWater,
    mats.tankBlueDet,
    mats.tankGreenHocl,
    mats.tankOrangeAcid,
    mats.tankPurpleGlass,
    mats.stainlessSteel,
  ];
  const armHose6 = new THREE.Group();
  // Base deck gland riser entering compact J1 pedestal (X=15..42, Z=720..766)
  hoseMats.forEach((hm, idx) => {
    const dy = (idx - 2.5) * 4.2;
    armHose6.add(makeEngTube([[15, dy, 720], [26, dy, 744], [36, dy * 0.8, 766]], 2.1, hm, 14));
  });
  registerComponent(armHose6, 'ARM-HOSE-6', { explodeVec_mm: [-30, 0, 80] });
  groups['ARM-HOSE-6'] = armHose6;

  // Articulated hose segments attached cleanly to L1, L2B, and Wrist (move seamlessly with joints!)
  const hoseL1 = new THREE.Group();
  const hoseL2 = new THREE.Group();
  const hoseWrist = new THREE.Group();
  hoseMats.forEach((hm, idx) => {
    const dz = (idx - 2.5) * 0.0042;
    const c1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.01, 0.036, dz),
      new THREE.Vector3(0.068, 0.044, dz),
      new THREE.Vector3(0.230, 0.044, dz),
      new THREE.Vector3(0.320, 0.036, dz),
    ]);
    hoseL1.add(new THREE.Mesh(new THREE.TubeGeometry(c1, 16, 0.0020, 8, false), hm));

    const c2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.125, 0.032, dz),
      new THREE.Vector3(-0.02, 0.038, dz),
      new THREE.Vector3(0.17, 0.034, dz),
      new THREE.Vector3(0.24, 0.028, dz),
    ]);
    hoseL2.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 16, 0.0019, 8, false), hm));

    const c3 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.025, 0.026, dz),
      new THREE.Vector3(0.015, 0.020, dz * 0.6),
      new THREE.Vector3(0.055, -0.020, 0),
    ]);
    hoseWrist.add(new THREE.Mesh(new THREE.TubeGeometry(c3, 10, 0.0017, 7, false), hm));
  });
  [hoseL1, hoseL2, hoseWrist].forEach((grp) => {
    grp.traverse((o) => { if (o.isMesh) o.userData.componentId = 'ARM-HOSE-6'; });
  });
  l1.add(hoseL1);
  l2b.add(hoseL2);
  cpl.add(hoseWrist);

  // ARM-SLEEVE: Slim rounded conduit cover hiding the 6 hoses without adding arm bulk
  const armSleeve = new THREE.Group();
  armSleeve.add(makeEngBox({ x: [-12, 16], y: [-16, 16], z: [730, 768] }, mats.armSleeve));
  registerComponent(armSleeve, 'ARM-SLEEVE', { explodeVec_mm: [0, 0, 140] });
  groups['ARM-SLEEVE'] = armSleeve;

  const sleeveL1 = new THREE.Group();
  const sl1Tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.300, 16), mats.armSleeve);
  sl1Tube.rotation.z = Math.PI / 2;
  sl1Tube.position.set(0.155, 0.041, 0);
  sleeveL1.add(sl1Tube);
  for (let cx = 0.035; cx <= 0.275; cx += 0.042) {
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.010, 16), mats.darkSteel);
    rib.rotation.z = Math.PI / 2;
    rib.position.set(cx, 0.041, 0);
    sleeveL1.add(rib);
  }

  const sleeveL2 = new THREE.Group();
  const sl2Tube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.335, 16), mats.armSleeve);
  sl2Tube.rotation.z = Math.PI / 2;
  sl2Tube.position.set(0.065, 0.034, 0);
  sleeveL2.add(sl2Tube);
  for (let cx = -0.07; cx <= 0.20; cx += 0.042) {
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.009, 16), mats.darkSteel);
    rib.rotation.z = Math.PI / 2;
    rib.position.set(cx, 0.034, 0);
    sleeveL2.add(rib);
  }

  [sleeveL1, sleeveL2].forEach((grp) => {
    grp.traverse((o) => {
      if (o.isMesh) {
        o.userData.componentId = 'ARM-SLEEVE';
        o.userData.isSleeve = true;
      }
    });
  });
  l1.add(sleeveL1);
  l2b.add(sleeveL2);

  // ---------------------------------------------------------------------------
  // 14. ARM-REST: Top-Deck Rounded Rubber Stow Cradle (on Z=734 top lid)
  // ---------------------------------------------------------------------------
  const rest = new THREE.Group();
  const restBase = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.008, 20), mats.darkSteel);
  restBase.position.copy(engToVec3(158, 75, 738));
  const restPad = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.005, 20), mats.rubberPad);
  restPad.position.copy(engToVec3(158, 75, 744.5));
  rest.add(restBase, restPad);
  registerComponent(rest, 'ARM-REST', { explodeVec_mm: [30, 70, 90] });
  groups['ARM-REST'] = rest;

  return { groups, pivots };
}
