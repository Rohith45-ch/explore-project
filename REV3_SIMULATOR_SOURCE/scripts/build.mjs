import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const projectRoot = path.resolve(rootDir, '..');

const result = await esbuild.build({
  entryPoints: [path.join(rootDir, 'src/viewer/app.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
  loader: { '.json': 'json' },
});

const bundledJs = result.outputFiles[0].text;
const stylesCss = fs.readFileSync(path.join(rootDir, 'src/viewer/styles.css'), 'utf8');
const template = fs.readFileSync(path.join(rootDir, 'src/viewer/template.html'), 'utf8');

let finalHtml = template.replace('<!-- __APP_STYLES__ -->', () => `<style>\n${stylesCss}\n</style>`);
finalHtml = finalHtml.replace('<!-- __APP_SCRIPT__ -->', () => `<script>\n${bundledJs}\n</script>`);

const outPath = path.join(projectRoot, 'REV3_ADVANCED_ROBOT_SIMULATOR.html');
fs.writeFileSync(outPath, finalHtml, 'utf8');
console.log(`Built standalone offline simulator: ${outPath} (${(Buffer.byteLength(finalHtml) / 1024).toFixed(1)} KB)`);
