import * as THREE from 'three';
import { ROOM, FIXTURE_SOLIDS } from './washroomScene.js';

/**
 * Deterministic full-washroom mission & interactive fixture-task planner (Rev 3.2 Cleanibot-C5).
 * Top-mounted arm geometry: J1 yaw axis at X=40, J2 80 mm left (+Y) at Z=900 mm,
 * L1=310 mm, L2=300 mm, wrist+tool=145 mm.
 * Joint order: yaw-pitch-pitch-roll-pitch-roll.
 */
export const ARM_GEOM = { sx: 18, sz: 790, d: 75, a1: 310, a2: 365, a3: 145 };
export const HOME = [0, 148, -152, 0, -86, 0];
export const READY = [0, 42, -62, 0, -25, 0];
const DEPLOY = [
  [0, 122, -124, 0, -68, 0],
  [0, 86, -90, 0, -45, 0],
  [0, 56, -66, 0, -30, 0],
];
const LIMITS = [[-175, 175], [-45, 175], [-165, 155], [-180, 180], [-155, 135], [-180, 180]];

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
// Quintic minimum-jerk S-curve (zero velocity & zero acceleration at endpoints)
const quintic = (u) => u * u * u * (u * (u * 6 - 15) + 10);
const smooth = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

// -----------------------------------------------------------------------------
// Geometry & Collision Helpers (robot-local ENG mm)
// -----------------------------------------------------------------------------
export function armChainPoints(j) {
  const { sx, sz, d, a1, a2, a3 } = ARM_GEOM;
  const c1 = Math.cos(j[0] * D2R);
  const s1 = Math.sin(j[0] * D2R);
  const t2 = j[1] * D2R;
  const t23 = (j[1] + j[2]) * D2R;
  const t235 = (j[1] + j[2] + j[4]) * D2R;
  const rho = [
    0,
    a1 * Math.cos(t2),
    a1 * Math.cos(t2) + a2 * Math.cos(t23),
    a1 * Math.cos(t2) + a2 * Math.cos(t23) + a3 * Math.cos(t235),
  ];
  const zz = [
    0,
    a1 * Math.sin(t2),
    a1 * Math.sin(t2) + a2 * Math.sin(t23),
    a1 * Math.sin(t2) + a2 * Math.sin(t23) + a3 * Math.sin(t235),
  ];
  return rho.map((r, k) => [sx + r * c1 - d * s1, r * s1 + d * c1, sz + zz[k]]);
}

function robotLocalPenalty(p) {
  const [x, y, z] = p;
  if (z < 25) return 1; // floor
  const insideBody = Math.abs(x) < 306 && Math.abs(y) < 208 && z < 756;
  if (!insideBody) return 0;
  // Right-front rounded top-opening brush pod well is open from Z=575 upward inside X=96..266, Y=-174..-12
  const inToolPocket = x > 96 && x < 268 && y > -176 && y < -10 && z > 575 && z < 760;
  if (inToolPocket) return 0;
  return 1;
}

/**
 * Manual-control body-contact guard: checks every link & tool segment against sealed outer body & top lid.
 * Stops manual joint motion cleanly right at contact rather than penetrating inside the robot!
 */
export function wouldArmCollideWithBody(j, hasTool = false) {
  const pts = armChainPoints(j);
  // Check arm link centerline + protruding wrist camera housing (ARM-CAM offset ~56 mm perpendicular!)
  const t235 = (j[1] + j[2] + j[4]) * D2R;
  const c1 = Math.cos(j[0] * D2R);
  const s1 = Math.sin(j[0] * D2R);
  // Approximate ARM-CAM outer corner (48 mm radially outward from wrist J5/J6)
  const camOffRho = -54 * Math.sin(t235);
  const camOffZ = 54 * Math.cos(t235);
  const camPts = [
    [pts[2][0] + camOffRho * c1, pts[2][1] + camOffRho * s1, pts[2][2] + camOffZ],
    [pts[2][0] + (pts[3][0] - pts[2][0]) * 0.25 + camOffRho * c1, pts[2][1] + (pts[3][1] - pts[2][1]) * 0.25 + camOffRho * s1, pts[2][2] + (pts[3][2] - pts[2][2]) * 0.25 + camOffZ],
  ];
  for (const [cx, cy, cz] of camPts) {
    if (cz - 18 < 20) return true;
    // Camera housing must stay safely above Z=736 top lid & clear of robot body
    if (Math.abs(cx) < 316 && Math.abs(cy) < 218 && cz < 746) return true;
  }

  for (let seg = 0; seg < 3; seg += 1) {
    const A = pts[seg];
    const B = pts[seg + 1];
    const n = seg === 2 ? (hasTool ? 10 : 6) : 12;
    const rad = seg === 2 ? 30 : 42;
    for (let i = 0; i <= n; i += 1) {
      if (seg === 0 && i < 3) continue; // J2 shoulder joint exits pedestal
      const u = i / n;
      if (seg === 2 && !hasTool && u > 0.55) break;
      const x = lerp(A[0], B[0], u);
      const y = lerp(A[1], B[1], u);
      const z = lerp(A[2], B[2], u);
      if (z - rad < 15) return true;
      const insideEnvelope = Math.abs(x) < 302 + rad && Math.abs(y) < 204 + rad && z - rad < 744;
      if (insideEnvelope) {
        const inWell = x > 92 && x < 270 && y > -178 && y < -10 && z > 640;
        if (!inWell) return true;
      }
    }
  }
  return false;
}

/**
 * Clamps a single-joint slider target val along the path from currentJoints[idx] so it stops
 * immediately when touching any robot body surface instead of passing through the chassis.
 */
export function clampJointAgainstBody(currentJoints, idx, desiredVal, hasTool = false) {
  const testFull = [...currentJoints];
  testFull[idx] = desiredVal;
  if (!wouldArmCollideWithBody(testFull, hasTool)) return { val: desiredVal, stopped: false };
  const start = currentJoints[idx];
  const steps = Math.max(1, Math.ceil(Math.abs(desiredVal - start) * 2));
  let safe = start;
  for (let s = 1; s <= steps; s += 1) {
    const probe = [...currentJoints];
    const cand = start + ((desiredVal - start) * s) / steps;
    probe[idx] = cand;
    if (wouldArmCollideWithBody(probe, hasTool)) {
      return { val: Math.round(safe * 10) / 10, stopped: true };
    }
    safe = cand;
  }
  return { val: desiredVal, stopped: false };
}

function toWorld(p, pose) {
  const lx = p[0] * 0.001;
  const lz = -p[1] * 0.001;
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  return { x: pose.x + lx * c + lz * s, y: p[2] * 0.001, z: pose.z - lx * s + lz * c };
}

export function armPenalty(j, pose, opts = {}) {
  const pts = armChainPoints(j);
  let pen = 0;
  for (let seg = 0; seg < 3; seg++) {
    const A = pts[seg];
    const B = pts[seg + 1];
    const n = seg === 2 ? 6 : 10;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      if (seg === 2 && u > 0.45) break;
      const p = [lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)];
      pen += robotLocalPenalty(p);
      if (pose && !opts.ignoreFixtures) {
        const w = toWorld(p, pose);
        for (const f of FIXTURE_SOLIDS) if (f(w)) { pen += 1; break; }
      }
    }
  }
  return pen;
}

export function solveArmIK(tx, ty, tz, pitchDeg, j6 = 0, pose = null, opts = {}) {
  const { sx, sz, d, a1, a2, a3 } = ARM_GEOM;
  const dx = tx - sx;
  const r = Math.hypot(dx, ty);
  const rho = Math.sqrt(Math.max(1, r * r - d * d));
  const j1 = Math.atan2(ty, dx) - Math.atan2(d, rho);
  const h = tz - sz;
  const ph = pitchDeg * D2R;
  const wr = rho - a3 * Math.cos(ph);
  const wz = h - a3 * Math.sin(ph);
  let dd = Math.hypot(wr, wz);
  const maxD = a1 + a2 - 0.5;
  const reachable = dd <= maxD && r > d;
  if (dd > maxD) dd = maxD;
  const c3 = Math.max(-1, Math.min(1, (dd * dd - a1 * a1 - a2 * a2) / (2 * a1 * a2)));
  const base = Math.atan2(wz, wr);
  const sols = [-1, 1].map((sgn) => {
    const t3 = sgn * Math.acos(c3);
    const t2 = base - Math.atan2(a2 * Math.sin(t3), a1 + a2 * Math.cos(t3));
    const t5 = ph - t2 - t3;
    const joints = [j1 * R2D, t2 * R2D, t3 * R2D, 0, t5 * R2D, j6];
    let inLimits = true;
    joints.forEach((v, i) => { if (v < LIMITS[i][0] || v > LIMITS[i][1]) inLimits = false; });
    const pen = armPenalty(joints, pose, opts) + (inLimits ? 0 : 50);
    return { joints, inLimits, pen };
  });
  const best = opts.forceElbow
    ? sols[opts.forceElbow > 0 ? 1 : 0]
    : (sols[0].pen <= sols[1].pen ? sols[0] : sols[1]);
  return { joints: best.joints, reachable, inLimits: best.inLimits, pen: best.pen };
}

export function worldToRobotEng(p, pose) {
  const dx = p.x - pose.x;
  const dz = p.z - pose.z;
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return [lx * 1000, -lz * 1000, p.y * 1000];
}

// -----------------------------------------------------------------------------
// Pod Coordinates (PRESERVED exactly as specified) & 2.0-second Continuous Pickup
// -----------------------------------------------------------------------------
export const POD_COORDS = {
  'POD-1': { cx: 136, cy: -52, zPick: 624, zClear: 805, tool: 'blue' },
  'POD-2': { cx: 220, cy: -134, zPick: 626, zClear: 808, tool: 'red' },
  'POD-3': { cx: 138, cy: -134, zPick: 626, zClear: 805, tool: 'urinal' },
  'POD-4': { cx: 222, cy: -52, zPick: 624, zClear: 805, tool: 'squeegee' },
};

/**
 * Direct Continuous In-Bay Brush Pickup / Return / Swap Sequence.
 * When exchanging brushes (fromPodId -> toPodId), deposits current brush in fromPodId,
 * lifts to bay clearance, glides DIRECTLY over to toPodId and grips the new brush rod immediately
 * WITHOUT returning back to the start/home/ready position in between!
 */
export function evaluateDirectSwapFrame(fromJoints, fromPodId, toPodId, tSec, durationSec = 2.6) {
  const u = Math.max(0, Math.min(1, tSec / Math.max(0.1, durationSec)));
  const podA = fromPodId ? (POD_COORDS[fromPodId] || POD_COORDS['POD-2']) : null;
  const podB = toPodId ? (POD_COORDS[toPodId] || POD_COORDS['POD-2']) : null;
  const j6ForPod = (podId) => (podId === 'POD-4' ? 90 : 0);
  const ikPod = (x, y, z, j6 = 0) => solveArmIK(x, y, z, -90, j6, null, { ignoreFixtures: true, forceElbow: -1 }).joints;

  // Dual-pod immediate exchange inside the bay!
  if (podA && podB) {
    const j6A = j6ForPod(fromPodId);
    const j6B = j6ForPod(toPodId);
    const jAClear = ikPod(podA.cx, podA.cy, podA.zClear, j6A);
    const jAEng = ikPod(podA.cx, podA.cy, podA.zPick, j6A);
    const jBClear = ikPod(podB.cx, podB.cy, podB.zClear, j6B);
    const jBEng = ikPod(podB.cx, podB.cy, podB.zPick, j6B);

    let joints;
    let latchClosed = true;
    let swappedOld = false;
    let pickedNew = false;

    if (u < 0.18) {
      const k = quintic(u / 0.18);
      joints = fromJoints.map((v, i) => lerp(v, jAClear[i], k));
    } else if (u < 0.32) {
      const k = quintic((u - 0.18) / 0.14);
      joints = jAClear.map((v, i) => lerp(v, jAEng[i], k));
    } else if (u < 0.44) {
      const k = quintic((u - 0.32) / 0.12);
      joints = jAEng.map((v, i) => lerp(v, jAClear[i], k));
      latchClosed = false; // Jaws open smoothly releasing old rod in POD_A
      swappedOld = true;
    } else if (u < 0.58) {
      const k = quintic((u - 0.44) / 0.14);
      joints = jAClear.map((v, i) => lerp(v, jBClear[i], k));
      latchClosed = false;
      swappedOld = true;
    } else if (u < 0.72) {
      const k = quintic((u - 0.58) / 0.14);
      joints = jBClear.map((v, i) => lerp(v, jBEng[i], k));
      latchClosed = u > 0.69; // Jaws clamp shut onto new brush rod in POD_B!
      swappedOld = true;
      pickedNew = u >= 0.70;
    } else if (u < 0.86) {
      const k = quintic((u - 0.72) / 0.14);
      joints = jBEng.map((v, i) => lerp(v, jBClear[i], k));
      latchClosed = true;
      swappedOld = true;
      pickedNew = true;
    } else {
      const k = quintic((u - 0.86) / 0.14);
      joints = jBClear.map((v, i) => lerp(v, READY[i], k));
      latchClosed = true;
      swappedOld = true;
      pickedNew = true;
    }
    return { joints, swappedOld, pickedNew, latchClosed, done: u >= 1 };
  }

  // Single pick or drop
  const pod = podB || podA || POD_COORDS['POD-2'];
  const j6Single = j6ForPod(toPodId || fromPodId);
  const isDrop = Boolean(podA && !podB);
  const jClear = ikPod(pod.cx, pod.cy, pod.zClear, j6Single);
  const jEng = ikPod(pod.cx, pod.cy, pod.zPick, j6Single);
  const jEnd = isDrop ? HOME : READY;

  let joints;
  let latchClosed = isDrop ? u < 0.50 : u >= 0.48;
  const engagedPoint = u >= 0.50;

  if (u < 0.28) {
    const k = quintic(u / 0.28);
    joints = fromJoints.map((v, i) => lerp(v, jClear[i], k));
  } else if (u < 0.48) {
    const k = quintic((u - 0.28) / 0.20);
    joints = jClear.map((v, i) => lerp(v, jEng[i], k));
  } else if (u < 0.74) {
    const k = quintic((u - 0.48) / 0.26);
    joints = jEng.map((v, i) => lerp(v, jClear[i], k));
  } else {
    const k = quintic((u - 0.74) / 0.26);
    joints = jClear.map((v, i) => lerp(v, jEnd[i], k));
  }
  return {
    joints,
    swappedOld: isDrop && engagedPoint,
    pickedNew: !isDrop && engagedPoint,
    latchClosed,
    done: u >= 1,
  };
}

/**
 * In-Pod Brush Rinse Cycle (4.8 s total; 3.2 s scrubbing INSIDE water box against internal scrub pad):
 * - Mirror Squeegee ('squeegee' in POD-4): oscillates UP & DOWN vertically touching internal scrub pad (ARM-CAM stays above lid!).
 * - Sink Brush ('blue' in POD-1), WC ('red'), Urinal ('urinal'): plunges inside box & rotates J6 continuously (4 turns = 1440 deg)!
 */
export function evaluateBrushRinseFrame(fromJoints, podId, toolKind, tSec, durationSec = 4.8) {
  const u = Math.max(0, Math.min(1, tSec / Math.max(0.5, durationSec)));
  const pod = POD_COORDS[podId] || POD_COORDS['POD-2'];
  const baseJ6 = toolKind === 'squeegee' ? 90 : 0;
  const ikPod = (z, j6 = baseJ6) => solveArmIK(pod.cx, pod.cy, z, -90, j6, null, { ignoreFixtures: true, forceElbow: -1 }).joints;

  const jClear = ikPod(pod.zClear, baseJ6);
  const jSubmerged = ikPod(pod.zPick - 2, baseJ6); // Brush head at Z=622 deep inside Z=582..684 box, ARM-CAM at Z>=745 > 736 lid!
  const isVerticalMirror = toolKind === 'squeegee';

  let joints;
  let scrubbing = false;
  if (u < 0.16) {
    const k = quintic(u / 0.16);
    joints = fromJoints.map((v, i) => lerp(v, jClear[i], k));
  } else if (u < 0.26) {
    const k = quintic((u - 0.16) / 0.10);
    joints = jClear.map((v, i) => lerp(v, jSubmerged[i], k));
  } else if (u < 0.84) {
    scrubbing = true;
    const w = (u - 0.26) / 0.58; // 0..1 across ~3 s active scrub deep inside water pod
    if (isVerticalMirror) {
      // Mirror Squeegee: continuous UP & DOWN vertical strokes deep inside POD-4 against submerged scrub pad (z=620..656)
      const zOsc = pod.zPick + 14 + Math.sin(w * Math.PI * 8) * 18;
      joints = ikPod(zOsc, baseJ6);
    } else {
      // Sink Brush (POD-1), WC Brush (POD-2), Urinal Brush (POD-3): continuous J6 rotation inside water box!
      joints = [...jSubmerged];
      joints[5] = w * 1440;
    }
  } else {
    const k = quintic((u - 0.84) / 0.16);
    joints = jSubmerged.map((v, i) => lerp(v, jClear[i], k));
    if (!isVerticalMirror) joints[5] = 0;
  }

  return { joints, scrubbing, done: u >= 1, jClear };
}

/** Keep legacy signature for timeline segments while delegating cleanly */
export function evaluateToolPickupFrame(fromJoints, podId, action, tSec, durationSec = 2.0) {
  const res = evaluateDirectSwapFrame(
    fromJoints,
    action === 'drop' ? podId : null,
    action === 'pick' ? podId : null,
    tSec,
    durationSec
  );
  return { joints: res.joints, engaged: action === 'drop' ? res.swappedOld : res.pickedNew, latchActive: res.latchClosed, done: res.done };
}

// -----------------------------------------------------------------------------
// Interactive Single-Fixture Job Targets (for clicking Urinal, WC, Sink, Mirror)
// -----------------------------------------------------------------------------
export function getFixtureOperationPlan(fixtureId, poseOverride = null) {
  const ARM_Z = ARM_GEOM.d / 1000;
  if (fixtureId === 'urinal') {
    const pose = poseOverride || { x: ROOM.urinal.frontX - 0.38, z: ROOM.urinal.cz + ARM_Z, yaw: 0 };
    const xs = ROOM.urinal.x - 0.08;
    const pts = [];
    [0.06, 0.02, -0.02, -0.06].forEach((dz, i) => {
      pts.push(new THREE.Vector3(xs, i % 2 === 0 ? 0.86 : 0.66, ROOM.urinal.cz + dz));
      pts.push(new THREE.Vector3(xs, i % 2 === 0 ? 0.66 : 0.86, ROOM.urinal.cz + dz));
    });
    return { pose, pts, pitch: -15, normal: new THREE.Vector3(-1, 0.1, 0), depth: 4, podId: 'POD-3', toolKind: 'urinal' };
  }
  if (fixtureId === 'wc') {
    const pose = poseOverride || { x: ROOM.wc.frontX - 0.34, z: ROOM.wc.cz + ARM_Z, yaw: 0 };
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI * (0.64 + 0.72 * (i / 14));
      pts.push(new THREE.Vector3(ROOM.wc.cx + Math.cos(a) * 0.16, ROOM.wc.rim - 0.035, ROOM.wc.cz + Math.sin(a) * 0.12));
    }
    return { pose, pts, pitch: -68, normal: new THREE.Vector3(-0.3, 1, 0), depth: 5, podId: 'POD-2', toolKind: 'red' };
  }
  if (fixtureId === 'mirror') {
    const pose = poseOverride || { x: ROOM.sink.counterX0 - 0.20, z: ROOM.sink.basin.z + ARM_Z, yaw: 0 };
    const pts = [];
    [1.16, 1.11, 1.06].forEach((y, r) => {
      const x = ROOM.mirror.x - 0.004;
      const zA = ROOM.sink.basin.z - 0.12;
      const zB = ROOM.sink.basin.z + 0.12;
      pts.push(new THREE.Vector3(x, y, r % 2 === 0 ? zA : zB));
      pts.push(new THREE.Vector3(x, y, r % 2 === 0 ? zB : zA));
    });
    return { pose, pts, pitch: 0, normal: new THREE.Vector3(-1, 0, 0), depth: 4, podId: 'POD-4', toolKind: 'squeegee' };
  }
  // sink
  const pose = poseOverride || { x: ROOM.sink.counterX0 - 0.34, z: ROOM.sink.basin.z + ARM_Z, yaw: 0 };
  const b = ROOM.sink.basin;
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 3.5;
    const rr = 0.02 + 0.025 * (i / 16);
    pts.push(new THREE.Vector3(b.x + Math.cos(a) * rr, b.y + 0.004, b.z + Math.sin(a) * rr * 1.1));
  }
  return { pose, pts, pitch: -82, normal: new THREE.Vector3(0, 1, 0), depth: 5, podId: 'POD-1', toolKind: 'blue' };
}

// -----------------------------------------------------------------------------
// Full Washroom Mission Timeline Builder
// -----------------------------------------------------------------------------
const segs = [];
let T = 0;
let cur = { x: ROOM.dock.x + 0.12, z: ROOM.dock.z, yaw: 0 };

function drive(to, dur, flags, phase) {
  const from = { ...cur };
  const target = { x: to.x ?? from.x, z: to.z ?? from.z, yaw: to.yaw ?? from.yaw };
  segs.push({ t0: T, dur, kind: 'drive', from, to: target, flags, phase });
  T += dur;
  cur = target;
}
function dwell(dur, flags, phase) {
  segs.push({ t0: T, dur, kind: 'dwell', from: { ...cur }, to: { ...cur }, flags, phase });
  T += dur;
}
function armTask(dur, kfs, flags, phase) {
  segs.push({ t0: T, dur, kind: 'arm', from: { ...cur }, to: { ...cur }, kfs, flags, phase });
  T += dur;
}

const NAV = { scrubDown: false, mode: 'AUTONOMOUS_NAV' };
const ARM_Z = ARM_GEOM.d / 1000;
const FLOOR_APPLY = { scrubDown: true, brushes: true, spray: true, squeegee: false, mode: 'FLOOR_CLEANING', pumps: { 'TNK-CW': true, 'TNK-T1': true, 'TNK-T4': true } };
const FLOOR_RINSE = { scrubDown: true, brushes: true, spray: true, rinse: true, squeegee: true, mode: 'FLOOR_CLEANING', pumps: { 'TNK-CW': true } };
const TURN_APPLY = { ...FLOOR_APPLY, spray: false, pumps: {} };
const TURN_RINSE = { ...FLOOR_RINSE, spray: false, pumps: {} };
const DEPLOY_T = 1.6;

function pressSequence(startT, pts, pitch, normal, o) {
  const n = normal.clone().normalize();
  const kfs = [];
  let t = startT;
  const first = pts[0];
  const last = pts[pts.length - 1];
  kfs.push({ t, w: first.clone().addScaledVector(n, 0.07), pitch, press: 0, n });
  t += o.approach;
  kfs.push({ t, w: first.clone(), pitch, press: 0, n });
  t += 0.4;
  kfs.push({ t, w: first.clone(), pitch, press: o.depth, spray: o.spray[0], clean: o.clean, n });
  const dt = o.wipe / (pts.length - 1);
  for (let i = 1; i < pts.length; i++) {
    t += dt;
    const frac = i / (pts.length - 1);
    const sp = o.spray.length > 1 && frac > 0.6 ? o.spray[1] : (frac <= 0.85 ? o.spray[0] : null);
    kfs.push({ t, w: pts[i].clone(), pitch, press: o.depth, spray: sp, clean: o.clean, n });
  }
  t += 0.35;
  kfs.push({ t, w: last.clone(), pitch, press: 0, n });
  t += o.retract;
  const back = last.clone().addScaledVector(n, 0.09);
  if (o.retractUp) back.y += o.retractUp;
  kfs.push({ t, w: back, pitch, press: 0, n });
  return { kfs, tEnd: t };
}

function fixtureTask(kfsBody, tBodyEnd, flags, phase, opt = { deploy: true, stow: true }) {
  let kfs;
  let off;
  if (opt.deploy) {
    kfs = [
      { t: 0, j: HOME },
      { t: 0.4, j: DEPLOY[0] },
      { t: 0.8, j: DEPLOY[1] },
      { t: 1.2, j: DEPLOY[2] },
      { t: DEPLOY_T, j: READY },
    ];
    off = DEPLOY_T;
  } else {
    kfs = [{ t: 0, j: opt.startJ || READY }];
    off = 0;
  }
  kfsBody.forEach((k) => kfs.push({ ...k, t: k.t + off }));
  const tb = tBodyEnd + off;
  let end;
  if (opt.stow) {
    kfs.push(
      { t: tb + 1.0, j: opt.stowVia || READY },
      { t: tb + 1.4, j: DEPLOY[2] },
      { t: tb + 1.8, j: DEPLOY[1] },
      { t: tb + 2.2, j: DEPLOY[0] },
      { t: tb + 2.6, j: HOME }
    );
    end = tb + 2.7;
  } else {
    kfs.push({ t: tb + 1.0, j: opt.endJ || READY });
    end = tb + 1.1;
  }
  armTask(end, kfs, flags, phase);
}

const SCAN = { scrubDown: false, mode: 'CAMERA_INSPECTION', scan: true };
const SCAN_BACK = 0.5;
function scanAndApproach(work, name) {
  drive({ x: work.x - SCAN_BACK, z: work.z, yaw: work.yaw }, 2.6, NAV, `Drive to ${name} scan point (arm stowed)`);
  dwell(1.8, SCAN, `CAM-V1 depth scan of ${name} (~0.6 m) · check stall occupancy`);
  drive(work, 1.8, NAV, `Approach ${name} working position`);
  dwell(0.8, { ...NAV, mode: 'IDLE', occCheck: true }, 'Base locked v=0 · fail-closed occupancy check');
}

// Phase 1 — WC (Acid Descaler + Water Rinse)
const wcPlan = getFixtureOperationPlan('wc');
drive({ x: 1.2, z: 0.6, yaw: 0 }, 3.5, NAV, 'Undock (scrubber lifted, top arm stowed)');
scanAndApproach(wcPlan.pose, 'WC');
{
  const seq = pressSequence(0.9, wcPlan.pts, wcPlan.pitch, wcPlan.normal, {
    approach: 1.1, depth: 5, wipe: 5.5, retract: 0.9, spray: ['TNK-T3', 'TNK-CW'], clean: 'wc',
  });
  const preWC = { t: 0.35, l: [440, 55, 700], pitch: -30 };
  fixtureTask([preWC, ...seq.kfs], seq.tEnd, { mode: 'ARM_CLEANING', needsEmpty: true, light: true, tool: 'red' }, 'WC · WC brush scrubs inner rim (T4 Acid, then Fresh Water rinse)');
}
dwell(1.5, { ...NAV, mode: 'IDLE' }, 'Acid line flushed · segregation delay before HOCl');

// Phase 2 — Smooth 2.0 s Tool Change: WC Brush -> POD-2, Urinal Brush <- POD-3
{
  const p2 = POD_COORDS['POD-2'];
  const p3 = POD_COORDS['POD-3'];
  const kfs = [
    { t: 0, j: HOME },
    { t: 0.6, l: [p2.cx, p2.cy, p2.zClear], pitch: -90 },
    { t: 1.1, l: [p2.cx, p2.cy, p2.zPick], pitch: -90, podAction: 'drop' },
    { t: 1.7, l: [p2.cx, p2.cy, p2.zClear], pitch: -90 },
    { t: 2.3, l: [p3.cx, p3.cy, p3.zClear], pitch: -90 },
    { t: 2.9, l: [p3.cx, p3.cy, p3.zPick], pitch: -90, podAction: 'pick' },
    { t: 3.5, l: [p3.cx, p3.cy, p3.zClear], pitch: -90 },
    { t: 4.1, j: HOME },
  ];
  armTask(4.2, kfs, { mode: 'MAINTENANCE', toolChange: 'wc_to_urinal' }, 'Smooth brush exchange (~2s/pick): WC brush -> POD-2, Urinal brush <- POD-3');
}

// Phase 3 — Urinal (HOCl Sanitizer)
const urPlan = getFixtureOperationPlan('urinal');
scanAndApproach(urPlan.pose, 'urinal');
{
  const seq = pressSequence(0.9, urPlan.pts, urPlan.pitch, urPlan.normal, {
    approach: 1.1, depth: 4, wipe: 5.0, retract: 0.9, spray: ['TNK-T2'], clean: 'urinal',
  });
  fixtureTask(seq.kfs, seq.tEnd, { mode: 'ARM_CLEANING', needsEmpty: true, light: true, tool: 'urinal' }, 'Urinal · curved urinal brush scrubs & dispenses T3 HOCl sanitizer');
}

// Phase 4 — Smooth 2.0 s Tool Change: Urinal Brush -> POD-3, Mirror Squeegee <- POD-4
{
  const p3 = POD_COORDS['POD-3'];
  const p4 = POD_COORDS['POD-4'];
  const kfs = [
    { t: 0, j: HOME },
    { t: 0.6, l: [p3.cx, p3.cy, p3.zClear], pitch: -90 },
    { t: 1.1, l: [p3.cx, p3.cy, p3.zPick], pitch: -90, podAction: 'drop' },
    { t: 1.7, l: [p3.cx, p3.cy, p3.zClear], pitch: -90 },
    { t: 2.3, l: [p4.cx, p4.cy, p4.zClear], pitch: -90, j6: 90 },
    { t: 2.9, l: [p4.cx, p4.cy, p4.zPick], pitch: -90, j6: 90, podAction: 'pick' },
    { t: 3.5, l: [p4.cx, p4.cy, p4.zClear], pitch: -90, j6: 90 },
    { t: 4.1, j: HOME },
  ];
  armTask(4.2, kfs, { mode: 'MAINTENANCE', toolChange: 'urinal_to_sink' }, 'Smooth brush exchange (~2s/pick): Urinal brush -> POD-3, Squeegee <- POD-4');
}

// Phase 5 — Mirror & Sink (Neutral Cleaner + Water Rinse)
const mirrorPlan = getFixtureOperationPlan('mirror');
const sinkPlan = getFixtureOperationPlan('sink');
const PRE = (() => {
  const w = mirrorPlan.pts[0].clone().add(new THREE.Vector3(-0.07, 0, 0));
  const e = worldToRobotEng(w, mirrorPlan.pose);
  return solveArmIK(e[0], e[1], e[2], 0, 0, mirrorPlan.pose, { forceElbow: -1 }).joints;
})();
scanAndApproach(sinkPlan.pose, 'mirror & sink');
fixtureTask([], 0, { mode: 'ARM_CLEANING', needsEmpty: true, light: true, tool: 'squeegee' }, 'Top arm unfolds cleanly above counter', { deploy: true, stow: false, endJ: PRE });
drive(mirrorPlan.pose, 1.8, { ...NAV, mode: 'ARM_CLEANING', armHold: PRE, needsEmpty: true }, 'Approach counter for mirror squeegee pass');
{
  const seqM = pressSequence(0.4, mirrorPlan.pts, 0, mirrorPlan.normal, {
    approach: 1.0, depth: 4, wipe: 4.5, retract: 0.8, retractUp: 0.08, spray: ['TNK-T1'], clean: 'mirror',
  });
  seqM.kfs.forEach((k) => { k.grp = 0; });
  fixtureTask(seqM.kfs, seqM.tEnd, { mode: 'ARM_CLEANING', needsEmpty: true, light: true, tool: 'squeegee', dilute: true }, 'Mirror · squeegee wipes streak-free (T2 Neutral mist)', { deploy: false, stow: false, startJ: PRE, endJ: PRE });
}
drive(sinkPlan.pose, 1.8, { ...NAV, mode: 'ARM_CLEANING', armHold: PRE, needsEmpty: true }, 'Step back to clean sink basin');
{
  const seqS = pressSequence(1.1, sinkPlan.pts, sinkPlan.pitch, sinkPlan.normal, {
    approach: 1.1, depth: 5, wipe: 5.0, retract: 0.9, spray: ['TNK-T1', 'TNK-CW'], clean: 'sink',
  });
  fixtureTask(seqS.kfs, seqS.tEnd, { mode: 'ARM_CLEANING', needsEmpty: true, light: true, tool: 'blue', dilute: true }, 'Sink · contoured pad scrubs basin (T2 Neutral + Water rinse)', { deploy: false, stow: true, startJ: PRE, stowVia: PRE });
}

// Phase 6 — Dry Vacuum Pass + Floor Scrubbing & Rear Wiper to Drain
const LX0 = 0.30;
const LX1 = 2.00;
const SP = 0.25;
const lanes = [0, 1, 2, 3, 4, 5, 6].map((i) => -1.10 + SP * i);
function floorPass(lane, turn, label) {
  lanes.forEach((lz, i) => {
    const towardX0 = i % 2 === 0;
    drive({ x: towardX0 ? LX0 : LX1 }, 4.2, lane, `${label} · lane ${i + 1}/7`);
    if (i < lanes.length - 1) drive({ z: lanes[i + 1], yaw: towardX0 ? 0 : Math.PI }, 1.6, turn, `${label} · lane turn`);
  });
}
drive({ x: LX1, z: lanes[0], yaw: Math.PI }, 4.5, NAV, 'Drive to floor start (arm stowed)');
drive({ x: LX0, z: lanes[0], yaw: Math.PI }, 4.0, { scrubDown: false, dryVacuum: true, mode: 'DRY_VACUUM' }, 'Dry vacuum pass · nozzle extends & sucks dust into bottom box');
drive({ x: LX1, z: lanes[0], yaw: Math.PI }, 4.0, NAV, 'Dry vacuum nozzle retracts cleanly inside base');
floorPass(FLOOR_APPLY, TURN_APPLY, 'Floor pass 1: T2 Neutral + T5 Fragrance sprayed & circular scrubbed');
floorPass(FLOOR_RINSE, TURN_RINSE, 'Floor pass 2: Fresh water rinse + circular scrub + rear wiper to drain');
dwell(2.2, { ...TURN_RINSE, brushes: false }, 'Draining · rear wiper channels last water into floor drain');

// Phase 7 — Dock
drive({ x: 0.75, z: 0.0, yaw: Math.PI * 2 }, 3.2, NAV, 'Turn & align with dock');
drive({ x: ROOM.dock.x + 0.12, z: ROOM.dock.z, yaw: Math.PI * 2 }, 3.2, NAV, 'Docking (reverse in)');
dwell(1.2, { ...NAV, mode: 'IDLE' }, 'Docked · mission complete');

export const MISSION_DURATION = T;
export const MISSION_SEGMENTS = segs;

function taskElbow(seg, pose, grp = 0) {
  seg._elbow = seg._elbow || {};
  if (seg._elbow[grp] !== undefined) return seg._elbow[grp];
  let best = -1;
  let bestPen = Infinity;
  [-1, 1].forEach((sg) => {
    let pen = 0;
    seg.kfs.forEach((k) => {
      if ((k.grp || 0) !== grp) return;
      if (k.w) {
        const e = worldToRobotEng(k.w, pose);
        pen += solveArmIK(e[0], e[1], e[2], k.pitch, 0, pose, { forceElbow: sg }).pen;
      } else if (k.l) {
        pen += solveArmIK(k.l[0], k.l[1], k.l[2], k.pitch, 0, null, { forceElbow: sg, ignoreFixtures: true }).pen;
      }
    });
    if (pen < bestPen) { bestPen = pen; best = sg; }
  });
  seg._elbow[grp] = best;
  return best;
}

function kfJoints(kf, pose, elbow) {
  if (kf.j) return { joints: kf.j, reachable: true, pen: 0 };
  if (kf.l) return solveArmIK(kf.l[0], kf.l[1], kf.l[2], kf.pitch, kf.j6 || 0, null, { ignoreFixtures: true, forceElbow: elbow });
  const e = worldToRobotEng(kf.w, pose);
  return solveArmIK(e[0], e[1], e[2], kf.pitch, kf.j6 || 0, pose, { forceElbow: elbow });
}

function evalArm(seg, tl, pose) {
  const kfs = seg.kfs;
  let i = 0;
  while (i < kfs.length - 1 && tl > kfs[i + 1].t) i++;
  const A = kfs[i];
  const B = kfs[Math.min(i + 1, kfs.length - 1)];
  const elbowA = taskElbow(seg, pose, A.grp || 0);
  const elbowB = taskElbow(seg, pose, B.grp || 0);
  const u = Math.max(0, Math.min(1, (tl - A.t) / Math.max(1e-6, B.t - A.t)));
  let joints;
  let press = 0;
  let reachable = true;
  let pen = 0;
  let spray = null;
  let clean = null;
  if (A.w && B.w) {
    const w = A.w.clone().lerp(B.w, u);
    const pitch = lerp(A.pitch, B.pitch, u);
    press = lerp(A.press, B.press, u);
    if (A.n && press > 0) w.addScaledVector(A.n, -press * 0.001);
    const e = worldToRobotEng(w, pose);
    const ik = solveArmIK(e[0], e[1], e[2], pitch, 0, pose, { forceElbow: elbowA });
    joints = ik.joints;
    reachable = ik.reachable && ik.inLimits;
    pen = ik.pen;
    spray = A.press > 0 && B.press > 0 ? A.spray : null;
    clean = A.press > 0 && B.press > 0 ? A.clean : null;
  } else if (A.l && B.l) {
    const l = A.l.map((v, k) => lerp(v, B.l[k], quintic(u)));
    const ik = solveArmIK(l[0], l[1], l[2], A.pitch, 0, null, { ignoreFixtures: true, forceElbow: elbowA });
    joints = ik.joints;
    pen = ik.pen;
  } else {
    const ja = kfJoints(A, pose, elbowA).joints;
    const jb = kfJoints(B, pose, elbowB).joints;
    const su = quintic(u);
    joints = ja.map((v, k) => lerp(v, jb[k], su));
    pen = armPenalty(joints, pose);
  }
  const podAction = A.podAction || null;
  return { joints, press, reachable, pen, spray, clean, door: 0, podAction };
}

function toolStateAt(segIdx, seg, tl) {
  const tc1 = segs.findIndex((s) => s.flags && s.flags.toolChange === 'wc_to_urinal');
  const tc2 = segs.findIndex((s) => s.flags && s.flags.toolChange === 'urinal_to_sink');
  let tool = 'red';
  let pods = { 'POD-1': true, 'POD-2': false, 'POD-3': true, 'POD-4': true };
  if (segIdx === tc1) {
    const dropT = seg.kfs.find((k) => k.podAction === 'drop').t;
    const pickT = seg.kfs.find((k) => k.podAction === 'pick').t;
    if (tl < dropT) { tool = 'red'; pods = { 'POD-1': true, 'POD-2': false, 'POD-3': true, 'POD-4': true }; }
    else if (tl < pickT) { tool = null; pods = { 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true }; }
    else { tool = 'urinal'; pods = { 'POD-1': true, 'POD-2': true, 'POD-3': false, 'POD-4': true }; }
  } else if (segIdx > tc1 && segIdx < tc2) {
    tool = 'urinal';
    pods = { 'POD-1': true, 'POD-2': true, 'POD-3': false, 'POD-4': true };
  } else if (segIdx === tc2) {
    const dropT = seg.kfs.find((k) => k.podAction === 'drop').t;
    const pickT = seg.kfs.find((k) => k.podAction === 'pick').t;
    if (tl < dropT) { tool = 'urinal'; pods = { 'POD-1': true, 'POD-2': true, 'POD-3': false, 'POD-4': true }; }
    else if (tl < pickT) { tool = null; pods = { 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': true }; }
    else { tool = 'squeegee'; pods = { 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': false }; }
  } else if (segIdx > tc2) {
    tool = seg.flags?.tool || 'blue';
    pods = tool === 'squeegee'
      ? { 'POD-1': true, 'POD-2': true, 'POD-3': true, 'POD-4': false }
      : { 'POD-1': false, 'POD-2': true, 'POD-3': true, 'POD-4': true };
  }
  return { tool, pods };
}

export function getMissionFrame(t) {
  const tc = Math.max(0, Math.min(MISSION_DURATION - 1e-6, t));
  let segIdx = 0;
  for (let k = 0; k < segs.length; k++) {
    if (tc >= segs[k].t0 && tc < segs[k].t0 + segs[k].dur) { segIdx = k; break; }
  }
  const seg = segs[segIdx];
  const u = (tc - seg.t0) / seg.dur;
  const su = smooth(u);
  const dsu = (6 * u * (1 - u)) / seg.dur;
  const f = seg.from;
  const g = seg.to;
  const pose = { x: lerp(f.x, g.x, su), z: lerp(f.z, g.z, su), yaw: lerp(f.yaw, g.yaw, su) };
  const vx = (g.x - f.x) * dsu;
  const vz = (g.z - f.z) * dsu;
  const yawRate = (g.yaw - f.yaw) * dsu;
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  const lx = vx * c - vz * s;
  const ly = -(vx * s + vz * c);
  let speed = Math.hypot(lx, ly);
  let steer = speed > 1e-4 ? Math.atan2(ly, lx) * R2D : 0;
  if (steer > 90) { steer -= 180; speed = -speed; }
  if (steer < -90) { steer += 180; speed = -speed; }

  const fl = seg.flags || {};
  const ts = toolStateAt(segIdx, seg, tc - seg.t0);
  const frame = {
    phase: seg.phase,
    segIndex: segIdx,
    kind: seg.kind,
    mode: fl.mode || 'IDLE',
    pose,
    speed,
    yawRate,
    steerDeg: Math.round(steer),
    scrubDown: Boolean(fl.scrubDown),
    dryVacuum: Boolean(fl.dryVacuum),
    squeegeeDown: Boolean(fl.squeegee),
    rinse: Boolean(fl.rinse),
    scan: Boolean(fl.scan),
    brushesOn: Boolean(fl.brushes),
    sprayOn: Boolean(fl.spray),
    pumps: { ...(fl.pumps || {}) },
    needsEmpty: Boolean(fl.needsEmpty),
    occCheck: Boolean(fl.occCheck),
    light: false,
    shutterWanted: false,
    door: 0,
    podTools: ts.pods,
    tool: ts.tool,
    arm: { joints: HOME, press: 0, reachable: true, pen: 0, spray: null, clean: null, podAction: null },
  };
  if (fl.armHold) {
    frame.arm = { ...frame.arm, joints: fl.armHold };
    frame.shutterWanted = true;
    frame.light = true;
  }
  if (seg.kind === 'arm') {
    const a = evalArm(seg, tc - seg.t0, pose);
    frame.arm = a;
    frame.shutterWanted = Boolean(fl.needsEmpty);
    frame.light = Boolean(fl.light);
    if (a.spray) {
      frame.pumps[a.spray] = true;
      if (fl.dilute && a.spray === 'TNK-T1') frame.pumps['TNK-CW'] = true;
    }
  }
  return frame;
}
