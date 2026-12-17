import { seed, uid } from '../../model';
import { fail, str, result } from './http';

import { coach, draft } from '../../coach';
import { readWorkspace, snapshot, commit, cleanup } from '../../storage';
import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { register, matches } from '../../registration';
import { accounts, roles, checkSample, type Role } from '../../access';
const db = () => env.DB!;
async function authorize(req: Request) {
  const identity = await getChatGPTUser();
  if (!identity) fail('Sign in with ChatGPT first.', 401);
  const token = req.headers.get('x-portal-session') || '';
  const params = new URL(req.url).searchParams;
  if (req.method === 'POST' && params.has('logout')) {
    await db()
      .prepare('DELETE FROM ll_logins WHERE token=? AND owner=?')
      .bind(token, identity.userId)
      .run();
    return result({ ok: true });
  }
  const membership: any = await db()
    .prepare('SELECT * FROM members WHERE email = ?')
    .bind(identity.email.toLowerCase())
    .first();
  const sampleSpace = 'demo:' + identity.userId;
  const owner =
    !!(env as any).LEARNLENS_OWNER_EMAIL &&
    identity.email.toLowerCase() === String((env as any).LEARNLENS_OWNER_EMAIL).toLowerCase();
  if (req.method === 'POST' && params.has('signup')) {
    const body: any = await req.json().catch(() => null);
    if (!['demo', 'live'].includes(body?.mode)) fail('Choose a classroom.');
    if (!['student', 'teacher'].includes(body?.role)) fail('Choose Student or Teacher.', 403);
    const live = body.mode === 'live';
    if (live && membership) fail('Your account already belongs to a classroom.', 409);
    const workspace = live ? str(body.code, 64).toLowerCase() : sampleSpace;
    if (live && !/^[0-9a-f-]{36}$/.test(workspace)) fail('Check your classroom code.', 404);
    if (!live)
      await db()
        .prepare('INSERT OR IGNORE INTO workspaces (id,data,version) VALUES (?,?,1)')
        .bind(workspace, JSON.stringify(seed()))
        .run();
    const row = await readWorkspace(db(), workspace);
    if (!row) fail('Check your classroom code.', 404);
    const { user, credential } = await register(body, row.data.users, live ? identity.email : undefined);
    const before = snapshot(row.data);
    row.data.users.push(user);
    const memberChange = credential
      ? db()
          .prepare(
            'INSERT INTO ll_sample_credentials(workspace,member,email,role,salt,hash) VALUES(?,?,?,?,?,?)',
          )
          .bind(workspace, user.id, user.email, user.role, credential.salt, credential.hash)
      : db()
          .prepare('INSERT INTO members(email,workspace,role,id,name) VALUES(?,?,?,?,?)')
          .bind(user.email, workspace, user.role, user.id, user.name);
    await commit(db(), {
      workspace,
      user,
      action: 'signup',
      data: row.data,
      version: row.version,
      before,
      memberChange,
    });
    return result({ ok: true }, 201);
  }
  if (req.method === 'POST' && params.has('login')) {
    const b: any = await req.json().catch(() => null);
    if (!roles.includes(b?.role) || !['demo', 'live'].includes(b?.mode))
      fail('Choose a role and classroom.');
    const role: Role = b.role;
    let member = membership?.id || 'new';
    if (b.mode === 'demo') {
      if (checkSample(role, b.email, b.password)) member = accounts[role].id;
      else {
        const entry: any = await db()
          .prepare(
            'SELECT member,role,salt,hash FROM ll_sample_credentials WHERE workspace=? AND email=?',
          )
          .bind(sampleSpace, typeof b.email === 'string' ? b.email.trim().toLowerCase() : '')
          .first();
        if (role === 'admin' || entry?.role !== role || !(await matches(b, entry)))
          fail('Check your email, password and selected role.', 401);
        member = entry.member;
      }
    } else if (membership ? membership.role !== role : role !== 'admin' || !owner) {
      fail('This account does not have that classroom role. Contact your administrator.', 403);
    }
    const ticket = { token: uid(), mode: b.mode, role, expires: Date.now() + 4 * 3600000 };
    await db().batch([
      db().prepare('DELETE FROM ll_logins WHERE expires<=?').bind(Date.now()),
      db()
        .prepare('INSERT INTO ll_logins(token,owner,role,mode,expires,member) VALUES (?,?,?,?,?,?)')
        .bind(ticket.token, identity.userId, role, b.mode, ticket.expires, member),
    ]);
    return result(ticket);
  }
  if (!token) fail('Sign in to continue.', 401);
  const ticket: any = await db()
    .prepare('SELECT * FROM ll_logins WHERE token=? AND owner=? AND expires>?')
    .bind(token, identity.userId, Date.now())
    .first();
  if (!ticket) fail('Session expired. Sign in again.', 401);
  const live = ticket.mode === 'live';
  const role: Role = ticket.role;
  if (
    live &&
    (membership
      ? membership.id !== ticket.member || membership.role !== role
      : ticket.member !== 'new' || role !== 'admin' || !owner)
  )
    fail('Your access changed. Sign in again.', 401);
  return { identity, live, membership, role, token, member: ticket.member };
}
async function context(_req: Request, auth: any) {
  const { identity, live, membership, role, member, token } = auth;
  if (live && !membership)
    return {
      identity,
      live,
      membership: null,
      workspace: null,
      data: null,
      version: 0,
      role: 'bootstrap',
      token,
      user: { id: 'bootstrap', name: identity.displayName, email: identity.email, role: 'bootstrap' },
    };
  const workspace = live ? membership.workspace : 'demo:' + identity.userId;
  let row: any = await readWorkspace(db(), workspace);
  if (!row && !live) {
    await db()
      .prepare('INSERT OR IGNORE INTO workspaces (id,data,version) VALUES (?,?,1)')
      .bind(workspace, JSON.stringify(seed()))
      .run();
    row = await readWorkspace(db(), workspace);
  }
  if (!row) fail('Workspace unavailable.', 404);
  const data = row.data;
  const user = data.users.find((u: any) => u.id === member);
  if (!user || user.role !== role) fail('This account no longer has access.', 403);
  return {
    identity,
    live,
    membership,
    workspace,
    data,
    before: snapshot(data),
    version: row.version,
    role,
    user,
  };
}
async function save(ctx: any) {
  await commit(db(), ctx);
}
export { authorize, context, save };
export const bucket = env.BUCKET!;
export function cleanupFiles(ctx: any) {
  return cleanup(db(), env.BUCKET, ctx.workspace);
}
export function generateDraft(lesson: ReturnType<typeof coach>) {
  return draft(lesson, env);
}
export async function createClassroom(ctx: any) {
  if (!ctx.live) fail('Switch to live mode first.');
  if (ctx.membership) fail('You already belong to a live workspace.');
  const id = uid();
  const live = seed(true);
  const user = {
    id: uid(),
    email: ctx.identity.email.toLowerCase(),
    name: ctx.identity.displayName,
    role: 'admin',
  };
  live.users.push(user);
  await db().batch([
    db()
      .prepare('INSERT INTO workspaces(id,data,version) VALUES (?,?,1)')
      .bind(id, JSON.stringify(live)),
    db()
      .prepare('INSERT INTO members(email,workspace,role,id,name) VALUES (?,?,?,?,?)')
      .bind(user.email, id, 'admin', user.id, user.name),
    db().prepare('UPDATE ll_logins SET member=? WHERE token=?').bind(user.id, ctx.token),
  ]);
  return result({ ok: true });
}
export async function addMember(ctx: any, u: any) {
  if (!ctx.live) return;
  const email = u.email;
  const exists = await db().prepare('SELECT email FROM members WHERE email=?').bind(email).first();
  if (exists) fail('This account already belongs to a classroom.');
  ctx.memberChange = db()
    .prepare('INSERT INTO members(email,workspace,role,id,name) VALUES (?,?,?,?,?)')
    .bind(email, ctx.workspace, u.role, u.id, u.name);
}
export function removeMember(ctx: any, u: any) {
  if (!ctx.live)
    ctx.memberChange = db()
      .prepare('DELETE FROM ll_sample_credentials WHERE workspace=? AND member=?')
      .bind(ctx.workspace, u.id);
  if (ctx.live)
    ctx.memberChange = db()
      .prepare('DELETE FROM members WHERE email=? AND workspace=?')
      .bind(u.email, ctx.workspace);
}
