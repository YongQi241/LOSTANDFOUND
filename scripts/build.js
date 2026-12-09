import { build } from 'esbuild';
await build({ entryPoints: ['src/backend/server.js'], bundle: true, packages: 'external',
  platform: 'node', target: 'node24', format: 'esm', outdir: 'dist', sourcemap: true });
console.log('Backend build passed: dist/server.js');
