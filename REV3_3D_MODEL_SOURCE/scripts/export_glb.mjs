import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Minimal DOM & FileReader shims for headless Node GLB/glTF export
const noop = () => {};
globalThis.document = {
  createElement: () => ({
    width: 64,
    height: 64,
    getContext: () => ({
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: '',
      textBaseline: '',
      fillRect: noop,
      strokeRect: noop,
      fillText: noop,
      beginPath: noop,
      roundRect: noop,
      fill: noop,
      stroke: noop,
    }),
  }),
};

globalThis.FileReader = class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      if (this.onloadend) this.onloadend({ target: this });
      if (this.onload) this.onload({ target: this });
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      const b64 = Buffer.from(buf).toString('base64');
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
      if (this.onloadend) this.onloadend({ target: this });
      if (this.onload) this.onload({ target: this });
    });
  }
};

import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildCompleteRobot } from '../src/models/robotBuilder.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');
const exportsDir = path.join(projectRoot, 'REV3_EXPORTS');
fs.mkdirSync(exportsDir, { recursive: true });

const robot = buildCompleteRobot();

// Strip CanvasTextures for clean headless geometry/material export
robot.root.traverse((obj) => {
  if (obj.isMesh && obj.material) {
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (m.map) m.map = null;
    });
  }
});

const exporter = new GLTFExporter();

const glbBuf = await new Promise((resolve, reject) => {
  exporter.parse(
    robot.root,
    (res) => resolve(Buffer.from(res)),
    reject,
    { binary: true }
  );
});
const glbPath = path.join(exportsDir, 'hybrid_robot_rev3.glb');
fs.writeFileSync(glbPath, glbBuf);
console.log(`Exported binary GLB: ${glbPath} (${(glbBuf.length / 1024).toFixed(1)} KB)`);

const gltfJson = await new Promise((resolve, reject) => {
  exporter.parse(
    robot.root,
    (res) => resolve(JSON.stringify(res, null, 2)),
    reject,
    { binary: false }
  );
});
const gltfPath = path.join(exportsDir, 'hybrid_robot_rev3.gltf');
fs.writeFileSync(gltfPath, gltfJson, 'utf8');
console.log(`Exported JSON glTF: ${gltfPath} (${(Buffer.byteLength(gltfJson) / 1024).toFixed(1)} KB)`);
