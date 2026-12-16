import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const noop = () => {};
globalThis.document = {
  createElement: () => ({
    width: 64,
    height: 64,
    getContext: () => ({
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
      fillRect: noop, strokeRect: noop, fillText: noop, beginPath: noop, roundRect: noop, fill: noop, stroke: noop,
    }),
  }),
};

import * as THREE from 'three';
import { buildCompleteRobot } from '../src/models/robotBuilder.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');
const db = JSON.parse(fs.readFileSync(path.join(projectRoot, 'REV3_COMPONENT_DATABASE.json'), 'utf8'));

const robot = buildCompleteRobot();
robot.root.updateMatrixWorld(true);

console.log('--- 1. DATABASE <-> 3D COMPONENT COVERAGE ---');
const missingIn3D = db.components.filter((c) => !robot.componentMap[c.id]).map((c) => c.id);
const extraIn3D = Object.keys(robot.componentMap).filter((id) => !db.components.some((c) => c.id === id));
console.log(`DB components: ${db.components.length}, 3D components: ${Object.keys(robot.componentMap).length}`);
console.log(`Missing in 3D: ${missingIn3D.length ? missingIn3D.join(', ') : 'NONE'}`);
console.log(`Extra in 3D: ${extraIn3D.length ? extraIn3D.join(', ') : 'NONE'}`);

console.log('\n--- 2. OVERALL ASSEMBLED ENVELOPE CHECK (STOWED) ---');
const totalBox = new THREE.Box3().setFromObject(robot.root);
const minX = totalBox.min.x * 1000, maxX = totalBox.max.x * 1000;
const minZ = totalBox.min.y * 1000, maxZ = totalBox.max.y * 1000;
const minY = -totalBox.max.z * 1000, maxY = -totalBox.min.z * 1000;
console.log(`X (Length): ${minX.toFixed(1)} .. ${maxX.toFixed(1)} mm (${(maxX - minX).toFixed(1)} mm) [Target -320..+320 = 640 mm]`);
console.log(`Y (Width):  ${minY.toFixed(1)} .. ${maxY.toFixed(1)} mm (${(maxY - minY).toFixed(1)} mm) [Target -215..+215 = 430 mm]`);
console.log(`Z (Height): ${minZ.toFixed(1)} .. ${maxZ.toFixed(1)} mm (${(maxZ - minZ).toFixed(1)} mm) [Target 0..1120 = 1120 mm]`);

console.log('\n--- 3. INDIVIDUAL COMPONENT ENVELOPE & BRUSH CLEARANCE CHECK ---');
const outOfBounds = [];
Object.entries(robot.componentMap).forEach(([id, grp]) => {
  const b = new THREE.Box3().setFromObject(grp);
  const bx0 = b.min.x * 1000, bx1 = b.max.x * 1000;
  const bz0 = b.min.y * 1000, bz1 = b.max.y * 1000;
  const by0 = -b.max.z * 1000, by1 = -b.min.z * 1000;
  if (bx0 < -325 || bx1 > 325 || by0 < -220 || by1 > 220 || bz0 < -2 || bz1 > 1125) {
    outOfBounds.push({ id, x: [bx0.toFixed(1), bx1.toFixed(1)], y: [by0.toFixed(1), by1.toFixed(1)], z: [bz0.toFixed(1), bz1.toFixed(1)] });
  }
});
console.log(`Out-of-envelope components: ${outOfBounds.length ? JSON.stringify(outOfBounds) : 'NONE'}`);

// Check brush-to-brush pairwise distances
const brushCenters = [1, 2, 3, 4].map((i) => {
  const b = new THREE.Box3().setFromObject(robot.componentMap[`SCR-BRUSH-${i}`]);
  const c = new THREE.Vector3();
  b.getCenter(c);
  return { id: `SCR-BRUSH-${i}`, x: c.x * 1000, y: -c.z * 1000 };
});
for (let i = 0; i < brushCenters.length; i++) {
  for (let j = i + 1; j < brushCenters.length; j++) {
    const d = Math.hypot(brushCenters[i].x - brushCenters[j].x, brushCenters[i].y - brushCenters[j].y);
    console.log(`Brush distance ${brushCenters[i].id} <-> ${brushCenters[j].id}: ${d.toFixed(1)} mm (diam 88 mm -> gap ${(d - 88).toFixed(1)} mm)`);
  }
}

// Verify GLB header & glTF node count
const glb = fs.readFileSync(path.join(projectRoot, 'REV3_EXPORTS/hybrid_robot_rev3.glb'));
const magic = glb.toString('ascii', 0, 4);
const version = glb.readUInt32LE(4);
const gltf = JSON.parse(fs.readFileSync(path.join(projectRoot, 'REV3_EXPORTS/hybrid_robot_rev3.gltf'), 'utf8'));
console.log(`\nGLB Header: magic=${magic}, version=${version}, length=${glb.length} bytes`);
console.log(`glTF Nodes: ${gltf.nodes.length}, Meshes: ${gltf.meshes.length}`);
