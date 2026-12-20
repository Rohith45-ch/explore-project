import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

const noop = () => {};
class StubCanvas {
  constructor() {
    this.width = 256;
    this.height = 128;
  }
  getContext() {
    return {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
      fillRect: noop, strokeRect: noop, fillText: noop, translate: noop, scale: noop, drawImage: noop,
    };
  }
  toBlob(cb, type = 'image/png') {
    cb(new Blob([TINY_PNG], { type }));
  }
  async convertToBlob(opts = {}) {
    return new Blob([TINY_PNG], { type: opts.type || 'image/png' });
  }
  toDataURL() {
    return `data:image/png;base64,${TINY_PNG.toString('base64')}`;
  }
}

globalThis.HTMLCanvasElement = StubCanvas;
globalThis.HTMLImageElement = class StubImage {};
globalThis.OffscreenCanvas = StubCanvas;
globalThis.document = {
  createElement: () => new StubCanvas(),
  createElementNS: () => new StubCanvas(),
};
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close: noop });

if (!globalThis.FileReader) {
  globalThis.FileReader = class FileReader {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer();
      if (this.onloadend) this.onloadend();
    }
    async readAsDataURL(blob) {
      const buf = Buffer.from(await blob.arrayBuffer());
      const mime = blob.type || 'application/octet-stream';
      this.result = `data:${mime};base64,${buf.toString('base64')}`;
      if (this.onloadend) this.onloadend();
    }
  };
}

import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { buildRobotAssembly, ARM_PRESETS } from '../src/geometry/robotAssembly.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const robot = buildRobotAssembly();
robot.arm.setJoints(ARM_PRESETS.stowed);
robot.setCoverOpacity(100);
robot.setExplode(0);
robot.root.updateMatrixWorld(true);

const exporter = new GLTFExporter();
const glbBuffer = await new Promise((resolve, reject) => {
  exporter.parse(
    robot.root,
    (res) => resolve(res),
    (err) => reject(err),
    { binary: true }
  );
});

const outPath = path.join(distDir, 'SH-WR1M_robot.glb');
fs.writeFileSync(outPath, Buffer.from(glbBuffer));
console.log(`Exported GLB: ${outPath} (${(Buffer.byteLength(glbBuffer) / 1024).toFixed(1)} KB)`);

const loader = new GLTFLoader();
const reloaded = await new Promise((resolve, reject) => {
  const bytes = fs.readFileSync(outPath);
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  loader.parse(ab, '', resolve, reject);
});

let meshCount = 0;
reloaded.scene.traverse((obj) => {
  if (obj.isMesh) meshCount += 1;
});
const box = new THREE.Box3().setFromObject(reloaded.scene);
const sizeMm = [
  (box.max.x - box.min.x) * 1000,
  (box.max.z - box.min.z) * 1000,
  (box.max.y - box.min.y) * 1000,
];
console.log(`Reloaded GLB verified: ${meshCount} meshes, bounds = ${sizeMm.map((v) => v.toFixed(1)).join(' x ')} mm`);

if (meshCount === 0 || Math.abs(sizeMm[0] - 640) > 2 || Math.abs(sizeMm[1] - 430) > 2 || Math.abs(sizeMm[2] - 1120) > 2) {
  console.error('FAIL: Reloaded GLB verification failed.');
  process.exit(1);
}

// Also export millimeter-scale CAD .STL
const stlClone = robot.root.clone(true);
stlClone.scale.set(1000, 1000, 1000);
stlClone.updateMatrixWorld(true);
const stlExporter = new STLExporter();
const stlBuf = stlExporter.parse(stlClone, { binary: true });
const stlPath = path.join(distDir, 'SH-WR1M_robot_mm.stl');
fs.writeFileSync(stlPath, Buffer.from(stlBuf.buffer, stlBuf.byteOffset, stlBuf.byteLength));
console.log(`Exported STL: ${stlPath} (${(stlBuf.byteLength / 1024).toFixed(1)} KB)`);
