// Only the demonstration uses local passwords. Live identities come from the gateway.
function reject(message: string, code = 400): never {
  throw Object.assign(new Error(message), { code });
}
export async function digest(password: string, salt: string) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', bytes.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const hash = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 100000, salt: bytes.encode(salt) },
    key,
    256,
  );
  return Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join('');
}
export async function register(body: any, users: any[], verifiedEmail?: string) {
  if (!['student', 'teacher'].includes(body?.role)) reject('Choose Student or Teacher.', 403);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (
    !name ||
    name.length > 100 ||
    email.length > 250 ||
    !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.split('@').length !== 2
  )
    reject('Enter a name and a valid email address.');
  if (verifiedEmail && email !== verifiedEmail.toLowerCase())
    reject('Use the email address of your signed-in account.', 403);
  if (users.some((u) => u.email.toLowerCase() === email))
    reject('This email is already registered. Sign in instead.', 409);
  const user = {
    id: crypto.randomUUID(),
    role: body.role,
    name,
    email,
    registeredAt: new Date().toISOString(),
  };
  if (verifiedEmail) return { user, credential: null };
  if (typeof body.password !== 'string' || body.password.trim().length < 8 || body.password.length > 128)
    reject('Enter a sample password of 8–128 characters.');
  const salt = crypto.randomUUID();
  return { user, credential: { salt, hash: await digest(body.password, salt) } };
}
export async function matches(body: any, entry: any) {
  return (
    !!entry &&
    typeof body.password === 'string' &&
    body.password.length <= 128 &&
    (await digest(body.password, entry.salt)) === entry.hash
  );
}
