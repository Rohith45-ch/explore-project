import * as THREE from 'three';
import { ARM_JOINTS, ARM_PRESETS } from '../geometry/arm.js';

export function createViewerUI({
  appEl,
  partsData,
  robot,
  viewerScene,
  picker,
  onDownloadGlb,
  onDownloadStl,
  onAnimateToPose,
  onSetJointsImmediate,
  getCurrentJoints,
}) {
  // Top Bar
  const topbar = document.createElement('header');
  topbar.className = 'topbar';
  topbar.innerHTML = `
    <div class="brand-title">SH-WR1M <span class="brand-sub">Rev 3.1c CAD</span></div>
    <div class="ctrl-group">
      <label for="cover-slider">Cover</label>
      <input id="cover-slider" type="range" min="5" max="100" value="100" />
      <span id="cover-val" class="ctrl-val">100%</span>
    </div>
    <div class="ctrl-group">
      <label for="explode-slider">Explode</label>
      <input id="explode-slider" type="range" min="0" max="100" value="0" />
      <span id="explode-val" class="ctrl-val">0%</span>
    </div>
    <div class="ctrl-group">
      <label for="pose-select">Arm pose</label>
      <select id="pose-select">
        ${Object.keys(ARM_PRESETS).map((k) => `<option value="${k}">${k}</option>`).join('')}
      </select>
    </div>
    <div class="ctrl-group" id="view-buttons">
      ${['3D', 'Front', 'Side', 'Top', 'Rear']
        .map((v) => `<button type="button" data-view="${v}" class="${v === '3D' ? 'active' : ''}">${v}</button>`)
        .join('')}
    </div>
    <button type="button" id="sizebox-btn">Size box</button>
    <button type="button" id="fullscreen-btn">Fullscreen</button>
    <button type="button" id="reset-btn">↺ Reset robot</button>
    <button type="button" id="glb-btn">⬇ Download .GLB</button>
  `;
  appEl.appendChild(topbar);

  // Slide-in CAD Inspector & Parts Drawer
  const drawer = document.createElement('aside');
  drawer.className = 'parts-drawer';
  const grouped = new Map();
  for (const part of partsData) {
    if (!grouped.has(part.subsystem)) grouped.set(part.subsystem, []);
    grouped.get(part.subsystem).push(part);
  }
  const subsystems = [...grouped.keys()];

  drawer.innerHTML = `
    <button type="button" class="drawer-arrow" id="drawer-toggle" title="Toggle CAD inspector & parts">▶</button>
    <div class="drawer-scroll">
      <div class="drawer-section-title">CAD Display & Section</div>
      <div class="subsys-controls">
        <div class="subsys-row">
          <span>Render</span>
          <select id="render-mode">
            <option value="shaded-edges">Shaded + Edges</option>
            <option value="shaded">Shaded</option>
            <option value="wireframe">Wireframe</option>
          </select>
        </div>
        <div class="subsys-row">
          <span>Section cut</span>
          <select id="section-axis">
            <option value="off">Off</option>
            <option value="x">X (Length)</option>
            <option value="y">Y (Width)</option>
            <option value="z">Z (Height)</option>
          </select>
        </div>
        <div class="subsys-row" id="section-pos-row" style="display:none">
          <span>Cut plane</span>
          <input id="section-slider" type="range" min="0" max="100" value="50" style="width:110px" />
          <span id="section-val" class="ctrl-val">0mm</span>
        </div>
        <div class="subsys-row">
          <span>Arm tool</span>
          <select id="tool-select">
            <option value="red">Red (WC/Urinal)</option>
            <option value="blue">Blue (Sink/Mirror)</option>
          </select>
        </div>
        <div class="subsys-row">
          <span>Tank level</span>
          <input id="tank-slider" type="range" min="0" max="100" value="100" style="width:110px" />
          <span id="tank-val" class="ctrl-val">100%</span>
        </div>
        <div class="subsys-row">
          <span>Pod heads</span>
          <div class="pod-toggles">
            <button type="button" class="pod-btn active" data-pod="POD-1">P1</button>
            <button type="button" class="pod-btn active" data-pod="POD-2">P2</button>
            <button type="button" class="pod-btn active" data-pod="POD-3">P3</button>
          </div>
        </div>
        <div class="subsys-row">
          <span>CAD mesh</span>
          <button type="button" id="stl-btn">⬇ Export .STL</button>
        </div>
      </div>

      <div class="drawer-section-title">CAD Layers</div>
      <div class="layer-grid">
        ${subsystems
          .map(
            (sub) => `
          <label class="layer-chk">
            <input type="checkbox" class="layer-toggle" data-subsys="${sub}" checked />
            <span>${sub}</span>
          </label>`
          )
          .join('')}
      </div>

      <div class="drawer-section-title">Parts (${partsData.length})</div>
      <div id="parts-list-root">
        ${[...grouped.entries()]
          .map(
            ([sub, items]) => `
            <div class="subsys-group" data-subsys="${sub}">
              <button type="button" class="subsys-header">
                <span>${sub} (${items.length})</span>
                <span class="subsys-caret">▾</span>
              </button>
              <div class="subsys-items">
                ${items
                  .map(
                    (p) => `
                  <button type="button" class="part-btn" data-part-id="${p.id}">
                    <span class="part-id">${p.id}</span>
                    <span class="part-name">${p.name}</span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>`
          )
          .join('')}
      </div>
    </div>
  `;
  appEl.appendChild(drawer);

  // Selected Part Info Card
  const infoCard = document.createElement('section');
  infoCard.className = 'info-card hidden';
  infoCard.innerHTML = `
    <div class="info-head">
      <div class="info-title" id="info-name"></div>
      <button type="button" id="info-close" title="Clear selection">×</button>
    </div>
    <div class="info-meta">
      <span class="part-id" id="info-id"></span>
      <span id="info-subsys" style="color:var(--muted)"></span>
      <span class="badge" id="info-status"></span>
    </div>
    <div class="info-grid">
      <div class="info-k">Spec size</div><div class="info-v" id="info-size"></div>
      <div class="info-k">CAD bbox</div><div class="info-v" id="info-bbox"></div>
      <div class="info-k">Mass</div><div class="info-v" id="info-mass"></div>
      <div class="info-k">Specs</div><div class="info-v" id="info-specs"></div>
    </div>
    <div class="info-cad-actions">
      <button type="button" id="part-focus-btn">Focus</button>
      <button type="button" id="part-isolate-btn">Isolate</button>
      <button type="button" id="part-hide-btn">Hide</button>
      <button type="button" id="part-showall-btn">Show all</button>
    </div>
  `;
  appEl.appendChild(infoCard);

  // Bottom Arm Control Bar
  const armBar = document.createElement('section');
  armBar.className = 'arm-bar';
  armBar.innerHTML = `
    <div class="arm-bar-head">
      <div class="arm-bar-title">6-DOF Arm Kinematics</div>
      <div class="fk-readout" id="fk-readout">Tool tip: X 0.0 · Y 0.0 · Z 0.0 mm</div>
      <div class="arm-bar-actions">
        <button type="button" id="stow-arm-btn">Stow arm</button>
        <button type="button" id="arm-bar-toggle">Hide</button>
      </div>
    </div>
    <div class="arm-joints" id="arm-joints">
      ${ARM_JOINTS.map(
        (j, idx) => `
        <div class="joint-row" data-joint-idx="${idx}">
          <span class="joint-label">${j.label}</span>
          <button type="button" class="joint-step" data-step="-5">−</button>
          <input type="range" class="joint-slider" min="${j.min}" max="${j.max}" step="1" value="${ARM_PRESETS.stowed[idx]}" />
          <button type="button" class="joint-step" data-step="5">+</button>
          <span class="joint-angle">${ARM_PRESETS.stowed[idx]}°</span>
        </div>`
      ).join('')}
    </div>
  `;
  appEl.appendChild(armBar);

  // Element refs
  const coverSlider = topbar.querySelector('#cover-slider');
  const coverVal = topbar.querySelector('#cover-val');
  const explodeSlider = topbar.querySelector('#explode-slider');
  const explodeVal = topbar.querySelector('#explode-val');
  const poseSelect = topbar.querySelector('#pose-select');
  const viewButtons = [...topbar.querySelectorAll('#view-buttons button')];
  const sizeboxBtn = topbar.querySelector('#sizebox-btn');
  const fullscreenBtn = topbar.querySelector('#fullscreen-btn');
  const resetBtn = topbar.querySelector('#reset-btn');
  const glbBtn = topbar.querySelector('#glb-btn');

  const drawerToggle = drawer.querySelector('#drawer-toggle');
  const renderModeSelect = drawer.querySelector('#render-mode');
  const sectionAxisSelect = drawer.querySelector('#section-axis');
  const sectionPosRow = drawer.querySelector('#section-pos-row');
  const sectionSlider = drawer.querySelector('#section-slider');
  const sectionVal = drawer.querySelector('#section-val');
  const toolSelect = drawer.querySelector('#tool-select');
  const tankSlider = drawer.querySelector('#tank-slider');
  const tankVal = drawer.querySelector('#tank-val');
  const stlBtn = drawer.querySelector('#stl-btn');
  const layerToggles = [...drawer.querySelectorAll('.layer-toggle')];
  const podButtons = [...drawer.querySelectorAll('.pod-btn')];
  const partButtons = [...drawer.querySelectorAll('.part-btn')];

  const fkReadout = armBar.querySelector('#fk-readout');
  const stowArmBtn = armBar.querySelector('#stow-arm-btn');
  const armBarToggle = armBar.querySelector('#arm-bar-toggle');
  const jointRows = [...armBar.querySelectorAll('.joint-row')];

  const partLookup = Object.fromEntries(partsData.map((p) => [p.id, p]));
  let isolatedPartId = null;

  function syncJointUI(anglesDeg) {
    jointRows.forEach((row, idx) => {
      const val = Math.round(anglesDeg[idx]);
      row.querySelector('.joint-slider').value = String(val);
      row.querySelector('.joint-angle').textContent = `${val}°`;
    });
    const tip = robot.arm.getToolTipEngMm();
    fkReadout.textContent = `Tool tip: X ${tip[0].toFixed(1)} · Y ${tip[1].toFixed(1)} · Z ${tip[2].toFixed(1)} mm`;
  }

  function updateInfoCard(partId, measuredBboxMm = '') {
    partButtons.forEach((b) => b.classList.toggle('selected', b.dataset.partId === partId));
    const part = partId ? partLookup[partId] : null;
    if (!part) {
      infoCard.classList.add('hidden');
      return;
    }
    infoCard.querySelector('#info-name').textContent = part.name;
    infoCard.querySelector('#info-id').textContent = part.id;
    infoCard.querySelector('#info-subsys').textContent = part.subsystem;
    const badge = infoCard.querySelector('#info-status');
    badge.textContent = part.status;
    badge.className = `badge ${part.status}`;
    infoCard.querySelector('#info-size').textContent = part.size;
    infoCard.querySelector('#info-bbox').textContent = measuredBboxMm || '—';
    infoCard.querySelector('#info-mass').textContent = part.mass_kg === null ? 'NOT SET' : `${part.mass_kg} kg`;
    infoCard.querySelector('#info-specs').textContent = part.specs;
    infoCard.querySelector('#part-isolate-btn').textContent = isolatedPartId === partId ? 'Un-isolate' : 'Isolate';
    infoCard.classList.remove('hidden');
  }

  function applySectionCut() {
    const axis = sectionAxisSelect.value;
    if (axis === 'off') {
      sectionPosRow.style.display = 'none';
      robot.setClippingPlanes([]);
      return;
    }
    sectionPosRow.style.display = 'flex';
    const frac = Number(sectionSlider.value) / 100;
    let plane;
    let mm;
    if (axis === 'x') {
      mm = Math.round(-320 + frac * 640);
      plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), mm * 0.001);
    } else if (axis === 'y') {
      mm = Math.round(-215 + frac * 430);
      plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), mm * 0.001);
    } else {
      mm = Math.round(frac * 1120);
      plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), mm * 0.001);
    }
    sectionVal.textContent = `${mm}mm`;
    robot.setClippingPlanes([plane]);
  }

  // Event bindings
  coverSlider.addEventListener('input', () => {
    const v = Number(coverSlider.value);
    coverVal.textContent = `${v}%`;
    robot.setCoverOpacity(v);
  });

  explodeSlider.addEventListener('input', () => {
    const v = Number(explodeSlider.value);
    explodeVal.textContent = `${v}%`;
    robot.setExplode(v);
  });

  poseSelect.addEventListener('change', () => {
    const target = ARM_PRESETS[poseSelect.value];
    if (target) onAnimateToPose(target);
  });

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      viewButtons.forEach((b) => b.classList.toggle('active', b === btn));
      viewerScene.setView(btn.dataset.view);
    });
  });

  let sizeBoxOn = false;
  sizeboxBtn.addEventListener('click', () => {
    sizeBoxOn = !sizeBoxOn;
    sizeboxBtn.classList.toggle('active', sizeBoxOn);
    viewerScene.setSizeBoxVisible(sizeBoxOn);
  });

  let fullWindowOn = false;
  function updateFullscreenLabel() {
    const active = Boolean(document.fullscreenElement) || fullWindowOn;
    fullscreenBtn.textContent = active ? 'Exit' : 'Fullscreen';
    fullscreenBtn.classList.toggle('active', active);
  }

  fullscreenBtn.addEventListener('click', async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      fullWindowOn = false;
      appEl.classList.remove('is-fullwindow');
      updateFullscreenLabel();
      viewerScene.resize();
      return;
    }
    if (fullWindowOn) {
      fullWindowOn = false;
      appEl.classList.remove('is-fullwindow');
      updateFullscreenLabel();
      viewerScene.resize();
      return;
    }
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        throw new Error('Fullscreen API unavailable');
      }
    } catch {
      fullWindowOn = true;
      appEl.classList.add('is-fullwindow');
    }
    updateFullscreenLabel();
    viewerScene.resize();
  });

  document.addEventListener('fullscreenchange', () => {
    updateFullscreenLabel();
    viewerScene.resize();
  });

  drawerToggle.addEventListener('click', () => {
    const open = drawer.classList.toggle('open');
    drawerToggle.textContent = open ? '◀' : '▶';
  });

  renderModeSelect.addEventListener('change', () => {
    robot.setRenderMode(renderModeSelect.value);
  });

  sectionAxisSelect.addEventListener('change', applySectionCut);
  sectionSlider.addEventListener('input', applySectionCut);

  layerToggles.forEach((chk) => {
    chk.addEventListener('change', () => {
      robot.setSubsystemVisible(chk.dataset.subsys, chk.checked);
    });
  });

  drawer.querySelectorAll('.subsys-header').forEach((hdr) => {
    hdr.addEventListener('click', () => {
      hdr.parentElement.classList.toggle('collapsed');
    });
  });

  partButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      picker.selectPart(btn.dataset.partId);
    });
  });

  infoCard.querySelector('#info-close').addEventListener('click', () => {
    picker.clearSelection();
  });

  infoCard.querySelector('#part-focus-btn').addEventListener('click', () => {
    const id = picker.getSelectedId();
    if (id && robot.partMap[id]) viewerScene.focusObject(robot.partMap[id]);
  });

  infoCard.querySelector('#part-isolate-btn').addEventListener('click', () => {
    const id = picker.getSelectedId();
    if (!id) return;
    if (isolatedPartId === id) {
      isolatedPartId = null;
      robot.showAllParts();
      layerToggles.forEach((chk) => { chk.checked = true; });
    } else {
      isolatedPartId = id;
      robot.isolatePart(id);
      viewerScene.focusObject(robot.partMap[id]);
    }
    infoCard.querySelector('#part-isolate-btn').textContent = isolatedPartId === id ? 'Un-isolate' : 'Isolate';
  });

  infoCard.querySelector('#part-hide-btn').addEventListener('click', () => {
    const id = picker.getSelectedId();
    if (!id) return;
    robot.setPartVisible(id, false);
    picker.clearSelection();
  });

  infoCard.querySelector('#part-showall-btn').addEventListener('click', () => {
    isolatedPartId = null;
    robot.showAllParts();
    layerToggles.forEach((chk) => { chk.checked = true; });
  });

  toolSelect.addEventListener('change', () => {
    robot.arm.setToolHead(toolSelect.value);
  });

  tankSlider.addEventListener('input', () => {
    const v = Number(tankSlider.value);
    tankVal.textContent = `${v}%`;
    robot.setTankLevels(v);
  });

  podButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = !btn.classList.contains('active');
      btn.classList.toggle('active', next);
      robot.setPodToolVisible(btn.dataset.pod, next);
    });
  });

  jointRows.forEach((row, idx) => {
    const slider = row.querySelector('.joint-slider');
    const jSpec = ARM_JOINTS[idx];

    slider.addEventListener('input', () => {
      const cur = [...getCurrentJoints()];
      cur[idx] = Number(slider.value);
      onSetJointsImmediate(cur);
    });

    row.querySelectorAll('.joint-step').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.step);
        const cur = [...getCurrentJoints()];
        cur[idx] = Math.max(jSpec.min, Math.min(jSpec.max, cur[idx] + delta));
        onSetJointsImmediate(cur);
      });
    });
  });

  stowArmBtn.addEventListener('click', () => {
    poseSelect.value = 'stowed';
    onAnimateToPose(ARM_PRESETS.stowed);
  });

  armBarToggle.addEventListener('click', () => {
    const collapsed = armBar.classList.toggle('collapsed');
    armBarToggle.textContent = collapsed ? 'Show' : 'Hide';
  });

  resetBtn.addEventListener('click', () => {
    isolatedPartId = null;
    robot.showAllParts();
    layerToggles.forEach((chk) => { chk.checked = true; });

    renderModeSelect.value = 'shaded-edges';
    robot.setRenderMode('shaded-edges');

    sectionAxisSelect.value = 'off';
    sectionSlider.value = '50';
    applySectionCut();

    coverSlider.value = '100';
    coverVal.textContent = '100%';
    robot.setCoverOpacity(100);

    explodeSlider.value = '0';
    explodeVal.textContent = '0%';
    robot.setExplode(0);

    sizeBoxOn = false;
    sizeboxBtn.classList.remove('active');
    viewerScene.setSizeBoxVisible(false);

    picker.clearSelection();

    viewButtons.forEach((b) => b.classList.toggle('active', b.dataset.view === '3D'));
    viewerScene.setView('3D');

    tankSlider.value = '100';
    tankVal.textContent = '100%';
    robot.setTankLevels(100);

    toolSelect.value = 'red';
    robot.arm.setToolHead('red');

    podButtons.forEach((btn) => {
      btn.classList.add('active');
      robot.setPodToolVisible(btn.dataset.pod, true);
    });

    poseSelect.value = 'stowed';
    onAnimateToPose(ARM_PRESETS.stowed);
  });

  glbBtn.addEventListener('click', () => {
    onDownloadGlb();
  });

  stlBtn.addEventListener('click', () => {
    onDownloadStl();
  });

  syncJointUI(ARM_PRESETS.stowed);

  return {
    syncJointUI,
    updateInfoCard,
    getCoverOpacity: () => Number(coverSlider.value),
  };
}
