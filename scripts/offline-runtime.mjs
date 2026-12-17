import { seed, uid } from '../app/model';
import { register, matches } from '../app/registration';
import { checkSample } from '../app/access';
import { fail, result } from '../app/api/portal/http';
import { draft } from '../app/coach';
const filesDB = new Map();
const key = 'learnlens-offline-6';
let state;
try {
  state = JSON.parse(localStorage.getItem(key));
} catch {}
if (!state) state = { version: 1, data: seed() };
const env = {
  BUCKET: {
    async put(k, bytes) {
      filesDB.set(k, bytes);
    },
    async get(k) {
      const body = filesDB.get(k);
      return body ? { body } : null;
    },
    async delete(k) {
      filesDB.delete(k);
    },
  },
};
let session = null;
async function authorize(req) {
  const params = new URL(req.url).searchParams;
  if (req.method === 'POST' && params.has('signup')) {
    const b = await req.json();
    if (b.mode !== 'demo') fail('Select the sample classroom.');
    const { user, credential } = await register(b, state.data.users);
    if (state.data.users.some((u) => u.email === user.email)) fail('Already registered.', 409);
    const data = structuredClone(state.data);
    data.users.push(user);
    data.credentials ??= {};
    data.credentials[user.id] = credential;
    await save({ version: state.version, data });
    return result({ ok: true }, 201);
  }
  if (req.method === 'POST' && params.has('login')) {
    const b = await req.json();
    const user = state.data.users.find((u) => u.email === b.email && u.role === b.role);
    if (
      b.mode !== 'demo' ||
      !user ||
      (!checkSample(b.role, b.email, b.password) &&
        !(await matches(b, state.data.credentials?.[user.id])))
    )
      fail('Check your email, password and selected role.', 401);
    session = {
      token: uid(),
      member: user.id,
      role: b.role,
      mode: 'demo',
      expires: Date.now() + 14400000,
    };
    return result(session);
  }
  if (!session || session.expires <= Date.now() || req.headers.get('x-portal-session') !== session.token)
    fail('Please sign in again.', 401);
  if (params.has('logout')) {
    session = null;
    return result({ ok: true });
  }
  return session;
}
async function context(req, { role, member }) {
  const data = structuredClone(state.data);
  return {
    role,
    live: false,
    workspace: 'demo',
    user: data.users.find((u) => u.id === member),
    data,
    version: state.version,
  };
}
async function save(ctx) {
  if (state.version !== ctx.version) fail('Please refresh.', 409);
  for (const id of Object.keys(ctx.data.credentials || {}))
    if (!ctx.data.users.some((u) => u.id === id)) delete ctx.data.credentials[id];
  state = { version: ctx.version + 1, data: ctx.data };
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}

export { authorize, context, save };
export const bucket = env.BUCKET;
export function generateDraft(lesson) {
  return draft(lesson, env);
}
export function cleanupFiles(ctx) {
  ctx.removed.forEach((id) => filesDB.delete('demo/' + id));
}
export function createClassroom() {
  fail('Sample mode only.');
}
export function addMember() {}
export function removeMember() {}
