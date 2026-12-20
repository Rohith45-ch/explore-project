"""Builds the standalone offline SH-WR1 V2 Versions 3D Visualizer HTML.

Bundles Three.js libs (Blob module URLs for zero-CORS file:// compatibility),
SH_WR1_V2_Hybrid.glb (base64), and sh_wr1_v2_parts_manifest.json into:
  cad/sh_wr1_v2/sh_wr1_v2_versions_visualizer.html

Provides:
  - 4-Up Synchronized 3D Comparison View (V1 Washroom Lite, V2 Full Hybrid,
    V3 Modular Pod, V4 Split-Fleet 2-Bot)
  - Focused Single-Version Deep-Dive View with MNC/Skyscraper/Mall washroom
    props, 2-pass cleaning flow animation (Dry Hopper Sweep -> Wet Squeegee),
    Removed-Parts Ghost Diff, X-Ray Shell, Modular Pod Slide, and Explode.
"""

import base64
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CAD_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
LIB_DIR = os.path.join(CAD_DIR, "lib")


HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>SH-WR1 V2 — Architecture Versions 3D Visualizer (MNC / Skyscraper / Mall)</title>
<style>
  :root {
    --bg: #070c17;
    --panel: #0d1526;
    --card: #131e33;
    --border: #25354f;
    --text: #e2e8f0;
    --muted: #94a3b8;
    --v1: #34d399;
    --v2: #38bdf8;
    --v3: #a78bfa;
    --v4: #fbbf24;
    --wet: #2dd4bf;
    --bad: #f87171;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: "Inter", "Segoe UI", system-ui, sans-serif;
    background: var(--bg);
    color: var(--text);
    height: 100vh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  header {
    background: #0b1222;
    border-bottom: 1px solid var(--border);
    padding: 8px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    z-index: 20;
  }
  .brand { display: flex; align-items: center; gap: 10px; }
  .brand-badge {
    width: 11px; height: 11px; border-radius: 50%;
    background: linear-gradient(135deg, var(--v1), var(--v2));
    box-shadow: 0 0 12px rgba(52, 211, 153, 0.7);
  }
  .brand h1 { font-size: 13.5px; font-weight: 700; letter-spacing: 0.2px; }
  .brand p { font-size: 10.5px; color: var(--muted); }
  .toolbar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .seg {
    display: flex; gap: 4px; background: #080d18;
    border: 1px solid var(--border); border-radius: 7px; padding: 3px;
  }
  button {
    background: #17233a; color: var(--text);
    border: 1px solid #2b3e5e; border-radius: 5px;
    padding: 5px 10px; font-size: 11px; font-weight: 600;
    cursor: pointer; transition: all 0.14s ease; white-space: nowrap;
  }
  button:hover { background: #223354; border-color: #60a5fa; }
  .seg button { border-color: transparent; background: transparent; padding: 4px 9px; }
  .seg button:hover { background: #17233a; }
  button.act-cmp { background: #1d4ed8 !important; color: #fff !important; border-color: #60a5fa !important; }
  button.act-v1 { background: #065f46 !important; color: #ecfdf5 !important; border-color: var(--v1) !important; }
  button.act-v2 { background: #0369a1 !important; color: #f0f9ff !important; border-color: var(--v2) !important; }
  button.act-v3 { background: #5b21b6 !important; color: #f5f3ff !important; border-color: var(--v3) !important; }
  button.act-v4 { background: #92400e !important; color: #fffbeb !important; border-color: var(--v4) !important; }
  button.tog-on { background: #16324f; border-color: #38bdf8; color: #e0f2fe; }
  button.tog-ghost { background: #3f1821; border-color: #fb7185; color: #ffe4e6; }

  .stage-wrap {
    flex: 1; position: relative; min-height: 0; display: flex;
  }
  #gl-canvas {
    position: absolute; inset: 0; width: 100%; height: 100%;
    display: block; z-index: 1; pointer-events: none;
  }

  /* Compare 4-Up Grid */
  #compare-grid {
    flex: 1; position: relative; z-index: 2;
    display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr;
    gap: 8px; padding: 8px; min-height: 0;
  }
  .tile {
    border: 1px solid var(--border); border-radius: 9px;
    display: flex; flex-direction: column; overflow: hidden;
    background: rgba(11, 18, 34, 0.25);
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.03);
  }
  .tile.tile-v1 { border-color: rgba(52, 211, 153, 0.55); }
  .tile.tile-v2 { border-color: rgba(56, 189, 248, 0.45); }
  .tile.tile-v3 { border-color: rgba(167, 139, 250, 0.45); }
  .tile.tile-v4 { border-color: rgba(251, 191, 36, 0.45); }
  .tile-head {
    background: rgba(13, 21, 38, 0.92);
    border-bottom: 1px solid var(--border);
    padding: 6px 10px;
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
  }
  .tile-title { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 700; }
  .pill {
    font-size: 9.5px; font-weight: 800; padding: 2px 6px; border-radius: 4px;
    letter-spacing: 0.4px; text-transform: uppercase;
  }
  .pill-v1 { background: rgba(52,211,153,0.18); color: var(--v1); border: 1px solid rgba(52,211,153,0.45); }
  .pill-v2 { background: rgba(56,189,248,0.16); color: var(--v2); border: 1px solid rgba(56,189,248,0.4); }
  .pill-v3 { background: rgba(167,139,250,0.18); color: var(--v3); border: 1px solid rgba(167,139,250,0.4); }
  .pill-v4 { background: rgba(251,191,36,0.16); color: var(--v4); border: 1px solid rgba(251,191,36,0.4); }
  .tile-slot {
    flex: 1; position: relative; min-height: 0; cursor: grab;
  }
  .tile-slot:active { cursor: grabbing; }
  .tile-overlay-chips {
    position: absolute; top: 7px; left: 8px; right: 8px;
    display: flex; justify-content: space-between; align-items: flex-start;
    pointer-events: none; gap: 6px;
  }
  .mini-hud {
    background: rgba(7, 12, 23, 0.84); border: 1px solid #26354f;
    border-radius: 5px; padding: 4px 7px; font-size: 10px; line-height: 1.35;
  }
  .tile-foot {
    background: rgba(13, 21, 38, 0.94);
    border-top: 1px solid var(--border);
    padding: 6px 10px;
    display: grid; grid-template-columns: repeat(4, auto) 1fr; gap: 10px; align-items: center;
    font-size: 10.5px;
  }
  .metric small { display: block; font-size: 8.5px; color: var(--muted); text-transform: uppercase; }
  .metric b { font-size: 11px; }
  .foot-note { color: #cbd5e1; font-size: 10px; text-align: right; line-height: 1.25; }

  /* Single Deep-Dive Layout */
  #single-view {
    flex: 1; position: relative; z-index: 2;
    display: none; min-height: 0;
  }
  #single-slot {
    flex: 1; position: relative; min-width: 0; cursor: grab;
  }
  #single-slot:active { cursor: grabbing; }
  aside.side-panel {
    width: 356px; background: rgba(13, 21, 38, 0.96);
    border-left: 1px solid var(--border);
    padding: 10px; overflow-y: auto; display: flex; flex-direction: column; gap: 9px;
    flex-shrink: 0;
  }
  .card {
    background: var(--card); border: 1px solid var(--border);
    border-radius: 8px; padding: 9px 10px;
  }
  .card h2 {
    font-size: 10px; text-transform: uppercase; letter-spacing: 0.75px;
    color: var(--muted); margin-bottom: 6px;
    display: flex; justify-content: space-between; align-items: center;
  }
  .kpi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .kpi {
    background: #0a1120; border: 1px solid #1e2d45;
    border-radius: 6px; padding: 6px 8px;
  }
  .kpi small { display: block; font-size: 9px; color: var(--muted); }
  .kpi b { font-size: 11.5px; }
  .pass-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
  .pass-btns button.pass-act { background: #0f766e; border-color: #2dd4bf; color: #fff; }
  .cam-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
  .slider-row { margin-top: 7px; }
  .slider-row label { display: flex; justify-content: space-between; font-size: 10.5px; color: #cbd5e1; margin-bottom: 3px; }
  .slider-row label span { color: #38bdf8; font-weight: 700; }
  input[type=range] { width: 100%; accent-color: #38bdf8; cursor: pointer; }
  .bullet-list { list-style: none; display: flex; flex-direction: column; gap: 5px; font-size: 10.5px; line-height: 1.42; }
  .bullet-list li {
    background: #0a1120; border-left: 3px solid #38bdf8;
    border-radius: 4px; padding: 5px 7px;
  }
  .bullet-list li.ok { border-left-color: var(--v1); }
  .bullet-list li.warn { border-left-color: var(--v4); }
  .bullet-list li.bad { border-left-color: var(--bad); }

  #single-hud-top {
    position: absolute; top: 10px; left: 10px; right: 10px;
    display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;
    pointer-events: none;
  }
  .hud-box {
    background: rgba(7, 12, 23, 0.88); backdrop-filter: blur(8px);
    border: 1px solid var(--border); border-radius: 8px;
    padding: 7px 10px; font-size: 10.5px; line-height: 1.4; max-width: 340px;
    pointer-events: auto;
  }
  .leg-row { display: flex; align-items: center; gap: 6px; font-size: 10px; line-height: 1.55; }
  .dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  #single-hud-bot {
    position: absolute; bottom: 10px; left: 10px;
    background: rgba(7, 12, 23, 0.86); border: 1px solid var(--border);
    border-radius: 6px; padding: 5px 9px; font-size: 10px; color: var(--muted);
    pointer-events: none;
  }
  .lbl3d {
    position: absolute; transform: translate(-50%, -100%);
    background: rgba(7, 12, 23, 0.90); border: 1px solid #334155;
    color: #f8fafc; font-size: 9.5px; font-weight: 700;
    padding: 2px 6px; border-radius: 4px; white-space: nowrap;
    pointer-events: none; box-shadow: 0 2px 8px rgba(0,0,0,0.45);
  }
  .lbl3d.v1 { border-color: rgba(52,211,153,0.7); color: #a7f3d0; }
  .lbl3d.v2 { border-color: rgba(56,189,248,0.7); color: #bae6fd; }
  .lbl3d.v3 { border-color: rgba(167,139,250,0.7); color: #ddd6fe; }
  .lbl3d.v4 { border-color: rgba(251,191,36,0.7); color: #fde68a; }
</style>
</head>
<body>
<header>
  <div class="brand">
    <span class="brand-badge"></span>
    <div>
      <h1>SH-WR1 V2 — Architecture Versions 3D Visualizer (MNC / High-Rise / Mall Standard)</h1>
      <p>Interactive comparison using real SH_WR1_V2_Hybrid.glb geometry • Dry Sweep (0.8L Hopper) vs. Dual Dry HEPA vs. Modular Pod vs. Split-Fleet</p>
    </div>
  </div>
  <div class="toolbar">
    <div class="seg">
      <button id="btn-mode-cmp" class="act-cmp" onclick="window.__visApi.setView('compare')">4-Up Compare</button>
      <button id="btn-mode-v1" onclick="window.__visApi.setView('v1')">V1: Washroom Lite ★</button>
      <button id="btn-mode-v2" onclick="window.__visApi.setView('v2')">V2: Full Hybrid</button>
      <button id="btn-mode-v3" onclick="window.__visApi.setView('v3')">V3: Modular Pod</button>
      <button id="btn-mode-v4" onclick="window.__visApi.setView('v4')">V4: Split-Fleet</button>
    </div>
    <button id="tog-xray" class="tog-on" onclick="window.__visApi.toggle('xray')">X-Ray Shell</button>
    <button id="tog-ghost" class="tog-ghost" onclick="window.__visApi.toggle('ghost')">Removed Diff</button>
    <button id="tog-flow" class="tog-on" onclick="window.__visApi.toggle('flow')">Cleaning Flow</button>
    <button id="tog-env" onclick="window.__visApi.toggle('env')">MNC Washroom</button>
    <button id="tog-sync" class="tog-on" onclick="window.__visApi.toggle('sync')">Sync Orbit</button>
    <button onclick="window.__visApi.setCamAll('iso')">Reset Cam</button>
  </div>
</header>

<div class="stage-wrap" id="stage-wrap">
  <canvas id="gl-canvas"></canvas>

  <!-- 4-UP COMPARE MODE -->
  <div id="compare-grid">
    <div class="tile tile-v1">
      <div class="tile-head">
        <div class="tile-title"><span class="pill pill-v1">V1 • Recommended</span> Washroom Lite (No Port HEPA Vac)</div>
        <button onclick="window.__visApi.setView('v1')">Inspect 3D →</button>
      </div>
      <div class="tile-slot" id="slot-v1">
        <div class="tile-overlay-chips">
          <div class="mini-hud"><b style="color:var(--v1)">1 Deck Does Both:</b> Dry Sweep (0.8L Hopper) → Wet Bone-Dry Squeegee</div>
          <div class="mini-hud" style="color:#fda4af">Red Ghost = Removed Dry HEPA</div>
        </div>
        <div id="lbls-v1"></div>
      </div>
      <div class="tile-foot">
        <div class="metric"><small>Dry Mass</small><b style="color:var(--v1)">~126.0 kg</b></div>
        <div class="metric"><small>Width (Door 600)</small><b>435–445 mm</b></div>
        <div class="metric"><small>Onboard BOM</small><b>₹7.97 L</b></div>
        <div class="metric"><small>Systems</small><b>Arm + Wet Deck</b></div>
        <div class="foot-note">Best MVP: zero HEPA clog risk, extra door space, dry + wet</div>
      </div>
    </div>

    <div class="tile tile-v2">
      <div class="tile-head">
        <div class="tile-title"><span class="pill pill-v2">V2 • Current CAD</span> Full Hybrid (Washroom + Carpet Corridor)</div>
        <button onclick="window.__visApi.setView('v2')">Inspect 3D →</button>
      </div>
      <div class="tile-slot" id="slot-v2">
        <div class="tile-overlay-chips">
          <div class="mini-hud"><b style="color:var(--v2)">Two Vacuums:</b> Port Dry (Domel 758 + H13) + Belly Wet (Domel 457)</div>
          <div class="mini-hud" style="color:#bae6fd">495 mm Corridor Shoe</div>
        </div>
        <div id="lbls-v2"></div>
      </div>
      <div class="tile-foot">
        <div class="metric"><small>Dry Mass</small><b style="color:var(--v2)">130.61 kg</b></div>
        <div class="metric"><small>Width (Door 600)</small><b>460 (495) mm</b></div>
        <div class="metric"><small>Onboard BOM</small><b>₹8.26 L</b></div>
        <div class="metric"><small>Systems</small><b>Arm + Wet + Dry</b></div>
        <div class="foot-note">Only if robot also vacuums carpeted office corridors</div>
      </div>
    </div>

    <div class="tile tile-v3">
      <div class="tile-head">
        <div class="tile-title"><span class="pill pill-v3">V3 • Scalable</span> Modular Pod (Washroom Core + Bolt-On Vac)</div>
        <button onclick="window.__visApi.setView('v3')">Inspect 3D →</button>
      </div>
      <div class="tile-slot" id="slot-v3">
        <div class="tile-overlay-chips">
          <div class="mini-hud"><b style="color:var(--v3)">Ship V1 Now → Add Pod Later:</b> 48V + CAN-FD Quick-Mount</div>
          <div class="mini-hud" style="color:#ddd6fe">Pod Shown Slid Out (+160 mm)</div>
        </div>
        <div id="lbls-v3"></div>
      </div>
      <div class="tile-foot">
        <div class="metric"><small>Dry Mass</small><b style="color:var(--v3)">126 → 130.6 kg</b></div>
        <div class="metric"><small>Width</small><b>445 → 460 mm</b></div>
        <div class="metric"><small>Onboard BOM</small><b>₹7.97 → 8.26 L</b></div>
        <div class="metric"><small>Upgrade</small><b>9-Part Bolt Pod</b></div>
        <div class="foot-note">Ship washroom core first; bolt on dry-vac pod later</div>
      </div>
    </div>

    <div class="tile tile-v4">
      <div class="tile-head">
        <div class="tile-title"><span class="pill pill-v4">V4 • Split-Fleet</span> 2 Separate Bots (Fixture Bot + Floor Bot)</div>
        <button onclick="window.__visApi.setView('v4')">Inspect 3D →</button>
      </div>
      <div class="tile-slot" id="slot-v4">
        <div class="tile-overlay-chips">
          <div class="mini-hud"><b style="color:var(--v4)">Left = Arm Only</b> &nbsp;|&nbsp; <b style="color:var(--wet)">Right = Floor Scrubber/Vac Only</b></div>
          <div class="mini-hud" style="color:#fde68a">2× Chassis, Batteries, LiDAR, Docks</div>
        </div>
        <div id="lbls-v4"></div>
      </div>
      <div class="tile-foot">
        <div class="metric"><small>Fleet Mass</small><b style="color:var(--v4)">2 Bots (~175 kg)</b></div>
        <div class="metric"><small>Width</small><b>~420 + 460 mm</b></div>
        <div class="metric"><small>CapEx / Zone</small><b>+40–55% Higher</b></div>
        <div class="metric"><small>Docks Needed</small><b>2 Stations</b></div>
        <div class="foot-note">Only for mega-malls (&gt;500 m²) needing wide-area floor speed</div>
      </div>
    </div>
  </div>

  <!-- SINGLE VERSION DEEP-DIVE MODE -->
  <div id="single-view">
    <div id="single-slot">
      <div id="lbls-single"></div>
      <div id="single-hud-top">
        <div class="hud-box" id="single-hud-desc"></div>
        <div class="hud-box">
          <div class="leg-row"><span class="dot" style="background:#f59e0b"></span>Dry Dust / Hair / Tissue → 0.8L Hopper</div>
          <div class="leg-row"><span class="dot" style="background:#2dd4bf"></span>Metered EO/HOCl Scrub → 410mm V-Squeegee</div>
          <div class="leg-row"><span class="dot" style="background:#60a5fa"></span>Dirty Recovery → 14L Tank (Bone-Dry Tile)</div>
          <div class="leg-row"><span class="dot" style="background:#38bdf8"></span>Port Dry Air (V2/V3/V4B) → Cyclone → H13 HEPA</div>
          <div class="leg-row"><span class="dot" style="background:#fb7185"></span>Translucent Red = Removed / Stripped Parts</div>
        </div>
      </div>
      <div id="single-hud-bot">LMB: Orbit &nbsp;•&nbsp; RMB: Pan &nbsp;•&nbsp; Scroll: Zoom &nbsp;•&nbsp; Toggle "MNC Washroom" to see wall-hung WC, urinal, vanity &amp; 600 mm door</div>
    </div>

    <aside class="side-panel">
      <div class="card">
        <h2 id="side-ver-title">Version Summary</h2>
        <div class="kpi-grid" id="side-kpis"></div>
      </div>

      <div class="card">
        <h2>MNC Washroom Cleaning Sequence</h2>
        <div class="pass-btns">
          <button id="p-all" class="pass-act" onclick="window.__visApi.setPass('auto')">Auto Cycle</button>
          <button id="p-dry" onclick="window.__visApi.setPass('dry_sweep')">1. Dry Sweep (Hopper)</button>
          <button id="p-arm" onclick="window.__visApi.setPass('arm_fix')">2. Wall-Hung Fixtures</button>
          <button id="p-wet" onclick="window.__visApi.setPass('wet_scrub')">3. Scrub + Bone-Dry</button>
        </div>
        <div id="pass-explain" style="margin-top:6px;font-size:10.5px;color:#cbd5e1;line-height:1.4"></div>
      </div>

      <div class="card">
        <h2>Interactive Geometry Controls</h2>
        <div class="cam-grid">
          <button onclick="window.__visApi.setCamAll('iso')">3/4 Iso</button>
          <button onclick="window.__visApi.setCamAll('port')">Port (+Y)</button>
          <button onclick="window.__visApi.setCamAll('starboard')">Arm (-Y)</button>
          <button onclick="window.__visApi.setCamAll('front')">Front</button>
          <button onclick="window.__visApi.setCamAll('top')">Top Plan</button>
          <button onclick="window.__visApi.setCamAll('bottom')">Underside</button>
        </div>
        <div class="slider-row">
          <label>Explode View <span id="val-explode">0%</span></label>
          <input id="sl-explode" type="range" min="0" max="100" value="0" oninput="window.__visApi.setExplode(this.value)"/>
        </div>
        <div class="slider-row" id="row-pod-slide">
          <label>V3 Modular Dry-Vac Pod Slide <span id="val-pod">160 mm</span></label>
          <input id="sl-pod" type="range" min="0" max="260" value="160" oninput="window.__visApi.setPodSlide(this.value)"/>
        </div>
      </div>

      <div class="card">
        <h2>What Changes &amp; Trade-Offs</h2>
        <ul class="bullet-list" id="side-bullets"></ul>
      </div>
    </aside>
  </div>
</div>

<script id="glb-b64" type="text/plain">__GLB_B64__</script>
<script id="manifest-json" type="application/json">__MANIFEST_JSON__</script>
<script id="src-three" type="text/plain">__THREE_SRC__</script>
<script id="src-bgu" type="text/plain">__BGU_SRC__</script>
<script id="src-gltf" type="text/plain">__GLTF_SRC__</script>
<script id="src-orbit" type="text/plain">__ORBIT_SRC__</script>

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

const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
  import(threeUrl), import(gltfUrl), import(orbitUrl)
]);

const MANIFEST = JSON.parse(document.getElementById('manifest-json').textContent);
const b64 = document.getElementById('glb-b64').textContent.trim();
const binStr = atob(b64);
const bytes = new Uint8Array(binStr.length);
for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

// REP-103 (mm: +X fwd, +Y port/left, +Z up) -> Three.js Y-up (m: x=X, y=Z, z=-Y)
const rep = (x, y, z) => new THREE.Vector3(x / 1000, z / 1000, -y / 1000);

// Part classification sets matching sh_wr1_v2_parts_manifest.json
const PORT_DRY_VAC_PARTS = new Set([
  'VAC_PortDropShoe_240mm',
  'VAC_DropShoeBrushRoll_40W',
  'VAC_SplashShutterGate',
  'VAC_DropShoeLiftActuator',
  'VAC_DryDustBin_3L',
  'VAC_CycloneSeparator',
  'VAC_H13_HEPA_Filter',
  'VAC_Domel758_DryBlower',
  'DUCT_PortDryVac_38mm',
  'Frame_MidDeck_PortDryShelf',
]);

const FLOOR_DECK_PARTS = new Set([
  'FLR_CylindricalRoller_320mm',
  'FLR_RollerSwingCradle',
  'FLR_RollerDriveMotor_200W',
  'FLR_DeckLiftActuator_25mm',
  'FLR_SprayBar_3Nozzle',
  'FLR_DebrisHopper_08L',
  'FLR_SS316_CombLip',
  'FLR_EdgeSweeper_Port',
  'FLR_EdgeSweeper_Starboard',
  'FLR_VSqueegeeWing_L',
  'FLR_VSqueegeeWing_R',
  'FLR_SqueegeeCarrierNeck',
  'FLR_Domel457_WetTurbine',
  'PIPE_WetSqueegeeRiser_32mm',
  'PIPE_CleanToSprayBar',
]);

const ARM_AND_TOOL_PARTS = new Set([
  'LFT_01_MastColumn', 'LFT_01_RailHGR15_A', 'LFT_01_RailHGR15_B',
  'LFT_01_BallScrew_SFU2005', 'LFT_01_TelescopicStage', 'LFT_01_CarriageBlock',
  'LFT_02_SlideBoom', 'LFT_02_DualRailSlide',
  'ARM_J1_Yaw_DMJ8009P', 'ARM_J2_Pitch_DMJ8009P', 'ARM_03_GasSpringAssist',
  'ARM_UpperArmLink_325mm', 'ARM_J3_Elbow_DMJ8009P', 'ARM_ForearmLink_157mm',
  'ARM_J4_Roll_DMJ4340P', 'ARM_WristTube_128mm', 'ARM_J5_Pitch_DMJ8009P',
  'ARM_J5_HybridHub_SEN01_TLS01', 'ARM_CAM02_GeminiE_Wrist',
  'ARM_UtilityClamp_2F_JawL', 'ARM_UtilityClamp_2F_JawR',
  'TOOL_SS316_DripBaffle', 'TOOL_VortexCup1_Commode', 'TOOL_01_CommodeBrush',
  'TOOL_VortexCup2_Urinal', 'TOOL_02_UrinalBrush', 'TOOL_CleanShuttleRail',
  'TOOL_03_BasinBrush', 'TOOL_04_WallTileBrush', 'TOOL_05_MirrorWiper',
  'WIRE_ArmDragChain_CAN_Fluid', 'PWR_IsoDCDC_48to24V_40A',
  'Frame_UpperPocketRoof_FrontS', 'Frame_AtticMastWall_Inner', 'Frame_AtticMastWall_Rear',
  'Frame_RoofColdPlate_FrontS', 'Shell_AtticHood_StarboardFront',
]);

const SHELL_NAMES = new Set([
  'Shell_PortServiceDoor_F', 'Shell_PortServiceDoor_R', 'Shell_RearServiceDoor',
  'Shell_FrontArmorPanel', 'Shell_StarboardRearFlank', 'Shell_AtticHood_Port',
  'Shell_AtticHood_StarboardRear', 'Shell_AtticHood_StarboardFront',
  'Shell_AtticHood_Rear', 'Shell_AtticHood_Front',
  'Frame_PocketBulkhead_Inner', 'Frame_PocketBulkhead_Rear',
  'Frame_UpperIP65Bulkhead_Main', 'Frame_UpperIP65Bulkhead_RearS',
]);

const DOCK_LAYER = 'V2_DOCKING_STATION_DCK02';

// Parse GLB once into reusable templates
const templates = [];
const loader = new GLTFLoader();
await new Promise((resolve, reject) => {
  loader.parse(bytes.buffer, '', (gltf) => {
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
      o.matrixWorld.decompose(wp, wq, ws);
      const baseName = o.name.replace(/_Mesh$/, '');
      const meta = MANIFEST[baseName] || { layer: 'V2_STRUCTURAL_CHASSIS', explode: [0, 0, 0], mass_kg: 0, spec: '' };
      if (meta.layer === DOCK_LAYER) return; // keep robot focus clean
      const origMat = Array.isArray(o.material) ? o.material[0].clone() : o.material.clone();
      templates.push({
        name: baseName,
        layer: meta.layer,
        geometry: o.geometry,
        origMat,
        origPos: wp,
        origQuat: wq,
        origScale: ws,
        explodeRep: meta.explode || [0, 0, 0],
      });
    });
    resolve();
  }, reject);
});

// Shared materials
const ghostRemovedMat = new THREE.MeshBasicMaterial({
  color: 0xfb7185, transparent: true, opacity: 0.10, depthWrite: false, wireframe: false,
});
const ghostEdgeMat = new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.36 });
const accentDryMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.3, emissive: 0x0369a1, emissiveIntensity: 0.28 });
const accentWetMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.35, metalness: 0.25, emissive: 0x0f766e, emissiveIntensity: 0.25 });
const accentArmMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.45, emissive: 0x78350f, emissiveIntensity: 0.2 });

const appState = {
  view: 'compare',
  xray: true,
  ghost: true,
  flow: true,
  env: false,
  sync: true,
  explode: 0,
  podSlideMm: 160,
  pass: 'auto',
};

const VERSION_META = {
  v1: {
    badge: 'V1 • RECOMMENDED MVP',
    color: '#34d399',
    title: 'Version 1: V2-Washroom Lite (No Port HEPA Vacuum)',
    summary: 'Built strictly for Grade-A MNC, skyscraper & mall washrooms. One cylindrical roller + 0.8L hopper sweeps dry dust, hair & paper towels first (Spray OFF), then low-moisture scrub + 410mm V-squeegee leaves floors bone-dry (no drain-dumping, no wet HEPA failure).',
    kpis: [
      ['Dry Mass', '~126.0 kg (-4.6 kg)'],
      ['Width / Door (600mm)', '435–445 mm (+77–85/side)'],
      ['Onboard BOM', '₹7,97,157 (-₹28.5k)'],
      ['Debris Bins', '1× 0.8L Hopper + 14L Tank'],
    ],
    bullets: [
      { cls: 'ok', text: '<b>Why it wins for MNCs & Malls:</b> Eliminates Domel 758, H13 HEPA, cyclone, 3.0L dust bin & splash shutter — zero mud-clog or wet-HEPA mold risk.' },
      { cls: 'ok', text: '<b>Handles both Dry & Wet:</b> Pass 1 (Spray OFF) sweeps dry grit/hair/tissue into 0.8L hopper; Pass 2 (Spray ON + V-Squeegee) leaves tile dry in seconds.' },
      { cls: 'ok', text: '<b>Cleaner packaging:</b> Frees ~7.5L on port side (+Y), allowing width to slim from 460 mm down toward 435–445 mm for tight stalls.' },
      { cls: 'warn', text: '<b>Trade-off:</b> Does NOT do dry carpeted office corridors outside the washroom.' },
    ],
    passNote: {
      auto: 'Auto sequence: Pass 1 Dry Sweep (0.8L hopper) → Pass 2 Wall-Hung Fixture Arm → Pass 3 Wet Scrub + Bone-Dry Squeegee.',
      dry_sweep: 'PASS 1 (Spray OFF, Wet Vac OFF): 1,350 RPM roller throws dry dust, hair & torn paper into 0.8L hopper. Safe over random sink splashes.',
      arm_fix: 'PASS 2 (Base Braked): 7-DOF arm cleans wall-hung WC, urinal, granite vanity & mirror using 5 segregated tools.',
      wet_scrub: 'PASS 3 (Spray ON @ 0.2 L/min + Domel 457): Low-moisture scrub + 410mm V-squeegee vacuums floor bone-dry into 14L tank.',
    },
  },
  v2: {
    badge: 'V2 • CURRENT CAD BASELINE',
    color: '#38bdf8',
    title: 'Version 2: V2-Full Hybrid (Washroom + Carpet Corridor)',
    summary: 'Full 160-part SH_WR1_V2_Hybrid assembly uniting 7-DOF arm + belly cylindrical scrubber + side-mounted port dry HEPA vacuum (240mm drop shoe swinging out to 495mm for corridor edges).',
    kpis: [
      ['Dry / Peak Mass', '130.61 kg / 161.64 kg'],
      ['Width (Stowed / Deployed)', '460 mm / 495 mm'],
      ['Onboard / Total BOM', '₹8.26 L / ₹8.79 L'],
      ['Dual Peak Draw', '1,021 W (1.60 h both)'],
    ],
    bullets: [
      { cls: 'ok', text: '<b>True 3-in-1 Machine:</b> Cleans restrooms AND dry carpeted office corridors / mall baseboards using separate Domel 758 (dry) and Domel 457 (wet) paths.' },
      { cls: 'warn', text: '<b>Tight Internal Clearances:</b> 11 mm cyclone-to-dirty-tank, 12 mm drop-shoe-to-wheel, and 8.8 mm rear-squeegee-to-castor margins.' },
      { cls: 'warn', text: '<b>Higher Maintenance:</b> Two debris containers (0.8L hopper + 3.0L bin) + H13 HEPA filter + 3s wet-to-carpet purge interlock.' },
      { cls: 'bad', text: '<b>Splash Gate Dependency:</b> Port shoe shutter must seal reliably during wet scrubbing so washroom mist never wets the HEPA.' },
    ],
    passNote: {
      auto: 'Sequential modes: Dry Vac (471W) → Fixture Arm (221W) → Wet Scrub + Squeegee (661W). Simultaneous floor modes capped at 1,021W.',
      dry_sweep: 'CORRIDOR / PRE-VAC: 240mm port shoe swings +35 mm (495 mm total); Domel 758 pulls 24 L/s through 38mm duct → cyclone → H13 HEPA.',
      arm_fix: 'FIXTURE ARM: Port dry shoe retracted flush behind splash gate; base braked stationary during 5-tool wall-hung WC/vanity cleaning.',
      wet_scrub: 'WET WASHROOM SCRUB: Splash gate closed; Ø100×320 roller + 410mm V-squeegee + Domel 457 (18 L/s) recover water bone-dry.',
    },
  },
  v3: {
    badge: 'V3 • RECOMMENDED ROADMAP',
    color: '#a78bfa',
    title: 'Version 3: V2-Modular Pod (Washroom Core + Bolt-On Vac)',
    summary: 'Best strategic approach: build and ship Version 1 (Washroom Lite) first with pre-wired 48V + CAN-FD blind-mate bulkhead on the port flank so the 9-part Dry-Vac Pod bolts on later for corridor clients.',
    kpis: [
      ['Core / With Pod Mass', '126.0 kg → 130.6 kg'],
      ['Core / With Pod Width', '445 mm → 460 mm'],
      ['Core / With Pod BOM', '₹7.97 L → ₹8.26 L'],
      ['Pod Interface', '48V + CAN-FD + 4-Bolt'],
    ],
    bullets: [
      { cls: 'ok', text: '<b>De-Risks Prototype 1:</b> You validate washroom floor + arm reliability first without debugging the 38mm duct / cyclone / HEPA tower on day one.' },
      { cls: 'ok', text: '<b>Zero Frame Redesign Later:</b> Slide the pod into the port bay (use the slider below!) when an MNC client pays for carpet corridor vacuuming.' },
      { cls: 'ok', text: '<b>Flexible Port Bay:</b> Without the dry-vac pod, the port side carries a flush fairing (or extra clean water capacity).' },
      { cls: 'warn', text: '<b>Engineering Discipline Needed:</b> Keep the port structural rail & wiring harness pre-allocated for the optional 48V Domel 758 plug.' },
    ],
    passNote: {
      auto: 'Use the "Pod Slide" slider below to see how the 9-part Dry-Vac Pod detaches cleanly from the Washroom Core.',
      dry_sweep: 'WITH POD ATTACHED: Operates like V2 for carpet corridors. WITHOUT POD: Uses 0.8L cylindrical hopper for washroom dry waste.',
      arm_fix: 'CORE INVARIANT: Starboard 7-DOF arm, 5-tool bay & fluid tanks are 100% identical whether the port dry-vac pod is installed or not.',
      wet_scrub: 'WET RECOVERY: Domel 457 + 410mm V-squeegee sit inside the permanent core chassis, independent of the modular pod.',
    },
  },
  v4: {
    badge: 'V4 • MEGA-MALL ALTERNATIVE',
    color: '#fbbf24',
    title: 'Version 4: Split-Fleet (2 Dedicated Bots)',
    summary: 'Splits the hybrid machine into two simpler robots: Bot A (Arm-Only Fixture Bot, no floor scrub/vac deck) and Bot B (Dedicated Floor Scrubber/Vac, no arm/lift/5-tool bay).',
    kpis: [
      ['Fleet Composition', 'Bot A (Arm) + Bot B (Floor)'],
      ['Total Hardware Cost', '+40–55% Higher CapEx'],
      ['Floor Speed (Bot B)', 'Faster on >500 m² Halls'],
      ['Service Docks Needed', '2× DCK-02 Closet Stations'],
    ],
    bullets: [
      { cls: 'ok', text: '<b>Simpler Individual Machines:</b> Bot A has zero floor-deck plumbing; Bot B drops ~25 kg of arm/lift/tool hardware and can carry larger tanks.' },
      { cls: 'bad', text: '<b>Double Fixed Overhead:</b> Pays twice for chassis, 48V battery, Jetson Orin, dual S2L LiDARs, elevator integration, and janitor-closet docks.' },
      { cls: 'bad', text: '<b>Crowds Small Washrooms:</b> Two robots coordinating entry/exit in a tight MNC restroom stall bay creates scheduling deadlocks.' },
      { cls: 'warn', text: '<b>When to consider:</b> Only large airports or multi-level mega-malls with vast >500 m² stone concourses.' },
    ],
    passNote: {
      auto: 'Left = Bot A (Arm + 5 Tools only); Right = Bot B (Floor Scrubber + Dry Vac only). Both require separate navigation & docks.',
      dry_sweep: 'BOT B ONLY: Floor bot sweeps/vacuums dry debris across washrooms & concourses while Bot A waits or works another stall.',
      arm_fix: 'BOT A ONLY: Narrow arm bot handles wall-hung WCs, urinals & mirrors without hauling floor roller mass.',
      wet_scrub: 'BOT B ONLY: Low-profile scrubber (no tall arm mast) scrubs & squeegee-dries open tile floors.',
    },
  },
};

const FLOOR_BOT_UPPER_DROP = new Set([
  'Frame_AtticPost_FL', 'Frame_AtticPost_FR', 'Frame_AtticPost_RL', 'Frame_AtticPost_RR',
  'Frame_RoofColdPlate_Main', 'Frame_RoofColdPlate_RearS', 'Frame_RoofColdPlate_FrontS',
  'Shell_AtticHood_Port', 'Shell_AtticHood_StarboardRear', 'Shell_AtticHood_StarboardFront',
  'Shell_AtticHood_Rear', 'Shell_AtticHood_Front',
  'SAF_EStopBracket_L', 'SAF_EStopBracket_R', 'SAF_EStop_L', 'SAF_EStop_R',
  'Frame_UpperIP65Bulkhead_Main', 'Frame_UpperIP65Bulkhead_RearS',
]);

const FLOOR_BOT_DROP_TO_DECK = new Set([
  'CMP_PIB1_CarrierPCB', 'CMP_JetsonOrinNano_8GB', 'CMP_OrinHeatsink',
  'SEN_HeadVisorPod', 'SEN_CAM01_Gemini335', 'SEN_mmWave_HLK_LD2410B', 'SEN_EXC08_DPDP_LED',
  'PWR_SafetyRelay_G7SA_STO',
]);

// Build a customized 3D assembly group from GLB templates
function buildAssembly(version, opts = {}) {
  const root = new THREE.Group();
  const partEntries = [];
  const podGroup = new THREE.Group();
  root.add(podGroup);

  const botOffset = new THREE.Vector3(opts.xOffset || 0, opts.yOffset || 0, opts.zOffset || 0);

  templates.forEach((t) => {
    const isDryVac = PORT_DRY_VAC_PARTS.has(t.name);
    const isFloor = FLOOR_DECK_PARTS.has(t.name);
    const isArm = ARM_AND_TOOL_PARTS.has(t.name);
    const isShell = SHELL_NAMES.has(t.name);

    let mode = 'keep'; // 'keep' | 'removed' | 'pod'
    let extraDropY = 0;
    if (version === 'v1') {
      if (isDryVac) mode = 'removed';
    } else if (version === 'v3') {
      if (isDryVac) mode = 'pod';
    } else if (version === 'v4_arm') {
      if (isFloor || isDryVac) mode = 'removed';
    } else if (version === 'v4_floor') {
      if (isArm || FLOOR_BOT_UPPER_DROP.has(t.name)) mode = 'removed';
      else if (FLOOR_BOT_DROP_TO_DECK.has(t.name)) extraDropY = -0.23; // compact 765mm floor bot
    }

    // Material styling
    let mat = t.origMat.clone();
    if (mode === 'keep' || mode === 'pod') {
      if (isDryVac) mat = accentDryMat.clone();
      else if (isFloor) mat = accentWetMat.clone();
      else if (t.name.startsWith('ARM_') || t.name.startsWith('TOOL_0')) mat = accentArmMat.clone();
    } else {
      mat = ghostRemovedMat.clone();
    }

    const mesh = new THREE.Mesh(t.geometry, mat);
    mesh.position.copy(t.origPos).add(botOffset);
    mesh.position.y += extraDropY;
    mesh.quaternion.copy(t.origQuat);
    mesh.scale.copy(t.origScale);

    const edgeColor = mode === 'removed' ? 0xf43f5e : (isShell ? 0x334155 : 0x0f172a);
    const edgeMat = mode === 'removed'
      ? ghostEdgeMat.clone()
      : new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: isShell ? 0.35 : 0.25 });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(t.geometry, 32), edgeMat);
    mesh.add(edges);

    if (mode === 'pod') podGroup.add(mesh);
    else root.add(mesh);

    partEntries.push({
      name: t.name,
      layer: t.layer,
      mesh,
      edges,
      mode,
      isShell,
      isDryVac,
      isFloor,
      isArm,
      basePos: mesh.position.clone(),
      origMat: mat.clone(),
      explodeVec: rep(t.explodeRep[0], t.explodeRep[1], t.explodeRep[2]),
    });
  });

  return { root, podGroup, partEntries };
}

// Create visual floor lines, 600mm doorway, and animated pass flows
function createContextLayer(version) {
  const g = new THREE.Group();
  const grid = new THREE.GridHelper(2.2, 22, 0x26354f, 0x111c30);
  g.add(grid);

  const mkDashedZ = (z, color, xHalf = 0.50) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-xHalf, 0.003, z),
      new THREE.Vector3(xHalf, 0.003, z),
    ]);
    const ln = new THREE.Line(geo, new THREE.LineDashedMaterial({ color, dashSize: 0.035, gapSize: 0.018, transparent: true, opacity: 0.78 }));
    ln.computeLineDistances();
    return ln;
  };

  if (version !== 'v4') {
    // 600 mm doorway edges (Y = ±300 mm -> z = ±0.300)
    g.add(mkDashedZ(0.300, 0x64748b));
    g.add(mkDashedZ(-0.300, 0x64748b));
    // Forward arrow (+X)
    g.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.35, 0.01, 0), 0.14, 0xfacc15, 0.035, 0.022));
  }

  if (version === 'v1') {
    // Show slimmed ~435 mm envelope (Y = -230..+205 mm) in bright green!
    const slimGeo = new THREE.BoxGeometry(0.660, 1.050, 0.435);
    const slimBox = new THREE.LineSegments(new THREE.EdgesGeometry(slimGeo), new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8 }));
    slimBox.position.set(0, 0.525, 0.0125);
    g.add(slimBox);
    g.add(mkDashedZ(-0.205, 0x34d399)); // Slim port edge
  } else if (version === 'v2') {
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.660, 1.050, 0.460)), new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 }));
    box.position.set(0, 0.525, 0);
    g.add(box);
    g.add(mkDashedZ(-0.265, 0xfbbf24)); // 495mm deployed shoe edge
  } else if (version === 'v3') {
    // Interface connector plane at Y = +135 mm (z = -0.135) + alignment pins
    const ifaceGeo = new THREE.PlaneGeometry(0.48, 0.62);
    const iface = new THREE.Mesh(ifaceGeo, new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }));
    iface.position.set(-0.04, 0.40, -0.135);
    const ifaceEdge = new THREE.LineSegments(new THREE.EdgesGeometry(ifaceGeo), new THREE.LineBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.85 }));
    ifaceEdge.position.copy(iface.position);
    g.add(iface, ifaceEdge);
    // 4 quick-slide guide rails spanning Y = +135..+390 mm (z = -0.135..-0.390)
    const railMat = new THREE.LineBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.75 });
    [[-0.22, 0.18], [0.16, 0.18], [-0.22, 0.62], [0.16, 0.62]].forEach(([rx, ry]) => {
      const rg = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(rx, ry, -0.135),
        new THREE.Vector3(rx, ry, -0.390),
      ]);
      g.add(new THREE.Line(rg, railMat));
    });
  } else if (version === 'v4') {
    // Show 2 robot footprint boxes side-by-side in Z: Bot A at z=+0.42, Bot B at z=-0.42
    const bA = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.660, 1.050, 0.420)), new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.70 }));
    bA.position.set(0, 0.525, 0.42);
    const bB = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.660, 0.800, 0.460)), new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.70 }));
    bB.position.set(0, 0.400, -0.42);
    g.add(bA, bB);
    g.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.35, 0.01, 0.42), 0.13, 0xfbbf24, 0.03, 0.02));
    g.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.35, 0.01, -0.42), 0.13, 0x2dd4bf, 0.03, 0.02));
  }

  return g;
}

// Create animated cleaning flow curves + particles for each version
function createFlowLayer(version) {
  const group = new THREE.Group();
  const particles = [];

  const addStream = (ptsRep, color, count, speed, zShift = 0, radius = 0.0085) => {
    const pts = ptsRep.map(([x, y, z]) => new THREE.Vector3(x / 1000, z / 1000, -y / 1000 + zShift));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 28, radius * 0.45, 8, false),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42 })
    );
    group.add(tube);
    const dotGeo = new THREE.SphereGeometry(radius, 10, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(dotGeo, dotMat);
      group.add(m);
      particles.push({ mesh: m, curve, t: i / count, speed, kind: color });
    }
  };

  if (version === 'v1' || version === 'v2' || version === 'v3') {
    // Dry dust/hair/paper sweep into 0.8L hopper (Amber)
    addStream([[280, -30, 12], [175, -20, 22], [115, -20, 52], [45, -20, 58]], 0xf59e0b, 6, 0.52, 0, 0.008);
    // Wet spray down to tile (Teal)
    addStream([[178, -20, 72], [160, -20, 32], [135, -20, 8]], 0x2dd4bf, 4, 0.70, 0, 0.006);
    // Wet slurry recovery: V-squeegee -> 32mm riser -> 14L tank -> Domel 457 exhaust (Blue)
    addStream([[-295, 25, 14], [-280, 48, 85], [-210, 58, 350], [-155, 55, 620], [-95, 25, 705], [-95, 25, 820]], 0x60a5fa, 8, 0.36, 0, 0.0085);
  }

  if (version === 'v2' || version === 'v3') {
    // Port dry vac: 240mm drop shoe -> 38mm duct -> 3L bin -> cyclone -> HEPA -> Domel 758 (Cyan)
    addStream([[155, 190, 16], [45, 185, 65], [-60, 180, 260], [-170, 172, 340], [-190, 172, 480], [-190, 172, 600], [-190, 172, 700], [-190, 172, 810]], 0x38bdf8, 9, 0.38, 0, 0.0085);
  }

  if (version === 'v4') {
    // Bot B (Floor bot at z = -0.42): wet + dry streams
    addStream([[280, -30, 12], [120, -20, 50], [45, -20, 58]], 0xf59e0b, 5, 0.52, -0.42, 0.008);
    addStream([[-295, 25, 14], [-210, 58, 350], [-95, 25, 705]], 0x60a5fa, 6, 0.36, -0.42, 0.008);
    addStream([[155, 190, 16], [-60, 180, 260], [-190, 172, 690]], 0x38bdf8, 6, 0.38, -0.42, 0.008);
  }

  return { group, particles };
}

// Create clean MNC / Skyscraper / Mall Washroom context (wall-hung fixtures + 600mm doorway)
function createMncWashroomProps() {
  const g = new THREE.Group();
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.05 });
  const granite = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.2 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.08, metalness: 0.9, transparent: true, opacity: 0.55 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.5 });

  // Wall-hung WC on starboard side (X=+0.65, Y=-0.72 -> z=+0.72, suspended 140mm above floor!)
  const wcWall = new THREE.Mesh(new THREE.BoxGeometry(0.60, 1.30, 0.04), wallMat);
  wcWall.position.set(0.65, 0.65, 0.92);
  const wcBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.28, 20), porcelain);
  wcBowl.position.set(0.65, 0.30, 0.66);
  const wcRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 10, 24), porcelain);
  wcRim.rotation.x = Math.PI / 2;
  wcRim.position.set(0.65, 0.44, 0.66);
  g.add(wcWall, wcBowl, wcRim);

  // Wall-hung Urinal (X=-0.10, z=+0.86)
  const urWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.30, 0.04), wallMat);
  urWall.position.set(-0.08, 0.65, 0.92);
  const urBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.24), porcelain);
  urBody.position.set(-0.08, 0.72, 0.78);
  g.add(urWall, urBody);

  // Granite Vanity Counter + Basin + Full Mirror (X=-0.72, z=+0.78)
  const vanTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.46), granite);
  vanTop.position.set(-0.74, 0.84, 0.70);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.12, 20), porcelain);
  basin.position.set(-0.74, 0.86, 0.68);
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.78, 0.02), mirrorMat);
  mirror.position.set(-0.74, 1.35, 0.90);
  g.add(vanTop, basin, mirror);

  // 600 mm Zero-Threshold Entrance Frame ahead (X=+0.95, Y=±0.30)
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.40, 0.04), doorFrameMat);
  postL.position.set(0.95, 0.70, -0.32);
  const postR = postL.clone();
  postR.position.set(0.95, 0.70, 0.32);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.68), doorFrameMat);
  lintel.position.set(0.95, 1.40, 0);
  g.add(postL, postR, lintel);

  return g;
}

// Build 4 scenes (V1, V2, V3, V4)
const scenes = {};
const LABELS = {
  v1: [
    { pos: [-0.26, 0.72, -0.24], text: 'Port Dry-Vac Removed (Space Freed)', cls: 'v1' },
    { pos: [0.34, 0.14, 0.04], text: '0.8L Dry Hopper (Sweeps Dust/Tissue)', cls: 'v1' },
    { pos: [-0.36, 0.10, -0.04], text: '410mm V-Squeegee → Bone-Dry', cls: 'v1' },
    { pos: [0.22, 0.94, 0.24], text: '7-DOF Arm + 5 Tools', cls: 'v1', singleOnly: true },
  ],
  v2: [
    { pos: [-0.24, 0.84, -0.24], text: 'Domel 758 + H13 HEPA + Cyclone', cls: 'v2' },
    { pos: [0.26, 0.10, -0.28], text: '240mm Port Dry Shoe (495mm)', cls: 'v2' },
    { pos: [0.16, 0.64, 0.16], text: 'Domel 457 Wet Turbine', cls: 'v2' },
    { pos: [0.22, 0.42, 0.24], text: '7-DOF Arm + 5 Tools', cls: 'v2', singleOnly: true },
  ],
  v3: [
    { pos: [-0.22, 0.84, -0.40], text: 'Bolt-On Dry-Vac Pod (0–260mm)', cls: 'v3' },
    { pos: [-0.06, 0.62, -0.15], text: '48V + CAN-FD Interface', cls: 'v3' },
    { pos: [0.26, 0.12, 0.05], text: 'Permanent Wet/Sweep Core', cls: 'v3' },
  ],
  v4: [
    { pos: [0.0, 0.96, 0.42], text: 'BOT A: Fixture Arm Only (No Floor Deck)', cls: 'v4' },
    { pos: [0.0, 0.80, -0.42], text: 'BOT B: Floor Scrubber/Vac Only (No Arm)', cls: 'v4' },
  ],
};

function createVersionScene(ver) {
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.55);
  key.position.set(2.0, 3.0, -2.0);
  sc.add(key);
  const rim = new THREE.DirectionalLight(0x38bdf8, 0.75);
  rim.position.set(-2.0, 1.8, 2.0);
  sc.add(rim);

  const ctx = createContextLayer(ver);
  sc.add(ctx);

  const flowObj = createFlowLayer(ver);
  sc.add(flowObj.group);

  const mncProps = createMncWashroomProps();
  mncProps.visible = false;
  sc.add(mncProps);

  let assemblies = [];
  if (ver === 'v4') {
    const botA = buildAssembly('v4_arm', { xOffset: 0, zOffset: 0.42 });
    const botB = buildAssembly('v4_floor', { xOffset: 0, zOffset: -0.42 });
    sc.add(botA.root, botB.root);
    assemblies = [botA, botB];
  } else {
    const asm = buildAssembly(ver);
    sc.add(asm.root);
    assemblies = [asm];
  }

  return { sc, ctx, flowObj, mncProps, assemblies };
}

['v1', 'v2', 'v3', 'v4'].forEach((v) => { scenes[v] = createVersionScene(v); });

// Setup WebGLRenderer over shared canvas
const canvas = document.getElementById('gl-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const stageWrap = document.getElementById('stage-wrap');
function resizeRenderer() {
  const w = stageWrap.clientWidth;
  const h = stageWrap.clientHeight;
  renderer.setSize(w, h, false);
}
resizeRenderer();

// Cameras & OrbitControls for the 4 compare slots + 1 single slot
const camRig = {};
let syncing = false;

function mkRig(el, initPos, initTarget) {
  const cam = new THREE.PerspectiveCamera(40, 1, 0.02, 30);
  cam.position.copy(initPos);
  const ctrl = new OrbitControls(cam, el);
  ctrl.enableDamping = true;
  ctrl.dampingFactor = 0.08;
  ctrl.target.copy(initTarget);
  ctrl.update();
  return { el, cam, ctrl };
}

const DEF_POS = new THREE.Vector3(1.06, 0.78, -1.18);
const DEF_TGT = new THREE.Vector3(-0.02, 0.46, 0.0);
const V4_POS = new THREE.Vector3(1.98, 1.16, -0.92);

camRig.v1 = mkRig(document.getElementById('slot-v1'), DEF_POS, DEF_TGT);
camRig.v2 = mkRig(document.getElementById('slot-v2'), DEF_POS, DEF_TGT);
camRig.v3 = mkRig(document.getElementById('slot-v3'), new THREE.Vector3(1.10, 0.82, -1.32), new THREE.Vector3(-0.02, 0.46, -0.06));
camRig.v4 = mkRig(document.getElementById('slot-v4'), V4_POS, new THREE.Vector3(0, 0.50, 0));
camRig.single = mkRig(document.getElementById('single-slot'), new THREE.Vector3(1.32, 0.94, -1.52), DEF_TGT);

// Synchronized camera orbiting across compare slots
['v1', 'v2', 'v3', 'v4'].forEach((srcKey) => {
  camRig[srcKey].ctrl.addEventListener('change', () => {
    if (!appState.sync || syncing || appState.view !== 'compare') return;
    syncing = true;
    const src = camRig[srcKey];
    const offset = src.cam.position.clone().sub(src.ctrl.target);
    ['v1', 'v2', 'v3', 'v4'].forEach((dstKey) => {
      if (dstKey === srcKey) return;
      const dst = camRig[dstKey];
      const scale = dstKey === 'v4' && srcKey !== 'v4' ? 1.25 : (srcKey === 'v4' && dstKey !== 'v4' ? 0.8 : 1.0);
      dst.cam.position.copy(dst.ctrl.target).addScaledVector(offset, scale);
      dst.cam.updateProjectionMatrix();
    });
    syncing = false;
  });
});

// Floating label elements
const labelEls = {};
['v1', 'v2', 'v3', 'v4'].forEach((v) => {
  const holder = document.getElementById(`lbls-${v}`);
  labelEls[v] = LABELS[v].filter((item) => !item.singleOnly).map((item) => {
    const el = document.createElement('div');
    el.className = `lbl3d ${item.cls}`;
    el.textContent = item.text;
    holder.appendChild(el);
    return { el, pos: new THREE.Vector3(...item.pos) };
  });
});
const singleLblHolder = document.getElementById('lbls-single');

function rebuildSingleLabels(ver) {
  singleLblHolder.innerHTML = '';
  labelEls.single = LABELS[ver].map((item) => {
    const el = document.createElement('div');
    el.className = `lbl3d ${item.cls}`;
    el.textContent = item.text;
    singleLblHolder.appendChild(el);
    return { el, pos: new THREE.Vector3(...item.pos) };
  });
}
rebuildSingleLabels('v1');

// Apply visual state (X-Ray, Ghost Removed Diff, Pod Slide, Explode, MNC Props, Flow)
function applySceneVisuals() {
  Object.entries(scenes).forEach(([ver, scObj]) => {
    scObj.flowObj.group.visible = appState.flow;
    scObj.mncProps.visible = appState.env && appState.view === ver;

    scObj.assemblies.forEach((asm) => {
      // V3 pod slide along +Y_rep (= -Z_three)
      if (ver === 'v3') {
        const slideM = (appState.podSlideMm / 1000);
        asm.podGroup.position.set(0, 0, -slideM);
      }

      asm.partEntries.forEach((p) => {
        if (p.mode === 'removed') {
          p.mesh.visible = appState.ghost;
          p.edges.visible = appState.ghost;
          return;
        }
        p.mesh.visible = true;
        // X-Ray translucent shell/panels
        if (p.isShell && appState.xray) {
          p.mesh.material.transparent = true;
          p.mesh.material.opacity = 0.14;
          p.mesh.material.depthWrite = false;
          p.edges.material.opacity = 0.28;
        } else {
          p.mesh.material.transparent = p.origMat.transparent;
          p.mesh.material.opacity = p.origMat.opacity;
          p.mesh.material.depthWrite = true;
          p.edges.material.opacity = 0.24;
        }

        // Explode offset
        const ex = appState.explode / 100;
        p.mesh.position.copy(p.basePos).addScaledVector(p.explodeVec, ex);
      });
    });
  });

  // Update button states
  document.getElementById('tog-xray').className = appState.xray ? 'tog-on' : '';
  document.getElementById('tog-ghost').className = appState.ghost ? 'tog-ghost' : '';
  document.getElementById('tog-flow').className = appState.flow ? 'tog-on' : '';
  document.getElementById('tog-env').className = appState.env ? 'tog-on' : '';
  document.getElementById('tog-sync').className = appState.sync ? 'tog-on' : '';
}

function updateSingleSidebar() {
  const v = appState.view === 'compare' ? 'v1' : appState.view;
  const meta = VERSION_META[v];
  document.getElementById('single-hud-desc').innerHTML =
    `<div style="font-weight:800;color:${meta.color};margin-bottom:3px">${meta.badge} — ${meta.title}</div>` +
    `<div style="color:#cbd5e1">${meta.summary}</div>`;
  document.getElementById('side-ver-title').textContent = meta.badge;
  document.getElementById('side-kpis').innerHTML = meta.kpis
    .map(([k, val]) => `<div class="kpi"><small>${k}</small><b style="color:${meta.color}">${val}</b></div>`)
    .join('');
  document.getElementById('side-bullets').innerHTML = meta.bullets
    .map((b) => `<li class="${b.cls}">${b.text}</li>`)
    .join('');
  document.getElementById('row-pod-slide').style.display = v === 'v3' ? 'block' : 'none';
  document.getElementById('pass-explain').textContent = meta.passNote[appState.pass] || meta.passNote.auto;

  ['auto', 'dry_sweep', 'arm_fix', 'wet_scrub'].forEach((pk) => {
    const mapId = { auto: 'p-all', dry_sweep: 'p-dry', arm_fix: 'p-arm', wet_scrub: 'p-wet' };
    document.getElementById(mapId[pk]).className = appState.pass === pk ? 'pass-act' : '';
  });
}

function setHeaderActiveButtons() {
  const v = appState.view;
  document.getElementById('btn-mode-cmp').className = v === 'compare' ? 'act-cmp' : '';
  document.getElementById('btn-mode-v1').className = v === 'v1' ? 'act-v1' : '';
  document.getElementById('btn-mode-v2').className = v === 'v2' ? 'act-v2' : '';
  document.getElementById('btn-mode-v3').className = v === 'v3' ? 'act-v3' : '';
  document.getElementById('btn-mode-v4').className = v === 'v4' ? 'act-v4' : '';
}

const tmpV = new THREE.Vector3();
function projectLabels(list, cam, el) {
  if (!list) return;
  const rect = el.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;
  list.forEach((lbl) => {
    tmpV.copy(lbl.pos).project(cam);
    if (tmpV.z > 1 || tmpV.z < -1) {
      lbl.el.style.display = 'none';
      return;
    }
    const x = (tmpV.x * 0.5 + 0.5) * rect.width;
    const y = (-tmpV.y * 0.5 + 0.5) * rect.height;
    if (x < 10 || x > rect.width - 10 || y < 18 || y > rect.height - 6) {
      lbl.el.style.display = 'none';
      return;
    }
    lbl.el.style.display = 'block';
    lbl.el.style.left = `${x}px`;
    lbl.el.style.top = `${y}px`;
  });
}

function renderViewport(rig, scObj) {
  const canvasRect = canvas.getBoundingClientRect();
  const rect = rig.el.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return;
  const left = rect.left - canvasRect.left;
  const bottom = canvasRect.bottom - rect.bottom;
  rig.cam.aspect = rect.width / rect.height;
  rig.cam.updateProjectionMatrix();
  rig.ctrl.update();
  renderer.setViewport(left, bottom, rect.width, rect.height);
  renderer.setScissor(left, bottom, rect.width, rect.height);
  renderer.clearDepth();
  renderer.render(scObj.sc, rig.cam);
}

window.__visApi = {
  setView(v) {
    appState.view = v;
    const isCmp = v === 'compare';
    document.getElementById('compare-grid').style.display = isCmp ? 'grid' : 'none';
    document.getElementById('single-view').style.display = isCmp ? 'none' : 'flex';
    if (!isCmp) {
      rebuildSingleLabels(v);
      updateSingleSidebar();
      if (v === 'v4') {
        camRig.single.cam.position.set(2.15, 1.24, -1.12);
        camRig.single.ctrl.target.set(0, 0.52, -0.08);
      } else {
        camRig.single.cam.position.set(1.32, 0.94, -1.52);
        camRig.single.ctrl.target.set(-0.02, 0.44, 0);
      }
      camRig.single.ctrl.update();
    }
    setHeaderActiveButtons();
    applySceneVisuals();
    resizeRenderer();
  },
  toggle(key) {
    appState[key] = !appState[key];
    applySceneVisuals();
  },
  setExplode(val) {
    appState.explode = Number(val);
    document.getElementById('val-explode').textContent = `${appState.explode}%`;
    applySceneVisuals();
  },
  setPodSlide(val) {
    appState.podSlideMm = Number(val);
    document.getElementById('val-pod').textContent = `${appState.podSlideMm} mm`;
    applySceneVisuals();
  },
  setPass(p) {
    appState.pass = p;
    if (p === 'arm_fix' && !appState.env) appState.env = true;
    applySceneVisuals();
    updateSingleSidebar();
  },
  setCamAll(preset) {
    const presets = {
      iso: [[1.22, 0.90, -1.42], [-0.02, 0.44, 0]],
      port: [[0.0, 0.52, -1.78], [0, 0.42, 0]],
      starboard: [[0.0, 0.52, 1.78], [0, 0.42, 0]],
      front: [[1.78, 0.54, 0.0], [0, 0.42, 0]],
      top: [[0.01, 2.05, -0.01], [0, 0.40, 0]],
      bottom: [[0.10, -1.65, -0.45], [0, 0.12, 0]],
    };
    const [pos, tgt] = presets[preset] || presets.iso;
    Object.entries(camRig).forEach(([k, r]) => {
      const mult = k === 'v4' || (k === 'single' && appState.view === 'v4') ? 1.32 : 1.0;
      r.cam.position.set(pos[0] * mult, pos[1] * mult, pos[2] * mult);
      r.ctrl.target.set(tgt[0], tgt[1], tgt[2]);
      r.ctrl.update();
    });
  },
  getState() {
    return { ...appState, templatesCount: templates.length };
  },
};

window.addEventListener('resize', resizeRenderer);
applySceneVisuals();
updateSingleSidebar();
setHeaderActiveButtons();

const clock = new THREE.Clock();
(function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // Animate flow particles
  if (appState.flow) {
    Object.entries(scenes).forEach(([ver, scObj]) => {
      scObj.flowObj.particles.forEach((pt) => {
        pt.t = (pt.t + dt * pt.speed) % 1;
        pt.curve.getPointAt(pt.t, pt.mesh.position);
      });
    });
  }

  renderer.setScissorTest(false);
  renderer.setClearColor(0x070c17, 1);
  renderer.clear();
  renderer.setScissorTest(true);

  if (appState.view === 'compare') {
    ['v1', 'v2', 'v3', 'v4'].forEach((v) => {
      renderViewport(camRig[v], scenes[v]);
      projectLabels(labelEls[v], camRig[v].cam, camRig[v].el);
    });
  } else {
    const v = appState.view;
    renderViewport(camRig.single, scenes[v]);
    projectLabels(labelEls.single, camRig.single.cam, camRig.single.el);
  }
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
        return (
            open(os.path.join(LIB_DIR, fname), "r", encoding="utf-8")
            .read()
            .replace("</script>", "<\\/script>")
        )

    html = HTML_TEMPLATE
    html = html.replace("__GLB_B64__", glb_b64)
    html = html.replace("__MANIFEST_JSON__", manifest_json.replace("</script>", "<\\/script>"))
    html = html.replace("__THREE_SRC__", read_lib("three.module.min.js"))
    html = html.replace("__BGU_SRC__", read_lib("BufferGeometryUtils.js"))
    html = html.replace("__GLTF_SRC__", read_lib("GLTFLoader.js"))
    html = html.replace("__ORBIT_SRC__", read_lib("OrbitControls.js"))

    out_path = os.path.join(CAD_DIR, "sh_wr1_v2_versions_visualizer.html")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"BUILT_VERSIONS_VISUALIZER: {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")


if __name__ == "__main__":
    main()
