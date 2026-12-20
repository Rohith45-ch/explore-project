import * as THREE from 'three';
import './viewer/styles.css';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import partsData from './data/parts.json';
import {
  buildRobotAssembly,
  ARM_PRESETS,
  REAR_TOOLS,
} from './geometry/robotAssembly.js';
import { createViewerScene } from './viewer/scene.js';
import { createPartPicker } from './viewer/picking.js';
import { createViewerUI } from './viewer/ui.js';

const appEl = document.getElementById('app');
const viewportEl = document.getElementById('viewport');

const viewerScene = createViewerScene(viewportEl);
const robot = buildRobotAssembly(partsData);
viewerScene.scene.add(robot.root);

let currentJoints = [...ARM_PRESETS['Ready (Front)']];
let currentSprayMode = { key: 'off', label: 'Off', barText: 'Ready • OFF', colorHex: 0x38bdf8, chemKey: null, rateLps: 0 };

// Minimum-jerk smooth trajectory queue: each step eases smoothly from startPose -> endPose
let segmentQueue = [];
let activeSegment = null;
let autoSwapActive = false;
let autoSwapIdx = 0;
let autoSwapTimer = 0;
let currentBrushKey = 'stowed';

let uiRef = null;
const picker = createPartPicker({
  camera: viewerScene.camera,
  domElement: viewerScene.renderer.domElement,
  partMap: robot.partMap,
  getViewStyle: () => (uiRef ? uiRef.getViewStyle() : 'shaded'),
  isTransformDragging: () => viewerScene.transformControls.dragging,
  onSelect: (partId, measuredBboxMm) => {
    viewerScene.setSelectionBox(partId ? robot.partMap[partId] : null);
    if (uiRef) uiRef.updateInfoCard(partId, measuredBboxMm);
  },
});

function setJointsImmediate(angles) {
  segmentQueue = [];
  activeSegment = null;
  currentJoints = [...angles];
  robot.arm.setJoints(currentJoints);
  if (uiRef) uiRef.syncJointUI(currentJoints);
}

function enqueueSmooth(pose, durationSec = null, onArrive = null, holdSec = 0.0) {
  segmentQueue.push({ pose: [...pose], durationSec, onArrive, holdSec });
}

function startNextSegment() {
  if (segmentQueue.length === 0) {
    activeSegment = null;
    return;
  }
  const next = segmentQueue.shift();
  const fromPose = [...currentJoints];
  let maxDelta = 0;
  for (let i = 0; i < 6; i += 1) {
    maxDelta = Math.max(maxDelta, Math.abs(next.pose[i] - fromPose[i]));
  }
  // Auto-compute smooth natural duration from angular distance if not explicitly given
  const durationSec = next.durationSec ?? Math.max(0.45, Math.min(1.45, maxDelta / 120));
  activeSegment = {
    fromPose,
    toPose: next.pose,
    durationSec,
    elapsed: 0,
    holdSec: next.holdSec || 0,
    holdWaited: 0,
    arrived: false,
    onArrive: next.onArrive,
  };
}

function getRearSlotJoints(slotY) {
  // Exact J1 yaw angle aligning wrist vertically above Rear Brush Bay slot (-120, -40, +40, +120)
  const yawOffset = Math.round((slotY / 390) * -17);
  return {
    overhead: [180 + yawOffset, 122, -78, 0, -24, 0],
    hover: [180 + yawOffset, 102, -78, 0, -38, 0],
    pick: [180 + yawOffset, 62, -92, 0, -60, 0],
  };
}

function runBrushChange(brushKey, keepAuto = false) {
  if (!keepAuto) autoSwapActive = false;

  if (brushKey === 'autoswap') {
    autoSwapActive = true;
    autoSwapIdx = 0;
    autoSwapTimer = 0;
    runBrushChange(REAR_TOOLS[0].key, true);
    if (uiRef) {
      uiRef.setStatusDisplay({
        activeBrushKey: 'autoswap',
        footerText: 'AUTO SWAP ON — Smoothly picking, operating, and returning all 4 unique brushes...',
      });
    }
    return;
  }

  segmentQueue = [];
  activeSegment = null;
  const activeId = robot.getActiveToolId();
  const activeSpec = REAR_TOOLS.find((t) => t.id === activeId);

  // 1. If currently holding a different tool, smoothly return & unlatch it in its rear slot first
  if (activeSpec && activeSpec.key !== brushKey) {
    const prevSlot = getRearSlotJoints(activeSpec.slotY);
    enqueueSmooth([0, 118, -92, 0, -18, 0], 0.55, () => {
      if (uiRef) uiRef.setStatusDisplay({ armText: `RETURNING: Lifting ${activeSpec.name} clear...` });
    });
    enqueueSmooth(prevSlot.overhead, 1.05);
    enqueueSmooth(prevSlot.hover, 0.45);
    enqueueSmooth(prevSlot.pick, 0.55, () => {
      robot.mountToolToArm(null);
      if (uiRef) uiRef.setStatusDisplay({ armText: `DOCKED: ${activeSpec.name} placed back in Rear Rack` });
    }, 0.2);
    enqueueSmooth(prevSlot.hover, 0.52);
  }

  if (brushKey === 'stowed') {
    currentBrushKey = 'stowed';
    enqueueSmooth([0, 118, -96, 0, -18, 0], 1.05);
    enqueueSmooth(ARM_PRESETS['Ready (Front)'], 0.5, () => {
      if (uiRef) {
        uiRef.setStatusDisplay({
          armText: 'BRUSH RACK: Stowed (4 Unique Brushes Sanitized)',
          footerText: 'ARM STOWED — All 4 brushes sanitized inside Rear Rack.',
          activeBrushKey: 'stowed',
        });
      }
    });
    startNextSegment();
    return;
  }

  const nextTool = REAR_TOOLS.find((t) => t.key === brushKey);
  if (!nextTool) return;

  currentBrushKey = brushKey;
  if (activeSpec && activeSpec.key === brushKey) {
    enqueueSmooth(nextTool.frontPose, 0.65);
    startNextSegment();
    return;
  }

  // 2. Smooth 7-stage pickup from front -> overhead -> rear hover -> vertical plunge -> lock -> lift -> front work pose
  const nextSlot = getRearSlotJoints(nextTool.slotY);
  if (!activeSpec) {
    enqueueSmooth([0, 118, -92, 0, -18, 0], 0.45, () => {
      if (uiRef) uiRef.setStatusDisplay({ armText: `SWAPPING: Gliding to Rear Rack for ${nextTool.name}...` });
    });
    enqueueSmooth(nextSlot.overhead, 1.15);
  } else {
    enqueueSmooth(nextSlot.overhead, 0.55);
  }
  enqueueSmooth(nextSlot.hover, 0.48);
  enqueueSmooth(nextSlot.pick, 0.58, () => {
    robot.mountToolToArm(nextTool.id);
    if (uiRef) uiRef.setStatusDisplay({ armText: `LOCKING: ${nextTool.name} engaged on wrist coupler` });
  }, 0.25);
  enqueueSmooth(nextSlot.hover, 0.58, () => {
    if (uiRef) uiRef.setStatusDisplay({ armText: `EXTRACTING: Lifting ${nextTool.name} clear of rack...` });
  });
  enqueueSmooth(nextSlot.overhead, 0.45);
  enqueueSmooth([0, 118, -92, 0, -18, 0], 1.15);
  enqueueSmooth(nextTool.frontPose, 0.65, () => {
    // Automatically select recommended chemical if a spray is already active
    if (currentSprayMode.key !== 'off' && nextTool.recommendedSpray) {
      runSprayChange(nextTool.recommendedSpray);
      if (uiRef) uiRef.setStatusDisplay({ activeSprayKey: nextTool.recommendedSpray });
    }
    if (uiRef) {
      uiRef.setStatusDisplay({
        armText: `ACTIVE TOOL: ${nextTool.name} (Paired: ${nextTool.recommendedSpray.toUpperCase()})`,
        footerText: `READY — ${nextTool.name} picked smoothly from back rack. Select spray or click Tasks to clean!`,
      });
    }
  });
  startNextSegment();
}

function runSprayChange(sprayKey) {
  const modes = uiRef ? uiRef.SPRAY_MODES : [];
  const mode = modes.find((m) => m.key === sprayKey) || { key: 'off', label: 'Off', barText: 'Ready • OFF', colorHex: 0x38bdf8, chemKey: null, rateLps: 0 };
  currentSprayMode = mode;

  if (mode.key === 'off') {
    robot.arm.setSprayEffect(false);
    if (uiRef) {
      uiRef.setStatusDisplay({
        sprayText: 'Ready • OFF',
        footerText: 'SPRAY OFF',
      });
    }
    return;
  }

  // Move arm forward smoothly if stowed so spray nozzle presents forward
  if (currentBrushKey === 'stowed' && segmentQueue.length === 0 && !activeSegment) {
    enqueueSmooth(ARM_PRESETS['Operating Front'], 0.65);
    startNextSegment();
  }

  const remaining = robot.tankLevels[mode.chemKey] ?? 0;
  robot.arm.setSprayEffect(remaining > 0.02, mode);
  if (uiRef) {
    uiRef.setStatusDisplay({
      sprayText: remaining > 0.02 ? `${mode.label} • ${mode.barText}` : `EMPTY: ${mode.label}`,
      footerText: `SPRAYING ${mode.label.toUpperCase()} (${mode.barText}) — Watch 3D sight-glass gauges drop live!`,
    });
  }
}

function runSmartMode(taskKey) {
  if (taskKey === 'toilet') {
    runBrushChange('toilet');
    runSprayChange('acid');
    if (uiRef) uiRef.setStatusDisplay({ activeBrushKey: 'toilet', activeSprayKey: 'acid', floorOn: false, vacOn: false });
  } else if (taskKey === 'floor') {
    runBrushChange('mop');
    runSprayChange('neutral');
    if (uiRef) uiRef.setStatusDisplay({ activeBrushKey: 'mop', activeSprayKey: 'neutral', floorOn: true, vacOn: true });
  } else if (taskKey === 'mirror') {
    runBrushChange('squeegee');
    runSprayChange('neutral');
    if (uiRef) uiRef.setStatusDisplay({ activeBrushKey: 'squeegee', activeSprayKey: 'neutral', floorOn: false, vacOn: false });
  } else if (taskKey === 'fresh') {
    runBrushChange('sponge');
    runSprayChange('fragrance');
    if (uiRef) uiRef.setStatusDisplay({ activeBrushKey: 'sponge', activeSprayKey: 'fragrance', floorOn: false, vacOn: false });
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadGlb() {
  const exporter = new GLTFExporter();
  exporter.parse(
    robot.root,
    (result) => downloadBlob(new Blob([result], { type: 'model/gltf-binary' }), 'SANIBOT_X1_CAD.glb'),
    (err) => console.error('GLB export error:', err),
    { binary: true }
  );
}

function downloadStl() {
  const clone = robot.root.clone(true);
  clone.scale.set(1000, 1000, 1000);
  clone.updateMatrixWorld(true);
  const exporter = new STLExporter();
  const stlBuffer = exporter.parse(clone, { binary: true });
  downloadBlob(new Blob([stlBuffer], { type: 'application/octet-stream' }), 'SANIBOT_X1_CAD_mm.stl');
}

function downloadDxf() {
  const lines = ['0', 'SECTION', '2', 'ENTITIES'];
  for (const [id, g] of Object.entries(robot.partMap)) {
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g);
    if (b.isEmpty()) continue;
    const x0 = (b.min.x * 1000).toFixed(2);
    const x1 = (b.max.x * 1000).toFixed(2);
    const y0 = (-b.max.z * 1000).toFixed(2);
    const y1 = (-b.min.z * 1000).toFixed(2);
    const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
    for (let i = 0; i < 4; i += 1) {
      lines.push('0', 'LINE', '8', id, '10', pts[i][0], '20', pts[i][1], '11', pts[i + 1][0], '21', pts[i + 1][1]);
    }
  }
  lines.push('0', 'ENDSEC', '0', 'EOF');
  downloadBlob(new Blob([lines.join('\n')], { type: 'application/dxf' }), 'SANIBOT_X1_LAYOUT.dxf');
}

uiRef = createViewerUI({
  appEl,
  partsData,
  robot,
  viewerScene,
  picker,
  onDownloadGlb: downloadGlb,
  onDownloadStl: downloadStl,
  onDownloadDxf: downloadDxf,
  onSelectBrushAction: runBrushChange,
  onSelectSprayAction: runSprayChange,
  onSmartMode: runSmartMode,
  onSetJointsImmediate: setJointsImmediate,
  getCurrentJoints: () => currentJoints,
});

window.__SH_WR1_X1__ = {
  getJoints: () => [...currentJoints],
  getToolTipMm: () => robot.arm.getToolTipEngMm(),
  getSelectedPart: () => picker.getSelectedId(),
  selectPart: (id) => picker.selectPart(id),
  partCount: Object.keys(robot.partMap).length,
};

window.addEventListener('resize', () => viewerScene.resize());

let lastTime = performance.now();
let displayTickAccum = 0;

function quinticEase(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function renderLoop(now) {
  requestAnimationFrame(renderLoop);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now * 0.001;

  // Smooth minimum-jerk S-curve joint motion
  if (activeSegment) {
    if (!activeSegment.arrived) {
      activeSegment.elapsed += dt;
      const u = Math.min(1, activeSegment.elapsed / activeSegment.durationSec);
      const s = quinticEase(u);
      for (let i = 0; i < 6; i += 1) {
        currentJoints[i] = activeSegment.fromPose[i] + (activeSegment.toPose[i] - activeSegment.fromPose[i]) * s;
      }
      robot.arm.setJoints(currentJoints);
      uiRef.syncJointUI(currentJoints);
      if (u >= 1) {
        activeSegment.arrived = true;
        currentJoints = [...activeSegment.toPose];
        robot.arm.setJoints(currentJoints);
        if (activeSegment.onArrive) activeSegment.onArrive();
      }
    } else {
      activeSegment.holdWaited += dt;
      if (activeSegment.holdWaited >= activeSegment.holdSec) {
        startNextSegment();
      }
    }
  }

  // Auto-Swap timer cycling smoothly through all 4 brushes
  if (autoSwapActive && !activeSegment && segmentQueue.length === 0) {
    autoSwapTimer += dt;
    if (autoSwapTimer >= 1.5) {
      autoSwapTimer = 0;
      autoSwapIdx = (autoSwapIdx + 1) % REAR_TOOLS.length;
      runBrushChange(REAR_TOOLS[autoSwapIdx].key, true);
    }
  }

  // Live Spray consumption + realistic 3D sight-glass gauge updates
  if (currentSprayMode.key !== 'off' && currentSprayMode.chemKey) {
    const key = currentSprayMode.chemKey;
    const prev = robot.tankLevels[key] ?? 0;
    if (prev > 0.01) {
      const next = Math.max(0, prev - currentSprayMode.rateLps * dt);
      robot.setTankValues({ [key]: next });
      displayTickAccum += dt;
      if (displayTickAccum >= 0.15) {
        displayTickAccum = 0;
        uiRef.syncChemicalHUD();
      }
      if (next <= 0.01) {
        robot.arm.setSprayEffect(false);
        uiRef.setStatusDisplay({ sprayText: `EMPTY: ${currentSprayMode.label}` });
      }
    }
  }

  robot.animateSubsystems(dt, timeSec);
  uiRef.updateExploreOverlay(dt);
  viewerScene.updateSelectionBox();
  viewerScene.controls.update();
  viewerScene.renderer.render(viewerScene.scene, viewerScene.camera);
}
requestAnimationFrame(renderLoop);
