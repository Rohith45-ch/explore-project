import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Minimal DOM stub for canvas label textures in Node.js
const noop = () => {};
if (!globalThis.document) {
  globalThis.document = {
    createElement: () => ({
      width: 256,
      height: 128,
      getContext: () => ({
        fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
        fillRect: noop, strokeRect: noop, fillText: noop,
      }),
    }),
  };
}

import * as THREE from 'three';
import { buildRobotAssembly, ARM_PRESETS } from '../src/geometry/robotAssembly.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const parts = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/data/parts.json'), 'utf8'));

const robot = buildRobotAssembly();
robot.arm.setJoints(ARM_PRESETS.stowed);
robot.setCoverOpacity(100);
robot.setExplode(0);
robot.root.updateMatrixWorld(true);

// 1. Parts JSON <-> 3D mesh group parity
const jsonIds = new Set(parts.map((p) => p.id));
const meshIds = new Set(Object.keys(robot.partMap));
const missingIn3D = [...jsonIds].filter((id) => !meshIds.has(id));
const extraIn3D = [...meshIds].filter((id) => !jsonIds.has(id));

console.log(`Parts catalog: ${parts.length} entries | 3D part groups: ${meshIds.size}`);
console.log(`Missing in 3D: ${missingIn3D.length ? missingIn3D.join(', ') : 'NONE'}`);
console.log(`Extra in 3D:   ${extraIn3D.length ? extraIn3D.join(', ') : 'NONE'}`);

// 2. Envelope check in stowed pose (target 640 x 430 x 1120 mm, tolerance +/-2 mm)
const box = new THREE.Box3().setFromObject(robot.root);
const minX = box.min.x * 1000;
const maxX = box.max.x * 1000;
const minY = -box.max.z * 1000;
const maxY = -box.min.z * 1000;
const minZ = box.min.y * 1000;
const maxZ = box.max.y * 1000;

const lenX = maxX - minX;
const widY = maxY - minY;
const hgtZ = maxZ - minZ;

console.log('\nStowed Robot Envelope (Engineering mm):');
console.log(`  X (Length): ${minX.toFixed(2)} .. ${maxX.toFixed(2)} mm => ${lenX.toFixed(2)} mm (target 640 +/-2)`);
console.log(`  Y (Width):  ${minY.toFixed(2)} .. ${maxY.toFixed(2)} mm => ${widY.toFixed(2)} mm (target 430 +/-2)`);
console.log(`  Z (Height): ${minZ.toFixed(2)} .. ${maxZ.toFixed(2)} mm => ${hgtZ.toFixed(2)} mm (target 1120 +/-2)`);

const tol = 2.0;
const envOk =
  Math.abs(lenX - 640) <= tol &&
  Math.abs(widY - 430) <= tol &&
  Math.abs(hgtZ - 1120) <= tol &&
  minX >= -322 && maxX <= 322 &&
  minY >= -217 && maxY <= 217 &&
  minZ >= -2 && maxZ <= 1122;

if (missingIn3D.length || extraIn3D.length || !envOk) {
  console.error('\nFAIL: Envelope or parts parity check failed.');
  process.exit(1);
}
console.log('\nPASS: Envelope 640 x 430 x 1120 mm (+/-2 mm) and 1:1 parts parity verified.');
