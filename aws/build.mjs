import { bundleStyles } from '../scripts/styles.mjs';
import { build } from 'esbuild';
import { writeFileSync as write, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const dist = 'out/aws';
mkdirSync(dist, { recursive: true });

const common = {
  bundle: true,
  logLevel: 'warning',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'aws-runtime',
      setup(b) {
        b.onResolve({ filter: /^\.\/runtime$/ }, () => ({ path: resolve('aws/runtime.mjs') }));
        b.onResolve({ filter: /^(?:\.\.?\/)+(?:app\/)?(access|platform)$/ }, (args) => ({
          path: resolve('aws/' + args.path.split('/').pop() + '.ts'),
        }));
        b.onResolve({ filter: /^\.\/login$/ }, () => ({ path: resolve('aws/Login.tsx') }));
      },
    },
  ],
};
await build({
  ...common,
  stdin: {
    contents:
      "import {createRoot} from 'react-dom/client';import Portal from './app/portal';createRoot(document.getElementById('root')).render(<Portal/>);",
    resolveDir: process.cwd(),
    loader: 'tsx',
  },
  outfile: dist + '/app.js',
  minify: true,
});
await build({
  ...common,
  entryPoints: ['aws/handler.mjs'],
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['@aws-sdk/*'],
  outfile: dist + '/index.cjs',
});
write(dist + '/style.css', await bundleStyles());
write(
  dist + '/index.html',
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>LearnLens | Classroom</title><link rel="stylesheet" href="/style.css"></head><body><div id="root"></div><script src="/app.js" defer></script></body></html>',
);
console.log('Built AWS frontend and Lambda bundle in ' + dist);
