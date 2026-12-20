// Offline mission checks: IK accuracy, reach, arm collision (IK model + mesh clash),
// joint speed, static joint torque vs RobStride ratings, and tip-over margin.
const noop = () => {};
globalThis.document = { createElement: () => ({ width:128,height:128,getContext:()=>({fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,roundRect:noop,fill:noop,stroke:noop,measureText:()=>({width:10}),moveTo:noop,lineTo:noop,arc:noop,closePath:noop,createRadialGradient:()=>({addColorStop:noop}),ellipse:noop,drawImage:noop,getImageData:()=>({data:[]}),clearRect:noop}) }) };
import fs from 'node:fs';
import * as THREE from 'three';
import { buildCompleteRobot } from '../src/models/robotBuilder.js';
import { clash } from './check_clash.mjs';
const { getMissionFrame, MISSION_DURATION, MISSION_SEGMENTS, solveArmIK, armChainPoints } = await import('../src/sim/missionCycle.js');
const DB = JSON.parse(fs.readFileSync(new URL('../../REV3_COMPONENT_DATABASE.json', import.meta.url)));
const r = buildCompleteRobot();
console.log('duration', MISSION_DURATION.toFixed(1), 's · segments', MISSION_SEGMENTS.length);
for (const [tx,ty,tz,p] of [[700,0,700,-90],[800,100,1100,0],[500,-80,400,-70],[235,-110,640,-90]]) {
  const ik = solveArmIK(tx,ty,tz,p); r.setArmJoints(ik.joints); const fk = r.getArmForwardKinematics();
  const err = Math.hypot(fk.tip_mm[0]-tx, fk.tip_mm[1]-ty, fk.tip_mm[2]-tz);
  console.log(`IK (${tx},${ty},${tz}) err ${err.toFixed(2)} mm reach ${ik.reachable}`);
}
const unreach = new Map(), pen = new Map(); let worst = 0, wt = 0, prev = null;
for (let t = 0; t < MISSION_DURATION; t += 0.05) {
  const f = getMissionFrame(t);
  if (f.kind === 'arm') {
    if (!f.arm.reachable) unreach.set(f.phase, (unreach.get(f.phase) || 0) + 1);
    if (f.arm.pen > 0) pen.set(f.phase, Math.max(pen.get(f.phase) || 0, f.arm.pen));
  }
  const j = f.arm.joints;
  if (prev) { const d = Math.max(...j.map((v, k) => Math.abs(v - prev[k]))); if (d > worst) { worst = d; wt = t; } }
  prev = j;
}
console.log('unreachable:', [...unreach.entries()].map(([k,n])=>`${k} (${n})`).join(' | ') || 'none');
console.log('IK-model collisions (max pts):', [...pen.entries()].map(([k,n])=>`${k}: ${n}`).join(' | ') || 'none');
console.log(`max joint speed: ${(worst/0.05).toFixed(0)} deg/s at t=${wt.toFixed(2)} (RS04 no-load 200 rpm = 1200 deg/s)`);
// Mesh clash vs robot internals, sampled every 0.5 s during arm segments
const clashes = new Map();
for (let t = 0; t < MISSION_DURATION; t += 0.5) {
  const f = getMissionFrame(t); if (f.kind !== 'arm') continue;
  const h = clash(f.arm.joints, null, true);
  for (const k of h.keys()) clashes.set(k, (clashes.get(k)||[]).concat([t.toFixed(1)]));
}
console.log('mesh clash with robot body:', [...clashes.entries()].map(([k,ts])=>`${k} @ ${ts.slice(0,4).join(',')}${ts.length>4?'…':''}`).join(' | ') || 'none');
// Static gravity torque (planar) using DB masses; RobStride rated: RS04 40, RS03 21, RS02 7 N·m
const m = (id) => DB.components.find(c=>c.id===id)?.mass_kg || 0;
const masses = { J3: m('ARM-J3'), J4: m('ARM-J4'), L1: m('ARM-L1'), L2B: m('ARM-L2B'), J5: m('ARM-J5'), J6: m('ARM-J6'), tool: m('ARM-CPL')+m('ARM-CAM')+m('ARM-SHT')+m('ARM-TOOL') };
function torques(j, Fpress = 0) {
  const P = armChainPoints(j); const g = 9.81;
  const along = (A,B,u)=>[A[0]+(B[0]-A[0])*u, A[2]+(B[2]-A[2])*u];
  const items = [[masses.L1, along(P[0],P[1],0.5)], [masses.J3, along(P[0],P[1],1)], [masses.J4, along(P[1],P[2],0.35)], [masses.L2B, along(P[1],P[2],0.65)], [masses.J5+masses.J6, along(P[1],P[2],1)], [masses.tool, along(P[2],P[3],0.5)]];
  const rh = (p)=>Math.hypot(p[0]-135, 0); // horizontal lever approx in arm plane
  const horiz = (p, piv) => Math.abs(Math.hypot(p[0]-armChainPoints(j)[0][0], 0) ) ;
  const lever = (p, pivot) => { const c=Math.cos(j[0]*Math.PI/180); return Math.abs((p[0]-pivot[0])/ (Math.abs(c)>0.2?1:1)); };
  const tq = (pivot, from) => items.slice(from).reduce((a,[mm,p])=>a+mm*g*Math.abs(p[0]-pivot[0])/1000,0) + Fpress*Math.hypot(P[3][0]-pivot[0],P[3][2]-pivot[2])/1000;
  return { J2: tq([P[0][0],0,P[0][2]],0), J3: tq([P[1][0],0,P[1][2]],2), J5: tq([P[2][0],0,P[2][2]],5) };
}
let tmax = {J2:0,J3:0,J5:0};
for (let t = 0; t < MISSION_DURATION; t += 0.25) { const f = getMissionFrame(t); const q = torques(f.arm.joints, f.arm.press>0?20:0); for (const k in tmax) tmax[k]=Math.max(tmax[k], q[k]); }
const ext = torques([0,0,0,0,0,0], 0), extP = torques([0,0,0,0,0,0], 20);
console.log(`gravity torque, arm fully horizontal: J2 ${ext.J2.toFixed(1)} N·m (RS04 rated 40) · J3 ${ext.J3.toFixed(1)} (RS03 rated 21) · J5 ${ext.J5.toFixed(2)} (RS02 rated 7)`);
console.log(`  + 20 N press at tip:          J2 ${extP.J2.toFixed(1)} · J3 ${extP.J3.toFixed(1)} · J5 ${extP.J5.toFixed(2)}`);
console.log(`mission max (20 N press assumed while pressing): J2 ${tmax.J2.toFixed(1)} · J3 ${tmax.J3.toFixed(1)} · J5 ${tmax.J5.toFixed(2)} N·m`);
// Tip-over margin over the mission, tanks FULL and tanks EMPTY
const full = { 'TNK-T1':1,'TNK-T2':1,'TNK-T3':1,'TNK-T4':1,'TNK-CW':1 }, empty = { 'TNK-T1':0,'TNK-T2':0,'TNK-T3':0,'TNK-T4':0,'TNK-CW':0 };
for (const [name, lv] of [['full', full], ['empty', empty]]) {
  let minM = 1e9, at = 0, cgAt = null, mass = 0;
  for (let t = 0; t < MISSION_DURATION; t += 0.5) { const f = getMissionFrame(t); r.setArmJoints(f.arm.joints); const e = r.computeEstimatedDynamicCG(DB, lv); if (e.minMargin_mm < minM) { minM = e.minMargin_mm; at = t; cgAt = e.cg_mm; mass = e.totalMass_kg; } }
  console.log(`stability (tanks ${name}): min static margin ${minM.toFixed(0)} mm at t=${at.toFixed(1)} · CG (${cgAt.map(v=>v.toFixed(0)).join(', ')}) mm · ${mass.toFixed(1)} kg`);
}
for (const s of MISSION_SEGMENTS) console.log(s.t0.toFixed(1).padStart(6), s.dur.toFixed(1).padStart(5), s.kind.padEnd(5), s.phase);
