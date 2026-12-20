import * as THREE from 'three';
import {
  eng,
  engBox,
  engCylX,
  engCylZ,
  engBoltRing,
  createPartGroup,
  finalizePartGroup,
  MM_TO_M,
} from './coords.js';

export const CHEMICAL_TANKS = [
  {
    id: 'TNK-WATER-15L',
    key: 'water',
    name: 'Fresh Water',
    shortName: 'Water',
    capacityL: 15.0,
    colorCss: '#38bdf8',
    use: 'Clean water for high-pressure rinsing',
  },
  {
    id: 'TNK-NEUTRAL-7L',
    key: 'neutral',
    name: 'Neutral Cleaner',
    shortName: 'Neutral',
    capacityL: 7.0,
    colorCss: '#10b981',
    use: 'Gentle daily cleaner for floors, sinks & counters',
  },
  {
    id: 'TNK-HOCL-6L',
    key: 'hocl',
    name: 'HOCl Sanitizer',
    shortName: 'HOCl',
    capacityL: 6.0,
    colorCss: '#3b82f6',
    use: 'Fast germ-killing disinfectant safe on surfaces',
  },
  {
    id: 'TNK-ACID-2L',
    key: 'acid',
    name: 'Acid Descaler',
    shortName: 'Acid',
    capacityL: 2.0,
    colorCss: '#f59e0b',
    use: 'Dissolves hard-water stains & toilet limescale',
  },
  {
    id: 'TNK-FRAGRANCE-1L',
    key: 'fragrance',
    name: 'Fragrance Mist',
    shortName: 'Scent',
    capacityL: 1.0,
    colorCss: '#a855f7',
    use: 'Leaves a clean, fresh scent after sanitizing',
  },
];

function makeTankLabelTexture(title, capacityStr, accentCss) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = accentCss;
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, 58);
    ctx.fillStyle = accentCss;
    ctx.font = 'bold 28px monospace';
    ctx.fillText(capacityStr, 128, 96);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDetailedTank({
  id,
  chemKey,
  bounds,
  shellMat,
  liqMat,
  title,
  capacityL,
  accentCss,
  labelFace = 'y+',
  explodeMm,
  mats,
}) {
  const g = createPartGroup(id, explodeMm);
  const [x0, x1] = bounds.x;
  const [y0, y1] = bounds.y;
  const [z0, z1] = bounds.z;
  const cx = (x0 + x1) * 0.5;
  const cy = (y0 + y1) * 0.5;

  // Translucent HDPE outer shell + lower gravity sump
  g.add(engBox({ x: [x0, x1], y: [y0, y1], z: [z0 + 10, z1] }, shellMat, `${id}_shell`));
  g.add(engBox({ x: [x0 + 8, x1 - 8], y: [y0 + 4, y1 - 4], z: [z0, z0 + 10] }, shellMat, `${id}_sump`));

  // Anti-slosh internal baffles (visible through translucent HDPE / Peel Tanks)
  g.add(engBox({ x: [cx - 2, cx + 2], y: [y0 + 10, y1 - 10], z: [z0 + 28, z1 - 32] }, shellMat, `${id}_baffle_v`));
  g.add(engBox({ x: [x0 + 10, x1 - 10], y: [y0 + 6, y1 - 6], z: [(z0 + z1) * 0.5 - 2, (z0 + z1) * 0.5 + 2] }, shellMat, `${id}_baffle_h`));

  // Dynamic liquid volume core anchored at tank floor
  const liqH = z1 - z0 - 24;
  const liqGeom = new THREE.BoxGeometry(
    Math.max(0.01, (x1 - x0 - 10) * MM_TO_M),
    Math.max(0.01, liqH * MM_TO_M),
    Math.max(0.01, (y1 - y0 - 10) * MM_TO_M)
  );
  liqGeom.translate(0, liqH * 0.5 * MM_TO_M, 0);
  const liq = new THREE.Mesh(liqGeom, liqMat);
  liq.position.copy(eng(cx, cy, z0 + 6));
  liq.userData.isLiquid = true;
  liq.userData.chemKey = chemKey;
  liq.userData.noEdge = true;
  g.add(liq);

  // Fill cap + color-coded ring + capacitive level sensor strip + brass suction fitting
  const capR = Math.min(16, Math.max(8, (y1 - y0) * 0.25));
  g.add(engCylZ(cx, cy, z1, z1 + 12, capR, capR, mats.capBlack, 20, `${id}_cap`));
  g.add(engCylZ(cx, cy, z1 + 12, z1 + 15, capR + 2, capR + 2, liqMat, 20, `${id}_cap_ring`));
  g.add(engBox({ x: [x1 - 5, x1 + 1], y: [cy - 4, cy + 4], z: [z0 + 20, z1 - 20] }, mats.aluDark, `${id}_level_sensor`));
  g.add(engCylZ(x0 + 18, cy, z1, z1 + 18, 5, 5, mats.brass, 12, `${id}_suction_port`));

  // Creative outward label
  const lblW = Math.min(0.14, Math.max(0.07, (x1 - x0) * 0.00072));
  const lblH = lblW * 0.5;
  const lbl = new THREE.Mesh(
    new THREE.PlaneGeometry(lblW, lblH),
    new THREE.MeshBasicMaterial({
      map: makeTankLabelTexture(title, `${capacityL.toFixed(0)} L`, accentCss),
      side: THREE.DoubleSide,
    })
  );
  if (labelFace === 'x+') {
    lbl.position.copy(eng(x1 + 2, cy, (z0 + z1) * 0.5));
    lbl.rotation.y = Math.PI * 0.5;
  } else if (labelFace === 'y+') {
    lbl.position.copy(eng(cx, y1 + 2, (z0 + z1) * 0.5));
    lbl.rotation.y = Math.PI;
  } else {
    lbl.position.copy(eng(cx, y0 - 2, (z0 + z1) * 0.5));
  }
  lbl.userData.isLabel = true;
  lbl.userData.noEdge = true;
  g.add(lbl);

  return finalizePartGroup(g, mats.cadEdge);
}

export function buildTanks(mats) {
  const parts = [];

  // 1. 15 L Fresh Water Tank (Large front blow-molded tank: X 12..212, Y -165..165, Z 234..486)
  parts.push(
    buildDetailedTank({
      id: 'TNK-WATER-15L',
      chemKey: 'water',
      bounds: { x: [12, 212], y: [-165, 165], z: [234, 486] },
      shellMat: mats.tankWaterShell,
      liqMat: mats.liqWater,
      title: 'FRESH WATER',
      capacityL: 15,
      accentCss: '#38bdf8',
      labelFace: 'x+',
      explodeMm: [150, 0, 50],
      mats,
    })
  );

  // 2. 7 L Neutral Cleaner (Left side rear tank bay: X -218..-14, Y 48..165, Z 234..512)
  parts.push(
    buildDetailedTank({
      id: 'TNK-NEUTRAL-7L',
      chemKey: 'neutral',
      bounds: { x: [-218, -14], y: [48, 165], z: [234, 512] },
      shellMat: mats.tankNeutralShell,
      liqMat: mats.liqNeutral,
      title: 'NEUTRAL',
      capacityL: 7,
      accentCss: '#10b981',
      labelFace: 'y+',
      explodeMm: [-40, 210, 60],
      mats,
    })
  );

  // 3. 6 L HOCl Sanitizer (Center-left tank bay: X -218..-14, Y -62..38, Z 234..512)
  parts.push(
    buildDetailedTank({
      id: 'TNK-HOCL-6L',
      chemKey: 'hocl',
      bounds: { x: [-218, -14], y: [-62, 38], z: [234, 512] },
      shellMat: mats.tankHoclShell,
      liqMat: mats.liqHocl,
      title: 'HOCl',
      capacityL: 6,
      accentCss: '#3b82f6',
      labelFace: 'y+',
      explodeMm: [-120, 90, 140],
      mats,
    })
  );

  // 4. 2 L Acid Descaler (Center-right tank bay: X -218..-14, Y -116..-72, Z 234..512)
  parts.push(
    buildDetailedTank({
      id: 'TNK-ACID-2L',
      chemKey: 'acid',
      bounds: { x: [-218, -14], y: [-116, -72], z: [234, 512] },
      shellMat: mats.tankAcidShell,
      liqMat: mats.liqAcid,
      title: 'ACID',
      capacityL: 2,
      accentCss: '#f59e0b',
      labelFace: 'y-',
      explodeMm: [-80, -160, 90],
      mats,
    })
  );

  // 5. 1 L Fragrance Mist (Right outer tank bay: X -218..-14, Y -164..-126, Z 234..512)
  parts.push(
    buildDetailedTank({
      id: 'TNK-FRAGRANCE-1L',
      chemKey: 'fragrance',
      bounds: { x: [-218, -14], y: [-164, -126], z: [234, 512] },
      shellMat: mats.tankFragranceShell,
      liqMat: mats.liqFragrance,
      title: 'SCENT',
      capacityL: 1,
      accentCss: '#a855f7',
      labelFace: 'y-',
      explodeMm: [-20, -250, 60],
      mats,
    })
  );

  // PMP-MANIFOLD: 5-Chemical Dosing + 7.5 bar Rinse Pump Manifold (X -185..25, Y -160..-15, Z 530..610)
  const pump = createPartGroup('PMP-MANIFOLD', [20, -190, 120]);
  pump.add(engBox({ x: [-185, 25], y: [-160, -15], z: [530, 540] }, mats.aluDark, 'manifold_base'));
  const pumpColors = [mats.pipeWater, mats.pipeNeutral, mats.pipeHocl, mats.pipeAcid, mats.pipeFragrance, mats.pipeAirPurge];
  for (let i = 0; i < 6; i += 1) {
    const px = -155 + i * 32;
    pump.add(engCylZ(px, -110, 540, 578, 13, 13, mats.aluFrame, 18, `pump_body_${i}`));
    pump.add(engCylZ(px, -110, 578, 592, 14, 14, mats.capBlack, 18, `pump_head_${i}`));
    pump.add(engCylZ(px, -110, 592, 604, 5, 5, pumpColors[i], 12, `pump_port_${i}`));
    pump.add(engCylX(px - 8, px + 8, -50, 560, 10, 10, mats.brass, 14, `valve_${i}`));
  }
  parts.push(finalizePartGroup(pump, mats.cadEdge));

  // VAC-BLOWER: Brushless Vacuum Recovery Turbine (X -210..-95, Y 35..155, Z 530..638)
  const vac = createPartGroup('VAC-BLOWER', [-120, 160, 110]);
  vac.add(engBox({ x: [-210, -95], y: [35, 155], z: [530, 542] }, mats.aluDark, 'vac_mount'));
  vac.add(engCylZ(-152, 95, 542, 606, 46, 46, mats.aluFrame, 28, 'vac_volute'));
  vac.add(engCylZ(-152, 95, 606, 638, 32, 34, mats.steel, 24, 'vac_motor'));
  vac.add(engCylX(-238, -198, 95, 575, 18, 18, mats.capBlack, 18, 'vac_intake_port'));
  parts.push(finalizePartGroup(vac, mats.cadEdge));

  return parts;
}
