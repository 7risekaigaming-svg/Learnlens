import type { LoginSession } from '../login';
const sessionKey = 'learnlens.live.v1';
export function saveSession(session: LoginSession | null) {
  try {
    if (session?.mode === 'live') {
      const { token, role, mode, expires } = session;
      sessionStorage.setItem(sessionKey, JSON.stringify({ token, role, mode, expires }));
    } else sessionStorage.removeItem(sessionKey);
  } catch {
    /* Storage may be blocked. Keep the in-memory session usable. */
  }
}
export function restoreSession(): LoginSession | null {
  try {
    const raw = sessionStorage.getItem(sessionKey);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (
      s?.mode === 'live' &&
      ['admin', 'teacher', 'student'].includes(s.role) &&
      typeof s.token === 'string' &&
      s.token.trim() &&
      Number.isSafeInteger(s.expires) &&
      s.expires > Date.now()
    )
      return s;
  } catch {
    /* Ignore unavailable storage or an invalid record. */
  }
  saveSession(null);
  return null;
}
