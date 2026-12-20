import * as THREE from 'three';
import { makeSpriteLabel } from './overlays.js';

/**
 * Demo washroom used by the mission cycle (software visualisation only).
 * All room / fixture sizes below are DEMO LAYOUT values chosen to exercise the
 * robot — they are NOT site survey data and NOT robot design dimensions.
 *
 * World frame (metres): +X forward from dock, +Y up, +Z = robot right (-Y eng).
 */
export const ROOM = {
  x0: -0.7, x1: 3.4, z0: -1.5, z1: 1.5,
  wallH: 2.2,
  dock: { x: -0.35, z: 0.0 },
  drain: { x: 0.545, z: 0.201, r: 0.075 },
  sink: { basin: new THREE.Vector3(3.15, 0.725, -0.8), counterX0: 2.9, counterTop: 0.85, z0: -1.45, z1: -0.35 },
  mirror: { x: 3.392, y0: 1.0, y1: 1.6, z0: -1.35, z1: -0.45 },
  wc: { cx: 3.0, cz: 1.0, rim: 0.40, frontX: 2.72 },
  urinal: { x: 3.4, cz: 0.1, lip: 0.6, frontX: 3.04, axisX: 3.04 },
};

/**
 * Simple solid volumes of the demo fixtures (world metres) used by the arm IK to
 * avoid driving links through them. Approximate by design.
 */
const inEll = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
export const FIXTURE_SOLIDS = [
  // mounting panels behind fixtures
  (p) => p.x > 3.40 && p.x < 3.46 && ((p.z > -1.45 && p.z < -0.35 && p.y < 1.7) || (p.z > -0.12 && p.z < 0.32 && p.y < 1.25) || (p.z > 0.78 && p.z < 1.22 && p.y < 1.05)),
  // vanity + counter slab (basin cavity open)
  (p) => p.x > ROOM.sink.counterX0 && p.x < 3.4 && p.z > ROOM.sink.z0 && p.z < ROOM.sink.z1 && p.y < ROOM.sink.counterTop
    && !(p.y > 0.58 && inEll(p.x, p.z, ROOM.sink.basin.x, ROOM.sink.basin.z, 0.145, 0.187)),
  // WC cistern + raised seat
  (p) => p.x > 3.21 && p.x < 3.40 && Math.abs(p.z - ROOM.wc.cz) < 0.2 && p.y < 0.8,
  // WC bowl wall & base (inner cavity open above 0.25 m)
  (p) => p.y < ROOM.wc.rim + 0.01 && inEll(p.x, p.z, ROOM.wc.cx, ROOM.wc.cz, 0.245, 0.19)
    && !(p.y > 0.25 && inEll(p.x, p.z, ROOM.wc.cx, ROOM.wc.cz, 0.2, 0.15)),
  // urinal shell (cavity open)
  (p) => p.y > 0.5 && p.y < 1.1 && p.x > ROOM.urinal.axisX && inEll(p.x, p.z, ROOM.urinal.axisX, ROOM.urinal.cz, 0.35, 0.185)
    && !(p.y > 0.53 && inEll(p.x, p.z, ROOM.urinal.axisX, ROOM.urinal.cz, 0.31, 0.16)),
];

const CW = 1024; // floor canvas px (4.1 m -> ~4 mm/px)
const CH = 750;

export function createWashroomScene(scene) {
  const group = new THREE.Group();
  group.name = 'DEMO_WASHROOM';
  scene.add(group);

  const W = ROOM.x1 - ROOM.x0;
  const D = ROOM.z1 - ROOM.z0;
  const toPx = (x, z) => [((x - ROOM.x0) / W) * CW, ((z - ROOM.z0) / D) * CH];
  const mToPx = CW / W;

  // ---------------------------------------------------------------------------
  // 1. Floor: tile base + dirt layer + wet layer composited into one texture
  // ---------------------------------------------------------------------------
  const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; };
  const tileCv = mk();
  const dirtCv = mk();
  const wetCv = mk();
  const outCv = mk();
  const roughCv = mk();

  const tctx = tileCv.getContext('2d');
  tctx.fillStyle = '#d9dee5';
  tctx.fillRect(0, 0, CW, CH);
  const tilePx = 0.3 * mToPx;
  for (let i = 0; i * tilePx < CW + tilePx; i++) {
    for (let j = 0; j * tilePx < CH + tilePx; j++) {
      const shade = 214 + ((i * 7 + j * 13) % 9);
      tctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
      tctx.fillRect(i * tilePx + 1, j * tilePx + 1, tilePx - 2, tilePx - 2);
    }
  }
  tctx.strokeStyle = '#a8b1bd';
  tctx.lineWidth = 1.6;
  for (let x = 0; x < CW; x += tilePx) { tctx.beginPath(); tctx.moveTo(x, 0); tctx.lineTo(x, CH); tctx.stroke(); }
  for (let y = 0; y < CH; y += tilePx) { tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(CW, y); tctx.stroke(); }
  // Floor falls toward the drain (drawn as faint contour rings, visual cue only)
  const [dpx, dpy] = toPx(ROOM.drain.x, ROOM.drain.z);
  tctx.strokeStyle = 'rgba(100,116,139,0.18)';
  for (let r = 40; r < 420; r += 60) { tctx.beginPath(); tctx.arc(dpx, dpy, r, 0, Math.PI * 2); tctx.stroke(); }

  const outTex = new THREE.CanvasTexture(outCv);
  outTex.colorSpace = THREE.SRGBColorSpace;
  outTex.anisotropy = 4;
  const roughTex = new THREE.CanvasTexture(roughCv);
  const floorMat = new THREE.MeshStandardMaterial({
    map: outTex,
    roughnessMap: roughTex,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.9,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((ROOM.x0 + ROOM.x1) / 2, 0.0015, (ROOM.z0 + ROOM.z1) / 2);
  floor.receiveShadow = true;
  floor.userData.isSimOverlay = true;
  group.add(floor);

  // Random but repeatable dirt spots
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  let dirtTotal = 0;
  function seedDirt() {
    seed = 7;
    const d = dirtCv.getContext('2d');
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, CW, CH);
    for (let k = 0; k < 170; k++) {
      // Soil only where the floor routine actually drives (open floor in front of the fixtures)
      const x = 0.45 + rnd() * 1.5;
      const z = -1.2 + rnd() * 1.68;
      const [px, py] = toPx(x, z);
      const r = 6 + rnd() * 26;
      const g = d.createRadialGradient(px, py, 0, px, py, r);
      const tone = rnd();
      const col = tone < 0.55 ? '105,78,48' : tone < 0.85 ? '80,86,60' : '50,50,56';
      g.addColorStop(0, `rgba(${col},0.9)`);
      g.addColorStop(0.6, `rgba(${col},0.55)`);
      g.addColorStop(1, `rgba(${col},0)`);
      d.fillStyle = g;
      d.beginPath();
      d.ellipse(px, py, r, r * (0.5 + rnd() * 0.6), rnd() * 3, 0, Math.PI * 2);
      d.fill();
    }
    dirtTotal = measureAlpha(dirtCv);
    wetCv.getContext('2d').clearRect(0, 0, CW, CH);
    composite();
  }

  function measureAlpha(cv) {
    // Downsampled alpha sum (cheap): 1/8 resolution
    const s = document.createElement('canvas');
    s.width = CW / 8; s.height = CH / 8;
    const c = s.getContext('2d');
    c.drawImage(cv, 0, 0, s.width, s.height);
    const data = c.getImageData(0, 0, s.width, s.height).data;
    let sum = 0;
    for (let i = 3; i < data.length; i += 4) sum += data[i];
    return sum;
  }

  function composite() {
    const o = outCv.getContext('2d');
    o.globalCompositeOperation = 'source-over';
    o.drawImage(tileCv, 0, 0);
    o.drawImage(dirtCv, 0, 0);
    o.globalAlpha = 0.55;
    o.drawImage(wetCv, 0, 0);
    o.globalAlpha = 1;
    outTex.needsUpdate = true;

    const r = roughCv.getContext('2d');
    r.globalCompositeOperation = 'source-over';
    r.fillStyle = '#c8c8c8'; // dry tile roughness ~0.78
    r.fillRect(0, 0, CW, CH);
    r.globalCompositeOperation = 'destination-out';
    r.drawImage(wetCv, 0, 0);
    r.globalCompositeOperation = 'destination-over';
    r.fillStyle = '#1e1e1e'; // wet film roughness ~0.12 (glossy)
    r.fillRect(0, 0, CW, CH);
    roughTex.needsUpdate = true;
  }

  // 2. No room walls (Rev 3.1b). Wall-hung fixtures get their own slim mounting
  //    panels (like real in-wall frames) so nothing floats.
  const walls = [];
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
  const addPanel = (x0, x1, y0, y1, z0, z1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), panelMat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  };
  addPanel(3.40, 3.46, 0.0, 1.70, -1.45, -0.35); // sink + mirror frame
  addPanel(3.40, 3.46, 0.0, 1.25, -0.12, 0.32);  // urinal frame
  addPanel(3.40, 3.46, 0.0, 1.05, 0.78, 1.22);   // WC frame

  // ---------------------------------------------------------------------------
  // 3. Fixtures (simple ceramic primitives — demo geometry)
  // ---------------------------------------------------------------------------
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.1 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.1 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 1.0, roughness: 0.12 });
  const fixtures = new THREE.Group();
  group.add(fixtures);

  // Sink counter + undermount basin + tap
  const s = ROOM.sink;
  const counterW = s.z1 - s.z0;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(ROOM.x1 - s.counterX0, 0.04, counterW), counterMat);
  counter.position.set((ROOM.x1 + s.counterX0) / 2, s.counterTop - 0.02, (s.z0 + s.z1) / 2);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, counterW), counterMat);
  apron.position.set(s.counterX0 + 0.01, s.counterTop - 0.1, (s.z0 + s.z1) / 2);
  const basinPts = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 0.5;
    basinPts.push(new THREE.Vector2(0.005 + Math.sin(a) * 0.17, -Math.cos(a) * 0.13));
  }
  const basin = new THREE.Mesh(new THREE.LatheGeometry(basinPts, 40), ceramic);
  basin.material = ceramic.clone();
  basin.material.side = THREE.DoubleSide;
  basin.scale.set(0.85, 1, 1.1);
  basin.position.set(s.basin.x, s.counterTop - 0.002, s.basin.z);
  const basinRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.008, 8, 40), ceramic);
  basinRim.rotation.x = -Math.PI / 2;
  basinRim.scale.set(0.85, 1.1, 1);
  basinRim.position.set(s.basin.x, s.counterTop + 0.002, s.basin.z);
  const tap = new THREE.Group();
  const tapPost = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.2, 16), chrome);
  tapPost.position.y = 0.1;
  const tapSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 12), chrome);
  tapSpout.rotation.z = Math.PI / 2;
  tapSpout.position.set(-0.07, 0.19, 0);
  tap.add(tapPost, tapSpout);
  tap.position.set(3.34, s.counterTop, s.basin.z);
  fixtures.add(counter, apron, basin, basinRim, tap);

  // Mirror (reflective-looking panel)
  const mr = ROOM.mirror;
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xbfd6ea, metalness: 1.0, roughness: 0.04, envMapIntensity: 1.6 });
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(mr.z1 - mr.z0, mr.y1 - mr.y0), mirrorMat);
  mirror.rotation.y = -Math.PI / 2;
  mirror.position.set(mr.x, (mr.y0 + mr.y1) / 2, (mr.z0 + mr.z1) / 2);
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.012, mr.y1 - mr.y0 + 0.03, mr.z1 - mr.z0 + 0.03), counterMat);
  mirrorFrame.position.set(mr.x + 0.004, (mr.y0 + mr.y1) / 2, (mr.z0 + mr.z1) / 2);
  fixtures.add(mirrorFrame, mirror);

  // Western WC: pedestal, bowl, seat (raised), cistern
  const wc = ROOM.wc;
  const wcGrp = new THREE.Group();
  const bowlPts = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    bowlPts.push(new THREE.Vector2(0.06 + Math.sin(u * Math.PI * 0.5) * 0.12, -0.2 + u * 0.2));
  }
  const bowlMat = ceramic.clone();
  bowlMat.side = THREE.DoubleSide;
  const bowlOuter = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 40), bowlMat);
  bowlOuter.scale.set(1.3, 1, 1);
  bowlOuter.position.set(0, wc.rim, 0);
  const bowlInner = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.014, 10, 44), ceramic);
  bowlInner.rotation.x = -Math.PI / 2;
  bowlInner.scale.set(1.3, 1, 1);
  bowlInner.position.set(0, wc.rim, 0);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, wc.rim - 0.2, 24), ceramic);
  pedestal.scale.set(1.2, 1, 1);
  pedestal.position.set(0.04, (wc.rim - 0.2) / 2, 0);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.05, transparent: true, opacity: 0.7 }));
  water.rotation.x = -Math.PI / 2;
  water.scale.set(1.3, 1, 1);
  water.position.set(0.02, wc.rim - 0.15, 0);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 36), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 }));
  // Seat raised (lid up) so the arm can reach the rim
  seat.scale.set(1, 1.25, 1);
  seat.rotation.set(0, Math.PI / 2, 0.1);
  seat.position.set(0.2, wc.rim + 0.19, 0);
  const cistern = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.38, 0.4), ceramic);
  cistern.position.set(0.31, wc.rim + 0.2, 0);
  wcGrp.add(bowlOuter, bowlInner, pedestal, water, seat, cistern);
  wcGrp.position.set(wc.cx, 0, wc.cz);
  fixtures.add(wcGrp);

  // Wall-hung urinal: half-shell bowl against the wall, open toward the room
  const ur = ROOM.urinal;
  const urGrp = new THREE.Group();
  const urPts = [
    new THREE.Vector2(0.02, 0.50), new THREE.Vector2(0.10, 0.52), new THREE.Vector2(0.15, 0.57),
    new THREE.Vector2(0.17, 0.66), new THREE.Vector2(0.17, 0.88), new THREE.Vector2(0.15, 1.02),
    new THREE.Vector2(0.11, 1.10),
  ];
  const urMat = ceramic.clone();
  urMat.side = THREE.DoubleSide;
  const urBody = new THREE.Mesh(new THREE.LatheGeometry(urPts, 36, 0, Math.PI), urMat);
  urBody.scale.set(2.0, 1, 1.05);
  const urBack = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.64, 0.36), ceramic);
  urBack.position.set(0.355, 0.8, 0);
  const urFlush = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 12), chrome);
  urFlush.position.set(0.3, 1.2, 0);
  const urTrap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.08, 12), chrome);
  urTrap.position.set(0.12, 0.47, 0);
  urGrp.add(urBody, urBack, urFlush, urTrap);
  urGrp.position.set(ROOM.urinal.axisX, 0, ur.cz);
  fixtures.add(urGrp);

  // Tag clickable fixture groups for direct 3D selection (urinal, wc, sink, mirror)
  const fixtureGroups = {
    urinal: [urGrp],
    wc: [wcGrp],
    sink: [counter, apron, basin, basinRim, tap],
    mirror: [mirrorFrame, mirror],
  };
  const fixtureMeshes = [];
  Object.entries(fixtureGroups).forEach(([fid, objs]) => {
    objs.forEach((o) => {
      o.traverse((child) => {
        if (child.isMesh) {
          child.userData.fixtureId = fid;
          fixtureMeshes.push(child);
        }
      });
    });
  });

  // Glowing 3D floor/fixture selection ring when a fixture is clicked
  const selRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.33, 40),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.position.y = 0.015;
  selRing.visible = false;
  selRing.userData.isSimOverlay = true;
  group.add(selRing);

  const fixtureCenters = {
    urinal: new THREE.Vector3(ROOM.urinal.axisX + 0.16, 0.018, ROOM.urinal.cz),
    wc: new THREE.Vector3(ROOM.wc.cx, 0.018, ROOM.wc.cz),
    sink: new THREE.Vector3(ROOM.sink.basin.x, 0.018, ROOM.sink.basin.z),
    mirror: new THREE.Vector3(ROOM.mirror.x - 0.15, 0.018, (ROOM.mirror.z0 + ROOM.mirror.z1) * 0.5),
  };

  function selectFixture(fid) {
    Object.entries(fixtureGroups).forEach(([id, objs]) => {
      objs.forEach((o) => {
        o.traverse((child) => {
          if (child.isMesh && child.material && child.material.emissive) {
            child.material.emissive.setHex(id === fid ? 0x0284c7 : 0x000000);
            child.material.emissiveIntensity = id === fid ? 0.35 : 0;
          }
        });
      });
    });
    if (fid && fixtureCenters[fid]) {
      selRing.position.copy(fixtureCenters[fid]);
      selRing.visible = true;
    } else {
      selRing.visible = false;
    }
  }

  // Floor drain grate
  const drainGrp = new THREE.Group();
  const grateMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.3 });
  const grate = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.004, 0.15), grateMat);
  drainGrp.add(grate);
  for (let k = -3; k <= 3; k++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.005, 0.008), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    slot.position.set(0, 0.001, k * 0.018);
    drainGrp.add(slot);
  }
  drainGrp.position.set(ROOM.drain.x, 0.003, ROOM.drain.z);
  group.add(drainGrp);

  // Dock / charging pad
  const dock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.25, 0.5), new THREE.MeshStandardMaterial({ color: 0x1c5fae, roughness: 0.4, metalness: 0.3 }));
  dock.position.set(ROOM.x0 + 0.06, 0.125, ROOM.dock.z);
  group.add(dock);

  // Labels
  const lbl = (txt, pos, col = '#38bdf8') => {
    const sp = makeSpriteLabel(txt, 'rgba(15,23,42,0.85)', col, '#f8fafc');
    sp.position.copy(pos);
    sp.scale.set(0.34, 0.05, 1);
    group.add(sp);
    return sp;
  };
  lbl('DEMO WASHROOM · LAYOUT NOT SITE DATA', new THREE.Vector3(1.4, 1.9, -1.6), '#f59e0b');
  lbl('FLOOR DRAIN', new THREE.Vector3(ROOM.drain.x, 0.2, ROOM.drain.z));
  lbl('SINK + MIRROR', new THREE.Vector3(3.1, 1.75, -0.8));
  lbl('WC', new THREE.Vector3(3.0, 1.05, 1.0));
  lbl('URINAL', new THREE.Vector3(3.2, 1.25, 0.1));
  lbl('DOCK', new THREE.Vector3(ROOM.x0 + 0.06, 0.45, 0));

  // ---------------------------------------------------------------------------
  // 4. Fixture soiling decals (fade as the arm presses & wipes)
  // ---------------------------------------------------------------------------
  const soilMat = (hex, op) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const soils = {};
  function addSoil(id, meshes, maxOp) {
    soils[id] = { meshes, maxOp, level: 1 };
    meshes.forEach((m) => { m.userData.isSimOverlay = true; group.add(m); });
  }
  // Sink basin limescale ring
  const sinkSoil = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.1, 32), soilMat(0xa16207, 0.55));
  sinkSoil.rotation.x = -Math.PI / 2;
  sinkSoil.scale.set(0.85, 1.1, 1);
  sinkSoil.position.set(s.basin.x, s.basin.y + 0.004, s.basin.z);
  addSoil('sink', [sinkSoil], 0.55);
  // Mirror smudges
  const smudges = [];
  for (let k = 0; k < 6; k++) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.035 + (k % 3) * 0.012, 18), soilMat(0x64748b, 0.4));
    m.rotation.y = -Math.PI / 2;
    m.position.set(mr.x - 0.003, 1.08 + (k % 3) * 0.07, -0.95 + Math.floor(k / 3) * 0.28 + (k % 2) * 0.06);
    smudges.push(m);
  }
  addSoil('mirror', smudges, 0.4);
  // WC rim stain (front inner arc)
  const wcSoil = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.15, 32, 1, Math.PI * 0.6, Math.PI * 0.8), soilMat(0x854d0e, 0.6));
  wcSoil.rotation.x = -Math.PI / 2;
  wcSoil.scale.set(1.3, 1, 1);
  wcSoil.position.set(wc.cx, wc.rim - 0.035, wc.cz);
  addSoil('wc', [wcSoil], 0.6);
  // Urinal scale
  const urSoil = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.22), soilMat(0xca8a04, 0.45));
  urSoil.rotation.y = -Math.PI / 2;
  urSoil.position.set(ur.x - 0.06, 0.74, ur.cz);
  addSoil('urinal', [urSoil], 0.45);

  function cleanFixture(id, amount) {
    const so = soils[id];
    if (!so) return;
    so.level = Math.max(0, so.level - amount);
    so.meshes.forEach((m) => { m.material.opacity = so.maxOp * so.level; m.visible = so.level > 0.01; });
  }
  function resetFixtures() {
    Object.values(soils).forEach((so) => {
      so.level = 1;
      so.meshes.forEach((m) => { m.material.opacity = so.maxOp; m.visible = true; });
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Particles: spray mist, arm-nozzle spray and drain flow
  // ---------------------------------------------------------------------------
  const MAXP = 700;
  const pPos = new Float32Array(MAXP * 3);
  const pCol = new Float32Array(MAXP * 3);
  const pVel = new Float32Array(MAXP * 3);
  const pLife = new Float32Array(MAXP);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.012, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false });
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  points.userData.isSimOverlay = true;
  scene.add(points);
  let pHead = 0;
  for (let i = 0; i < MAXP; i++) pPos[i * 3 + 1] = -10;
  const tmpC = new THREE.Color();
  function emit(pos, vel, colorHex, life = 0.45, spread = 0.25) {
    const i = pHead;
    pHead = (pHead + 1) % MAXP;
    pPos[i * 3] = pos.x; pPos[i * 3 + 1] = pos.y; pPos[i * 3 + 2] = pos.z;
    pVel[i * 3] = vel.x + (Math.random() - 0.5) * spread;
    pVel[i * 3 + 1] = vel.y + (Math.random() - 0.5) * spread;
    pVel[i * 3 + 2] = vel.z + (Math.random() - 0.5) * spread;
    tmpC.setHex(colorHex);
    pCol[i * 3] = tmpC.r; pCol[i * 3 + 1] = tmpC.g; pCol[i * 3 + 2] = tmpC.b;
    pLife[i] = life;
  }
  function updateParticles(dt) {
    for (let i = 0; i < MAXP; i++) {
      if (pLife[i] <= 0) continue;
      pLife[i] -= dt;
      pVel[i * 3 + 1] -= 3.5 * dt;
      pPos[i * 3] += pVel[i * 3] * dt;
      pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
      pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
      if (pPos[i * 3 + 1] < 0.003 || pLife[i] <= 0) { pLife[i] = 0; pPos[i * 3 + 1] = -10; }
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 6. Floor interaction from the robot's real component positions
  // ---------------------------------------------------------------------------
  const DISC = { x: 138, y: 0, r: 115 };
  const BRUSHES_ENG = [[138, 0]];
  const NOZZLES_ENG = [[234, 62], [234, 0], [234, -62]];
  const SQG_A = [-172, 182];
  const SQG_B = [-206, -182];
  const OUTLET = [-206, -185];
  let carriedWater = 0; // arbitrary units of channelled slurry
  let drainedWater = 0;
  let paintAcc = 0;
  let lastPose = null;
  let dirtLeftPct = 100;
  let pctAcc = 0;

  const engToWorld = (pose, ex, ey) => {
    const lx = ex * 0.001;
    const lz = -ey * 0.001;
    const c = Math.cos(pose.yaw);
    const sn = Math.sin(pose.yaw);
    return { x: pose.x + lx * c + lz * sn, z: pose.z - lx * sn + lz * c };
  };

  function update(dt, ctx) {
    // ctx: { pose:{x,z,yaw}, scrubDown, brushesOn, sprayOn, sprayColor, speed, armNozzleWorld, armNozzleDir, armSprayColor, armSpraying }
    updateParticles(dt);
    if (!group.visible) return;
    const pose = ctx.pose;

    // Spray mist from the floor spray bar
    if (ctx.sprayOn && ctx.scrubDown) {
      NOZZLES_ENG.forEach(([ex, ey]) => {
        const w = engToWorld(pose, ex, ey);
        for (let k = 0; k < 2; k++) {
          emit(new THREE.Vector3(w.x, 0.05, w.z), new THREE.Vector3(Math.cos(pose.yaw) * 0.6, -0.4, -Math.sin(pose.yaw) * 0.6), ctx.sprayColor, 0.18, 0.35);
        }
      });
    }
    // Arm nozzle spray toward the fixture (varying jet speed & spread by chemical pressure!)
    if (ctx.armSpraying && ctx.armNozzleWorld) {
      const spd = ctx.armSpraySpeed || 1.25;
      const spread = ctx.armSpraySpread || 0.22;
      const cnt = ctx.armSprayCount || 7;
      for (let k = 0; k < cnt; k++) {
        emit(ctx.armNozzleWorld, ctx.armNozzleDir.clone().multiplyScalar(spd), ctx.armSprayColor, spread, 0.34);
      }
    }

    paintAcc += dt;
    if (paintAcc < 1 / 20) return;
    const pdt = paintAcc;
    paintAcc = 0;

    const dctx = dirtCv.getContext('2d');
    const wctx = wetCv.getContext('2d');
    let changed = false;
    const moved = lastPose ? Math.hypot(pose.x - lastPose.x, pose.z - lastPose.z) + Math.abs(pose.yaw - lastPose.yaw) * 0.2 : 0;

    if (ctx.sprayOn && ctx.scrubDown) {
      wctx.globalCompositeOperation = 'source-over';
      wctx.fillStyle = ctx.rinse ? 'rgba(120,190,245,0.5)' : 'rgba(40,170,150,0.55)';
      [...NOZZLES_ENG, [DISC.x, DISC.y]].forEach(([ex, ey], k) => {
        const w = engToWorld(pose, ex, ey);
        const [px, py] = toPx(w.x, w.z);
        wctx.beginPath();
        wctx.arc(px, py, (k < NOZZLES_ENG.length ? 0.05 : 0.15) * mToPx, 0, Math.PI * 2);
        wctx.fill();
      });
      changed = true;
    }
    if (ctx.brushesOn && ctx.scrubDown) {
      dctx.globalCompositeOperation = 'destination-out';
      // Disc loosens and lifts most soil (~80 % per pass); squeegee + rinse removes the rest
      dctx.fillStyle = 'rgba(0,0,0,0.1)';
      BRUSHES_ENG.forEach(([ex, ey]) => {
        const w = engToWorld(pose, ex, ey);
        const [px, py] = toPx(w.x, w.z);
        dctx.beginPath();
        dctx.arc(px, py, (DISC.r / 1000) * mToPx, 0, Math.PI * 2);
        dctx.fill();
      });
      changed = true;
    }
    if (ctx.squeegeeDown && moved > 0.0005) {
      // Squeegee wipes the wet film and channels it to the -Y outlet
      const a = engToWorld(pose, ...SQG_A);
      const b = engToWorld(pose, ...SQG_B);
      const [ax, ay] = toPx(a.x, a.z);
      const [bx, by] = toPx(b.x, b.z);
      wctx.globalCompositeOperation = 'destination-out';
      wctx.strokeStyle = 'rgba(0,0,0,0.92)';
      wctx.lineCap = 'round';
      wctx.lineWidth = Math.max(6, moved * mToPx * 1.6);
      wctx.beginPath();
      wctx.moveTo(ax, ay);
      wctx.lineTo(bx, by);
      wctx.stroke();
      // the blade also carries away loosened soil
      dctx.globalCompositeOperation = 'destination-out';
      dctx.strokeStyle = 'rgba(0,0,0,0.6)';
      dctx.lineCap = 'round';
      dctx.lineWidth = Math.max(6, moved * mToPx * 1.6);
      dctx.beginPath();
      dctx.moveTo(ax, ay);
      dctx.lineTo(bx, by);
      dctx.stroke();
      carriedWater += moved * (ctx.sprayOn ? 1 : 0.3);
      // Channelled ridge leaves a thin wet streak at the outlet end
      const o = engToWorld(pose, ...OUTLET);
      const [ox, oy] = toPx(o.x, o.z);
      wctx.globalCompositeOperation = 'source-over';
      wctx.fillStyle = 'rgba(40,120,220,0.6)';
      wctx.beginPath();
      wctx.arc(ox, oy, 0.026 * mToPx, 0, Math.PI * 2);
      wctx.fill();
      changed = true;
    }
    // Drain swirl + wet streak wicking toward the drain when the outlet sits on it
    if (ctx.squeegeeDown && carriedWater > 0.001) {
      const o = engToWorld(pose, ...OUTLET);
      const dd = Math.hypot(o.x - ROOM.drain.x, o.z - ROOM.drain.z);
      if (dd < 0.12) {
        const flow = Math.min(carriedWater, carriedWater * Math.min(1, pdt * 1.6) + pdt * 0.2);
        carriedWater -= flow;
        drainedWater += flow;
        for (let k = 0; k < 10; k++) {
          const ang = Math.random() * Math.PI * 2;
          const rr = 0.03 + Math.random() * 0.05;
          emit(new THREE.Vector3(ROOM.drain.x + Math.cos(ang) * rr, 0.012, ROOM.drain.z + Math.sin(ang) * rr),
            new THREE.Vector3(-Math.cos(ang) * 0.25, 0.05, -Math.sin(ang) * 0.25), 0x60a5fa, 0.25, 0.05);
        }
      }
    }
    // Slow evaporation of wet film
    wctx.globalCompositeOperation = 'destination-out';
    wctx.fillStyle = `rgba(0,0,0,${Math.min(0.2, pdt * 0.02)})`;
    wctx.fillRect(0, 0, CW, CH);
    changed = true;

    if (changed) composite();
    lastPose = { ...pose };

    pctAcc += pdt;
    if (pctAcc > 0.6) {
      pctAcc = 0;
      dirtLeftPct = dirtTotal > 0 ? (measureAlpha(dirtCv) / dirtTotal) * 100 : 0;
    }
  }

  function updateWallCutaway() { /* no walls in Rev 3.1b */ }

  function reset() {
    carriedWater = 0;
    drainedWater = 0;
    lastPose = null;
    dirtLeftPct = 100;
    seedDirt();
    resetFixtures();
    for (let i = 0; i < MAXP; i++) { pLife[i] = 0; pPos[i * 3 + 1] = -10; }
  }

  function setVisible(v) {
    group.visible = v;
    points.visible = v;
  }

  seedDirt();

  return {
    group,
    fixtureMeshes,
    selectFixture,
    update,
    updateWallCutaway,
    cleanFixture,
    reset,
    setVisible,
    getStats: () => ({
      dirtLeftPct,
      drainPct: drainedWater + carriedWater > 0 ? (drainedWater / (drainedWater + carriedWater)) * 100 : 0,
      carriedWater,
      drainedWater,
      soil: Object.fromEntries(Object.entries(soils).map(([k, v]) => [k, v.level])),
    }),
  };
}
