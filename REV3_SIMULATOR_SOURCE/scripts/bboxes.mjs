const noop = () => {};
globalThis.document = { createElement: () => ({ width:128,height:128,getContext:()=>({fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,roundRect:noop,fill:noop,stroke:noop,measureText:()=>({width:10}),moveTo:noop,lineTo:noop,arc:noop,closePath:noop}) }) };
import * as THREE from 'three';
import { buildCompleteRobot } from '../src/models/robotBuilder.js';
const r = buildCompleteRobot(); r.root.updateMatrixWorld(true);
for (const [id,g] of Object.entries(r.componentMap)) {
  const b = new THREE.Box3().setFromObject(g); if (b.isEmpty()) {console.log(id,'EMPTY');continue;}
  const f=v=>Math.round(v*1000);
  console.log(id.padEnd(12), 'x',f(b.min.x),f(b.max.x),' y',f(-b.max.z),f(-b.min.z),' z',f(b.min.y),f(b.max.y));
}
