import { engBox, engCylZ, engBoltRing, createPartGroup, finalizePartGroup } from './coords.js';

export function buildChassis(mats) {
  const parts = [];

  // STR-FRAME: Structural aluminum spaceframe elevated cleanly above the bottom dust-box & round-scrub zone
  const frame = createPartGroup('STR-FRAME', [0, 0, -180]);

  // Perimeter lower rails surrounding the under-body scrub & dust box (Z 82..106)
  frame.add(engBox({ x: [-258, -125], y: [-210, 210], z: [82, 102] }, mats.aluFrame, 'belly_rear'));
  frame.add(engBox({ x: [155, 278], y: [95, 210], z: [82, 102] }, mats.aluFrame, 'belly_front_l'));
  frame.add(engBox({ x: [155, 278], y: [-210, -95], z: [82, 102] }, mats.aluFrame, 'belly_front_r'));
  frame.add(engBox({ x: [-125, 155], y: [148, 210], z: [82, 102] }, mats.aluFrame, 'belly_side_l'));
  frame.add(engBox({ x: [-125, 155], y: [-210, -148], z: [82, 102] }, mats.aluFrame, 'belly_side_r'));

  // Structural floor deck directly above the fixed dust collector box (Z 162..174)
  frame.add(engBox({ x: [-248, 260], y: [-198, 198], z: [162, 174] }, mats.aluDark, 'mid_deck_above_dustbox'));

  // Upper perimeter rails (Z 738..762)
  frame.add(engBox({ x: [-255, 268], y: [190, 210], z: [738, 762] }, mats.aluDark, 'rail_top_l'));
  frame.add(engBox({ x: [-255, 268], y: [-210, -190], z: [738, 762] }, mats.aluDark, 'rail_top_r'));
  frame.add(engBox({ x: [-255, -236], y: [-190, 190], z: [738, 762] }, mats.aluDark, 'rail_top_rear'));
  frame.add(engBox({ x: [248, 268], y: [-190, 190], z: [738, 762] }, mats.aluDark, 'rail_top_front'));

  // Vertical columns + corner gussets
  for (const [sx, sy, tag] of [
    [-253, -208, 'rr'],
    [-253, 190, 'rl'],
    [248, -208, 'fr'],
    [248, 190, 'fl'],
    [-12, -208, 'mr'],
    [-12, 190, 'ml'],
  ]) {
    frame.add(engBox({ x: [sx, sx + 18], y: [sy, sy + 18], z: [102, 738] }, mats.aluFrame, `col_${tag}`));
    frame.add(engBox({ x: [sx - 2, sx + 20], y: [sy - 2, sy + 20], z: [162, 178] }, mats.steel, `gusset_b_${tag}`));
    frame.add(engBox({ x: [sx - 2, sx + 20], y: [sy - 2, sy + 20], z: [722, 738] }, mats.steel, `gusset_t_${tag}`));
  }

  // Front-top arm pedestal bridge (X 15..165, Z 738..770)
  frame.add(engBox({ x: [15, 165], y: [-190, 190], z: [738, 770] }, mats.steel, 'arm_bridge_deck'));
  frame.add(engBoltRing([85, 0, 770], 'z', 56, 8, 3, 5, mats.fastener, 'arm_bridge_bolts'));

  // Rear bulkhead supporting rear brush bay & recovery tank
  frame.add(engBox({ x: [-256, -244], y: [-176, 176], z: [82, 680] }, mats.aluDark, 'rear_bay_bulkhead'));
  parts.push(finalizePartGroup(frame, mats.cadEdge));

  // STR-SHELF: Tank drip tray & upper electronics shelf (X -234..225)
  const shelf = createPartGroup('STR-SHELF', [0, 0, 120]);
  shelf.add(engBox({ x: [-234, 225], y: [-185, 185], z: [222, 232] }, mats.aluDark, 'tank_base_tray'));
  shelf.add(engBox({ x: [-234, 225], y: [-182, 182], z: [516, 528] }, mats.aluFrame, 'electronics_deck_shelf'));
  shelf.add(engBox({ x: [-8, 6], y: [-178, 178], z: [232, 516] }, mats.aluDark, 'tank_baffle_wall'));
  parts.push(finalizePartGroup(shelf, mats.cadEdge));

  return parts;
}
