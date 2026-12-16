import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import DB from '../../../REV3_COMPONENT_DATABASE.json';
import { buildCompleteRobot } from '../models/robotBuilder.js';
import { buildAnnotationsAndCG } from '../models/annotationsBuilder.js';
import { MM, engToVec3 } from '../models/helpers.js';

// -----------------------------------------------------------------------------
// State & Lookup Maps
// -----------------------------------------------------------------------------
const compById = {};
DB.components.forEach((c) => {
  compById[c.id] = c;
});

const SUBSYSTEM_ORDER = [
  'Robotic Arm (V2)',
  'Structure & Chassis',
  'Electronics & Sensors',
  'Chemical System',
  'Cleaning Pods',
  'Wastewater Recovery',
  'Floor Scrubber (V1)',
  'Lower Power & Battery',
  'Cable & Fluid Routing',
  'Mobility System',
];

const state = {
  selectedId: null,
  hoveredId: null,
  isolatedId: null,
  isolatedSubsystem: null,
  hiddenIds: new Set(),
  transparencyMode: false,
  explodeFactor: 0,
  sectionCutEnabled: false,
  sectionAxis: 'Z',
  sectionPosMm: 600,
  showDimensions: true,
  showCG: true,
  orthoMode: false,
  armJoints: [...DB.armPoses.stowed.joints_deg],
  shutterOpen: false,
  brushesSpinning: false,
  scrubberLifted: false,
  swerveAngleDeg: 0,
  crabDemo: false,
  tankLevels: { 'TNK-T1': 1, 'TNK-T2': 1, 'TNK-T3': 1, 'TNK-T4': 1 },
  activeCGCaseId: 'CASE-01',
  isCustomArmPose: false,
};

// -----------------------------------------------------------------------------
// Three.js Scene, Cameras, Renderer & Lighting
// -----------------------------------------------------------------------------
const viewportEl = document.getElementById('viewport');
const tooltipEl = document.getElementById('hover-tooltip');
const isoBannerEl = document.getElementById('isolation-banner');
const isoBannerTxtEl = document.getElementById('isolation-banner-text');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1220);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true, // enables screenshot capture
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.localClippingEnabled = true;
viewportEl.appendChild(renderer.domElement);

// Cameras (Perspective & Orthographic)
const perspCam = new THREE.PerspectiveCamera(40, 1, 0.02, 25);
const orthoCam = new THREE.OrthographicCamera(-0.8, 0.8, 0.8, -0.8, 0.02, 25);
let activeCamera = perspCam;

const controls = new OrbitControls(activeCamera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.25;
controls.maxDistance = 6.0;
controls.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};

// Floor Grid & Reference Stage
const grid = new THREE.GridHelper(3.0, 30, 0x334155, 0x1e293b);
grid.position.y = 0;
scene.add(grid);

const floorPlane = new THREE.Mesh(
  new THREE.CircleGeometry(1.5, 48),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88, metalness: 0.1 })
);
floorPlane.rotation.x = -Math.PI / 2;
floorPlane.position.y = -0.001;
floorPlane.receiveShadow = true;
scene.add(floorPlane);

// Clean 3-Point Engineering Studio Lighting
scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
keyLight.position.set(1.8, 2.6, 1.4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 7;
const d = 1.0;
keyLight.shadow.camera.left = -d;
keyLight.shadow.camera.right = d;
keyLight.shadow.camera.top = d;
keyLight.shadow.camera.bottom = -d;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.8);
fillLight.position.set(-1.6, 1.4, -1.5);
scene.add(fillLight);

const underLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
underLight.position.set(0.3, -1.5, 0.4); // illuminates underside 4-brush scrubber in bottom view!
scene.add(underLight);

// -----------------------------------------------------------------------------
// Build Robot & Engineering Overlays
// -----------------------------------------------------------------------------
const robot = buildCompleteRobot();
scene.add(robot.root);

const overlays = buildAnnotationsAndCG();
scene.add(overlays.dimGroup);
scene.add(overlays.cgGroup);
scene.add(overlays.leaderLines);

// Section Cut Plane & Visual Frame
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.6);
const cutIndicator = new THREE.Mesh(
  new THREE.PlaneGeometry(0.86, 0.86),
  new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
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
scene.add(cutIndicator);

// -----------------------------------------------------------------------------
// Visual State Synchronization (Materials, Highlight, Transparency, Isolation)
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

function applyAllVisualStates() {
  const activeClip = state.sectionCutEnabled ? [clipPlane] : [];

  robot.allMeshes.forEach((mesh) => {
    const cid = getMeshComponentId(mesh);
    const comp = compById[cid];
    const isHidden = isComponentHidden(cid);
    const isShell = Boolean(mesh.userData.isShell || comp?.id === 'STR-03');
    const isSelected = state.selectedId && isDescendantOfComponent(cid, state.selectedId);
    const isHovered = state.hoveredId && isDescendantOfComponent(cid, state.hoveredId);

    // Isolation check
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
        // Ghost surrounding components during isolation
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

      if (m.emissive) {
        if (isSelected) {
          m.emissive.setHex(0x0ea5e9);
          m.emissiveIntensity = 0.55;
        } else if (isHovered) {
          m.emissive.setHex(0x38bdf8);
          m.emissiveIntensity = 0.35;
        } else {
          m.emissive.copy(orig.emissive);
          m.emissiveIntensity = orig.emissiveIntensity;
        }
      }
      m.needsUpdate = true;
    });
  });

  // Update isolation banner
  if (state.isolatedId) {
    const c = compById[state.isolatedId];
    isoBannerTxtEl.textContent = `ISOLATED: ${c ? `${c.id} — ${c.name}` : state.isolatedId}`;
    isoBannerEl.classList.add('show');
  } else if (state.isolatedSubsystem) {
    isoBannerTxtEl.textContent = `ISOLATED SUBSYSTEM: ${state.isolatedSubsystem}`;
    isoBannerEl.classList.add('show');
  } else {
    isoBannerEl.classList.remove('show');
  }

  overlays.dimGroup.visible = state.showDimensions;
  overlays.cgGroup.visible = state.showCG;
}

function isComponentHidden(cid) {
  let curId = cid;
  while (curId && curId !== 'ROOT') {
    if (state.hiddenIds.has(curId)) return true;
    curId = compById[curId]?.parentId;
  }
  return false;
}

function updateSectionPlane() {
  cutIndicator.visible = state.sectionCutEnabled;
  if (!state.sectionCutEnabled) {
    applyAllVisualStates();
    return;
  }
  const posM = state.sectionPosMm * MM;
  if (state.sectionAxis === 'Z') {
    // Vertical Z cutaway: keep everything below posM
    clipPlane.set(new THREE.Vector3(0, -1, 0), posM);
    cutIndicator.rotation.set(Math.PI / 2, 0, 0);
    cutIndicator.position.set(0, posM, 0);
  } else if (state.sectionAxis === 'Y') {
    // Lateral Y cutaway (Three.js -Z is +Y_eng)
    clipPlane.set(new THREE.Vector3(0, 0, 1), posM);
    cutIndicator.rotation.set(0, 0, 0);
    cutIndicator.position.set(0, 0.56, -posM);
  } else {
    // Longitudinal X cutaway
    clipPlane.set(new THREE.Vector3(-1, 0, 0), posM);
    cutIndicator.rotation.set(0, Math.PI / 2, 0);
    cutIndicator.position.set(posM, 0.56, 0);
  }
  applyAllVisualStates();
}

// -----------------------------------------------------------------------------
// Camera Presets & Perspective / Orthographic Switching
// -----------------------------------------------------------------------------
const DEFAULT_TARGET = new THREE.Vector3(0, 0.54, 0);

function setCameraView(viewName) {
  const target = DEFAULT_TARGET.clone();
  let pos;
  switch (viewName) {
    case 'front':
      pos = new THREE.Vector3(1.85, 0.56, 0.0);
      break;
    case 'side':
      pos = new THREE.Vector3(0.0, 0.56, 1.85);
      break;
    case 'top':
      pos = new THREE.Vector3(0.001, 2.25, 0.0);
      break;
    case 'bottom':
      target.set(0.05, 0.06, 0);
      pos = new THREE.Vector3(0.05, -1.35, 0.001);
      break;
    case 'iso':
    default:
      pos = new THREE.Vector3(1.28, 1.15, 1.15);
      break;
  }

  perspCam.position.copy(pos);
  orthoCam.position.copy(pos);
  if (viewName === 'top') {
    perspCam.up.set(0, 0, -1); // +Y_eng Left up on screen, +X front to right
    orthoCam.up.set(0, 0, -1);
  } else {
    perspCam.up.set(0, 1, 0);
    orthoCam.up.set(0, 1, 0);
  }
  controls.target.copy(target);
  controls.update();
  updateOrthoFrustum();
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
  document.getElementById('btn-ortho').classList.toggle('active', state.orthoMode);
  document.getElementById('btn-ortho').textContent = state.orthoMode ? 'Orthographic' : 'Perspective';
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
  controls.target.copy(center);
  activeCamera.position.copy(center).add(dir.multiplyScalar(Math.max(0.45, maxDim * 2.6)));
  updateOrthoFrustum();
  controls.update();
}

// -----------------------------------------------------------------------------
// Raycasting: Hover, Click & Double-Click / Touch
// -----------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };
let lastTapTime = 0;
let lastTapId = null;

function pickComponentAt(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, activeCamera);

  const hits = raycaster.intersectObjects(robot.allMeshes, false);
  if (!hits.length) return null;

  // In Transparency mode or when hitting outer shell STR-03, look behind shell first so internals are easy to pick
  for (const h of hits) {
    if (!h.object.visible) continue;
    const cid = getMeshComponentId(h.object);
    if (!cid) continue;
    if ((state.transparencyMode || h.object.userData.isShell) && cid === 'STR-03') {
      continue;
    }
    if (state.isolatedId && !isDescendantOfComponent(cid, state.isolatedId)) {
      continue;
    }
    return cid;
  }
  for (const h of hits) {
    if (!h.object.visible) continue;
    const cid = getMeshComponentId(h.object);
    if (cid) return cid;
  }
  return null;
}

renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons !== 0) {
    tooltipEl.style.display = 'none';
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
    tooltipEl.style.left = `${Math.min(rect.width - 260, Math.max(12, e.clientX - rect.left + 14))}px`;
    tooltipEl.style.top = `${Math.min(rect.height - 64, Math.max(12, e.clientY - rect.top + 14))}px`;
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
  if (dist > 6) return; // orbit drag, not a click/tap

  const cid = pickComponentAt(e.clientX, e.clientY);
  const now = performance.now();
  if (cid && cid === lastTapId && now - lastTapTime < 340) {
    // Double-click / Double-tap -> Isolate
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
  const cid = pickComponentAt(e.clientX, e.clientY);
  if (cid) isolateComponent(cid);
});

// -----------------------------------------------------------------------------
// Selection, Isolation & Component Tree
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

function isolateSubsystem(subName) {
  state.isolatedId = null;
  state.isolatedSubsystem = subName;
  applyAllVisualStates();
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

// Build expandable hierarchical tree
function renderTree() {
  const treeEl = document.getElementById('component-tree');
  const query = (document.getElementById('tree-search').value || '').trim().toLowerCase();
  treeEl.innerHTML = '';

  const rootHdr = document.createElement('div');
  rootHdr.className = 'tree-root-hdr';
  rootHdr.innerHTML = `<span>HYBRID ROBOT REV 3.0</span><span class="pill-mini">640×430×1120</span>`;
  treeEl.appendChild(rootHdr);

  SUBSYSTEM_ORDER.forEach((subName) => {
    const items = DB.components.filter((c) => c.subsystem === subName);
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

    const summary = document.createElement('summary');
    summary.innerHTML = `
      <span class="sub-name">${subName} (${matching.length})</span>
      <span class="sub-actions">
        <button class="tiny-btn" title="Isolate Subsystem" data-iso-sub="${subName}">◎</button>
      </span>
    `;
    summary.querySelector('[data-iso-sub]').addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      isolateSubsystem(subName);
    });
    details.appendChild(summary);

    // Organize parent-child indentation inside subsystem
    const listDiv = document.createElement('div');
    listDiv.className = 'tree-list';

    matching.forEach((comp) => {
      let depth = 0;
      let p = comp.parentId;
      while (p && p !== 'ROOT' && compById[p]?.subsystem === subName) {
        depth++;
        p = compById[p]?.parentId;
      }
      const row = document.createElement('div');
      row.className = 'tree-item' + (state.selectedId === comp.id ? ' selected' : '') + (state.hiddenIds.has(comp.id) ? ' hidden-node' : '');
      row.dataset.id = comp.id;
      row.style.paddingLeft = `${6 + Math.min(depth, 3) * 8}px`;

      const hidden = state.hiddenIds.has(comp.id);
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
// Inspector Panel
// -----------------------------------------------------------------------------
function renderInspector(id) {
  const panel = document.getElementById('tab-inspector');
  const comp = compById[id];
  if (!comp) {
    panel.innerHTML = `
      <div class="empty-state">
        <div class="empty-title">Select Any Component</div>
        <p>Click or tap any component in the 3D viewport or Component Tree to inspect its technical specifications, mass, coordinates, connections, and engineering status.</p>
        <p style="margin-top:8px;color:#38bdf8;">Tip: Double-click any part to isolate it.</p>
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

  panel.innerHTML = `
    <div class="insp-card">
      <div class="insp-hdr">
        <span class="comp-id-tag">${comp.id}</span>
        <span class="badge badge-${comp.status}">${comp.status}</span>
      </div>
      <h2 class="insp-name">${comp.name}</h2>
      <div class="insp-sub">Subsystem: <b>${comp.subsystem}</b></div>
      <div class="insp-actions">
        <button id="btn-insp-iso" class="btn-sm btn-teal">Isolate</button>
        <button id="btn-insp-hide" class="btn-sm">${hidden ? 'Show' : 'Hide'}</button>
        <button id="btn-insp-focus" class="btn-sm">Focus Camera</button>
      </div>
    </div>

    <div class="insp-card">
      <h3>Engineering Purpose</h3>
      <p class="insp-p">${comp.purpose}</p>
    </div>

    <div class="insp-card">
      <h3>Physical Properties</h3>
      <div class="spec-row"><span class="sk">Dimensions</span><span class="sv">${comp.dimensions_mm || 'TBD'}</span></div>
      <div class="spec-row"><span class="sk">Mass</span><span class="sv">${comp.mass_kg !== null && comp.mass_kg !== undefined ? `${comp.mass_kg.toFixed(3)} kg` : 'Included in parent'}</span></div>
      <div class="spec-row"><span class="sk">Mass Basis</span><span class="sv">${comp.massBasis || '—'}</span></div>
      <div class="spec-row"><span class="sk">Center (X,Y,Z)</span><span class="sv">${posText}</span></div>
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
  panel.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.onclick = () => selectComponent(btn.dataset.jump, true);
  });
}

// -----------------------------------------------------------------------------
// Kinematics, Demo Controls, Weight & CG, and BOM
// -----------------------------------------------------------------------------
function syncJointSlidersUI() {
  for (let i = 0; i < 6; i++) {
    const sl = document.getElementById(`sl-j${i + 1}`);
    const val = document.getElementById(`val-j${i + 1}`);
    if (sl && val) {
      sl.value = Math.round(state.armJoints[i]);
      val.textContent = `${Math.round(state.armJoints[i])}°`;
    }
  }
  const btnSht = document.getElementById('btn-shutter');
  if (btnSht) {
    btnSht.textContent = state.shutterOpen ? 'Shutter: OPEN (Demo)' : 'Shutter: CLOSED (Safe)';
    btnSht.classList.toggle('active', state.shutterOpen);
  }
}

function applyArmPosePreset(poseKey) {
  const preset = DB.armPoses[poseKey];
  if (!preset) return;
  state.armJoints = [...preset.joints_deg];
  state.shutterOpen = preset.shutterOpen;
  state.isCustomArmPose = false;
  robot.setArmJoints(state.armJoints, state.shutterOpen);
  syncJointSlidersUI();
  updateWeightAndCGUI();
}

function updateWeightAndCGUI() {
  const cgDoc = DB.cgCases.find((c) => c.id === state.activeCGCaseId) || DB.cgCases[0];
  const fillAvg =
    (state.tankLevels['TNK-T1'] * 6 +
      state.tankLevels['TNK-T2'] * 7 +
      state.tankLevels['TNK-T3'] * 2 +
      state.tankLevels['TNK-T4'] * 1) /
    16;

  // Determine whether we can display exact documented table values or live estimated proxy
  const isDocTankMatch =
    (cgDoc.tankState === 'FULL' && Math.abs(fillAvg - 1) < 0.01) ||
    (cgDoc.tankState === 'EMPTY' && Math.abs(fillAvg - 0) < 0.01);

  let displayData;
  let modeBanner;
  if (!state.isCustomArmPose && isDocTankMatch) {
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
      notes: 'Static geometric proxy computed from Section 1 component masses and conceptual arm links.',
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
  document.getElementById('cg-fr').textContent = `${displayData.fr} %`;
  document.getElementById('cg-lr').textContent = `${displayData.lr} %`;
  document.getElementById('cg-notes').textContent = displayData.notes;
  document.getElementById('cg-liq-mass').textContent = `${(fillAvg * 16).toFixed(2)} kg (${Math.round(fillAvg * 100)}%)`;
}

function setAllTanks(level) {
  state.tankLevels = {
    'TNK-T1': level,
    'TNK-T2': level,
    'TNK-T3': level,
    'TNK-T4': level,
  };
  robot.setTankFillLevels(state.tankLevels);
  document.getElementById('sl-tank-fill').value = Math.round(level * 100);
  document.getElementById('val-tank-fill').textContent = `${Math.round(level * 100)}%`;
  updateWeightAndCGUI();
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
// GLB Export & Screenshot Capture
// -----------------------------------------------------------------------------
function exportGLB() {
  const exporter = new GLTFExporter();
  const prevExplode = state.explodeFactor;
  robot.applyExplodeAndLift(0, overlays.leaderLines);
  exporter.parse(
    robot.root,
    (result) => {
      const blob = new Blob([result], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hybrid_robot_rev3.glb';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      robot.applyExplodeAndLift(prevExplode, overlays.leaderLines);
    },
    (err) => {
      console.error('GLB Export error:', err);
      alert('GLB export failed: ' + err.message);
      robot.applyExplodeAndLift(prevExplode, overlays.leaderLines);
    },
    { binary: true }
  );
}

function captureScreenshot() {
  renderer.render(scene, activeCamera);
  const dataUrl = renderer.domElement.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'hybrid_robot_rev3_view.png';
  a.click();
}

// -----------------------------------------------------------------------------
// UI Wiring
// -----------------------------------------------------------------------------
function switchRightTab(tabName) {
  document.querySelectorAll('.rtab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.rtab-pane').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
}

function initUI() {
  // Right panel tabs
  document.querySelectorAll('.rtab-btn').forEach((btn) => {
    btn.onclick = () => switchRightTab(btn.dataset.tab);
  });

  // Top toolbar view buttons
  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.onclick = () => setCameraView(btn.dataset.cam);
  });

  document.getElementById('btn-complete').onclick = () => {
    restoreFullAssembly();
    setCameraView('iso');
  };
  document.getElementById('btn-ortho').onclick = toggleProjectionMode;
  document.getElementById('btn-restore-iso').onclick = restoreFullAssembly;

  // Transparency toggle
  const btnTrans = document.getElementById('btn-trans');
  btnTrans.onclick = () => {
    state.transparencyMode = !state.transparencyMode;
    btnTrans.classList.toggle('active', state.transparencyMode);
    applyAllVisualStates();
  };

  // Exploded View toggle & slider
  const btnExplode = document.getElementById('btn-explode');
  const slExplode = document.getElementById('sl-explode');
  const expDrawer = document.getElementById('explode-bar');
  btnExplode.onclick = () => {
    const target = state.explodeFactor > 0.1 ? 0 : 1;
    state.explodeFactor = target;
    slExplode.value = Math.round(target * 100);
    btnExplode.classList.toggle('active', target > 0);
    expDrawer.style.display = target > 0 ? 'flex' : 'none';
    robot.applyExplodeAndLift(state.explodeFactor, overlays.leaderLines);
  };
  slExplode.oninput = () => {
    state.explodeFactor = Number(slExplode.value) / 100;
    btnExplode.classList.toggle('active', state.explodeFactor > 0);
    robot.applyExplodeAndLift(state.explodeFactor, overlays.leaderLines);
  };

  // Section Cut toggle & controls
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
    if (state.sectionAxis === 'Z') {
      slSecPos.min = 0; slSecPos.max = 1150; slSecPos.value = 600;
    } else if (state.sectionAxis === 'Y') {
      slSecPos.min = -230; slSecPos.max = 230; slSecPos.value = 0;
    } else {
      slSecPos.min = -340; slSecPos.max = 340; slSecPos.value = 0;
    }
    state.sectionPosMm = Number(slSecPos.value);
    valSecPos.textContent = `${state.sectionPosMm} mm`;
    updateSectionPlane();
  };
  slSecPos.oninput = () => {
    state.sectionPosMm = Number(slSecPos.value);
    valSecPos.textContent = `${state.sectionPosMm} mm`;
    updateSectionPlane();
  };

  // Reset Assembly
  document.getElementById('btn-reset').onclick = () => {
    restoreFullAssembly();
    state.explodeFactor = 0;
    slExplode.value = 0;
    btnExplode.classList.remove('active');
    expDrawer.style.display = 'none';
    state.sectionCutEnabled = false;
    btnSec.classList.remove('active');
    secBar.style.display = 'none';
    state.transparencyMode = false;
    btnTrans.classList.remove('active');
    state.brushesSpinning = false;
    state.scrubberLifted = false;
    state.crabDemo = false;
    state.swerveAngleDeg = 0;
    document.getElementById('sl-swerve').value = 0;
    document.getElementById('val-swerve').textContent = '0°';
    document.getElementById('btn-brush-spin').classList.remove('active');
    document.getElementById('btn-scrub-lift').classList.remove('active');
    document.getElementById('btn-crab-demo').classList.remove('active');
    robot.setSwerveAngle(0);
    robot.setScrubberLift(false);
    applyArmPosePreset('stowed');
    setAllTanks(1);
    robot.applyExplodeAndLift(0, overlays.leaderLines);
    updateSectionPlane();
    setCameraView('iso');
  };

  // Search inputs
  document.getElementById('tree-search').oninput = renderTree;
  document.getElementById('bom-search').oninput = renderBOMTable;

  // Arm Presets & 6 Joint Sliders
  const presetWrap = document.getElementById('arm-presets');
  Object.entries(DB.armPoses).forEach(([key, pose]) => {
    const b = document.createElement('button');
    b.className = 'btn-sm';
    b.textContent = pose.label;
    b.onclick = () => applyArmPosePreset(key);
    presetWrap.appendChild(b);
  });

  for (let i = 0; i < 6; i++) {
    const sl = document.getElementById(`sl-j${i + 1}`);
    sl.oninput = () => {
      state.armJoints[i] = Number(sl.value);
      state.isCustomArmPose = true;
      robot.setArmJoints(state.armJoints, state.shutterOpen);
      syncJointSlidersUI();
      updateWeightAndCGUI();
    };
  }

  document.getElementById('btn-arm-stow').onclick = () => applyArmPosePreset('stowed');
  document.getElementById('btn-shutter').onclick = () => {
    state.shutterOpen = !state.shutterOpen;
    robot.setArmJoints(state.armJoints, state.shutterOpen);
    syncJointSlidersUI();
  };

  // Scrubber & Mobility Demo Controls
  const btnSpin = document.getElementById('btn-brush-spin');
  btnSpin.onclick = () => {
    state.brushesSpinning = !state.brushesSpinning;
    btnSpin.classList.toggle('active', state.brushesSpinning);
  };
  const btnLift = document.getElementById('btn-scrub-lift');
  btnLift.onclick = () => {
    state.scrubberLifted = !state.scrubberLifted;
    btnLift.classList.toggle('active', state.scrubberLifted);
    robot.setScrubberLift(state.scrubberLifted);
    robot.applyExplodeAndLift(state.explodeFactor, overlays.leaderLines);
  };
  document.getElementById('btn-scrub-iso').onclick = () => isolateSubsystem('Floor Scrubber (V1)');
  document.getElementById('btn-scrub-hide').onclick = () => {
    const allHidden = ['SCR-FRAME', 'SCR-BRUSH-1', 'SCR-BRUSH-2', 'SCR-BRUSH-3', 'SCR-BRUSH-4'].every((id) =>
      state.hiddenIds.has(id)
    );
    DB.components
      .filter((c) => c.subsystem === 'Floor Scrubber (V1)')
      .forEach((c) => {
        if (allHidden) state.hiddenIds.delete(c.id);
        else state.hiddenIds.add(c.id);
      });
    applyAllVisualStates();
    renderTree();
  };

  const slSwerve = document.getElementById('sl-swerve');
  slSwerve.oninput = () => {
    state.crabDemo = false;
    document.getElementById('btn-crab-demo').classList.remove('active');
    state.swerveAngleDeg = Number(slSwerve.value);
    document.getElementById('val-swerve').textContent = `${state.swerveAngleDeg}°`;
    robot.setSwerveAngle(state.swerveAngleDeg);
  };
  const btnCrab = document.getElementById('btn-crab-demo');
  btnCrab.onclick = () => {
    state.crabDemo = !state.crabDemo;
    btnCrab.classList.toggle('active', state.crabDemo);
  };

  // Tank Level Controls
  document.getElementById('btn-tanks-full').onclick = () => {
    state.activeCGCaseId = 'CASE-01';
    document.getElementById('sel-cg-case').value = 'CASE-01';
    setAllTanks(1);
  };
  document.getElementById('btn-tanks-empty').onclick = () => {
    state.activeCGCaseId = 'CASE-02';
    document.getElementById('sel-cg-case').value = 'CASE-02';
    setAllTanks(0);
  };
  document.getElementById('sl-tank-fill').oninput = (e) => {
    setAllTanks(Number(e.target.value) / 100);
  };

  // CG Case Selector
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
      if (cgCase.tankState === 'FULL') setAllTanks(1);
      else if (cgCase.tankState === 'EMPTY') setAllTanks(0);
      else if (cgCase.tankState === 'T1_ONLY') {
        state.tankLevels = { 'TNK-T1': 1, 'TNK-T2': 0, 'TNK-T3': 0, 'TNK-T4': 0 };
        robot.setTankFillLevels(state.tankLevels);
      } else if (cgCase.tankState === 'T2_ONLY') {
        state.tankLevels = { 'TNK-T1': 0, 'TNK-T2': 1, 'TNK-T3': 0, 'TNK-T4': 0 };
        robot.setTankFillLevels(state.tankLevels);
      }
      if (cgCase.armPoseId) applyArmPosePreset(cgCase.armPoseId);
    }
    updateWeightAndCGUI();
  };

  // Overlay Toggles
  const btnDim = document.getElementById('btn-dims');
  btnDim.onclick = () => {
    state.showDimensions = !state.showDimensions;
    btnDim.classList.toggle('active', state.showDimensions);
    applyAllVisualStates();
  };
  const btnCG = document.getElementById('btn-cg-overlay');
  btnCG.onclick = () => {
    state.showCG = !state.showCG;
    btnCG.classList.toggle('active', state.showCG);
    applyAllVisualStates();
  };

  // Exports
  document.getElementById('btn-export-glb').onclick = exportGLB;
  document.getElementById('btn-screenshot').onclick = captureScreenshot;

  renderTree();
  renderInspector(null);
  renderBOMTable();
  syncJointSlidersUI();
  updateWeightAndCGUI();
  applyAllVisualStates();
  setCameraView('iso');
}

// -----------------------------------------------------------------------------
// Resize & Animation Loop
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
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  if (state.brushesSpinning) {
    robot.scrubAnim.brushes.forEach((b) => {
      b.rotation.y += (b.userData.spinDir || 1) * dt * 6.5;
    });
    if (robot.scrubAnim.roller) robot.scrubAnim.roller.rotation.z += dt * 4.0;
  }

  if (state.crabDemo) {
    const t = clock.elapsedTime;
    const ang = Math.sin(t * 1.1) * 90;
    state.swerveAngleDeg = Math.round(ang);
    robot.setSwerveAngle(ang);
    const sl = document.getElementById('sl-swerve');
    const vl = document.getElementById('val-swerve');
    if (sl && vl) {
      sl.value = state.swerveAngleDeg;
      vl.textContent = `${state.swerveAngleDeg}°`;
    }
  }

  controls.update();
  renderer.render(scene, activeCamera);
}

initUI();
handleResize();
animate();
