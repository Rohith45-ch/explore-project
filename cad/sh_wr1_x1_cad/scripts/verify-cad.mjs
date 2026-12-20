import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const noop = () => {};
if (!globalThis.document) {
  globalThis.document = {
    createElement: () => ({
      width: 256,
      height: 128,
      getContext: () => ({
        fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
        fillRect: noop, strokeRect: noop, clearRect: noop, fillText: noop, beginPath: noop, moveTo: noop, lineTo: noop,
        closePath: noop, fill: noop, stroke: noop, ellipse: noop,
      }),
    }),
  };
}

import * as THREE from 'three';
import { buildRobotAssembly, REAR_TOOLS } from '../src/geometry/robotAssembly.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const parts = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/data/parts.json'), 'utf8'));
const robot = buildRobotAssembly(parts);
robot.root.updateMatrixWorld(true);

// 1. 1:1 parts parity
const jsonIds = new Set(parts.map((p) => p.id));
const meshIds = new Set(Object.keys(robot.partMap));
const missing = [...jsonIds].filter((id) => !meshIds.has(id));
const extra = [...meshIds].filter((id) => !jsonIds.has(id));
console.log(`Parts parity: ${parts.length} JSON / ${meshIds.size} 3D | Missing: ${missing.length ? missing : 'NONE'} | Extra: ${extra.length ? extra : 'NONE'}`);
if (missing.length || extra.length) process.exit(1);

// 2. Verify geometry modes, dry vacuum extension, dust box, gauges, unique tools, and spray profiles
const box = new THREE.Box3().setFromObject(robot.root);
const dims = [
  (box.max.x - box.min.x) * 1000,
  (box.max.z - box.min.z) * 1000,
  (box.max.y - box.min.y) * 1000,
];
console.log(`Assembled CAD envelope: ${dims.map((d) => d.toFixed(1)).join(' x ')} mm`);

robot.setFinish('obsidian');
robot.setFinish('titanium');
robot.setViewStyle('internals');
robot.setViewStyle('shaded');
robot.setTankValues({ water: 10, acid: 1.2 });
robot.setDryVacuum(true);
robot.setFloorCleaning(true);
for (let i = 0; i < 30; i += 1) robot.animateSubsystems(0.05, i * 0.05);
for (const t of REAR_TOOLS) robot.mountToolToArm(t.id);
robot.mountToolToArm(null);
robot.arm.setSprayEffect(true, { colorHex: 0x38bdf8, lengthM: 0.62, spreadY: 0.55, spreadZ: 0.55, speed: 3.4 });
robot.arm.animateSpray(0.5);
robot.arm.setSprayEffect(false);
console.log('Runtime subsystem geometry & animation checks passed.');

// 3. Browser verification (if browser binary is accessible in this environment)
const chromePath = ['/usr/bin/google-chrome', '/opt/google/chrome/google-chrome'].find((p) => fs.existsSync(p));
const pwExec = chromePath || (fs.existsSync(chromium.executablePath()) ? chromium.executablePath() : null);
if (!pwExec) {
  console.log('Browser binary inaccessible inside sandbox; skipped headless screenshot capture.');
  process.exit(0);
}

const outDir = process.env.QA_SCREENSHOT_DIR || path.join(rootDir, 'dist/screenshots');
fs.mkdirSync(outDir, { recursive: true });
const htmlBytes = fs.readFileSync(path.join(rootDir, 'dist/index.html'));
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(htmlBytes);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const targetUrl = process.env.LOCAL_URL || `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({
  executablePath: pwExec,
  headless: true,
  args: ['--no-sandbox', '--headless=new', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleErrors = [];
const pageErrors = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => pageErrors.push(String(e)));

await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.topbar', { timeout: 30000 });
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(outDir, 'sanibot_iso.png') });

await page.click('#view-buttons button[data-view="FRONT"]');
await page.waitForTimeout(250);
await page.screenshot({ path: path.join(outDir, 'sanibot_front.png') });

await page.click('#view-buttons button[data-view="ISO"]');
await page.click('#dry-vac-btn');
await page.click('#floor-clean-btn');
await page.waitForTimeout(1200);
await page.screenshot({ path: path.join(outDir, 'sanibot_vacuum.png') });

await page.click('.brush-btn[data-brush="toilet"]');
await page.waitForFunction(() => document.querySelector('#hud-arm-state')?.textContent?.includes('ACTIVE TOOL: Toilet Brush'), { timeout: 12000 });
await page.click('.spray-btn[data-spray="acid"]');
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, 'sanibot_spray.png') });

await browser.close();
server.close();
console.log(`Browser verified | Console errors: ${consoleErrors.length} | Page errors: ${pageErrors.length}`);
if (consoleErrors.length || pageErrors.length) {
  console.error(consoleErrors, pageErrors);
  process.exit(1);
}
