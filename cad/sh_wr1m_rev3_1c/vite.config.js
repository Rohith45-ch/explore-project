import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'node:fs';
import path from 'node:path';

function renameSingleFileOutput(targetName) {
  return {
    name: 'rename-singlefile-output',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const srcHtml = path.join(distDir, 'index.html');
      const destHtml = path.join(distDir, targetName);
      if (fs.existsSync(srcHtml)) {
        fs.renameSync(srcHtml, destHtml);
      }
    },
  };
}

export default defineConfig({
  plugins: [
    viteSingleFile(),
    renameSingleFileOutput('SH-WR1M_ROBOT_MODEL.html'),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
});
