import * as THREE from 'three';
import {
  MM,
  engToVec3,
  makeEngBox,
  makeEngCylX,
  makeEngCylZ,
  makeEngExtrudeXY,
  makeRoundedPlanShape,
  registerComponent,
} from './helpers.js';

export function buildScrubberAndSqueegee(mats) {
  const groups = {};
  const animRefs = { brushes: [], sprayCones: [], pvaRoller: null, squeegee: null, vacDeployT: 0, updateDryVacuum: null, dustLevel: 0.08, emptyDustBox: null };

  // ---------------------------------------------------------------------------
  // 1. CIRCULAR SCRUBBER (Ø230 mm directly UNDERNEATH the fixed rounded dirt box)
  // ---------------------------------------------------------------------------
  const scX = 138;
  const scY = 0;

  const frame = new THREE.Group();
  frame.add(makeEngCylZ(scX, scY, 44, 62, 122, 122, mats.darkSteel, 32));
  frame.add(makeEngCylZ(scX, scY, 62, 74, 96, 114, mats.chassisAlum, 32));
  frame.add(makeEngCylZ(scX, scY, 4, 44, 124, 126, mats.epdmRubber, 32));
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    frame.add(makeEngCylZ(scX + Math.cos(a) * 86, scY + Math.sin(a) * 86, 60, 88, 6.5, 6.5, mats.stainlessSteel, 12));
  }
  registerComponent(frame, 'SCR-FRAME', { explodeVec_mm: [0, 0, -120] });
  groups['SCR-FRAME'] = frame;

  const scrubHead = new THREE.Group();
  scrubHead.position.copy(engToVec3(scX, scY, 0));
  scrubHead.userData.spinDir = 1;
  // Circular Floor Scrubber (Ø230 mm rotary shroud & outer scrub pad ring)
  const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(115 * MM, 115 * MM, 14 * MM, 36), mats.podBlue);
  discMesh.position.y = 22 * MM;
  const padRing = new THREE.Mesh(new THREE.CylinderGeometry(108 * MM, 112 * MM, 10 * MM, 32), mats.batteryAccent);
  padRing.position.y = 11 * MM;
  scrubHead.add(discMesh, padRing);
  // Four Floor Brushes mounted inside the circular floor scrubber cluster
  [
    [38, 38],
    [38, -38],
    [-38, 38],
    [-38, -38],
  ].forEach(([bx, by], idx) => {
    const subBrush = new THREE.Group();
    subBrush.position.set(bx * MM, 0, -by * MM);
    subBrush.userData.spinDir = idx % 2 === 0 ? 1 : -1;
    const bCore = new THREE.Mesh(new THREE.CylinderGeometry(31 * MM, 34 * MM, 18 * MM, 20), idx < 2 ? mats.podBlue : mats.podGreen);
    bCore.position.y = 9 * MM;
    const bHub = new THREE.Mesh(new THREE.CylinderGeometry(15 * MM, 15 * MM, 21 * MM, 16), mats.stainlessSteel);
    bHub.position.y = 10.5 * MM;
    subBrush.add(bCore, bHub);
    for (let r = 0; r < 6; r += 1) {
      const a = (r / 6) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.BoxGeometry(28 * MM, 4 * MM, 4 * MM), mats.darkSteel);
      tuft.position.set(Math.cos(a) * 18 * MM, 2 * MM, Math.sin(a) * 18 * MM);
      tuft.rotation.y = -a;
      subBrush.add(tuft);
    }
    scrubHead.add(subBrush);
    animRefs.brushes.push(subBrush);
  });
  registerComponent(scrubHead, 'SCR-BRUSH-1', { explodeVec_mm: [20, 20, -185] });
  groups['SCR-BRUSH-1'] = scrubHead;
  animRefs.brushes.push(scrubHead);

  // Four Brush Motors + Planetary Gearbox Hub (drives circular scrubber + 4 floor brushes)
  const mtr = new THREE.Group();
  mtr.add(makeEngCylZ(scX, scY, 64, 84, 24, 26, mats.darkSteel, 24));
  [
    [38, 38],
    [38, -38],
    [-38, 38],
    [-38, -38],
  ].forEach(([bx, by]) => {
    mtr.add(makeEngCylZ(scX + bx, scY + by, 54, 84, 18, 18, mats.actuatorRS04, 20));
    mtr.add(makeEngCylZ(scX + bx, scY + by, 84, 89, 13, 13, mats.copperBus, 16));
    mtr.add(makeEngCylZ(scX + bx, scY + by, 44, 54, 7.5, 7.5, mats.stainlessSteel, 14));
  });
  registerComponent(mtr, 'SCR-MTR-1', { explodeVec_mm: [0, 35, -140] });
  groups['SCR-MTR-1'] = mtr;

  // Four Stainless Drive Plates + Main Scrubber Spider Plate
  const plt = new THREE.Group();
  plt.add(makeEngCylZ(scX, scY, 34, 42, 74, 74, mats.darkSteel, 24));
  [
    [38, 38],
    [38, -38],
    [-38, 38],
    [-38, -38],
  ].forEach(([bx, by]) => {
    plt.add(makeEngCylZ(scX + bx, scY + by, 28, 36, 25, 25, mats.stainlessSteel, 18));
  });
  registerComponent(plt, 'SCR-PLT-1', { explodeVec_mm: [0, -35, -160] });
  groups['SCR-PLT-1'] = plt;

  const spray = new THREE.Group();
  spray.add(makeEngBox({ x: [228, 240], y: [-100, 100], z: [56, 66] }, mats.stainlessSteel));
  [-62, 0, 62].forEach((ny) => {
    spray.add(makeEngCylZ(234, ny, 48, 56, 4.5, 3.2, mats.darkSteel, 12));
    const mistCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.026, 0.042, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
    );
    mistCone.position.copy(engToVec3(238, ny, 31));
    mistCone.rotation.z = -0.14;
    mistCone.visible = false;
    mistCone.userData.isSimOverlay = true;
    spray.add(mistCone);
    animRefs.sprayCones.push(mistCone);
  });
  registerComponent(spray, 'SCR-SPRAY', { explodeVec_mm: [70, 0, -110] });
  groups['SCR-SPRAY'] = spray;

  // ---------------------------------------------------------------------------
  // 2. LARGE ROUNDED DRY VACUUM & DIRT COLLECTOR SYSTEM:
  //    VAC-MTR, Rounded VAC-BOX Dirt Box (all dust enters & fills it!), Wide VAC-DUCT & Wide VAC-NOZ
  // ---------------------------------------------------------------------------
  const vacMtr = new THREE.Group();
  vacMtr.add(makeEngCylZ(-128, 114, 88, 98, 42, 42, mats.darkSteel, 24));
  vacMtr.add(makeEngCylZ(-128, 114, 98, 160, 38, 38, mats.actuatorRS04, 26));
  vacMtr.add(makeEngCylZ(-128, 114, 160, 168, 28, 28, mats.stainlessSteel, 20));
  for (let b = 0; b < 6; b += 1) {
    const a = (b / 6) * Math.PI * 2;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.008, 0.004), mats.chassisAlum);
    vane.position.copy(engToVec3(-128, 114, 165));
    vane.rotation.y = a;
    vacMtr.add(vane);
  }
  registerComponent(vacMtr, 'VAC-MTR', { explodeVec_mm: [-120, 120, -90] });
  groups['VAC-MTR'] = vacMtr;

  // VAC-BOX: Rounded polycarbonate dirt collector box + internal Pleated HEPA Dust Filter
  const vacBox = new THREE.Group();
  const vbShape = makeRoundedPlanShape(-26, 114, -115, 115, 28);
  vacBox.add(makeEngExtrudeXY(vbShape, 86, 95, mats.darkSteel, 4, 3));
  vacBox.add(makeEngExtrudeXY(vbShape, 154, 162, mats.darkSteel, 4, 3));
  const vbWinShape = makeRoundedPlanShape(-22, 110, -111, 111, 26);
  vacBox.add(makeEngExtrudeXY(vbWinShape, 95, 154, mats.polycarbWindow, 4, 2));
  // Pleated HEPA Dust Filter Cartridge + EPDM Gasket Frame inside VAC-BOX
  vacBox.add(makeEngBox({ x: [-16, 14], y: [-94, 94], z: [96, 102] }, mats.epdmRubber));
  vacBox.add(makeEngBox({ x: [-16, 14], y: [-94, 94], z: [148, 154] }, mats.epdmRubber));
  for (let py = -84; py <= 84; py += 12) {
    vacBox.add(makeEngBox({ x: [-13, 11], y: [py - 2.2, py + 2.2], z: [101, 149] }, mats.shellPanel));
  }
  vacBox.add(makeEngCylX(104, 132, 0, 124, 23, mats.stainlessSteel, 20));

  // Visible rising collected dirt bed inside rounded VAC-BOX (stays visible even after vacuum stops!)
  const pilePlan = makeRoundedPlanShape(18, 102, -98, 98, 18);
  const pileShape = new THREE.ExtrudeGeometry(pilePlan, { depth: 0.044, bevelEnabled: false });
  pileShape.rotateX(-Math.PI / 2);
  const dustPileMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.94 });
  const dustPileMesh = new THREE.Mesh(pileShape, dustPileMat);
  dustPileMesh.position.y = 95 * MM;
  dustPileMesh.scale.y = 0.08;
  vacBox.add(dustPileMesh);

  // Collected dirt particles resting/swirling inside VAC-BOX
  const boxDust = [];
  const boxDustMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 42; i += 1) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), boxDustMat);
    p.userData.isSimOverlay = true;
    const bx = 24 + ((i * 23) % 72);
    const by = -90 + ((i * 41) % 180);
    const bz = 100 + ((i * 17) % 42);
    p.position.copy(engToVec3(bx, by, bz));
    p.userData.baseEng = [bx, by, bz];
    p.userData.seed = i;
    vacBox.add(p);
    boxDust.push(p);
  }
  registerComponent(vacBox, 'VAC-BOX', { explodeVec_mm: [0, -160, -80] });
  groups['VAC-BOX'] = vacBox;

  // VAC-DUCT: Wide Ø44 mm clear suction chute + corrugated flexible hose ribs guiding all floor dust into VAC-BOX
  const vacDuct = new THREE.Group();
  const flexDuctMesh = makeEngCylX(126, 224, 0, 92, 22, mats.polycarbWindow, 18);
  vacDuct.add(flexDuctMesh);
  for (let rx = 134; rx <= 214; rx += 9) {
    vacDuct.add(makeEngCylX(rx - 1.5, rx + 1.5, 0, 92, 25, mats.darkSteel, 18));
  }
  vacDuct.add(makeEngCylX(120, 128, 0, 92, 26, mats.stainlessSteel, 18));
  vacDuct.add(makeEngCylX(218, 226, 0, 92, 26, mats.stainlessSteel, 18));
  vacDuct.add(makeEngCylX(-96, -24, 108, 128, 18, mats.darkSteel, 16));
  registerComponent(vacDuct, 'VAC-DUCT', { explodeVec_mm: [70, 0, -100] });
  groups['VAC-DUCT'] = vacDuct;

  // VAC-NOZ: Large Wide Rounded-Corner Retractable Dry Vacuum Floor Head (208 mm wide)
  const vacNoz = new THREE.Group();
  const nozSlide = new THREE.Group();
  nozSlide.add(makeEngBox({ x: [192, 260], y: [-94, -84], z: [46, 60] }, mats.stainlessSteel));
  nozSlide.add(makeEngBox({ x: [192, 260], y: [84, 94], z: [46, 60] }, mats.stainlessSteel));
  const nozBodyShape = makeRoundedPlanShape(234, 290, -104, 104, 22);
  nozSlide.add(makeEngExtrudeXY(nozBodyShape, 30, 60, mats.shellAccent, 4, 3));
  const nozLipShape = makeRoundedPlanShape(248, 286, -98, 98, 18);
  nozSlide.add(makeEngExtrudeXY(nozLipShape, 24, 34, mats.epdmRubber, 3, 2));
  nozSlide.add(makeEngCylX(208, 250, 0, 46, 22, mats.darkSteel, 18));
  vacNoz.add(nozSlide);

  // Animated floor dust particles sucked straight through nozzle -> chute -> INSIDE VAC-BOX!
  const vacParticles = [];
  const floorDustMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.96 });
  for (let i = 0; i < 52; i += 1) {
    const dp = new THREE.Mesh(new THREE.SphereGeometry(0.0066, 7, 7), floorDustMat);
    dp.userData.isSimOverlay = true;
    dp.userData.phase = i / 52;
    dp.userData.laneY = ((i % 9) - 4) * 21;
    dp.position.copy(engToVec3(55, 0, 124));
    dp.visible = false;
    vacNoz.add(dp);
    vacParticles.push(dp);
  }
  registerComponent(vacNoz, 'VAC-NOZ', { explodeVec_mm: [180, 0, -90] });
  groups['VAC-NOZ'] = vacNoz;

  animRefs.dustLevel = 0.08;
  animRefs.emptyDustBox = () => {
    animRefs.dustLevel = 0.06;
    dustPileMesh.scale.y = 0.08;
  };
  animRefs.updateDryVacuum = (active, dt, timeSec) => {
    const target = active ? 1 : 0;
    if (Math.abs(target - animRefs.vacDeployT) > 0.001) {
      const step = dt * 1.15;
      animRefs.vacDeployT = target > animRefs.vacDeployT
        ? Math.min(1, animRefs.vacDeployT + step)
        : Math.max(0, animRefs.vacDeployT - step);
    }
    const t = animRefs.vacDeployT;
    const ease = t * t * (3 - 2 * t);
    const dxMm = ease * 112;
    const dzMm = -ease * 18;
    nozSlide.position.copy(engToVec3(dxMm, 0, dzMm));

    const p0 = engToVec3(126, 0, 124);
    const p1 = engToVec3(222 + dxMm, 0, 46 + dzMm);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const len = p0.distanceTo(p1);
    flexDuctMesh.position.copy(mid);
    flexDuctMesh.scale.set(len / 0.098, 1, 1);
    const dir = p1.clone().sub(p0).normalize();
    flexDuctMesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);

    const sucking = active && ease > 0.40;
    if (sucking && dt > 0) {
      animRefs.dustLevel = Math.min(1, animRefs.dustLevel + dt * 0.05);
      dustPileMesh.scale.y = animRefs.dustLevel;
    }

    vacParticles.forEach((dp) => {
      dp.visible = sucking;
      if (!sucking) return;
      const u = (dp.userData.phase + timeSec * 1.25) % 1;
      let px;
      let py;
      let pz;
      if (u < 0.28) {
        const k = u / 0.28;
        px = 435 - k * 55;
        py = dp.userData.laneY * (1 - k * 0.55);
        pz = 8 + Math.sin(k * Math.PI) * 16;
      } else if (u < 0.65) {
        const k = (u - 0.28) / 0.37;
        px = 380 - k * 254;
        py = dp.userData.laneY * 0.4 * (1 - k);
        pz = 24 + k * 100;
      } else {
        // Travels all the way inside VAC-BOX dirt chamber & settles!
        const k = (u - 0.65) / 0.35;
        px = 126 - k * 88;
        py = dp.userData.laneY * (0.2 + k * 0.8);
        pz = 124 - k * 18;
      }
      dp.position.copy(engToVec3(px, py, pz));
      dp.scale.setScalar(1.15 - u * 0.25);
    });

    // Swirling stored particles visible inside clear VAC-BOX
    boxDust.forEach((bd, idx) => {
      const threshold = idx / boxDust.length;
      bd.visible = sucking || animRefs.dustLevel > threshold * 0.85;
      if (sucking) {
        const [bx, by, bz] = bd.userData.baseEng;
        const s = bd.userData.seed;
        bd.position.copy(
          engToVec3(
            bx + Math.sin(timeSec * 4.2 + s) * 14,
            by + Math.cos(timeSec * 3.5 + s * 1.2) * 14,
            bz + Math.sin(timeSec * 4.8 + s * 0.7) * 5
          )
        );
      }
    });
  };
  animRefs.updateDryVacuum(false, 0, 0);

  // ---------------------------------------------------------------------------
  // 3. FLD-SQG: Rear Floor Wiper / Squeegee (separate from black perimeter bumper!)
  // ---------------------------------------------------------------------------
  const sqg = new THREE.Group();
  const p0 = { x: -172, y: 182 };
  const p1 = { x: -206, y: -182 };
  const len = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const ang = Math.atan2(p1.x - p0.x, -(p1.y - p0.y));
  const bladeHolder = new THREE.Group();
  bladeHolder.position.copy(engToVec3((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, 0));
  bladeHolder.rotation.y = ang;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.032, len * MM), mats.squeegeeRubber);
  blade.position.y = 0.016;
  const holder = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, len * MM + 0.004), mats.stainlessSteel);
  holder.position.y = 0.039;
  bladeHolder.add(blade, holder);
  sqg.add(bladeHolder);
  [[-176, 132], [-202, -132]].forEach(([lx, ly]) => {
    sqg.add(makeEngCylZ(lx, ly, 42, 82, 4, 4, mats.stainlessSteel, 10));
  });
  sqg.add(makeEngBox({ x: [-216, -196], y: [-190, -176], z: [2, 34] }, mats.estopRed));
  sqg.add(makeEngBox({ x: [-182, -162], y: [176, 190], z: [2, 34] }, mats.estopRed));
  registerComponent(sqg, 'FLD-SQG', { explodeVec_mm: [-120, 0, -110] });
  groups['FLD-SQG'] = sqg;
  animRefs.squeegee = sqg;

  return { groups, animRefs };
}
