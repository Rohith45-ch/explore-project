import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import DB from '../../../REV3_COMPONENT_DATABASE.json';
import { buildCompleteRobot } from '../models/robotBuilder.js';
import { MM } from '../models/helpers.js';
import { createEngineeringOverlays } from '../sim/overlays.js';
import { createWashroomScene, ROOM } from '../sim/washroomScene.js';
import {
  getMissionFrame,
  MISSION_DURATION,
  HOME as MISSION_HOME,
  READY as MISSION_READY,
  evaluateToolPickupFrame,
  getFixtureOperationPlan,
  solveArmIK,
  POD_COORDS,
} from '../sim/missionCycle.js';
import {
  OPERATION_MODES,
  TANK_SPECS,
  allTanks,
  JOINT_LIMITS,
  EXTENDED_ARM_POSES,
  FIXTURE_PROFILES,
  validateChemicalDispense,
  createSimulationState,
  enforceSafetyInterlocks,
  applyOperationMode,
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
    key: '1. Robotic Arm & 6-Hose System',
    match: (c) => c.subsystem === 'Robotic Arm (V2)' && c.id !== 'ARM-CAM' && c.id !== 'ARM-SHT',
  },
  {
    key: '2. Camera, Sensors & Tank Display',
    match: (c) => ['CAM-V1', 'ARM-CAM', 'ARM-SHT', 'SEN-TOP', 'LGT-ARM', 'DSP-TANKS'].includes(c.id),
  },
  {
    key: '3. Rounded Shell, Base & Bumper',
    match: (c) => c.subsystem === 'Structure & Chassis',
  },
  {
    key: '4. Electronics & Computing',
    match: (c) => ['ELC-B2-ENC', 'ELC-ORIN', 'ELC-STM32', 'ELC-4G', 'RTE-DATA', 'ELC-MDRV'].includes(c.id),
  },
  {
    key: '5. Chemical Storage (31 L) & Pods',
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
    key: '7. Floor Scrubber & Dry Vacuum',
    match: (c) => c.subsystem === 'Floor Scrubber (V1)' || c.subsystem === 'Dry Vacuum System' || c.id.startsWith('VAC-'),
  },
  {
    key: '8. Drive & Steering System',
    match: (c) => c.subsystem === 'Mobility System',
  },
  {
    key: '9. Clean Water & Rear Wiper',
    match: (c) => c.subsystem === 'Clean Water & Squeegee',
  },
];

const state = createSimulationState(DB);
// Rev 3.1b defaults: clean view, robot fully covered
state.showDimensions = false;
state.showCG = false;
state.showFK = false;
state.shellOpacity = 1.0;
state.doorOpen = 0;
state.tool = null;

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

const transformControls = new TransformControls(activeCamera, renderer.domElement);
transformControls.setSize(0.62);
const tcHelper = transformControls.getHelper();
tcHelper.visible = false;
scene.add(tcHelper);
let repositionJustDragged = false;
transformControls.addEventListener('dragging-changed', (ev) => {
  controls.enabled = !ev.value;
  if (!ev.value) repositionJustDragged = true;
});
transformControls.addEventListener('objectChange', () => {
  const grp = transformControls.object;
  if (!grp || !grp.userData.baseLocalPos) return;
  if (transformControls.mode === 'translate') {
    const base = grp.userData.baseLocalPos;
    const exp = grp.userData.explodeVec || new THREE.Vector3();
    const liftY = grp.userData.liftOffsetY || 0;
    if (!grp.userData.userOffset) grp.userData.userOffset = new THREE.Vector3();
    grp.userData.userOffset.set(
      grp.position.x - (base.x + exp.x * state.explodeFactor),
      grp.position.y - (base.y + exp.y * state.explodeFactor + liftY),
      grp.position.z - (base.z + exp.z * state.explodeFactor)
    );
  } else if (transformControls.mode === 'rotate') {
    grp.userData.hasUserRot = true;
    if (!grp.userData.userRot) grp.userData.userRot = new THREE.Euler();
    grp.userData.userRot.copy(grp.rotation);
  }
  const el = document.getElementById('insp-user-offset');
  if (el && grp.userData.userOffset) {
    const o = grp.userData.userOffset;
    el.textContent = `(${(o.x * 1000).toFixed(0)}, ${(-o.z * 1000).toFixed(0)}, ${(o.y * 1000).toFixed(0)}) mm`;
  }
  updateWeightAndCGUI();
});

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
const washroom = createWashroomScene(scene);
state.showWashroom = true;
state.timelineDuration = MISSION_DURATION;
state.pressDepth = 0;
state.missionHold = false;
state.lastMissionSeg = -1;
state.reachWarn = false;
const missionStatus = { phase: '', target: '—' };
const keysDown = new Set();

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
    case 'mission':
      // Wide chase view from behind-left of the robot, looking toward the fixtures
      // Chase view from the robot's LEFT (the arm side, because of the shoulder offset)
      target.copy(new THREE.Vector3(0.65, 0.6, 0.1).add(offset));
      pos = new THREE.Vector3(-0.75, 1.75, -2.05).add(offset);
      break;
    case 'iso':
    default:
      // Close robot view from the left-front (arm side), clear of the fixtures
      target.copy(new THREE.Vector3(0.15, 0.6, 0).add(offset));
      pos = new THREE.Vector3(0.55, 1.25, -1.75).add(offset);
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
  transformControls.camera = activeCamera;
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
    const isShell = Boolean(mesh.userData.isShell || comp?.id === 'STR-03' || comp?.id === 'STR-BASE');
    const isSleeve = Boolean(mesh.userData.isSleeve || comp?.id === 'ARM-SLEEVE');
    const isSelected = state.selectedId && isDescendantOfComponent(cid, state.selectedId);
    const isHovered = state.hoveredId && isDescendantOfComponent(cid, state.hoveredId);

    let isIsolatedMatch = true;
    if (state.isolatedId) {
      isIsolatedMatch = isDescendantOfComponent(cid, state.isolatedId);
    } else if (state.isolatedSubsystem) {
      isIsolatedMatch = comp?.subsystem === state.isolatedSubsystem;
    }

    mesh.visible = !isHidden && !mesh.userData.forceHidden && !(isSleeve && state.armSleeveVisible === false);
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
      } else if (isSleeve && state.transparencyMode) {
        m.transparent = true;
        m.opacity = 0.16;
        m.depthWrite = false;
      } else if (isShell) {
        const op = state.transparencyMode ? 0.14 : state.shellOpacity;
        m.transparent = op < 0.999;
        m.opacity = op;
        m.depthWrite = op >= 0.999;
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
    if ((state.transparencyMode || state.shellOpacity < 0.85) && (h.object.userData.isShell || cid === 'STR-03' || cid === 'STR-BASE')) continue;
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

function pickFixtureAt(clientX, clientY) {
  if (!state.showWashroom || !washroom.fixtureMeshes?.length) return null;
  setPointerFromEvent(clientX, clientY);
  const hits = raycaster.intersectObjects(washroom.fixtureMeshes, false).filter((h) => h.object.visible);
  if (!hits.length) return null;
  const rHits = raycaster.intersectObjects(robot.allMeshes.filter((m) => m.visible && !m.userData.isSimOverlay), false);
  if (rHits.length && rHits[0].distance < hits[0].distance - 0.02) return null;
  return hits[0].object.userData.fixtureId || null;
}

function pickPointForMeasure(clientX, clientY) {
  setPointerFromEvent(clientX, clientY);
  const targets = [...robot.allMeshes.filter((m) => m.visible && !m.userData.isSimOverlay), floorStage];
  const hits = raycaster.intersectObjects(targets, false);
  return hits.length ? hits[0].point.clone() : null;
}

renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons !== 0 || state.measureMode || transformControls.dragging) {
    tooltipEl.style.display = 'none';
    if (state.measureMode) renderer.domElement.style.cursor = 'crosshair';
    return;
  }
  const fId = pickFixtureAt(e.clientX, e.clientY);
  const cid = fId ? null : pickComponentAt(e.clientX, e.clientY);
  if (cid !== state.hoveredId) {
    state.hoveredId = cid;
    applyAllVisualStates();
  }
  if (fId && FIXTURE_PROFILES[fId]) {
    const prof = FIXTURE_PROFILES[fId];
    const rect = viewportEl.getBoundingClientRect();
    tooltipEl.innerHTML = `<div class="tt-title">Click to Clean: ${prof.label}</div><div class="tt-sub">${prof.toolName} · ${TANK_SPECS[state.dosingConfig[fId]?.chemId || prof.defaultChem].short}</div>`;
    tooltipEl.style.display = 'block';
    tooltipEl.style.left = `${Math.min(rect.width - 275, Math.max(12, e.clientX - rect.left + 14))}px`;
    tooltipEl.style.top = `${Math.min(rect.height - 68, Math.max(12, e.clientY - rect.top + 14))}px`;
    renderer.domElement.style.cursor = 'pointer';
  } else if (cid && compById[cid]) {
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
  if (repositionJustDragged) {
    repositionJustDragged = false;
    return;
  }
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

  const fixtureId = pickFixtureAt(e.clientX, e.clientY);
  if (fixtureId) {
    selectFixtureAndRun(fixtureId, true);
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
  if (state.repositionMode) {
    if (id && robot.componentMap[id]) {
      transformControls.attach(robot.componentMap[id]);
      tcHelper.visible = true;
    } else {
      transformControls.detach();
      tcHelper.visible = false;
      state.repositionMode = false;
    }
  }
  applyAllVisualStates();
  renderInspector(id);
  highlightTreeItem(id);
  document.body.classList.add('right-open');
  switchRightTab('inspector');
  handleResize();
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
  rootHdr.innerHTML = `<span>HYBRID ROBOT REV 3.0 (${DB.components.length})</span><span class="pill-mini">640×430×1120</span>`;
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
  if (comp.id.startsWith('TNK-')) {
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
  if (comp.id === 'DSP-TANKS') {
    const tot = Object.entries(TANK_SPECS).reduce((a, [tid, sp]) => a + (state.tankLevels[tid] ?? 1) * sp.capL, 0);
    return `LIVE TANK MONITOR · ${tot.toFixed(1)} / 31.0 L Total Remaining`;
  }
  if (comp.id === 'VAC-NOZ' || comp.id === 'VAC-MTR' || comp.id === 'VAC-BOX' || comp.id === 'VAC-DUCT') {
    return state.dryVacuumActive ? 'DRY VACUUM ACTIVE · Nozzle Extended (+88 mm)' : 'STOWED INSIDE LOWER BUMPER';
  }
  if (comp.id === 'ARM-SLEEVE' || comp.id === 'ARM-HOSE-6') {
    return `6 Segregated Lines Inside ${state.armSleeveVisible ? 'Protective Sleeve (ACTIVE)' : 'Exposed Inspection Mode'}`;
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

  const grp = robot.componentMap[comp.id];
  const off = grp?.userData?.userOffset || new THREE.Vector3();
  const isT = state.repositionMode === 'translate' && transformControls.object === grp;
  const isR = state.repositionMode === 'rotate' && transformControls.object === grp;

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
      <div class="reposition-box">
        <div style="font-size:10px;font-weight:700;color:#7dd3fc;margin-bottom:4px;">REPOSITION COMPONENT (DRAG 3D GIZMO)</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <button id="btn-repose-move" class="btn-sm ${isT ? 'active' : ''}" style="flex:1;">Move XYZ</button>
          <button id="btn-repose-rot" class="btn-sm ${isR ? 'active' : ''}" style="flex:1;">Rotate</button>
          <button id="btn-repose-reset" class="btn-sm btn-warn">Reset Pos</button>
        </div>
        <div class="spec-row" style="margin-top:4px;"><span class="sk">User Offset (X,Y,Z)</span><span id="insp-user-offset" class="sv">(${(off.x * 1000).toFixed(0)}, ${(-off.z * 1000).toFixed(0)}, ${(off.y * 1000).toFixed(0)}) mm</span></div>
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
  panel.querySelector('#btn-repose-move').onclick = () => {
    setComponentRepositionMode(isT ? 'off' : 'translate', comp.id);
    renderInspector(comp.id);
  };
  panel.querySelector('#btn-repose-rot').onclick = () => {
    setComponentRepositionMode(isR ? 'off' : 'rotate', comp.id);
    renderInspector(comp.id);
  };
  panel.querySelector('#btn-repose-reset').onclick = () => {
    resetComponentReposition(comp.id);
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
        <div><b>Path:</b> ${spec.outlet} · <b>Force:</b> ${spec.sprayForce || 'Calibrated'}</div>
      </div>
      <div class="tank-ctrl">
        <input id="sl-tank-${tid}" type="range" min="0" max="100" value="100" style="flex:1;accent-color:${spec.color};"/>
        <span id="val-tank-${tid}" class="sv" style="min-width:95px;font-family:monospace;">100% · ${spec.capL.toFixed(2)} L</span>
      </div>
      <label class="chk-item" style="margin-top:4px;"><input type="checkbox" id="chk-hose-${tid}" checked/> Fluid Hose / Valve Connected</label>
    `;
    wrap.appendChild(card);

    card.querySelector(`#sl-tank-${tid}`).oninput = (e) => {
      state.tankLevels[tid] = Number(e.target.value) / 100;
      enforceSafetyInterlocks(state);
      const actChem = Object.keys(state.pumpsActive).find((k) => state.pumpsActive[k]) || null;
      robot.setTankFillLevels(state.tankLevels, actChem);
      syncTankCardsUI();
      updateWeightAndCGUI();
      syncFixtureTaskUI();
    };

    card.querySelector(`#chk-hose-${tid}`).onchange = (e) => {
      state.hoseConnected[tid] = e.target.checked;
      enforceSafetyInterlocks(state);
      syncTankCardsUI();
      syncFixtureTaskUI();
      syncAllUI();
    };

    card.querySelector(`#btn-pump-${tid}`).onclick = () => {
      if (state.eStopActive) return;
      const v = !state.pumpsActive[tid]
        ? validateChemicalDispense(state, tid)
        : { ok: true };
      if (!v.ok) {
        state.statusLog = v.reason;
        syncAllUI();
        return;
      }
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
    const chk = document.getElementById(`chk-hose-${tid}`);
    if (sl) sl.value = Math.round(fill * 100);
    if (vl) vl.textContent = `${Math.round(fill * 100)}% · ${(fill * spec.capL).toFixed(2)} L`;
    if (chk) chk.checked = state.hoseConnected ? state.hoseConnected[tid] !== false : true;
    if (btn) {
      const on = Boolean(state.pumpsActive[tid]);
      const hoseOk = !state.hoseConnected || state.hoseConnected[tid] !== false;
      btn.textContent = on ? 'Dispense: ON' : 'Dispense: OFF';
      btn.classList.toggle('active', on);
      btn.disabled = state.eStopActive || fill <= 0.005 || !hoseOk;
    }
  });
}

function updateWeightAndCGUI() {
  // Liquid mass at 1 kg/L proxy across all five tanks (T1-T4 + clean water)
  const liqMass = Object.entries(TANK_SPECS).reduce((acc, [tid, sp]) => acc + (state.tankLevels[tid] ?? 0) * sp.capL, 0);
  const liqCap = Object.values(TANK_SPECS).reduce((acc, sp) => acc + sp.capL, 0);
  const fillAvg = liqMass / liqCap;

  // The documented CG table (REV3_WEIGHT_AND_CG_ANALYSIS.md) predates the squeegee /
  // clean-water change, so the live proxy is always used now.
  const est = robot.computeEstimatedDynamicCG(DB, state.tankLevels);
  const displayData = {
    mass: est.totalMass_kg,
    cg: est.cg_mm,
    zmp: [est.cg_mm[0], est.cg_mm[1]],
    margin: est.minMargin_mm,
    tilt: est.staticTilt_deg,
    fr: `${(((246 + est.cg_mm[0]) / 492) * 100).toFixed(1)} / ${(((246 - est.cg_mm[0]) / 492) * 100).toFixed(1)}`,
    lr: `${(((142 + est.cg_mm[1]) / 284) * 100).toFixed(1)} / ${(((142 - est.cg_mm[1]) / 284) * 100).toFixed(1)}`,
    notes: 'Live proxy from DB component masses + compact 600×406×976 mm Cleanibot-C5 31 L liquid payload (15L water + 7L neutral + 6L HOCl + 2L acid + 1L fragrance) + active CG balance.',
  };
  const modeBanner = `<span class="badge badge-ESTIMATE">ESTIMATED CG PROXY</span> Unverified — not validated dynamics`;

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
  if (barLiq) barLiq.style.width = `${(liqMass / displayData.mass) * 100 * 0.9}%`;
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
  document.getElementById('btn-dry-vac')?.classList.toggle('active', state.dryVacuumActive);
  const btnVac = document.getElementById('btn-dry-vac');
  if (btnVac) btnVac.textContent = state.dryVacuumActive ? 'Dry Vacuum: ON (Sucking)' : 'Dry Vacuum: OFF';
  const vacTxt = document.getElementById('vac-status-txt');
  if (vacTxt) vacTxt.textContent = state.dryVacuumActive ? 'Extended +88 mm · Sucking Dust into Box' : 'Stowed Inside Lower Bumper';
  const btnSqg = document.getElementById('btn-squeegee-down');
  if (btnSqg) {
    const sqDown = state.squeegeeDown ?? !state.scrubberLifted;
    btnSqg.classList.toggle('active', sqDown);
    btnSqg.textContent = sqDown ? 'Rear Wiper: DOWN' : 'Rear Wiper: UP';
  }
  const chkSleeve = document.getElementById('chk-arm-sleeve');
  if (chkSleeve) chkSleeve.checked = state.armSleeveVisible !== false;
  document.getElementById('btn-crab-demo').classList.toggle('active', state.crabDemo);
  document.getElementById('btn-travel-toggle').classList.toggle('active', state.robotTravelEnabled);
  document.getElementById('btn-follow-cam').classList.toggle('active', state.followRobotCamera);
  document.getElementById('btn-washroom').classList.toggle('active', state.showWashroom);
  document.getElementById('btn-led').classList.toggle('active', Boolean(state.ledManual));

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
  const runBtn = document.getElementById('btn-run-main');
  runBtn.textContent = state.simPlaying ? '❚❚ Pause' : (state.timelineSec > 0.1 && state.timelineSec < MISSION_DURATION - 0.5 ? '▶ Resume' : '▶ Run full cleaning');
  runBtn.classList.toggle('active', state.simPlaying);
  document.getElementById('sl-timeline').value = state.timelineSec.toFixed(1);
  document.getElementById('val-timeline').textContent = `${state.timelineSec.toFixed(1)}s / ${state.timelineDuration.toFixed(1)}s`;
  document.getElementById('sim-status-msg').textContent = state.statusLog;

  const actChem = Object.keys(state.pumpsActive).find((k) => state.pumpsActive[k]) || null;
  // Sync always-visible Quick Ops ribbon
  document.querySelectorAll('[data-q-fix]').forEach((b) => {
    b.classList.toggle('active', b.dataset.qFix === state.selectedFixtureId);
  });
  const isAtHome = state.armJoints.every((v, i) => Math.abs(v - MISSION_HOME[i]) < 6) && !state.activeToolPickup && !state.activeFixtureJob;
  document.querySelectorAll('[data-q-brush]').forEach((b) => {
    const val = b.dataset.qBrush;
    b.classList.toggle('active', val === 'stowed' ? isAtHome : (!isAtHome && state.tool === val));
  });
  document.querySelectorAll('[data-q-chem]').forEach((b) => {
    const val = b.dataset.qChem;
    b.classList.toggle('active', val === 'OFF' ? !actChem : Boolean(state.pumpsActive[val]));
  });
  document.getElementById('q-btn-vac')?.classList.toggle('active', state.dryVacuumActive);
  document.getElementById('q-btn-scrub')?.classList.toggle('active', state.brushesSpinning);
  document.getElementById('q-btn-sqg')?.classList.toggle('active', state.squeegeeDown ?? !state.scrubberLifted);

  robot.setScrubberLift(state.scrubberLifted);
  robot.setSwerveAngle(state.swerveAngleDeg);
  robot.setTankFillLevels(state.tankLevels, actChem);
  robot.setSprayActive(Boolean(state.pumpsActive['TNK-T1'] || state.pumpsActive['TNK-CW']) && !state.eStopActive);
  overlays.scrubContactZone.visible = !state.scrubberLifted && state.brushesSpinning;
  overlays.baseFrustum.group.visible = state.showBaseCamFrustum;
  overlays.armFrustum.group.visible = state.showArmCamFrustum && state.shutterOpen;
  overlays.baseFrustum.depthGrid.visible = state.showDepthGrid;
  overlays.armFrustum.depthGrid.visible = state.showDepthGrid;
  overlays.simEnvGroup.visible = state.showSimEnv;
  overlays.obstacleGroup.visible = state.showSimEnv && state.occupancyState !== 'EMPTY';

  syncArmUI();
  syncTankCardsUI();
  syncFixtureTaskUI();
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
  washroom.reset();
  state.pressDepth = 0;
  state.missionArmSpray = null;
  state.missionHold = false;
  state.lastMissionSeg = -1;
  missionStatus.target = '—';
  missionStatus.phase = '';
  state.ledManual = false;
  state.tool = 'red';
  robot.setTool('red');
  state.squeegeeDown = undefined;
  state.rinsePass = false;
  robot.setSqueegeeDown(true);
  robot.setPodTools({ 'POD-1': true, 'POD-2': false, 'POD-3': true });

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
  state.tankLevels = allTanks(1);
  state.hoseConnected = allTanks(true);
  state.dryVacuumActive = false;
  state.activeFixtureJob = null;
  state.activeToolPickup = null;
  state.lastCompletedDose = null;
  state.selectedFixtureId = null;
  washroom.selectFixture?.(null);
  resetComponentReposition(null);
  setComponentRepositionMode('off');
  state.timelineDuration = MISSION_DURATION;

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

// -----------------------------------------------------------------------------
// Mission frame application (full washroom cycle) & keyboard manual drive
// -----------------------------------------------------------------------------
function setRobotPose(x, z, yaw) {
  const dx = x - state.robotWorldX;
  const dz = z - state.robotWorldZ;
  state.robotWorldX = x;
  state.robotWorldZ = z;
  state.robotYawRad = yaw;
  robot.root.position.set(x, 0, z);
  robot.root.rotation.y = yaw;
  if (state.followRobotCamera) {
    const d = new THREE.Vector3(dx, 0, dz);
    if (camAnim.active) {
      // keep a running camera transition locked onto the moving robot too
      [camAnim.startPos, camAnim.endPos, camAnim.startTarget, camAnim.endTarget].forEach((v) => v.add(d));
    }
    activeCamera.position.add(d);
    controls.target.add(d);
  }
}

const FIXTURE_NAMES = { sink: 'Sink basin', mirror: 'Mirror', wc: 'WC rim', urinal: 'Urinal' };

function applyMissionFrame(fr, dt) {
  if (state.eStopActive) return;
  const hold = fr.needsEmpty && state.occupancyState !== 'EMPTY';
  const prevMode = state.mode;
  state.mode = fr.mode;
  setRobotPose(fr.pose.x, fr.pose.z, fr.pose.yaw);
  state.swerveAngleDeg = fr.steerDeg;
  robot.setSwerveAngle(fr.steerDeg);
  state.driveSpeedMps = Math.abs(fr.speed) > 0.002 ? fr.speed : 0;
  if (dt > 0) {
    robot.spinDriveWheels((fr.speed * dt) / 0.052);
    robot.updatePassiveCastors(fr.steerDeg, fr.speed, fr.yawRate, dt);
  }
  state.scrubberLifted = !fr.scrubDown;
  state.dryVacuumActive = hold ? false : Boolean(fr.dryVacuum);
  state.squeegeeDown = fr.squeegeeDown;
  state.rinsePass = fr.rinse;
  robot.setSqueegeeDown(fr.squeegeeDown);
  robot.setPodTools(fr.podTools);
  state.brushesSpinning = fr.brushesOn;
  state.brushesEnabled = [true, true, true, true];
  robot.setScrubberLift(state.scrubberLifted);

  Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
  state.missionArmSpray = null;
  state.showBaseCamFrustum = fr.mode === 'AUTONOMOUS_NAV' || fr.scan;

  if (hold) {
    state.armJoints = [...MISSION_HOME];
    state.shutterOpen = false;
    state.pressDepth = 0;
    state.statusLog = `[${state.timelineSec.toFixed(1)}s] HOLD — stall occupancy ${state.occupancyState}: arm stays stowed, shutter CLOSED, mission paused.`;
  } else {
    Object.entries(fr.pumps).forEach(([k, v]) => { if (v && state.tankLevels[k] > 0.005) state.pumpsActive[k] = true; });
    state.armJoints = [...(fr.arm.joints || MISSION_HOME)];
    state.shutterOpen = fr.shutterWanted && state.occupancyState === 'EMPTY';
    state.pressDepth = fr.arm.press || 0;
    state.reachWarn = fr.kind === 'arm' && !fr.arm.reachable;
    if (fr.arm.spray && state.pumpsActive[fr.arm.spray]) state.missionArmSpray = fr.arm.spray;
    if (fr.arm.clean && state.pressDepth > 0.5 && dt > 0) washroom.cleanFixture(fr.arm.clean, dt * 0.16);
    missionStatus.target = fr.arm.clean ? FIXTURE_NAMES[fr.arm.clean] : (fr.arm.podAction ? `Tool ${fr.arm.podAction} at pod` : (fr.kind === 'arm' ? 'Arm moving' : '—'));
    state.statusLog = `[${state.timelineSec.toFixed(1)}s / ${MISSION_DURATION.toFixed(0)}s] ${fr.phase}${state.reachWarn ? ' · WARNING: target at/over reach limit (provisional arm)' : ''}`;
  }
  state.armSmoothing = false;
  state.targetArmJoints = [...state.armJoints];
  state.doorOpen = hold ? 0 : fr.door;
  robot.setDoorOpen(state.doorOpen);
  if (fr.tool !== state.tool) { state.tool = fr.tool; robot.setTool(fr.tool); }
  missionStatus.phase = fr.phase;
  enforceSafetyInterlocks(state);
  robot.setArmJoints(state.armJoints, state.shutterOpen);
  overlays.armFrustum.group.visible = state.shutterOpen && (fr.arm.inspect || state.showArmCamFrustum);
  if (dt > 0) overlays.recordRobotMotion(robot.root.position, state.robotYawRad, state.brushesSpinning && !state.scrubberLifted);

  if (fr.segIndex !== state.lastMissionSeg || prevMode !== state.mode) {
    state.lastMissionSeg = fr.segIndex;
    syncAllUI();
  } else {
    const actChem = Object.keys(state.pumpsActive).find((k) => state.pumpsActive[k]) || null;
    robot.setTankFillLevels(state.tankLevels, actChem);
    robot.setSprayActive(Boolean(state.pumpsActive['TNK-CW'] || state.pumpsActive['TNK-T1']));
  }
}

// -----------------------------------------------------------------------------
// Reposition Gizmo Helpers, Interactive Fixture Dosing & 2s Tool Pickup
// -----------------------------------------------------------------------------
function setComponentRepositionMode(mode, id = state.selectedId) {
  if (mode === 'off' || !id || !robot.componentMap[id]) {
    transformControls.detach();
    tcHelper.visible = false;
    state.repositionMode = false;
    return;
  }
  transformControls.setMode(mode);
  transformControls.attach(robot.componentMap[id]);
  tcHelper.visible = true;
  state.repositionMode = mode;
}

function resetComponentReposition(id = null) {
  const targets = id ? (robot.componentMap[id] ? [robot.componentMap[id]] : []) : Object.values(robot.componentMap);
  targets.forEach((grp) => {
    if (grp.userData.userOffset) grp.userData.userOffset.set(0, 0, 0);
    grp.userData.hasUserRot = false;
    if (grp.userData.userRot) grp.userData.userRot.set(0, 0, 0);
  });
  robot.applyExplodeAndLift(state.explodeFactor, overlays.leaderLines);
  updateWeightAndCGUI();
}

const TOOL_LABELS = {
  red: 'WC Bowl Brush (Red)',
  urinal: 'Curved Urinal Brush',
  blue: 'Contoured Sink Pad (Blue)',
  squeegee: 'Mirror Squeegee Blade',
};

function syncFixtureTaskUI() {
  const fid = state.selectedFixtureId;
  const prof = fid ? FIXTURE_PROFILES[fid] : null;
  document.querySelectorAll('[data-fixture]').forEach((b) => {
    b.classList.toggle('active', b.dataset.fixture === fid);
  });
  const fName = document.getElementById('task-fixture-name');
  const tName = document.getElementById('task-tool-name');
  const selChem = document.getElementById('sel-task-chem');
  const slDose = document.getElementById('sl-task-dose');
  const valDose = document.getElementById('val-task-dose');
  const calcTxt = document.getElementById('task-calc-txt');
  const dispTxt = document.getElementById('task-disp-txt');
  const dispBar = document.getElementById('task-disp-bar');
  const msgEl = document.getElementById('task-status-msg');
  if (!fName) return;

  if (!prof) {
    fName.textContent = 'None selected';
    tName.textContent = '—';
    dispTxt.textContent = '0.0 / 0.0 mL (IDLE)';
    dispBar.style.width = '0%';
    return;
  }

  const cfg = state.dosingConfig[fid] || { chemId: prof.defaultChem, targetL: prof.provisionalTargetL };
  const chemSpec = TANK_SPECS[cfg.chemId];
  fName.textContent = `${prof.label} (${prof.operationName})`;
  tName.textContent = prof.toolName;
  selChem.value = cfg.chemId;
  slDose.value = Math.round(cfg.targetL * 1000);
  valDose.textContent = `${Math.round(cfg.targetL * 1000)} mL`;
  const dur = cfg.targetL / Math.max(0.0001, chemSpec.rateLps);
  calcTxt.textContent = `${(chemSpec.rateLps * 1000).toFixed(1)} mL/s · ${dur.toFixed(2)} s`;

  const job = state.activeFixtureJob;
  if (job && job.fixtureId === fid) {
    const pct = Math.min(100, (job.dispensedL / Math.max(1e-5, job.targetL)) * 100);
    dispTxt.textContent = `${(job.dispensedL * 1000).toFixed(1)} / ${(job.targetL * 1000).toFixed(0)} mL (${job.stage.toUpperCase()})`;
    dispBar.style.width = `${pct.toFixed(1)}%`;
  } else if (state.lastCompletedDose && state.lastCompletedDose.fixtureId === fid) {
    const d = state.lastCompletedDose;
    dispTxt.textContent = d.ok
      ? `${(d.dispensedL * 1000).toFixed(1)} / ${(d.targetL * 1000).toFixed(0)} mL (COMPLETE)`
      : `0.0 / ${(cfg.targetL * 1000).toFixed(0)} mL (BLOCKED)`;
    dispBar.style.width = d.ok ? '100%' : '0%';
  } else {
    dispTxt.textContent = `0.0 / ${(cfg.targetL * 1000).toFixed(0)} mL (READY)`;
    dispBar.style.width = '0%';
  }

  const safety = validateChemicalDispense(state, cfg.chemId);
  const compatWarning = !prof.compatibleChems.includes(cfg.chemId)
    ? `Compatibility note: ${chemSpec.short} is outside nominal ${prof.label} profile (${prof.compatibleChems.map((k) => TANK_SPECS[k].short).join(', ')}). `
    : '';
  if (!safety.ok) {
    msgEl.className = 'notice-err';
    msgEl.innerHTML = `<b>${safety.reason}</b>`;
  } else if (state.lastCompletedDose && !state.lastCompletedDose.ok && state.lastCompletedDose.fixtureId === fid) {
    msgEl.className = 'notice-err';
    msgEl.textContent = state.lastCompletedDose.message;
  } else if (state.lastCompletedDose && state.lastCompletedDose.ok && state.lastCompletedDose.fixtureId === fid && (!job || job.fixtureId !== fid)) {
    msgEl.className = 'notice-ok';
    msgEl.textContent = state.lastCompletedDose.message;
  } else {
    msgEl.className = 'notice-info';
    msgEl.innerHTML = `${compatWarning}${prof.note}`;
  }
}

function selectFixtureAndRun(fixtureId, autoRun = true) {
  if (!FIXTURE_PROFILES[fixtureId]) return;
  state.selectedFixtureId = fixtureId;
  if (!state.showWashroom) {
    state.showWashroom = true;
    washroom.setVisible(true);
  }
  washroom.selectFixture?.(fixtureId);
  document.body.classList.add('right-open');
  switchRightTab('clean');
  handleResize();
  syncFixtureTaskUI();
  if (autoRun) startFixtureCleaningJob(fixtureId);
}

function startToolPickupJob(podId, toolKind, action = 'pick') {
  if (state.eStopActive) return;
  state.simPlaying = false;
  state.activeFixtureJob = null;
  state.armSmoothing = false;
  state.activeToolPickup = {
    podId,
    toolKind,
    action,
    t: 0,
    dur: 2.0,
    fromJoints: [...state.armJoints],
    swapped: false,
  };
  const stEl = document.getElementById('tool-pickup-status');
  if (stEl) stEl.textContent = `${action === 'pick' ? 'Picking' : 'Returning'} ${TOOL_LABELS[toolKind] || 'tool'} (~2.0 s)...`;
  state.statusLog = `Top arm executing smooth ~2.0 s ${action} at ${podId}...`;
  syncAllUI();
}

function startFixtureCleaningJob(fixtureId) {
  if (state.eStopActive) {
    state.statusLog = 'Reset E-STOP before starting fixture cleaning.';
    syncAllUI();
    return;
  }
  const prof = FIXTURE_PROFILES[fixtureId];
  const cfg = state.dosingConfig[fixtureId] || { chemId: prof.defaultChem, targetL: prof.provisionalTargetL };
  const val = validateChemicalDispense(state, cfg.chemId);
  if (!val.ok) {
    state.lastCompletedDose = { ok: false, fixtureId, message: val.reason };
    state.statusLog = val.reason;
    syncAllUI();
    return;
  }
  if (!prof.compatibleChems.includes(cfg.chemId) && cfg.chemId === 'TNK-T3' && fixtureId === 'mirror') {
    const msg = 'SAFETY BLOCK: Acid Descaler cannot be used on Mirror/Glass surfaces.';
    state.lastCompletedDose = { ok: false, fixtureId, message: msg };
    state.statusLog = msg;
    syncAllUI();
    return;
  }

  state.simPlaying = false;
  state.activeToolPickup = null;
  state.brushesSpinning = false;
  state.dryVacuumActive = false;
  state.scrubberLifted = true;
  state.mode = 'ARM_CLEANING';
  Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });

  const plan = getFixtureOperationPlan(fixtureId);
  const dist = Math.hypot(plan.pose.x - state.robotWorldX, plan.pose.z - state.robotWorldZ);
  const approachDur = Math.max(0.45, Math.min(2.2, dist / 0.55));
  const rate = TANK_SPECS[cfg.chemId].rateLps;

  state.activeFixtureJob = {
    fixtureId,
    chemId: cfg.chemId,
    targetL: cfg.targetL,
    dispensedL: 0,
    flowLps: rate,
    durationSec: cfg.targetL / rate,
    stage: dist > 0.04 ? 'approach' : (state.tool !== prof.toolKind ? 'pickup' : 'move_to_fixture'),
    stageT: 0,
    approachDur,
    startPose: { x: state.robotWorldX, z: state.robotWorldZ, yaw: state.robotYawRad },
    plan,
    fromJoints: [...state.armJoints],
    swappedTool: false,
  };
  missionStatus.phase = `Task: ${prof.operationName}`;
  missionStatus.target = prof.label;
  state.statusLog = `Starting ${prof.operationName} · Tool: ${prof.toolName} · Chemical: ${TANK_SPECS[cfg.chemId].short} (${(cfg.targetL * 1000).toFixed(0)} mL PROVISIONAL)`;
  syncAllUI();
}

function stepInteractiveJobs(simDt, rawDt) {
  if (state.eStopActive || simDt <= 0) return;

  // A. Manual smooth ~2.0 s tool pickup/return
  if (state.activeToolPickup) {
    const p = state.activeToolPickup;
    p.t += simDt;
    const f = evaluateToolPickupFrame(p.fromJoints, p.podId, p.action, p.t, p.dur);
    state.armJoints = f.joints;
    robot.setArmLatchEngaged(f.latchActive);
    if (f.engaged && !p.swapped) {
      p.swapped = true;
      if (p.action === 'pick') {
        state.tool = p.toolKind;
        robot.setTool(p.toolKind);
        robot.setPodTools({
          'POD-1': p.toolKind !== 'blue',
          'POD-2': p.toolKind !== 'red',
          'POD-3': p.toolKind !== 'urinal',
          'POD-4': p.toolKind !== 'squeegee',
        });
      } else {
        state.tool = null;
        robot.setTool(null);
        robot.setPodTools({ 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true });
      }
    }
    if (f.done) {
      state.armJoints = [...MISSION_READY];
      state.targetArmJoints = [...MISSION_READY];
      robot.setArmLatchEngaged(false);
      state.activeToolPickup = null;
      const stEl = document.getElementById('tool-pickup-status');
      if (stEl) stEl.textContent = p.action === 'pick' ? `Active tool: ${TOOL_LABELS[p.toolKind]} · Latched` : 'Tool returned to pod · Wrist empty';
      state.statusLog = p.action === 'pick' ? `Attached ${TOOL_LABELS[p.toolKind]} cleanly.` : 'Tool returned to holder.';
      syncAllUI();
    }
    return;
  }

  // B. Interactive Fixture Task (Click Urinal / WC / Sink / Mirror)
  const job = state.activeFixtureJob;
  if (!job) return;
  const prof = FIXTURE_PROFILES[job.fixtureId];
  job.stageT += simDt;

  if (job.stage === 'approach') {
    const u = Math.min(1, job.stageT / Math.max(0.2, job.approachDur));
    const su = u * u * (3 - 2 * u);
    const nx = job.startPose.x + (job.plan.pose.x - job.startPose.x) * su;
    const nz = job.startPose.z + (job.plan.pose.z - job.startPose.z) * su;
    const nyaw = job.startPose.yaw + (job.plan.pose.yaw - job.startPose.yaw) * su;
    setRobotPose(nx, nz, nyaw);
    state.driveSpeedMps = u < 1 ? 0.32 : 0;
    robot.spinDriveWheels((0.32 * simDt) / 0.052);
    if (u >= 1) {
      state.driveSpeedMps = 0;
      job.stage = state.tool !== prof.toolKind ? 'pickup' : 'move_to_fixture';
      job.stageT = 0;
      job.fromJoints = [...state.armJoints];
    }
    return;
  }

  if (job.stage === 'pickup') {
    const f = evaluateToolPickupFrame(job.fromJoints, job.plan.podId, 'pick', job.stageT, 2.0);
    state.armJoints = f.joints;
    robot.setArmLatchEngaged(f.latchActive);
    if (f.engaged && !job.swappedTool) {
      job.swappedTool = true;
      state.tool = prof.toolKind;
      robot.setTool(prof.toolKind);
      robot.setPodTools({
        'POD-1': prof.toolKind !== 'blue',
        'POD-2': prof.toolKind !== 'red',
        'POD-3': prof.toolKind !== 'urinal',
        'POD-4': prof.toolKind !== 'squeegee',
      });
    }
    missionStatus.phase = `Tool pickup (~2s): ${prof.toolName}`;
    if (f.done) {
      robot.setArmLatchEngaged(false);
      job.stage = 'move_to_fixture';
      job.stageT = 0;
      job.fromJoints = [...state.armJoints];
    }
    return;
  }

  if (job.stage === 'move_to_fixture') {
    const u = Math.min(1, job.stageT / 0.75);
    const su = u * u * u * (u * (u * 6 - 15) + 10);
    const firstW = job.plan.pts[0];
    const c = Math.cos(job.plan.pose.yaw);
    const s = Math.sin(job.plan.pose.yaw);
    const dx = firstW.x - job.plan.pose.x;
    const dz = firstW.z - job.plan.pose.z;
    const lx = (dx * c - dz * s) * 1000;
    const ly = -(dx * s + dz * c) * 1000;
    const lz = firstW.y * 1000;
    const targetJ = solveArmIK(lx, ly, lz, job.plan.pitch, 0, job.plan.pose).joints;
    state.armJoints = job.fromJoints.map((v, i) => v + (targetJ[i] - v) * su);
    state.shutterOpen = state.occupancyState === 'EMPTY';
    missionStatus.phase = `Aligning to ${prof.label}...`;
    if (u >= 1) {
      const check = validateChemicalDispense(state, job.chemId);
      if (!check.ok) {
        state.lastCompletedDose = { ok: false, fixtureId: job.fixtureId, message: check.reason };
        state.statusLog = check.reason;
        state.activeFixtureJob = null;
        syncAllUI();
        return;
      }
      job.stage = 'dispensing';
      job.stageT = 0;
      job.fromJoints = [...state.armJoints];
    }
    return;
  }

  if (job.stage === 'dispensing') {
    const check = validateChemicalDispense(state, job.chemId);
    if (!check.ok) {
      Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
      state.missionArmSpray = null;
      state.lastCompletedDose = { ok: false, fixtureId: job.fixtureId, message: check.reason };
      state.statusLog = check.reason;
      state.activeFixtureJob = null;
      syncAllUI();
      return;
    }

    // Activate ONLY the selected chemical pump (never all pumps!)
    Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = k === job.chemId; });
    state.missionArmSpray = job.chemId;
    state.shutterOpen = state.occupancyState === 'EMPTY';
    state.pressDepth = job.plan.depth;

    // Scrub motion back & forth over fixture points
    const pts = job.plan.pts;
    const cyc = (job.stageT * 0.75) % 2;
    const frac = cyc <= 1 ? cyc : 2 - cyc;
    const pIdx = frac * (pts.length - 1);
    const i0 = Math.min(pts.length - 2, Math.floor(pIdx));
    const wp = pts[i0].clone().lerp(pts[i0 + 1], pIdx - i0);
    const c = Math.cos(job.plan.pose.yaw);
    const s = Math.sin(job.plan.pose.yaw);
    const dx = wp.x - job.plan.pose.x;
    const dz = wp.z - job.plan.pose.z;
    state.armJoints = solveArmIK((dx * c - dz * s) * 1000, -(dx * s + dz * c) * 1000, wp.y * 1000, job.plan.pitch, 0, job.plan.pose).joints;

    // Dispense calibrated flow step & stop exactly at target volume
    const stepL = Math.min(job.targetL - job.dispensedL, job.flowLps * simDt);
    job.dispensedL += stepL;
    state.tankLevels[job.chemId] = Math.max(0, state.tankLevels[job.chemId] - stepL / TANK_SPECS[job.chemId].capL);
    washroom.cleanFixture(job.fixtureId, simDt * 0.35);
    missionStatus.phase = `Dispensing ${TANK_SPECS[job.chemId].short}: ${(job.dispensedL * 1000).toFixed(1)}/${(job.targetL * 1000).toFixed(0)} mL`;

    if (job.dispensedL >= job.targetL - 1e-5 || state.tankLevels[job.chemId] <= 0.002) {
      // Auto-stop pump & valve when target dose reached
      state.pumpsActive[job.chemId] = false;
      state.missionArmSpray = null;
      state.pressDepth = 0;
      const doneMsg = `Complete: Dispensed ${(job.dispensedL * 1000).toFixed(1)} mL of ${TANK_SPECS[job.chemId].short} in ${job.stageT.toFixed(2)} s -> Pump STOPPED & Valve CLOSED.`;
      state.lastCompletedDose = { ok: true, fixtureId: job.fixtureId, chemId: job.chemId, dispensedL: job.dispensedL, targetL: job.targetL, durationSec: job.stageT, message: doneMsg };
      state.statusLog = doneMsg;
      job.stage = 'retract';
      job.stageT = 0;
      job.fromJoints = [...state.armJoints];
      syncAllUI();
    }
    return;
  }

  if (job.stage === 'retract') {
    const u = Math.min(1, job.stageT / 0.65);
    const su = u * u * (3 - 2 * u);
    state.armJoints = job.fromJoints.map((v, i) => v + (MISSION_READY[i] - v) * su);
    if (u >= 1) {
      state.armJoints = [...MISSION_READY];
      state.targetArmJoints = [...MISSION_READY];
      state.shutterOpen = false;
      state.activeFixtureJob = null;
      syncAllUI();
    }
  }
}

function stepManualKeyboardDrive(dt) {
  state.keyDriving = false;
  if (state.eStopActive || keysDown.size === 0 || dt <= 0) return;
  let fwd = 0; let lat = 0; let rot = 0;
  if (keysDown.has('w')) fwd += 1;
  if (keysDown.has('s')) fwd -= 1;
  if (keysDown.has('a')) lat += 1; // +Y eng = left
  if (keysDown.has('d')) lat -= 1;
  if (keysDown.has('q')) rot += 1;
  if (keysDown.has('e')) rot -= 1;
  if (!fwd && !lat && !rot) return;
  state.keyDriving = true;
  const v = 0.3;
  const mag = Math.hypot(fwd, lat) || 1;
  const ex = (fwd / mag) * v;
  const ey = (lat / mag) * v;
  const yaw = state.robotYawRad + rot * 0.9 * dt;
  const c = Math.cos(yaw);
  const sn = Math.sin(yaw);
  // eng (x fwd, y left) -> world: x' = ex*c + (-ey)*s ; z' = -ex*s + (-ey)*c
  let nx = state.robotWorldX + (ex * c - ey * sn) * dt;
  let nz = state.robotWorldZ + (-ex * sn - ey * c) * dt;
  if (state.showWashroom) {
    nx = Math.max(ROOM.x0 + 0.35, Math.min(ROOM.x1 - 0.4, nx));
    nz = Math.max(ROOM.z0 + 0.25, Math.min(ROOM.z1 - 0.25, nz));
  }
  setRobotPose(nx, nz, yaw);
  const speed = Math.hypot(ex, ey);
  let steer = speed > 0 ? (Math.atan2(ey, ex) * 180) / Math.PI : 0;
  let sp = speed;
  if (steer > 90) { steer -= 180; sp = -sp; }
  if (steer < -90) { steer += 180; sp = -sp; }
  state.swerveAngleDeg = Math.round(steer);
  robot.setSwerveAngle(state.swerveAngleDeg);
  robot.spinDriveWheels((sp * dt) / 0.052);
  robot.updatePassiveCastors(state.swerveAngleDeg, sp, rot * 0.9, dt);
  overlays.recordRobotMotion(robot.root.position, state.robotYawRad, state.brushesSpinning && !state.scrubberLifted);
}

function initUI() {
  // Keyboard manual drive (W/S fwd-back, A/D crab, Q/E rotate) — ignored while typing in inputs
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'q', 'e'].includes(k)) {
      if (state.simPlaying) { state.simPlaying = false; state.statusLog = 'Mission paused for manual keyboard drive.'; syncAllUI(); }
      keysDown.add(k);
    }
    if (k === ' ' && !state.eStopActive) { e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keysDown.clear());

  document.getElementById('sl-timeline').max = MISSION_DURATION.toFixed(1);
  document.getElementById('btn-washroom').onclick = () => {
    state.showWashroom = !state.showWashroom;
    washroom.setVisible(state.showWashroom);
    syncAllUI();
  };
  document.getElementById('btn-reset-dirt').onclick = () => { washroom.reset(); overlays.clearFloorPaths(); };
  document.getElementById('btn-led').onclick = () => { state.ledManual = !state.ledManual; syncAllUI(); };
  document.getElementById('btn-mission-start').onclick = () => {
    if (state.eStopActive) return;
    state.timelineSec = 0;
    washroom.reset();
    overlays.clearFloorPaths();
    state.tankLevels = allTanks(1);
    state.simPlaying = true;
    state.followRobotCamera = true;
    state.lastMissionSeg = -1;
    if (!state.showWashroom) { state.showWashroom = true; washroom.setVisible(true); }
    state.targetExplodeFactor = 0;
    state.explodeFactor = 0;
    document.getElementById('sl-explode').value = 0;
    document.getElementById('explode-bar').style.display = 'none';
    document.getElementById('btn-explode').classList.remove('active');
    robot.applyExplodeAndLift(0, overlays.leaderLines);
    if (state.isolatedId || state.isolatedSubsystem) restoreFullAssembly();
    applyMissionFrame(getMissionFrame(0), 0);
    // Declutter for the walkthrough (buttons can re-enable these)
    state.showDimensions = false;
    state.showCG = false;
    state.showFK = false;
    overlays.clearFKTrail();
    document.getElementById('btn-dims').classList.remove('active');
    document.getElementById('btn-cg-overlay').classList.remove('active');
    document.getElementById('btn-toggle-fk').classList.remove('active');
    setCameraView('mission');
    syncAllUI();
  };

  document.querySelectorAll('.rtab-btn').forEach((btn) => {
    btn.onclick = () => switchRightTab(btn.dataset.tab);
  });

  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.onclick = () => setCameraView(btn.dataset.cam);
  });
  document.getElementById('btn-ortho').onclick = toggleProjectionMode;
  document.getElementById('btn-cam-reset').onclick = () => setCameraView('iso');

  // Real fullscreen when the browser allows it; otherwise (e.g. inside an embedded
  // viewer that blocks it) fall back to a full-window "focus mode".
  const enterFocus = (on) => { document.body.classList.toggle('focus', on); handleResize(); };
  document.getElementById('btn-fullscreen').onclick = async () => {
    if (document.fullscreenElement) { document.exitFullscreen?.().catch(() => {}); return; }
    if (document.body.classList.contains('focus')) { enterFocus(false); return; }
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    let ok = false;
    if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
      try { await req.call(el); ok = true; } catch (e) { ok = false; }
    }
    if (!ok) enterFocus(true);
  };
  document.getElementById('btn-exit-focus').onclick = () => enterFocus(false);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('focus')) enterFocus(false); });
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

  // Simplified header controls
  const slShell = document.getElementById('sl-shell');
  slShell.oninput = () => {
    state.shellOpacity = Number(slShell.value) / 100;
    state.transparencyMode = false;
    document.getElementById('val-shell').textContent = `${slShell.value}%`;
    applyAllVisualStates();
    document.getElementById('btn-trans').classList.remove('active');
  };
  document.getElementById('btn-tools').onclick = () => {
    document.body.classList.toggle('tools-open');
    document.getElementById('btn-tools').classList.toggle('active', document.body.classList.contains('tools-open'));
    document.getElementById('btn-tools').textContent = document.body.classList.contains('tools-open') ? 'Fewer tools ▴' : 'More tools ▾';
    handleResize();
  };
  document.getElementById('tab-left').onclick = () => { document.body.classList.toggle('left-open'); handleResize(); };
  document.getElementById('tab-right').onclick = () => { document.body.classList.toggle('right-open'); handleResize(); };
  document.getElementById('btn-hud-more').onclick = () => {
    const h = document.getElementById('hud-telemetry');
    h.classList.toggle('expanded');
    document.getElementById('btn-hud-more').textContent = h.classList.contains('expanded') ? 'less ▴' : 'details ▾';
  };
  document.getElementById('btn-run-main').onclick = () => {
    if (state.simPlaying) { state.simPlaying = false; syncAllUI(); return; }
    if (state.timelineSec > 0.1 && state.timelineSec < MISSION_DURATION - 0.5) { state.simPlaying = true; syncAllUI(); return; }
    document.getElementById('btn-mission-start').onclick();
  };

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
  document.getElementById('chk-arm-sleeve').onchange = (e) => { state.armSleeveVisible = e.target.checked; syncAllUI(); };

  document.querySelectorAll('[data-pick-pod]').forEach((btn) => {
    btn.onclick = () => startToolPickupJob(btn.dataset.pickPod, btn.dataset.toolKind, 'pick');
  });
  document.getElementById('btn-arm-return-tool').onclick = () => {
    const podId = state.tool === 'red' ? 'POD-2' : (state.tool === 'urinal' ? 'POD-3' : 'POD-1');
    startToolPickupJob(podId, state.tool || 'red', 'drop');
  };
  document.getElementById('btn-reset-reposition').onclick = () => {
    resetComponentReposition(null);
    if (state.selectedId) renderInspector(state.selectedId);
  };

  // Fixture Task & Calibrated Dosing Card
  document.querySelectorAll('[data-fixture]').forEach((btn) => {
    btn.onclick = () => selectFixtureAndRun(btn.dataset.fixture, false);
  });
  document.getElementById('sel-task-chem').onchange = (e) => {
    if (!state.selectedFixtureId) return;
    state.dosingConfig[state.selectedFixtureId].chemId = e.target.value;
    state.lastCompletedDose = null;
    syncFixtureTaskUI();
  };
  document.getElementById('sl-task-dose').oninput = (e) => {
    if (!state.selectedFixtureId) return;
    state.dosingConfig[state.selectedFixtureId].targetL = Number(e.target.value) / 1000;
    syncFixtureTaskUI();
  };
  document.getElementById('btn-task-run').onclick = () => {
    if (!state.selectedFixtureId) selectFixtureAndRun('urinal', true);
    else startFixtureCleaningJob(state.selectedFixtureId);
  };
  document.getElementById('btn-task-return').onclick = () => {
    const podId = state.tool === 'red' ? 'POD-2' : (state.tool === 'urinal' ? 'POD-3' : 'POD-1');
    startToolPickupJob(podId, state.tool || 'red', 'drop');
  };

  // Clean & Drive tab
  document.getElementById('btn-dry-vac').onclick = () => {
    if (state.eStopActive) return;
    state.dryVacuumActive = !state.dryVacuumActive;
    state.mode = state.dryVacuumActive ? 'DRY_VACUUM' : 'IDLE';
    state.statusLog = state.dryVacuumActive
      ? 'Dry Vacuum ACTIVE: retractable nozzle extending smoothly, pulling dust into box.'
      : 'Dry Vacuum STOPPED: nozzle retracting smoothly into bumper.';
    syncAllUI();
  };
  document.getElementById('btn-squeegee-down').onclick = () => {
    if (state.eStopActive) return;
    state.squeegeeDown = !(state.squeegeeDown ?? !state.scrubberLifted);
    robot.setSqueegeeDown(state.squeegeeDown);
    syncAllUI();
  };
  document.getElementById('btn-brush-spin').onclick = () => {
    if (state.eStopActive) return;
    state.brushesSpinning = !state.brushesSpinning;
    syncAllUI();
  };
  document.getElementById('btn-scrub-lift').onclick = () => {
    if (state.eStopActive) return;
    state.scrubberLifted = !state.scrubberLifted;
    state.squeegeeDown = !state.scrubberLifted;
    robot.setSqueegeeDown(state.squeegeeDown);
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
    state.tankLevels = allTanks(1);
    state.activeCGCaseId = 'CASE-01';
    document.getElementById('sel-cg-case').value = 'CASE-01';
    syncAllUI();
    updateWeightAndCGUI();
  };
  document.getElementById('btn-tanks-empty').onclick = () => {
    state.tankLevels = allTanks(0);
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
      if (cgCase.tankState === 'FULL') state.tankLevels = allTanks(1);
      else if (cgCase.tankState === 'EMPTY') state.tankLevels = allTanks(0);
      else if (cgCase.tankState === 'T1_ONLY') state.tankLevels = { ...allTanks(0), 'TNK-T1': 1, 'TNK-CW': 1 };
      else if (cgCase.tankState === 'T2_ONLY') state.tankLevels = { ...allTanks(0), 'TNK-T2': 1 };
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
    state.followRobotCamera = true;
    state.lastMissionSeg = -1;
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
    const prevT = state.timelineSec;
    state.timelineSec = Number(e.target.value);
    if (state.timelineSec < prevT - 0.05) {
      washroom.reset();
      overlays.clearFloorPaths();
      state.tankLevels = allTanks(1);
    }
    applyMissionFrame(getMissionFrame(state.timelineSec), 0);
    syncAllUI();
  };

  // Always-Visible Quick Operations Ribbon (Fixtures, Brush Change, Chemical Spray / Jet Force, Vacuum/Floor)
  document.querySelectorAll('[data-q-fix]').forEach((btn) => {
    btn.onclick = () => selectFixtureAndRun(btn.dataset.qFix, true);
  });
  const TOOL_TO_POD = { red: 'POD-2', urinal: 'POD-3', blue: 'POD-1', squeegee: 'POD-4' };
  document.querySelectorAll('[data-q-brush]').forEach((btn) => {
    btn.onclick = () => {
      if (state.eStopActive) return;
      const k = btn.dataset.qBrush;
      if (k === 'stowed') {
        state.activeFixtureJob = null;
        state.activeToolPickup = null;
        applyArmPreset('home');
      } else {
        startToolPickupJob(TOOL_TO_POD[k] || 'POD-2', k, 'pick');
      }
    };
  });
  document.getElementById('q-brush-swap').onclick = () => {
    if (state.eStopActive) return;
    const order = ['red', 'urinal', 'blue', 'squeegee'];
    const next = order[(order.indexOf(state.tool) + 1) % order.length];
    startToolPickupJob(TOOL_TO_POD[next], next, 'pick');
  };
  document.querySelectorAll('[data-q-chem]').forEach((btn) => {
    btn.onclick = () => {
      if (state.eStopActive) return;
      const cid = btn.dataset.qChem;
      if (cid === 'OFF') {
        Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
        state.missionArmSpray = null;
        state.statusLog = 'All chemical sprays turned OFF.';
        syncAllUI();
        return;
      }
      // Clear non-target pumps before single-line validation; check tank & hose status
      const prevPumps = { ...state.pumpsActive };
      Object.keys(state.pumpsActive).forEach((k) => { state.pumpsActive[k] = false; });
      const check = validateChemicalDispense(state, cid);
      if (!check.ok) {
        Object.assign(state.pumpsActive, prevPumps);
        state.statusLog = check.reason;
        syncAllUI();
        return;
      }
      state.pumpsActive[cid] = true;
      state.shutterOpen = state.occupancyState === 'EMPTY';
      // Unfold arm smoothly from stowed lid if not already deployed so nozzle sprays visibly forward
      const atHome = state.armJoints.every((v, i) => Math.abs(v - MISSION_HOME[i]) < 8);
      if (atHome && !state.activeFixtureJob && !state.activeToolPickup) {
        state.targetArmJoints = [...EXTENDED_ARM_POSES.fixture_clean.joints_deg];
        state.armSmoothing = true;
      }
      state.statusLog = `Spraying ${TANK_SPECS[cid].short} (${TANK_SPECS[cid].sprayForce})`;
      syncAllUI();
    };
  });
  document.getElementById('q-btn-vac').onclick = () => document.getElementById('btn-dry-vac').click();
  document.getElementById('q-btn-scrub').onclick = () => document.getElementById('btn-brush-spin').click();
  document.getElementById('q-btn-sqg').onclick = () => document.getElementById('btn-squeegee-down').click();

  renderTree();
  renderInspector(null);
  renderBOMTable();
  updateWeightAndCGUI();
  // Start parked at the dock with desktop controls & fixture options open and ready
  if (window.innerWidth >= 1180) {
    document.body.classList.add('right-open');
    switchRightTab('clean');
  }
  setRobotPose(ROOM.dock.x + 0.12, ROOM.dock.z, 0);
  robot.setTool(null);
  robot.setPodTools({ 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true });
  syncAllUI();
  setCameraView('mission', true);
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

  // 3. Mission Timeline Playback OR Interactive Tool/Fixture Jobs
  let missionDriving = false;
  if (state.simPlaying && !state.eStopActive) {
    const probe = getMissionFrame(state.timelineSec);
    state.missionHold = probe.needsEmpty && state.occupancyState !== 'EMPTY';
    if (!state.missionHold) {
      state.timelineSec += simDt;
      if (state.timelineSec >= state.timelineDuration) {
        state.timelineSec = 0;
        washroom.reset();
        overlays.clearFloorPaths();
        state.tankLevels = allTanks(1);
      }
    }
    applyMissionFrame(getMissionFrame(state.timelineSec), state.missionHold ? 0 : simDt);
    missionDriving = true;
  } else if (state.activeToolPickup || state.activeFixtureJob) {
    stepInteractiveJobs(simDt, rawDt);
    missionDriving = Boolean(state.activeFixtureJob && state.activeFixtureJob.stage === 'approach');
  } else {
    stepManualKeyboardDrive(simDt);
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
  // Manual/preset use: roller door opens whenever the arm is away from its stowed pose
  if (!missionDriving && !state.eStopActive && state.timelineSec <= 0.001) {
    const away = state.armJoints.some((v, i) => Math.abs(v - MISSION_HOME[i]) > 3) || state.targetArmJoints.some((v, i) => Math.abs(v - MISSION_HOME[i]) > 3);
    const goal = away ? 1 : 0;
    state.doorOpen += Math.sign(goal - state.doorOpen) * Math.min(Math.abs(goal - state.doorOpen), rawDt * 1.2);
    robot.setDoorOpen(state.doorOpen);
  }

  // 5. Orin Nano Cooling Fan
  if (robot.elecRefs.orinFan && !state.eStopActive) {
    robot.elecRefs.orinFan.rotation.y += rawDt * 18;
  }

  // 6. Scrubber Brushes & Dry Vacuum Nozzle + Dust Suction
  if (state.brushesSpinning && !state.eStopActive) {
    robot.scrubAnim.brushes.forEach((b, idx) => {
      if (state.brushesEnabled[idx]) {
        b.rotation.y += (b.userData.spinDir || 1) * simDt * 9.0;
      }
    });
  }
  const activeCG = robot.computeEstimatedDynamicCG(DB, state.tankLevels);
  robot.applyActiveBalanceTrim?.(activeCG.cg_mm, !missionDriving && state.explodeFactor < 0.05 && !state.activeFixtureJob);
  const vacExt = robot.scrubAnim.updateDryVacuum
    ? robot.scrubAnim.updateDryVacuum(state.dryVacuumActive && !state.eStopActive, simDt, clock.elapsedTime)
    : 0;

  // 7. Swerve Crab Sweep & Robot Floor Motion
  if (state.crabDemo && !state.eStopActive) {
    const ang = Math.sin(clock.elapsedTime * 1.1) * 90;
    state.swerveAngleDeg = Math.round(ang);
    robot.setSwerveAngle(state.swerveAngleDeg);
  }

  const activeSpeed = state.eStopActive ? 0 : state.driveSpeedMps;
  if (!missionDriving && !state.keyDriving && Math.abs(activeSpeed) > 0.002) {
    // Wheel spin rate (radius 52 mm)
    robot.spinDriveWheels((activeSpeed * simDt) / 0.052);
    robot.updatePassiveCastors(state.swerveAngleDeg, activeSpeed, 0, simDt);

    if (state.robotTravelEnabled) {
      const steerRad = (state.swerveAngleDeg * Math.PI) / 180;
      const moveHeading = state.robotYawRad + steerRad;
      let nextX = state.robotWorldX + Math.cos(moveHeading) * activeSpeed * simDt;
      let nextZ = state.robotWorldZ - Math.sin(moveHeading) * activeSpeed * simDt;

      // Keep robot gently looping inside the lab floor / demo room boundary
      const outside = state.showWashroom
        ? (nextX < ROOM.x0 + 0.4 || nextX > ROOM.sink.counterX0 - 0.4 || nextZ < ROOM.z0 + 0.4 || nextZ > ROOM.z1 - 0.4)
        : Math.hypot(nextX, nextZ) > 2.6;
      if (outside) {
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

  // 8. Chemical Dispensing Depletion, Live DSP-TANKS Update & Flow Pulses
  let anyPumping = false;
  if (!state.eStopActive) {
    Object.entries(state.pumpsActive).forEach(([tid, active]) => {
      if (active) {
        anyPumping = true;
        // Skip extra depletion if interactive job already metered stepL this frame
        if (!(state.activeFixtureJob && state.activeFixtureJob.stage === 'dispensing' && state.activeFixtureJob.chemId === tid)) {
          const spec = TANK_SPECS[tid];
          state.tankLevels[tid] = Math.max(0, state.tankLevels[tid] - (spec.rateLps * simDt) / spec.capL);
        }
      }
    });
    if (anyPumping) {
      enforceSafetyInterlocks(state);
    }
  }
  const liveActiveChem = state.eStopActive ? null : (Object.keys(state.pumpsActive).find((k) => state.pumpsActive[k]) || null);
  robot.setTankFillLevels(state.tankLevels, liveActiveChem);
  overlays.updateFluidPulses(state.eStopActive ? {} : state.pumpsActive, clock.elapsedTime);

  // 8b. Tool press visual (bristles compress by the press depth) + CAM-02 LEDs
  const br = robot.armPivots.toolBristles;
  if (br) {
    const pd = Math.max(0, Math.min(8, state.pressDepth || 0));
    const L = 0.022 - pd * 0.001;
    br.scale.y = L / 0.022;
    br.position.x = 0.039 + L / 2;
  }
  const ledOn = state.shutterOpen && (state.mode === 'ARM_CLEANING' || state.mode === 'CAMERA_INSPECTION' || state.ledManual) && !state.eStopActive;
  (robot.armPivots.ledMats || []).forEach((m) => { m.emissiveIntensity = ledOn ? 2.2 : 0; });
  if (robot.armPivots.ledSpot) robot.armPivots.ledSpot.intensity = ledOn ? 1.6 : 0;

  // 8c. Demo washroom: floor dirt / wet film / squeegee / drain + varied-force spray particles
  {
    const nozW = new THREE.Vector3();
    const nozDir = new THREE.Vector3(1, 0, 0);
    let armSpraying = false;
    let armSprayColor = 0x38bdf8;
    let armSpraySpeed = 1.25;
    let armSpraySpread = 0.22;
    let armSprayCount = 7;
    const SPRAY_PROFILES = {
      'TNK-CW': { speed: 2.1, spread: 0.10, count: 10 },
      'TNK-T3': { speed: 1.65, spread: 0.14, count: 8 },
      'TNK-T1': { speed: 1.30, spread: 0.34, count: 8 },
      'TNK-T2': { speed: 1.05, spread: 0.42, count: 9 },
      'TNK-T4': { speed: 0.72, spread: 0.50, count: 6 },
    };
    const activeArmChem = state.missionArmSpray || (!state.eStopActive ? Object.keys(state.pumpsActive).find((k) => state.pumpsActive[k]) : null);
    if (activeArmChem && !state.eStopActive && robot.armPivots.nozzleTip) {
      robot.armPivots.nozzleTip.getWorldPosition(nozW);
      const q = new THREE.Quaternion();
      robot.armPivots.nozzleTip.getWorldQuaternion(q);
      nozDir.applyQuaternion(q);
      armSpraying = true;
      armSprayColor = parseInt(TANK_SPECS[activeArmChem].color.slice(1), 16);
      const prof = SPRAY_PROFILES[activeArmChem] || SPRAY_PROFILES['TNK-T1'];
      armSpraySpeed = prof.speed;
      armSpraySpread = prof.spread;
      armSprayCount = prof.count;
    }
    washroom.update(rawDt * (state.eStopActive ? 0 : 1), {
      pose: { x: state.robotWorldX, z: state.robotWorldZ, yaw: state.robotYawRad },
      scrubDown: !state.scrubberLifted && !state.eStopActive,
      squeegeeDown: (state.squeegeeDown ?? !state.scrubberLifted) && !state.eStopActive,
      rinse: Boolean(state.rinsePass),
      brushesOn: state.brushesSpinning && !state.eStopActive,
      sprayOn: Boolean(state.pumpsActive['TNK-CW'] || state.pumpsActive['TNK-T1']) && !state.eStopActive,
      sprayColor: state.pumpsActive['TNK-T1'] ? 0x60a5fa : 0xbae6fd,
      armNozzleWorld: armSpraying ? nozW : null,
      armNozzleDir: nozDir,
      armSprayColor,
      armSpraySpeed,
      armSpraySpread,
      armSprayCount,
      armSpraying,
    });
    washroom.updateWallCutaway(activeCamera.position);
  }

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
    const ws = washroom.getStats();
    document.getElementById('hud-phase').textContent = state.eStopActive ? 'E-STOP' : (state.simPlaying || state.timelineSec > 0 || state.activeFixtureJob ? (missionStatus.phase || '—') : `Mode: ${OPERATION_MODES[state.mode].label}`);
    document.getElementById('tel-tool').textContent = TOOL_LABELS[state.tool] || 'none (empty wrist)';
    const est = robot.computeEstimatedDynamicCG(DB, state.tankLevels);
    const stabEl = document.getElementById('tel-stab');
    const mg = est.minMargin_mm;
    stabEl.textContent = `${mg > 60 ? 'OK' : mg > 25 ? 'LOW' : 'TIP RISK'} · CG margin ${mg.toFixed(0)} mm (static est.)`;
    stabEl.className = mg > 60 ? 'stab-ok' : mg > 25 ? 'stab-low' : 'stab-bad';
    document.getElementById('tel-water').textContent = `${((state.tankLevels['TNK-CW'] ?? 1) * TANK_SPECS['TNK-CW'].capL).toFixed(1)} L of 15 L`;
    document.getElementById('tel-vac').textContent = vacExt > 0.05 ? `ACTIVE (${Math.round(vacExt * 100)}% ext.)` : 'STOWED';
    document.getElementById('tel-door').textContent = (state.squeegeeDown ?? !state.scrubberLifted) ? 'DOWN (wiping)' : 'UP';
    document.getElementById('tel-press').textContent = state.pressDepth > 0.05
      ? `${state.pressDepth.toFixed(1)} mm (sim) · ${missionStatus.target}${state.reachWarn ? ' · REACH LIMIT' : ''}`
      : `— · ${missionStatus.target}`;
    document.getElementById('tel-floor').textContent = `Dirt left ${ws.dirtLeftPct.toFixed(0)}% · Water in drain ${ws.drainPct.toFixed(0)}%`;
    if (state.missionHold) document.getElementById('sim-status-msg').textContent = state.statusLog;

    if (anyPumping || state.armSmoothing || state.simPlaying || state.keyDriving || state.activeFixtureJob || state.activeToolPickup || vacExt > 0.01) {
      syncTankCardsUI();
      syncFixtureTaskUI();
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
// Test/debug hook (read-only + QA test actions)
window.__SIM__ = {
  state,
  robot,
  washroom,
  getMissionFrame,
  MISSION_DURATION,
  setCameraView,
  selectFixtureAndRun,
  startToolPickupJob,
  setComponentRepositionMode,
  resetComponentReposition,
  selectComponent,
  renderer,
  scene,
  get camera() { return activeCamera; },
  controls,
};
animate();
