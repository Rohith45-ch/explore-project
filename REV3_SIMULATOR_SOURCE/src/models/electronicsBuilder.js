import * as THREE from 'three';
import {
  MM,
  engToVec3,
  makeEngBox,
  makeEngCylX,
  makeEngCylZ,
  makeEngExtrudeXY,
  makeRoundedPlanShape,
  makeSocketBolt,
  makeLabelTexture,
  registerComponent,
} from './helpers.js';

function drawTankDisplay(canvas, levels, activeChemKey) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(10, 10, canvas.width - 20, 44);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FLUID MONITOR · 31.0 L', 20, 38);

  const tanks = [
    { key: 'TNK-CW', name: 'Fresh Water', max: 15, col: '#38bdf8' },
    { key: 'TNK-T1', name: 'Neutral Cleaner', max: 7, col: '#3b82f6' },
    { key: 'TNK-T2', name: 'HOCl Sanitizer', max: 6, col: '#10b981' },
    { key: 'TNK-T3', name: 'Acid Descaler', max: 2, col: '#f97316' },
    { key: 'TNK-T4', name: 'Fragrance', max: 1, col: '#a855f7' },
  ];

  let y = 78;
  tanks.forEach((t) => {
    const frac = Math.max(0, Math.min(1, levels[t.key] ?? 1));
    const remL = frac * t.max;
    const pct = Math.round(frac * 100);
    const low = pct < 20;
    const active = activeChemKey === t.key;

    if (active) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(12, y - 20, canvas.width - 24, 52);
    }

    ctx.fillStyle = active ? '#ffffff' : '#e2e8f0';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t.name, 20, y);

    ctx.fillStyle = low ? '#ef4444' : t.col;
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${remL.toFixed(1)}/${t.max}L (${pct}%)${low ? ' LOW' : ''}`, canvas.width - 20, y);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, y + 9, canvas.width - 40, 12);
    ctx.fillStyle = low ? '#ef4444' : t.col;
    ctx.fillRect(20, y + 9, Math.max(3, (canvas.width - 40) * frac), 12);

    y += 58;
  });
}

export function buildElectronicsAndBattery(mats) {
  const groups = {};
  const elecRefs = { orinFan: null, baseCamOptical: null, updateTankDisplay: null };

  // ---------------------------------------------------------------------------
  // 1. ELC-B2-ENC: Compact IP65 Electronics Bay cleanly seated beneath Z=648 deck (no gap!)
  // ---------------------------------------------------------------------------
  const b2Enc = new THREE.Group();
  const encPlan = makeRoundedPlanShape(-232, -32, -134, 134, 18);
  b2Enc.add(makeEngExtrudeXY(encPlan, 558, 646, mats.enclosureIP65, 4, 2));
  b2Enc.add(makeEngExtrudeXY(encPlan, 552, 558, mats.darkSteel, 4, 2));
  b2Enc.add(makeEngExtrudeXY(encPlan, 642, 648, mats.darkSteel, 4, 2));
  [-110, 110].forEach((gy) => {
    b2Enc.add(makeEngCylZ(-52, gy, 542, 558, 6.5, 6.5, mats.stainlessSteel, 12));
    b2Enc.add(makeSocketBolt(-220, gy, 650, 2.8, 3, 'Z', mats.fastenerBolt));
    b2Enc.add(makeSocketBolt(-44, gy, 650, 2.8, 3, 'Z', mats.fastenerBolt));
    b2Enc.add(makeEngBox({ x: [-140, -124], y: [gy > 0 ? 132 : -137, gy > 0 ? 137 : -132], z: [590, 616] }, mats.stainlessSteel));
  });
  registerComponent(b2Enc, 'ELC-B2-ENC', { explodeVec_mm: [-120, 0, 80] });
  groups['ELC-B2-ENC'] = b2Enc;

  // ---------------------------------------------------------------------------
  // 2. ELC-ORIN, ELC-STM32, ELC-4G, ELC-PWR, ELC-DCDC (snug inside compute bay)
  // ---------------------------------------------------------------------------
  const orin = new THREE.Group();
  orin.add(makeEngBox({ x: [-185, -85], y: [6, 106], z: [586, 594] }, mats.pcbGreen));
  orin.add(makeEngBox({ x: [-168, -98], y: [20, 90], z: [594, 608] }, mats.pcbBlue));
  orin.add(makeEngBox({ x: [-168, -98], y: [20, 90], z: [608, 628] }, mats.heatsink));
  // 40-Pin GPIO Header & Dual MIPI-CSI Camera Ribbon Connectors
  orin.add(makeEngBox({ x: [-180, -90], y: [96, 104], z: [594, 603] }, mats.darkSteel));
  orin.add(makeEngBox({ x: [-150, -120], y: [8, 16], z: [594, 600] }, mats.shellPanel));
  for (let fx = -160; fx <= -104; fx += 11) {
    orin.add(makeEngBox({ x: [fx - 2, fx + 2], y: [22, 88], z: [628, 638] }, mats.heatsink));
  }
  const fanRotor = new THREE.Group();
  fanRotor.position.copy(engToVec3(-133, 55, 636));
  fanRotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 16), mats.darkSteel));
  for (let i = 0; i < 5; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.003, 0.008), mats.chassisAlum);
    blade.rotation.y = (i / 5) * Math.PI * 2;
    fanRotor.add(blade);
  }
  orin.add(fanRotor);
  elecRefs.orinFan = fanRotor;
  registerComponent(orin, 'ELC-ORIN', { explodeVec_mm: [-150, 40, 120] });
  groups['ELC-ORIN'] = orin;

  const stm32 = new THREE.Group();
  stm32.add(makeEngBox({ x: [-178, -88], y: [-106, -16], z: [586, 594] }, mats.pcbBlue));
  stm32.add(makeEngBox({ x: [-145, -121], y: [-72, -48], z: [594, 600] }, mats.cameraBody));
  stm32.add(makeEngBox({ x: [-105, -91], y: [-96, -24], z: [594, 606] }, mats.podGreen));
  registerComponent(stm32, 'ELC-STM32', { explodeVec_mm: [-150, -40, 120] });
  groups['ELC-STM32'] = stm32;

  const modem = new THREE.Group();
  modem.add(makeEngBox({ x: [-224, -182], y: [-44, 44], z: [588, 604] }, mats.darkSteel));
  modem.add(makeEngBox({ x: [-218, -188], y: [-34, 34], z: [604, 612] }, mats.pcbGreen));
  registerComponent(modem, 'ELC-4G', { explodeVec_mm: [-185, 0, 115] });
  groups['ELC-4G'] = modem;

  const pdu = new THREE.Group();
  pdu.add(makeEngBox({ x: [-226, -102], y: [-110, 110], z: [504, 516] }, mats.darkSteel));
  pdu.add(makeEngBox({ x: [-212, -125], y: [-88, -58], z: [516, 526] }, mats.copperBus));
  pdu.add(makeEngBox({ x: [-202, -158], y: [-96, -44], z: [526, 548] }, mats.estopRed));
  registerComponent(pdu, 'ELC-PWR', { explodeVec_mm: [-140, 0, 35] });
  groups['ELC-PWR'] = pdu;

  const dcdc = new THREE.Group();
  [26, 80].forEach((cy) => {
    dcdc.add(makeEngBox({ x: [-210, -128], y: [cy - 18, cy + 18], z: [516, 544] }, mats.heatsink));
  });
  registerComponent(dcdc, 'ELC-DCDC', { explodeVec_mm: [-160, 45, 55] });
  groups['ELC-DCDC'] = dcdc;

  // ---------------------------------------------------------------------------
  // 3. CAM-V1: Rounded Mid-Front Navigation Camera Pod (X=266..294, Z=496..554)
  // ---------------------------------------------------------------------------
  const camV1 = new THREE.Group();
  const camPlan = makeRoundedPlanShape(264, 290, -64, 64, 16);
  camV1.add(makeEngExtrudeXY(camPlan, 496, 554, mats.darkSteel, 4, 2));
  camV1.add(makeEngBox({ x: [282, 293], y: [-54, 54], z: [506, 544] }, mats.glossVisor));
  [-32, 0, 32].forEach((ly, idx) => {
    const r = idx === 1 ? 0.0055 : 0.009;
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.003, r + 0.003, 0.005, 18), mats.darkSteel);
    bezel.rotation.z = Math.PI / 2;
    bezel.position.copy(engToVec3(293, ly, 526));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.006, 18), mats.cameraLens);
    lens.rotation.z = Math.PI / 2;
    lens.position.copy(engToVec3(294.5, ly, 526));
    camV1.add(bezel, lens);
  });
  camV1.add(makeEngBox({ x: [284, 293], y: [-34, 34], z: [498, 504] }, mats.cameraBody));

  const baseCamAnchor = new THREE.Group();
  baseCamAnchor.position.copy(engToVec3(296, 0, 526));
  camV1.add(baseCamAnchor);
  elecRefs.baseCamOptical = baseCamAnchor;
  registerComponent(camV1, 'CAM-V1', { explodeVec_mm: [140, 0, 40] });
  groups['CAM-V1'] = camV1;

  // ---------------------------------------------------------------------------
  // 4. DSP-TANKS: Embedded Front Tank Monitor & 5 Translucent Sight Tubes directly below CAM-V1
  // ---------------------------------------------------------------------------
  const dsp = new THREE.Group();
  const dspPlan = makeRoundedPlanShape(268, 288, -106, 106, 16);
  dsp.add(makeEngExtrudeXY(dspPlan, 284, 484, mats.darkSteel, 4, 2));
  dsp.add(makeEngBox({ x: [284, 293], y: [-106, 106], z: [474, 484] }, mats.shellAccent));
  dsp.add(makeEngBox({ x: [284, 293], y: [-106, 106], z: [284, 294] }, mats.shellAccent));
  dsp.add(makeEngBox({ x: [284, 293], y: [-106, -96], z: [294, 474] }, mats.shellAccent));
  dsp.add(makeEngBox({ x: [284, 293], y: [96, 106], z: [294, 474] }, mats.shellAccent));
  dsp.add(makeEngBox({ x: [289, 291.5], y: [-98, 98], z: [292, 476] }, mats.glossVisor));

  const sightConfigs = [
    { key: 'TNK-CW', cy: 86, mat: mats.tankClearWater },
    { key: 'TNK-T1', cy: 73, mat: mats.tankBlueDet },
    { key: 'TNK-T2', cy: 60, mat: mats.tankGreenHocl },
    { key: 'TNK-T3', cy: 47, mat: mats.tankOrangeAcid },
    { key: 'TNK-T4', cy: 34, mat: mats.tankPurpleGlass },
  ];
  const sightColumns = {};
  sightConfigs.forEach((sc) => {
    dsp.add(makeEngCylZ(293, sc.cy, 302, 310, 4.4, 4.4, mats.stainlessSteel, 12));
    dsp.add(makeEngCylZ(293, sc.cy, 456, 464, 4.4, 4.4, mats.stainlessSteel, 12));
    dsp.add(makeEngCylZ(293, sc.cy, 310, 456, 4.1, 4.1, mats.polycarbWindow, 14));
    const fullH = 142 * MM;
    const colGeo = new THREE.CylinderGeometry(3.3 * MM, 3.3 * MM, fullH, 12);
    colGeo.translate(0, fullH * 0.5, 0);
    const colMesh = new THREE.Mesh(colGeo, sc.mat);
    colMesh.position.copy(engToVec3(293.2, sc.cy, 312));
    dsp.add(colMesh);
    sightColumns[sc.key] = colMesh;
  });

  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 384;
  lcdCanvas.height = 384;
  drawTankDisplay(lcdCanvas, { 'TNK-CW': 1, 'TNK-T1': 1, 'TNK-T2': 1, 'TNK-T3': 1, 'TNK-T4': 1 }, null);
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  const lcdPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.118, 0.162),
    new THREE.MeshBasicMaterial({ map: lcdTex })
  );
  lcdPlane.rotation.y = Math.PI / 2;
  lcdPlane.position.copy(engToVec3(293.6, -34, 384));
  dsp.add(lcdPlane);

  elecRefs.updateTankDisplay = (levels, activeChemKey = null) => {
    Object.entries(sightColumns).forEach(([k, mesh]) => {
      const f = Math.max(0.015, Math.min(1, levels[k] ?? 1));
      mesh.scale.y = f;
      mesh.visible = (levels[k] ?? 1) > 0.004;
    });
    drawTankDisplay(lcdCanvas, levels, activeChemKey);
    lcdTex.needsUpdate = true;
  };
  registerComponent(dsp, 'DSP-TANKS', { explodeVec_mm: [145, 0, -20] });
  groups['DSP-TANKS'] = dsp;

  // ---------------------------------------------------------------------------
  // 5. SEN-TOP: 270° Visor LiDAR Scanner, Top Occupancy Sensor Assembly & E-Stop Button
  // ---------------------------------------------------------------------------
  const senTop = new THREE.Group();
  // Emergency-Stop Button with Protective Yellow Guard Shroud on Top Lid (Z=734..768)
  senTop.add(makeEngCylZ(-175, 0, 734, 742, 22, 24, mats.batteryAccent, 24));
  senTop.add(makeEngCylZ(-175, 0, 740, 750, 10, 10, mats.cameraBody, 18));
  senTop.add(makeEngCylZ(-175, 0, 750, 766, 17, 14, mats.estopRed, 24));
  // Occupancy Sensor Assembly: PIR Fresnel Motion Dome + Twin mmWave/Ultrasonic Sensors
  const pirDome = new THREE.Mesh(new THREE.SphereGeometry(0.015, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mats.shellPanel);
  pirDome.position.copy(engToVec3(-175, 64, 744));
  senTop.add(pirDome);
  senTop.add(makeEngCylZ(-175, 64, 734, 744, 15, 16, mats.darkSteel, 18));
  senTop.add(makeEngCylZ(-175, -64, 734, 752, 12, 14, mats.cameraBody, 16));
  // 270° Spinning Laser LiDAR Scanner Puck recessed inside glossy front visor (X=268..296, Y=-28..28, Z=654..686)
  senTop.add(makeEngCylZ(274, 0, 654, 661, 25, 25, mats.darkSteel, 28));
  senTop.add(makeEngCylZ(274, 0, 661, 681, 23, 23, mats.cameraBody, 28));
  senTop.add(makeEngCylZ(274, 0, 663, 679, 24, 24, mats.glossVisor, 28));
  senTop.add(makeEngCylZ(274, 0, 681, 688, 25, 25, mats.darkSteel, 28));
  senTop.add(makeEngCylX(276, 297, 8, 671, 5.5, mats.cameraLens, 14));
  senTop.add(makeEngCylX(276, 297, -8, 671, 5.5, mats.cameraLens, 14));
  registerComponent(senTop, 'SEN-TOP', { explodeVec_mm: [-90, 0, 140] });
  groups['SEN-TOP'] = senTop;

  // ---------------------------------------------------------------------------
  // 6. PWR-BAT, PWR-BAT-BRK, PWR-BAT-CON: Rounded & CG-Balanced 48V 30Ah Battery Pack
  //    Centered around X=-120, Y=-12 (lateral -Y counterbalance vs arm shoulder +75 mm!)
  // ---------------------------------------------------------------------------
  const bat = new THREE.Group();
  const batPlan = makeRoundedPlanShape(-220, -20, -135, 110, 18);
  bat.add(makeEngExtrudeXY(batPlan, 172, 218, mats.batteryCase, 6, 3));
  bat.add(makeEngExtrudeXY(batPlan, 216, 226, mats.batteryAccent, 6, 2));
  registerComponent(bat, 'PWR-BAT', { explodeVec_mm: [-150, 0, -20] });
  groups['PWR-BAT'] = bat;

  const batBrk = new THREE.Group();
  [-138, 113].forEach((cy) => {
    batBrk.add(makeEngBox({ x: [-226, -18], y: [cy - 5, cy + 5], z: [170, 192] }, mats.stainlessSteel));
  });
  // Slide-out tray pull handle & rear detent lock plate
  batBrk.add(makeEngBox({ x: [-234, -222], y: [-64, 42], z: [174, 186] }, mats.darkSteel));
  batBrk.add(makeEngCylZ(-234, -44, 176, 186, 4.5, 4.5, mats.stainlessSteel, 12));
  batBrk.add(makeEngCylZ(-234, 22, 176, 186, 4.5, 4.5, mats.stainlessSteel, 12));
  registerComponent(batBrk, 'PWR-BAT-BRK', { explodeVec_mm: [-130, 0, -45] });
  groups['PWR-BAT-BRK'] = batBrk;

  const batCon = new THREE.Group();
  batCon.add(makeEngBox({ x: [-44, -20], y: [-32, 28], z: [216, 230] }, mats.estopRed));
  registerComponent(batCon, 'PWR-BAT-CON', { explodeVec_mm: [-125, 0, 10] });
  groups['PWR-BAT-CON'] = batCon;

  // ---------------------------------------------------------------------------
  // 7. ELC-MDRV & PWR-FUSE
  // ---------------------------------------------------------------------------
  const mdrv = new THREE.Group();
  [[-115, 148], [-115, -148]].forEach(([cx, cy], k) => {
    mdrv.add(makeEngBox({ x: [cx - 28, cx + 28], y: [cy - 20, cy + 20], z: [172, 194] }, k === 0 ? mats.swerveHousing : mats.darkSteel));
    for (let f = 0; f < 5; f++) {
      const fy = cy - 14 + f * 7;
      mdrv.add(makeEngBox({ x: [cx - 26, cx + 26], y: [fy - 1, fy + 1], z: [194, 206] }, mats.heatsinkAlu));
    }
  });
  registerComponent(mdrv, 'ELC-MDRV', { explodeVec_mm: [-40, 0, -140] });
  groups['ELC-MDRV'] = mdrv;

  const fuse = new THREE.Group();
  fuse.add(makeEngBox({ x: [2, 34], y: [30, 58], z: [172, 182] }, mats.darkSteel));
  fuse.add(makeEngBox({ x: [6, 30], y: [34, 54], z: [182, 196] }, mats.estopRed));
  registerComponent(fuse, 'PWR-FUSE', { explodeVec_mm: [-60, 80, 40] });
  groups['PWR-FUSE'] = fuse;

  return { groups, elecRefs };
}
