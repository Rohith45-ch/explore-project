import { engBox, engCylY, engCylZ, engBoltRing, createPartGroup, finalizePartGroup } from './coords.js';

function buildDriveWheel(id, cxMm, cyMm, mats) {
  const sgn = cyMm > 0 ? 1 : -1;
  const g = createPartGroup(id, [0, sgn * 160, -90]);
  g.add(engBox({ x: [cxMm - 42, cxMm + 42], y: [cyMm - sgn * 34, cyMm + sgn * 12], z: [108, 136] }, mats.aluDark, `${id}_mount`));
  g.add(engCylY(cxMm, cyMm - 22, cyMm + 22, 68, 68, 68, mats.rubber, 36, `${id}_tire`));
  g.add(engCylY(cxMm, cyMm - 23, cyMm + 23, 68, 44, 44, mats.aluDark, 28, `${id}_rim`));
  g.add(engCylY(cxMm, cyMm - 25, cyMm + 25, 68, 26, 26, mats.aluFrame, 24, `${id}_hub_motor`));
  g.add(engBoltRing([cxMm, cyMm + sgn * 25, 68], 'y', 18, 6, 2.5, sgn * 3, mats.fastener, `${id}_bolts`));
  g.add(engCylY(cxMm, cyMm - sgn * 44, cyMm, 68, 12, 12, mats.steel, 16, `${id}_axle`));
  return finalizePartGroup(g, mats.cadEdge);
}

function buildCastor(id, cxMm, cyMm, mats) {
  const g = createPartGroup(id, [cxMm > 0 ? 90 : -90, cyMm > 0 ? 90 : -90, -90]);
  g.add(engBox({ x: [cxMm - 26, cxMm + 26], y: [cyMm - 22, cyMm + 22], z: [56, 68] }, mats.steel, `${id}_plate`));
  g.add(engBoltRing([cxMm, cyMm, 52], 'z', 18, 4, 2, 4, mats.fastener, `${id}_bolts`));
  g.add(engCylZ(cxMm, cyMm, 42, 56, 16, 16, mats.aluDark, 18, `${id}_swivel`));
  g.add(engBox({ x: [cxMm - 12, cxMm + 12], y: [cyMm - 16, cyMm - 10], z: [20, 44] }, mats.steel, `${id}_fork_r`));
  g.add(engBox({ x: [cxMm - 12, cxMm + 12], y: [cyMm + 10, cyMm + 16], z: [20, 44] }, mats.steel, `${id}_fork_l`));
  g.add(engCylY(cxMm, cyMm - 9, cyMm + 9, 22, 22, 22, mats.rubber, 24, `${id}_wheel`));
  g.add(engCylY(cxMm, cyMm - 10, cyMm + 10, 22, 11, 11, mats.aluFrame, 18, `${id}_hub`));
  return finalizePartGroup(g, mats.cadEdge);
}

export function buildMobility(mats) {
  return [
    buildDriveWheel('MOB-DRV-L', -35, 195, mats),
    buildDriveWheel('MOB-DRV-R', -35, -195, mats),
    buildCastor('MOB-CST-FL', 225, 155, mats),
    buildCastor('MOB-CST-FR', 225, -155, mats),
    buildCastor('MOB-CST-RL', -225, 175, mats),
    buildCastor('MOB-CST-RR', -225, -175, mats),
  ];
}
