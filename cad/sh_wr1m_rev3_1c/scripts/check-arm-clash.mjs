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

const robot = buildRobotAssembly();

const isArmPart = (id) =>
  ['ARM-J1', 'ARM-J2', 'ARM-J3', 'ARM-J4', 'ARM-J5', 'ARM-J6', 'ARM-CAM', 'ARM-SHT', 'LGT-ARM'].includes(id);

const isExcludedObstacle = (id) => id === 'STR-03' || id.startsWith('RTE-');

let totalClashes = 0;

console.log('--- ARM CLASH VERIFICATION (ALL PRESET POSES) ---');
for (const [poseName, angles] of Object.entries(ARM_PRESETS)) {
  robot.arm.setJoints(angles);
  robot.root.updateMatrixWorld(true);

  const obstacleBoxes = [];
  robot.root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const id = obj.userData.partId;
    if (!id || isArmPart(id) || isExcludedObstacle(id) || obj.userData.isPodTool) return;
    const box = new THREE.Box3().setFromObject(obj);
    box.expandByScalar(-0.001); // 1 mm surface-contact tolerance
    if (!box.isEmpty()) obstacleBoxes.push({ id, name: obj.name, box });
  });

  const hits = new Map();
  const v = new THREE.Vector3();

  robot.root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const id = obj.userData.partId;
    if (!id || !isArmPart(id)) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      for (const obs of obstacleBoxes) {
        if (obs.box.containsPoint(v)) {
          // J1 seat on ARM-MNT is allowed
          if (obs.id === 'ARM-MNT' && id === 'ARM-J1') continue;
          const key = `${id} x ${obs.id} (${obs.name})`;
          hits.set(key, (hits.get(key) || 0) + 1);
        }
      }
    }
  });

  const tip = robot.arm.getToolTipEngMm();
  const status = hits.size === 0 ? 'NO CLASH' : [...hits.entries()].map(([k, n]) => `${k}[${n}]`).join(', ');
  console.log(`  [${poseName}] Tip=(${tip.map((n) => n.toFixed(1)).join(', ')}) mm => ${status}`);
  if (hits.size > 0) totalClashes += hits.size;
}

// FK Verification at fully extended [0,0,0,0,0,0]
robot.arm.setJoints(ARM_PRESETS['fully extended']);
const fkExt = robot.arm.getToolTipEngMm();
const expected = [943, 100, 960];
const fkErr = Math.hypot(fkExt[0] - expected[0], fkExt[1] - expected[1], fkExt[2] - expected[2]);
console.log(`\n--- FK CHECK (FULLY EXTENDED) ---`);
console.log(`  Measured: (${fkExt.map((n) => n.toFixed(3)).join(', ')}) mm`);
console.log(`  Expected: (${expected.join(', ')}) mm | Error: ${fkErr.toFixed(4)} mm`);

if (totalClashes > 0 || fkErr > 0.1) {
  console.error('\nFAIL: Arm clash or FK check failed.');
  process.exit(1);
}
console.log('\nPASS: All preset poses NO CLASH and FK exact.');
