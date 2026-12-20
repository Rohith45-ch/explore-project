import * as THREE from 'three';
import { ARM_JOINTS, ARM_PRESETS, CHEMICAL_TANKS, REAR_TOOLS } from '../geometry/robotAssembly.js';
import { MM_TO_M } from '../geometry/coords.js';

// Curated key components shown with automatic leader-line callouts in Explore mode
const HERO_CALLOUT_IDS = [
  'ARM-J2',
  'ARM-PIPE-SLEEVE',
  'RTE-ARM-PIPES-6',
  'EOAT-NOZZLE',
  'TOOL-REAR-BAY',
  'TOOL-TOILET-BRUSH',
  'TOOL-SPONGE',
  'TOOL-SQUEEGEE',
  'TOOL-FLOOR-MOP',
  'TNK-WATER-15L',
  'TNK-NEUTRAL-7L',
  'TNK-HOCL-6L',
  'TNK-ACID-2L',
  'TNK-FRAGRANCE-1L',
  'PMP-MANIFOLD',
  'VAC-DUST-BOX',
  'SCR-BIG-ROUND',
  'VAC-NOZZLE-ARM',
  'FLD-REAR-WIPER',
  'CAM-FRONT',
  'DSP-TANK-GAUGES',
  'ELC-BATTERY',
  'SHL-TOP-LID',
];

// Each chemical uses its own realistic spray pressure, cone shape, & droplet physics
const SPRAY_MODES = [
  { key: 'off', label: 'Off', barText: 'Ready • OFF', colorHex: 0x38bdf8, chemKey: null, rateLps: 0 },
  {
    key: 'water',
    label: 'Water 15L',
    barText: '7.5 bar High-Force Jet',
    colorHex: 0x38bdf8,
    chemKey: 'water',
    rateLps: 0.16,
    lengthM: 0.62,
    spreadY: 0.55,
    spreadZ: 0.55,
    speed: 3.4,
    dropScale: 0.85,
    opacity: 0.36,
  },
  {
    key: 'neutral',
    label: 'Neutral 7L',
    barText: '3.2 bar Wide Fan Wash',
    colorHex: 0x10b981,
    chemKey: 'neutral',
    rateLps: 0.10,
    lengthM: 0.48,
    spreadY: 0.30,
    spreadZ: 1.65,
    speed: 1.9,
    dropScale: 1.0,
    opacity: 0.32,
  },
  {
    key: 'hocl',
    label: 'HOCl 6L',
    barText: '2.5 bar Broad Mist',
    colorHex: 0x3b82f6,
    chemKey: 'hocl',
    rateLps: 0.08,
    lengthM: 0.52,
    spreadY: 1.25,
    spreadZ: 1.25,
    speed: 1.3,
    dropScale: 0.75,
    opacity: 0.28,
  },
  {
    key: 'acid',
    label: 'Acid 2L',
    barText: '4.5 bar Focused Foam',
    colorHex: 0xf59e0b,
    chemKey: 'acid',
    rateLps: 0.06,
    lengthM: 0.42,
    spreadY: 0.78,
    spreadZ: 0.78,
    speed: 2.0,
    dropScale: 1.65,
    opacity: 0.38,
  },
  {
    key: 'fragrance',
    label: 'Fragrance 1L',
    barText: '1.4 bar Light Plume',
    colorHex: 0xc084fc,
    chemKey: 'fragrance',
    rateLps: 0.025,
    lengthM: 0.56,
    spreadY: 1.55,
    spreadZ: 1.55,
    speed: 0.75,
    dropScale: 0.55,
    opacity: 0.22,
  },
];

export function createViewerUI({
  appEl,
  partsData,
  robot,
  viewerScene,
  picker,
  onDownloadGlb,
  onDownloadStl,
  onDownloadDxf,
  onSelectBrushAction,
  onSelectSprayAction,
  onSmartMode,
  onSetJointsImmediate,
  getCurrentJoints,
}) {
  const partLookup = Object.fromEntries(partsData.map((p) => [p.id, p]));
  const subsystems = [...new Set(partsData.map((p) => p.subsystem))];

  // 1. Explore Callouts SVG + Badges Layer
  const exploreLayer = document.createElement('div');
  exploreLayer.id = 'explore-layer';
  exploreLayer.innerHTML = `<svg id="explore-svg"></svg>`;
  appEl.appendChild(exploreLayer);
  const exploreSvg = exploreLayer.querySelector('#explore-svg');

  // 2. Top Studio Bar (2 neat rows matching reference options with simple clear names)
  const topbar = document.createElement('header');
  topbar.className = 'topbar';
  topbar.innerHTML = `
    <div class="topbar-row">
      <div class="brand-pill">
        <span class="brand-badge">3D STUDIO</span>
        <div>
          <div class="brand-title">SANIBOT-X1 <span class="brand-sub">5-Tank Cleaning Robot • 6-DOF Arm</span></div>
        </div>
      </div>

      <div class="ctrl-group">
        <button type="button" id="edit-toggle" class="btn-green active">Edit: ON</button>
        <button type="button" id="mode-move" class="active">Move (W)</button>
        <button type="button" id="mode-rot">Rotate (E)</button>
        <label style="display:flex;align-items:center;gap:3px;cursor:pointer;">
          <input type="checkbox" id="snap-chk" /> Snap
        </label>
      </div>

      <div class="ctrl-group">
        <span class="grp-label">Finish:</span>
        <button type="button" data-finish="titanium" class="finish-btn active">Titanium</button>
        <button type="button" data-finish="obsidian" class="finish-btn">Obsidian</button>
      </div>

      <div class="ctrl-group">
        <span class="grp-label">View:</span>
        <button type="button" data-vstyle="shaded" class="vstyle-btn active">Shaded</button>
        <button type="button" data-vstyle="xray" class="vstyle-btn">X-Ray</button>
        <button type="button" data-vstyle="internals" class="vstyle-btn">Internals (Peel)</button>
        <button type="button" data-vstyle="peel-tanks" class="vstyle-btn">Peel Tanks</button>
        <button type="button" data-vstyle="wire" class="vstyle-btn">Wire</button>
      </div>

      <div class="ctrl-group">
        <button type="button" id="explore-btn" class="btn-explore">Explore</button>
        <span class="grp-label">Separate:</span>
        <input id="explode-slider" type="range" min="0" max="100" value="0" style="width:76px" />
        <span id="explode-val" class="ctrl-val">0%</span>
        <button type="button" id="labels-btn" class="active" title="Toggle component labels in Explore">Labels</button>
      </div>

      <div class="ctrl-group">
        <button type="button" id="undo-btn">Undo</button>
        <button type="button" id="reset-btn" class="btn-danger">Reset</button>
        <button type="button" id="stl-btn" class="btn-teal">Save .STL</button>
        <button type="button" id="dxf-btn" class="btn-teal">Save .DXF</button>
        <button type="button" id="glb-btn" class="btn-teal">Save .GLB</button>
      </div>
    </div>

    <div class="topbar-row">
      <div class="ctrl-group">
        <span class="grp-label">Brush Change:</span>
        <button type="button" data-brush="stowed" class="brush-btn active">Stowed</button>
        <button type="button" data-brush="toilet" class="brush-btn">Toilet Brush</button>
        <button type="button" data-brush="sponge" class="brush-btn">Sponge</button>
        <button type="button" data-brush="squeegee" class="brush-btn">Squeegee</button>
        <button type="button" data-brush="mop" class="brush-btn">Floor Mop</button>
        <button type="button" data-brush="autoswap" class="brush-btn">Auto Swap</button>
      </div>

      <div class="ctrl-group">
        <span class="grp-label">Spray Jet:</span>
        ${SPRAY_MODES.map(
          (s) => `<button type="button" data-spray="${s.key}" class="spray-btn ${s.key === 'off' ? 'active' : ''}">${s.label}</button>`
        ).join('')}
      </div>

      <div class="ctrl-group">
        <button type="button" id="floor-clean-btn" class="btn-green">Round Scrub: OFF</button>
        <button type="button" id="dry-vac-btn" class="btn-green">Dry Vacuum: OFF</button>
      </div>

      <div class="ctrl-group">
        <span class="grp-label">Tasks:</span>
        <button type="button" data-task="toilet" class="task-btn">Toilet</button>
        <button type="button" data-task="floor" class="task-btn">Floor</button>
        <button type="button" data-task="mirror" class="task-btn">Mirror</button>
        <button type="button" data-task="fresh" class="task-btn">Fresh</button>
      </div>
    </div>
  `;
  appEl.appendChild(topbar);

  function syncTopbarLayout() {
    const h = topbar.offsetHeight || 76;
    document.documentElement.style.setProperty('--topbar-bottom', `${h + 14}px`);
  }
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncTopbarLayout).observe(topbar);
  }
  requestAnimationFrame(syncTopbarLayout);

  // 3. Left Inspector & Parts Sidebar
  const leftPanel = document.createElement('aside');
  leftPanel.className = 'left-panel';
  leftPanel.innerHTML = `
    <button type="button" class="panel-collapse-btn" id="left-toggle" title="Collapse/Expand Inspector">◀</button>
    <div class="panel-scroll">
      <div class="sec-hdr">
        <span>Component Details</span>
        <span id="sel-badge" style="color:#6ee7b7;font-size:10px;">NO SELECTION</span>
      </div>

      <div class="details-box" id="details-box">
        <div class="details-name" id="info-name">Click any part on the robot</div>
        <div class="details-use" id="info-use">Click Explore to divide all parts in the air with labels, or click any part to move/reposition it anywhere on the robot.</div>
        <div class="details-meta">
          <span class="k">Part ID</span><span id="info-id">—</span>
          <span class="k">Group</span><span id="info-subsys">—</span>
          <span class="k">Size</span><span id="info-size">—</span>
          <span class="k">3D Box</span><span id="info-bbox">—</span>
        </div>
        <div class="details-actions" id="info-actions" style="display:none">
          <button type="button" id="part-focus-btn">Focus</button>
          <button type="button" id="part-isolate-btn">Isolate</button>
          <button type="button" id="part-hide-btn">Hide</button>
          <button type="button" id="part-resetpos-btn">Reset Pos</button>
          <button type="button" id="part-showall-btn">Show All</button>
        </div>
      </div>

      <div class="sec-hdr">
        <span>Move / Reposition Part</span>
        <span style="color:#94a3b8;font-size:9.5px;">Drag 3D Arrows or Type</span>
      </div>
      <div class="transform-grid">
        <span class="lbl">Pos mm</span>
        <input type="number" id="tx-x" step="5" value="0" disabled />
        <input type="number" id="tx-y" step="5" value="0" disabled />
        <input type="number" id="tx-z" step="5" value="0" disabled />
        <span class="lbl">Rot °</span>
        <input type="number" id="rx-x" step="5" value="0" disabled />
        <input type="number" id="rx-y" step="5" value="0" disabled />
        <input type="number" id="rx-z" step="5" value="0" disabled />
      </div>

      <div class="tab-bar">
        <button type="button" id="tab-parts" class="active">Parts (${partsData.length})</button>
        <button type="button" id="tab-layers">Layers (${subsystems.length})</button>
      </div>

      <div id="parts-tab-body">
        <input type="text" id="part-search" class="search-input" placeholder="Search parts (e.g. tank, pipe, brush)..." />
        <div class="parts-list" id="parts-list" style="margin-top:6px;">
          ${partsData
            .map(
              (p) => `
            <button type="button" class="part-btn" data-part-id="${p.id}">
              <div class="part-btn-main">
                <div class="part-name">${p.name}</div>
                <div class="part-use-sub">${p.use}</div>
              </div>
              <span style="color:var(--accent);font-family:monospace;font-size:9.5px;">${p.id.split('-')[0]}</span>
            </button>`
            )
            .join('')}
        </div>
      </div>

      <div id="layers-tab-body" style="display:none">
        <div class="layer-list">
          ${subsystems
            .map(
              (sub) => `
            <label class="layer-chk">
              <input type="checkbox" class="layer-toggle" data-subsys="${sub}" checked />
              <span>${sub.replace('-', ' ')}</span>
            </label>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
  appEl.appendChild(leftPanel);

  // 4. Top-Right View Cube
  const viewCube = document.createElement('section');
  viewCube.className = 'view-cube';
  viewCube.innerHTML = `
    <div class="view-cube-title">CAMERA VIEW</div>
    <div class="view-cube-grid" id="view-buttons">
      ${['ISO', 'TOP', 'FRONT', 'LEFT', 'RIGHT', 'BACK']
        .map((v) => `<button type="button" data-view="${v}" class="${v === 'ISO' ? 'active' : ''}">${v}</button>`)
        .join('')}
    </div>
  `;
  appEl.appendChild(viewCube);

  // 5. Bottom-Right Status & Creative 5-Tank Chemical Monitor HUD
  const statusHud = document.createElement('section');
  statusHud.className = 'status-hud';
  statusHud.innerHTML = `
    <div class="hud-head">
      <div class="hud-title">CHEMICALS • ARM • BALANCE</div>
      <div class="hud-pill" id="hud-safe-pill">SAFE & BALANCED</div>
    </div>
    <div class="hud-status-line" id="hud-arm-state">BRUSH RACK: Stowed (4 Brushes Sanitized)</div>
    <div class="hud-kv">
      <span>Spray Pressure:</span>
      <span class="val-ok" id="hud-spray-state">7.5 bar Ready • OFF</span>
    </div>
    <div class="chem-grid" id="chem-grid">
      ${CHEMICAL_TANKS.map(
        (t) => `
        <div class="chem-row" data-chem-key="${t.key}">
          <div class="chem-row-top">
            <span class="chem-name">${t.name}</span>
            <span class="chem-qty" id="qty-${t.key}" style="color:${t.colorCss}">${t.capacityL.toFixed(1)} / ${t.capacityL.toFixed(0)} L</span>
          </div>
          <div class="chem-bar-bg">
            <div class="chem-bar-fill" id="bar-${t.key}" style="width:100%;background:${t.colorCss}"></div>
          </div>
        </div>`
      ).join('')}
    </div>
    <div class="hud-fill-bar">
      <span style="color:var(--muted);font-size:10.5px;">Fill:</span>
      <input type="range" id="fill-slider" min="0" max="100" value="100" style="width:86px" />
      <span id="fill-val" style="font-family:monospace;min-width:32px;">100%</span>
      <button type="button" id="refill-btn" class="btn-teal">Refill</button>
      <button type="button" id="drain-btn">Drain</button>
      <label style="display:flex;align-items:center;gap:3px;cursor:pointer;font-size:10px;">
        <input type="checkbox" id="cog-chk" /> CoG
      </label>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <button type="button" id="joints-toggle-btn" style="width:100%;">Arm Joint Sliders (J1–J6) ▾</button>
    </div>
    <div class="joints-drawer hidden" id="joints-drawer">
      ${ARM_JOINTS.map(
        (j, idx) => `
        <div class="joint-mini" data-joint-idx="${idx}">
          <span>${j.label}</span>
          <input type="range" class="joint-slider" min="${j.min}" max="${j.max}" step="1" value="${ARM_PRESETS['Ready (Front)'][idx]}" />
          <span class="joint-angle">${ARM_PRESETS['Ready (Front)'][idx]}°</span>
        </div>`
      ).join('')}
    </div>
  `;
  appEl.appendChild(statusHud);

  // 6. Bottom-Left Footer Hint
  const statusFooter = document.createElement('div');
  statusFooter.className = 'status-footer';
  statusFooter.id = 'status-footer';
  statusFooter.textContent = 'READY — Click any part to inspect or drag arrows to move it | Click Explore to divide parts in the air';
  appEl.appendChild(statusFooter);

  // Element refs
  const editToggle = topbar.querySelector('#edit-toggle');
  const modeMoveBtn = topbar.querySelector('#mode-move');
  const modeRotBtn = topbar.querySelector('#mode-rot');
  const snapChk = topbar.querySelector('#snap-chk');
  const finishBtns = [...topbar.querySelectorAll('.finish-btn')];
  const vstyleBtns = [...topbar.querySelectorAll('.vstyle-btn')];
  const exploreBtn = topbar.querySelector('#explore-btn');
  const explodeSlider = topbar.querySelector('#explode-slider');
  const explodeVal = topbar.querySelector('#explode-val');
  const labelsBtn = topbar.querySelector('#labels-btn');
  const undoBtn = topbar.querySelector('#undo-btn');
  const resetBtn = topbar.querySelector('#reset-btn');
  const stlBtn = topbar.querySelector('#stl-btn');
  const dxfBtn = topbar.querySelector('#dxf-btn');
  const glbBtn = topbar.querySelector('#glb-btn');
  const brushBtns = [...topbar.querySelectorAll('.brush-btn')];
  const sprayBtns = [...topbar.querySelectorAll('.spray-btn')];
  const floorCleanBtn = topbar.querySelector('#floor-clean-btn');
  const dryVacBtn = topbar.querySelector('#dry-vac-btn');
  const taskBtns = [...topbar.querySelectorAll('.task-btn')];

  const leftToggle = leftPanel.querySelector('#left-toggle');
  const selBadge = leftPanel.querySelector('#sel-badge');
  const infoActions = leftPanel.querySelector('#info-actions');
  const txInputs = [leftPanel.querySelector('#tx-x'), leftPanel.querySelector('#tx-y'), leftPanel.querySelector('#tx-z')];
  const rxInputs = [leftPanel.querySelector('#rx-x'), leftPanel.querySelector('#rx-y'), leftPanel.querySelector('#rx-z')];
  const tabParts = leftPanel.querySelector('#tab-parts');
  const tabLayers = leftPanel.querySelector('#tab-layers');
  const partsTabBody = leftPanel.querySelector('#parts-tab-body');
  const layersTabBody = leftPanel.querySelector('#layers-tab-body');
  const partSearch = leftPanel.querySelector('#part-search');
  const partButtons = [...leftPanel.querySelectorAll('.part-btn')];
  const layerToggles = [...leftPanel.querySelectorAll('.layer-toggle')];

  const viewButtons = [...viewCube.querySelectorAll('button')];
  const hudArmState = statusHud.querySelector('#hud-arm-state');
  const hudSprayState = statusHud.querySelector('#hud-spray-state');
  const fillSlider = statusHud.querySelector('#fill-slider');
  const fillVal = statusHud.querySelector('#fill-val');
  const refillBtn = statusHud.querySelector('#refill-btn');
  const drainBtn = statusHud.querySelector('#drain-btn');
  const cogChk = statusHud.querySelector('#cog-chk');
  const jointsToggleBtn = statusHud.querySelector('#joints-toggle-btn');
  const jointsDrawer = statusHud.querySelector('#joints-drawer');
  const jointRows = [...statusHud.querySelectorAll('.joint-mini')];

  // State
  let editEnabled = true;
  let gizmoMode = 'translate';
  let exploreActive = false;
  let exploreTargetPct = 0;
  let currentExplodePct = 0;
  let labelsVisible = true;
  let currentViewStyle = 'shaded';
  let isolatedPartId = null;
  let floorCleanOn = false;
  let dryVacOn = false;
  const undoStack = [];

  // Build Explore callout DOM nodes once
  const badgeElements = new Map();
  for (const id of HERO_CALLOUT_IDS) {
    const p = partLookup[id];
    if (!p) continue;
    const el = document.createElement('div');
    el.className = 'explore-badge';
    el.style.display = 'none';
    el.innerHTML = `<div class="explore-badge-title">${p.name}</div><div class="explore-badge-use">${p.use}</div>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      picker.selectPart(id);
    });
    el.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      if (robot.partMap[id]) viewerScene.focusObject(robot.partMap[id]);
    });
    exploreLayer.appendChild(el);
    badgeElements.set(id, el);
  }

  function pushUndo(partId) {
    const g = robot.partMap[partId];
    if (!g) return;
    undoStack.push({
      partId,
      offset: g.userData.userOffset.clone(),
      rot: g.userData.userRot.clone(),
    });
    if (undoStack.length > 40) undoStack.shift();
  }

  function syncTransformInputs(partId) {
    const g = partId ? robot.partMap[partId] : null;
    const enabled = Boolean(g);
    [...txInputs, ...rxInputs].forEach((inp) => { inp.disabled = !enabled; });
    if (!g) {
      [...txInputs, ...rxInputs].forEach((inp) => { inp.value = '0'; });
      return;
    }
    const off = g.userData.userOffset;
    const rot = g.userData.userRot;
    txInputs[0].value = String(Math.round(off.x / MM_TO_M));
    txInputs[1].value = String(Math.round(-off.z / MM_TO_M));
    txInputs[2].value = String(Math.round(off.y / MM_TO_M));
    rxInputs[0].value = String(Math.round(THREE.MathUtils.radToDeg(rot.x)));
    rxInputs[1].value = String(Math.round(THREE.MathUtils.radToDeg(rot.z)));
    rxInputs[2].value = String(Math.round(THREE.MathUtils.radToDeg(rot.y)));
  }

  // TransformControls sync for repositioning parts freely
  let dragStartCaptured = false;
  let dragStartPos = new THREE.Vector3();
  let dragStartRot = new THREE.Euler();

  viewerScene.transformControls.addEventListener('mouseDown', () => {
    const obj = viewerScene.transformControls.object;
    if (obj) {
      pushUndo(obj.userData.partId);
      dragStartPos.copy(obj.position);
      dragStartRot.copy(obj.rotation);
      dragStartCaptured = true;
    }
  });

  viewerScene.transformControls.addEventListener('objectChange', () => {
    const obj = viewerScene.transformControls.object;
    if (!obj || !dragStartCaptured) return;
    const id = obj.userData.partId;
    const t = Math.max(0, Math.min(1, currentExplodePct / 100)) * 1.45;
    const expectedBase = obj.userData.basePos.clone().addScaledVector(obj.userData.explodeVec, t);
    obj.userData.userOffset.copy(obj.position).sub(expectedBase);
    obj.userData.userRot.set(
      obj.rotation.x - obj.userData.defaultRot.x,
      obj.rotation.y - obj.userData.defaultRot.y,
      obj.rotation.z - obj.userData.defaultRot.z
    );
    syncTransformInputs(id);
    statusFooter.textContent = `MOVED ${partLookup[id]?.name || id} — Position saved (click Undo or Reset Pos to revert)`;
  });

  viewerScene.transformControls.addEventListener('mouseUp', () => {
    dragStartCaptured = false;
  });

  function attachGizmo(partId) {
    const tc = viewerScene.transformControls;
    const obj = partId ? robot.partMap[partId] : null;
    if (editEnabled && obj && partId !== robot.getActiveToolId()) {
      tc.attach(obj);
      tc.setMode(gizmoMode);
      tc.getHelper().visible = true;
    } else {
      tc.detach();
      tc.getHelper().visible = false;
    }
  }

  function updateInfoCard(partId, measuredBboxMm = '') {
    partButtons.forEach((b) => b.classList.toggle('selected', b.dataset.partId === partId));
    for (const [bid, el] of badgeElements.entries()) {
      el.classList.toggle('selected', bid === partId);
    }
    const part = partId ? partLookup[partId] : null;
    if (!part) {
      selBadge.textContent = 'NO SELECTION';
      leftPanel.querySelector('#info-name').textContent = 'Click any part on the robot';
      leftPanel.querySelector('#info-use').textContent =
        'Click Explore to divide all parts in the air with clear labels, or click any part and drag the 3D arrows to move it wherever you want.';
      leftPanel.querySelector('#info-id').textContent = '—';
      leftPanel.querySelector('#info-subsys').textContent = '—';
      leftPanel.querySelector('#info-size').textContent = '—';
      leftPanel.querySelector('#info-bbox').textContent = '—';
      infoActions.style.display = 'none';
      syncTransformInputs(null);
      attachGizmo(null);
      return;
    }

    selBadge.textContent = partId;
    leftPanel.querySelector('#info-name').textContent = part.name;
    leftPanel.querySelector('#info-use').textContent = part.use;
    leftPanel.querySelector('#info-id').textContent = part.id;
    leftPanel.querySelector('#info-subsys').textContent = part.subsystem.replace('-', ' ');
    leftPanel.querySelector('#info-size').textContent = part.size;
    leftPanel.querySelector('#info-bbox').textContent = measuredBboxMm || '—';
    leftPanel.querySelector('#part-isolate-btn').textContent = isolatedPartId === partId ? 'Un-isolate' : 'Isolate';
    infoActions.style.display = 'flex';
    syncTransformInputs(partId);
    attachGizmo(partId);
  }

  // Live number inputs for moving/rotating selected part
  function applyManualInputs() {
    const id = picker.getSelectedId();
    const g = id ? robot.partMap[id] : null;
    if (!g) return;
    const xm = Number(txInputs[0].value) || 0;
    const ym = Number(txInputs[1].value) || 0;
    const zm = Number(txInputs[2].value) || 0;
    const nextOffset = new THREE.Vector3(xm * MM_TO_M, zm * MM_TO_M, -ym * MM_TO_M);
    const nextRot = new THREE.Euler(
      THREE.MathUtils.degToRad(Number(rxInputs[0].value) || 0),
      THREE.MathUtils.degToRad(Number(rxInputs[2].value) || 0),
      THREE.MathUtils.degToRad(Number(rxInputs[1].value) || 0)
    );
    const changed =
      nextOffset.distanceToSquared(g.userData.userOffset) > 1e-9 ||
      Math.abs(nextRot.x - g.userData.userRot.x) > 1e-5 ||
      Math.abs(nextRot.y - g.userData.userRot.y) > 1e-5 ||
      Math.abs(nextRot.z - g.userData.userRot.z) > 1e-5;
    if (!changed) return;
    pushUndo(id);
    g.userData.userOffset.copy(nextOffset);
    g.userData.userRot.copy(nextRot);
    robot.applyPositions();
  }
  [...txInputs, ...rxInputs].forEach((inp) => inp.addEventListener('change', applyManualInputs));

  // Edit & Gizmo controls
  editToggle.addEventListener('click', () => {
    editEnabled = !editEnabled;
    editToggle.textContent = editEnabled ? 'Edit: ON' : 'Edit: OFF';
    editToggle.classList.toggle('active', editEnabled);
    attachGizmo(picker.getSelectedId());
  });

  function setGizmoMode(mode) {
    gizmoMode = mode;
    modeMoveBtn.classList.toggle('active', mode === 'translate');
    modeRotBtn.classList.toggle('active', mode === 'rotate');
    viewerScene.transformControls.setMode(mode);
  }
  modeMoveBtn.addEventListener('click', () => setGizmoMode('translate'));
  modeRotBtn.addEventListener('click', () => setGizmoMode('rotate'));

  snapChk.addEventListener('change', () => {
    const tc = viewerScene.transformControls;
    tc.setTranslationSnap(snapChk.checked ? 0.01 : null);
    tc.setRotationSnap(snapChk.checked ? THREE.MathUtils.degToRad(15) : null);
  });

  window.addEventListener('keydown', (e) => {
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    if (e.key === 'w' || e.key === 'W') setGizmoMode('translate');
    if (e.key === 'e' || e.key === 'E') setGizmoMode('rotate');
    if (e.key === 'Escape') picker.clearSelection();
  });

  // Finish & View style buttons
  finishBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      finishBtns.forEach((b) => b.classList.toggle('active', b === btn));
      robot.setFinish(btn.dataset.finish);
    });
  });

  function setViewStyleUI(style) {
    currentViewStyle = style;
    vstyleBtns.forEach((b) => b.classList.toggle('active', b.dataset.vstyle === style));
    robot.setViewStyle(style);
  }
  vstyleBtns.forEach((btn) => btn.addEventListener('click', () => setViewStyleUI(btn.dataset.vstyle)));

  // Explore Mode & Manual Separation Slider
  function setExplodeUI(pct, fromSlider = false) {
    currentExplodePct = Math.max(0, Math.min(100, pct));
    if (!fromSlider) explodeSlider.value = String(Math.round(currentExplodePct));
    explodeVal.textContent = `${Math.round(currentExplodePct)}%`;
    robot.setExplode(currentExplodePct);
    const activeNow = currentExplodePct > 2;
    exploreActive = currentExplodePct >= 40;
    exploreBtn.classList.toggle('active', activeNow);
  }

  exploreBtn.addEventListener('click', () => {
    const nextOpen = currentExplodePct < 50;
    exploreTargetPct = nextOpen ? 100 : 0;
    viewerScene.frameExploreView(nextOpen);
    if (nextOpen) {
      statusFooter.textContent = 'EXPLORE MODE — All parts separated in 3D! Click any label or drag arrows to change its position.';
    } else {
      statusFooter.textContent = 'ASSEMBLED — Robot returned to compact operating shape.';
    }
  });

  explodeSlider.addEventListener('input', () => {
    const v = Number(explodeSlider.value);
    exploreTargetPct = v;
    setExplodeUI(v, true);
  });

  labelsBtn.addEventListener('click', () => {
    labelsVisible = !labelsVisible;
    labelsBtn.classList.toggle('active', labelsVisible);
  });

  // Undo & Reset
  undoBtn.addEventListener('click', () => {
    const item = undoStack.pop();
    if (!item || !robot.partMap[item.partId]) return;
    const g = robot.partMap[item.partId];
    g.userData.userOffset.copy(item.offset);
    g.userData.userRot.copy(item.rot);
    robot.applyPositions();
    if (picker.getSelectedId() === item.partId) syncTransformInputs(item.partId);
    statusFooter.textContent = `UNDID move on ${partLookup[item.partId]?.name || item.partId}`;
  });

  resetBtn.addEventListener('click', () => {
    isolatedPartId = null;
    robot.resetAllUserPositions();
    robot.showAllParts();
    layerToggles.forEach((chk) => { chk.checked = true; });
    setViewStyleUI('shaded');
    finishBtns.forEach((b) => b.classList.toggle('active', b.dataset.finish === 'titanium'));
    robot.setFinish('titanium');
    exploreTargetPct = 0;
    setExplodeUI(0);
    labelsVisible = true;
    labelsBtn.classList.add('active');
    picker.clearSelection();
    viewButtons.forEach((b) => b.classList.toggle('active', b.dataset.view === 'ISO'));
    viewerScene.setView('ISO');
    robot.mountToolToArm(null);
    onSetJointsImmediate(ARM_PRESETS['Ready (Front)']);
    onSelectBrushAction('stowed');
    onSelectSprayAction('off');
    floorCleanOn = false;
    floorCleanBtn.classList.remove('active');
    floorCleanBtn.textContent = 'Round Scrub: OFF';
    robot.setFloorCleaning(false);
    dryVacOn = false;
    dryVacBtn.classList.remove('active');
    dryVacBtn.textContent = 'Dry Vacuum: OFF';
    robot.setDryVacuum(false);
    fillSlider.value = '100';
    fillVal.textContent = '100%';
    robot.setTankLevels(100);
    syncChemicalHUD();
    statusFooter.textContent = 'RESET COMPLETE — All parts, tools, and tanks restored.';
  });

  // Exports
  stlBtn.addEventListener('click', () => onDownloadStl());
  dxfBtn.addEventListener('click', () => onDownloadDxf());
  glbBtn.addEventListener('click', () => onDownloadGlb());

  // Brush Change & Spray & Floor Clean & Smart Tasks
  brushBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      brushBtns.forEach((b) => b.classList.toggle('active', b === btn));
      onSelectBrushAction(btn.dataset.brush);
    });
  });

  sprayBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sprayBtns.forEach((b) => b.classList.toggle('active', b === btn));
      onSelectSprayAction(btn.dataset.spray);
    });
  });

  floorCleanBtn.addEventListener('click', () => {
    floorCleanOn = !floorCleanOn;
    floorCleanBtn.classList.toggle('active', floorCleanOn);
    floorCleanBtn.textContent = floorCleanOn ? 'Round Scrub: ON' : 'Round Scrub: OFF';
    robot.setFloorCleaning(floorCleanOn);
    statusFooter.textContent = floorCleanOn
      ? 'UNDER-BODY SCRUB ON — Big round brush spinning beneath the fixed Dust Collector Box!'
      : 'UNDER-BODY SCRUB OFF';
  });

  dryVacBtn.addEventListener('click', () => {
    dryVacOn = !dryVacOn;
    dryVacBtn.classList.toggle('active', dryVacOn);
    dryVacBtn.textContent = dryVacOn ? 'Dry Vacuum: ON' : 'Dry Vacuum: OFF';
    robot.setDryVacuum(dryVacOn);
    statusFooter.textContent = dryVacOn
      ? 'DRY VACUUM ON — Suction shoe extending smoothly and pulling dust particles into the fixed bottom Dust Box!'
      : 'DRY VACUUM OFF — Suction shoe retracting smoothly inside the base.';
  });

  taskBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      onSmartMode(btn.dataset.task);
    });
  });

  // Left Panel interactions
  leftToggle.addEventListener('click', () => {
    const collapsed = leftPanel.classList.toggle('collapsed');
    leftToggle.textContent = collapsed ? '▶' : '◀';
  });

  tabParts.addEventListener('click', () => {
    tabParts.classList.add('active');
    tabLayers.classList.remove('active');
    partsTabBody.style.display = 'block';
    layersTabBody.style.display = 'none';
  });

  tabLayers.addEventListener('click', () => {
    tabLayers.classList.add('active');
    tabParts.classList.remove('active');
    layersTabBody.style.display = 'block';
    partsTabBody.style.display = 'none';
  });

  partSearch.addEventListener('input', () => {
    const q = partSearch.value.trim().toLowerCase();
    partButtons.forEach((btn) => {
      const p = partLookup[btn.dataset.partId];
      const match = !q || p.name.toLowerCase().includes(q) || p.use.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      btn.style.display = match ? 'flex' : 'none';
    });
  });

  partButtons.forEach((btn) => btn.addEventListener('click', () => picker.selectPart(btn.dataset.partId)));

  layerToggles.forEach((chk) => {
    chk.addEventListener('change', () => robot.setSubsystemVisible(chk.dataset.subsys, chk.checked));
  });

  leftPanel.querySelector('#part-focus-btn').addEventListener('click', () => {
    const id = picker.getSelectedId();
    if (id && robot.partMap[id]) viewerScene.focusObject(robot.partMap[id]);
  });

  leftPanel.querySelector('#part-isolate-btn').addEventListener('click', () => {
    const id = picker.getSelectedId();
    if (!id) return;
    if (isolatedPartId === id) {
      isolatedPartId = null;
      robot.showAllParts();
      layerToggles.forEach((c) => { c.checked = true; });
    } else {
      isolatedPartId = id;
      robot.isolatePart(id);
      viewerScene.focusObject(robot.partMap[id]);
    }
    leftPanel.querySelector('#part-isolate-btn').textContent = isolatedPartId === id ? 'Un-isolate' : 'Isolate';
  });

  leftPanel.querySelector('#part-hide-btn').addEventListener('click', () => {
    const id = picker.getSelectedId();
    if (!id) return;
    robot.setPartVisible(id, false);
    picker.clearSelection();
  });

  leftPanel.querySelector('#part-resetpos-btn').addEventListener('click', () => {
    const id = picker.getSelectedId();
    const g = id ? robot.partMap[id] : null;
    if (!g) return;
    pushUndo(id);
    g.userData.userOffset.set(0, 0, 0);
    g.userData.userRot.set(0, 0, 0);
    robot.applyPositions();
    syncTransformInputs(id);
  });

  leftPanel.querySelector('#part-showall-btn').addEventListener('click', () => {
    isolatedPartId = null;
    robot.showAllParts();
    layerToggles.forEach((c) => { c.checked = true; });
  });

  // View Cube
  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      viewButtons.forEach((b) => b.classList.toggle('active', b === btn));
      viewerScene.setView(btn.dataset.view);
    });
  });

  // Chemical Fill / Refill / Drain / CoG / Arm Joints
  function syncChemicalHUD() {
    let totalNow = 0;
    let totalMax = 0;
    for (const t of CHEMICAL_TANKS) {
      const val = robot.tankLevels[t.key] ?? t.capacityL;
      totalNow += val;
      totalMax += t.capacityL;
      const pct = Math.max(0, Math.min(100, (val / t.capacityL) * 100));
      const qtyEl = statusHud.querySelector(`#qty-${t.key}`);
      const barEl = statusHud.querySelector(`#bar-${t.key}`);
      if (qtyEl) qtyEl.textContent = `${val.toFixed(1)} / ${t.capacityL.toFixed(0)} L`;
      if (barEl) barEl.style.width = `${pct.toFixed(1)}%`;
    }
    const avgPct = Math.round((totalNow / totalMax) * 100);
    fillSlider.value = String(avgPct);
    fillVal.textContent = `${avgPct}%`;
  }

  fillSlider.addEventListener('input', () => {
    const v = Number(fillSlider.value);
    fillVal.textContent = `${v}%`;
    robot.setTankLevels(v);
    syncChemicalHUD();
  });

  refillBtn.addEventListener('click', () => {
    robot.setTankLevels(100);
    syncChemicalHUD();
    statusFooter.textContent = 'ALL 5 TANKS REFILLED — 31.0 L onboard (15L Water, 7L Neutral, 6L HOCl, 2L Acid, 1L Scent)';
  });

  drainBtn.addEventListener('click', () => {
    robot.setTankLevels(0);
    syncChemicalHUD();
  });

  cogChk.addEventListener('change', () => robot.setCogVisible(cogChk.checked));

  jointsToggleBtn.addEventListener('click', () => {
    const hidden = jointsDrawer.classList.toggle('hidden');
    jointsToggleBtn.textContent = hidden ? 'Arm Joint Sliders (J1–J6) ▾' : 'Arm Joint Sliders (J1–J6) ▴';
  });

  jointRows.forEach((row, idx) => {
    const slider = row.querySelector('.joint-slider');
    slider.addEventListener('input', () => {
      const cur = [...getCurrentJoints()];
      cur[idx] = Number(slider.value);
      onSetJointsImmediate(cur);
    });
  });

  function syncJointUI(anglesDeg) {
    jointRows.forEach((row, idx) => {
      const val = Math.round(anglesDeg[idx]);
      row.querySelector('.joint-slider').value = String(val);
      row.querySelector('.joint-angle').textContent = `${val}°`;
    });
  }

  // Smooth Explore separation animation & non-overlapping 3D callout projection
  const projVec = new THREE.Vector3();
  const boxTmp = new THREE.Box3();

  function updateExploreOverlay(dt) {
    if (Math.abs(exploreTargetPct - currentExplodePct) > 0.3) {
      const step = (exploreTargetPct - currentExplodePct) * (1 - Math.exp(-8 * dt));
      setExplodeUI(currentExplodePct + step, false);
    } else if (exploreTargetPct !== currentExplodePct) {
      setExplodeUI(exploreTargetPct, false);
    }

    const showCallouts = labelsVisible && currentExplodePct >= 18;
    exploreSvg.innerHTML = '';
    if (!showCallouts) {
      for (const el of badgeElements.values()) el.style.display = 'none';
      return;
    }

    const width = appEl.clientWidth || window.innerWidth;
    const height = appEl.clientHeight || window.innerHeight;
    const leftSafe = leftPanel.classList.contains('collapsed') ? 16 : 296;
    const rightSafe = width - 326;
    const topSafe = (topbar.offsetHeight || 80) + 18;
    const botSafe = height - 48;

    const placed = [];
    const items = [];

    for (const [id, el] of badgeElements.entries()) {
      const g = robot.partMap[id];
      if (!g || !g.visible) {
        el.style.display = 'none';
        continue;
      }
      g.updateMatrixWorld(true);
      boxTmp.setFromObject(g);
      if (boxTmp.isEmpty()) {
        el.style.display = 'none';
        continue;
      }
      boxTmp.getCenter(projVec);
      projVec.project(viewerScene.camera);
      if (projVec.z > 1) {
        el.style.display = 'none';
        continue;
      }
      const sx = (projVec.x * 0.5 + 0.5) * width;
      const sy = (-projVec.y * 0.5 + 0.5) * height;
      items.push({ id, el, sx, sy, z: projVec.z });
    }

    // Sort front-to-back so nearest parts claim cleanest slots
    items.sort((a, b) => a.z - b.z);

    for (const item of items) {
      const badgeW = 166;
      const badgeH = 40;
      let bx = Math.max(leftSafe, Math.min(rightSafe - badgeW, item.sx - badgeW * 0.5));
      let by = Math.max(topSafe, Math.min(botSafe - badgeH, item.sy - badgeH * 0.5));

      // Simple greedy vertical nudge to avoid overlapping labels, strictly clamped inside safe viewport
      let overlaps = true;
      let guard = 0;
      while (overlaps && guard < 12) {
        overlaps = false;
        for (const p of placed) {
          if (Math.abs(bx - p.bx) < badgeW + 8 && Math.abs(by - p.by) < badgeH + 6) {
            overlaps = true;
            by += (by >= item.sy ? 1 : -1) * (badgeH + 8);
            if (by < topSafe) by = p.by + badgeH + 8;
            if (by > botSafe - badgeH) by = topSafe + (guard % 5) * (badgeH + 6);
            by = Math.max(topSafe, Math.min(botSafe - badgeH, by));
            break;
          }
        }
        guard += 1;
      }
      by = Math.max(topSafe, Math.min(botSafe - badgeH, by));

      if (guard >= 12) {
        item.el.style.display = 'none';
        continue;
      }

      placed.push({ bx, by });
      item.el.style.display = 'block';
      item.el.style.left = `${Math.round(bx)}px`;
      item.el.style.top = `${Math.round(by)}px`;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(Math.round(item.sx)));
      line.setAttribute('y1', String(Math.round(item.sy)));
      line.setAttribute('x2', String(Math.round(bx + badgeW * 0.5)));
      line.setAttribute('y2', String(Math.round(by + badgeH * 0.5)));
      line.setAttribute('stroke', 'rgba(56, 189, 248, 0.58)');
      line.setAttribute('stroke-width', '1.2');
      exploreSvg.appendChild(line);

      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', String(Math.round(item.sx)));
      dot.setAttribute('cy', String(Math.round(item.sy)));
      dot.setAttribute('r', '3');
      dot.setAttribute('fill', '#38bdf8');
      exploreSvg.appendChild(dot);
    }
  }

  function setStatusDisplay({ armText, sprayText, footerText, activeBrushKey, activeSprayKey, floorOn, vacOn }) {
    if (armText !== undefined) hudArmState.textContent = armText;
    if (sprayText !== undefined) hudSprayState.textContent = sprayText;
    if (footerText !== undefined) statusFooter.textContent = footerText;
    if (activeBrushKey !== undefined) {
      brushBtns.forEach((b) => b.classList.toggle('active', b.dataset.brush === activeBrushKey));
    }
    if (activeSprayKey !== undefined) {
      sprayBtns.forEach((b) => b.classList.toggle('active', b.dataset.spray === activeSprayKey));
    }
    if (floorOn !== undefined) {
      floorCleanOn = Boolean(floorOn);
      floorCleanBtn.classList.toggle('active', floorCleanOn);
      floorCleanBtn.textContent = floorCleanOn ? 'Round Scrub: ON' : 'Round Scrub: OFF';
      robot.setFloorCleaning(floorCleanOn);
    }
    if (vacOn !== undefined) {
      dryVacOn = Boolean(vacOn);
      dryVacBtn.classList.toggle('active', dryVacOn);
      dryVacBtn.textContent = dryVacOn ? 'Dry Vacuum: ON' : 'Dry Vacuum: OFF';
      robot.setDryVacuum(dryVacOn);
    }
  }

  syncJointUI(ARM_PRESETS['Ready (Front)']);
  syncChemicalHUD();

  return {
    syncJointUI,
    syncChemicalHUD,
    updateInfoCard,
    updateExploreOverlay,
    setStatusDisplay,
    getViewStyle: () => currentViewStyle,
    getExplodePct: () => currentExplodePct,
    SPRAY_MODES,
  };
}
