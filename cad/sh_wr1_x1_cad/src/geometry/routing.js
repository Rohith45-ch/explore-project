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
  const harness = createPartGroup('RTE-HARNESS', [0, 0, 70]);

  // 48V Power bus (red) from low LFP battery to PDU -> motor drivers -> compute
  harness.add(makeTube([[155, 0, 155], [190, 90, 350], [10, 95, 535]], 5, mats.cablePower, 'pwr_bat_to_pdu'));
  harness.add(makeTube([[24, 95, 540], [50, 95, 540]], 4.5, mats.cablePower, 'pwr_pdu_to_mdrv'));
  harness.add(makeTube([[-30, 80, 545], [-30, 70, 650]], 4, mats.cablePower, 'pwr_pdu_to_comp'));

  // Data bus (yellow) compute -> controller -> front LiDAR / chemical display
  harness.add(makeTube([[64, 70, 650], [180, 30, 520], [242, 0, 270]], 3.5, mats.cableData, 'data_comp_to_lidar'));
  harness.add(makeTube([[64, 90, 655], [190, 0, 600], [272, 0, 550]], 3.5, mats.cableData, 'data_comp_to_display'));
  harness.add(makeTube([[20, 40, 650], [80, -60, 600], [105, -95, 542]], 3.5, mats.cableData, 'data_comp_to_ctrl'));

  // 5 Tank suction lines -> 6-port pump manifold -> roof turret riser
  const tankSuction = [
    { x: 30, y: 0, z: 486, px: -155, mat: mats.pipeWater, tag: 'water' },
    { x: -195, y: 108, z: 512, px: -123, mat: mats.pipeNeutral, tag: 'neutral' },
    { x: -195, y: -12, z: 512, px: -91, mat: mats.pipeHocl, tag: 'hocl' },
    { x: -195, y: -94, z: 512, px: -59, mat: mats.pipeAcid, tag: 'acid' },
    { x: -195, y: -145, z: 512, px: -27, mat: mats.pipeFragrance, tag: 'fragrance' },
  ];
  for (const l of tankSuction) {
    harness.add(makeTube([[l.x, l.y, l.z + 18], [l.px, -110, 604]], 3.2, l.mat, `suction_${l.tag}`));
    harness.add(makeTube([[l.px, -110, 604], [-40, -60, 690], [40, -10, 735]], 3.0, l.mat, `riser_${l.tag}`));
  }
  // 6th line: Air purge compressor feed to arm turret riser
  harness.add(makeTube([[5, -110, 604], [18, -50, 690], [40, 15, 735]], 3.0, mats.pipeAirPurge, 'riser_air_purge'));

  // Under-body rinse line from water tank to round scrub brush below dust box
  harness.add(makeTube([[120, 40, 234], [95, 30, 150], [55, 25, 62]], 4.5, mats.pipeWater, 'fluid_water_to_round_brush'));

  // Rear floor wiper vacuum suction hose -> recovery tank -> vacuum blower
  harness.add(makeTube([[-318, 0, 72], [-318, 110, 120], [-305, 110, 232]], 9, mats.cableBlack, 'vac_hose_wiper_to_rec'));
  harness.add(makeTube([[-305, 110, 232], [-260, 95, 420], [-238, 95, 575]], 9, mats.cableBlack, 'vac_hose_rec_to_blower'));

  harness.add(engCylZ(-260, 95, 414, 426, 12, 12, mats.capBlack, 14, 'harness_pclamp_vac'));
  return [finalizePartGroup(harness, mats.cadEdge)];
}
