import * as THREE from 'three';
import {
  eng,
  engBox,
  engCylY,
  engExtrudeXY,
  engExtrudeXZ,
  makeRoundedRectShape,
  createPartGroup,
  finalizePartGroup,
  MM_TO_M,
} from './coords.js';

function makeRoundedPlanShape(x0Mm, x1Mm, y0Mm, y1Mm, rMm = 48) {
  const x0 = x0Mm * MM_TO_M;
  const x1 = x1Mm * MM_TO_M;
  const y0 = y0Mm * MM_TO_M;
  const y1 = y1Mm * MM_TO_M;
  const r = Math.min(rMm * MM_TO_M, (x1 - x0) * 0.45, (y1 - y0) * 0.45);
  const s = new THREE.Shape();
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

export function buildShell(mats) {
  const parts = [];

  // SHL-BASE-SKIRT: Cleanibot C5 signature rounded lower base skirt + rubber bumper + shadow trough
  const baseSkirt = createPartGroup('SHL-BASE-SKIRT', [0, 0, -140]);
  // Outer rounded pearl-white lower base collar (leaving front vacuum slot open at X>240, Y -92..92, Z 24..72)
  const skirtLeft = makeRoundedPlanShape(-262, 286, 92, 224, 52);
  baseSkirt.add(engExtrudeXY(skirtLeft, 36, 154, mats.silverShell, 'skirt_l', 8));
  const skirtRight = makeRoundedPlanShape(-262, 286, -224, -92, 52);
  baseSkirt.add(engExtrudeXY(skirtRight, 36, 154, mats.silverShell, 'skirt_r', 8));
  // Rear & upper front bridge across the vacuum bay
  const skirtRear = makeRoundedPlanShape(-266, -150, -218, 218, 42);
  baseSkirt.add(engExtrudeXY(skirtRear, 36, 158, mats.silverShell, 'skirt_rear_wrap', 6));
  baseSkirt.add(engBox({ x: [232, 288], y: [-110, 110], z: [76, 156] }, mats.silverShell, 'skirt_front_bridge'));
  // Dark recessed shadow deck between base skirt and upper body (matching C5 gap)
  const darkTrough = makeRoundedPlanShape(-248, 272, -212, 212, 46);
  baseSkirt.add(engExtrudeXY(darkTrough, 154, 178, mats.matteBlackShell, 'skirt_shadow_trough', 3));
  // Black wrap-around rubber bumper rim around front corners (with center vacuum garage notch)
  baseSkirt.add(engBox({ x: [252, 296], y: [88, 216], z: [24, 72] }, mats.rubber, 'bumper_rub_l'));
  baseSkirt.add(engBox({ x: [252, 296], y: [-216, -88], z: [24, 72] }, mats.rubber, 'bumper_rub_r'));
  baseSkirt.add(engBox({ x: [274, 298], y: [-92, 92], z: [66, 86] }, mats.rubber, 'bumper_rub_top'));
  parts.push(finalizePartGroup(baseSkirt, mats.cadEdge));

  // SHL-OUTER: Cleanibot C5 sculptural pearl-white curved upper body + side vent pods + diagonal trim
  const outer = createPartGroup('SHL-OUTER', [0, 0, 220]);
  const mainBodyPlan = makeRoundedPlanShape(-252, 276, -216, 216, 66);
  outer.add(engExtrudeXY(mainBodyPlan, 180, 658, mats.silverShell, 'upper_sculpted_body', 10));

  // Subtle tapered shoulder collar transitioning cleanly to the top black visor/lid
  const collarPlan = makeRoundedPlanShape(-248, 272, -210, 210, 64);
  outer.add(engExtrudeXY(collarPlan, 656, 706, mats.silverShell, 'upper_collar_taper', 6));

  // Side matte-black recessed vents & angled exhaust pods (matching upper-side details on C5)
  for (const [sgn, side] of [[1, 'l'], [-1, 'r']]) {
    // Diagonal dark structural rib along rear side
    outer.add(engBox({ x: [-236, -185], y: [sgn * 208, sgn * 220], z: [215, 480] }, mats.matteBlackShell, `side_diag_rib_${side}`));
    // Upper side angled sensor/vent pod
    outer.add(engBox({ x: [-155, -75], y: [sgn * 212, sgn * 224], z: [568, 608] }, mats.matteBlackShell, `side_pod_${side}`));
    outer.add(engCylY(-172, sgn * 214, sgn * 220, 640, 14, 14, mats.darkTrim, 16, `side_grille_${side}`));
  }

  // Rear header framing the rear brush bay
  outer.add(engBox({ x: [-256, -238], y: [-194, 194], z: [680, 748] }, mats.silverShell, 'shell_rear_upper'));
  parts.push(finalizePartGroup(outer, mats.cadEdge));

  // SHL-TOP-LID: Cleanibot C5 rounded matte-black top lid & glossy front visor band
  const topLid = createPartGroup('SHL-TOP-LID', [0, 0, 260]);
  // Glossy black front visor wrapping around front upper rim (Z 652..710)
  const visorPlan = makeRoundedPlanShape(145, 280, -214, 214, 62);
  topLid.add(engExtrudeXY(visorPlan, 654, 710, mats.glossBlackVisor, 'front_gloss_visor', 4));
  // Rounded matte-black top deck lid (Z 708..768)
  const lidBase = makeRoundedPlanShape(-246, 268, -206, 206, 62);
  topLid.add(engExtrudeXY(lidBase, 708, 746, mats.matteBlackShell, 'top_lid_base', 8));
  const lidCrown = makeRoundedPlanShape(-224, 244, -182, 182, 54);
  topLid.add(engExtrudeXY(lidCrown, 742, 770, mats.matteBlackShell, 'top_lid_crown', 8));
  // Recessed dark E-stop pad behind the top arm
  topLid.add(engBox({ x: [-175, -65], y: [-85, 85], z: [766, 774] }, mats.darkTrim, 'top_estop_pad'));
  parts.push(finalizePartGroup(topLid, mats.cadEdge));

  // SHL-DOORS: Side service doors blending smoothly into lower side body
  const doors = createPartGroup('SHL-DOORS', [0, 260, 0]);
  const doorShape = makeRoundedRectShape(-170, 95, 255, 520, 24);
  doors.add(engExtrudeXZ(doorShape, 212, 222, mats.matteBlackShell, 'side_door_l', 3, 3));
  doors.add(engExtrudeXZ(doorShape, -222, -212, mats.matteBlackShell, 'side_door_r', 3, 3));
  parts.push(finalizePartGroup(doors, mats.cadEdge));

  // LGT-ACCENT: Cleanibot C5 glowing cobalt-blue LED light line around the front visor edge
  const accent = createPartGroup('LGT-ACCENT', [160, 0, 120]);
  const ledArc = makeRoundedPlanShape(152, 283, -215, 215, 62);
  accent.add(engExtrudeXY(ledArc, 702, 711, mats.cyanAccent, 'visor_blue_led_strip', 1));
  parts.push(finalizePartGroup(accent, mats.cadEdge));

  return parts;
}
