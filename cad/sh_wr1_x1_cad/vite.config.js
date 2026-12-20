import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'node:fs';
import path from 'node:path';

function copySingleFileOutputs(targetName) {
  return {
    name: 'copy-singlefile-outputs',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const srcHtml = path.join(distDir, 'index.html');
      const destHtml = path.join(distDir, targetName);
      const rootHtml = path.resolve(import.meta.dirname, '../../SANIBOT_X1_3D_MODEL.html');
      if (fs.existsSync(srcHtml)) {
        // Keep dist/index.html so local HTTP servers (vite preview / http.server) serve "/" directly
        fs.copyFileSync(srcHtml, destHtml);
        fs.copyFileSync(srcHtml, rootHtml);
      }
    },
  };
}

export default defineConfig({
  plugins: [
    viteSingleFile(),
    copySingleFileOutputs('SH_WR1_X1_CAD_MODEL.html'),
  ],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
});
