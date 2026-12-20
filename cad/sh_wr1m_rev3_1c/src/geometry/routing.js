import * as THREE from 'three';
import { eng, engCylZ, createPartGroup, finalizePartGroup, MM_TO_M } from './coords.js';

function makeTube(pointsMm, radiusMm, mat, name) {
  const curve = new THREE.CatmullRomCurve3(pointsMm.map(([x, y, z]) => eng(x, y, z)));
  const geom = new THREE.TubeGeometry(curve, Math.max(12, pointsMm.length * 6), radiusMm * MM_TO_M, 10, false);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = name;
  mesh.userData.noEdge = true;
  return mesh;
}

export function buildRouting(mats) {
  const parts = [];

  const pwr = createPartGroup('RTE-PWR', [-80, 0, 40]);
  pwr.add(makeTube([[-75, 0, 214], [-80, 48, 255], [-160, 48, 280], [-180, 0, 595]], 5, mats.cablePower, 'pwr_bat_to_pdu'));
  pwr.add(makeTube([[-150, 0, 595], [-110, 0, 250], [-60, 0, 132]], 4.5, mats.cablePower, 'pwr_pdu_to_mdrv'));
  pwr.add(makeTube([[-160, -40, 626], [-10, -40, 640], [10, -40, 900], [95, -20, 910]], 4, mats.cablePower, 'pwr_pdu_to_arm'));
  pwr.add(engCylZ(-160, 48, 274, 286, 8, 8, mats.capBlack, 12, 'pwr_pclamp_1'));
  parts.push(finalizePartGroup(pwr, mats.cadEdge));

  const data = createPartGroup('RTE-DATA', [-60, 60, 100]);
  data.add(makeTube([[-120, 60, 732], [-10, 40, 750], [20, 40, 1050], [215, 30, 1060]], 3.2, mats.cableData, 'data_orin_to_cam01'));
  data.add(makeTube([[-180, 0, 812], [-160, 35, 960], [-180, 42, 1105]], 2.8, mats.cableData, 'data_4g_to_top'));
  data.add(makeTube([[-120, -60, 708], [-120, -60, 620], [-60, -30, 132]], 3, mats.cableData, 'data_stm32_to_mdrv'));
  data.add(engCylZ(20, 40, 1044, 1056, 6, 6, mats.capBlack, 12, 'data_pclamp_1'));
  parts.push(finalizePartGroup(data, mats.cadEdge));

  const cw = createPartGroup('RTE-CW', [40, 0, -40]);
  cw.add(makeTube([[38, 110, 298], [120, 110, 220], [286, 0, 62]], 4, mats.tubeCW, 'cw_to_spray'));
  parts.push(finalizePartGroup(cw, mats.cadEdge));

  const t1 = createPartGroup('RTE-T1', [20, 120, 60]);
  t1.add(makeTube([[45, 75, 252], [20, 75, 515], [-55, 75, 542]], 3.5, mats.tubeT1, 't1_to_pmp'));
  parts.push(finalizePartGroup(t1, mats.cadEdge));

  const t3 = createPartGroup('RTE-T3', [20, 140, 80]);
  t3.add(makeTube([[45, 138, 438], [20, 138, 520], [-55, 138, 542]], 3.5, mats.tubeT3, 't3_acid_left_only'));
  parts.push(finalizePartGroup(t3, mats.cadEdge));

  const t2 = createPartGroup('RTE-T2', [20, -120, 60]);
  t2.add(makeTube([[45, -75, 252], [20, -75, 515], [-55, -75, 542]], 3.5, mats.tubeT2, 't2_hocl_right_only'));
  parts.push(finalizePartGroup(t2, mats.cadEdge));

  const t4 = createPartGroup('RTE-T4', [20, -140, 80]);
  t4.add(makeTube([[45, -138, 465], [20, -138, 520], [-55, -138, 542]], 3.5, mats.tubeT4, 't4_right_only'));
  parts.push(finalizePartGroup(t4, mats.cadEdge));

  return parts;
}
