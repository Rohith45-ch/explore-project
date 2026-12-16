import * as THREE from 'three';
import {
  MM,
  engToVec3,
  makeEngBox,
  makeEngCylZ,
  makeEngTube,
  makeSocketBolt,
  makeLabelTexture,
  registerComponent,
} from './helpers.js';

function buildTank(cfg, mats) {
  const g = new THREE.Group();
  const { bounds, liquidMat, labelLines, accentHex, capPos, outletPos, explodeVec } = cfg;
  const b = bounds;

  // Translucent HDPE outer tank shell
  g.add(makeEngBox(b, mats.hdpeShell));

  // Inner colour-coded liquid block (scalable along Y_three for Full/Empty visualization)
  const pad = 4;
  const liqBounds = {
    x: [b.x[0] + pad, b.x[1] - pad],
    y: [b.y[0] + pad, b.y[1] - pad],
    z: [b.z[0] + pad, b.z[1] - 16],
  };
  const liqFullH = (liqBounds.z[1] - liqBounds.z[0]) * MM;
  const liqBaseY = liqBounds.z[0] * MM;
  const liqMesh = makeEngBox(liqBounds, liquidMat, `${cfg.id}_LIQUID`);
  liqMesh.userData.isLiquidVolume = true;
  liqMesh.userData.liqFullH = liqFullH;
  liqMesh.userData.liqBaseY = liqBaseY;
  g.add(liqMesh);
  g.userData.liquidMesh = liqMesh;

  // Mounting straps / cradles
  [b.x[0] + 18, b.x[1] - 18].forEach((sx) => {
    g.add(
      makeEngBox(
        { x: [sx - 5, sx + 5], y: [b.y[0] - 2, b.y[1] + 2], z: [b.z[0] - 2, b.z[0] + 18] },
        mats.darkSteel
      )
    );
  });

  // Separate top fill inlet cap + breather collar
  g.add(makeEngCylZ(capPos[0], capPos[1], b.z[1], b.z[1] + 14, 15, 15, liquidMat, 20));
  g.add(makeEngCylZ(capPos[0], capPos[1], b.z[1] + 10, b.z[1] + 17, 17, 17, mats.darkSteel, 20));

  // Separate outlet fitting, bulkhead nut & internal pickup dip-tube
  g.add(makeEngCylZ(outletPos[0], outletPos[1], b.z[1], b.z[1] + 16, 7, 7, mats.stainlessSteel, 14));
  g.add(makeEngCylZ(outletPos[0], outletPos[1], b.z[1] - 2, b.z[1] + 5, 11, 11, mats.darkSteel, 6));
  g.add(makeEngCylZ(outletPos[0], outletPos[1], b.z[0] + 8, b.z[1], 3.5, 3.5, mats.stainlessSteel, 10));

  // Level sight-gauge strip + graduation tick marks on outboard face
  const outboardY = b.y[0] > 0 ? b.y[1] + 1 : b.y[0] - 1;
  const cx = (b.x[0] + b.x[1]) * 0.5;
  g.add(
    makeEngBox(
      { x: [cx - 4, cx + 4], y: [outboardY - 1, outboardY + 1], z: [b.z[0] + 14, b.z[1] - 14] },
      mats.stainlessSteel
    )
  );
  for (let q = 1; q <= 3; q++) {
    const tz = b.z[0] + 14 + ((b.z[1] - b.z[0] - 28) * q) / 4;
    g.add(
      makeEngBox(
        { x: [cx - 8, cx + 8], y: [outboardY - 1.5, outboardY + 1.5], z: [tz - 1, tz + 1] },
        mats.darkSteel
      )
    );
  }

  // High-contrast tank & capacity label on outboard side
  const lblTex = makeLabelTexture(labelLines, '#0f172a', '#f8fafc', accentHex);
  const lblMat = new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.35 });
  const wM = Math.min(0.16, (b.x[1] - b.x[0]) * MM * 0.82);
  const hM = Math.min(0.085, (b.z[1] - b.z[0]) * MM * 0.52);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), lblMat);
  const cz = (b.z[0] + b.z[1]) * 0.5;
  lbl.position.copy(engToVec3(cx, b.y[0] > 0 ? b.y[1] + 1.5 : b.y[0] - 1.5, cz));
  if (b.y[0] > 0) lbl.rotation.y = Math.PI;
  g.add(lbl);

  registerComponent(g, cfg.id, { explodeVec_mm: explodeVec });
  return g;
}

export function buildChemicalAndRouting(mats) {
  const groups = {};
  const fluidCurves = {};

  // ---------------------------------------------------------------------------
  // 1. Four Isolated Chemical Tanks (T1 Blue 6L, T2 Green 7L, T3 Orange 2L, T4 Purple 1L)
  // ---------------------------------------------------------------------------
  const tankConfigs = [
    {
      id: 'TNK-T1',
      bounds: { x: [-190, 25], y: [22, 187], z: [275, 480] },
      liquidMat: mats.tankBlueDet,
      labelLines: ['T1 · 6 L (PROVISIONAL)', 'NEUTRAL DETERGENT', 'LEFT (+Y) · PUMP 1'],
      accentHex: '#3b82f6',
      capPos: [-135, 130],
      outletPos: [-45, 75],
      explodeVec: [-30, 120, 0],
    },
    {
      id: 'TNK-T3',
      bounds: { x: [40, 145], y: [22, 172], z: [235, 390] },
      liquidMat: mats.tankOrangeAcid,
      labelLines: ['T3 · 2 L (ISOLATED)', 'ACID DESCALER', 'VITON/PTFE · PUMP 3'],
      accentHex: '#f97316',
      capPos: [108, 125],
      outletPos: [70, 68],
      explodeVec: [30, 120, 0],
    },
    {
      id: 'TNK-T2',
      bounds: { x: [-205, 25], y: [-187, -22], z: [275, 485] },
      liquidMat: mats.tankGreenHocl,
      labelLines: ['T2 · 7 L (PROVISIONAL)', 'HOCl DISINFECTANT', 'RIGHT (-Y) · PUMP 2'],
      accentHex: '#10b981',
      capPos: [-140, -130],
      outletPos: [-45, -75],
      explodeVec: [-30, -120, 0],
    },
    {
      id: 'TNK-T4',
      bounds: { x: [45, 135], y: [-162, -22], z: [235, 355] },
      liquidMat: mats.tankPurpleGlass,
      labelLines: ['T4 · 1 L (PROVISIONAL)', 'GLASS CLEANER', 'RIGHT (-Y) · PUMP 4'],
      accentHex: '#a855f7',
      capPos: [105, -115],
      outletPos: [68, -68],
      explodeVec: [30, -120, 0],
    },
  ];
  tankConfigs.forEach((cfg) => {
    groups[cfg.id] = buildTank(cfg, mats);
  });

  // ---------------------------------------------------------------------------
  // 2. CHM-PMP-L & CHM-PMP-R: Physically Separated Pump & Solenoid Manifolds
  // ---------------------------------------------------------------------------
  const pmpL = new THREE.Group();
  pmpL.add(makeEngBox({ x: [-175, 35], y: [35, 175], z: [495, 505] }, mats.darkSteel));
  // Pump 1 (T1 Detergent) + Solenoid 1 + check valve collar
  pmpL.add(makeEngCylZ(-115, 105, 505, 565, 24, 24, mats.podBlue, 20));
  pmpL.add(makeEngCylZ(-115, 105, 565, 574, 14, 14, mats.stainlessSteel, 16));
  pmpL.add(makeEngBox({ x: [-70, -25], y: [75, 135], z: [505, 555] }, mats.tankBlueDet));
  // Pump 3 (T3 Acid - PTFE/Viton rated) + Solenoid 3
  pmpL.add(makeEngCylZ(-5, 105, 505, 560, 20, 20, mats.podOrange, 20));
  pmpL.add(makeEngCylZ(-5, 105, 560, 568, 12, 12, mats.stainlessSteel, 16));
  pmpL.add(makeEngBox({ x: [-40, 20], y: [55, 105], z: [505, 550] }, mats.tankOrangeAcid));
  [-165, 25].forEach((bx) => {
    pmpL.add(makeSocketBolt(bx, 45, 507, 2.8, 3, 'Z', mats.fastenerBolt));
    pmpL.add(makeSocketBolt(bx, 165, 507, 2.8, 3, 'Z', mats.fastenerBolt));
  });
  registerComponent(pmpL, 'CHM-PMP-L', { explodeVec_mm: [-30, 130, 20] });
  groups['CHM-PMP-L'] = pmpL;

  const pmpR = new THREE.Group();
  pmpR.add(makeEngBox({ x: [-175, 35], y: [-175, -35], z: [495, 505] }, mats.darkSteel));
  // Pump 2 (T2 HOCl) + Solenoid 2
  pmpR.add(makeEngCylZ(-115, -105, 505, 565, 24, 24, mats.podGreen, 20));
  pmpR.add(makeEngCylZ(-115, -105, 565, 574, 14, 14, mats.stainlessSteel, 16));
  pmpR.add(makeEngBox({ x: [-70, -25], y: [-135, -75], z: [505, 555] }, mats.tankGreenHocl));
  // Pump 4 (T4 Glass) + Solenoid 4
  pmpR.add(makeEngCylZ(-5, -105, 505, 560, 20, 20, mats.tankPurpleGlass, 20));
  pmpR.add(makeEngCylZ(-5, -105, 560, 568, 12, 12, mats.stainlessSteel, 16));
  pmpR.add(makeEngBox({ x: [-40, 20], y: [-105, -55], z: [505, 550] }, mats.tankPurpleGlass));
  [-165, 25].forEach((bx) => {
    pmpR.add(makeSocketBolt(bx, -45, 507, 2.8, 3, 'Z', mats.fastenerBolt));
    pmpR.add(makeSocketBolt(bx, -165, 507, 2.8, 3, 'Z', mats.fastenerBolt));
  });
  registerComponent(pmpR, 'CHM-PMP-R', { explodeVec_mm: [-30, -130, 20] });
  groups['CHM-PMP-R'] = pmpR;

  // ---------------------------------------------------------------------------
  // 3. POD-TRAY & POD-1..3: Three Colour-Coded Cleaning Pods (Front Chest Bay)
  // ---------------------------------------------------------------------------
  const podTray = new THREE.Group();
  podTray.add(makeEngBox({ x: [170, 295], y: [-165, 165], z: [495, 512] }, mats.podTray));
  podTray.add(makeEngBox({ x: [170, 182], y: [-165, 165], z: [512, 610] }, mats.darkSteel));
  registerComponent(podTray, 'POD-TRAY', { explodeVec_mm: [140, 0, 15] });
  groups['POD-TRAY'] = podTray;

  const podSpecs = [
    { id: 'POD-1', cy: 110, mat: mats.podBlue, lbl: ['POD 1 · LEFT', 'COLOUR-CODED', 'MAPPING TBD'], accent: '#3b82f6', exp: [165, 35, 30] },
    { id: 'POD-2', cy: 0, mat: mats.podGreen, lbl: ['POD 2 · CENTER', 'COLOUR-CODED', 'MAPPING TBD'], accent: '#10b981', exp: [175, 0, 30] },
    { id: 'POD-3', cy: -110, mat: mats.podOrange, lbl: ['POD 3 · RIGHT', 'COLOUR-CODED', 'MAPPING TBD'], accent: '#f97316', exp: [165, -35, 30] },
  ];
  podSpecs.forEach((p) => {
    const g = new THREE.Group();
    g.add(makeEngCylZ(235, p.cy, 512, 608, 42, 36, p.mat, 24));
    g.add(makeEngCylZ(235, p.cy, 598, 614, 45, 45, mats.darkSteel, 24));
    g.add(makeEngCylZ(235, p.cy, 535, 615, 28, 28, mats.cameraBody, 20));
    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.068, 0.044),
      new THREE.MeshStandardMaterial({
        map: makeLabelTexture(p.lbl, '#0f172a', '#f8fafc', p.accent),
        roughness: 0.4,
      })
    );
    lbl.position.copy(engToVec3(279, p.cy, 560));
    lbl.rotation.y = Math.PI / 2;
    g.add(lbl);
    registerComponent(g, p.id, { explodeVec_mm: p.exp });
    groups[p.id] = g;
  });

  // ---------------------------------------------------------------------------
  // 4. Protected Cable & Segregated Chemical-Line Routing
  // ---------------------------------------------------------------------------
  const rtePower = new THREE.Group();
  rtePower.add(
    makeEngTube(
      [
        [-123, 18, 278],
        [-180, 45, 420],
        [-180, 45, 600],
      ],
      6,
      mats.cablePower
    )
  );
  rtePower.add(
    makeEngTube(
      [
        [-130, 35, 610],
        [-5, 62, 640],
        [5, 62, 880],
        [105, 35, 920],
      ],
      5,
      mats.cablePower
    )
  );
  rtePower.add(
    makeEngTube(
      [
        [-150, -45, 595],
        [-100, -110, 340],
        [-45, -135, 165],
      ],
      4.5,
      mats.cablePower
    )
  );
  rtePower.add(
    makeEngTube(
      [
        [-150, 45, 595],
        [-100, 110, 340],
        [-45, 135, 165],
      ],
      4.5,
      mats.cablePower
    )
  );
  registerComponent(rtePower, 'RTE-POWER', { explodeVec_mm: [-40, 35, 30] });
  groups['RTE-POWER'] = rtePower;

  const rteData = new THREE.Group();
  rteData.add(
    makeEngTube(
      [
        [-70, 45, 740],
        [8, 55, 890],
        [135, 45, 935],
        [220, 40, 1055],
      ],
      3.5,
      mats.cableData
    )
  );
  rteData.add(
    makeEngTube(
      [
        [-75, -55, 725],
        [-10, -62, 520],
        [-35, -125, 165],
      ],
      3.5,
      mats.cableData
    )
  );
  registerComponent(rteData, 'RTE-DATA', { explodeVec_mm: [20, -35, 50] });
  groups['RTE-DATA'] = rteData;

  // Left Isolated Chemical Tubing (T1 Blue -> Pump 1 -> Scrubber, T3 Orange -> Pump 3 -> Front Acid Line)
  const ptsT1 = [
    [-45, 75, 495],
    [-115, 105, 515],
    [-45, 155, 520],
    [165, 145, 340],
    [212, 90, 58],
  ];
  const ptsT3 = [
    [70, 68, 405],
    [30, 80, 465],
    [-5, 105, 515],
    [15, 72, 650],
    [120, 55, 920],
  ];
  const rteChemL = new THREE.Group();
  rteChemL.add(makeEngTube(ptsT1, 3.5, mats.tankBlueDet));
  rteChemL.add(makeEngTube(ptsT3, 3.2, mats.tankOrangeAcid));
  registerComponent(rteChemL, 'RTE-CHEM-L', { explodeVec_mm: [-20, 145, 10] });
  groups['RTE-CHEM-L'] = rteChemL;

  // Right Isolated Chemical Tubing (T2 Green -> Pump 2, T4 Purple -> Pump 4) — strictly Y < -22 mm
  const ptsT2 = [
    [-45, -75, 495],
    [-115, -105, 515],
    [-10, -72, 640],
    [120, -55, 920],
  ];
  const ptsT4 = [
    [68, -68, 370],
    [20, -80, 460],
    [-5, -105, 515],
    [45, -90, 630],
    [130, -68, 910],
  ];
  const rteChemR = new THREE.Group();
  rteChemR.add(makeEngTube(ptsT2, 3.5, mats.tankGreenHocl));
  rteChemR.add(makeEngTube(ptsT4, 3.0, mats.tankPurpleGlass));
  registerComponent(rteChemR, 'RTE-CHEM-R', { explodeVec_mm: [-20, -145, 10] });
  groups['RTE-CHEM-R'] = rteChemR;

  fluidCurves['TNK-T1'] = new THREE.CatmullRomCurve3(ptsT1.map((p) => engToVec3(...p)));
  fluidCurves['TNK-T2'] = new THREE.CatmullRomCurve3(ptsT2.map((p) => engToVec3(...p)));
  fluidCurves['TNK-T3'] = new THREE.CatmullRomCurve3(ptsT3.map((p) => engToVec3(...p)));
  fluidCurves['TNK-T4'] = new THREE.CatmullRomCurve3(ptsT4.map((p) => engToVec3(...p)));

  return { groups, fluidCurves };
}
