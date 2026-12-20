import * as THREE from 'three';
import {
  eng,
  engBox,
  engCylX,
  engCylZ,
  createPartGroup,
  finalizePartGroup,
  MM_TO_M,
} from './coords.js';
import { CHEMICAL_TANKS } from './tanks.js';

function makeGaugeHeaderTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070c16';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LIVE TANK LEVELS (31.0 L)', 256, 36);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px monospace';
    ctx.fillText('H2O 15L  |  NEU 7L  |  HOCl 6L  |  ACID 2L  |  SCENT 1L', 256, 72);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawFooterReadout(canvas, levels) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#070c16';
  ctx.fillRect(0, 0, 512, 80);
  const cols = [
    { key: 'water', short: 'H2O', max: 15, col: '#38bdf8' },
    { key: 'neutral', short: 'NEU', max: 7, col: '#10b981' },
    { key: 'hocl', short: 'HOCl', max: 6, col: '#3b82f6' },
    { key: 'acid', short: 'ACID', max: 2, col: '#f59e0b' },
    { key: 'fragrance', short: 'SCNT', max: 1, col: '#a855f7' },
  ];
  const step = 512 / cols.length;
  cols.forEach((c, idx) => {
    const cx = idx * step + step * 0.5;
    const val = levels[c.key] ?? c.max;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.short, cx, 28);
    ctx.fillStyle = c.col;
    ctx.font = 'bold 21px monospace';
    ctx.fillText(`${val.toFixed(1)}L`, cx, 60);
  });
}

export function buildSensors(mats) {
  const parts = [];

  // CAM-FRONT: Recessed Cleanibot C5 stereo camera + depth sensor module in the exact mid-front pocket
  const cam = createPartGroup('CAM-FRONT', [230, 0, 20]);
  // Sculpted dark recessed pod & horizontal pill bezel (X 266..284, Y -66..66, Z 475..535)
  cam.add(engBox({ x: [262, 278], y: [-68, 68], z: [472, 536] }, mats.darkTrim, 'front_cam_pocket'));
  cam.add(engBox({ x: [274, 283], y: [-58, 58], z: [488, 526] }, mats.glossBlackVisor, 'front_cam_pill'));
  // Left & right wide-angle stereo glass lenses + center IR projector window
  cam.add(engCylX(282, 286, -34, 507, 11, 11, mats.aluDark, 20, 'cam_bezel_r'));
  cam.add(engCylX(285, 287.5, -34, 507, 7, 7, mats.cyanAccent, 18, 'cam_lens_r'));
  cam.add(engCylX(282, 286, 34, 507, 11, 11, mats.aluDark, 20, 'cam_bezel_l'));
  cam.add(engCylX(285, 287.5, 34, 507, 7, 7, mats.cyanAccent, 18, 'cam_lens_l'));
  cam.add(engBox({ x: [282, 286], y: [-16, 16], z: [498, 516] }, mats.capBlack, 'cam_ir_bar'));
  // Lower horizontal depth slot
  cam.add(engBox({ x: [276, 284], y: [-38, 38], z: [476, 484] }, mats.capBlack, 'cam_tof_slot'));
  parts.push(finalizePartGroup(cam, mats.cadEdge));

  // DSP-TANK-GAUGES: Realistic 3D Recessed Sight-Glass Tank Level Indicators directly below the front camera
  // (NOT a flat sticker — 5 physical 3D glass sight tubes with rising/falling liquid columns & tick marks)
  const gauges = createPartGroup('DSP-TANK-GAUGES', [245, 0, -20]);
  // Machined recessed gauge frame (X 266..283, Y -128..128, Z 256..456)
  gauges.add(engBox({ x: [264, 278], y: [-130, 130], z: [254, 458] }, mats.darkTrim, 'gauge_housing_back'));
  gauges.add(engBox({ x: [274, 284], y: [-130, 130], z: [446, 458] }, mats.aluDark, 'gauge_bezel_top'));
  gauges.add(engBox({ x: [274, 284], y: [-130, 130], z: [254, 294] }, mats.aluDark, 'gauge_bezel_bot'));
  gauges.add(engBox({ x: [274, 284], y: [-130, -118], z: [294, 446] }, mats.aluDark, 'gauge_bezel_r'));
  gauges.add(engBox({ x: [274, 284], y: [118, 130], z: [294, 446] }, mats.aluDark, 'gauge_bezel_l'));

  // Protective front curved/flat glass cover over the recessed sight bay
  gauges.add(engBox({ x: [283, 286], y: [-122, 122], z: [292, 448] }, mats.faceGlass, 'gauge_front_glass'));

  const tubeSpecs = [
    { key: 'water', cy: 88, liqMat: mats.liqWater, maxH: 122 },
    { key: 'neutral', cy: 44, liqMat: mats.liqNeutral, maxH: 122 },
    { key: 'hocl', cy: 0, liqMat: mats.liqHocl, maxH: 122 },
    { key: 'acid', cy: -44, liqMat: mats.liqAcid, maxH: 122 },
    { key: 'fragrance', cy: -88, liqMat: mats.liqFragrance, maxH: 122 },
  ];

  const gaugeColumns = {};
  for (const ts of tubeSpecs) {
    // Brass/steel bottom & top tube fittings
    gauges.add(engCylZ(279, ts.cy, 295, 304, 11, 11, mats.brass, 16, `sight_fit_b_${ts.key}`));
    gauges.add(engCylZ(279, ts.cy, 434, 443, 11, 11, mats.brass, 16, `sight_fit_t_${ts.key}`));
    // Clear 3D glass sight tube shell
    gauges.add(engCylZ(279, ts.cy, 304, 434, 9.5, 9.5, mats.faceGlass, 18, `sight_glass_${ts.key}`));

    // Dynamic 3D physical liquid column inside the sight tube (anchored at Z = 306 mm)
    const colH = ts.maxH * MM_TO_M;
    const colGeom = new THREE.CylinderGeometry(6.8 * MM_TO_M, 6.8 * MM_TO_M, colH, 16);
    colGeom.translate(0, colH * 0.5, 0);
    const colMesh = new THREE.Mesh(colGeom, ts.liqMat);
    colMesh.position.copy(eng(279, ts.cy, 306));
    colMesh.userData.noEdge = true;
    colMesh.userData.isGaugeLiquid = true;
    colMesh.userData.chemKey = ts.key;
    gauges.add(colMesh);
    gaugeColumns[ts.key] = colMesh;

    // 3 engraved metallic graduation tick rings (25%, 50%, 75%)
    for (const frac of [0.25, 0.5, 0.75]) {
      const tz = 306 + ts.maxH * frac;
      gauges.add(engBox({ x: [286, 288], y: [ts.cy - 8, ts.cy + 8], z: [tz - 0.8, tz + 0.8] }, mats.fastener, `tick_${ts.key}_${frac}`));
    }
  }

  // Crisp backlit micro-LED footer bar under the 5 tubes showing real-time Liters
  const footerCanvas = document.createElement('canvas');
  footerCanvas.width = 512;
  footerCanvas.height = 80;
  const initLevels = { water: 15, neutral: 7, hocl: 6, acid: 2, fragrance: 1 };
  drawFooterReadout(footerCanvas, initLevels);
  const footerTex = new THREE.CanvasTexture(footerCanvas);
  footerTex.colorSpace = THREE.SRGBColorSpace;
  const footerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.036),
    new THREE.MeshBasicMaterial({ map: footerTex })
  );
  footerMesh.rotation.y = Math.PI * 0.5;
  footerMesh.position.copy(eng(284.6, 0, 274));
  footerMesh.userData.noEdge = true;
  footerMesh.userData.isLabel = true;
  gauges.add(footerMesh);

  // Top header strip above tubes
  const hdrMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.032),
    new THREE.MeshBasicMaterial({ map: makeGaugeHeaderTexture() })
  );
  hdrMesh.rotation.y = Math.PI * 0.5;
  hdrMesh.position.copy(eng(284.6, 0, 452));
  hdrMesh.userData.noEdge = true;
  hdrMesh.userData.isLabel = true;
  gauges.add(hdrMesh);

  gauges.userData.updateTankGauges = (levels) => {
    for (const spec of CHEMICAL_TANKS) {
      const col = gaugeColumns[spec.key];
      if (col) {
        const frac = Math.max(0, Math.min(1, (levels[spec.key] ?? spec.capacityL) / spec.capacityL));
        col.scale.y = Math.max(0.015, frac);
        col.visible = frac > 0.005;
      }
    }
    drawFooterReadout(footerCanvas, levels);
    footerTex.needsUpdate = true;
  };

  parts.push(finalizePartGroup(gauges, mats.cadEdge));

  // SEN-LIDAR-F: Low-profile front navigation laser inside lower base front slot
  const lidar = createPartGroup('SEN-LIDAR-F', [230, 0, -40]);
  lidar.add(engBox({ x: [238, 276], y: [-54, 54], z: [96, 138] }, mats.aluDark, 'lidar_base'));
  lidar.add(engCylZ(266, 0, 102, 134, 24, 24, mats.capBlack, 24, 'lidar_optic_turret'));
  lidar.add(engCylZ(266, 0, 110, 128, 25, 25, mats.faceGlass, 24, 'lidar_scan_band'));
  parts.push(finalizePartGroup(lidar, mats.cadEdge));

  // SEN-ESTOP: Signature Red E-Stop Mushroom Button with Yellow Collar on top black deck (matching C5!)
  const estop = createPartGroup('SEN-ESTOP', [-130, 0, 290]);
  estop.add(engCylZ(-120, 0, 770, 776, 22, 24, mats.yellowCollar, 24, 'estop_yellow_collar'));
  estop.add(engCylZ(-120, 0, 776, 783, 12, 12, mats.capBlack, 18, 'estop_stem'));
  estop.add(engCylZ(-120, 0, 783, 796, 18, 15, mats.redStop, 24, 'estop_mushroom'));
  parts.push(finalizePartGroup(estop, mats.cadEdge));

  return parts;
}
