// Arm-vs-robot clash check: arm mesh vertices tested against per-mesh boxes of all
// non-arm robot meshes (shell, door, cable/tube routing excluded). Usage: node check_clash.mjs [j1,j2,...]
const noop = () => {};
globalThis.document = { createElement: () => ({ width:128,height:128,getContext:()=>({fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,roundRect:noop,fill:noop,stroke:noop,measureText:()=>({width:10}),moveTo:noop,lineTo:noop,arc:noop,closePath:noop}) }) };
import * as THREE from 'three';
import { buildCompleteRobot } from '../src/models/robotBuilder.js';
const r = buildCompleteRobot();
const ARM = (id) => (id.startsWith('ARM-') && id !== 'ARM-MNT' && id !== 'ARM-REST' && id !== 'ARM-SLEEVE' && id !== 'ARM-HOSE-6') || id === 'LGT-ARM';
const SKIP = (id) => id === 'STR-03' || id === 'STR-BASE' || id === 'STR-DOOR' || id === 'ARM-SLEEVE' || id === 'ARM-HOSE-6' || id.startsWith('RTE-');
export function clash(joints, label, quiet = false) {
  r.setArmJoints(joints, false); r.root.updateMatrixWorld(true);
  const boxes = [];
  r.root.traverse((o) => { if (!o.isMesh || !o.geometry) return; const id = o.userData.componentId; if (!id || ARM(id) || SKIP(id) || o.userData.isPodTool) return;
    const b = new THREE.Box3().setFromObject(o); b.expandByScalar(-0.0015); if (!b.isEmpty()) boxes.push([id, b, o.name]); });
  const hits = new Map(); const v = new THREE.Vector3();
  r.root.traverse((o) => { if (!o.isMesh || !o.geometry) return; const id = o.userData.componentId; if (!id || !ARM(id)) return;
    const pos = o.geometry.attributes.position; if (!pos) return;
    for (let i = 0; i < pos.count; i += 1) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      for (const [bid, b] of boxes) if (b.containsPoint(v)) { if (bid === 'ARM-MNT' && ['ARM-J1','ARM-L0','ARM-J2'].includes(id)) continue; const k = id + ' x ' + bid; hits.set(k, (hits.get(k) || 0) + 1); } } });
  if (!quiet) console.log(label, hits.size ? [...hits.entries()].map(([k, n]) => `${k}(${n})`).join(', ') : 'NO CLASH');
  return hits;
}
const arg = process.argv[2];
if (process.argv[1].endsWith('check_clash.mjs') && arg) clash(arg.split(',').map(Number), 'custom');
else if (process.argv[1].endsWith('check_clash.mjs')) clash([0, 156, -158, 0, -88, 0], 'HOME');
