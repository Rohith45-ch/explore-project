import * as THREE from 'three';
import { eng, engBox, engCylX, engCylY, engCylZ, engBoltRing, createPartGroup, finalizePartGroup, MM_TO_M } from './coords.js';

function makeLabelTexture(title, subtitle, accentCss) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = accentCss;
    ctx.fillRect(0, 0, 256, 24);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, 62);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '20px sans-serif';
    ctx.fillText(subtitle, 128, 100);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildTankAssembly(group, bounds, liquidMat, labelTitle, labelSub, accentCss, outboardSignY, mats) {
  const [x0, x1] = bounds.x;
  const [y0, y1] = bounds.y;
  const [z0, z1] = bounds.z;
  const wall = 4;
  const headspace = 16;

  // Translucent HDPE outer shell
  const shell = engBox({ x: [x0, x1], y: [y0, y1], z: [z0, z1] }, mats.hdpeTank, `${group.name}_shell`);
  group.add(shell);

  // Scalable liquid volume (walls 4 mm, 16 mm headspace)
  const liqZ0 = z0 + wall;
  const liqZ1 = Math.max(liqZ0 + 6, z1 - headspace);
  const liqH = liqZ1 - liqZ0;
  const liqGeom = new THREE.BoxGeometry(
    (x1 - x0 - wall * 2) * MM_TO_M,
    liqH * MM_TO_M,
    (y1 - y0 - wall * 2) * MM_TO_M
  );
  liqGeom.translate(0, (liqH * 0.5) * MM_TO_M, 0);
  const liqMesh = new THREE.Mesh(liqGeom, liquidMat);
  liqMesh.position.copy(eng((x0 + x1) * 0.5, (y0 + y1) * 0.5, liqZ0));
  liqMesh.name = `${group.name}_liquid`;
  liqMesh.userData.isLiquid = true;
  liqMesh.userData.noEdge = true;
  group.add(liqMesh);

  // Threaded fill neck & knurled cap on top
  const capX = x0 + (x1 - x0) * 0.25;
  const capY = (y0 + y1) * 0.5;
  group.add(engCylZ(capX, capY, z1, z1 + 5, 13, 13, mats.hdpeTank, 20, `${group.name}_neck`));
  group.add(engCylZ(capX, capY, z1 + 5, z1 + 12, 17, 17, mats.capBlack, 20, `${group.name}_cap`));

  // Brass bulkhead outlet fitting + hex nut near bottom
  const outY = outboardSignY > 0 ? y0 + 24 : y1 - 24;
  group.add(engCylX(x0 - 4, x0, outY, z0 + 16, 10, 10, mats.brass, 6, `${group.name}_bulkhead_nut`));
  group.add(engCylX(x0 - 14, x0 - 4, outY, z0 + 16, 5.5, 5.5, mats.brass, 14, `${group.name}_outlet_barb`));

  // Outboard sight strip + graduation ticks
  const outFaceY = outboardSignY > 0 ? y1 : y0;
  const stripY0 = outboardSignY > 0 ? outFaceY : outFaceY - 2;
  const stripY1 = outboardSignY > 0 ? outFaceY + 2 : outFaceY;
  group.add(engBox({ x: [x0 + 22, x0 + 34], y: [stripY0, stripY1], z: [z0 + 8, z1 - 8] }, mats.shellBody, `${group.name}_sight`));
  for (let frac = 0.25; frac <= 0.75; frac += 0.25) {
    const tz = z0 + (z1 - z0) * frac;
    group.add(engBox({ x: [x0 + 20, x0 + 36], y: [stripY0, stripY1], z: [tz - 1, tz + 1] }, mats.capBlack, `${group.name}_tick_${frac}`));
  }

  // Outboard label plate
  const lblW = Math.min(110, (x1 - x0) * 0.48);
  const lblH = Math.min(40, (z1 - z0) * 0.72);
  const lblGeom = new THREE.PlaneGeometry(lblW * MM_TO_M, lblH * MM_TO_M);
  const lblMat = new THREE.MeshBasicMaterial({
    map: makeLabelTexture(labelTitle, labelSub, accentCss),
    side: THREE.DoubleSide,
  });
  const lbl = new THREE.Mesh(lblGeom, lblMat);
  lbl.position.copy(eng((x0 + x1) * 0.5 + 22, outFaceY + (outboardSignY > 0 ? 2.5 : -2.5), (z0 + z1) * 0.5));
  if (outboardSignY > 0) lbl.rotation.y = Math.PI;
  lbl.name = `${group.name}_label`;
  lbl.userData.isLabel = true;
  lbl.userData.noEdge = true;
  group.add(lbl);
}

function buildPumpModule(group, ySign, matA, matB, mats) {
  const yCenter = ySign * 105;
  const y0 = ySign > 0 ? 35 : -175;
  const y1 = ySign > 0 ? 175 : -35;

  group.add(engBox({ x: [-175, 35], y: [y0, y1], z: [495, 507] }, mats.aluDark, 'pmp_base_plate'));
  group.add(engBoltRing([-155, yCenter, 507], 'z', 42, 4, 2.5, 4, mats.fastener, 'pmp_bolts'));

  for (const [py, pMat, tag] of [
    [ySign * 72, matA, 'a'],
    [ySign * 138, matB, 'b'],
  ]) {
    // Drive motor body + flange + peristaltic pump head + inlet/outlet brass barbs
    group.add(engCylX(-158, -82, py, 540, 24, 24, mats.aluFrame, 24, `pmp_mtr_${tag}`));
    group.add(engBox({ x: [-82, -74], y: [py - 26, py + 26], z: [514, 566] }, mats.steel, `pmp_flange_${tag}`));
    group.add(engCylX(-74, -46, py, 540, 26, 26, pMat, 24, `pmp_head_${tag}`));
    group.add(engBoltRing([-46, py, 540], 'x', 19, 4, 2.2, 3, mats.fastener, `pmp_head_bolts_${tag}`));
    group.add(engCylZ(-60, py + ySign * 20, 566, 574, 4.5, 4.5, mats.brass, 12, `pmp_barb_in_${tag}`));
    group.add(engCylX(-46, -34, py, 540, 5, 5, mats.brass, 12, `pmp_barb_out_${tag}`));
  }
  group.add(engBox({ x: [-34, 25], y: [ySign > 0 ? 50 : -160, ySign > 0 ? 160 : -50], z: [507, 564] }, mats.capBlack, 'pmp_manifold_valves'));
}

export function buildTanks(mats) {
  const parts = [];

  const tnkCw = createPartGroup('TNK-CW', [0, 0, 60]);
  buildTankAssembly(tnkCw, { x: [-262, 38], y: [24, 192], z: [282, 463] }, mats.liquidCW, 'CW 15L', 'CLEAN WATER (L)', '#38bdf8', 1, mats);
  buildTankAssembly(tnkCw, { x: [-262, 38], y: [-192, -24], z: [282, 463] }, mats.liquidCW, 'CW 15L', 'CLEAN WATER (R)', '#38bdf8', -1, mats);
  tnkCw.add(engCylZ(-32, 44, 218, 282, 8, 8, mats.tubeCW, 16, 'cw_bal_drop_l'));
  tnkCw.add(engCylZ(-32, -44, 218, 282, 8, 8, mats.tubeCW, 16, 'cw_bal_drop_r'));
  tnkCw.add(engCylY(-32, -44, 44, 218, 8, 8, mats.tubeCW, 16, 'cw_bal_cross'));
  tnkCw.add(engCylZ(-32, 44, 276, 282, 12, 12, mats.brass, 6, 'cw_bal_fit_l'));
  tnkCw.add(engCylZ(-32, -44, 276, 282, 12, 12, mats.brass, 6, 'cw_bal_fit_r'));
  parts.push(finalizePartGroup(tnkCw, mats.cadEdge));

  const tnkT1 = createPartGroup('TNK-T1', [80, 130, 0]);
  buildTankAssembly(tnkT1, { x: [45, 300], y: [24, 196], z: [236, 404] }, mats.liquidT1, 'T1 6L', 'NEUTRAL CLEANER', '#2563eb', 1, mats);
  parts.push(finalizePartGroup(tnkT1, mats.cadEdge));

  const tnkT3 = createPartGroup('TNK-T3', [80, 130, 80]);
  buildTankAssembly(tnkT3, { x: [45, 300], y: [24, 196], z: [422, 494] }, mats.liquidT3, 'T3 2L', 'ACID DESCALER', '#f97316', 1, mats);
  parts.push(finalizePartGroup(tnkT3, mats.cadEdge));

  const tnkT2 = createPartGroup('TNK-T2', [80, -130, 0]);
  buildTankAssembly(tnkT2, { x: [45, 300], y: [-196, -24], z: [236, 429] }, mats.liquidT2, 'T2 7L', 'HOCL DISINFECT', '#16a34a', -1, mats);
  parts.push(finalizePartGroup(tnkT2, mats.cadEdge));

  const tnkT4 = createPartGroup('TNK-T4', [80, -130, 80]);
  buildTankAssembly(tnkT4, { x: [45, 300], y: [-196, -24], z: [449, 494] }, mats.liquidT4, 'T4 1L', 'FRAGRANCE', '#9333ea', -1, mats);
  parts.push(finalizePartGroup(tnkT4, mats.cadEdge));

  const pmpL = createPartGroup('CHM-PMP-L', [-40, 120, 90]);
  buildPumpModule(pmpL, 1, mats.liquidT1, mats.liquidT3, mats);
  parts.push(finalizePartGroup(pmpL, mats.cadEdge));

  const pmpR = createPartGroup('CHM-PMP-R', [-40, -120, 90]);
  buildPumpModule(pmpR, -1, mats.liquidT2, mats.liquidT4, mats);
  parts.push(finalizePartGroup(pmpR, mats.cadEdge));

  return parts;
}
