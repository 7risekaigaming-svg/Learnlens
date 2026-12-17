import { useEffect, useState } from 'react';
import type { LoginSession } from '../login';
import { afterSignOut } from '../platform';
export function useClassroom({ role, mode, token }: LoginSession, leave: (note?: string) => void) {
  const [data, setData] = useState<any>(null),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false);
  const headers = () => ({ 'x-portal-session': token });
  async function logout() {
    setBusy(true);
    try {
      const r = await fetch('/api/portal?logout', { method: 'POST', headers: headers() });
      if (!r.ok) throw Error();
      leave();
      if (mode === 'live') afterSignOut();
    } catch {
      leave('Could not confirm server sign-out. Close this browser on a shared device.');
    }
  }
  async function load() {
    const r = await fetch('/api/portal', { headers: headers() });
    const d: any = await r.json();
    if (r.status === 401) return leave(d.error);
    if (!r.ok) throw new Error(d.error);
    setData(d);
  }
  useEffect(() => {
    setData(null);
    load().catch((e) => setError(e.message));
  }, [role, mode]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(''), 5000);
      return () => clearTimeout(t);
    }
  }, [notice]);
  async function act(action: string, payload: any = {}, message?: string) {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/portal', {
        method: 'POST',
        headers: {
          ...headers(),
          ...(data?.version ? { 'x-workspace-version': String(data.version) } : {}),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action, ...payload }),
      });
      const out: any = await r.json();
      if (r.status === 401) {
        leave(out.error);
        return null;
      }
      if (!r.ok) throw new Error(out.error);
      if (action !== 'ai-draft') await load();
      if (out.cleanupPending) setNotice('Records removed. Run cleanup again to retry file deletion.');
      else if (message) setNotice(message);
      return out;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  async function upload(file: File) {
    setBusy(true);
    setError('');
    try {
      const f = new FormData();
      f.append('file', file);
      const r = await fetch('/api/portal', {
        method: 'POST',
        headers: { ...headers(), 'x-workspace-version': String(data.version) },
        body: f,
      });
      const out: any = await r.json();
      if (r.status === 401) {
        leave(out.error);
        return null;
      }
      if (!r.ok) throw new Error(out.error);
      await load();
      setNotice('File attached');
      return out.file;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  async function download(id: string) {
    try {
      const r = await fetch('/api/portal?file=' + encodeURIComponent(id), { headers: headers() });
      if (!r.ok) throw new Error('File is unavailable.');
      const b = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = r.headers.get('Content-Disposition')?.match(/filename="(.*?)"/)?.[1] || 'attachment';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e: any) {
      setError(e.message);
    }
  }
  return { data, busy, error, setError, notice, logout, load, act, upload, download };
}
