import * as THREE from 'three';
import { eng, engBox, engCylZ, engBoltRing, createPartGroup, finalizePartGroup, MM_TO_M } from './coords.js';

function buildPod(id, cxMm, cyMm, headMat, mats) {
  const pod = createPartGroup(id, [40, -110, 60]);
  const wallGeom = new THREE.CylinderGeometry(45 * MM_TO_M, 45 * MM_TO_M, 102 * MM_TO_M, 32, 1, true);
  const wall = new THREE.Mesh(wallGeom, mats.aluDark);
  wall.position.copy(eng(cxMm, cyMm, 563));
  wall.name = `${id}_cup_wall`;
  pod.add(wall);

  pod.add(engCylZ(cxMm, cyMm, 512, 522, 46, 46, mats.aluFrame, 32, `${id}_base_flange`));
  pod.add(engBoltRing([cxMm, cyMm, 522], 'z', 41, 4, 2, 3, mats.fastener, `${id}_base_bolts`));
  pod.add(engCylZ(cxMm, cyMm, 606, 614, 46, 44, mats.steel, 32, `${id}_collar_rim`));

  // Parked tool head as a coloured disc in the pod mouth (toggleable)
  const parkedHead = engCylZ(cxMm, cyMm, 594, 612, 38, 38, headMat, 28, `${id}_parked_tool`);
  parkedHead.userData.isPodTool = true;
  parkedHead.userData.podId = id;
  const hub = engCylZ(cxMm, cyMm, 608, 614, 14, 14, mats.aluFrame, 6, `${id}_parked_hub`);
  hub.userData.isPodTool = true;
  hub.userData.podId = id;
  pod.add(parkedHead, hub);

  return finalizePartGroup(pod, mats.cadEdge);
}

export function buildPods(mats) {
  const parts = [];

  const tray = createPartGroup('POD-TRAY', [60, -110, 30]);
  tray.add(engBox({ x: [115, 302], y: [-200, -12], z: [495, 507] }, mats.aluFrame, 'pod_tray_plate'));
  tray.add(engBox({ x: [115, 302], y: [-200, -194], z: [507, 512] }, mats.aluDark, 'pod_tray_lip_r'));
  tray.add(engBox({ x: [115, 302], y: [-18, -12], z: [507, 512] }, mats.aluDark, 'pod_tray_lip_l'));
  tray.add(engBox({ x: [296, 302], y: [-194, -18], z: [507, 512] }, mats.aluDark, 'pod_tray_lip_f'));
  parts.push(finalizePartGroup(tray, mats.cadEdge));

  parts.push(buildPod('POD-1', 165, -150, mats.toolBlue, mats));
  parts.push(buildPod('POD-2', 255, -150, mats.toolRed, mats));
  parts.push(buildPod('POD-3', 210, -60, mats.toolGreen, mats));

  return parts;
}
