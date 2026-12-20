import * as THREE from 'three';
import { eng, engBox, engCylZ, engBoltRing, createPartGroup, finalizePartGroup, MM_TO_M } from './coords.js';

export function buildSensors(mats) {
  const parts = [];

  // SEN-TOP: top pod at X -210..-91, Z 1095..1120, with red E-stop, 4G antenna and occupancy sensor
  const senTop = createPartGroup('SEN-TOP', [-40, 0, 180]);
  senTop.add(engBox({ x: [-210, -91], y: [-75, 75], z: [1095, 1108] }, mats.aluDark, 'top_pod_base'));
  senTop.add(engBoltRing([-150, 0, 1108], 'z', 56, 4, 2.5, 2, mats.fastener, 'top_pod_bolts'));
  // Red E-stop mushroom button + yellow bezel (top <= 1120 mm)
  senTop.add(engCylZ(-125, -36, 1108, 1113, 17, 17, mats.cableData, 24, 'estop_collar'));
  senTop.add(engCylZ(-125, -36, 1113, 1120, 18, 15, mats.eStopRed, 24, 'estop_button'));
  // 4G antenna stub (top <= 1120 mm)
  senTop.add(engCylZ(-180, 42, 1108, 1112, 10, 10, mats.brass, 6, 'antenna_sma_nut'));
  senTop.add(engCylZ(-180, 42, 1112, 1120, 6.5, 8.5, mats.capBlack, 16, 'antenna_4g'));
  // Occupancy sensor bezel + lens dome (top <= 1120 mm)
  senTop.add(engCylZ(-130, 32, 1108, 1113, 16, 16, mats.aluFrame, 24, 'occ_bezel'));
  senTop.add(engCylZ(-130, 32, 1113, 1119, 13, 14, mats.shellBody, 24, 'occupancy_sensor'));
  parts.push(finalizePartGroup(senTop, mats.cadEdge));

  // CAM-01 (CAM-V1): Orbbec Gemini 335Le at X 215..289, Y +/-68, Z 1038..1081, tilted -35 deg
  const cam01 = createPartGroup('CAM-01', [110, 0, 140]);
  const camPivot = new THREE.Group();
  camPivot.position.copy(eng(252, 0, 1059.5));
  camPivot.rotation.z = THREE.MathUtils.degToRad(-35);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(36 * MM_TO_M, 26 * MM_TO_M, 124 * MM_TO_M),
    mats.aluDark
  );
  body.name = 'cam01_body';
  camPivot.add(body);

  // Rear mounting yoke
  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(12 * MM_TO_M, 18 * MM_TO_M, 80 * MM_TO_M),
    mats.steel
  );
  bracket.position.x = -22 * MM_TO_M;
  bracket.name = 'cam01_mount_yoke';
  camPivot.add(bracket);

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(4 * MM_TO_M, 22 * MM_TO_M, 116 * MM_TO_M),
    mats.capBlack
  );
  bezel.position.x = 20 * MM_TO_M;
  bezel.name = 'cam01_face';
  camPivot.add(bezel);

  for (const [lz, r] of [[-40, 7.5], [-14, 5.5], [14, 5.5], [40, 7.5]]) {
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(r * MM_TO_M, r * MM_TO_M, 4 * MM_TO_M, 18),
      mats.armAccent
    );
    lens.rotation.z = Math.PI * 0.5;
    lens.position.set(22 * MM_TO_M, 0, lz * MM_TO_M);
    lens.name = `cam01_lens_${lz}`;
    camPivot.add(lens);
  }

  cam01.add(camPivot);
  parts.push(finalizePartGroup(cam01, mats.cadEdge));

  return parts;
}
