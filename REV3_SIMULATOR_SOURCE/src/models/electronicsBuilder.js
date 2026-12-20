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

function indicatorColorForPct(pct) {
  if (pct >= 60) return '#22c55e'; // 100% - 60%: Green
  if (pct >= 25) return '#facc15'; // 60%  - 25%: Yellow
  return '#ef4444';                // < 25%: Red
}

function drawTankDisplay(canvas, levels, activeChemKey) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, W - 8, H - 8);

  const tanks = [
    { key: 'TNK-CW', name: 'WATER' },
    { key: 'TNK-T1', name: 'NEUTRAL' },
    { key: 'TNK-T2', name: 'HOCl' },
    { key: 'TNK-T3', name: 'ACID' },
  ];

  const colW = (W - 36) / 4;
  tanks.forEach((t, idx) => {
    const frac = Math.max(0, Math.min(1, levels[t.key] ?? 1));
    const pct = Math.round(frac * 100);
    const barColor = indicatorColorForPct(pct);
    const active = activeChemKey === t.key;
    const x0 = 18 + idx * colW;
    const cx = x0 + colW * 0.5;

    ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.16)' : '#0d1424';
    ctx.fillRect(x0 + 4, 14, colW - 8, H - 28);
    ctx.strokeStyle = active ? '#38bdf8' : '#1e293b';
    ctx.lineWidth = active ? 3 : 2;
    ctx.strokeRect(x0 + 4, 14, colW - 8, H - 28);

    // Name & live mL remaining cleanly at the TOP of each column
    const capL = { 'TNK-CW': 15, 'TNK-T1': 7, 'TNK-T2': 6, 'TNK-T3': 2 }[t.key] || 5;
    const remMl = Math.round(frac * capL * 1000);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.name, cx, 44);

    ctx.fillStyle = barColor;
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`${remMl} mL`, cx, 78);

    // Vertical segmented bar trough filling from bottom
    const barX = x0 + 18;
    const barW = colW - 36;
    const barTop = 98;
    const barBot = H - 30;
    const barH = barBot - barTop;

    ctx.fillStyle = '#141d2e';
    ctx.fillRect(barX, barTop, barW, barH);

    const fillH = Math.max(frac > 0.005 ? 6 : 0, barH * frac);
    if (fillH > 0) {
      ctx.fillStyle = barColor;
      ctx.fillRect(barX + 2, barBot - fillH, barW - 4, fillH);
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barTop, barW, barH);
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
  // 3. CAM-V1: Orbbec Gemini 335Le (124 x 29 x 50 mm IP67) Fitted Flush INSIDE
  //    Front Chest Cavity, Tilted 35° DOWNWARD + Front Inspection Shutter
  // ---------------------------------------------------------------------------
  const camV1 = new THREE.Group();
  // Recessed matte-black alcove walls flush inside front shell (X=238..286, Z=484..562)
  camV1.add(makeEngBox({ x: [238, 286], y: [-94, 94], z: [484, 492] }, mats.darkSteel));
  camV1.add(makeEngBox({ x: [238, 286], y: [-94, 94], z: [554, 562] }, mats.darkSteel));
  camV1.add(makeEngBox({ x: [238, 286], y: [-94, -84], z: [490, 556] }, mats.darkSteel));
  camV1.add(makeEngBox({ x: [238, 286], y: [84, 94], z: [490, 556] }, mats.darkSteel));

  // Orbbec Gemini 335Le (29 mm deep x 50 mm tall x 124 mm wide) tilted 35° DOWNWARD (-35°) — 100% inside pocket
  const camSlope = new THREE.Group();
  camSlope.position.copy(engToVec3(250, 0, 522));
  camSlope.rotation.z = -(35 * Math.PI) / 180;
  // IP67 aluminum chassis (29 x 50 x 124 mm)
  const gBody = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.050, 0.124), mats.cameraBody);
  const gFacePlate = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.042, 0.116), mats.glossVisor);
  gFacePlate.position.x = 0.015;
  // Industrial M12 X-coded PoE & M8 sync ports on rear
  const m12Port = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.010, 14), mats.stainlessSteel);
  m12Port.rotation.z = Math.PI / 2;
  m12Port.position.set(-0.018, 0, 0.024);
  const m8Port = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.010, 14), mats.stainlessSteel);
  m8Port.rotation.z = Math.PI / 2;
  m8Port.position.set(-0.018, 0, -0.024);
  camSlope.add(gBody, gFacePlate, m12Port, m8Port);

  // Authentic Gemini 335Le 4-aperture optics: Left IR (-40), IR Projector (-15), Center RGB (+15), Right IR (+40)
  [
    { z: 0.040, r: 0.0075, isProj: false },
    { z: 0.015, r: 0.0060, isProj: true },
    { z: -0.015, r: 0.0055, isProj: false },
    { z: -0.040, r: 0.0075, isProj: false },
  ].forEach((op) => {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(op.r + 0.0022, op.r + 0.0022, 0.003, 18), mats.darkSteel);
    bezel.rotation.z = Math.PI / 2;
    bezel.position.set(0.017, 0, op.z);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(op.r, op.r, 0.004, 18), op.isProj ? mats.visorBlueLed : mats.cameraLens);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(0.018, 0, op.z);
    camSlope.add(bezel, lens);
  });

  camV1.add(camSlope);

  // Full-width Flush Protective Shutter running ALONG the robot front chest plane (X=284 mm, Y=-92..92, Z=486..558)
  const chestShutter = new THREE.Group();
  const shtBackRailL = makeEngBox({ x: [281, 286], y: [88, 94], z: [486, 560] }, mats.darkSteel);
  const shtBackRailR = makeEngBox({ x: [281, 286], y: [-94, -88], z: [486, 560] }, mats.darkSteel);
  const chestShtLeaf = new THREE.Group();
  for (let sz = 490; sz <= 552; sz += 12) {
    chestShtLeaf.add(makeEngBox({ x: [282.5, 286.2], y: [-88, 88], z: [sz, sz + 10] }, sz === 490 ? mats.shutterOrange : mats.darkSteel));
  }
  chestShtLeaf.position.y = 0.072; // Default UP (tucked cleanly inside Z=562..634 upper pocket along front wall); 0 = CLOSED flush along chest face
  chestShutter.add(shtBackRailL, shtBackRailR, chestShtLeaf);
  camV1.add(chestShutter);

  const baseCamAnchor = new THREE.Group();
  baseCamAnchor.position.copy(engToVec3(268, 0, 522));
  camV1.add(baseCamAnchor);
  elecRefs.baseCamOptical = baseCamAnchor;
  elecRefs.setBaseShutterOpen = (open) => {
    chestShtLeaf.position.y = open ? 0.072 : 0;
  };
  registerComponent(camV1, 'CAM-V1', { explodeVec_mm: [140, 0, 40] });
  groups['CAM-V1'] = camV1;

  // ---------------------------------------------------------------------------
  // 4. DSP-TANKS: Flush Embedded 4-Indicator Chest Display (Name + % on top,
  //    100-60% Green / 60-25% Yellow / <25% Red live bars filling from bottom)
  // ---------------------------------------------------------------------------
  const dsp = new THREE.Group();
  // Recessed flush chest housing (X=266..286, Y=-94..94, Z=288..476 — flush inside front skin)
  dsp.add(makeEngBox({ x: [266, 286], y: [-94, 94], z: [288, 296] }, mats.shellAccent));
  dsp.add(makeEngBox({ x: [266, 286], y: [-94, 94], z: [468, 476] }, mats.shellAccent));
  dsp.add(makeEngBox({ x: [266, 286], y: [-94, -86], z: [296, 468] }, mats.shellAccent));
  dsp.add(makeEngBox({ x: [266, 286], y: [86, 94], z: [296, 468] }, mats.shellAccent));
  dsp.add(makeEngBox({ x: [266, 282], y: [-88, 88], z: [294, 470] }, mats.darkSteel));

  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 512;
  lcdCanvas.height = 384;
  drawTankDisplay(lcdCanvas, { 'TNK-CW': 1, 'TNK-T1': 1, 'TNK-T2': 1, 'TNK-T3': 1 }, null);
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  const lcdPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.172, 0.172),
    new THREE.MeshBasicMaterial({ map: lcdTex })
  );
  lcdPlane.rotation.y = Math.PI / 2;
  lcdPlane.position.copy(engToVec3(284.0, 0, 382));
  dsp.add(lcdPlane);

  // 4 Physical 3D Illuminated Vertical Percentage Bars aligned cleanly inside each gauge slot
  const barKeys = ['TNK-CW', 'TNK-T1', 'TNK-T2', 'TNK-T3'];
  const barColY = [61, 20.5, -20.5, -61];
  const barMeshes = {};
  const fullBarH = 114 * MM;
  barKeys.forEach((k, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    const bGeo = new THREE.BoxGeometry(2.6 * MM, fullBarH, 16 * MM);
    bGeo.translate(0, fullBarH * 0.5, 0);
    const barMesh = new THREE.Mesh(bGeo, mat);
    barMesh.position.copy(engToVec3(284.4, barColY[idx], 309));
    dsp.add(barMesh);
    barMeshes[k] = barMesh;
  });

  let lastSig = '';
  elecRefs.updateTankDisplay = (levels, activeChemKey = null) => {
    const sig = barKeys.map((k) => Math.round((levels[k] ?? 1) * 100)).join(',') + '|' + (activeChemKey || '');
    barKeys.forEach((k) => {
      const f = Math.max(0.01, Math.min(1, levels[k] ?? 1));
      const pct = Math.round(f * 100);
      const colHex = indicatorColorForPct(pct);
      const m = barMeshes[k];
      if (m) {
        m.scale.y = f;
        m.visible = (levels[k] ?? 1) > 0.004;
        m.material.color.set(colHex);
        m.material.emissive.set(colHex);
      }
    });
    if (sig !== lastSig) {
      lastSig = sig;
      drawTankDisplay(lcdCanvas, levels, activeChemKey);
      lcdTex.needsUpdate = true;
    }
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
