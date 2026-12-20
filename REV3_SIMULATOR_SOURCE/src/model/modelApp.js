// Standalone Interactive 3D Robot Viewer (no washroom room, no mission simulation).
// Includes all Cleanibot-C5 hardware actions: Explore, Manual Repositioning (TransformControls),
// Smooth ~2s Brush Pickup/Swap, Fixture Tasks (Urinal/WC/Sink/Mirror), Calibrated Multi-Force
// Chemical Spray Particles, Live DSP-TANKS Sight Tubes, Dry Vacuum, Round Scrubber & Rear Wiper.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import DB from '../../../REV3_COMPONENT_DATABASE.json';
import { buildCompleteRobot } from '../models/robotBuilder.js';
import {
  TANK_SPECS,
  allTanks,
  FIXTURE_PROFILES,
  validateChemicalDispense,
} from '../sim/simulationEngine.js';
import {
  evaluateDirectSwapFrame,
  evaluateBrushRinseFrame,
  clampJointAgainstBody,
} from '../sim/missionCycle.js';

const byId = Object.fromEntries(DB.components.map((c) => [c.id, c]));
const POSES = {
  home: [0, 148, -152, 0, -86, 0],
  unfold: [0, 62, -78, 0, -35, 0],
  ready: [0, 34, -56, 0, -24, 0],
  mirror: [0, 56, -24, 0, -32, 0],
  down: [0, -8, -58, 0, -18, 0],
  ext: [0, 0, 0, 0, 0, 0],
};
const FIXTURE_POSES = {
  urinal: { joints: [0, 22, -48, 0, 8, 0], podId: 'POD-3', tool: 'urinal', chem: 'TNK-T2', targetL: 0.080 },
  wc: { joints: [0, -16, -64, 0, -18, 0], podId: 'POD-2', tool: 'red', chem: 'TNK-T3', targetL: 0.060 },
  sink: { joints: [0, 8, -42, 0, -45, 0], podId: 'POD-1', tool: 'blue', chem: 'TNK-T1', targetL: 0.070 },
  mirror: { joints: [0, 56, -24, 0, -32, 0], podId: 'POD-4', tool: 'squeegee', chem: 'TNK-T1', targetL: 0.040 },
};
const TOOL_TO_POD = { red: 'POD-2', urinal: 'POD-3', blue: 'POD-1', squeegee: 'POD-4' };
const LIM = [[-175, 175], [-45, 175], [-165, 155], [-180, 180], [-155, 135], [-180, 180]];
const SPRAY_FORCE = {
  'TNK-CW': { speed: 2.3, spread: 0.11, size: 0.0085, rate: 10 },
  'TNK-T1': { speed: 1.4, spread: 0.34, size: 0.0095, rate: 8 },
  'TNK-T2': { speed: 1.15, spread: 0.42, size: 0.008, rate: 9 },
  'TNK-T3': { speed: 1.75, spread: 0.14, size: 0.010, rate: 8 },
  'TNK-T4': { speed: 0.78, spread: 0.52, size: 0.007, rate: 6 },
};

const vp = document.getElementById('vp');
const hintEl = document.getElementById('hint');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060a13);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
vp.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const cam = new THREE.PerspectiveCamera(36, 1, 0.02, 30);
const controls = new OrbitControls(cam, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0.49, 0);

const transformControls = new TransformControls(cam, renderer.domElement);
transformControls.setSize(0.62);
const tcHelper = transformControls.getHelper();
tcHelper.visible = false;
scene.add(tcHelper);
let tcJustDragged = false;
transformControls.addEventListener('dragging-changed', (ev) => {
  controls.enabled = !ev.value;
  if (!ev.value) tcJustDragged = true;
});

const key = new THREE.DirectionalLight(0xffffff, 1.75);
key.position.set(2, 3.2, 1.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -1.3, right: 1.3, top: 1.7, bottom: -0.4, near: 0.5, far: 8 });
const rim = new THREE.DirectionalLight(0x9cc3ff, 0.75);
rim.position.set(-2, 1.5, -2);
scene.add(key, rim, new THREE.HemisphereLight(0xe0f2fe, 0x111827, 0.6));

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(2.4, 64),
  new THREE.MeshStandardMaterial({ color: 0x090f1b, roughness: 0.9 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const grid = new THREE.GridHelper(4.8, 48, 0x2a374e, 0x141d2e);
grid.position.y = 0.001;
scene.add(grid);

const robot = buildCompleteRobot();
scene.add(robot.root);
// Start cleanly with EMPTY arm wrist and ALL 4 brushes parked inside their water-filled boxes!
robot.setTool(null);
robot.setSqueegeeDown?.(true);
robot.setPodTools?.({ 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true });
robot.setPodWaterLevels?.({ 'POD-1': 1, 'POD-2': 1, 'POD-3': 1, 'POD-4': 1 });

// Compact Zero-Gap Envelope "size box" (600 x 406 x 976 mm)
const env = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(0.60, 0.976, 0.406)),
  new THREE.LineBasicMaterial({ color: 0x14b8a6 })
);
env.position.y = 0.488;
env.visible = false;
scene.add(env);

// 3D Center-of-Gravity Plumb & 492 x 284 mm Support Polygon Overlay
const cgViz = new THREE.Group();
cgViz.visible = false;
const cgBall = new THREE.Mesh(
  new THREE.SphereGeometry(0.024, 20, 16),
  new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false, transparent: true, opacity: 0.95 })
);
cgBall.renderOrder = 999;
const cgPlumbPts = [new THREE.Vector3(), new THREE.Vector3()];
const cgPlumbGeo = new THREE.BufferGeometry().setFromPoints(cgPlumbPts);
const cgPlumb = new THREE.Line(cgPlumbGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24, depthTest: false, transparent: true, opacity: 0.95 }));
cgPlumb.renderOrder = 999;
const cgFloorRing = new THREE.Mesh(
  new THREE.RingGeometry(0.022, 0.034, 24),
  new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.95 })
);
cgFloorRing.rotation.x = -Math.PI / 2;
cgFloorRing.position.y = 0.004;
cgFloorRing.renderOrder = 999;
const polyPts = [
  new THREE.Vector3(0.246, 0.003, -0.142),
  new THREE.Vector3(0.246, 0.003, 0.142),
  new THREE.Vector3(-0.246, 0.003, 0.142),
  new THREE.Vector3(-0.246, 0.003, -0.142),
  new THREE.Vector3(0.246, 0.003, -0.142),
];
const polyLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(polyPts), new THREE.LineBasicMaterial({ color: 0x10b981, depthTest: false, transparent: true, opacity: 0.95 }));
polyLine.renderOrder = 999;
cgViz.add(cgBall, cgPlumb, cgFloorRing, polyLine);
robot.root.add(cgViz);

// Stand-alone Nozzle Spray Particle Pool (no washroom room needed!)
const MAX_SPRAY = 220;
const sprayPos = new Float32Array(MAX_SPRAY * 3);
const sprayCol = new Float32Array(MAX_SPRAY * 3);
const sprayVel = new Float32Array(MAX_SPRAY * 3);
const sprayLife = new Float32Array(MAX_SPRAY);
for (let i = 0; i < MAX_SPRAY; i++) sprayPos[i * 3 + 1] = -20;
const sprayGeo = new THREE.BufferGeometry();
sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
sprayGeo.setAttribute('color', new THREE.BufferAttribute(sprayCol, 3));
const sprayPts = new THREE.Points(
  sprayGeo,
  new THREE.PointsMaterial({ size: 0.022, vertexColors: true, transparent: true, opacity: 0.88 })
);
sprayPts.frustumCulled = false;
scene.add(sprayPts);
let sprayHead = 0;
const tmpSprayCol = new THREE.Color();

function emitNozzleSpray(origin, dir, hexStr, forceCfg) {
  tmpSprayCol.set(hexStr);
  for (let n = 0; n < forceCfg.rate; n++) {
    const i = sprayHead;
    sprayHead = (sprayHead + 1) % MAX_SPRAY;
    sprayPos[i * 3] = origin.x;
    sprayPos[i * 3 + 1] = origin.y;
    sprayPos[i * 3 + 2] = origin.z;
    sprayVel[i * 3] = dir.x * forceCfg.speed + (Math.random() - 0.5) * forceCfg.spread;
    sprayVel[i * 3 + 1] = dir.y * forceCfg.speed + (Math.random() - 0.5) * forceCfg.spread * 0.7;
    sprayVel[i * 3 + 2] = dir.z * forceCfg.speed + (Math.random() - 0.5) * forceCfg.spread;
    sprayCol[i * 3] = tmpSprayCol.r;
    sprayCol[i * 3 + 1] = tmpSprayCol.g;
    sprayCol[i * 3 + 2] = tmpSprayCol.b;
    sprayLife[i] = 0.45 + Math.random() * 0.25;
  }
}

// ---------------- Live Robot State ----------------
let joints = [...POSES.home];
let target = [...POSES.home];
let explode = 0;
let cover = 1;
let xray = false;
let sleeveOn = true;
let autoBalance = true;
let showCG = false;
let selected = null;
let reposeMode = false;

let activeTool = null; // Default: no brush attached at start; all 4 brushes in pods!
let activeChem = null; // 'TNK-CW' | 'TNK-T1' | ... | null
let activeFixture = null;
let tankLevels = allTanks(1);
let podWaterLevels = { 'POD-1': 1, 'POD-2': 1, 'POD-3': 1, 'POD-4': 1 };
let dryVacOn = false;
let scrubOn = false;
let wiperDown = true;
let camShutterOpen = true;
let rinseCycleIdx = 0;

let pickupJob = null; // { fromPodId, toPodId, oldTool, newTool, t, dur, fromJoints, swappedOld, pickedNew, nextFixture }
let rinseJob = null;  // { podId, toolKind, wasEmpty, latched, t, dur, fromJoints }
let fixtureJob = null; // { fixtureId, chemId, targetL, dispensedL, rateLps, stage, stageT, fromJoints }

function setStatus(txt) {
  hintEl.textContent = txt;
}

transformControls.addEventListener('objectChange', () => {
  const grp = transformControls.object;
  if (!grp || !grp.userData.baseLocalPos) return;
  if (transformControls.mode === 'translate') {
    const base = grp.userData.baseLocalPos;
    const exp = grp.userData.explodeVec || new THREE.Vector3();
    const liftY = grp.userData.liftOffsetY || 0;
    grp.userData.userOffset.set(
      grp.position.x - (base.x + exp.x * explode),
      grp.position.y - (base.y + exp.y * explode + liftY),
      grp.position.z - (base.z + exp.z * explode)
    );
  } else if (transformControls.mode === 'rotate') {
    grp.userData.hasUserRot = true;
    grp.userData.userRot = grp.userData.userRot || new THREE.Euler();
    grp.userData.userRot.copy(grp.rotation);
  }
  const o = grp.userData.userOffset;
  const el = document.getElementById('repose-xyz');
  if (el && o) el.textContent = `Offset: (${(o.x * 1000).toFixed(0)}, ${(-o.z * 1000).toFixed(0)}, ${(o.y * 1000).toFixed(0)}) mm`;
});

function setReposition(mode, id = selected) {
  if (mode === 'off' || !id || !robot.componentMap[id]) {
    transformControls.detach();
    tcHelper.visible = false;
    reposeMode = false;
    return;
  }
  transformControls.setMode(mode);
  transformControls.attach(robot.componentMap[id]);
  tcHelper.visible = true;
  reposeMode = mode;
}

function applyCover() {
  const op = xray ? 0.16 : cover;
  robot.allMeshes.forEach((m) => {
    if (m.userData.isSimOverlay) return;
    if (m.userData.isSleeve) {
      m.visible = sleeveOn;
      if (!sleeveOn) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mt) => {
        mt.transparent = xray;
        mt.opacity = xray ? 0.18 : 1;
        mt.depthWrite = !xray;
        mt.needsUpdate = true;
      });
      return;
    }
    if (!m.userData.isShell) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mt) => {
      mt.transparent = op < 0.999;
      mt.opacity = op;
      mt.depthWrite = op >= 0.999;
      mt.needsUpdate = true;
    });
  });
}

function highlight(id) {
  robot.allMeshes.forEach((m) => {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const on = id && m.userData.componentId === id;
    mats.forEach((mt, k) => {
      if (!mt.emissive || m.name === 'STATUS_LED_BAR') return;
      const o = m.userData.origMaterials?.[k];
      if (on) { mt.emissive.setHex(0x0ea5e9); mt.emissiveIntensity = 0.5; }
      else if (o) { mt.emissive.copy(o.emissive); mt.emissiveIntensity = o.emissiveIntensity; }
    });
  });
}

const fmt = (v) => (v == null ? 'NOT SET' : v);
function showInfo(id) {
  selected = id;
  highlight(id);
  if (reposeMode) setReposition(reposeMode, id);
  document.querySelectorAll('.part').forEach((p) => p.classList.toggle('sel', p.dataset.id === id));
  const box = document.getElementById('info');
  if (!id) { box.style.display = 'none'; setReposition('off'); return; }
  const c = byId[id] || { id, name: id };
  const grp = robot.componentMap[id];
  const off = grp?.userData?.userOffset || new THREE.Vector3();
  const specs = Object.entries(c.specs || {}).map(([k, v]) => `<div class="row"><span>${k}</span><span>${v}</span></div>`).join('');
  document.getElementById('info-body').innerHTML = `
    <h2>${c.name}</h2>
    <div style="margin-bottom:6px"><code>${c.id}</code> · ${c.subsystem || ''} <span class="badge ${c.status}">${c.status || ''}</span></div>
    <div class="note" style="margin-bottom:6px">${c.purpose || ''}</div>
    <div class="row"><span>Size</span><span>${fmt(c.dimensions_mm)}</span></div>
    <div class="row"><span>Mass</span><span>${c.mass_kg != null ? c.mass_kg + ' kg' : 'NOT SET'}</span></div>
    ${specs}
    <div class="repose">
      <button id="m-move" class="${reposeMode === 'translate' ? 'active' : ''}">Move (W)</button>
      <button id="m-rot" class="${reposeMode === 'rotate' ? 'active' : ''}">Rotate (E)</button>
      <button id="m-rpos" class="btn-reset">Reset Pos</button>
      <span id="repose-xyz" style="color:#7dd3fc;font-size:10px;align-self:center;">Offset: (${(off.x * 1000).toFixed(0)}, ${(-off.z * 1000).toFixed(0)}, ${(off.y * 1000).toFixed(0)}) mm</span>
    </div>`;
  box.style.display = 'block';
  document.getElementById('m-move').onclick = () => { setReposition(reposeMode === 'translate' ? 'off' : 'translate', id); showInfo(id); };
  document.getElementById('m-rot').onclick = () => { setReposition(reposeMode === 'rotate' ? 'off' : 'rotate', id); showInfo(id); };
  document.getElementById('m-rpos').onclick = () => {
    if (grp) {
      grp.userData.userOffset?.set(0, 0, 0);
      grp.userData.hasUserRot = false;
      grp.userData.userRot?.set(0, 0, 0);
      robot.applyExplodeAndLift(explode, null);
    }
    showInfo(id);
  };
}

// Render Live Tank Bars
function renderTanksHUD() {
  const wrap = document.getElementById('tank-bars');
  wrap.innerHTML = Object.entries(TANK_SPECS).map(([tid, sp]) => {
    const f = tankLevels[tid] ?? 1;
    const rem = (f * sp.capL).toFixed(2);
    const pct = Math.round(f * 100);
    return `
      <div class="trow">
        <div class="tlbl"><span>${sp.short}</span><span id="tb-txt-${tid}">${rem} / ${sp.capL.toFixed(0)} L (${pct}%)</span></div>
        <div class="tbar"><div id="tb-bar-${tid}" style="width:${pct}%;background:${sp.color};"></div></div>
      </div>`;
  }).join('');
}
function syncTanksHUD() {
  Object.entries(TANK_SPECS).forEach(([tid, sp]) => {
    const f = tankLevels[tid] ?? 1;
    const tEl = document.getElementById(`tb-txt-${tid}`);
    const bEl = document.getElementById(`tb-bar-${tid}`);
    if (tEl) tEl.textContent = `${(f * sp.capL).toFixed(2)} / ${sp.capL.toFixed(0)} L (${Math.round(f * 100)}%)`;
    if (bEl) bEl.style.width = `${Math.round(f * 100)}%`;
  });
  robot.setTankFillLevels(tankLevels, activeChem);
  robot.setPodWaterLevels?.(podWaterLevels);
  const avgPod = (podWaterLevels['POD-1'] + podWaterLevels['POD-2'] + podWaterLevels['POD-3'] + podWaterLevels['POD-4']) * 25;
  const prEl = document.getElementById('pod-rinse-pct');
  const pbEl = document.getElementById('pod-rinse-bar');
  if (prEl) prEl.textContent = `${Math.round(avgPod)}% Full`;
  if (pbEl) pbEl.style.width = `${Math.round(avgPod)}%`;
}

function refillBrushWaterBoxes(msgPrefix = '') {
  const needed = Object.values(podWaterLevels).reduce((a, v) => a + (1 - v) * 0.45, 0);
  const drawL = Math.max(0.25, needed);
  tankLevels['TNK-CW'] = Math.max(0, tankLevels['TNK-CW'] - drawL / 15.0);
  podWaterLevels = { 'POD-1': 1, 'POD-2': 1, 'POD-3': 1, 'POD-4': 1 };
  syncTanksHUD();
  setStatus(`${msgPrefix}4 Brush water boxes flushed & refilled from Fresh Water tank (-${drawL.toFixed(2)} L).`);
}

// Parts list grouped by subsystem
const groups = {};
DB.components.forEach((c) => { (groups[c.subsystem] = groups[c.subsystem] || []).push(c); });
const partsEl = document.getElementById('parts');
document.getElementById('n-parts').textContent = DB.components.length;
Object.entries(groups).forEach(([g, list]) => {
  const h = document.createElement('div');
  h.className = 'grp';
  h.textContent = `▸ ${g} (${list.length})`;
  const wrap = document.createElement('div');
  wrap.style.display = 'none';
  h.onclick = () => { wrap.style.display = wrap.style.display === 'none' ? 'block' : 'none'; h.textContent = `${wrap.style.display === 'none' ? '▸' : '▾'} ${g} (${list.length})`; };
  list.forEach((c) => {
    const r = document.createElement('div');
    r.className = 'part';
    r.dataset.id = c.id;
    r.innerHTML = `<code>${c.id}</code><span>${c.name}</span>`;
    r.onclick = () => showInfo(c.id);
    wrap.appendChild(r);
  });
  partsEl.append(h, wrap);
});

// Joint bars
const JNAMES = ['Base turn', 'Shoulder', 'Elbow', 'Forearm roll', 'Wrist bend', 'Tool roll'];
const jEl = document.getElementById('joints');
const sliders = joints.map((v, i) => {
  const row = document.createElement('div');
  row.className = 'jrow';
  row.innerHTML = `<label><b>J${i + 1}</b>${JNAMES[i]}</label><button>−</button><input type="range" min="${LIM[i][0]}" max="${LIM[i][1]}" step="1" value="${v}"/><button>+</button><span class="mono">${v}°</span>`;
  const inp = row.querySelector('input');
  const set = (val) => {
    const rawC = Math.max(LIM[i][0], Math.min(LIM[i][1], val));
    pickupJob = null;
    rinseJob = null;
    fixtureJob = null;
    const { val: safeVal, stopped } = clampJointAgainstBody(joints, i, rawC, Boolean(activeTool));
    target[i] = safeVal;
    joints[i] = safeVal;
    inp.value = safeVal;
    row.querySelector('span').textContent = `${Math.round(safeVal)}°`;
    document.getElementById('sel-pose').value = '';
    if (stopped) {
      setStatus(`Body contact stop: J${i + 1} halted cleanly at ${Math.round(safeVal)}° to prevent penetrating inside the robot!`);
    }
  };
  inp.oninput = () => set(Number(inp.value));
  const [minus, plus] = row.querySelectorAll('button');
  minus.onclick = () => set(Math.round(joints[i]) - 5);
  plus.onclick = () => set(Math.round(joints[i]) + 5);
  jEl.appendChild(row);
  return row;
});
function syncSliders() {
  sliders.forEach((r, i) => {
    const disp = i === 5 ? ((((Math.round(joints[i]) + 180) % 360) + 360) % 360) - 180 : Math.round(joints[i]);
    r.querySelector('input').value = disp;
    r.querySelector('span').textContent = i === 5 && Math.abs(joints[i]) > 180 ? `${Math.round(joints[i])}°` : `${disp}°`;
  });
}

function syncTopButtons() {
  document.querySelectorAll('[data-fix]').forEach((b) => b.classList.toggle('active', b.dataset.fix === activeFixture));
  const atHome = joints.every((v, i) => Math.abs(v - POSES.home[i]) < 6) && !pickupJob && !fixtureJob;
  document.querySelectorAll('[data-brush]').forEach((b) => {
    const k = b.dataset.brush;
    b.classList.toggle('active', k === 'stowed' ? (!activeTool && atHome) : activeTool === k);
  });
  document.querySelectorAll('[data-chem]').forEach((b) => {
    const k = b.dataset.chem;
    b.classList.toggle('active', k === 'OFF' ? !activeChem : activeChem === k);
  });
  document.getElementById('btn-vac').classList.toggle('active', dryVacOn);
  const dustEl = document.getElementById('btn-empty-dust');
  if (dustEl) dustEl.textContent = `Empty Dust (${Math.round((robot.scrubAnim.dustLevel ?? 0.08) * 100)}%)`;
  document.getElementById('btn-scrub').classList.toggle('active', scrubOn);
  document.getElementById('btn-wiper').classList.toggle('active', wiperDown);
  document.getElementById('btn-explore').classList.toggle('active', explode > 0.05);
  document.getElementById('btn-xray').classList.toggle('active', xray);
  document.getElementById('btn-sleeve').classList.toggle('active', sleeveOn);
  document.getElementById('btn-balance')?.classList.toggle('active', autoBalance);
  document.getElementById('btn-cg')?.classList.toggle('active', showCG);
  document.getElementById('btn-cam-shutter')?.classList.toggle('active', camShutterOpen);
  document.getElementById('btn-rinse-brush')?.classList.toggle('active', Boolean(rinseJob));
}

// Immediate Direct Brush Exchange inside bay: deposits old brush in its bottle & grips new rod directly!
function beginBrushPickup(toolKind, nextFixture = null) {
  fixtureJob = null;
  rinseJob = null;
  if (!toolKind && !activeTool) {
    pickupJob = null;
    target = [...POSES.home];
    setStatus('Empty arm wrist stowed cleanly behind bay.');
    syncTopButtons();
    return;
  }
  const fromPodId = activeTool ? (TOOL_TO_POD[activeTool] || 'POD-2') : null;
  const toPodId = toolKind ? (TOOL_TO_POD[toolKind] || 'POD-2') : null;
  if (activeTool === toolKind) {
    if (nextFixture) { nextFixture.fromJoints = [...joints]; fixtureJob = nextFixture; }
    syncTopButtons();
    return;
  }
  pickupJob = {
    fromPodId,
    toPodId,
    oldTool: activeTool,
    newTool: toolKind,
    t: 0,
    dur: fromPodId && toPodId ? 2.6 : 1.8,
    fromJoints: [...joints],
    swappedOld: false,
    pickedNew: false,
    nextFixture,
  };
  setStatus(
    fromPodId && toPodId
      ? `Direct swap: dropping ${activeTool} in ${fromPodId} -> immediately gripping ${toolKind} rod in ${toPodId}...`
      : toPodId
      ? `Extending parallel jaw gripper to catch ${toolKind} brush rod in ${toPodId}...`
      : `Returning ${activeTool} brush cleanly to ${fromPodId} and opening jaw gripper...`
  );
  syncTopButtons();
}

function beginBrushRinse() {
  if (rinseJob && rinseJob.wasEmpty) {
    activeTool = null;
    robot.setTool(null);
    robot.setArmLatchEngaged(false);
    robot.setPodTools({ 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true });
  }
  fixtureJob = null;
  pickupJob = null;
  activeChem = null;
  const order = ['squeegee', 'blue', 'red', 'urinal'];
  const kind = activeTool || order[rinseCycleIdx++ % order.length];
  const podId = TOOL_TO_POD[kind] || 'POD-1';
  rinseJob = {
    podId,
    toolKind: kind,
    wasEmpty: !activeTool,
    latched: Boolean(activeTool),
    t: 0,
    dur: 4.8,
    fromJoints: [...joints],
  };
  const motionTxt = kind === 'squeegee' ? 'moving UP & DOWN inside pod along holding-bar scrub pad' : 'plunging inside pod & spinning J6 continuously (4 turns) on scrub pad';
  setStatus(`Rinsing ${kind} brush inside ${podId}: ${motionTxt} (~3.5 s)...`);
  syncTopButtons();
}

function beginFixtureAction(fid) {
  const fp = FIXTURE_POSES[fid];
  const prof = FIXTURE_PROFILES[fid];
  if (!fp || !prof) return;
  const fakeState = { eStopActive: false, hoseConnected: allTanks(true), tankLevels, pumpsActive: {} };
  const val = validateChemicalDispense(fakeState, fp.chem);
  if (!val.ok) { setStatus(val.reason); return; }

  activeFixture = fid;
  activeChem = null;
  const jobData = {
    fixtureId: fid,
    chemId: fp.chem,
    targetL: fp.targetL,
    dispensedL: 0,
    rateLps: TANK_SPECS[fp.chem].rateLps,
    stage: 'aim',
    stageT: 0,
    fromJoints: [...joints],
    targetJoints: fp.joints,
  };
  if (activeTool !== fp.tool) {
    beginBrushPickup(fp.tool, jobData);
  } else {
    pickupJob = null;
    fixtureJob = jobData;
    setStatus(`${prof.label}: aiming ${prof.toolName}, preparing ${TANK_SPECS[fp.chem].short}...`);
  }
  syncTopButtons();
}

// Views
const VIEWS = {
  iso: [1.55, 1.25, -1.45],
  exploreIso: [2.55, 1.95, -2.55],
  front: [2.1, 0.6, 0],
  side: [0, 0.6, -2.1],
  top: [0.001, 2.5, 0],
  rear: [-2.1, 0.6, 0],
};
let anim = null;
function view(name) {
  document.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('active', b.dataset.v === name));
  anim = { t: 0, from: cam.position.clone(), to: new THREE.Vector3(...(VIEWS[name] || VIEWS.iso)), tf: controls.target.clone(), tt: new THREE.Vector3(0, 0.56, 0) };
}
cam.position.set(...VIEWS.iso);

// ---------------- UI Wiring ----------------
document.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => view(b.dataset.v); });
document.getElementById('sl-cover').oninput = (e) => {
  cover = Number(e.target.value) / 100;
  xray = false;
  document.getElementById('v-cover').textContent = `${e.target.value}%`;
  applyCover(); syncTopButtons();
};
document.getElementById('sl-exp').oninput = (e) => {
  explode = Number(e.target.value) / 100;
  document.getElementById('v-exp').textContent = `${e.target.value}%`;
  syncTopButtons();
};
document.getElementById('btn-explore').onclick = () => {
  explode = explode > 0.1 ? 0 : 1;
  document.getElementById('sl-exp').value = Math.round(explode * 100);
  document.getElementById('v-exp').textContent = `${Math.round(explode * 100)}%`;
  view(explode > 0.1 ? 'exploreIso' : 'iso');
  setStatus(explode > 0 ? 'Explore Mode (2.4× spread): all parts divided in air — click any part to Move/Rotate it.' : 'Assembled 3D Robot view.');
  syncTopButtons();
};
document.getElementById('btn-xray').onclick = () => { xray = !xray; applyCover(); syncTopButtons(); };
document.getElementById('btn-sleeve').onclick = () => { sleeveOn = !sleeveOn; applyCover(); syncTopButtons(); };
document.getElementById('btn-balance').onclick = () => {
  autoBalance = !autoBalance;
  setStatus(autoBalance ? 'Active Center-of-Gravity Balance ON: suspension trims pitch/roll dynamically.' : 'Active CG Balance OFF: neutral suspension.');
  syncTopButtons();
};
document.getElementById('btn-cg').onclick = () => {
  showCG = !showCG;
  cgViz.visible = showCG;
  setStatus(showCG ? 'Showing 3D Center of Gravity plumb & 492x284 mm support polygon.' : 'CG visualizer hidden.');
  syncTopButtons();
};

document.querySelectorAll('[data-fix]').forEach((b) => {
  b.onclick = () => beginFixtureAction(b.dataset.fix);
});
document.querySelectorAll('[data-brush]').forEach((b) => {
  b.onclick = () => {
    const k = b.dataset.brush;
    activeFixture = null;
    if (k === 'stowed') {
      activeChem = null;
      if (activeTool) {
        beginBrushPickup(null, null);
      } else {
        pickupJob = null; fixtureJob = null; target = [...POSES.home];
        setStatus('Empty arm wrist stowed cleanly on top cover (all 4 brushes in rinse boxes).');
        syncTopButtons();
      }
    } else {
      beginBrushPickup(k, null);
    }
  };
});
document.getElementById('btn-swap').onclick = () => {
  const order = ['red', 'urinal', 'blue', 'squeegee'];
  const next = activeTool ? order[(order.indexOf(activeTool) + 1) % order.length] : order[0];
  beginBrushPickup(next, null);
};
document.querySelectorAll('[data-chem]').forEach((b) => {
  b.onclick = () => {
    const k = b.dataset.chem;
    fixtureJob = null;
    if (k === 'OFF') {
      activeChem = null;
      setStatus('Chemical spray stopped.');
      syncTopButtons();
      return;
    }
    if ((tankLevels[k] ?? 0) <= 0.002) {
      setStatus(`${TANK_SPECS[k].name} is empty — click Refill 31L.`);
      return;
    }
    activeChem = k;
    // Unfold arm forward from stowed pose so spray jet projects clearly forward
    if (joints.every((v, i) => Math.abs(v - POSES.home[i]) < 8) && !pickupJob) {
      target = [...POSES.ready];
    }
    setStatus(`Spraying ${TANK_SPECS[k].short} (${TANK_SPECS[k].sprayForce}) — watch live DSP-TANKS level bars!`);
    syncTopButtons();
  };
});
document.getElementById('btn-vac').onclick = () => {
  dryVacOn = !dryVacOn;
  setStatus(dryVacOn ? 'Dry Vacuum ON: extending wide 208 mm nozzle & pulling floor dust into fixed dirt box.' : 'Dry Vacuum OFF: retracting wide nozzle smoothly inside bumper.');
  syncTopButtons();
};
document.getElementById('btn-empty-dust').onclick = () => {
  robot.scrubAnim.emptyDustBox?.();
  syncTopButtons();
  setStatus('Bottom Dust Collector Box (VAC-BOX) emptied cleanly.');
};
document.getElementById('btn-rinse-brush').onclick = () => beginBrushRinse();
document.getElementById('btn-cam-shutter').onclick = () => {
  camShutterOpen = !camShutterOpen;
  robot.setBaseShutterOpen?.(camShutterOpen);
  syncTopButtons();
  setStatus(camShutterOpen ? '35° Down-tilted Orbbec Gemini 335Le Shutter OPEN.' : 'Front Gemini 335Le Inspection Shutter CLOSED.');
};
document.getElementById('btn-rinse-refill').onclick = () => refillBrushWaterBoxes('Manual rinse refill: ');
document.getElementById('btn-scrub').onclick = () => { scrubOn = !scrubOn; syncTopButtons(); };
document.getElementById('btn-wiper').onclick = () => { wiperDown = !wiperDown; robot.setSqueegeeDown(wiperDown); syncTopButtons(); };
document.getElementById('btn-refill').onclick = () => { tankLevels = allTanks(1); podWaterLevels = { 'POD-1': 1, 'POD-2': 1, 'POD-3': 1, 'POD-4': 1 }; syncTanksHUD(); setStatus('All 5 chemical tanks (31 L) & 4 brush rinse boxes refilled.'); };

document.getElementById('sel-pose').onchange = (e) => { pickupJob = null; fixtureJob = null; if (POSES[e.target.value]) target = [...POSES[e.target.value]]; };
document.getElementById('btn-arm-home').onclick = () => { pickupJob = null; fixtureJob = null; activeChem = null; target = [...POSES.home]; document.getElementById('sel-pose').value = 'home'; syncTopButtons(); };
document.getElementById('btn-bar').onclick = (e) => { document.body.classList.toggle('bar-hidden'); e.target.textContent = document.body.classList.contains('bar-hidden') ? 'Show bars ▴' : 'Hide bars ▾'; resize(); };
document.getElementById('btn-reset').onclick = () => {
  pickupJob = null; rinseJob = null; fixtureJob = null; activeChem = null; activeFixture = null; activeTool = null;
  robot.setTool(null);
  robot.setArmLatchEngaged(false);
  camShutterOpen = true; robot.setBaseShutterOpen?.(true);
  robot.setPodTools({ 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true });
  dryVacOn = false; scrubOn = false; wiperDown = true; robot.setSqueegeeDown(true);
  robot.scrubAnim.emptyDustBox?.();
  target = [...POSES.home]; document.getElementById('sel-pose').value = 'home';
  cover = 1; xray = false; sleeveOn = true; document.getElementById('sl-cover').value = 100; document.getElementById('v-cover').textContent = '100%'; applyCover();
  explode = 0; document.getElementById('sl-exp').value = 0; document.getElementById('v-exp').textContent = '0%';
  env.visible = false; document.getElementById('btn-dims').classList.remove('active');
  autoBalance = true; showCG = false; cgViz.visible = false;
  tankLevels = allTanks(1); podWaterLevels = { 'POD-1': 1, 'POD-2': 1, 'POD-3': 1, 'POD-4': 1 };
  Object.values(robot.componentMap).forEach((g) => { g.userData.userOffset?.set(0, 0, 0); g.userData.hasUserRot = false; });
  robot.applyExplodeAndLift(0, null);
  showInfo(null); view('iso'); syncTanksHUD(); syncTopButtons();
  setStatus('Default state: empty wrist, all 4 brushes rinsing in water boxes. Pick any fixture or brush!');
};
document.getElementById('btn-dims').onclick = (e) => { env.visible = !env.visible; e.target.classList.toggle('active', env.visible); };
document.getElementById('btn-panel').onclick = () => { document.body.classList.toggle('panel-open'); resize(); };
document.getElementById('info-x').onclick = () => showInfo(null);
const focus = (on) => { document.body.classList.toggle('focus', on); resize(); };
document.getElementById('btn-fs').onclick = async () => {
  if (document.fullscreenElement) { document.exitFullscreen(); return; }
  let ok = false;
  try { if (document.fullscreenEnabled) { await document.documentElement.requestFullscreen(); ok = true; } } catch (err) { ok = false; }
  if (!ok) focus(true);
};
document.getElementById('btn-exit').onclick = () => focus(false);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') focus(false);
  if (selected && (e.key === 'w' || e.key === 'W')) { setReposition('translate', selected); showInfo(selected); }
  if (selected && (e.key === 'e' || e.key === 'E')) { setReposition('rotate', selected); showInfo(selected); }
});

function exportGLB(cb) {
  const prevExp = explode;
  robot.applyExplodeAndLift(0, null);
  new GLTFExporter().parse(robot.root, (res) => { robot.applyExplodeAndLift(prevExp, null); cb(res); }, (err) => console.error(err), { binary: true });
}
document.getElementById('btn-glb').onclick = () => exportGLB((buf) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
  a.download = 'Cleanibot_C5_Rev3_2_robot.glb';
  a.click();
});

const ray = new THREE.Raycaster();
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (tcJustDragged) { tcJustDragged = false; return; }
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
  const skipShell = xray || cover < 0.6;
  const hit = ray.intersectObjects(robot.allMeshes, false).find((h) => h.object.visible && !h.object.userData.isSimOverlay && !(h.object.userData.isShell && skipShell));
  showInfo(hit ? hit.object.userData.componentId : null);
});

function resize() {
  const w = vp.clientWidth || 800;
  const h = vp.clientHeight || 600;
  renderer.setSize(w, h);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
renderTanksHUD();
syncTanksHUD();
syncTopButtons();
resize();

let curExp = 0;
const clock = new THREE.Clock();
const nozW = new THREE.Vector3();
const nozQ = new THREE.Quaternion();
const nozDir = new THREE.Vector3();

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());

  // 1. Direct In-Bay Tool Exchange / Rod Gripper Job
  if (pickupJob) {
    pickupJob.t += dt;
    const f = evaluateDirectSwapFrame(pickupJob.fromJoints, pickupJob.fromPodId, pickupJob.toPodId, pickupJob.t, pickupJob.dur);
    joints = f.joints;
    target = [...f.joints];
    robot.setArmLatchEngaged(f.latchClosed);
    if (f.swappedOld && !pickupJob.swappedOld) {
      pickupJob.swappedOld = true;
      activeTool = null;
      robot.setTool(null);
      if (pickupJob.fromPodId) {
        podWaterLevels[pickupJob.fromPodId] = Math.max(0.35, (podWaterLevels[pickupJob.fromPodId] ?? 1) - 0.25);
      }
      robot.setPodTools({
        'POD-1': true,
        'POD-2': true,
        'POD-3': true,
        'POD-4': true,
      });
    }
    if (f.pickedNew && !pickupJob.pickedNew) {
      pickupJob.pickedNew = true;
      activeTool = pickupJob.newTool;
      robot.setTool(activeTool);
      robot.setPodTools({
        'POD-1': activeTool !== 'blue',
        'POD-2': activeTool !== 'red',
        'POD-3': activeTool !== 'urinal',
        'POD-4': activeTool !== 'squeegee',
      });
    }
    syncSliders();
    if (f.done) {
      const nextFix = pickupJob.nextFixture;
      const hadTool = Boolean(activeTool);
      pickupJob = null;
      robot.setArmLatchEngaged(hadTool);
      if (nextFix) {
        nextFix.fromJoints = [...joints];
        fixtureJob = nextFix;
        setStatus(`Gripper locked onto ${activeTool} rod! Aiming at ${FIXTURE_PROFILES[nextFix.fixtureId].label} & dispensing ${TANK_SPECS[nextFix.chemId].short}...`);
      } else if (!activeTool) {
        target = [...POSES.home];
        refillBrushWaterBoxes('Post-use rinse complete: ');
      } else {
        target = [...POSES.ready];
        setStatus(`Gripped ${activeTool} rod solidly from ${TOOL_TO_POD[activeTool]}.`);
      }
      syncTopButtons();
    }
  } else if (rinseJob) {
    // 1b. In-Pod Scrub-Pad Rinse Cycle (J6 continuous turn or vertical pad plunge!)
    rinseJob.t += dt;
    const f = evaluateBrushRinseFrame(rinseJob.fromJoints, rinseJob.podId, rinseJob.toolKind, rinseJob.t, rinseJob.dur);
    joints = f.joints;
    target = [...f.joints];
    if (rinseJob.wasEmpty && rinseJob.t / rinseJob.dur >= 0.20 && !rinseJob.latched) {
      rinseJob.latched = true;
      activeTool = rinseJob.toolKind;
      robot.setTool(activeTool);
      robot.setArmLatchEngaged(true);
      robot.setPodTools({
        'POD-1': activeTool !== 'blue',
        'POD-2': activeTool !== 'red',
        'POD-3': activeTool !== 'urinal',
        'POD-4': activeTool !== 'squeegee',
      });
    }
    if (f.scrubbing) {
      podWaterLevels[rinseJob.podId] = Math.max(0.32, (podWaterLevels[rinseJob.podId] ?? 1) - dt * 0.14);
    }
    if (rinseJob.wasEmpty && rinseJob.t / rinseJob.dur >= 0.88 && rinseJob.latched) {
      rinseJob.latched = false;
      activeTool = null;
      robot.setTool(null);
      robot.setArmLatchEngaged(false);
      robot.setPodTools({ 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true });
    }
    syncSliders();
    if (f.done) {
      const doneKind = rinseJob.toolKind;
      const donePod = rinseJob.podId;
      const wasEmpty = rinseJob.wasEmpty;
      rinseJob = null;
      target = wasEmpty ? [...POSES.home] : [...POSES.ready];
      refillBrushWaterBoxes(`Finished ${doneKind} scrub-pad rinse in ${donePod}: `);
      syncTopButtons();
    }
  } else if (fixtureJob) {
    // 2. Fixture Action Job (aim -> calibrated dispensing -> auto-stop & refill pod rinse water!)
    const j = fixtureJob;
    j.stageT += dt;
    if (j.stage === 'aim') {
      const u = Math.min(1, j.stageT / 0.7);
      const su = u * u * (3 - 2 * u);
      joints = j.fromJoints.map((v, k) => v + (j.targetJoints[k] - v) * su);
      target = [...joints];
      syncSliders();
      if (u >= 1) { j.stage = 'spray'; j.stageT = 0; activeChem = j.chemId; syncTopButtons(); }
    } else if (j.stage === 'spray') {
      joints[0] = j.targetJoints[0] + Math.sin(j.stageT * 4.5) * 6;
      target[0] = joints[0];
      syncSliders();
      const stepL = Math.min(j.targetL - j.dispensedL, j.rateLps * dt);
      j.dispensedL += stepL;
      tankLevels[j.chemId] = Math.max(0, tankLevels[j.chemId] - stepL / TANK_SPECS[j.chemId].capL);
      setStatus(`${FIXTURE_PROFILES[j.fixtureId].label}: Spraying ${TANK_SPECS[j.chemId].short} ${(j.dispensedL * 1000).toFixed(1)} / ${(j.targetL * 1000).toFixed(0)} mL`);
      if (j.dispensedL >= j.targetL - 1e-5 || tankLevels[j.chemId] <= 0.002) {
        activeChem = null;
        fixtureJob = null;
        const usedPod = TOOL_TO_POD[activeTool];
        if (usedPod) {
          pickupJob = {
            podId: usedPod,
            toolKind: activeTool,
            action: 'drop',
            t: 0,
            dur: 1.4,
            fromJoints: [...joints],
            swapped: false,
            followPickTool: null,
            nextFixture: null,
          };
          setStatus(`Complete (${(j.dispensedL * 1000).toFixed(1)} mL)! Returning brush to ${usedPod} for water rinse & auto-refill...`);
        }
        syncTopButtons();
      }
    }
  } else {
    let moving = false;
    for (let i = 0; i < 6; i++) {
      const d = target[i] - joints[i];
      if (Math.abs(d) > 0.05) { joints[i] += d * Math.min(1, dt * 5); moving = true; }
    }
    if (moving) syncSliders();
  }
  robot.setArmJoints(joints, activeChem !== null || !joints.every((v, i) => Math.abs(v - POSES.home[i]) < 8));

  // 3. Explode interpolation
  if (Math.abs(curExp - explode) > 1e-4) {
    curExp += (explode - curExp) * Math.min(1, dt * 8);
    if (Math.abs(curExp - explode) < 1e-3) curExp = explode;
    robot.applyExplodeAndLift(curExp, null);
  }

  // 4. Dry Vacuum Nozzle + Dust Box Suction + Round Scrubber + Live Tank Display + Active CG Balance
  robot.scrubAnim.updateDryVacuum?.(dryVacOn, dt, clock.elapsedTime);
  if (scrubOn) robot.scrubAnim.brushes.forEach((b) => { b.rotation.y += dt * 9.0; });

  const estCG = robot.computeEstimatedDynamicCG(DB, tankLevels);
  const trim = robot.applyActiveBalanceTrim?.(estCG.cg_mm, autoBalance && explode < 0.05 && curExp < 0.05, true) || { pitchDeg: 0, rollDeg: 0 };
  if (cgViz.visible) {
    const cx = estCG.cg_mm[0] / 1000;
    const cy = estCG.cg_mm[2] / 1000;
    const cz = -estCG.cg_mm[1] / 1000;
    cgBall.position.set(cx, cy, cz);
    cgFloorRing.position.set(cx, 0.004, cz);
    const posAttr = cgPlumbGeo.attributes.position;
    posAttr.setXYZ(0, cx, cy, cz);
    posAttr.setXYZ(1, cx, 0.004, cz);
    posAttr.needsUpdate = true;
  }
  const cgEl = document.getElementById('cg-balance-txt');
  if (cgEl) {
    const balState = estCG.minMargin_mm >= 40 ? 'BALANCED · TYRES LOCKED' : 'CAUTION';
    cgEl.style.color = estCG.minMargin_mm >= 40 ? '#34d399' : '#f59e0b';
    cgEl.textContent = `${balState} (${estCG.totalMass_kg.toFixed(1)}kg) · CG(${estCG.cg_mm.map((v) => v.toFixed(0)).join(',')})mm · L/R ${estCG.lrPct[0].toFixed(0)}/${estCG.lrPct[1].toFixed(0)}% · Margin ${estCG.minMargin_mm.toFixed(0)}mm · Rock 0.00°`;
  }

  if (activeChem) {
    if (!fixtureJob) {
      const sp = TANK_SPECS[activeChem];
      tankLevels[activeChem] = Math.max(0, tankLevels[activeChem] - (sp.rateLps * dt) / sp.capL);
      if (tankLevels[activeChem] <= 0.002) { activeChem = null; syncTopButtons(); }
    }
    if (activeChem && robot.armPivots.nozzleTip) {
      robot.armPivots.nozzleTip.getWorldPosition(nozW);
      robot.armPivots.nozzleTip.getWorldQuaternion(nozQ);
      nozDir.set(1, 0, 0).applyQuaternion(nozQ);
      emitNozzleSpray(nozW, nozDir, TANK_SPECS[activeChem].color, SPRAY_FORCE[activeChem] || SPRAY_FORCE['TNK-T1']);
    }
  }
  // Update spray particle physics
  let dirtySpray = false;
  for (let i = 0; i < MAX_SPRAY; i++) {
    if (sprayLife[i] <= 0) continue;
    dirtySpray = true;
    sprayLife[i] -= dt;
    sprayVel[i * 3 + 1] -= 3.2 * dt;
    sprayPos[i * 3] += sprayVel[i * 3] * dt;
    sprayPos[i * 3 + 1] += sprayVel[i * 3 + 1] * dt;
    sprayPos[i * 3 + 2] += sprayVel[i * 3 + 2] * dt;
    if (sprayPos[i * 3 + 1] < 0.004 || sprayLife[i] <= 0) { sprayLife[i] = 0; sprayPos[i * 3 + 1] = -20; }
  }
  if (dirtySpray) sprayGeo.attributes.position.needsUpdate = true;
  if (activeChem) sprayGeo.attributes.color.needsUpdate = true;

  syncTanksHUD();

  if (anim) {
    anim.t = Math.min(1, anim.t + dt / 0.5);
    const u = 1 - (1 - anim.t) ** 3;
    cam.position.lerpVectors(anim.from, anim.to, u);
    controls.target.lerpVectors(anim.tf, anim.tt, u);
    if (anim.t >= 1) anim = null;
  }
  controls.update();
  renderer.render(scene, cam);
}
applyCover();
loop();
window.__MODEL__ = {
  robot,
  exportGLB,
  scene,
  beginBrushPickup,
  beginFixtureAction,
  setPose: (k) => { target = [...POSES[k]]; joints = [...POSES[k]]; },
};
