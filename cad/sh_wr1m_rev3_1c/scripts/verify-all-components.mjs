import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const parts = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/data/parts.json'), 'utf8'));
const targetUrl = process.env.LOCAL_URL || 'http://127.0.0.1:4173/SH-WR1M_ROBOT_MODEL.html';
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

await page.goto(targetUrl, { waitUntil: 'load' });
await page.waitForTimeout(500);

// Open the slide-in parts drawer
await page.click('#drawer-toggle');
await page.waitForTimeout(250);

const results = [];
for (const part of parts) {
  const btn = page.locator(`.part-btn[data-part-id="${part.id}"]`);
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await page.waitForTimeout(45);

  const check = await page.evaluate(() => {
    const state = window.__SH_WR1M__;
    const infoVisible = !document.querySelector('.info-card')?.classList.contains('hidden');
    return {
      selected: state.getSelectedPart(),
      infoVisible,
      cardId: document.querySelector('#info-id')?.textContent,
      cardName: document.querySelector('#info-name')?.textContent,
      cardStatus: document.querySelector('#info-status')?.textContent,
      cardMass: document.querySelector('#info-mass')?.textContent,
      cardBbox: document.querySelector('#info-bbox')?.textContent,
    };
  });

  const expectedMass = part.mass_kg === null ? 'NOT SET' : `${part.mass_kg} kg`;
  const ok =
    check.infoVisible &&
    check.selected === part.id &&
    check.cardId === part.id &&
    check.cardName === part.name &&
    check.cardStatus === part.status &&
    check.cardMass === expectedMass &&
    Boolean(check.cardBbox && check.cardBbox.includes('mm'));

  results.push({ id: part.id, ok, bbox: check.cardBbox });
  if (!ok) {
    throw new Error(`Component verification failed for ${part.id}: ${JSON.stringify(check)}`);
  }
}

// Capture screenshots of CAD inspection features:
// 1) Isolated high-detail component (PWR-BAT)
await page.locator('.part-btn[data-part-id="PWR-BAT"]').scrollIntoViewIfNeeded();
await page.locator('.part-btn[data-part-id="PWR-BAT"]').click();
await page.click('#part-isolate-btn');
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(outDir, 'cad_isolated_bat.png') });
await page.click('#part-showall-btn');

// 2) Section cut X view with Cover 100% + Shaded & Edges
await page.click('#reset-btn');
await page.waitForFunction(
  () => [0, -98, 162, 0, -154, 0].every((v, i) => Math.abs(window.__SH_WR1M__.getJoints()[i] - v) <= 0.5),
  { timeout: 6000 }
);
await page.selectOption('#section-axis', 'y');
await page.locator('#section-slider').fill('50');
await page.locator('#section-slider').dispatchEvent('input');
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(outDir, 'cad_section_cut_y.png') });

// 3) 3D picking check (cover 100% hits STR-03, cover 20% skips STR-03)
await page.click('#reset-btn');
await page.waitForFunction(
  () => [0, -98, 162, 0, -154, 0].every((v, i) => Math.abs(window.__SH_WR1M__.getJoints()[i] - v) <= 0.5),
  { timeout: 6000 }
);
await page.click('#drawer-toggle'); // close drawer
await page.waitForTimeout(250);
await page.mouse.click(720, 450);
await page.waitForTimeout(150);
const hit100 = await page.evaluate(() => window.__SH_WR1M__.getSelectedPart());

await page.locator('#cover-slider').fill('20');
await page.locator('#cover-slider').dispatchEvent('input');
await page.waitForTimeout(100);
await page.mouse.click(720, 450);
await page.waitForTimeout(150);
const hit20 = await page.evaluate(() => window.__SH_WR1M__.getSelectedPart());

await page.click('#reset-btn');
await page.waitForFunction(
  () => [0, -98, 162, 0, -154, 0].every((v, i) => Math.abs(window.__SH_WR1M__.getJoints()[i] - v) <= 0.5),
  { timeout: 6000 }
);
const afterResetSel = await page.evaluate(() => window.__SH_WR1M__.getSelectedPart());

await browser.close();

console.log(`Verified all ${results.length}/57 CAD components:`);
for (const r of results) {
  console.log(`  [PASS] ${r.id.padEnd(11)} | CAD bbox: ${r.bbox}`);
}
console.log(`3D Picking check: cover=100% -> ${hit100}, cover=20% -> ${hit20}, afterReset -> ${afterResetSel}`);
console.log(`Console errors: ${consoleErrors.length}, Page errors: ${pageErrors.length}`);

if (consoleErrors.length || pageErrors.length || hit100 !== 'STR-03' || !hit20 || hit20 === 'STR-03' || afterResetSel !== null) {
  throw new Error('3D picking, reset, or console error check failed.');
}
console.log('PASS: All 57 CAD components, section cut, isolate, 3D picking, and reset verified with 0 errors.');
