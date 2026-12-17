import { randomUUID, createHash } from 'node:crypto';
import { seed } from '../app/model';
const fingerprint = (token) => createHash('sha256').update(token).digest('hex');
function fail(error, code = 400) {
  throw Object.assign(Error(error), { code });
}
const result = (body, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
export function service(store, owner) {
  const admin = owner.toLowerCase();
  async function room() {
    let row = await store.read();
    if (!row) {
      const data = seed(true);
      data.joinCode = randomUUID();
      data.users.push({
        id: randomUUID(),
        name: 'Classroom administrator',
        role: 'admin',
        email: admin,
      });
      try {
        await store.write(data, 0, 'system', 'initialize');
      } catch (e) {
        if (e.code !== 409) throw e;
      }
      row = await store.read();
    }
    return row;
  }
  async function authorize(req) {
    const query = new URL(req.url).searchParams;
    const token = req.headers.get('x-portal-session') || '';
    if (req.method === 'POST' && query.has('logout')) {
      if (token) await store.drop(fingerprint(token));
      return result({ ok: true });
    }
    if (req.method === 'POST' && query.has('auth')) {
      const b = await req.json().catch(() => null);
      const email = String(b?.email || '')
        .trim()
        .toLowerCase();
      if (
        !b ||
        !['student', 'teacher', 'admin'].includes(b.role) ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        email.length > 250
      )
        fail('Check your role and email.');
      if ((email === admin) !== (b.role === 'admin'))
        fail('Use the role assigned to your account.', 403);
      const { data, version } = await room();
      let user = data.users.find((u) => u.email === email);
      if (!user && data.revoked?.some(r => r.email === email))
        fail('Classroom access has been removed. Contact the administrator.', 403);
      const code = String(b.code || '').trim();
      if (b.step === 'signup' || b.step === 'activate') {
        if ((b.step === 'signup' && b.role === 'admin') || (b.step === 'activate' && email !== admin))
          fail('Only the designated owner can activate administration.', 403);
        if (!user && code !== data.joinCode)
          fail('Check the classroom code with your administrator.', 403);
        const name = String(b.name || '').trim();
        if (!name || name.length > 100) fail('Enter your full name.');
        await store.signup(email, b.password, name);
        return result({ confirm: true });
      }
      if (b.step === 'resend') {
        await store.resend(email);
        return result({ confirm: true });
      }
      if (b.step === 'confirm') await store.confirm(email, String(b.pin || '').trim());
      else if (b.step !== 'login') fail('Unknown authentication action.');
      const identity = await store.signin(email, b.password);
      if (!identity.verified || identity.email.toLowerCase() !== email)
        fail('Confirm your email before continuing.', 403);
      if (!user) {
        if (!code || code !== data.joinCode || b.role === 'admin')
          fail('Enter your classroom code to finish registration.', 403);
        user = {
          id: randomUUID(),
          role: b.role,
          email,
          name: identity.name || email,
          registeredAt: new Date().toISOString(),
          subject: identity.sub,
        };
        data.users.push(user);
        await store.write(data, version, user.id, 'signup');
      } else {
        if (user.role !== b.role || (user.subject && user.subject !== identity.sub))
          fail('This account does not have the selected role.', 403);
        if (!user.subject) {
          user.subject = identity.sub;
          user.registeredAt = new Date().toISOString();
          if (user.role === 'admin') user.name = identity.name || user.name;
          await store.write(data, version, user.id, 'activate');
        }
      }
      const ticket = {
        token: randomUUID(),
        role: user.role,
        mode: 'live',
        expires: Date.now() + 14400000,
      };
      await store.issue(fingerprint(ticket.token), {
        member: user.id,
        role: user.role,
        expires: ticket.expires,
      });
      return result(ticket);
    }
    const session = token && (await store.session(fingerprint(token)));
    if (!session || session.expires <= Date.now()) fail('Please sign in again.', 401);
    return session;
  }
  async function context(req, session) {
    const { data, version } = await room();
    const user = data.users.find((u) => u.id === session.member && u.role === session.role);
    if (!user) fail('Account access has changed. Sign in again.', 401);
    return {
      role: user.role,
      user,
      workspace: data.joinCode,
      live: true,
      membership: true,
      purgeIdentity,
      data,
      version,
    };
  }
  async function purgeIdentity(ctx, b) {
    if (ctx.role !== 'admin' || ctx.user.email !== admin) fail('Owner access required.', 403);
    const d = ctx.data;
    const r = d.revoked?.find(v => v.id === b.id);
    if (!r || !r.subject || r.email === admin || !['teacher','student'].includes(r.role) ||
        d.users.some(u => u.email === r.email || u.subject === r.subject))
      fail('Only removed, verified classroom members are eligible.', 403);
    if (b.confirmEmail !== r.email) fail('Type the exact email address to confirm.');
    // Reserve the identity before the external call. Re-invites cannot race deletion.
    if (!r.pending) {
      r.pending = true;
      await store.write(d, ctx.version, ctx.user.id, 'cognito-delete-requested');
      ctx.version++;
    }
    await store.deleteIdentity(r.subject, r.email);
    d.revoked = d.revoked.filter(v => v.id !== r.id);
  }
  async function save(ctx) {
    const d = ctx.data;
    if (ctx.removed?.length) d.pending = [...new Set([...(d.pending || []), ...ctx.removed])];
    await store.write(d, ctx.version, ctx.user.id, ctx.action);
  }
  async function cleanup() {
    const { data, version } = await room();
    if (!data.pending?.length) return;
    await store.removeMany(data.pending.map((id) => data.joinCode + '/' + id));
    data.pending = [];
    await store.write(data, version, 'system', 'cleanup');
  }
  return { authorize, context, save, cleanup };
}
