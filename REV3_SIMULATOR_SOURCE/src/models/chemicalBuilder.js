import * as THREE from 'three';
import {
  MM,
  engToVec3,
  makeEngBox,
  makeEngCylZ,
  makeEngExtrudeXY,
  makeEngTube,
  makeRoundedPlanShape,
  makeSocketBolt,
  makeLabelTexture,
  registerComponent,
} from './helpers.js';

function buildRoundedTank(cfg, mats) {
  const g = new THREE.Group();
  const { bounds, liquidMat, labelLines, accentHex, capPos, outletPos, explodeVec } = cfg;
  const b = bounds;

  // Rounded blow-molded HDPE industrial container (smooth filleted corners + waist rib)
  const shellPlan = makeRoundedPlanShape(b.x[0], b.x[1], b.y[0], b.y[1], 24);
  g.add(makeEngExtrudeXY(shellPlan, b.z[0], b.z[1], mats.hdpeShell, 6, 3));
  const midZ = (b.z[0] + b.z[1]) * 0.5;
  const ribPlan = makeRoundedPlanShape(b.x[0] - 1, b.x[1] + 1, b.y[0] - 1, b.y[1] + 1, 25);
  g.add(makeEngExtrudeXY(ribPlan, midZ - 4, midZ + 4, mats.hdpeShell, 4, 2));

  // Inner rounded colour-coded liquid core (scales cleanly for Live Tank Level visualization)
  const pad = 5;
  const liqPlan = makeRoundedPlanShape(b.x[0] + pad, b.x[1] - pad, b.y[0] + pad, b.y[1] - pad, 20);
  const liqFullH = (b.z[1] - 14 - (b.z[0] + pad)) * MM;
  const liqBaseY = (b.z[0] + pad) * MM;
  const liqGeo = new THREE.ExtrudeGeometry(liqPlan, { depth: liqFullH, bevelEnabled: false, curveSegments: 6 });
  liqGeo.rotateX(-Math.PI / 2);
  const liqMesh = new THREE.Mesh(liqGeo, liquidMat);
  liqMesh.name = `${cfg.id}_LIQUID`;
  liqMesh.position.y = liqBaseY;
  liqMesh.userData.isLiquidVolume = true;
  liqMesh.userData.liqFullH = liqFullH;
  liqMesh.userData.liqBaseY = liqBaseY;
  g.add(liqMesh);
  g.userData.liquidMesh = liqMesh;

  // Top fill cap + breather collar + stainless bulkhead suction port
  g.add(makeEngCylZ(capPos[0], capPos[1], b.z[1], b.z[1] + 10, 14, 14, liquidMat, 20));
  g.add(makeEngCylZ(capPos[0], capPos[1], b.z[1] + 7, b.z[1] + 13, 16, 16, mats.darkSteel, 20));
  g.add(makeEngCylZ(outletPos[0], outletPos[1], b.z[1], b.z[1] + 12, 6.5, 6.5, mats.stainlessSteel, 14));
  g.add(makeEngCylZ(outletPos[0], outletPos[1], b.z[0] + 8, b.z[1], 3.2, 3.2, mats.stainlessSteel, 10));

  // Level sight-gauge strip + label on outboard face
  const outboardY = b.y[0] > 0 ? b.y[1] + 1.5 : b.y[0] - 1.5;
  const cx = (b.x[0] + b.x[1]) * 0.5;
  const lblTex = makeLabelTexture(labelLines, '#0f172a', '#f8fafc', accentHex);
  const lbl = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(0.14, (b.x[1] - b.x[0]) * MM * 0.78), Math.min(0.068, (b.z[1] - b.z[0]) * MM * 0.48)),
    new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.35 })
  );
  lbl.position.copy(engToVec3(cx, outboardY + (b.y[0] > 0 ? 1.2 : -1.2), midZ));
  if (b.y[0] > 0) lbl.rotation.y = Math.PI;
  g.add(lbl);

  registerComponent(g, cfg.id, { explodeVec_mm: explodeVec });
  return g;
}

export function buildChemicalAndRouting(mats) {
  const groups = {};
  const fluidCurves = {};

  // ---------------------------------------------------------------------------
  // 1. EXACT 5 ROUNDED MOLDED TANKS (31 L TOTAL) PACKED ZERO-GAP IN COMPACT CHASSIS
  // ---------------------------------------------------------------------------
  const tankConfigs = [
    {
      id: 'TNK-T1',
      bounds: { x: [-22, 212], y: [22, 182], z: [238, 418] },
      liquidMat: mats.tankBlueDet,
      labelLines: ['T2 · 7 L', 'NEUTRAL CLEANER', 'LEFT (+Y) · PUMP 1'],
      accentHex: '#3b82f6',
      capPos: [175, 145],
      outletPos: [30, 60],
      explodeVec: [50, 150, -20],
    },
    {
      id: 'TNK-T3',
      bounds: { x: [-22, 212], y: [22, 182], z: [424, 490] },
      liquidMat: mats.tankOrangeAcid,
      labelLines: ['T4 · 2 L (ISOLATED)', 'ACID DESCALER', 'LEFT ONLY · PUMP 3'],
      accentHex: '#f97316',
      capPos: [175, 145],
      outletPos: [30, 60],
      explodeVec: [50, 175, 65],
    },
    {
      id: 'TNK-T2',
      bounds: { x: [-22, 212], y: [-182, -22], z: [238, 404] },
      liquidMat: mats.tankGreenHocl,
      labelLines: ['T3 · 6 L', 'HOCl SANITIZER', 'RIGHT (-Y) · PUMP 2'],
      accentHex: '#10b981',
      capPos: [175, -145],
      outletPos: [30, -60],
      explodeVec: [50, -150, -20],
    },
    {
      id: 'TNK-T4',
      bounds: { x: [-22, 212], y: [-182, -22], z: [410, 462] },
      liquidMat: mats.tankPurpleGlass,
      labelLines: ['T5 · 1 L', 'FRAGRANCE', 'RIGHT (-Y) · PUMP 4'],
      accentHex: '#a855f7',
      capPos: [175, -145],
      outletPos: [30, -60],
      explodeVec: [50, -175, 65],
    },
    {
      id: 'TNK-CW',
      bounds: { x: [-262, -28], y: [22, 182], z: [238, 490] },
      liquidMat: mats.tankClearWater,
      labelLines: ['T1 · 15 L (2 x 7.5)', 'FRESH WATER', 'LINKED HALVES'],
      accentHex: '#38bdf8',
      capPos: [-225, 145],
      outletPos: [-175, 95],
      explodeVec: [-130, 130, 20],
    },
  ];
  tankConfigs.forEach((cfg) => {
    groups[cfg.id] = buildRoundedTank(cfg, mats);
  });

  const cwRight = buildRoundedTank({
    id: 'TNK-CW',
    bounds: { x: [-262, -28], y: [-182, -22], z: [238, 490] },
    liquidMat: mats.tankClearWater,
    labelLines: ['T1 · 15 L (2 x 7.5)', 'FRESH WATER', 'LINKED HALVES'],
    accentHex: '#38bdf8',
    capPos: [-225, -145],
    outletPos: [-175, -95],
    explodeVec: [0, 0, 0],
  }, mats);
  groups['TNK-CW'].add(cwRight);
  groups['TNK-CW'].userData.extraLiquid = cwRight.userData.liquidMesh;
  groups['TNK-CW'].add(makeEngTube([[-100, 60, 254], [-100, 0, 246], [-100, -60, 254]], 6, mats.tankClearWater));

  // ---------------------------------------------------------------------------
  // 2. CHM-PMP-L & CHM-PMP-R: Pumps seated snugly atop tanks (Z=496..556)
  // ---------------------------------------------------------------------------
  const pmpL = new THREE.Group();
  pmpL.add(makeEngBox({ x: [-155, 18], y: [32, 162], z: [496, 504] }, mats.darkSteel));
  // Machined Valve Manifold Block + Solenoid Coils + Brass Barb Fittings (Left T1/T3)
  pmpL.add(makeEngBox({ x: [-140, -108], y: [44, 148], z: [504, 526] }, mats.chassisAlum));
  pmpL.add(makeEngCylZ(-124, 72, 526, 548, 11, 11, mats.podBlue, 16));
  pmpL.add(makeEngCylZ(-124, 122, 526, 548, 11, 11, mats.podOrange, 16));
  [72, 122].forEach((vy) => {
    pmpL.add(makeEngCylZ(-124, vy, 548, 556, 4.5, 4.5, mats.copperBus, 8));
  });
  pmpL.add(makeEngCylZ(-78, 98, 504, 550, 22, 22, mats.podBlue, 20));
  pmpL.add(makeEngCylZ(-78, 98, 550, 558, 12, 12, mats.stainlessSteel, 16));
  pmpL.add(makeEngCylZ(-18, 98, 504, 546, 18, 18, mats.podOrange, 20));
  pmpL.add(makeEngCylZ(-18, 98, 546, 554, 11, 11, mats.stainlessSteel, 16));
  [-145, 8].forEach((bx) => {
    pmpL.add(makeSocketBolt(bx, 42, 506, 2.8, 3, 'Z', mats.fastenerBolt));
    pmpL.add(makeSocketBolt(bx, 152, 506, 2.8, 3, 'Z', mats.fastenerBolt));
  });
  registerComponent(pmpL, 'CHM-PMP-L', { explodeVec_mm: [-30, 140, 20] });
  groups['CHM-PMP-L'] = pmpL;

  const pmpR = new THREE.Group();
  pmpR.add(makeEngBox({ x: [-155, 18], y: [-162, -32], z: [496, 504] }, mats.darkSteel));
  // Machined Valve Manifold Block + Solenoid Coils + Brass Barb Fittings (Right T2/T4)
  pmpR.add(makeEngBox({ x: [-140, -108], y: [-148, -44], z: [504, 526] }, mats.chassisAlum));
  pmpR.add(makeEngCylZ(-124, -72, 526, 548, 11, 11, mats.podGreen, 16));
  pmpR.add(makeEngCylZ(-124, -122, 526, 548, 11, 11, mats.tankPurpleGlass, 16));
  [-72, -122].forEach((vy) => {
    pmpR.add(makeEngCylZ(-124, vy, 548, 556, 4.5, 4.5, mats.copperBus, 8));
  });
  pmpR.add(makeEngCylZ(-78, -98, 504, 550, 22, 22, mats.podGreen, 20));
  pmpR.add(makeEngCylZ(-78, -98, 550, 558, 12, 12, mats.stainlessSteel, 16));
  pmpR.add(makeEngCylZ(-18, -98, 504, 546, 18, 18, mats.tankPurpleGlass, 20));
  pmpR.add(makeEngCylZ(-18, -98, 546, 554, 11, 11, mats.stainlessSteel, 16));
  [-145, 8].forEach((bx) => {
    pmpR.add(makeSocketBolt(bx, -42, 506, 2.8, 3, 'Z', mats.fastenerBolt));
    pmpR.add(makeSocketBolt(bx, -152, 506, 2.8, 3, 'Z', mats.fastenerBolt));
  });
  registerComponent(pmpR, 'CHM-PMP-R', { explodeVec_mm: [-30, -140, 20] });
  groups['CHM-PMP-R'] = pmpR;

  // ---------------------------------------------------------------------------
  // 3. POD-TRAY & POD-1..4: Visible Top-Bay Water-Filled Brush Rinse Boxes (Z=582..684 mm)
  //    with Brushed Stainless Holding-Bar Rack at Z=696 mm & Steel Catch Rods to Z=711 mm
  // ---------------------------------------------------------------------------
  const podTray = new THREE.Group();
  const trayShape = makeRoundedPlanShape(98, 264, -172, -14, 16);
  podTray.add(makeEngExtrudeXY(trayShape, 570, 582, mats.podTray, 4, 2));
  podTray.add(makeEngBox({ x: [98, 264], y: [-16, -10], z: [582, 696] }, mats.darkSteel));
  // Visible Perimeter Stainless Brush-Holding Bar Frame at Z=696 mm (strictly outside plunge lanes!)
  [99, 263].forEach((px) => {
    podTray.add(makeEngCylZ(px, -15, 474, 700, 5.0, 5.0, mats.stainlessSteel, 12));
    podTray.add(makeEngCylZ(px, -171, 474, 700, 5.0, 5.0, mats.darkSteel, 12));
  });
  const barInnerY = makeEngCylZ(0, 0, 99, 263, 4.2, 4.2, mats.stainlessSteel, 16);
  barInnerY.rotation.z = Math.PI / 2;
  barInnerY.position.copy(engToVec3(181, -15, 696));
  const barOuterY = makeEngCylZ(0, 0, 99, 263, 4.2, 4.2, mats.stainlessSteel, 16);
  barOuterY.rotation.z = Math.PI / 2;
  barOuterY.position.copy(engToVec3(181, -171, 696));
  const rearTieBar = makeEngCylZ(0, 0, -171, -15, 4.2, 4.2, mats.stainlessSteel, 14);
  rearTieBar.rotation.x = Math.PI / 2;
  rearTieBar.position.copy(engToVec3(99, -93, 696));
  const frontTieBar = makeEngCylZ(0, 0, -171, -15, 4.2, 4.2, mats.stainlessSteel, 14);
  frontTieBar.rotation.x = Math.PI / 2;
  frontTieBar.position.copy(engToVec3(263, -93, 696));
  // Central Stainless Brush-Holding Spine Bar with cradle forks to each pod rod neck (Y=-93 mm, Z=696 mm)
  const midSpineBar = makeEngCylZ(0, 0, 99, 263, 4.5, 4.5, mats.stainlessSteel, 14);
  midSpineBar.rotation.z = Math.PI / 2;
  midSpineBar.position.copy(engToVec3(181, -93, 696));
  podTray.add(barInnerY, barOuterY, rearTieBar, frontTieBar, midSpineBar);

  // Clean-water rinse refill header branching from TNK-CW into each pod box (Z=592)
  podTray.add(makeEngTube([[60, -52, 592], [136, -52, 592], [222, -52, 592]], 3.8, mats.tankClearWater, 10));
  podTray.add(makeEngTube([[136, -52, 592], [138, -134, 592], [220, -134, 592]], 3.8, mats.tankClearWater, 10));
  registerComponent(podTray, 'POD-TRAY', { explodeVec_mm: [140, -50, 25] });
  groups['POD-TRAY'] = podTray;

  const podRed = new THREE.MeshStandardMaterial({ color: 0xe5231b, roughness: 0.45, metalness: 0.1 });
  const podTeal = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.45, metalness: 0.1 });
  const podWaterRefs = {};

  // All 4 brush boxes nested cleanly inside visible top bay (X=99..263, Y=-170..-16, Z=582..684 mm)
  const podSpecs = [
    { id: 'POD-1', cx: 136, cy: -52, sx: 68, sy: 66, rad: 16, z0: 582, z1: 684, mat: mats.podBlue, lbl: ['POD 1 · SINK', 'ROTATE 0.35L'], accent: '#3b82f6', exp: [130, -20, 45], kind: 'blue' },
    { id: 'POD-2', cx: 220, cy: -134, sx: 74, sy: 62, rad: 18, z0: 582, z1: 684, mat: podRed, lbl: ['POD 2 · WC', 'BIG BOX 0.75L'], accent: '#e5231b', exp: [195, -90, 45], kind: 'red' },
    { id: 'POD-3', cx: 138, cy: -134, sx: 68, sy: 62, rad: 18, z0: 582, z1: 684, mat: mats.podGreen, lbl: ['POD 3 · URINAL', 'MED BOX 0.5L'], accent: '#10b981', exp: [130, -90, 45], kind: 'urinal' },
    { id: 'POD-4', cx: 222, cy: -52, sx: 78, sy: 54, rad: 16, z0: 582, z1: 684, mat: podTeal, lbl: ['POD 4 · MIRROR', 'UP/DN 0.30L'], accent: '#14b8a6', exp: [195, -20, 45], kind: 'squeegee' },
  ];

  podSpecs.forEach((p) => {
    const g = new THREE.Group();
    const hx = p.sx * 0.5;
    const hy = p.sy * 0.5;
    const outerPlan = makeRoundedPlanShape(p.cx - hx, p.cx + hx, p.cy - hy, p.cy + hy, p.rad);
    const innerPlan = makeRoundedPlanShape(p.cx - hx + 4, p.cx + hx - 4, p.cy - hy + 4, p.cy + hy - 4, Math.max(8, p.rad - 4));
    g.add(makeEngExtrudeXY(outerPlan, p.z0, p.z0 + 8, mats.darkSteel, 4, 2));
    g.add(makeEngExtrudeXY(outerPlan, p.z1 - 7, p.z1, p.mat, 4, 2));
    g.add(makeEngExtrudeXY(innerPlan, p.z0 + 8, p.z1 - 7, mats.polycarbWindow, 4, 1));

    const waterH = p.z1 - p.z0 - 14;
    const waterPlan = makeRoundedPlanShape(p.cx - hx + 6, p.cx + hx - 6, p.cy - hy + 6, p.cy + hy - 6, Math.max(6, p.rad - 6));
    const wGeo = new THREE.ExtrudeGeometry(waterPlan, { depth: waterH * MM, bevelEnabled: false, curveSegments: 6 });
    wGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(wGeo, mats.tankClearWater);
    waterMesh.position.y = (p.z0 + 8) * MM;
    g.add(waterMesh);
    podWaterRefs[p.id] = waterMesh;

    // Internal Textured Coarse Rinse Scrub Pads attached inside every water box (Z=592..674 mm)
    g.add(makeEngBox({
      x: [p.cx - hx + 6, p.cx - hx + 13],
      y: [p.cy - hy + 10, p.cy + hy - 10],
      z: [p.z0 + 12, p.z1 - 10],
    }, mats.batteryAccent));
    g.add(makeEngBox({
      x: [p.cx + hx - 13, p.cx + hx - 6],
      y: [p.cy - hy + 10, p.cy + hy - 10],
      z: [p.z0 + 12, p.z1 - 10],
    }, mats.batteryAccent));
    g.add(makeEngBox({
      x: [p.cx - hx + 10, p.cx + hx - 10],
      y: [p.cy - hy + 10, p.cy + hy - 10],
      z: [p.z0 + 8, p.z0 + 14],
    }, mats.batteryAccent));

    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.052, 0.028),
      new THREE.MeshStandardMaterial({
        map: makeLabelTexture(p.lbl, '#0f172a', '#f8fafc', p.accent),
        roughness: 0.4,
      })
    );
    lbl.position.copy(engToVec3(p.cx + hx + 1.5, p.cy, p.z0 + 44));
    lbl.rotation.y = Math.PI / 2;
    g.add(lbl);
    g.userData.podCenter = [p.cx, p.cy];

    const parked = new THREE.Group();
    // Stainless Catch Rod extending cleanly to Holding Bar height (Z=648..710 mm)
    parked.add(makeEngCylZ(p.cx, p.cy, p.z1 - 36, 710, 5.4, 5.4, mats.stainlessSteel, 14));
    parked.add(makeEngCylZ(p.cx, p.cy, 702, 711, 8.6, 8.6, mats.stainlessSteel, 16));
    parked.add(makeEngCylZ(p.cx, p.cy, 692, 700, 8.2, 8.2, mats.darkSteel, 16));

    if (p.kind === 'red') {
      const m = new THREE.MeshStandardMaterial({ color: 0xe5231b, roughness: 0.8 });
      parked.add(makeEngCylZ(p.cx, p.cy, p.z0 + 18, p.z1 - 12, 18, 14, m, 18));
    } else if (p.kind === 'urinal') {
      const m = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.8 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 12), m);
      cap.scale.set(1.15, 0.85, 0.9);
      cap.position.copy(engToVec3(p.cx, p.cy, p.z1 - 16));
      parked.add(cap);
      parked.add(makeEngCylZ(p.cx, p.cy, p.z0 + 18, p.z1 - 16, 12, 12, m, 14));
    } else if (p.kind === 'squeegee') {
      parked.add(makeEngBox({ x: [p.cx - 32, p.cx + 32], y: [p.cy - 5, p.cy + 5], z: [p.z0 + 18, p.z1 - 22] }, mats.squeegeeRubber));
      parked.add(makeEngBox({ x: [p.cx - 30, p.cx + 30], y: [p.cy - 6, p.cy + 6], z: [p.z1 - 22, p.z1 - 14] }, mats.stainlessSteel));
    } else {
      const m = new THREE.MeshStandardMaterial({ color: 0x1c5fae, roughness: 0.8 });
      parked.add(makeEngCylZ(p.cx, p.cy, p.z0 + 18, p.z1 - 16, 18, 18, m, 18));
      parked.add(makeEngCylZ(p.cx, p.cy, p.z1 - 16, p.z1 - 8, 15, 15, mats.batteryAccent, 18));
    }
    parked.userData.isPodTool = true;
    g.add(parked);
    g.userData.parkedTool = parked;
    registerComponent(g, p.id, { explodeVec_mm: p.exp });
    groups[p.id] = g;
  });

  // ---------------------------------------------------------------------------
  // 4. Segregated Power, Data & 6-Fluid Routing up to Compact Pedestal (45, 0, 736)
  // ---------------------------------------------------------------------------
  const rtePower = new THREE.Group();
  rtePower.add(makeEngTube([[-40, 12, 224], [-150, 42, 370], [-160, 42, 504]], 5.2, mats.cablePower));
  rtePower.add(makeEngTube([[-130, 32, 510], [-10, 56, 560], [10, 50, 660], [32, 25, 730]], 4.5, mats.cablePower));
  rtePower.add(makeEngTube([[-145, -42, 500], [-90, -104, 290], [-42, -126, 160]], 4.0, mats.cablePower));
  rtePower.add(makeEngTube([[-145, 42, 500], [-90, 104, 290], [-42, 126, 160]], 4.0, mats.cablePower));
  // Segmented Articulated Drag-Chain Cable Carrier & Inline XT60 / Clamp Connectors
  for (let lz = 260; lz <= 480; lz += 22) {
    rtePower.add(makeEngBox({ x: [-158, -138], y: [30, 54], z: [lz - 6, lz + 6] }, mats.darkSteel));
  }
  rtePower.add(makeEngBox({ x: [-48, -32], y: [4, 20], z: [224, 240] }, mats.batteryAccent));
  rtePower.add(makeEngBox({ x: [22, 42], y: [18, 34], z: [718, 734] }, mats.batteryAccent));
  registerComponent(rtePower, 'RTE-POWER', { explodeVec_mm: [-40, 35, 30] });
  groups['RTE-POWER'] = rtePower;

  const rteData = new THREE.Group();
  rteData.add(makeEngTube([[-95, 42, 580], [-12, 50, 650], [38, 36, 730], [250, 20, 525]], 3.3, mats.cableData));
  rteData.add(makeEngTube([[-95, -52, 580], [-12, -58, 400], [-35, -118, 160]], 3.3, mats.cableData));
  // Braided harness retention P-clips & GX16/Deutsch inline connectors
  [[-12, 50, 650], [38, 36, 730], [-12, -58, 400]].forEach(([cx, cy, cz]) => {
    rteData.add(makeEngBox({ x: [cx - 6, cx + 6], y: [cy - 6, cy + 6], z: [cz - 5, cz + 5] }, mats.stainlessSteel));
  });
  registerComponent(rteData, 'RTE-DATA', { explodeVec_mm: [20, -35, 50] });
  groups['RTE-DATA'] = rteData;

  const ptsT1 = [
    [30, 60, 434], [-10, 60, 434], [-105, 98, 550],
    [-40, 148, 550], [10, 170, 350], [50, 162, 224], [210, 105, 120], [234, 40, 56],
  ];
  const ptsT3 = [
    [30, 60, 496], [-18, 98, 550], [8, 65, 635], [22, 8, 730],
  ];
  const rteChemL = new THREE.Group();
  rteChemL.add(makeEngTube(ptsT1, 3.2, mats.tankBlueDet));
  rteChemL.add(makeEngTube(ptsT3, 3.0, mats.tankOrangeAcid));
  registerComponent(rteChemL, 'RTE-CHEM-L', { explodeVec_mm: [-20, 145, 10] });
  groups['RTE-CHEM-L'] = rteChemL;

  const ptsT2 = [
    [30, -60, 412], [-10, -60, 412], [-105, -98, 550],
    [-10, -65, 635], [22, -4, 730],
  ];
  const ptsT4 = [
    [30, -60, 466], [-18, -98, 550], [10, -78, 625], [26, -10, 730],
  ];
  const rteChemR = new THREE.Group();
  rteChemR.add(makeEngTube(ptsT2, 3.2, mats.tankGreenHocl));
  rteChemR.add(makeEngTube(ptsT4, 2.8, mats.tankPurpleGlass));
  registerComponent(rteChemR, 'RTE-CHEM-R', { explodeVec_mm: [-20, -145, 10] });
  groups['RTE-CHEM-R'] = rteChemR;

  fluidCurves['TNK-T1'] = new THREE.CatmullRomCurve3(ptsT1.map((p) => engToVec3(...p)));
  fluidCurves['TNK-T2'] = new THREE.CatmullRomCurve3(ptsT2.map((p) => engToVec3(...p)));
  fluidCurves['TNK-T3'] = new THREE.CatmullRomCurve3(ptsT3.map((p) => engToVec3(...p)));
  fluidCurves['TNK-T4'] = new THREE.CatmullRomCurve3(ptsT4.map((p) => engToVec3(...p)));

  const ptsCW = [
    [-175, 95, 496], [-210, 145, 492], [-222, 170, 410], [-222, 170, 238],
    [35, 162, 222], [200, 105, 128], [234, -20, 56],
  ];
  groups['TNK-CW'].add(makeEngTube(ptsCW, 3.4, mats.tankClearWater));
  fluidCurves['TNK-CW'] = new THREE.CatmullRomCurve3(ptsCW.map((p) => engToVec3(...p)));

  return { groups, fluidCurves, podWaterRefs };
}
