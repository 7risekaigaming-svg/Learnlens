import { bundleStyles } from './styles.mjs';
// Single-file class demonstration. Compile the portal against a browser-only
// adapter. Never deploy this adapter as a multi-user service.
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
const adapter = `
import {GET,POST} from './app/api/portal/route';
globalThis.fetch=async (path,init={})=>{
 const r=new Request('https://offline.invalid'+path,init);
 return r.method==='POST'?POST(r):GET(r);
};`;
async function pack(contents) {
  return (
    await build({
      stdin: { contents, resolveDir: process.cwd(), loader: 'tsx' },
      bundle: true,
      jsx: 'automatic',
      write: false,
      format: 'iife',
      minify: true,
      define: { 'process.env.NODE_ENV': '"production"' },
      plugins: [
        {
          name: 'offline',
          setup(b) {
            b.onResolve({ filter: /^\.\/runtime$/ }, () => ({
              path: resolve('scripts/offline-runtime.mjs'),
            }));
          },
        },
      ],
    })
  ).outputFiles[0].text;
}
const old = globalThis.fetch;
try {
  const code = await pack(adapter);
  Function(code)();
  const login = async (role, email, password) => {
    const r = await fetch('/api/portal?login', {
      method: 'POST',
      body: JSON.stringify({ role, email, password, mode: 'demo' }),
    });
    return (await r.json()).token;
  };
  assert.equal((await fetch('/api/portal')).status, 401);
  assert(!(await login('admin', 'alex@example.test', 'Study690')));
  for (const [role, email, password] of [
    ['student', 'alex@example.test', 'Study690'],
    ['teacher', 'sarah@example.test', 'Teach690'],
    ['admin', 'taylor@example.test', 'Admin690'],
  ]) {
    const headers = { 'x-portal-session': await login(role, email, password) };
    const sample = await (await fetch('/api/portal', { headers })).json();
    assert.equal(sample.me.role, role);
    const reply = await fetch('/api/portal', {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'ai-draft', submission: 'sub2' }),
    });
    if (role === 'teacher') assert((await reply.json()).text);
    else assert.equal(reply.status, 403);
    await fetch('/api/portal?logout', { method: 'POST', headers });
    assert.equal((await fetch('/api/portal', { headers })).status, 401);
  }
  const signup = async (role) =>
    fetch('/api/portal?signup', {
      method: 'POST',
      body: JSON.stringify({
        mode: 'demo',
        role,
        name: 'Sample Registration',
        email: role + '@demo.test',
        password: 'demo-password',
      }),
    });
  assert.equal((await signup('admin')).status, 403);
  for (const role of ['student', 'teacher']) {
    assert.equal((await signup(role)).status, 201);
    assert.equal((await signup(role)).status, 409);
    const token = await login(role, role + '@demo.test', 'demo-password');
    const view = await (await fetch('/api/portal', { headers: { 'x-portal-session': token } })).json();
    assert.equal(view.me.name, 'Sample Registration');
    assert.equal(view.courses.length, 0);
  }
  const adminToken = await login('admin', 'taylor@example.test', 'Admin690');
  const roster = await (
    await fetch('/api/portal', { headers: { 'x-portal-session': adminToken } })
  ).json();
  assert.equal(roster.users.filter((u) => u.registeredAt).length, 2);
  assert(!JSON.stringify(roster).includes('credentials'));
} finally {
  globalThis.fetch = old;
}
const code = await pack(
  adapter +
    `
import {createRoot} from 'react-dom/client';
import Portal from './app/portal';
createRoot(document.getElementById('root')).render(<Portal offline/>);`,
);
mkdirSync('out', { recursive: true });
writeFileSync(
  'out/LearnLens-Offline.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LearnLens · Offline sample</title><style>' +
    (await bundleStyles()) +
    '</style><body><div id="root"></div><script>' +
    code.replace(/<\/script/gi, '<\\/script') +
    '</script></body></html>',
);
console.log('Offline demo built and adapter checked.');
