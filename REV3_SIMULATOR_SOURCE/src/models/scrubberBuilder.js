import * as THREE from 'three';
import { engToVec3, makeEngBox, makeEngCylZ, makeSocketBolt, registerComponent } from './helpers.js';

export function buildScrubberAndWastewater(mats) {
  const groups = {};
  const animRefs = {
    brushes: [],
    roller: null,
    wringer: null,
    sprayCones: [],
  };

  // ---------------------------------------------------------------------------
  // 1. SCR-FRAME: Four-Brush Scrubber Support Frame, Lift Carriage & 360 Skirt
  // ---------------------------------------------------------------------------
  const scrFrame = new THREE.Group();
  scrFrame.add(makeEngBox({ x: [42, 223], y: [-160, 160], z: [115, 132] }, mats.scrubberDeck));
  [-145, 145].forEach((ly) => {
    scrFrame.add(makeEngCylZ(132, ly, 72, 135, 9, 9, mats.stainlessSteel, 16));
    scrFrame.add(makeEngCylZ(132, ly, 108, 128, 13, 13, mats.darkSteel, 16)); // linear bushing
    scrFrame.add(makeSocketBolt(132, ly, 134, 3.2, 3, 'Z', mats.fastenerBolt));
  });
  scrFrame.add(makeEngBox({ x: [44, 222], y: [-158, 158], z: [58, 68] }, mats.darkSteel));
  const skirtMat = mats.epdmRubber.clone();
  skirtMat.transparent = true;
  skirtMat.opacity = 0.72;
  scrFrame.add(makeEngBox({ x: [221, 225], y: [-165, 165], z: [4, 58] }, skirtMat));
  scrFrame.add(makeEngBox({ x: [40, 44], y: [-165, 165], z: [4, 58] }, skirtMat));
  scrFrame.add(makeEngBox({ x: [40, 225], y: [161, 165], z: [4, 58] }, skirtMat));
  scrFrame.add(makeEngBox({ x: [40, 225], y: [-165, -161], z: [4, 58] }, skirtMat));

  registerComponent(scrFrame, 'SCR-FRAME', { explodeVec_mm: [0, 0, -120] });
  groups['SCR-FRAME'] = scrFrame;

  // ---------------------------------------------------------------------------
  // 2. Four Individual Rotating Brushes, Mounting Plates & Motor Housings
  // ---------------------------------------------------------------------------
  const brushLayout = [
    { idx: 1, cx: 178, cy: 52, dir: 1, exp: [20, 20, -185], mat: mats.bristleBlue },
    { idx: 2, cx: 178, cy: -52, dir: -1, exp: [20, -20, -185], mat: mats.bristleTeal },
    { idx: 3, cx: 112, cy: 112, dir: -1, exp: [-20, 25, -185], mat: mats.bristleTeal },
    { idx: 4, cx: 112, cy: -112, dir: 1, exp: [-20, -25, -185], mat: mats.bristleBlue },
  ];

  brushLayout.forEach((b) => {
    const brushGrp = new THREE.Group();
    brushGrp.position.copy(engToVec3(b.cx, b.cy, 22));
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.036, 28), b.mat);
    const backing = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 24), mats.brushHub);
    backing.position.y = 0.018;
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 16), mats.stainlessSteel);
    brushGrp.add(disc, backing, centerCap);
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.084, 0.008, 0.007),
        k % 2 === 0 ? mats.stainlessSteel : mats.armLink
      );
      rib.position.y = -0.017;
      rib.rotation.y = ang;
      brushGrp.add(rib);
    }
    const bId = `SCR-BRUSH-${b.idx}`;
    registerComponent(brushGrp, bId, { explodeVec_mm: b.exp });
    brushGrp.userData.spinDir = b.dir;
    groups[bId] = brushGrp;
    animRefs.brushes.push(brushGrp);

    const pltGrp = new THREE.Group();
    pltGrp.add(makeEngCylZ(b.cx, b.cy, 45, 58, 30, 34, mats.stainlessSteel, 22));
    const pId = `SCR-PLT-${b.idx}`;
    registerComponent(pltGrp, pId, { explodeVec_mm: [b.exp[0], b.exp[1], -140] });
    groups[pId] = pltGrp;

    const mtrGrp = new THREE.Group();
    mtrGrp.add(makeEngCylZ(b.cx, b.cy, 68, 114, 26, 26, mats.darkSteel, 22));
    mtrGrp.add(makeEngCylZ(b.cx, b.cy, 106, 116, 28, 28, mats.actuatorRS03, 22));
    mtrGrp.add(makeSocketBolt(b.cx, b.cy, 117.5, 3, 3, 'Z', mats.fastenerBolt));
    const mId = `SCR-MTR-${b.idx}`;
    registerComponent(mtrGrp, mId, { explodeVec_mm: [b.exp[0], b.exp[1], -80] });
    groups[mId] = mtrGrp;
  });

  // ---------------------------------------------------------------------------
  // 3. SCR-SPRAY: Spray Outlets & Detergent Delivery Bar (T1 Only)
  // ---------------------------------------------------------------------------
  const spray = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.25, 14), mats.podBlue);
  bar.rotation.x = Math.PI / 2;
  bar.position.copy(engToVec3(216, 0, 52));
  spray.add(bar);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  [-95, -32, 32, 95].forEach((ny) => {
    spray.add(makeEngCylZ(216, ny, 38, 52, 4, 2.5, mats.stainlessSteel, 12));
    const mistCone = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.036, 14, 1, true), coneMat);
    mistCone.position.copy(engToVec3(216, ny, 20));
    mistCone.visible = false;
    mistCone.userData.isSimOverlay = true;
    spray.add(mistCone);
    animRefs.sprayCones.push(mistCone);
  });
  registerComponent(spray, 'SCR-SPRAY', { explodeVec_mm: [50, 0, -110] });
  groups['SCR-SPRAY'] = spray;

  // ---------------------------------------------------------------------------
  // 4. Wastewater Recovery Chain (Roller -> Wringer -> Slide-Out Drawer)
  // ---------------------------------------------------------------------------
  const rollerGrp = new THREE.Group();
  rollerGrp.position.copy(engToVec3(52, 0, 12));
  const rollerCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 22), mats.pvaRoller);
  rollerCyl.rotation.x = Math.PI / 2;
  const rollerAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.305, 12), mats.stainlessSteel);
  rollerAxle.rotation.x = Math.PI / 2;
  rollerGrp.add(rollerCyl, rollerAxle);
  registerComponent(rollerGrp, 'WST-ROLLER', { explodeVec_mm: [-20, 0, -90] });
  groups['WST-ROLLER'] = rollerGrp;
  animRefs.roller = rollerGrp;

  const wringerGrp = new THREE.Group();
  const pinch = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.275, 18), mats.darkSteel);
  pinch.rotation.x = Math.PI / 2;
  pinch.position.copy(engToVec3(54, 0, 118));
  wringerGrp.add(pinch);
  wringerGrp.add(makeEngBox({ x: [42, 72], y: [-142, 142], z: [128, 142] }, mats.stainlessSteel));
  registerComponent(wringerGrp, 'WST-WRINGER', { explodeVec_mm: [-20, 0, -40] });
  groups['WST-WRINGER'] = wringerGrp;
  animRefs.wringer = wringerGrp;

  const drawerGrp = new THREE.Group();
  drawerGrp.add(makeEngBox({ x: [40, 225], y: [-145, 145], z: [145, 225] }, mats.wasteDrawer));
  drawerGrp.add(makeEngBox({ x: [225, 238], y: [-45, 45], z: [172, 198] }, mats.stainlessSteel));
  drawerGrp.add(makeEngCylZ(132, 0, 215, 228, 14, 14, mats.estopRed, 14));
  registerComponent(drawerGrp, 'WST-DRAWER', { explodeVec_mm: [150, 0, -10] });
  groups['WST-DRAWER'] = drawerGrp;

  return { groups, animRefs };
}
