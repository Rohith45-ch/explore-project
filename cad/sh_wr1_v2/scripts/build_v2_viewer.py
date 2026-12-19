"""Builds the standalone offline SH-WR1 V2 Hybrid AutoCAD 3D CAD Viewer HTML.

Bundles Three.js libs (via Blob module URLs for zero-CORS file:// compatibility),
SH_WR1_V2_Hybrid.glb (base64), and sh_wr1_v2_parts_manifest.json into:
  cad/sh_wr1_v2/sh_wr1_v2_autocad_3d_viewer.html
"""

import base64
import json
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CAD_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
LIB_DIR = os.path.join(CAD_DIR, "lib")


HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>SH-WR1 V2 Hybrid — Interactive 3D AutoCAD Studio</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: "Segoe UI", "DejaVu Sans", system-ui, sans-serif; background: #0b1120; color: #e2e8f0; height: 100vh; overflow: hidden; display: flex; flex-direction: column; }
  #ribbon { background: #111827; border-bottom: 1px solid #263248; padding: 6px 10px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; z-index: 20; }
  .badge { background: #0284c7; color: #fff; font-weight: 800; font-size: 10.5px; padding: 4px 8px; border-radius: 4px; letter-spacing: 0.4px; white-space: nowrap; }
  .badge-teal { background: #0d9488; }
  .title-blk { display: flex; flex-direction: column; margin-right: 4px; }
  .title-blk strong { font-size: 12.5px; color: #f8fafc; }
  .title-blk span { font-size: 10px; color: #38bdf8; }
  .grp { display: flex; align-items: center; gap: 4px; padding: 0 7px; border-left: 1px solid #263248; flex-wrap: wrap; }
  .grp-lbl { font-size: 9.5px; color: #94a3b8; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; margin-right: 2px; }
  button, select { background: #1e293b; color: #e2e8f0; border: 1px solid #334155; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
  button:hover, select:hover { background: #334155; border-color: #38bdf8; }
  button.active { background: #0d9488; color: #fff; border-color: #14b8a6; }
  button.btn-export { background: #172554; color: #bae6fd; border-color: #2563eb; }
  button.btn-warn { background: #451a03; color: #fde68a; border-color: #d97706; }
  .main { flex: 1; display: flex; min-height: 0; }
  aside { width: 325px; background: #0f172a; border-right: 1px solid #1e293b; display: flex; flex-direction: column; overflow-y: auto; padding: 8px; gap: 8px; flex-shrink: 0; }
  aside.right { border-right: none; border-left: 1px solid #1e293b; width: 345px; }
  #viewport-wrap { flex: 1; position: relative; background: radial-gradient(circle at 50% 40%, #1e293b 0%, #090f1d 78%); min-width: 0; }
  .panel { background: #162033; border: 1px solid #2b3a52; border-radius: 6px; padding: 8px 9px; }
  .panel h2 { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.6px; color: #5eead4; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; }
  .tabs { display: flex; gap: 4px; margin-bottom: 6px; }
  .tabs button { flex: 1; font-size: 10.5px; padding: 4px; }
  .search-box { width: 100%; background: #0b1120; border: 1px solid #334155; color: #e2e8f0; border-radius: 4px; padding: 5px 7px; font-size: 11px; margin-bottom: 6px; }
  .list-scroll { max-height: 290px; overflow-y: auto; display: flex; flex-direction: column; gap: 3px; }
  .row-item { display: flex; align-items: center; gap: 6px; background: #0f172a; border: 1px solid #1e293b; border-radius: 4px; padding: 4px 6px; font-size: 10.5px; cursor: pointer; }
  .row-item:hover { border-color: #38bdf8; }
  .row-item.sel { border-color: #14b8a6; background: #0f2e2d; }
  .row-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row-cnt { font-size: 9.5px; color: #94a3b8; }
  .kv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 10px; margin-top: 5px; }
  .kv { background: #0f172a; border: 1px solid #1e293b; border-radius: 4px; padding: 4px 6px; }
  .kv span { display: block; color: #94a3b8; font-size: 9px; }
  .kv b { color: #f8fafc; font-size: 10.5px; }
  .ctrl-row { margin-bottom: 5px; }
  .ctrl-lbl { display: flex; justify-content: space-between; font-size: 10.5px; margin-bottom: 2px; color: #cbd5e1; }
  .ctrl-val { color: #38bdf8; font-weight: 700; }
  input[type=range] { width: 100%; accent-color: #0ea5e9; cursor: pointer; }
  .preset-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-bottom: 6px; }
  .preset-grid button { font-size: 10px; padding: 4px 4px; }
  .num-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-top: 5px; }
  .num-grid input { width: 100%; background: #0b1120; border: 1px solid #334155; color: #f8fafc; border-radius: 3px; padding: 3px 4px; font-size: 10px; }
  #hud-top { position: absolute; top: 8px; left: 8px; right: 8px; pointer-events: none; display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .hud-card { background: rgba(11, 17, 32, 0.90); backdrop-filter: blur(6px); border: 1px solid #334155; border-radius: 6px; padding: 6px 10px; font-size: 10.5px; pointer-events: auto; line-height: 1.45; }
  .hud-card b { color: #38bdf8; }
  #hud-bottom-right { position: absolute; bottom: 44px; right: 10px; width: 288px; background: rgba(11, 17, 32, 0.92); backdrop-filter: blur(6px); border: 1px solid #334155; border-radius: 6px; padding: 8px 10px; font-size: 10.5px; line-height: 1.45; }
  #cam-bar { position: absolute; bottom: 8px; right: 10px; display: flex; gap: 4px; background: rgba(11, 17, 32, 0.90); border: 1px solid #334155; border-radius: 6px; padding: 4px; }
  #cam-bar button { padding: 3px 7px; font-size: 10px; }
  #hud-bottom-left { position: absolute; bottom: 8px; left: 10px; background: rgba(11, 17, 32, 0.88); border: 1px solid #334155; border-radius: 6px; padding: 5px 9px; font-size: 10px; color: #94a3b8; max-width: 55%; }
  .phys-badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: 700; font-size: 10px; margin-top: 3px; }
  .phys-ok { background: #064e3b; color: #6ee7b7; border: 1px solid #10b981; }
  .phys-warn { background: #451a03; color: #fcd34d; border: 1px solid #f59e0b; }
  .phys-err { background: #450a0a; color: #fca5a5; border: 1px solid #ef4444; }
  #toast { position: absolute; top: 56px; left: 50%; transform: translateX(-50%); background: rgba(13, 148, 136, 0.95); color: #fff; border: 1px solid #5eead4; padding: 5px 12px; border-radius: 5px; font-size: 11px; font-weight: 600; opacity: 0; pointer-events: none; transition: opacity 0.2s; z-index: 30; }
  #toast.show { opacity: 1; }
</style>
</head>
<body>
<header id="ribbon">
  <div class="title-blk">
    <strong>SH-WR1 V2 Hybrid — 3D AutoCAD Studio</strong>
    <span>660 × 460 × 1,050 mm • Arm + Cylindrical Scrubber + Port Dry Vac</span>
  </div>
  <span class="badge">160 PARTS • 12 LAYERS</span>
  <div class="grp">
    <span class="grp-lbl">Edit</span>
    <button id="btn-move" onclick="window.__cadApi.setTransformMode('translate')">Move (W)</button>
    <button id="btn-rot" onclick="window.__cadApi.setTransformMode('rotate')">Rot (E)</button>
    <button id="btn-scale" onclick="window.__cadApi.setTransformMode('scale')">Scale (R)</button>
    <button onclick="window.__cadApi.undo()">Undo</button>
    <button class="btn-warn" onclick="window.__cadApi.resetAll()">Reset</button>
  </div>
  <div class="grp">
    <span class="grp-lbl">View</span>
    <button id="btn-style-shaded" class="active" onclick="window.__cadApi.setStyle('shaded')">Shaded</button>
    <button id="btn-style-xray" onclick="window.__cadApi.setStyle('xray')">X-Ray</button>
    <button id="btn-style-peel" onclick="window.__cadApi.setStyle('peel')">Internals (Peel)</button>
    <button id="btn-style-tanks" onclick="window.__cadApi.setStyle('tanks')">Peel Tanks</button>
    <button id="btn-style-wire" onclick="window.__cadApi.setStyle('wire')">Wire</button>
  </div>
  <div class="grp">
    <span class="grp-lbl">Explode</span>
    <input id="explode-slider" type="range" min="0" max="100" value="0" style="width:90px"/>
    <span id="explode-val" class="ctrl-val" style="font-size:10.5px">0%</span>
  </div>
  <div class="grp">
    <span class="grp-lbl">Export</span>
    <button class="btn-export" onclick="window.__cadApi.exportSTL()">Save .STL (mm)</button>
    <button class="btn-export" onclick="window.__cadApi.exportDXF()">Save .DXF (mm)</button>
  </div>
</header>

<div class="main">
  <aside>
    <div class="panel">
      <h2>Selected Component <button onclick="window.__cadApi.showAll()" style="font-size:9.5px;padding:2px 6px">Show All</button></h2>
      <div id="sel-title" style="font-size:11px;font-weight:700;color:#f8fafc">Click any 3D part to inspect</div>
      <div id="sel-spec" style="font-size:10px;color:#94a3b8;margin-top:2px">—</div>
      <div class="kv-grid">
        <div class="kv"><span>CAD Layer</span><b id="sel-layer">—</b></div>
        <div class="kv"><span>Mass</span><b id="sel-mass">—</b></div>
        <div class="kv"><span>Size (L×W×H mm)</span><b id="sel-size">—</b></div>
        <div class="kv"><span>Center (X,Y,Z mm)</span><b id="sel-pos">—</b></div>
      </div>
      <div class="num-grid">
        <input id="inp-px" type="number" step="1" title="Pos X (mm)" placeholder="X mm"/>
        <input id="inp-py" type="number" step="1" title="Pos Y (mm)" placeholder="Y mm"/>
        <input id="inp-pz" type="number" step="1" title="Pos Z (mm)" placeholder="Z mm"/>
      </div>
      <div style="display:flex;gap:4px;margin-top:5px">
        <button id="btn-hide-sel" style="flex:1;font-size:10px">Hide</button>
        <button id="btn-iso-sel" style="flex:1;font-size:10px">Isolate</button>
        <button id="btn-focus-sel" style="flex:1;font-size:10px">Zoom</button>
      </div>
    </div>

    <div class="panel" style="flex:1;display:flex;flex-direction:column;min-height:0">
      <div class="tabs">
        <button id="tab-layers" class="active">Layers (12)</button>
        <button id="tab-parts">Parts (160)</button>
      </div>
      <input id="search-parts" class="search-box" type="text" placeholder="Filter layers or part names..."/>
      <div id="explorer-list" class="list-scroll" style="flex:1;max-height:none"></div>
    </div>
  </aside>

  <div id="viewport-wrap">
    <div id="hud-top">
      <div class="hud-card">
        <div>Envelope: <b>660 × 460 × 1,050 mm</b> &nbsp;|&nbsp; Doorway (600 mm): <b id="val-door">+70.0 mm/side</b></div>
        <div>Arm Tip (REP-103): <b id="val-fk">[—, —, —] mm</b> &nbsp;|&nbsp; Tool Mounted: <b id="val-tool">None (Stowed)</b></div>
      </div>
    </div>
    <div id="toast"></div>
    <div id="hud-bottom-right">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <b style="color:#5eead4;font-size:10.5px">KINEMATICS • CoG • CLEARANCE</b>
        <label style="font-size:10px;cursor:pointer"><input id="chk-cog" type="checkbox" checked/> CoG</label>
      </div>
      <div style="margin-top:3px">CoG (X,Y,Z): <b id="phys-cog-val">—</b></div>
      <div>Static Margin: <b id="phys-static-val">—</b> &nbsp;|&nbsp; E-Stop (3.924 m/s²): <b id="phys-estop-val">—</b></div>
      <div>Roof Interlock: <b id="phys-roof-val">STOWED SAFE</b></div>
      <div id="phys-stab-badge" class="phys-badge phys-ok">—</div><br/>
      <div id="phys-coll-badge" class="phys-badge phys-ok">CLEAR</div>
    </div>
    <div id="hud-bottom-left">LMB: Orbit • RMB: Pan • Scroll: Zoom • Click Part: Select • W/E/R: Transform • Esc: Deselect</div>
    <div id="cam-bar">
      <button onclick="window.__cadApi.setCam('iso')">ISO</button>
      <button onclick="window.__cadApi.setCam('top')">TOP</button>
      <button onclick="window.__cadApi.setCam('front')">FRONT</button>
      <button onclick="window.__cadApi.setCam('port')">PORT (+Y)</button>
      <button onclick="window.__cadApi.setCam('starboard')">STARBOARD (-Y)</button>
      <button onclick="window.__cadApi.setCam('back')">BACK</button>
    </div>
  </div>

  <aside class="right">
    <div class="panel">
      <h2>7-DOF Starboard Pocket Arm & 5-Tool Swap</h2>
      <div class="preset-grid">
        <button onclick="window.__cadApi.applyPreset('stowed')">Stowed</button>
        <button onclick="window.__cadApi.applyPreset('tool1')">1: Commode</button>
        <button onclick="window.__cadApi.applyPreset('tool2')">2: Urinal</button>
        <button onclick="window.__cadApi.applyPreset('tool3')">3: Basin</button>
        <button onclick="window.__cadApi.applyPreset('tool4')">4: Wall/Tile</button>
        <button onclick="window.__cadApi.applyPreset('tool5')">5: Mirror High</button>
      </div>
      <div class="ctrl-row">
        <div class="ctrl-lbl"><span>Mounted Pocket Tool</span><span class="ctrl-val" id="lbl-tool-sel">Stowed</span></div>
        <select id="sel-mounted-tool" style="width:100%">
          <option value="none">None (All 5 Tools in Pocket)</option>
          <option value="tool1">Tool 1: Commode Brush (Wet Tier)</option>
          <option value="tool2">Tool 2: Urinal Brush (Wet Tier)</option>
          <option value="tool3">Tool 3: Washbasin Brush (Clean Tier)</option>
          <option value="tool4">Tool 4: Wall & Tile Brush (Clean Tier)</option>
          <option value="tool5">Tool 5: Mirror Microfiber Wiper (Clean Tier)</option>
        </select>
      </div>
      <div class="ctrl-row"><div class="ctrl-lbl"><span>LFT-01 Vertical Lift (0–900 mm)</span><span id="lbl-lft1" class="ctrl-val">0 mm</span></div><input id="sl-lft1" type="range" min="0" max="900" value="0"/></div>
      <div class="ctrl-row"><div class="ctrl-lbl"><span>LFT-02 Pocket Slide (0–600 mm)</span><span id="lbl-lft2" class="ctrl-val">0 mm</span></div><input id="sl-lft2" type="range" min="0" max="600" value="0"/></div>
      <div class="ctrl-row"><div class="ctrl-lbl"><span>J1 Shoulder Yaw (-120..+120°)</span><span id="lbl-j1" class="ctrl-val">0°</span></div><input id="sl-j1" type="range" min="-120" max="120" value="0"/></div>
      <div class="ctrl-row"><div class="ctrl-lbl"><span>J2 Shoulder Pitch (-30..+95°)</span><span id="lbl-j2" class="ctrl-val">74°</span></div><input id="sl-j2" type="range" min="-30" max="95" value="74"/></div>
      <div class="ctrl-row"><div class="ctrl-lbl"><span>J3 Elbow Pitch (-156..+75°)</span><span id="lbl-j3" class="ctrl-val">-164°</span></div><input id="sl-j3" type="range" min="-168" max="75" value="-164"/></div>
      <div class="ctrl-row"><div class="ctrl-lbl"><span>J4 Wrist Roll (-180..+180°)</span><span id="lbl-j4" class="ctrl-val">0°</span></div><input id="sl-j4" type="range" min="-180" max="180" value="0"/></div>
      <div class="ctrl-row"><div class="ctrl-lbl"><span>J5 Wrist Pitch (-110..+35°)</span><span id="lbl-j5" class="ctrl-val">0°</span></div><input id="sl-j5" type="range" min="-110" max="35" value="0"/></div>
    </div>

    <div class="panel">
      <h2>Hybrid Floor Scrub & Port Dry Vacuum</h2>
      <div class="ctrl-row">
        <div class="ctrl-lbl"><span>Cyl. Deck & Squeegee Lift (0–25 mm)</span><span id="lbl-deck" class="ctrl-val">0 mm (Scrub)</span></div>
        <input id="sl-deck" type="range" min="0" max="25" value="0"/>
      </div>
      <div class="ctrl-row">
        <div class="ctrl-lbl"><span>Port Dry-Vac Shoe (0–35 mm Deploy)</span><span id="lbl-vac" class="ctrl-val">0 mm (460 mm Flush)</span></div>
        <input id="sl-vac" type="range" min="0" max="35" value="0"/>
      </div>
      <div style="display:flex;gap:6px;margin-top:4px;font-size:10.5px">
        <label style="flex:1;cursor:pointer"><input id="chk-spin-roller" type="checkbox"/> Spin Cyl. Roller</label>
        <label style="flex:1;cursor:pointer"><input id="chk-dock-vis" type="checkbox" checked/> Show DCK-02</label>
      </div>
    </div>

    <div class="panel">
      <h2>Fluid Tanks (12 L Clean / 14 L Dirty)</h2>
      <div class="ctrl-row">
        <div class="ctrl-lbl"><span>Clean Water Level</span><span id="lbl-clean-fill" class="ctrl-val">85% (10.2 L)</span></div>
        <input id="sl-clean-fill" type="range" min="0" max="100" value="85"/>
      </div>
      <div class="ctrl-row">
        <div class="ctrl-lbl"><span>Dirty Recovery Level</span><span id="lbl-dirty-fill" class="ctrl-val">21% (3.0 L)</span></div>
        <input id="sl-dirty-fill" type="range" min="0" max="100" value="21"/>
      </div>
    </div>
  </aside>
</div>

<script id="glb-b64" type="text/plain">__GLB_B64__</script>
<script id="manifest-json" type="application/json">__MANIFEST_JSON__</script>
<script id="src-three" type="text/plain">__THREE_SRC__</script>
<script id="src-bgu" type="text/plain">__BGU_SRC__</script>
<script id="src-gltf" type="text/plain">__GLTF_SRC__</script>
<script id="src-orbit" type="text/plain">__ORBIT_SRC__</script>
<script id="src-transform" type="text/plain">__TRANSFORM_SRC__</script>

<script type="module">
const mkBlob = (txt) => URL.createObjectURL(new Blob([txt], { type: 'text/javascript' }));
const threeSrc = document.getElementById('src-three').textContent;
const threeUrl = mkBlob(threeSrc);
const bguSrc = document.getElementById('src-bgu').textContent.replace(/from\s+['"]three['"]/g, `from '${threeUrl}'`);
const bguUrl = mkBlob(bguSrc);
const gltfSrc = document.getElementById('src-gltf').textContent
  .replace(/from\s+['"]three['"]/g, `from '${threeUrl}'`)
  .replace(/from\s+['"]\.\/BufferGeometryUtils\.js['"]/g, `from '${bguUrl}'`);
const gltfUrl = mkBlob(gltfSrc);
const orbitUrl = mkBlob(document.getElementById('src-orbit').textContent.replace(/from\s+['"]three['"]/g, `from '${threeUrl}'`));
const transformUrl = mkBlob(document.getElementById('src-transform').textContent.replace(/from\s+['"]three['"]/g, `from '${threeUrl}'`));

const [THREE, { GLTFLoader }, { OrbitControls }, { TransformControls }] = await Promise.all([
  import(threeUrl), import(gltfUrl), import(orbitUrl), import(transformUrl)
]);

const MANIFEST = JSON.parse(document.getElementById('manifest-json').textContent);
const b64 = document.getElementById('glb-b64').textContent.trim();
const binStr = atob(b64);
const bytes = new Uint8Array(binStr.length);
for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

const wrap = document.getElementById('viewport-wrap');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1220);

const camera = new THREE.PerspectiveCamera(42, wrap.clientWidth / wrap.clientHeight, 0.02, 40);
camera.position.set(1.68, 1.28, 1.68);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(wrap.clientWidth, wrap.clientHeight);
renderer.shadowMap.enabled = true;
wrap.appendChild(renderer.domElement);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.set(0.08, 0.62, 0);
orbit.enableDamping = true;

const tctrl = new TransformControls(camera, renderer.domElement);
tctrl.addEventListener('dragging-changed', (e) => { orbit.enabled = !e.value; });
scene.add(tctrl);

scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15));
const keyL = new THREE.DirectionalLight(0xffffff, 1.65);
keyL.position.set(2.5, 3.8, 2.2);
keyL.castShadow = true;
scene.add(keyL);
const fillL = new THREE.DirectionalLight(0x93c5fd, 0.75);
fillL.position.set(-2.5, 2.0, -2.5);
scene.add(fillL);

const grid = new THREE.GridHelper(3.0, 30, 0x334155, 0x1e293b);
scene.add(grid);
// 600mm doorway clearance reference markers (Y_rep = ±0.300 -> Three z = ±0.300)
const doorPts = [
  new THREE.Vector3(-0.45, 0.003, 0.30), new THREE.Vector3(0.45, 0.003, 0.30),
  new THREE.Vector3(-0.45, 0.003, -0.30), new THREE.Vector3(0.45, 0.003, -0.30)
];
const doorGeo = new THREE.BufferGeometry().setFromPoints(doorPts);
scene.add(new THREE.LineSegments(doorGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })));

// CoG + Support Polygon Visualizers
const cogGroup = new THREE.Group();
const cogSphere = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15, depthTest: false }));
cogSphere.renderOrder = 999;
const cogFloorDot = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.028, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
cogFloorDot.rotation.x = -Math.PI / 2;
cogFloorDot.position.y = 0.004;
const plumbGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.4, 0)]);
const plumbLine = new THREE.Line(plumbGeo, new THREE.LineBasicMaterial({ color: 0xfacc15 }));
// V2 asymmetric support polygon in Three coords (x = X_rep, z = -Y_rep):
// FL(+0.230,-0.105), PortDrive(-0.055,-0.195), RL(-0.225,-0.160), RR(-0.225,+0.160), StarDrive(-0.055,+0.195), FR(+0.230,+0.165)
const SUPPORT_POLY = [
  [0.230, -0.105], [-0.055, -0.195], [-0.225, -0.160],
  [-0.225, 0.160], [-0.055, 0.195], [0.230, 0.165]
];
const polyPts = [...SUPPORT_POLY, SUPPORT_POLY[0]].map(([x, z]) => new THREE.Vector3(x, 0.004, z));
const polyLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(polyPts), new THREE.LineBasicMaterial({ color: 0x22c55e }));
cogGroup.add(cogSphere, cogFloorDot, plumbLine, polyLine);
scene.add(cogGroup);

const partRecords = [];
const partByName = new Map();
const layerMap = new Map();
let activeTab = 'layers';
let selectedRec = null;
let currentStyle = 'shaded';
let undoStack = [];
const hiddenLayers = new Set();

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

const loader = new GLTFLoader();
await new Promise((resolve, reject) => {
  loader.parse(bytes.buffer, '', (gltf) => {
    scene.add(gltf.scene);
    gltf.scene.updateMatrixWorld(true);
    const meshes = [];
    gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });

    meshes.forEach((m) => {
      // Reparent directly to scene root in world coordinates for clean FK/Explode/Edit
      const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
      m.matrixWorld.decompose(wp, wq, ws);
      scene.attach(m);
      m.position.copy(wp);
      m.quaternion.copy(wq);
      m.scale.copy(ws);
      m.updateMatrixWorld(true);
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();

      const baseName = m.name.replace(/_Mesh$/, '');
      m.name = baseName;
      const meta = MANIFEST[baseName] || { layer: 'V2_STRUCTURAL_CHASSIS', explode: [0, 0, 0], mass_kg: 0, spec: '' };
      const origMat = Array.isArray(m.material) ? m.material[0].clone() : m.material.clone();
      m.material = origMat;

      const edgeLines = new THREE.LineSegments(
        new THREE.EdgesGeometry(m.geometry, 30),
        new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.30 })
      );
      m.add(edgeLines);

      const rec = {
        name: baseName,
        mesh: m,
        layer: meta.layer,
        mass_kg: meta.mass_kg || 0,
        spec: meta.spec || '',
        explodeRep: meta.explode || [0, 0, 0],
        origPos: m.position.clone(),
        origQuat: m.quaternion.clone(),
        origScale: m.scale.clone(),
        origMat: origMat.clone(),
        edgeLines,
      };
      partRecords.push(rec);
      partByName.set(baseName, rec);
      if (!layerMap.has(meta.layer)) layerMap.set(meta.layer, []);
      layerMap.get(meta.layer).push(rec);
    });
    scene.remove(gltf.scene);
    resolve();
  }, reject);
});

// Hierarchical kinematic articulation on top of loaded CAD parts
const armState = { lft1: 0, lft2: 0, j1: 0, j2: 74, j3: -164, j4: 0, j5: 0, tool: 'none', deckLift: 0, vacDeploy: 0, cleanPct: 85, dirtyPct: 21 };

const LFT1_PARTS = ['LFT_01_CarriageBlock'];
const LFT2_PARTS = ['LFT_02_DualRailSlide'];
const J1_PARTS = ['ARM_J1_Yaw_DMJ8009P'];
const J2_PARTS = ['ARM_J2_Pitch_DMJ8009P', 'ARM_03_GasSpringAssist', 'ARM_UpperArmLink_325mm'];
const J3_PARTS = ['ARM_J3_Elbow_DMJ8009P', 'ARM_ForearmLink_157mm'];
const J4_PARTS = ['ARM_J4_Roll_DMJ4340P', 'ARM_WristTube_128mm'];
const J5_PARTS = ['ARM_J5_Pitch_DMJ8009P', 'ARM_J5_HybridHub_SEN01_TLS01', 'ARM_CAM02_GeminiE_Wrist', 'ARM_UtilityClamp_2F_JawL', 'ARM_UtilityClamp_2F_JawR'];

const TOOL_MAP = {
  tool1: ['TOOL_01_CommodeBrush'],
  tool2: ['TOOL_02_UrinalBrush'],
  tool3: ['TOOL_03_BasinBrush'],
  tool4: ['TOOL_04_WallTileBrush'],
  tool5: ['TOOL_05_MirrorWiper'],
};

const DECK_PARTS = ['FLR_CylindricalRoller_320mm', 'FLR_RollerSwingCradle', 'FLR_RollerDriveMotor_200W', 'FLR_SprayBar_3Nozzle', 'FLR_DebrisHopper_08L', 'FLR_SS316_CombLip', 'FLR_VSqueegeeWing_L', 'FLR_VSqueegeeWing_R', 'FLR_SqueegeeCarrierNeck'];
const VAC_SHOE_PARTS = ['VAC_PortDropShoe_240mm', 'VAC_DropShoeBrushRoll_40W', 'VAC_SplashShutterGate', 'VAC_DropShoeLiftActuator'];

// Stowed reference joint centers in Three.js coordinates (x=X_rep, y=Z_rep, z=-Y_rep)
const J1_BASE_0 = new THREE.Vector3(0.112, 0.372, 0.150);
const J2_BASE_0 = new THREE.Vector3(0.112, 0.388, 0.150);
const TH2_0 = THREE.MathUtils.degToRad(74.0);
const J3_BASE_0 = new THREE.Vector3(0.112 + 0.325 * Math.cos(TH2_0), 0.388 + 0.325 * Math.sin(TH2_0), 0.150);
const J4_BASE_0 = new THREE.Vector3(J3_BASE_0.x, J3_BASE_0.y - 0.15675, 0.150);
const J5_BASE_0 = new THREE.Vector3(J4_BASE_0.x, J4_BASE_0.y - 0.12825, 0.150);
const HUB_0 = new THREE.Vector3(J5_BASE_0.x, J5_BASE_0.y - 0.048, 0.150);

function transformPartsAbout(names, pivot0, newPivot, qDelta) {
  names.forEach((n) => {
    const r = partByName.get(n);
    if (!r) return;
    const rel = r.origPos.clone().sub(pivot0).applyQuaternion(qDelta);
    r.mesh.position.copy(newPivot).add(rel);
    r.mesh.quaternion.copy(qDelta).multiply(r.origQuat);
  });
}

let curTip = new THREE.Vector3();
let curJ2 = new THREE.Vector3();
let curJ3 = new THREE.Vector3();
let curJ5 = new THREE.Vector3();

function applyKinematics() {
  const expFrac = parseFloat(document.getElementById('explode-slider').value) / 100.0;
  if (expFrac > 0.001) return; // Explode overrides kinematics cleanly

  const dz1 = armState.lft1 / 1000.0;
  const dx2 = armState.lft2 / 1000.0;
  const q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(armState.j1));
  const dJ2 = THREE.MathUtils.degToRad(armState.j2 - 74.0);
  const dJ3 = THREE.MathUtils.degToRad(armState.j3 - (-164.0));
  const dJ4 = THREE.MathUtils.degToRad(armState.j4);
  const dJ5 = THREE.MathUtils.degToRad(armState.j5);

  // Axis for J2/J3/J5 pitch in Three.js: +Z is starboard (-Y_rep), so axis_rep=[0,-1,0] -> Three=[0,0,+1]!
  const pitchAxisLocal = new THREE.Vector3(0, 0, 1).applyQuaternion(q1);
  const q2Total = new THREE.Quaternion().setFromAxisAngle(pitchAxisLocal, dJ2).multiply(q1);
  const q3Total = new THREE.Quaternion().setFromAxisAngle(pitchAxisLocal, dJ2 + dJ3).multiply(q1);

  const pL1 = new THREE.Vector3(0, dz1, 0);
  LFT1_PARTS.forEach((n) => { const r = partByName.get(n); if (r) { r.mesh.position.copy(r.origPos).add(pL1); r.mesh.quaternion.copy(r.origQuat); } });
  const tele = partByName.get('LFT_01_TelescopicStage');
  if (tele) {
    const baseH = 0.436;
    const targetTop = Math.max(0.742, 0.390 + dz1);
    const newH = targetTop - 0.306;
    tele.mesh.scale.set(1, newH / baseH, 1);
    tele.mesh.position.set(tele.origPos.x, 0.306 + newH * 0.5, tele.origPos.z);
  }
  const pL2 = new THREE.Vector3(dx2, dz1, 0);
  LFT2_PARTS.forEach((n) => { const r = partByName.get(n); if (r) { r.mesh.position.copy(r.origPos).add(pL2); r.mesh.quaternion.copy(r.origQuat); } });
  const boom = partByName.get('LFT_02_SlideBoom');
  if (boom) {
    const baseL = 0.046;
    const newL = baseL + dx2;
    boom.mesh.scale.set(newL / baseL, 1, 1);
    boom.mesh.position.set(0.098 + newL * 0.5, boom.origPos.y + dz1, boom.origPos.z);
  }

  const j1Pos = J1_BASE_0.clone().add(pL2);
  transformPartsAbout(J1_PARTS, J1_BASE_0, j1Pos, q1);

  const j2Pos = J2_BASE_0.clone().add(pL2);
  curJ2.copy(j2Pos);
  transformPartsAbout(J2_PARTS, J2_BASE_0, j2Pos, q2Total);

  const j3Pos = j2Pos.clone().add(J3_BASE_0.clone().sub(J2_BASE_0).applyQuaternion(q2Total));
  curJ3.copy(j3Pos);
  transformPartsAbout(J3_PARTS, J3_BASE_0, j3Pos, q3Total);

  const j4Pos = j3Pos.clone().add(J4_BASE_0.clone().sub(J3_BASE_0).applyQuaternion(q3Total));
  const rollAxis = j4Pos.clone().sub(j3Pos).normalize();
  const q4Total = new THREE.Quaternion().setFromAxisAngle(rollAxis, dJ4).multiply(q3Total);
  transformPartsAbout(J4_PARTS, J4_BASE_0, j4Pos, q4Total);

  const j5Pos = j4Pos.clone().add(J5_BASE_0.clone().sub(J4_BASE_0).applyQuaternion(q4Total));
  curJ5.copy(j5Pos);
  const j5PitchAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(q4Total);
  const q5Total = new THREE.Quaternion().setFromAxisAngle(j5PitchAxis, dJ5).multiply(q4Total);
  transformPartsAbout(J5_PARTS, J5_BASE_0, j5Pos, q5Total);

  const hubTip = j5Pos.clone().add(HUB_0.clone().sub(J5_BASE_0).applyQuaternion(q5Total));
  curTip.copy(hubTip);

  // Return all pocket tools to dock first, then mount selected tool on J5 hub
  Object.values(TOOL_MAP).flat().forEach((tn) => {
    const r = partByName.get(tn);
    if (r) { r.mesh.position.copy(r.origPos); r.mesh.quaternion.copy(r.origQuat); }
  });
  if (armState.tool !== 'none' && TOOL_MAP[armState.tool]) {
    const toolAxis = j5Pos.clone().sub(j4Pos).normalize();
    const mountPos = hubTip.clone().addScaledVector(toolAxis, 0.045);
    TOOL_MAP[armState.tool].forEach((tn) => {
      const r = partByName.get(tn);
      if (r) {
        r.mesh.position.copy(mountPos);
        r.mesh.quaternion.copy(q5Total).multiply(r.origQuat);
      }
    });
  }

  // Cylindrical Deck Lift & Port Dry-Vac Shoe Deploy
  const dyDeck = armState.deckLift / 1000.0;
  DECK_PARTS.forEach((n) => { const r = partByName.get(n); if (r) r.mesh.position.y = r.origPos.y + dyDeck; });

  const dzVac = -armState.vacDeploy / 1000.0; // Port is -Z in Three.js (+Y_rep)
  const dyVacLift = armState.deckLift === 0 && armState.vacDeploy === 0 ? 0.025 : 0.0;
  VAC_SHOE_PARTS.forEach((n) => {
    const r = partByName.get(n);
    if (r) {
      r.mesh.position.z = r.origPos.z + dzVac;
      r.mesh.position.y = r.origPos.y + (n === 'VAC_DropShoeLiftActuator' ? 0 : dyVacLift);
    }
  });

  // Update Fluid Tank Visual Levels
  const setLevel = (name, frac) => {
    const r = partByName.get(name);
    if (!r) return;
    r.mesh.visible = frac > 0.01 && !hiddenLayers.has(r.layer);
    r.mesh.scale.set(1, Math.max(0.02, frac), 1);
    const h = 0.264;
    r.mesh.position.y = 0.311 + (h * frac) * 0.5;
  };
  setLevel('WAT_01_CleanLiquidLevel', armState.cleanPct / 100.0);
  setLevel('WAT_02_DirtyLiquidLevel', armState.dirtyPct / 100.0);

  document.getElementById('val-fk').textContent = `[${(hubTip.x * 1000).toFixed(1)}, ${(-hubTip.z * 1000).toFixed(1)}, ${(hubTip.y * 1000).toFixed(1)}] mm`;
  document.getElementById('val-tool').textContent = armState.tool === 'none' ? 'None (Stowed)' : armState.tool.toUpperCase();
  const totalW = 460 + armState.vacDeploy;
  document.getElementById('val-door').textContent = `+${((600 - totalW) / 2).toFixed(1)} mm/side (${totalW} mm W)`;

  updateTelemetry();
}

function pointInPolyAndMinDist(px, pz, poly) {
  let inside = false;
  let minDist = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    if (((zi > pz) !== (zj > pz)) && (px < (xj - xi) * (pz - zi) / (zj - zi + 1e-12) + xi)) inside = !inside;
    const vx = xj - xi, vz = zj - zi;
    const t = THREE.MathUtils.clamp(((px - xi) * vx + (pz - zi) * vz) / (vx * vx + vz * vz + 1e-12), 0, 1);
    const d = Math.hypot(px - (xi + t * vx), pz - (zi + t * vz));
    if (d < minDist) minDist = d;
  }
  return inside ? minDist : -minDist;
}

function updateTelemetry() {
  let totalM = 0, cx = 0, cy = 0, cz = 0;
  partRecords.forEach((r) => {
    if (r.layer === 'V2_DOCKING_STATION_DCK02') return;
    let m = r.mass_kg;
    if (r.name === 'WAT_01_CleanLiquidLevel') m = 12.0 * (armState.cleanPct / 100.0);
    if (r.name === 'WAT_02_DirtyLiquidLevel') m = 14.0 * (armState.dirtyPct / 100.0);
    if (m <= 0) return;
    totalM += m;
    cx += m * r.mesh.position.x;
    cy += m * r.mesh.position.y;
    cz += m * r.mesh.position.z;
  });
  // Add structural dry-balance calibration (+69.5 kg distributed fasteners/pumps/liners matching 130.61 kg dry baseline)
  const extraDry = Math.max(0, 130.61 - (totalM - 12.0 * (armState.cleanPct / 100.0) - 14.0 * (armState.dirtyPct / 100.0)));
  totalM += extraDry;
  cy += extraDry * 0.285;
  cx /= totalM; cy /= totalM; cz /= totalM;

  cogSphere.position.set(cx, cy, cz);
  cogFloorDot.position.set(cx, 0.004, cz);
  plumbGeo.attributes.position.setXYZ(0, cx, cy, cz);
  plumbGeo.attributes.position.setXYZ(1, cx, 0.004, cz);
  plumbGeo.attributes.position.needsUpdate = true;

  const statMm = pointInPolyAndMinDist(cx, cz, SUPPORT_POLY) * 1000.0;
  const zmpX = cx + (cy / 9.81) * 3.924; // Forward E-stop shift
  const estopMm = pointInPolyAndMinDist(zmpX, cz, SUPPORT_POLY) * 1000.0;

  document.getElementById('phys-cog-val').textContent = `[${(cx * 1000).toFixed(1)}, ${(-cz * 1000).toFixed(1)}, ${(cy * 1000).toFixed(1)}] mm`;
  document.getElementById('phys-static-val').textContent = `${statMm.toFixed(1)} mm`;
  document.getElementById('phys-estop-val').textContent = `${estopMm.toFixed(1)} mm`;

  const roofEl = document.getElementById('phys-roof-val');
  if (armState.lft2 < 220 && armState.j2 < 52 && armState.lft1 < 460) {
    roofEl.textContent = 'INTERLOCK WARN: Extend LFT-02 >= 220mm!';
    roofEl.style.color = '#f87171';
  } else {
    roofEl.textContent = armState.lft2 >= 220 ? 'EXTENDED SAFE (+12.5mm+)' : 'STOWED SAFE';
    roofEl.style.color = '#34d399';
  }

  const sb = document.getElementById('phys-stab-badge');
  if (armState.lft2 > 50 && estopMm < 35) {
    sb.className = 'phys-badge phys-warn';
    sb.textContent = `${totalM.toFixed(1)}kg • LOCK BASE v<=0.15 m/s (ZMP ${estopMm.toFixed(0)}mm)`;
    polyLine.material.color.setHex(0xf59e0b);
  } else if (estopMm >= 35) {
    sb.className = 'phys-badge phys-ok';
    sb.textContent = `${totalM.toFixed(1)}kg • +${estopMm.toFixed(1)}mm E-STOP SAFE`;
    polyLine.material.color.setHex(0x22c55e);
  } else {
    sb.className = 'phys-badge phys-err';
    sb.textContent = `${totalM.toFixed(1)}kg • TIP RISK (${estopMm.toFixed(1)}mm)`;
    polyLine.material.color.setHex(0xef4444);
  }

  // Real-time 0.0mm Box3 collision check between moving arm/tools and static body/pocket/attic
  const activeTools = new Set(armState.tool !== 'none' ? TOOL_MAP[armState.tool] : []);
  const movingSet = new Set([...LFT1_PARTS, 'LFT_01_TelescopicStage', ...LFT2_PARTS, ...J3_PARTS, ...J4_PARTS, ...J5_PARTS, ...activeTools]);
  const obsLayers = new Set(['V2_STRUCTURAL_CHASSIS', 'V2_FLUIDICS_AND_EO_TANKS', 'V2_FIVE_TOOL_BAY_AND_BAFFLE', 'V2_COMPUTE_SENSORS_SAFETY']);
  let minGapMm = 999, hitPair = '';
  const bA = new THREE.Box3(), bB = new THREE.Box3();
  movingSet.forEach((mn) => {
    const ra = partByName.get(mn);
    if (!ra || !ra.mesh.visible) return;
    ra.mesh.updateMatrixWorld(true);
    bA.copy(ra.mesh.geometry.boundingBox).applyMatrix4(ra.mesh.matrixWorld);
    if (bA.min.y < -0.001) {
      const fg = bA.min.y * 1000;
      if (fg < minGapMm) { minGapMm = fg; hitPair = `${mn} <-> Floor`; }
    }
    partRecords.forEach((rb) => {
      if (movingSet.has(rb.name) || activeTools.has(rb.name) || !obsLayers.has(rb.layer) || !rb.mesh.visible) return;
      rb.mesh.updateMatrixWorld(true);
      bB.copy(rb.mesh.geometry.boundingBox).applyMatrix4(rb.mesh.matrixWorld);
      const dx = Math.max(bA.min.x - bB.max.x, bB.min.x - bA.max.x, 0);
      const dy = Math.max(bA.min.y - bB.max.y, bB.min.y - bA.max.y, 0);
      const dz = Math.max(bA.min.z - bB.max.z, bB.min.z - bA.max.z, 0);
      let gMm;
      if (dx > 0 || dy > 0 || dz > 0) gMm = Math.hypot(dx, dy, dz) * 1000;
      else gMm = -Math.min(bA.max.x - bB.min.x, bB.max.x - bA.min.x, bA.max.y - bB.min.y, bB.max.y - bA.min.y, bA.max.z - bB.min.z, bB.max.z - bA.min.z) * 1000;
      if (gMm < minGapMm) { minGapMm = gMm; hitPair = `${mn} <-> ${rb.name}`; }
    });
  });
  const cb = document.getElementById('phys-coll-badge');
  cb.title = hitPair;
  if (minGapMm < -0.5) {
    cb.className = 'phys-badge phys-err';
    cb.textContent = `COLLISION ${minGapMm.toFixed(1)}mm: ${hitPair.slice(0, 36)}`;
  } else {
    cb.className = 'phys-badge phys-ok';
    cb.textContent = `CLEAR +${Math.max(0, minGapMm).toFixed(1)}mm OK`;
  }
}

function renderExplorer() {
  const q = document.getElementById('search-parts').value.trim().toLowerCase();
  const list = document.getElementById('explorer-list');
  list.innerHTML = '';
  if (activeTab === 'layers') {
    Array.from(layerMap.entries()).forEach(([lname, recs]) => {
      if (q && !lname.toLowerCase().includes(q) && !recs.some((r) => r.name.toLowerCase().includes(q))) return;
      const row = document.createElement('div');
      row.className = 'row-item';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = !hiddenLayers.has(lname);
      chk.onclick = (e) => {
        e.stopPropagation();
        if (chk.checked) hiddenLayers.delete(lname); else hiddenLayers.add(lname);
        recs.forEach((r) => { r.mesh.visible = chk.checked; });
        updateTelemetry();
      };
      const nm = document.createElement('span'); nm.className = 'row-name'; nm.textContent = lname;
      const ct = document.createElement('span'); ct.className = 'row-cnt'; ct.textContent = `${recs.length}`;
      row.append(chk, nm, ct);
      row.onclick = () => {
        activeTab = 'parts';
        document.getElementById('tab-parts').classList.add('active');
        document.getElementById('tab-layers').classList.remove('active');
        document.getElementById('search-parts').value = lname;
        renderExplorer();
      };
      list.appendChild(row);
    });
  } else {
    partRecords.forEach((r) => {
      if (q && !r.name.toLowerCase().includes(q) && !r.layer.toLowerCase().includes(q)) return;
      const row = document.createElement('div');
      row.className = 'row-item' + (selectedRec === r ? ' sel' : '');
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = r.mesh.visible;
      chk.onclick = (e) => { e.stopPropagation(); r.mesh.visible = chk.checked; updateTelemetry(); };
      const nm = document.createElement('span'); nm.className = 'row-name'; nm.textContent = r.name;
      const ct = document.createElement('span'); ct.className = 'row-cnt'; ct.textContent = r.mass_kg > 0 ? `${r.mass_kg}kg` : '';
      row.append(chk, nm, ct);
      row.onclick = () => selectRec(r);
      list.appendChild(row);
    });
  }
}

function selectRec(r) {
  if (selectedRec) selectedRec.mesh.material.emissive?.setHex(0x000000);
  selectedRec = r;
  if (!r) { tctrl.detach(); return; }
  r.mesh.material.emissive?.setHex(0x164e63);
  tctrl.attach(r.mesh);
  r.mesh.updateMatrixWorld(true);
  const bx = new THREE.Box3().copy(r.mesh.geometry.boundingBox).applyMatrix4(r.mesh.matrixWorld);
  const sz = bx.getSize(new THREE.Vector3());
  const ct = bx.getCenter(new THREE.Vector3());
  document.getElementById('sel-title').textContent = r.name;
  document.getElementById('sel-spec').textContent = r.spec || 'SH-WR1 V2 Component';
  document.getElementById('sel-layer').textContent = r.layer;
  document.getElementById('sel-mass').textContent = `${r.mass_kg.toFixed(2)} kg`;
  document.getElementById('sel-size').textContent = `${(sz.x*1000).toFixed(0)}×${(sz.z*1000).toFixed(0)}×${(sz.y*1000).toFixed(0)}`;
  document.getElementById('sel-pos').textContent = `${(ct.x*1000).toFixed(0)}, ${(-ct.z*1000).toFixed(0)}, ${(ct.y*1000).toFixed(0)}`;
  document.getElementById('inp-px').value = (r.mesh.position.x * 1000).toFixed(1);
  document.getElementById('inp-py').value = (-r.mesh.position.z * 1000).toFixed(1);
  document.getElementById('inp-pz').value = (r.mesh.position.y * 1000).toFixed(1);
  renderExplorer();
}

const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
renderer.domElement.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;
  const rect = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(partRecords.filter((p) => p.mesh.visible).map((p) => p.mesh), false);
  if (hits.length > 0) {
    const rec = partRecords.find((p) => p.mesh === hits[0].object);
    if (rec) selectRec(rec);
  }
});

// UI Wiring
['tab-layers', 'tab-parts'].forEach((id) => {
  document.getElementById(id).onclick = () => {
    activeTab = id === 'tab-layers' ? 'layers' : 'parts';
    document.getElementById('tab-layers').classList.toggle('active', activeTab === 'layers');
    document.getElementById('tab-parts').classList.toggle('active', activeTab === 'parts');
    renderExplorer();
  };
});
document.getElementById('search-parts').oninput = renderExplorer;
document.getElementById('chk-cog').onchange = (e) => { cogGroup.visible = e.target.checked; };
document.getElementById('chk-dock-vis').onchange = (e) => {
  partRecords.filter((p) => p.layer === 'V2_DOCKING_STATION_DCK02').forEach((p) => { p.mesh.visible = e.target.checked; });
};

['sl-lft1', 'sl-lft2', 'sl-j1', 'sl-j2', 'sl-j3', 'sl-j4', 'sl-j5'].forEach((id) => {
  document.getElementById(id).oninput = (e) => {
    const k = id.replace('sl-', '');
    armState[k] = parseFloat(e.target.value);
    document.getElementById('lbl-' + k).textContent = `${armState[k]}${k.startsWith('lft') ? ' mm' : '°'}`;
    applyKinematics();
  };
});
document.getElementById('sel-mounted-tool').onchange = (e) => {
  armState.tool = e.target.value;
  document.getElementById('lbl-tool-sel').textContent = e.target.value === 'none' ? 'Stowed' : e.target.value.toUpperCase();
  applyKinematics();
};
document.getElementById('sl-deck').oninput = (e) => {
  armState.deckLift = parseFloat(e.target.value);
  document.getElementById('lbl-deck').textContent = `${armState.deckLift} mm (${armState.deckLift > 0 ? 'Threshold Lift' : 'Scrub'})`;
  applyKinematics();
};
document.getElementById('sl-vac').oninput = (e) => {
  armState.vacDeploy = parseFloat(e.target.value);
  document.getElementById('lbl-vac').textContent = `${armState.vacDeploy} mm (${460 + armState.vacDeploy} mm${armState.vacDeploy === 0 ? ' Flush' : ''})`;
  applyKinematics();
};
document.getElementById('sl-clean-fill').oninput = (e) => {
  armState.cleanPct = parseFloat(e.target.value);
  document.getElementById('lbl-clean-fill').textContent = `${armState.cleanPct}% (${(12 * armState.cleanPct / 100).toFixed(1)} L)`;
  applyKinematics();
};
document.getElementById('sl-dirty-fill').oninput = (e) => {
  armState.dirtyPct = parseFloat(e.target.value);
  document.getElementById('lbl-dirty-fill').textContent = `${armState.dirtyPct}% (${(14 * armState.dirtyPct / 100).toFixed(1)} L)`;
  applyKinematics();
};

document.getElementById('explode-slider').oninput = (e) => {
  const frac = parseFloat(e.target.value) / 100.0;
  document.getElementById('explode-val').textContent = `${e.target.value}%`;
  if (frac <= 0.001) { applyKinematics(); return; }
  partRecords.forEach((r) => {
    const [ex, ey, ez] = r.explodeRep;
    r.mesh.position.set(r.origPos.x + ex * frac, r.origPos.y + ez * frac, r.origPos.z - ey * frac);
    r.mesh.quaternion.copy(r.origQuat);
  });
};

document.getElementById('btn-hide-sel').onclick = () => { if (selectedRec) { selectedRec.mesh.visible = false; renderExplorer(); updateTelemetry(); } };
document.getElementById('btn-iso-sel').onclick = () => {
  if (!selectedRec) return;
  partRecords.forEach((p) => { p.mesh.visible = (p === selectedRec); });
  renderExplorer();
};
document.getElementById('btn-focus-sel').onclick = () => {
  if (!selectedRec) return;
  orbit.target.copy(selectedRec.mesh.position);
  camera.position.copy(selectedRec.mesh.position).add(new THREE.Vector3(0.45, 0.35, 0.45));
};

['inp-px', 'inp-py', 'inp-pz'].forEach((id) => {
  document.getElementById(id).onchange = () => {
    if (!selectedRec) return;
    undoStack.push({ rec: selectedRec, pos: selectedRec.mesh.position.clone(), quat: selectedRec.mesh.quaternion.clone(), scale: selectedRec.mesh.scale.clone() });
    selectedRec.mesh.position.set(
      parseFloat(document.getElementById('inp-px').value) / 1000.0,
      parseFloat(document.getElementById('inp-pz').value) / 1000.0,
      -parseFloat(document.getElementById('inp-py').value) / 1000.0
    );
    updateTelemetry();
  };
});

window.__cadApi = {
  setStyle(mode) {
    currentStyle = mode;
    ['shaded', 'xray', 'peel', 'tanks', 'wire'].forEach((k) => document.getElementById('btn-style-' + k).classList.toggle('active', k === mode));
    partRecords.forEach((r) => {
      r.mesh.material = r.origMat.clone();
      r.mesh.visible = !hiddenLayers.has(r.layer);
      r.edgeLines.visible = true;
      if (mode === 'xray') {
        r.mesh.material.transparent = true;
        r.mesh.material.opacity = r.layer === 'V2_SHELL_AND_PANELS' ? 0.14 : 0.42;
      } else if (mode === 'peel') {
        if (r.layer === 'V2_SHELL_AND_PANELS') r.mesh.visible = false;
      } else if (mode === 'tanks') {
        if (r.layer === 'V2_SHELL_AND_PANELS' || (r.layer === 'V2_FLUIDICS_AND_EO_TANKS' && !r.name.includes('LiquidLevel') && !r.name.includes('Basket') && !r.name.includes('Reactor') && !r.name.includes('Manifold'))) {
          r.mesh.visible = false;
        }
      } else if (mode === 'wire') {
        r.mesh.material.wireframe = true;
        r.edgeLines.visible = false;
      }
    });
  },
  applyPreset(name) {
    const P = {
      stowed: { lft1: 0, lft2: 0, j1: 0, j2: 74, j3: -164, j4: 0, j5: 0, tool: 'none' },
      tool1:  { lft1: 45, lft2: 260, j1: 8, j2: -10, j3: -42, j4: 0, j5: -20, tool: 'tool1' },
      tool2:  { lft1: 350, lft2: 260, j1: 6, j2: 8, j3: -12, j4: 0, j5: 0, tool: 'tool2' },
      tool3:  { lft1: 480, lft2: 260, j1: 8, j2: 14, j3: -18, j4: 0, j5: -15, tool: 'tool3' },
      tool4:  { lft1: 620, lft2: 260, j1: 0, j2: 24, j3: -20, j4: 0, j5: 5, tool: 'tool4' },
      tool5:  { lft1: 880, lft2: 260, j1: 6, j2: 52, j3: -16, j4: 0, j5: -20, tool: 'tool5' },
    }[name];
    if (!P) return;
    Object.assign(armState, P);
    if (name === 'tool5') { orbit.target.set(0.32, 0.85, 0); camera.position.set(1.95, 1.45, 1.95); orbit.update(); }
    else if (name === 'stowed') { this.setCam('iso'); }
    ['lft1', 'lft2', 'j1', 'j2', 'j3', 'j4', 'j5'].forEach((k) => {
      document.getElementById('sl-' + k).value = armState[k];
      document.getElementById('lbl-' + k).textContent = `${armState[k]}${k.startsWith('lft') ? ' mm' : '°'}`;
    });
    document.getElementById('sel-mounted-tool').value = armState.tool;
    document.getElementById('lbl-tool-sel').textContent = armState.tool === 'none' ? 'Stowed' : armState.tool.toUpperCase();
    applyKinematics();
  },
  setTransformMode(mode) { tctrl.setMode(mode); },
  undo() {
    const u = undoStack.pop();
    if (!u) return;
    u.rec.mesh.position.copy(u.pos);
    u.rec.mesh.quaternion.copy(u.quat);
    u.rec.mesh.scale.copy(u.scale);
    selectRec(u.rec);
    updateTelemetry();
  },
  showAll() {
    hiddenLayers.clear();
    partRecords.forEach((r) => { r.mesh.visible = true; });
    this.setStyle(currentStyle);
    renderExplorer();
  },
  resetAll() {
    document.getElementById('explode-slider').value = 0;
    document.getElementById('explode-val').textContent = '0%';
    armState.deckLift = 0; armState.vacDeploy = 0; armState.cleanPct = 85; armState.dirtyPct = 21;
    document.getElementById('sl-deck').value = 0; document.getElementById('lbl-deck').textContent = '0 mm (Scrub)';
    document.getElementById('sl-vac').value = 0; document.getElementById('lbl-vac').textContent = '0 mm (460 mm Flush)';
    this.applyPreset('stowed');
    this.showAll();
    showToast('Reset SH-WR1 V2 CAD to stowed baseline');
  },
  setCam(view) {
    orbit.target.set(0.08, 0.62, 0);
    const V = {
      iso: [1.68, 1.28, 1.68], top: [0, 2.35, 0.01], front: [1.95, 0.62, 0],
      port: [0, 0.60, -1.90], starboard: [0, 0.60, 1.90], back: [-1.95, 0.60, 0]
    }[view] || [1.68, 1.28, 1.68];
    camera.position.set(...V);
    orbit.update();
  },
  exportSTL() {
    const chunks = ['solid SH_WR1_V2_Hybrid\n'];
    const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), n = new THREE.Vector3();
    partRecords.forEach((r) => {
      if (r.layer === 'V2_DOCKING_STATION_DCK02') return;
      const g = r.mesh.geometry;
      const pos = g.attributes.position;
      const idx = g.index;
      const mat = new THREE.Matrix4().compose(r.origPos, r.origQuat, r.origScale);
      const triCount = idx ? idx.count / 3 : pos.count / 3;
      for (let i = 0; i < triCount; i++) {
        const a = idx ? idx.getX(i * 3) : i * 3;
        const b = idx ? idx.getX(i * 3 + 1) : i * 3 + 1;
        const c = idx ? idx.getX(i * 3 + 2) : i * 3 + 2;
        vA.fromBufferAttribute(pos, a).applyMatrix4(mat).multiplyScalar(1000);
        vB.fromBufferAttribute(pos, b).applyMatrix4(mat).multiplyScalar(1000);
        vC.fromBufferAttribute(pos, c).applyMatrix4(mat).multiplyScalar(1000);
        n.subVectors(vB, vA).cross(vC.clone().sub(vA)).normalize();
        chunks.push(`facet normal ${n.x} ${-n.z} ${n.y}\nouter loop\nvertex ${vA.x} ${-vA.z} ${vA.y}\nvertex ${vB.x} ${-vB.z} ${vB.y}\nvertex ${vC.x} ${-vC.z} ${vC.y}\nendloop\nendfacet\n`);
      }
    });
    chunks.push('endsolid SH_WR1_V2_Hybrid\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(chunks, { type: 'text/plain' }));
    a.download = 'SH_WR1_V2_Hybrid_mm.stl';
    a.click();
    showToast('Exported millimeter SH_WR1_V2_Hybrid_mm.stl');
  },
  exportDXF() {
    const out = ['0','SECTION','2','HEADER','9','$ACADVER','1','AC1015','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES'];
    const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
    partRecords.forEach((r) => {
      if (r.layer === 'V2_DOCKING_STATION_DCK02') return;
      const g = r.mesh.geometry, pos = g.attributes.position, idx = g.index;
      const mat = new THREE.Matrix4().compose(r.origPos, r.origQuat, r.origScale);
      const triCount = idx ? idx.count / 3 : pos.count / 3;
      for (let i = 0; i < triCount; i++) {
        const a = idx ? idx.getX(i * 3) : i * 3, b = idx ? idx.getX(i * 3 + 1) : i * 3 + 1, c = idx ? idx.getX(i * 3 + 2) : i * 3 + 2;
        vA.fromBufferAttribute(pos, a).applyMatrix4(mat).multiplyScalar(1000);
        vB.fromBufferAttribute(pos, b).applyMatrix4(mat).multiplyScalar(1000);
        vC.fromBufferAttribute(pos, c).applyMatrix4(mat).multiplyScalar(1000);
        out.push('0','3DFACE','8',r.layer,'10',vA.x.toFixed(2),'20',(-vA.z).toFixed(2),'30',vA.y.toFixed(2),'11',vB.x.toFixed(2),'21',(-vB.z).toFixed(2),'31',vB.y.toFixed(2),'12',vC.x.toFixed(2),'22',(-vC.z).toFixed(2),'32',vC.y.toFixed(2),'13',vC.x.toFixed(2),'23',(-vC.z).toFixed(2),'33',vC.y.toFixed(2));
      }
    });
    out.push('0','ENDSEC','0','EOF');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([out.join('\n') + '\n'], { type: 'text/plain' }));
    a.download = 'SH_WR1_V2_Hybrid_mm.dxf';
    a.click();
    showToast('Exported millimeter SH_WR1_V2_Hybrid_mm.dxf');
  },
  getState() {
    return {
      partsCount: partRecords.length,
      layersCount: layerMap.size,
      cog: document.getElementById('phys-cog-val').textContent,
      stab: document.getElementById('phys-stab-badge').textContent,
      coll: document.getElementById('phys-coll-badge').textContent,
      roof: document.getElementById('phys-roof-val').textContent,
      fk: document.getElementById('val-fk').textContent,
    };
  }
};

window.addEventListener('keydown', (e) => {
  if (e.key === 'w' || e.key === 'W') window.__cadApi.setTransformMode('translate');
  if (e.key === 'e' || e.key === 'E') window.__cadApi.setTransformMode('rotate');
  if (e.key === 'r' || e.key === 'R') window.__cadApi.setTransformMode('scale');
  if (e.key === 'Escape') selectRec(null);
});
window.addEventListener('resize', () => {
  camera.aspect = wrap.clientWidth / wrap.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
});

renderExplorer();
applyKinematics();
(function animate() {
  requestAnimationFrame(animate);
  if (document.getElementById('chk-spin-roller').checked) {
    const rr = partByName.get('FLR_CylindricalRoller_320mm');
    if (rr) rr.mesh.rotation.z += 0.25;
  }
  orbit.update();
  renderer.render(scene, camera);
})();
</script>
</body>
</html>
"""


def main():
    with open(os.path.join(CAD_DIR, "SH_WR1_V2_Hybrid.glb"), "rb") as f:
        glb_b64 = base64.b64encode(f.read()).decode("ascii")
    with open(os.path.join(CAD_DIR, "sh_wr1_v2_parts_manifest.json"), "r", encoding="utf-8") as f:
        manifest_json = f.read()

    def read_lib(fname):
        return open(os.path.join(LIB_DIR, fname), "r", encoding="utf-8").read().replace("</script>", "<\\/script>")

    html = HTML_TEMPLATE
    html = html.replace("__GLB_B64__", glb_b64)
    html = html.replace("__MANIFEST_JSON__", manifest_json.replace("</script>", "<\\/script>"))
    html = html.replace("__THREE_SRC__", read_lib("three.module.min.js"))
    html = html.replace("__BGU_SRC__", read_lib("BufferGeometryUtils.js"))
    html = html.replace("__GLTF_SRC__", read_lib("GLTFLoader.js"))
    html = html.replace("__ORBIT_SRC__", read_lib("OrbitControls.js"))
    html = html.replace("__TRANSFORM_SRC__", read_lib("TransformControls.js"))

    out_path = os.path.join(CAD_DIR, "sh_wr1_v2_autocad_3d_viewer.html")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"BUILT_STANDALONE_VIEWER: {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")


if __name__ == "__main__":
    main()
