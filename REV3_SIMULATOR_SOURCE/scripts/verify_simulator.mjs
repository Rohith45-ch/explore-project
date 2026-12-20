import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const noop = () => {};
globalThis.document = {
  createElement: () => ({
    width: 128,
    height: 128,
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

console.log('--- 1. DATABASE <-> SIMULATOR 3D COMPONENT COVERAGE ---');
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
console.log(`X (Length): ${minX.toFixed(1)} .. ${maxX.toFixed(1)} mm (${(maxX - minX).toFixed(1)} mm) [Target 600 mm]`);
console.log(`Y (Width):  ${minY.toFixed(1)} .. ${maxY.toFixed(1)} mm (${(maxY - minY).toFixed(1)} mm) [Target 406 mm]`);
console.log(`Z (Height): ${minZ.toFixed(1)} .. ${maxZ.toFixed(1)} mm (${(maxZ - minZ).toFixed(1)} mm) [Target <= 1015 mm]`);

console.log('\n--- 3. ARM FORWARD KINEMATICS & DYNAMIC CG SANITY CHECK ---');
const fkStowed = robot.getArmForwardKinematics();
console.log(`Stowed Tip FK: (${fkStowed.tip_mm.map((v) => v.toFixed(1)).join(', ')}) mm`);
robot.setArmJoints([0, 0, 0, 0, 0, 0], true);
const fkExt = robot.getArmForwardKinematics();
console.log(`Extended Tip FK: (${fkExt.tip_mm.map((v) => v.toFixed(1)).join(', ')}) mm`);
const cgEst = robot.computeEstimatedDynamicCG(db, { 'TNK-CW': 1, 'TNK-T1': 1, 'TNK-T2': 1, 'TNK-T3': 1, 'TNK-T4': 1 });
console.log(`Extended Full CG Est: (${cgEst.cg_mm.map((v) => v.toFixed(1)).join(', ')}) mm | Mass: ${cgEst.totalMass_kg.toFixed(2)} kg`);

const htmlPath = path.join(projectRoot, 'REV3_ADVANCED_ROBOT_SIMULATOR.html');
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const hasExternalLink = /https?:\/\/(?!www\.w3\.org)/i.test(html);
  console.log(`\nStandalone HTML: ${(html.length / 1024).toFixed(1)} KB | External network URLs: ${hasExternalLink ? 'FOUND' : 'NONE (100% OFFLINE)'}`);
}

if (missingIn3D.length || extraIn3D.length || Math.abs(maxX - minX - 600) > 2 || Math.abs(maxY - minY - 406) > 2 || (maxZ - minZ) > 1015) {
  process.exitCode = 1;
}
