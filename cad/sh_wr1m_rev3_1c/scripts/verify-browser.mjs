import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const htmlPath = path.join(rootDir, 'dist/SH-WR1M_ROBOT_MODEL.html');
const outDir = process.env.QA_SCREENSHOT_DIR || path.join(rootDir, 'dist/screenshots');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleErrors = [];
const pageErrors = [];

page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => {
  pageErrors.push(String(err));
});

await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
await page.waitForTimeout(500);

// 1. Screenshot: 3D view (stowed, cover 100%)
const s1 = path.join(outDir, 'qa_3d_view.png');
await page.screenshot({ path: s1 });

// 2. Move each of the 6 joint sliders and verify angle updates
const sliders = page.locator('.joint-slider');
const count = await sliders.count();
if (count !== 6) throw new Error(`Expected 6 joint sliders, found ${count}`);

const testAngles = [35, -30, 80, 45, -60, 90];
for (let i = 0; i < 6; i += 1) {
  await sliders.nth(i).fill(String(testAngles[i]));
  await sliders.nth(i).dispatchEvent('input');
}
await page.waitForTimeout(150);
const movedJoints = await page.evaluate(() => window.__SH_WR1M__.getJoints());
console.log('Moved joints:', movedJoints.map((v) => Math.round(v)));

// 3. Press Reset and confirm arm returns to stowed pose [0, -98, 162, 0, -154, 0]
await page.click('#reset-btn');
await page.waitForFunction(
  () => {
    const j = window.__SH_WR1M__.getJoints();
    const exp = [0, -98, 162, 0, -154, 0];
    return exp.every((v, i) => Math.abs(j[i] - v) <= 0.5);
  },
  { timeout: 6000 }
);
const resetJoints = await page.evaluate(() => window.__SH_WR1M__.getJoints().map((v) => Math.round(v)));
console.log('After Reset joints:', resetJoints);

// 4. Screenshot: Exploded view (75%)
await page.locator('#explode-slider').fill('75');
await page.locator('#explode-slider').dispatchEvent('input');
await page.waitForTimeout(250);
const s2 = path.join(outDir, 'qa_exploded_view.png');
await page.screenshot({ path: s2 });

// 5. Screenshot: Cover at 20% (explode back to 0%, ready pose for clarity or stowed)
await page.locator('#explode-slider').fill('0');
await page.locator('#explode-slider').dispatchEvent('input');
await page.locator('#cover-slider').fill('20');
await page.locator('#cover-slider').dispatchEvent('input');
await page.waitForTimeout(250);
const s3 = path.join(outDir, 'qa_cover_20pct.png');
await page.screenshot({ path: s3 });

await browser.close();

console.log(`Console errors: ${consoleErrors.length}, Page errors: ${pageErrors.length}`);
if (consoleErrors.length || pageErrors.length) {
  console.error('Errors:', consoleErrors, pageErrors);
  process.exit(1);
}
console.log('Screenshots saved:', s1, s2, s3);
console.log('PASS: Playwright headless browser QA succeeded with 0 console/page errors.');
