import * as THREE from 'three';
import { eng, engBox, engCylY, engCylZ, engBoltRing, createPartGroup, finalizePartGroup, MM_TO_M } from './coords.js';

export function buildScrubber(mats) {
  const parts = [];
  const cx = 156;
  const cy = 0;

  // SCR-BRUSH-1: ONE round disc brush, Dia 280 mm (R=140), 34 mm thick (Z 5..39), centred at X +156, Y 0, Z 22
  const brush = createPartGroup('SCR-BRUSH-1', [0, 0, -140]);
  // Concentric bristle rings for clear mechanical brush appearance
  for (const [rOuter, rInner, tag] of [
    [140, 124, 'outer'],
    [116, 98, 'mid'],
    [90, 72, 'inner'],
    [64, 46, 'core'],
  ]) {
    brush.add(engCylZ(cx, cy, 5, 34, rOuter, rOuter, mats.bristle, 36, `bristle_ring_${tag}`));
    brush.add(engCylZ(cx, cy, 34, 39, rOuter, rOuter, mats.capBlack, 36, `backing_ring_${tag}`));
  }
  brush.add(engCylZ(cx, cy, 34, 39, 136, 136, mats.capBlack, 40, 'brush_backing_plate'));
  brush.add(engCylZ(cx, cy, 39, 48, 36, 36, mats.aluDark, 24, 'brush_drive_hub'));
  brush.add(engBoltRing([cx, cy, 48], 'z', 24, 6, 3, 4, mats.fastener, 'brush_hub_bolts'));
  parts.push(finalizePartGroup(brush, mats.cadEdge));

  // SCR-FRAME: round deck Dia 292 (R=146) at Z 115..132, three lift columns + guide collars, translucent rubber splash skirt Dia 292 at Z 4..58
  const frame = createPartGroup('SCR-FRAME', [0, 0, -90]);
  frame.add(engCylZ(cx, cy, 115, 132, 146, 146, mats.aluFrame, 44, 'deck_plate'));
  frame.add(engCylZ(cx, cy, 108, 115, 142, 142, mats.aluDark, 44, 'skirt_clamp_ring'));
  for (let i = 0; i < 3; i += 1) {
    const ang = (i * 2 * Math.PI) / 3;
    const lx = cx + 112 * Math.cos(ang);
    const ly = cy + 112 * Math.sin(ang);
    frame.add(engCylZ(lx, ly, 132, 195, 10, 10, mats.steel, 16, `lift_col_${i}`));
    frame.add(engCylZ(lx, ly, 132, 152, 16, 16, mats.aluDark, 18, `lift_bushing_${i}`));
  }
  const skirtGeom = new THREE.CylinderGeometry(146 * MM_TO_M, 146 * MM_TO_M, 54 * MM_TO_M, 44, 1, true);
  const skirt = new THREE.Mesh(skirtGeom, mats.splashSkirt);
  skirt.position.copy(eng(cx, cy, 31));
  skirt.name = 'splash_skirt';
  skirt.userData.noEdge = true;
  frame.add(skirt);
  parts.push(finalizePartGroup(frame, mats.cadEdge));

  // SCR-MTR-1: gearbox flange Dia 100 (R=50) at Z 132..150, motor can Dia 88 (R=44) at Z 150..205
  const motor = createPartGroup('SCR-MTR-1', [0, 0, -50]);
  motor.add(engCylZ(cx, cy, 132, 150, 50, 50, mats.aluDark, 32, 'gearbox_flange'));
  motor.add(engBoltRing([cx, cy, 150], 'z', 42, 6, 3, 4, mats.fastener, 'gearbox_bolts'));
  motor.add(engCylZ(cx, cy, 150, 195, 44, 44, mats.steel, 32, 'motor_can'));
  motor.add(engCylZ(cx, cy, 195, 205, 36, 40, mats.aluDark, 24, 'motor_encoder_cap'));
  parts.push(finalizePartGroup(motor, mats.cadEdge));

  // SCR-SPRAY: front spray bar at X 286, Z 62, with 3 nozzles at Y -60, 0, +60
  const spray = createPartGroup('SCR-SPRAY', [90, 0, -60]);
  spray.add(engCylY(286, -74, 74, 62, 7, 7, mats.aluFrame, 16, 'spray_bar'));
  spray.add(engBox({ x: [276, 294], y: [-76, -68], z: [56, 74] }, mats.aluDark, 'spray_clamp_r'));
  spray.add(engBox({ x: [276, 294], y: [68, 76], z: [56, 74] }, mats.aluDark, 'spray_clamp_l'));
  for (const ny of [-60, 0, 60]) {
    spray.add(engCylZ(286, ny, 55, 62, 6, 6, mats.brass, 6, `nozzle_hex_${ny}`));
    spray.add(engCylZ(286, ny, 48, 55, 4.5, 2.5, mats.brass, 14, `nozzle_tip_${ny}`));
  }
  parts.push(finalizePartGroup(spray, mats.cadEdge));

  // FLD-SQG: full-width rear squeegee from (X -200, Y +205) to (X -245, Y -205), 32 mm high rubber, ~6.3 deg to Y axis
  const sqg = createPartGroup('FLD-SQG', [-120, 0, -90]);
  const dx = -245 - (-200);
  const dy = -205 - 205;
  const lenMm = Math.hypot(dx, dy);
  const yawAngle = Math.atan2(dx, -dy);

  const sqgPivot = new THREE.Group();
  sqgPivot.position.copy(eng(-222.5, 0, 0));
  sqgPivot.rotation.y = -yawAngle;

  // Double-lip rubber blade + aluminum clamp spine + end guide rollers + right (-Y) water outlet lip
  sqgPivot.add(engBox({ x: [-6, -1], y: [-lenMm * 0.5, lenMm * 0.5], z: [0, 32] }, mats.rubberBumper, 'sqg_blade_rear'));
  sqgPivot.add(engBox({ x: [2, 6], y: [-lenMm * 0.5, lenMm * 0.5], z: [0, 32] }, mats.rubberPad, 'sqg_blade_front'));
  sqgPivot.add(engBox({ x: [-10, 10], y: [-lenMm * 0.5, lenMm * 0.5], z: [32, 42] }, mats.aluFrame, 'sqg_backing_bar'));
  sqgPivot.add(engBox({ x: [-16, 10], y: [-lenMm * 0.5 - 6, -lenMm * 0.5 + 24], z: [4, 28] }, mats.aluDark, 'sqg_outlet_lip'));
  sqgPivot.add(engCylZ(-12, -lenMm * 0.5 + 8, 22, 44, 8, 8, mats.brass, 16, 'sqg_outlet_barb'));
  // End wall-bumper rollers
  sqgPivot.add(engCylZ(0, lenMm * 0.5 - 12, 10, 30, 12, 12, mats.rubberPad, 16, 'sqg_roller_l'));
  sqgPivot.add(engCylZ(0, -lenMm * 0.5 + 12, 10, 30, 12, 12, mats.rubberPad, 16, 'sqg_roller_r'));
  sqg.add(sqgPivot);

  // Lift bracket & guide stem
  sqg.add(engCylZ(-222.5, 0, 42, 74, 10, 10, mats.steel, 16, 'sqg_lift_stem'));
  sqg.add(engBox({ x: [-234, -210], y: [-35, 35], z: [42, 48] }, mats.aluDark, 'sqg_lift_yoke'));
  parts.push(finalizePartGroup(sqg, mats.cadEdge));

  return parts;
}
