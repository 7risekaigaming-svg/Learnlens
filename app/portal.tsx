'use client';
import { useEffect, useState } from 'react';
import Login, { type LoginSession } from './login';
import { saveSession, restoreSession } from './auth/session';
import { Workspace } from './Workspace';
import { awsPortal } from './platform';
export default function Portal({ offline = false }: { offline?: boolean }) {
  const [auth, setAuth] = useState<LoginSession | null | undefined>(undefined);
  useEffect(() => {
    setAuth(offline ? null : restoreSession());
  }, [offline]);
  const [message, setMessage] = useState('');
  function leave(note = '') {
    if (!offline) saveSession(null);
    setAuth(null);
    setMessage(note);
    location.hash = '';
  }
  useEffect(() => {
    if (!auth) return;
    const timer = setTimeout(
      () => leave('Session expired. Please sign in again.'),
      Math.max(0, auth.expires - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [auth]);
  // The server-rendered site includes its sign-in form in the initial HTML.
  if (awsPortal && auth === undefined) return <main className="loading">Opening LearnLens…</main>;
  if (!auth)
    return (
      <Login
        offline={offline}
        message={message}
        enter={(v) => {
          location.hash = v.role === 'admin' ? 'admin' : 'dashboard';
          if (!offline) saveSession(v);
          setAuth(v);
        }}
      />
    );
  return <Workspace offline={offline} key={auth.token} auth={auth} leave={leave} />;
}
