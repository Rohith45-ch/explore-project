import './viewer/styles.css';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import partsData from './data/parts.json';
import { buildRobotAssembly, ARM_PRESETS } from './geometry/robotAssembly.js';
import { createViewerScene } from './viewer/scene.js';
import { createPartPicker } from './viewer/picking.js';
import { createViewerUI } from './viewer/ui.js';

const appEl = document.getElementById('app');
const viewportEl = document.getElementById('viewport');

const viewerScene = createViewerScene(viewportEl);
const robot = buildRobotAssembly(partsData);
viewerScene.scene.add(robot.root);

let currentJoints = [...ARM_PRESETS.stowed];
let targetJoints = [...ARM_PRESETS.stowed];
let poseTransitionActive = false;

let uiRef = null;
const picker = createPartPicker({
  camera: viewerScene.camera,
  domElement: viewerScene.renderer.domElement,
  partMap: robot.partMap,
  getCoverOpacity: () => (uiRef ? uiRef.getCoverOpacity() : 100),
  onSelect: (partId, measuredBboxMm) => {
    viewerScene.setSelectionBox(partId ? robot.partMap[partId] : null);
    if (uiRef) uiRef.updateInfoCard(partId, measuredBboxMm);
  },
});

function setJointsImmediate(angles) {
  poseTransitionActive = false;
  currentJoints = [...angles];
  targetJoints = [...angles];
  robot.arm.setJoints(currentJoints);
  if (uiRef) uiRef.syncJointUI(currentJoints);
}

function animateToPose(pose) {
  targetJoints = [...pose];
  poseTransitionActive = true;
}

function downloadGlb() {
  const exporter = new GLTFExporter();
  exporter.parse(
    robot.root,
    (result) => {
      const blob = new Blob([result], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'SH-WR1M_robot.glb';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    (err) => console.error('GLB export error:', err),
    { binary: true }
  );
}

function downloadStl() {
  // Export millimeter-scale CAD STL matching engineering units
  const clone = robot.root.clone(true);
  clone.scale.set(1000, 1000, 1000);
  clone.updateMatrixWorld(true);
  const exporter = new STLExporter();
  const stlBuffer = exporter.parse(clone, { binary: true });
  const blob = new Blob([stlBuffer], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'SH-WR1M_robot_mm.stl';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

uiRef = createViewerUI({
  appEl,
  partsData,
  robot,
  viewerScene,
  picker,
  onDownloadGlb: downloadGlb,
  onDownloadStl: downloadStl,
  onAnimateToPose: animateToPose,
  onSetJointsImmediate: setJointsImmediate,
  getCurrentJoints: () => currentJoints,
});

window.__SH_WR1M__ = {
  getJoints: () => [...currentJoints],
  getToolTipMm: () => robot.arm.getToolTipEngMm(),
  getSelectedPart: () => picker.getSelectedId(),
  selectPart: (id) => picker.selectPart(id),
  partCount: Object.keys(robot.partMap).length,
};

window.addEventListener('resize', () => viewerScene.resize());

let lastTime = performance.now();
function renderLoop(now) {
  requestAnimationFrame(renderLoop);
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (poseTransitionActive) {
    const rate = 1 - Math.exp(-12 * dt);
    let maxDiff = 0;
    for (let i = 0; i < 6; i += 1) {
      const diff = targetJoints[i] - currentJoints[i];
      currentJoints[i] += diff * rate;
      maxDiff = Math.max(maxDiff, Math.abs(diff));
    }
    if (maxDiff < 0.15) {
      currentJoints = [...targetJoints];
      poseTransitionActive = false;
    }
    robot.arm.setJoints(currentJoints);
    uiRef.syncJointUI(currentJoints);
  }

  viewerScene.updateSelectionBox();
  viewerScene.controls.update();
  viewerScene.renderer.render(viewerScene.scene, viewerScene.camera);
}
requestAnimationFrame(renderLoop);
