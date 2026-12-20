import { engBox, engCylY, engCylZ, engBoltRing, createPartGroup, finalizePartGroup } from './coords.js';

function buildSwervePod(id, cxMm, cyMm, mats) {
  const group = createPartGroup(id, [0, cyMm > 0 ? 110 : -110, -80]);
  // Mounting flange + bolt ring + slewing bearing + steer motor cap
  group.add(engBox({ x: [cxMm - 58, cxMm + 58], y: [cyMm - 58, cyMm + 58], z: [155, 167] }, mats.aluDark, 'top_plate'));
  group.add(engBoltRing([cxMm, cyMm, 167], 'z', 48, 8, 3, 4, mats.fastener, 'top_bolts'));
  group.add(engCylZ(cxMm, cyMm, 128, 155, 50, 50, mats.steel, 28, 'slewing_bearing'));
  group.add(engCylZ(cxMm, cyMm, 114, 128, 46, 46, mats.aluDark, 28, 'steer_ring'));

  // Fork yoke
  group.add(engBox({ x: [cxMm - 20, cxMm + 20], y: [cyMm - 42, cyMm - 28], z: [46, 114] }, mats.aluFrame, 'fork_r'));
  group.add(engBox({ x: [cxMm - 20, cxMm + 20], y: [cyMm + 28, cyMm + 42], z: [46, 114] }, mats.aluFrame, 'fork_l'));
  group.add(engBox({ x: [cxMm - 22, cxMm + 22], y: [cyMm - 42, cyMm + 42], z: [104, 114] }, mats.aluFrame, 'fork_crown'));

  // Drive wheel: radius 52 mm (Z 0..104), tire + rim + hub motor + bolt circle
  group.add(engCylY(cxMm, cyMm - 22, cyMm + 22, 52, 52, 52, mats.rubberBumper, 36, 'wheel_tire'));
  group.add(engCylY(cxMm, cyMm - 23, cyMm + 23, 52, 34, 34, mats.aluDark, 28, 'wheel_rim'));
  group.add(engCylY(cxMm, cyMm - 25, cyMm + 25, 52, 20, 20, mats.aluFrame, 24, 'wheel_hub_motor'));
  group.add(engBoltRing([cxMm, cyMm + 25, 52], 'y', 14, 6, 2.2, 3, mats.fastener, 'hub_bolts_l'));
  group.add(engBoltRing([cxMm, cyMm - 28, 52], 'y', 14, 6, 2.2, 3, mats.fastener, 'hub_bolts_r'));
  // Axle shaft
  group.add(engCylY(cxMm, cyMm - 46, cyMm + 46, 52, 8, 8, mats.steel, 16, 'wheel_axle'));

  return finalizePartGroup(group, mats.cadEdge);
}

function buildCastor(id, x0Mm, x1Mm, y0Mm, y1Mm, mats) {
  const cxMm = (x0Mm + x1Mm) * 0.5;
  const cyMm = (y0Mm + y1Mm) * 0.5;
  const group = createPartGroup(id, [cxMm > 0 ? 70 : -70, cyMm > 0 ? 70 : -70, -70]);
  group.add(engBox({ x: [x0Mm, x1Mm], y: [y0Mm, y1Mm], z: [67, 75] }, mats.steel, 'castor_plate'));
  group.add(engBoltRing([cxMm, cyMm, 63], 'z', 22, 4, 2.5, 4, mats.fastener, 'plate_bolts'));
  group.add(engCylZ(cxMm, cyMm, 52, 67, 19, 19, mats.aluDark, 20, 'swivel_race'));
  group.add(engBox({ x: [cxMm - 14, cxMm + 14], y: [cyMm - 18, cyMm - 12], z: [22, 54] }, mats.steel, 'castor_fork_r'));
  group.add(engBox({ x: [cxMm - 14, cxMm + 14], y: [cyMm + 12, cyMm + 18], z: [22, 54] }, mats.steel, 'castor_fork_l'));
  group.add(engCylY(cxMm, cyMm - 10, cyMm + 10, 26, 26, 26, mats.rubberPad, 28, 'castor_wheel'));
  group.add(engCylY(cxMm, cyMm - 11, cyMm + 11, 26, 13, 13, mats.aluFrame, 20, 'castor_hub'));
  group.add(engCylY(cxMm, cyMm - 20, cyMm + 20, 26, 4.5, 4.5, mats.steel, 12, 'castor_axle'));
  return finalizePartGroup(group, mats.cadEdge);
}

export function buildMobility(mats) {
  return [
    buildSwervePod('MOB-SWL', -35, 135, mats),
    buildSwervePod('MOB-SWR', -35, -135, mats),
    buildCastor('MOB-CST-FL', 237, 302, 128, 182, mats),
    buildCastor('MOB-CST-FR', 237, 302, -182, -128, mats),
    buildCastor('MOB-CST-RL', -313, -248, 128, 182, mats),
    buildCastor('MOB-CST-RR', -313, -248, -182, -128, mats),
  ];
}
