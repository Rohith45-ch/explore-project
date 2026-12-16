import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import DB from '../../../REV3_COMPONENT_DATABASE.json';
import { buildCompleteRobot } from '../models/robotBuilder.js';
import { MM } from '../models/helpers.js';
import { createEngineeringOverlays } from '../sim/overlays.js';
import {
  OPERATION_MODES,
  TANK_SPECS,
  JOINT_LIMITS,
  EXTENDED_ARM_POSES,
  createSimulationState,
  enforceSafetyInterlocks,
  applyOperationMode,
  stepTimelinePhase,
} from '../sim/simulationEngine.js';

// -----------------------------------------------------------------------------
// Component Lookup & 9-Category Engineering Organization
// -----------------------------------------------------------------------------
const compById = {};
DB.components.forEach((c) => {
  compById[c.id] = c;
});

const ENGINEERING_GROUPS = [
  {
    key: '1. Robotic Arm Assembly',
    match: (c) => c.subsystem === 'Robotic Arm (V2)' && c.id !== 'ARM-CAM' && c.id !== 'ARM-SHT',
  },
  {
    key: '2. Camera & Perception System',
    match: (c) => ['CAM-V1', 'ARM-CAM', 'ARM-SHT', 'SEN-TOP'].includes(c.id),
  },
  {
    key: '3. Main Structural Frame',
    match: (c) => c.subsystem === 'Structure & Chassis',
  },
  {
    key: '4. Electronics & Computing',
    match: (c) => ['ELC-B2-ENC', 'ELC-ORIN', 'ELC-STM32', 'ELC-4G', 'RTE-DATA'].includes(c.id),
  },
  {
    key: '5. Chemical Storage & Fluidics',
    match: (c) =>
      c.subsystem === 'Chemical System' ||
      c.subsystem === 'Cleaning Pods' ||
      ['RTE-CHEM-L', 'RTE-CHEM-R'].includes(c.id),
  },
  {
    key: '6. Battery & Power Distribution',
    match: (c) => c.subsystem === 'Lower Power & Battery' || ['ELC-PWR', 'ELC-DCDC', 'RTE-POWER'].includes(c.id),
  },
  {
    key: '7. Floor-Cleaning Assembly',
    match: (c) => c.subsystem === 'Floor Scrubber (V1)',
  },
  {
    key: '8. Drive & Steering System',
    match: (c) => c.subsystem === 'Mobility System',
  },
  {
    key: '9. Wastewater Recovery System',
    match: (c) => c.subsystem === 'Wastewater Recovery',
  },
];

const state = createSimulationState(DB);

// -----------------------------------------------------------------------------
// Three.js Scene, Studio IBL Lighting, Cameras & Floor Stage
// -----------------------------------------------------------------------------
const viewportEl = document.getElementById('viewport');
const tooltipEl = document.getElementById('hover-tooltip');
const isoBannerEl = document.getElementById('isolation-banner');
const isoBannerTxtEl = document.getElementById('isolation-banner-text');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d17);
scene.fog = new THREE.FogExp2(0x080d17, 0.045);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.localClippingEnabled = true;
viewportEl.appendChild(renderer.domElement);

// Studio PBR Environment Reflections (100% procedural/offline)
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;

const perspCam = new THREE.PerspectiveCamera(40, 1, 0.02, 30);
const orthoCam = new THREE.OrthographicCamera(-0.8, 0.8, 0.8, -0.8, 0.02, 30);
let activeCamera = perspCam;

const controls = new OrbitControls(activeCamera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.22;
controls.maxDistance = 8.5;
controls.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};

// Industrial Laboratory Floor Stage (8 m x 8 m with 100 mm & 500 mm engineering scale grid)
const floorStage = new THREE.Mesh(
  new THREE.CircleGeometry(4.5, 64),
  new THREE.MeshStandardMaterial({
    color: 0x0c1322,
    roughness: 0.72,
    metalness: 0.18,
    envMapIntensity: 0.6,
  })
);
floorStage.rotation.x = -Math.PI / 2;
floorStage.position.y = -0.0015;
floorStage.receiveShadow = true;
scene.add(floorStage);

const fineGrid = new THREE.GridHelper(8.0, 80, 0x1e293b, 0x131d31); // 100 mm minor cells
fineGrid.position.y = 0.0;
scene.add(fineGrid);

const majorGrid = new THREE.GridHelper(8.0, 16, 0x334155, 0x233148); // 500 mm major scale
majorGrid.position.y = 0.0005;
scene.add(majorGrid);

// Studio 3-Point + Underside Inspection Lighting
scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.65));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
keyLight.position.set(2.2, 3.2, 1.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.4;
keyLight.shadow.camera.far = 10;
keyLight.shadow.bias = -0.0004;
const sd = 2.2;
keyLight.shadow.camera.left = -sd;
keyLight.shadow.camera.right = sd;
keyLight.shadow.camera.top = sd;
keyLight.shadow.camera.bottom = -sd;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
fillLight.position.set(-2.0, 1.5, -1.6);
scene.add(fillLight);

const underLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
underLight.position.set(0.3, -1.5, 0.4);
scene.add(underLight);

// -----------------------------------------------------------------------------
// Build Robot & Engineering Overlays
// -----------------------------------------------------------------------------
const robot = buildCompleteRobot();
scene.add(robot.root);
const overlays = createEngineeringOverlays(scene, robot);

// Section Cut Plane
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.6);
const cutIndicator = new THREE.Mesh(
  new THREE.PlaneGeometry(0.86, 0.86),
  new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
const cutBorder = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.43, -0.43, 0),
    new THREE.Vector3(0.43, -0.43, 0),
    new THREE.Vector3(0.43, 0.43, 0),
    new THREE.Vector3(-0.43, 0.43, 0),
  ]),
  new THREE.LineBasicMaterial({ color: 0x38bdf8 })
);
cutIndicator.add(cutBorder);
cutIndicator.visible = false;
robot.root.add(cutIndicator);

// -----------------------------------------------------------------------------
// Smooth Camera Transitions & Presets
// -----------------------------------------------------------------------------
const DEFAULT_TARGET = new THREE.Vector3(0, 0.54, 0);
const camAnim = {
  active: false,
  t: 0,
  duration: 0.45,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
  endUp: new THREE.Vector3(0, 1, 0),
};

function startCameraTransition(endPos, endTarget, endUp = new THREE.Vector3(0, 1, 0)) {
  camAnim.active = true;
  camAnim.t = 0;
  camAnim.startPos.copy(activeCamera.position);
  camAnim.startTarget.copy(controls.target);
  camAnim.endPos.copy(endPos);
  camAnim.endTarget.copy(endTarget);
  camAnim.endUp.copy(endUp);
}

function getRobotWorldOffset() {
  return new THREE.Vector3(state.robotWorldX, 0, state.robotWorldZ);
}

function setCameraView(viewName, immediate = false) {
  const offset = getRobotWorldOffset();
  const target = DEFAULT_TARGET.clone().add(offset);
  let pos;
  let up = new THREE.Vector3(0, 1, 0);

  switch (viewName) {
    case 'front':
      pos = new THREE.Vector3(1.85, 0.56, 0.0).add(offset);
      break;
    case 'rear':
      pos = new THREE.Vector3(-1.85, 0.56, 0.0).add(offset);
      break;
    case 'left':
      pos = new THREE.Vector3(0.0, 0.56, -1.85).add(offset); // +Y_eng Left is -Z_three
      break;
    case 'right':
      pos = new THREE.Vector3(0.0, 0.56, 1.85).add(offset); // -Y_eng Right is +Z_three
      break;
    case 'top':
      pos = new THREE.Vector3(0.001, 2.28, 0.0).add(offset);
      up.set(0, 0, -1);
      break;
    case 'bottom':
      target.set(0.05, 0.06, 0).add(offset);
      pos = new THREE.Vector3(0.05, -1.35, 0.001).add(offset);
      break;
    case 'iso':
    default:
      pos = new THREE.Vector3(1.28, 1.15, 1.15).add(offset);
      break;
  }

  if (immediate) {
    camAnim.active = false;
    perspCam.position.copy(pos);
    orthoCam.position.copy(pos);
    perspCam.up.copy(up);
    orthoCam.up.copy(up);
    controls.target.copy(target);
    controls.update();
    updateOrthoFrustum();
  } else {
    startCameraTransition(pos, target, up);
  }
}

function updateOrthoFrustum() {
  const w = viewportEl.clientWidth || 800;
  const h = viewportEl.clientHeight || 600;
  const aspect = w / h;
  const dist = activeCamera.position.distanceTo(controls.target);
  const halfH = Math.max(0.25, dist * Math.tan((perspCam.fov * Math.PI) / 360));
  orthoCam.left = -halfH * aspect;
  orthoCam.right = halfH * aspect;
  orthoCam.top = halfH;
  orthoCam.bottom = -halfH;
  orthoCam.updateProjectionMatrix();
}

function toggleProjectionMode() {
  state.orthoMode = !state.orthoMode;
  const prev = activeCamera;
  activeCamera = state.orthoMode ? orthoCam : perspCam;
  activeCamera.position.copy(prev.position);
  activeCamera.up.copy(prev.up);
  controls.object = activeCamera;
  updateOrthoFrustum();
  controls.update();
  const btn = document.getElementById('btn-ortho');
  btn.classList.toggle('active', state.orthoMode);
  btn.textContent = state.orthoMode ? 'Ortho' : 'Persp';
}

function focusCameraOnComponent(id) {
  const grp = robot.componentMap[id];
  if (!grp) return;
  const box = new THREE.Box3().setFromObject(grp);
  if (box.isEmpty()) return;
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.14);
  const dir = activeCamera.position.clone().sub(controls.target).normalize();
  if (dir.lengthSq() < 0.001) dir.set(1, 0.7, 1).normalize();
  startCameraTransition(
    center.clone().add(dir.multiplyScalar(Math.max(0.45, maxDim * 2.5))),
    center
  );
}

// -----------------------------------------------------------------------------
// Visual States, Transparency, Isolation, Section Cut & BBox
// -----------------------------------------------------------------------------
function getMeshComponentId(mesh) {
  return mesh?.userData?.componentId || null;
}

function isDescendantOfComponent(meshId, targetId) {
  if (!meshId || !targetId) return false;
  if (meshId === targetId) return true;
  let cur = compById[meshId];
  while (cur && cur.parentId && cur.parentId !== 'ROOT') {
    if (cur.parentId === targetId) return true;
    cur = compById[cur.parentId];
  }
  return false;
}

function isComponentHidden(cid) {
  let curId = cid;
  while (curId && curId !== 'ROOT') {
    if (state.hiddenIds.has(curId)) return true;
    curId = compById[curId]?.parentId;
  }
  return false;
}

function applyAllVisualStates() {
  const activeClip = state.sectionCutEnabled ? [clipPlane] : [];

  robot.allMeshes.forEach((mesh) => {
    if (mesh.userData.isSimOverlay) return;
    const cid = getMeshComponentId(mesh);
    const comp = compById[cid];
    const isHidden = isComponentHidden(cid);
    const isShell = Boolean(mesh.userData.isShell || comp?.id === 'STR-03');
    const isSelected = state.selectedId && isDescendantOfComponent(cid, state.selectedId);
    const isHovered = state.hoveredId && isDescendantOfComponent(cid, state.hoveredId);

    let isIsolatedMatch = true;
    if (state.isolatedId) {
      isIsolatedMatch = isDescendantOfComponent(cid, state.isolatedId);
    } else if (state.isolatedSubsystem) {
      isIsolatedMatch = comp?.subsystem === state.isolatedSubsystem;
    }

    mesh.visible = !isHidden;
    if (!mesh.visible) return;

    const matsArr = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const origs = mesh.userData.origMaterials;

    matsArr.forEach((m, idx) => {
      const orig = origs[idx];
      m.clippingPlanes = activeClip;
      m.clipShadows = true;

      if (!isIsolatedMatch) {
        m.transparent = true;
        m.opacity = 0.06;
        m.depthWrite = false;
      } else if (state.transparencyMode && isShell) {
        m.transparent = true;
        m.opacity = 0.14;
        m.depthWrite = false;
      } else {
        m.transparent = orig.transparent;
        m.opacity = orig.opacity;
        m.depthWrite = orig.depthWrite;
      }

      if (m.emissive && mesh.name !== 'STATUS_LED_BAR') {
        if (isSelected) {
          m.emissive.setHex(0x0ea5e9);
          m.emissiveIntensity = 0.55;
        } else if (isHovered) {
          m.emissive.setHex(0x38bdf8);
          m.emissiveIntensity = 0.32;
        } else {
          m.emissive.copy(orig.emissive);
          m.emissiveIntensity = orig.emissiveIntensity;
        }
      }
      m.needsUpdate = true;
    });
  });

  if (state.isolatedId) {
    const c = compById[state.isolatedId];
    isoBannerTxtEl.textContent = `ISOLATED: ${c ? `${c.id} — ${c.name}` : state.isolatedId}`;
    isoBannerEl.classList.add('show');
  } else if (state.isolatedSubsystem) {
    isoBannerTxtEl.textContent = `ISOLATED: ${state.isolatedSubsystem}`;
    isoBannerEl.classList.add('show');
  } else {
    isoBannerEl.classList.remove('show');
  }

  overlays.dimGroup.visible = state.showDimensions;
  overlays.cgGroup.visible = state.showCG;
  overlays.collisionGroup.visible = state.showCollisions;
  overlays.updateSelectedBBox(state.showBBox, state.selectedId);
}

function updateSectionPlane() {
  cutIndicator.visible = state.sectionCutEnabled;
  if (!state.sectionCutEnabled) {
    applyAllVisualStates();
    return;
  }
  const posM = state.sectionPosMm * MM;
  // Convert robot-local plane into world plane respecting robot pose
  robot.root.updateMatrixWorld(true);
  const localPlane = new THREE.Plane();
  if (state.sectionAxis === 'Z') {
    localPlane.set(new THREE.Vector3(0, -1, 0), posM);
    cutIndicator.rotation.set(Math.PI / 2, 0, 0);
    cutIndicator.position.set(0, posM, 0);
  } else if (state.sectionAxis === 'Y') {
    localPlane.set(new THREE.Vector3(0, 0, 1), posM);
    cutIndicator.rotation.set(0, 0, 0);
    cutIndicator.position.set(0, 0.56, -posM);
  } else {
    localPlane.set(new THREE.Vector3(-1, 0, 0), posM);
    cutIndicator.rotation.set(0, Math.PI / 2, 0);
    cutIndicator.position.set(posM, 0.56, 0);
  }
  clipPlane.copy(localPlane).applyMatrix4(robot.root.matrixWorld);
  applyAllVisualStates();
}

// -----------------------------------------------------------------------------
// Raycasting (Selection, Hover, Measure Tool)
// -----------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };
let lastTapTime = 0;
let lastTapId = null;

function setPointerFromEvent(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, activeCamera);
}

function pickComponentAt(clientX, clientY) {
  setPointerFromEvent(clientX, clientY);
  const hits = raycaster.intersectObjects(robot.allMeshes, false);
  if (!hits.length) return null;

  for (const h of hits) {
    if (!h.object.visible || h.object.userData.isSimOverlay) continue;
    const cid = getMeshComponentId(h.object);
    if (!cid) continue;
    if ((state.transparencyMode || h.object.userData.isShell) && cid === 'STR-03') continue;
    if (state.isolatedId && !isDescendantOfComponent(cid, state.isolatedId)) continue;
    return cid;
  }
  for (const h of hits) {
    if (!h.object.visible || h.object.userData.isSimOverlay) continue;
    const cid = getMeshComponentId(h.object);
    if (cid) return cid;
  }
  return null;
}

function pickPointForMeasure(clientX, clientY) {
  setPointerFromEvent(clientX, clientY);
  const targets = [...robot.allMeshes.filter((m) => m.visible && !m.userData.isSimOverlay), floorStage];
  const hits = raycaster.intersectObjects(targets, false);
  return hits.length ? hits[0].point.clone() : null;
}

renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons !== 0 || state.measureMode) {
    tooltipEl.style.display = 'none';
    if (state.measureMode) renderer.domElement.style.cursor = 'crosshair';
    return;
  }
  const cid = pickComponentAt(e.clientX, e.clientY);
  if (cid !== state.hoveredId) {
    state.hoveredId = cid;
    applyAllVisualStates();
  }
  if (cid && compById[cid]) {
    const comp = compById[cid];
    const rect = viewportEl.getBoundingClientRect();
    tooltipEl.innerHTML = `<div class="tt-title">${comp.tooltip}</div><div class="tt-sub">${comp.id} · ${comp.subsystem} · <span class="badge badge-${comp.status}">${comp.status}</span></div>`;
    tooltipEl.style.display = 'block';
    tooltipEl.style.left = `${Math.min(rect.width - 275, Math.max(12, e.clientX - rect.left + 14))}px`;
    tooltipEl.style.top = `${Math.min(rect.height - 68, Math.max(12, e.clientY - rect.top + 14))}px`;
    renderer.domElement.style.cursor = 'pointer';
  } else {
    tooltipEl.style.display = 'none';
    renderer.domElement.style.cursor = 'grab';
  }
});

renderer.domElement.addEventListener('pointerleave', () => {
  state.hoveredId = null;
  tooltipEl.style.display = 'none';
  applyAllVisualStates();
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return;

  if (state.measureMode) {
    const pt = pickPointForMeasure(e.clientX, e.clientY);
    if (pt) {
      if (state.measurePts.length >= 2) state.measurePts = [];
      state.measurePts.push(pt);
      const res = overlays.setMeasurePoints(state.measurePts[0], state.measurePts[1]);
      const rdEl = document.getElementById('measure-readout');
      if (res) {
        rdEl.textContent = `Dist: ${res.distMm.toFixed(1)} mm (ΔX:${res.dxMm.toFixed(0)} ΔY:${res.dyMm.toFixed(0)} ΔZ:${res.dzMm.toFixed(0)} mm)`;
      } else {
        rdEl.textContent = 'Point A set — click Point B to measure';
      }
    }
    return;
  }

  const cid = pickComponentAt(e.clientX, e.clientY);
  const now = performance.now();
  if (cid && cid === lastTapId && now - lastTapTime < 340) {
    isolateComponent(cid);
    lastTapTime = 0;
    lastTapId = null;
    return;
  }
  lastTapTime = now;
  lastTapId = cid;

  if (cid) {
    selectComponent(cid, false);
  }
});

renderer.domElement.addEventListener('dblclick', (e) => {
  if (state.measureMode) return;
  const cid = pickComponentAt(e.clientX, e.clientY);
  if (cid) isolateComponent(cid);
});

// -----------------------------------------------------------------------------
// Selection, Isolation & 9-Category Hierarchy Tree
// -----------------------------------------------------------------------------
function selectComponent(id, focusCam = false) {
  state.selectedId = id;
  applyAllVisualStates();
  renderInspector(id);
  highlightTreeItem(id);
  switchRightTab('inspector');
  if (focusCam) focusCameraOnComponent(id);
}

function isolateComponent(id) {
  state.isolatedSubsystem = null;
  state.isolatedId = id;
  state.hiddenIds.delete(id);
  selectComponent(id, true);
  applyAllVisualStates();
}

function isolateGroup(groupDef) {
  state.isolatedId = null;
  // Isolate by matching DB subsystem or explicit component list
  const matching = DB.components.filter(groupDef.match);
  if (!matching.length) return;
  const subs = [...new Set(matching.map((m) => m.subsystem))];
  if (subs.length === 1 && DB.components.filter((c) => c.subsystem === subs[0]).length === matching.length) {
    state.isolatedSubsystem = subs[0];
  } else {
    state.isolatedSubsystem = null;
    DB.components.forEach((c) => {
      if (groupDef.match(c)) state.hiddenIds.delete(c.id);
      else state.hiddenIds.add(c.id);
    });
  }
  applyAllVisualStates();
  renderTree();
}

function restoreFullAssembly() {
  state.isolatedId = null;
  state.isolatedSubsystem = null;
  state.hiddenIds.clear();
  applyAllVisualStates();
  renderTree();
}

function toggleHideComponent(id) {
  if (state.hiddenIds.has(id)) state.hiddenIds.delete(id);
  else state.hiddenIds.add(id);
  applyAllVisualStates();
  renderTree();
  if (state.selectedId === id) renderInspector(id);
}

function renderTree() {
  const treeEl = document.getElementById('component-tree');
  const query = (document.getElementById('tree-search').value || '').trim().toLowerCase();
  treeEl.innerHTML = '';

  const rootHdr = document.createElement('div');
  rootHdr.className = 'tree-root-hdr';
  rootHdr.innerHTML = `<span>HYBRID ROBOT REV 3.0 (67)</span><span class="pill-mini">640×430×1120</span>`;
  treeEl.appendChild(rootHdr);

  ENGINEERING_GROUPS.forEach((grpDef) => {
    const items = DB.components.filter(grpDef.match);
    const matching = query
      ? items.filter(
          (c) =>
            c.name.toLowerCase().includes(query) ||
            c.id.toLowerCase().includes(query) ||
            c.subsystem.toLowerCase().includes(query)
        )
      : items;
    if (query && matching.length === 0) return;

    const details = document.createElement('details');
    details.open = true;
    details.className = 'tree-sub';

    const allHidden = items.every((c) => state.hiddenIds.has(c.id));
    const summary = document.createElement('summary');
    summary.innerHTML = `
      <span>${grpDef.key} (${matching.length})</span>
      <span class="sub-actions">
        <button class="tiny-btn" data-grp-eye="1" title="${allHidden ? 'Show Group' : 'Hide Group'}">${allHidden ? '🚫' : '👁'}</button>
        <button class="tiny-btn" data-grp-iso="1" title="Isolate Group">◎</button>
      </span>
    `;
    summary.querySelector('[data-grp-eye]').onclick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      items.forEach((c) => {
        if (allHidden) state.hiddenIds.delete(c.id);
        else state.hiddenIds.add(c.id);
      });
      applyAllVisualStates();
      renderTree();
    };
    summary.querySelector('[data-grp-iso]').onclick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      isolateGroup(grpDef);
    };
    details.appendChild(summary);

    const listDiv = document.createElement('div');
    listDiv.className = 'tree-list';
    matching.forEach((comp) => {
      const hidden = state.hiddenIds.has(comp.id);
      const row = document.createElement('div');
      row.className = 'tree-item' + (state.selectedId === comp.id ? ' selected' : '') + (hidden ? ' hidden-node' : '');
      row.dataset.id = comp.id;
      row.innerHTML = `
        <span class="tree-label" title="${comp.name}">
          <span class="tree-id">${comp.id}</span> ${comp.name}
        </span>
        <span class="tree-btns">
          <button class="tiny-btn" data-act="eye" title="${hidden ? 'Show' : 'Hide'}">${hidden ? '🚫' : '👁'}</button>
          <button class="tiny-btn" data-act="iso" title="Isolate">◎</button>
        </span>
      `;
      row.addEventListener('click', (ev) => {
        if (ev.target.dataset.act === 'eye') {
          ev.stopPropagation();
          toggleHideComponent(comp.id);
          return;
        }
        if (ev.target.dataset.act === 'iso') {
          ev.stopPropagation();
          isolateComponent(comp.id);
          return;
        }
        selectComponent(comp.id, true);
      });
      row.addEventListener('dblclick', (ev) => {
        ev.stopPropagation();
        isolateComponent(comp.id);
      });
      listDiv.appendChild(row);
    });

    details.appendChild(listDiv);
    treeEl.appendChild(details);
  });
}

function highlightTreeItem(id) {
  document.querySelectorAll('.tree-item').forEach((el) => {
    const match = el.dataset.id === id;
    el.classList.toggle('selected', match);
    if (match) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

// -----------------------------------------------------------------------------
// Live Component Status & Engineering Inspector
// -----------------------------------------------------------------------------
function getSimulatedLiveStatus(comp) {
  if (state.eStopActive) return 'E-STOP HALTED (Simulated Safety Interlock)';
  if (comp.id.startsWith('TNK-T')) {
    const spec = TANK_SPECS[comp.id];
    const pct = Math.round((state.tankLevels[comp.id] ?? 1) * 100);
    const rem = ((state.tankLevels[comp.id] ?? 1) * spec.capL).toFixed(2);
    const pumping = state.pumpsActive[comp.id] ? 'DISPENSING' : 'IDLE';
    return `${pct}% (${rem} / ${spec.capL.toFixed(1)} L) · Pump ${pumping}`;
  }
  if (comp.id === 'ARM-SHT') {
    return `${state.shutterOpen ? 'OPEN (+95°)' : 'CLOSED (Safe)'} · Stall Occupancy: ${state.occupancyState}`;
  }
  if (comp.id === 'ARM-CAM') {
    return `${state.shutterOpen ? 'ACTIVE (Simulated FOV)' : 'SHUTTERED'} · Orbbec 335Le`;
  }
  if (comp.id === 'CAM-V1') {
    return `${state.showBaseCamFrustum ? 'ACTIVE (Simulated FOV)' : 'STANDBY'} · 90°×65°`;
  }
  if (comp.id.startsWith('ARM-J')) {
    const jIdx = Number(comp.id.replace('ARM-J', '')) - 1;
    if (!Number.isNaN(jIdx) && state.armJoints[jIdx] !== undefined) {
      return `Angle: ${Math.round(state.armJoints[jIdx])}° (Provisional Kinematics)`;
    }
  }
  if (comp.id.startsWith('SCR-BRUSH-')) {
    const idx = Number(comp.id.replace('SCR-BRUSH-', '')) - 1;
    const spinning = state.brushesSpinning && state.brushesEnabled[idx];
    const lifted = state.scrubberLifted ? 'Lifted +22 mm' : 'Floor Contact';
    return `${spinning ? 'SPINNING' : 'STOPPED'} · ${lifted}`;
  }
  if (comp.id === 'MOB-SWL' || comp.id === 'MOB-SWR') {
    return `Steer: ${state.swerveAngleDeg}° · Drive: ${state.driveSpeedMps.toFixed(2)} m/s`;
  }
  return `Mode: ${OPERATION_MODES[state.mode].label} (Simulated)`;
}

function renderInspector(id) {
  const panel = document.getElementById('tab-inspector');
  const comp = compById[id];
  if (!comp) {
    panel.innerHTML = `
      <div class="empty-state">
        <div class="empty-title">Engineering Component Inspector</div>
        <p>Click any component on the 3D robot or in the 9-category tree to inspect verified specifications, live coordinates, mass, connections, and simulated status.</p>
        <p style="margin-top:8px;color:#38bdf8;">Tip: Double-click any assembly to isolate it, or toggle <b>Shell X-Ray</b> to pick internal tanks and electronics directly.</p>
      </div>
    `;
    return;
  }

  const hidden = state.hiddenIds.has(comp.id);
  const specRows = Object.entries(comp.specs || {})
    .map(([k, v]) => `<div class="spec-row"><span class="sk">${k}</span><span class="sv">${v}</span></div>`)
    .join('');

  const connChips = (comp.connections || [])
    .map((cid) => {
      const target = compById[cid];
      return `<button class="conn-chip" data-jump="${cid}">${cid}${target ? ` · ${target.name.split('—')[0].split('(')[0].trim()}` : ''}</button>`;
    })
    .join('');

  const posText = comp.center_mm
    ? `(${comp.center_mm.map((v) => v.toFixed(1)).join(', ')}) mm`
    : 'Kinematic / Nested';

  const parentComp = compById[comp.parentId];
  const parentLine = comp.parentId === 'ROOT'
    ? 'ROOT (Integrated Chassis)'
    : `<button class="conn-chip" data-jump="${comp.parentId}">${comp.parentId}${parentComp ? ` · ${parentComp.name.split('—')[0].trim()}` : ''}</button>`;

  panel.innerHTML = `
    <div class="insp-card">
      <div class="insp-hdr">
        <span class="comp-id-tag">${comp.id}</span>
        <span class="badge badge-${comp.status}">${comp.status}</span>
      </div>
      <h2 class="insp-name">${comp.name}</h2>
      <div class="insp-sub">Subsystem: <b>${comp.subsystem}</b></div>
      <div class="insp-sub" style="margin-top:4px;">Parent: ${parentLine}</div>
      <div class="insp-actions">
        <button id="btn-insp-iso" class="btn-sm btn-teal">Isolate</button>
        <button id="btn-insp-hide" class="btn-sm">${hidden ? 'Show' : 'Hide'}</button>
        <button id="btn-insp-focus" class="btn-sm">Focus Camera</button>
        <button id="btn-insp-bbox" class="btn-sm ${state.showBBox ? 'active' : ''}">BBox</button>
      </div>
    </div>

    <div class="insp-card">
      <h3>Simulated Operational Status <span class="badge badge-SIM">SIM</span></h3>
      <div class="insp-p" style="color:#67e8f9;font-weight:600;">${getSimulatedLiveStatus(comp)}</div>
    </div>

    <div class="insp-card">
      <h3>Engineering Function</h3>
      <p class="insp-p">${comp.purpose}</p>
    </div>

    <div class="insp-card">
      <h3>Physical Properties &amp; Coordinates</h3>
      <div class="spec-row"><span class="sk">Dimensions</span><span class="sv">${comp.dimensions_mm || 'TBD'}</span></div>
      <div class="spec-row"><span class="sk">Mass</span><span class="sv">${comp.mass_kg !== null && comp.mass_kg !== undefined ? `${comp.mass_kg.toFixed(3)} kg` : 'Included in parent'}</span></div>
      <div class="spec-row"><span class="sk">Mass Basis</span><span class="sv">${comp.massBasis || '—'}</span></div>
      <div class="spec-row"><span class="sk">Nominal Center</span><span class="sv">${posText}</span></div>
    </div>

    <div class="insp-card">
      <h3>Technical Specifications</h3>
      ${specRows || '<div class="insp-p">No additional specifications.</div>'}
    </div>

    <div class="insp-card">
      <h3>Connected Components</h3>
      <div class="chip-wrap">${connChips || '<span class="insp-p">None documented</span>'}</div>
    </div>
  `;

  panel.querySelector('#btn-insp-iso').onclick = () => isolateComponent(comp.id);
  panel.querySelector('#btn-insp-hide').onclick = () => toggleHideComponent(comp.id);
  panel.querySelector('#btn-insp-focus').onclick = () => focusCameraOnComponent(comp.id);
  panel.querySelector('#btn-insp-bbox').onclick = () => {
    state.showBBox = !state.showBBox;
    document.getElementById('btn-bbox').classList.toggle('active', state.showBBox);
    applyAllVisualStates();
    renderInspector(comp.id);
  };
  panel.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.onclick = () => selectComponent(btn.dataset.jump, true);
  });
}

// -----------------------------------------------------------------------------
// Arm Sliders, Tanks UI, Weight & CG, and BOM
// -----------------------------------------------------------------------------
function buildArmControlsUI() {
  const presetWrap = document.getElementById('arm-presets');
  presetWrap.innerHTML = '';
  Object.entries(EXTENDED_ARM_POSES).forEach(([key, pose]) => {
    const b = document.createElement('button');
    b.className = 'btn-sm';
    b.textContent = pose.label;
    b.onclick = () => applyArmPreset(key);
    presetWrap.appendChild(b);
  });

  const sliderWrap = document.getElementById('arm-joint-sliders');
  sliderWrap.innerHTML = '';
  JOINT_LIMITS.forEach((jl, i) => {
    const block = document.createElement('div');
    block.innerHTML = `
      <div class="slider-row">
        <span>${jl.name}</span>
        <input id="sl-j${i + 1}" type="range" min="${jl.min}" max="${jl.max}" value="${Math.round(state.armJoints[i])}"/>
        <span id="val-j${i + 1}" class="sv">${Math.round(state.armJoints[i])}°</span>
      </div>
      <div class="joint-limit-bar"><div id="lim-j${i + 1}" class="joint-limit-fill"></div></div>
    `;
    sliderWrap.appendChild(block);

    const sl = block.querySelector(`#sl-j${i + 1}`);
    sl.oninput = () => {
      if (state.eStopActive) return;
      state.armSmoothing = false;
      state.armJoints[i] = Number(sl.value);
      state.targetArmJoints[i] = Number(sl.value);
      state.isCustomArmPose = true;
      robot.setArmJoints(state.armJoints, state.shutterOpen);
      syncArmUI();
      updateWeightAndCGUI();
    };
  });
}

function syncArmUI() {
  JOINT_LIMITS.forEach((jl, i) => {
    const sl = document.getElementById(`sl-j${i + 1}`);
    const val = document.getElementById(`val-j${i + 1}`);
    const bar = document.getElementById(`lim-j${i + 1}`);
    const ang = state.armJoints[i];
    if (sl && val && bar) {
      sl.value = Math.round(ang);
      sl.disabled = state.eStopActive;
      val.textContent = `${Math.round(ang)}°`;
      const pct = ((ang - jl.min) / (jl.max - jl.min)) * 100;
      bar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      const near = ang - jl.min < 12 || jl.max - ang < 12;
      bar.classList.toggle('near-limit', near);
    }
  });

  const btnSht = document.getElementById('btn-shutter');
  if (btnSht) {
    btnSht.textContent = state.shutterOpen ? 'Shutter: OPEN (Verified Empty)' : 'Shutter: CLOSED (Safe)';
    btnSht.classList.toggle('active', state.shutterOpen);
  }
}

function applyArmPreset(poseKey) {
  if (state.eStopActive) return;
  const preset = EXTENDED_ARM_POSES[poseKey];
  if (!preset) return;
  state.targetArmJoints = [...preset.joints_deg];
  state.armSmoothing = true;
  state.shutterOpen = preset.shutterOpen && state.occupancyState === 'EMPTY';
  state.isCustomArmPose = poseKey !== 'home' && poseKey !== 'fixture_clean' && poseKey !== 'high_mirror' && poseKey !== 'pod_dip' && poseKey !== 'extended' && poseKey !== 'side_reach';
  enforceSafetyInterlocks(state);
  syncAllUI();
}

function buildTankCardsUI() {
  const wrap = document.getElementById('tank-cards-wrap');
  wrap.innerHTML = '';
  Object.entries(TANK_SPECS).forEach(([tid, spec]) => {
    const comp = compById[tid];
    const card = document.createElement('div');
    card.className = 'tank-card';
    card.style.borderLeftColor = spec.color;
    card.innerHTML = `
      <div class="tank-hdr">
        <strong style="color:#f8fafc;font-size:11px;">${spec.name}</strong>
        <button id="btn-pump-${tid}" class="btn-sm">Dispense: OFF</button>
      </div>
      <div class="tank-meta">
        <div><b>Function:</b> ${comp?.specs?.['Intended Surfaces'] || '—'}</div>
        <div><b>Path:</b> ${spec.outlet}</div>
      </div>
      <div class="tank-ctrl">
        <input id="sl-tank-${tid}" type="range" min="0" max="100" value="100" style="flex:1;accent-color:${spec.color};"/>
        <span id="val-tank-${tid}" class="sv" style="min-width:95px;font-family:monospace;">100% · ${spec.capL.toFixed(2)} L</span>
      </div>
    `;
    wrap.appendChild(card);

    card.querySelector(`#sl-tank-${tid}`).oninput = (e) => {
      state.tankLevels[tid] = Number(e.target.value) / 100;
      enforceSafetyInterlocks(state);
      robot.setTankFillLevels(state.tankLevels);
      syncTankCardsUI();
      updateWeightAndCGUI();
    };

    card.querySelector(`#btn-pump-${tid}`).onclick = () => {
      if (state.eStopActive) return;
      state.pumpsActive[tid] = !state.pumpsActive[tid];
      enforceSafetyInterlocks(state);
      syncTankCardsUI();
      syncAllUI();
    };
  });
}

function syncTankCardsUI() {
  Object.entries(TANK_SPECS).forEach(([tid, spec]) => {
    const fill = state.tankLevels[tid] ?? 1;
    const sl = document.getElementById(`sl-tank-${tid}`);
    const vl = document.getElementById(`val-tank-${tid}`);
    const btn = document.getElementById(`btn-pump-${tid}`);
    if (sl) sl.value = Math.round(fill * 100);
    if (vl) vl.textContent = `${Math.round(fill * 100)}% · ${(fill * spec.capL).toFixed(2)} L`;
    if (btn) {
      const on = Boolean(state.pumpsActive[tid]);
      btn.textContent = on ? 'Dispense: ON' : 'Dispense: OFF';
      btn.classList.toggle('active', on);
      btn.disabled = state.eStopActive || fill <= 0.005;
    }
  });
}

function updateWeightAndCGUI() {
  const cgDoc = DB.cgCases.find((c) => c.id === state.activeCGCaseId) || DB.cgCases[0];
  const liqMass =
    state.tankLevels['TNK-T1'] * 6 +
    state.tankLevels['TNK-T2'] * 7 +
    state.tankLevels['TNK-T3'] * 2 +
    state.tankLevels['TNK-T4'] * 1;
  const fillAvg = liqMass / 16;

  const isDocTankMatch =
    (cgDoc.tankState === 'FULL' && Math.abs(fillAvg - 1) < 0.01) ||
    (cgDoc.tankState === 'EMPTY' && Math.abs(fillAvg - 0) < 0.01);

  let displayData;
  let modeBanner;
  if (!state.isCustomArmPose && isDocTankMatch && !state.armSmoothing) {
    displayData = {
      mass: cgDoc.totalMass_kg,
      cg: cgDoc.cg_mm,
      zmp: cgDoc.zmp_mm,
      margin: cgDoc.minMargin_mm,
      tilt: cgDoc.staticTilt_deg,
      fr: cgDoc.frSplit_pct,
      lr: cgDoc.lrSplit_pct,
      notes: cgDoc.notes,
    };
    modeBanner = `<span class="badge badge-CONFIRMED">DOCUMENTED TABLE RESULT</span> Exact values from REV3_WEIGHT_AND_CG_ANALYSIS.md`;
  } else {
    const est = robot.computeEstimatedDynamicCG(DB, state.tankLevels);
    displayData = {
      mass: est.totalMass_kg,
      cg: est.cg_mm,
      zmp: [est.cg_mm[0], est.cg_mm[1]],
      margin: est.minMargin_mm,
      tilt: est.staticTilt_deg,
      fr: `${(((275 + est.cg_mm[0]) / 550) * 100).toFixed(1)} / ${(((275 - est.cg_mm[0]) / 550) * 100).toFixed(1)}`,
      lr: `${(((155 + est.cg_mm[1]) / 310) * 100).toFixed(1)} / ${(((155 - est.cg_mm[1]) / 310) * 100).toFixed(1)}`,
      notes: 'Dynamic geometric proxy computed from Section 1 component masses & current arm/tank state.',
    };
    modeBanner = `<span class="badge badge-ESTIMATE">ESTIMATED CG PROXY</span> Unverified conceptual kinematics — NOT validated dynamics`;
  }

  overlays.updateCGOverlay(displayData.cg, displayData.zmp);
  document.getElementById('cg-mode-note').innerHTML = modeBanner;
  document.getElementById('cg-mass').textContent = `${displayData.mass.toFixed(2)} kg`;
  document.getElementById('cg-xyz').textContent = `(${displayData.cg.map((v) => v.toFixed(1)).join(', ')}) mm`;
  document.getElementById('cg-zmp').textContent = `(${displayData.zmp.map((v) => v.toFixed(1)).join(', ')}) mm`;
  document.getElementById('cg-margin').textContent = `${displayData.margin.toFixed(1)} mm`;
  document.getElementById('cg-tilt').textContent = `${displayData.tilt.toFixed(1)}°`;
  document.getElementById('cg-splits').textContent = `F/R ${displayData.fr}% · L/R ${displayData.lr}%`;
  document.getElementById('cg-notes').textContent = displayData.notes;
  document.getElementById('cg-liq-mass').textContent = `${liqMass.toFixed(2)} kg (${Math.round(fillAvg * 100)}%)`;
  const barLiq = document.getElementById('mass-bar-liq');
  if (barLiq) barLiq.style.width = `${(liqMass / 84.18) * 19.0}%`;
}

function renderBOMTable() {
  const tbody = document.getElementById('bom-tbody');
  const q = (document.getElementById('bom-search').value || '').trim().toLowerCase();
  tbody.innerHTML = '';
  DB.components
    .filter((c) => !q || c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.subsystem.toLowerCase().includes(q))
    .forEach((c) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><code>${c.id}</code></td>
        <td>${c.name}</td>
        <td>${c.mass_kg != null ? c.mass_kg.toFixed(2) : '—'}</td>
        <td><span class="badge badge-${c.status}">${c.status}</span></td>
      `;
      tr.onclick = () => selectComponent(c.id, true);
      tbody.appendChild(tr);
    });
}

// -----------------------------------------------------------------------------
// Full UI Sync
// -----------------------------------------------------------------------------
function syncAllUI() {
  const modeInfo = OPERATION_MODES[state.mode];
  const modePill = document.getElementById('pill-op-mode');
  modePill.textContent = modeInfo.label;
  modePill.className = `pill pill-mode ${modeInfo.badgeClass}`;
  robot.setStatusLedColor(modeInfo.colorHex);

  const selMode = document.getElementById('sel-op-mode');
  if (state.mode !== 'EMERGENCY_STOP') selMode.value = state.mode;
  selMode.disabled = state.eStopActive;

  document.getElementById('estop-banner').classList.toggle('show', state.eStopActive);
  document.getElementById('btn-estop').classList.toggle('tripped', state.eStopActive);

  document.getElementById('btn-brush-spin').classList.toggle('active', state.brushesSpinning);
  document.getElementById('btn-scrub-lift').classList.toggle('active', state.scrubberLifted);
  document.getElementById('btn-crab-demo').classList.toggle('active', state.crabDemo);
  document.getElementById('btn-travel-toggle').classList.toggle('active', state.robotTravelEnabled);
  document.getElementById('btn-follow-cam').classList.toggle('active', state.followRobotCamera);

  document.getElementById('sl-swerve').value = state.swerveAngleDeg;
  document.getElementById('val-swerve').textContent = `${state.swerveAngleDeg}°`;
  document.getElementById('sl-drive-speed').value = Math.round(state.driveSpeedMps * 100);
  document.getElementById('val-drive-speed').textContent = `${state.driveSpeedMps.toFixed(2)} m/s`;

  document.getElementById('scrub-contact-txt').textContent = state.scrubberLifted ? 'LIFTED (+22 mm Clearance)' : 'ENGAGED (Z = 0 mm Floor Contact)';
  document.getElementById('scrub-motion-txt').textContent = Math.abs(state.driveSpeedMps) > 0.01 ? 'Mobile Cleaning Pass' : (state.brushesSpinning ? 'Stationary Scrubbing (v=0)' : 'Standby');

  document.getElementById('chk-fov-base').checked = state.showBaseCamFrustum;
  document.getElementById('chk-fov-arm').checked = state.showArmCamFrustum;
  document.getElementById('chk-depth-grid').checked = state.showDepthGrid;
  document.getElementById('sel-occupancy').value = state.occupancyState;
  document.getElementById('btn-sim-env').classList.toggle('active', state.showSimEnv);
  document.getElementById('btn-trans').classList.toggle('active', state.transparencyMode);

  document.getElementById('btn-sim-play').classList.toggle('active', state.simPlaying);
  document.getElementById('sl-timeline').value = state.timelineSec.toFixed(1);
  document.getElementById('val-timeline').textContent = `${state.timelineSec.toFixed(1)}s / ${state.timelineDuration.toFixed(1)}s`;
  document.getElementById('sim-status-msg').textContent = state.statusLog;

  robot.setScrubberLift(state.scrubberLifted);
  robot.setSwerveAngle(state.swerveAngleDeg);
  robot.setTankFillLevels(state.tankLevels);
  robot.setSprayActive(Boolean(state.pumpsActive['TNK-T1']) && !state.eStopActive);
  overlays.scrubContactZone.visible = !state.scrubberLifted && state.brushesSpinning;
  overlays.baseFrustum.group.visible = state.showBaseCamFrustum;
  overlays.armFrustum.group.visible = state.showArmCamFrustum && state.shutterOpen;
  overlays.baseFrustum.depthGrid.visible = state.showDepthGrid;
  overlays.armFrustum.depthGrid.visible = state.showDepthGrid;
  overlays.simEnvGroup.visible = state.showSimEnv;
  overlays.obstacleGroup.visible = state.showSimEnv && state.occupancyState !== 'EMPTY';

  syncArmUI();
  syncTankCardsUI();
  applyAllVisualStates();
  if (state.selectedId) renderInspector(state.selectedId);
}

// -----------------------------------------------------------------------------
// Wiring & Exports
// -----------------------------------------------------------------------------
function switchRightTab(tabName) {
  document.querySelectorAll('.rtab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.rtab-pane').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
}

function resetAllSimulation() {
  state.eStopActive = false;
  state.simPlaying = false;
  state.timelineSec = 0;
  state.robotWorldX = 0;
  state.robotWorldZ = 0;
  state.robotYawRad = 0;
  robot.root.position.set(0, 0, 0);
  robot.root.rotation.set(0, 0, 0);
  overlays.clearFloorPaths();
  overlays.clearFKTrail();

  state.targetExplodeFactor = 0;
  state.explodeFactor = 0;
  document.getElementById('sl-explode').value = 0;
  document.getElementById('val-explode').textContent = '0%';
  document.getElementById('btn-explode').classList.remove('active');
  document.getElementById('explode-bar').style.display = 'none';

  state.sectionCutEnabled = false;
  document.getElementById('btn-section').classList.remove('active');
  document.getElementById('section-bar').style.display = 'none';
  state.transparencyMode = false;
  state.occupancyState = 'EMPTY';
  state.tankLevels = { 'TNK-T1': 1, 'TNK-T2': 1, 'TNK-T3': 1, 'TNK-T4': 1 };

  restoreFullAssembly();
  applyOperationMode(state, 'IDLE', { onSyncAll: syncAllUI });
  state.armJoints = [...EXTENDED_ARM_POSES.home.joints_deg];
  state.targetArmJoints = [...EXTENDED_ARM_POSES.home.joints_deg];
  state.armSmoothing = false;
  robot.setArmJoints(state.armJoints, false);
  robot.applyExplodeAndLift(0, overlays.leaderLines);
  updateSectionPlane();
  updateWeightAndCGUI();
  setCameraView('iso');
  syncAllUI();
}

function initUI() {
  document.querySelectorAll('.rtab-btn').forEach((btn) => {
    btn.onclick = () => switchRightTab(btn.dataset.tab);
  });

  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.onclick = () => setCameraView(btn.dataset.cam);
  });
  document.getElementById('btn-ortho').onclick = toggleProjectionMode;
  document.getElementById('btn-cam-reset').onclick = () => setCameraView('iso');

  document.getElementById('btn-fullscreen').onclick = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };
  document.addEventListener('fullscreenchange', () => {
    document.getElementById('btn-fullscreen').classList.toggle('active', Boolean(document.fullscreenElement));
  });

  document.getElementById('sel-op-mode').onchange = (e) => {
    applyOperationMode(state, e.target.value, { onSyncAll: syncAllUI });
  };
  document.getElementById('btn-estop').onclick = () => {
    applyOperationMode(state, 'EMERGENCY_STOP', { onSyncAll: syncAllUI });
  };
  document.getElementById('btn-reset-estop').onclick = () => {
    state.eStopActive = false;
    state.mode = 'IDLE';
    state.statusLog = 'E-STOP reset by operator · System in IDLE.';
    applyOperationMode(state, 'IDLE', { onSyncAll: syncAllUI });
  };

  document.getElementById('btn-restore-iso').onclick = restoreFullAssembly;
  document.getElementById('btn-restore-tree').onclick = restoreFullAssembly;

  document.getElementById('btn-trans').onclick = () => {
    state.transparencyMode = !state.transparencyMode;
    syncAllUI();
  };

  const btnExplode = document.getElementById('btn-explode');
  const slExplode = document.getElementById('sl-explode');
  const valExplode = document.getElementById('val-explode');
  const expBar = document.getElementById('explode-bar');
  btnExplode.onclick = () => {
    state.targetExplodeFactor = state.targetExplodeFactor > 0.1 ? 0 : 1;
    slExplode.value = Math.round(state.targetExplodeFactor * 100);
    valExplode.textContent = `${slExplode.value}%`;
    btnExplode.classList.toggle('active', state.targetExplodeFactor > 0);
    expBar.style.display = state.targetExplodeFactor > 0 ? 'flex' : 'none';
  };
  slExplode.oninput = () => {
    state.targetExplodeFactor = Number(slExplode.value) / 100;
    state.explodeFactor = state.targetExplodeFactor;
    valExplode.textContent = `${slExplode.value}%`;
    btnExplode.classList.toggle('active', state.explodeFactor > 0);
    robot.applyExplodeAndLift(state.explodeFactor, overlays.leaderLines);
  };

  const btnSec = document.getElementById('btn-section');
  const secBar = document.getElementById('section-bar');
  const selSecAxis = document.getElementById('sel-sec-axis');
  const slSecPos = document.getElementById('sl-sec-pos');
  const valSecPos = document.getElementById('val-sec-pos');
  btnSec.onclick = () => {
    state.sectionCutEnabled = !state.sectionCutEnabled;
    btnSec.classList.toggle('active', state.sectionCutEnabled);
    secBar.style.display = state.sectionCutEnabled ? 'flex' : 'none';
    updateSectionPlane();
  };
  selSecAxis.onchange = () => {
    state.sectionAxis = selSecAxis.value;
    if (state.sectionAxis === 'Z') { slSecPos.min = 0; slSecPos.max = 1150; slSecPos.value = 600; }
    else if (state.sectionAxis === 'Y') { slSecPos.min = -230; slSecPos.max = 230; slSecPos.value = 0; }
    else { slSecPos.min = -340; slSecPos.max = 340; slSecPos.value = 0; }
    state.sectionPosMm = Number(slSecPos.value);
    valSecPos.textContent = `${state.sectionPosMm} mm`;
    updateSectionPlane();
  };
  slSecPos.oninput = () => {
    state.sectionPosMm = Number(slSecPos.value);
    valSecPos.textContent = `${state.sectionPosMm} mm`;
    updateSectionPlane();
  };

  document.getElementById('btn-dims').onclick = () => {
    state.showDimensions = !state.showDimensions;
    document.getElementById('btn-dims').classList.toggle('active', state.showDimensions);
    applyAllVisualStates();
  };
  document.getElementById('btn-cg-overlay').onclick = () => {
    state.showCG = !state.showCG;
    document.getElementById('btn-cg-overlay').classList.toggle('active', state.showCG);
    applyAllVisualStates();
  };
  document.getElementById('btn-bbox').onclick = () => {
    state.showBBox = !state.showBBox;
    document.getElementById('btn-bbox').classList.toggle('active', state.showBBox);
    applyAllVisualStates();
  };
  document.getElementById('btn-measure').onclick = () => {
    state.measureMode = !state.measureMode;
    document.getElementById('btn-measure').classList.toggle('active', state.measureMode);
    document.getElementById('measure-bar').style.display = state.measureMode ? 'flex' : 'none';
  };
  document.getElementById('btn-clear-measure').onclick = () => {
    state.measurePts = [];
    overlays.setMeasurePoints(null, null);
    document.getElementById('measure-readout').textContent = 'Measure Tool: Click 2 points on robot/floor';
  };

  // Arm & Camera tab
  buildArmControlsUI();
  document.getElementById('btn-arm-reset').onclick = () => applyArmPreset('home');
  document.getElementById('btn-toggle-fk').onclick = () => {
    state.showFK = !state.showFK;
    document.getElementById('btn-toggle-fk').classList.toggle('active', state.showFK);
  };
  document.getElementById('btn-clear-fk').onclick = () => overlays.clearFKTrail();

  document.getElementById('btn-shutter').onclick = () => {
    if (state.eStopActive) return;
    state.shutterOpen = !state.shutterOpen;
    enforceSafetyInterlocks(state);
    robot.setArmJoints(state.armJoints, state.shutterOpen);
    syncAllUI();
  };
  document.getElementById('sel-occupancy').onchange = (e) => {
    state.occupancyState = e.target.value;
    enforceSafetyInterlocks(state);
    robot.setArmJoints(state.armJoints, state.shutterOpen);
    syncAllUI();
  };
  document.getElementById('btn-sim-env').onclick = () => {
    state.showSimEnv = !state.showSimEnv;
    syncAllUI();
  };
  document.getElementById('chk-fov-base').onchange = (e) => { state.showBaseCamFrustum = e.target.checked; syncAllUI(); };
  document.getElementById('chk-fov-arm').onchange = (e) => { state.showArmCamFrustum = e.target.checked; syncAllUI(); };
  document.getElementById('chk-depth-grid').onchange = (e) => { state.showDepthGrid = e.target.checked; syncAllUI(); };

  // Clean & Drive tab
  document.getElementById('btn-brush-spin').onclick = () => {
    if (state.eStopActive) return;
    state.brushesSpinning = !state.brushesSpinning;
    syncAllUI();
  };
  document.getElementById('btn-scrub-lift').onclick = () => {
    if (state.eStopActive) return;
    state.scrubberLifted = !state.scrubberLifted;
    syncAllUI();
  };
  document.querySelectorAll('.chk-brush').forEach((chk) => {
    chk.onchange = () => {
      state.brushesEnabled[Number(chk.dataset.idx)] = chk.checked;
    };
  });

  document.getElementById('sl-swerve').oninput = (e) => {
    if (state.eStopActive) return;
    state.crabDemo = false;
    state.swerveAngleDeg = Number(e.target.value);
    syncAllUI();
  };
  document.getElementById('sl-drive-speed').oninput = (e) => {
    if (state.eStopActive) return;
    state.driveSpeedMps = Number(e.target.value) / 100;
    syncAllUI();
  };
  document.getElementById('btn-crab-demo').onclick = () => {
    if (state.eStopActive) return;
    state.crabDemo = !state.crabDemo;
    syncAllUI();
  };
  document.getElementById('btn-travel-toggle').onclick = () => {
    if (state.eStopActive) return;
    state.robotTravelEnabled = !state.robotTravelEnabled;
    if (state.robotTravelEnabled && Math.abs(state.driveSpeedMps) < 0.02) {
      state.driveSpeedMps = 0.24;
    }
    syncAllUI();
  };
  document.getElementById('btn-follow-cam').onclick = () => {
    state.followRobotCamera = !state.followRobotCamera;
    syncAllUI();
  };
  document.getElementById('btn-clear-path').onclick = () => overlays.clearFloorPaths();
  document.getElementById('btn-scrub-iso').onclick = () => { state.isolatedId = null; state.isolatedSubsystem = 'Floor Scrubber (V1)'; applyAllVisualStates(); };
  document.getElementById('btn-mob-iso').onclick = () => { state.isolatedId = null; state.isolatedSubsystem = 'Mobility System'; applyAllVisualStates(); };

  // Fluids tab
  buildTankCardsUI();
  document.getElementById('btn-tanks-full').onclick = () => {
    state.tankLevels = { 'TNK-T1': 1, 'TNK-T2': 1, 'TNK-T3': 1, 'TNK-T4': 1 };
    state.activeCGCaseId = 'CASE-01';
    document.getElementById('sel-cg-case').value = 'CASE-01';
    syncAllUI();
    updateWeightAndCGUI();
  };
  document.getElementById('btn-tanks-empty').onclick = () => {
    state.tankLevels = { 'TNK-T1': 0, 'TNK-T2': 0, 'TNK-T3': 0, 'TNK-T4': 0 };
    state.activeCGCaseId = 'CASE-02';
    document.getElementById('sel-cg-case').value = 'CASE-02';
    enforceSafetyInterlocks(state);
    syncAllUI();
    updateWeightAndCGUI();
  };
  document.getElementById('btn-pumps-off').onclick = () => {
    Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
    syncAllUI();
  };

  // Engineering & CG tab
  const selCG = document.getElementById('sel-cg-case');
  DB.cgCases.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    selCG.appendChild(opt);
  });
  selCG.onchange = () => {
    state.activeCGCaseId = selCG.value;
    const cgCase = DB.cgCases.find((c) => c.id === selCG.value);
    if (cgCase) {
      if (cgCase.tankState === 'FULL') state.tankLevels = { 'TNK-T1': 1, 'TNK-T2': 1, 'TNK-T3': 1, 'TNK-T4': 1 };
      else if (cgCase.tankState === 'EMPTY') state.tankLevels = { 'TNK-T1': 0, 'TNK-T2': 0, 'TNK-T3': 0, 'TNK-T4': 0 };
      else if (cgCase.tankState === 'T1_ONLY') state.tankLevels = { 'TNK-T1': 1, 'TNK-T2': 0, 'TNK-T3': 0, 'TNK-T4': 0 };
      else if (cgCase.tankState === 'T2_ONLY') state.tankLevels = { 'TNK-T1': 0, 'TNK-T2': 1, 'TNK-T3': 0, 'TNK-T4': 0 };
      if (cgCase.armPoseId && EXTENDED_ARM_POSES[cgCase.armPoseId]) {
        state.armJoints = [...EXTENDED_ARM_POSES[cgCase.armPoseId].joints_deg];
        state.targetArmJoints = [...state.armJoints];
        state.armSmoothing = false;
        state.shutterOpen = EXTENDED_ARM_POSES[cgCase.armPoseId].shutterOpen && state.occupancyState === 'EMPTY';
        robot.setArmJoints(state.armJoints, state.shutterOpen);
      } else if (cgCase.armPoseId === 'stowed') {
        state.armJoints = [...EXTENDED_ARM_POSES.home.joints_deg];
        state.targetArmJoints = [...state.armJoints];
        state.armSmoothing = false;
        state.shutterOpen = false;
        robot.setArmJoints(state.armJoints, false);
      }
      state.isCustomArmPose = false;
    }
    syncAllUI();
    updateWeightAndCGUI();
  };

  document.getElementById('btn-collisions').onclick = () => {
    state.showCollisions = !state.showCollisions;
    document.getElementById('btn-collisions').classList.toggle('active', state.showCollisions);
    applyAllVisualStates();
  };

  document.getElementById('btn-export-glb').onclick = () => {
    const exporter = new GLTFExporter();
    const prevExp = state.explodeFactor;
    robot.applyExplodeAndLift(0, overlays.leaderLines);
    exporter.parse(
      robot.root,
      (res) => {
        const blob = new Blob([res], { type: 'model/gltf-binary' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'hybrid_robot_rev3_simulator.glb';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        robot.applyExplodeAndLift(prevExp, overlays.leaderLines);
      },
      (err) => console.error('GLB Export Error:', err),
      { binary: true }
    );
  };
  document.getElementById('btn-screenshot').onclick = () => {
    renderer.render(scene, activeCamera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = 'hybrid_robot_rev3_sim.png';
    a.click();
  };

  document.getElementById('tree-search').oninput = renderTree;
  document.getElementById('bom-search').oninput = renderBOMTable;

  // Bottom Timeline Playback
  document.getElementById('btn-sim-play').onclick = () => {
    if (state.eStopActive) return;
    state.simPlaying = true;
    state.robotTravelEnabled = true;
    syncAllUI();
  };
  document.getElementById('btn-sim-pause').onclick = () => {
    state.simPlaying = false;
    syncAllUI();
  };
  document.getElementById('btn-sim-reset').onclick = resetAllSimulation;
  document.getElementById('sel-sim-speed').onchange = (e) => {
    state.simSpeed = Number(e.target.value);
  };
  document.getElementById('sl-timeline').oninput = (e) => {
    if (state.eStopActive) return;
    state.timelineSec = Number(e.target.value);
    stepTimelinePhase(state, state.timelineSec);
    enforceSafetyInterlocks(state);
    syncAllUI();
  };

  renderTree();
  renderInspector(null);
  renderBOMTable();
  updateWeightAndCGUI();
  syncAllUI();
  setCameraView('iso', true);
}

// -----------------------------------------------------------------------------
// Animation & Physics Simulation Loop
// -----------------------------------------------------------------------------
function handleResize() {
  const w = viewportEl.clientWidth || 800;
  const h = viewportEl.clientHeight || 600;
  renderer.setSize(w, h);
  perspCam.aspect = w / h;
  perspCam.updateProjectionMatrix();
  updateOrthoFrustum();
}
window.addEventListener('resize', handleResize);

const clock = new THREE.Clock();
let uiThrottleAcc = 0;

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, clock.getDelta());
  const simDt = state.eStopActive ? 0 : rawDt * state.simSpeed;

  // 1. Camera preset cubic ease animation
  if (camAnim.active) {
    camAnim.t += rawDt / camAnim.duration;
    const u = Math.min(1, camAnim.t);
    const ease = 1 - Math.pow(1 - u, 3);
    activeCamera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    activeCamera.up.copy(camAnim.endUp);
    if (u >= 1) camAnim.active = false;
    updateOrthoFrustum();
  }

  // 2. Smooth Exploded View & Lift Interpolation
  if (Math.abs(state.explodeFactor - state.targetExplodeFactor) > 0.002) {
    state.explodeFactor += (state.targetExplodeFactor - state.explodeFactor) * Math.min(1, rawDt * 8);
  }
  robot.applyExplodeAndLift(state.explodeFactor, overlays.leaderLines);

  // 3. Mission Timeline Playback
  if (state.simPlaying && !state.eStopActive) {
    state.timelineSec = (state.timelineSec + simDt) % state.timelineDuration;
    stepTimelinePhase(state, state.timelineSec);
    enforceSafetyInterlocks(state);
  }

  // 4. Smooth Arm Joint Interpolation
  if (!state.eStopActive && state.armSmoothing) {
    let maxErr = 0;
    for (let i = 0; i < 6; i++) {
      const diff = state.targetArmJoints[i] - state.armJoints[i];
      maxErr = Math.max(maxErr, Math.abs(diff));
      state.armJoints[i] += diff * Math.min(1, rawDt * 7.5);
    }
    if (maxErr < 0.25) {
      state.armJoints = [...state.targetArmJoints];
      state.armSmoothing = false;
    }
    syncArmUI();
  }
  robot.setArmJoints(state.armJoints, state.shutterOpen);

  // 5. Orin Nano Cooling Fan
  if (robot.elecRefs.orinFan && !state.eStopActive) {
    robot.elecRefs.orinFan.rotation.y += rawDt * 18;
  }

  // 6. Scrubber Brushes & PVA Roller
  if (state.brushesSpinning && !state.eStopActive) {
    robot.scrubAnim.brushes.forEach((b, idx) => {
      if (state.brushesEnabled[idx]) {
        b.rotation.y += (b.userData.spinDir || 1) * simDt * 9.0;
      }
    });
    if (robot.scrubAnim.roller) robot.scrubAnim.roller.rotation.z += simDt * 5.0;
  }

  // 7. Swerve Crab Sweep & Robot Floor Motion
  if (state.crabDemo && !state.eStopActive) {
    const ang = Math.sin(clock.elapsedTime * 1.1) * 90;
    state.swerveAngleDeg = Math.round(ang);
    robot.setSwerveAngle(state.swerveAngleDeg);
  }

  const activeSpeed = state.eStopActive ? 0 : state.driveSpeedMps;
  if (Math.abs(activeSpeed) > 0.002) {
    // Wheel spin rate (radius 52 mm)
    robot.spinDriveWheels((activeSpeed * simDt) / 0.052);
    robot.updatePassiveCastors(state.swerveAngleDeg, activeSpeed, 0, simDt);

    if (state.robotTravelEnabled) {
      const steerRad = (state.swerveAngleDeg * Math.PI) / 180;
      const moveHeading = state.robotYawRad + steerRad;
      let nextX = state.robotWorldX + Math.cos(moveHeading) * activeSpeed * simDt;
      let nextZ = state.robotWorldZ - Math.sin(moveHeading) * activeSpeed * simDt;

      // Keep robot gently looping inside the 6m x 6m lab floor boundary
      if (Math.hypot(nextX, nextZ) > 2.6) {
        state.robotYawRad += simDt * 1.1;
        nextX = state.robotWorldX + Math.cos(state.robotYawRad) * activeSpeed * simDt;
        nextZ = state.robotWorldZ - Math.sin(state.robotYawRad) * activeSpeed * simDt;
      }
      const dx = nextX - state.robotWorldX;
      const dz = nextZ - state.robotWorldZ;
      state.robotWorldX = nextX;
      state.robotWorldZ = nextZ;
      robot.root.position.set(state.robotWorldX, 0, state.robotWorldZ);
      robot.root.rotation.y = state.robotYawRad;

      if (state.followRobotCamera && !camAnim.active) {
        activeCamera.position.x += dx;
        activeCamera.position.z += dz;
        controls.target.x += dx;
        controls.target.z += dz;
      }

      overlays.recordRobotMotion(
        robot.root.position,
        state.robotYawRad,
        state.brushesSpinning && !state.scrubberLifted
      );
    }
  }
  overlays.updateVelocityArrows(true, state.swerveAngleDeg, activeSpeed);

  // 8. Chemical Dispensing Depletion & Segregated Flow Pulses
  let anyPumping = false;
  if (!state.eStopActive) {
    Object.entries(state.pumpsActive).forEach(([tid, active]) => {
      if (active) {
        anyPumping = true;
        const spec = TANK_SPECS[tid];
        state.tankLevels[tid] = Math.max(0, state.tankLevels[tid] - (spec.rateLps * simDt) / spec.capL);
      }
    });
    if (anyPumping) {
      enforceSafetyInterlocks(state);
      robot.setTankFillLevels(state.tankLevels);
    }
  }
  overlays.updateFluidPulses(state.eStopActive ? {} : state.pumpsActive, clock.elapsedTime);

  // 9. Forward Kinematics Triad & Trail
  const fkData = robot.getArmForwardKinematics();
  overlays.updateFKVisuals(state.showFK, fkData);

  // 10. Throttled HUD & Telemetry Refresh (~12 Hz)
  uiThrottleAcc += rawDt;
  if (uiThrottleAcc > 0.08) {
    uiThrottleAcc = 0;
    document.getElementById('tel-base').textContent = `X:${(state.robotWorldX * 1000).toFixed(0)} Y:${(-state.robotWorldZ * 1000).toFixed(0)} mm · Yaw:${((state.robotYawRad * 180) / Math.PI).toFixed(0)}°`;
    document.getElementById('tel-speed').textContent = `${activeSpeed.toFixed(2)} m/s · Steer:${state.swerveAngleDeg}°`;
    const fkStr = `X:${fkData.tip_mm[0].toFixed(1)} Y:${fkData.tip_mm[1].toFixed(1)} Z:${fkData.tip_mm[2].toFixed(1)} mm`;
    document.getElementById('tel-fk').textContent = fkStr;
    document.getElementById('arm-fk-xyz').textContent = fkStr;
    document.getElementById('tel-shutter').textContent = `${state.shutterOpen ? 'OPEN' : 'CLOSED'} (Occ: ${state.occupancyState})`;

    if (anyPumping || state.armSmoothing || state.simPlaying) {
      syncTankCardsUI();
      updateWeightAndCGUI();
      document.getElementById('sl-timeline').value = state.timelineSec.toFixed(1);
      document.getElementById('val-timeline').textContent = `${state.timelineSec.toFixed(1)}s / ${state.timelineDuration.toFixed(1)}s`;
      document.getElementById('sim-status-msg').textContent = state.statusLog;
    }
    if (state.showBBox && state.selectedId) {
      overlays.updateSelectedBBox(true, state.selectedId);
    }
  }

  controls.update();
  renderer.render(scene, activeCamera);
}

initUI();
handleResize();
animate();
