'use client';
import { useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  Presentation,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
} from 'lucide-react';
import { accounts, roles, type Role } from './access';

const icons = { student: GraduationCap, teacher: Presentation, admin: ShieldCheck };
const details = {
  student: 'Submit assignments, review feedback and ask your AI study coach for help.',
  teacher: 'Publish assignments, review submissions and edit AI feedback drafts.',
  admin: 'Manage members, create courses, enroll students and set retention periods.',
};
export type LoginSession = { token: string; role: Role; mode: 'demo' | 'live'; expires: number };
export default function Login({
  offline,
  enter,
  message,
}: {
  offline: boolean;
  enter: (s: LoginSession) => void;
  message: string;
}) {
  const [role, choose] = useState<Role>('student'),
    [live, setLive] = useState(false);
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [show, setShow] = useState(false);
  const [error, setError] = useState(message),
    [busy, setBusy] = useState(false);
  const [signup, setSignup] = useState(false),
    [name, setName] = useState(''),
    [code, setCode] = useState(''),
    [confirm, setConfirm] = useState(''),
    [notice, setNotice] = useState('');
  const sample = accounts[role];
  function reset() {
    setNotice('');
    setName('');
    setCode('');
    setConfirm('');
    setEmail('');
    setPassword('');
    setShow(false);
    setError('');
  }
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      setNotice('');
      if (signup) {
        if (!live && password !== confirm) throw Error('The passwords do not match.');
        const r = await fetch('/api/portal?signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role,
            mode: live ? 'live' : 'demo',
            name,
            email: email.trim().toLowerCase(),
            code: code.trim(),
            password: live ? '' : password,
          }),
        });
        const body: any = await r.json();
        if (!r.ok) throw Error(body.error || 'Could not register.');
        setSignup(false);
        setShow(false);
        setPassword('');
        setConfirm('');
        setCode('');
        setName('');
        setNotice('Account created. Sign in as ' + sample.name + ' to view your classroom.');
        return;
      }
      const r = await fetch('/api/portal?login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: live ? 'live' : 'demo',
          role,
          email: email.trim().toLowerCase(),
          password: live ? '' : password,
        }),
      });
      const body = (await r.json()) as any;
      if (!r.ok) throw Error(body.error || 'Unable to sign in.');
      enter(body);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="entry">
      <section className="entry-intro">
        <div className="entry-brand">
          <span className="brand-mark">
            <BookOpen />
          </span>
          LearnLens
        </div>
        <div>
          <span className="entry-caption">CLASSROOM PORTAL</span>
          <h1>
            Turn feedback
            <br />
            into progress.
          </h1>
          <p>One place for classwork, teacher feedback and focused practice.</p>
        </div>
        <small>
          <LockKeyhole size={16} />
          {offline
            ? 'Offline demonstration · Fictional records only'
            : 'Access depends on your classroom role'}
        </small>
      </section>
      <section className="entry-form">
        <form onSubmit={login}>
          <h2>{signup ? 'Create your account' : 'Sign in to LearnLens'}</h2>
          {notice && (
            <p className="entry-note" role="status">
              {notice}
            </p>
          )}
          {!offline && (
            <div className="entry-tabs">
              {['Sample classroom', 'Live classroom'].map((t, i) => (
                <button
                  key={t}
                  type="button"
                  disabled={busy}
                  aria-pressed={live === !!i}
                  onClick={() => {
                    reset();
                    setLive(!!i);
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          <fieldset disabled={busy}>
            <legend>Choose your role</legend>
            <div className="entry-roles">
              {roles
                .filter((r) => !signup || r !== 'admin')
                .map((r) => {
                  const Icon = icons[r];
                  return (
                    <label key={r} className={r === role ? 'active' : ''}>
                      <input
                        type="radio"
                        name="role"
                        value={r}
                        checked={role === r}
                        onChange={() => {
                          reset();
                          choose(r);
                        }}
                      />
                      <Icon size={24} />
                      {accounts[r].name}
                    </label>
                  );
                })}
            </div>
            <p className="entry-detail">{details[role]}</p>
            {signup && (
              <>
                <label>
                  Full name
                  <input
                    required
                    maxLength={100}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                  />
                </label>
                {live && (
                  <label>
                    Classroom code
                    <input
                      required
                      maxLength={64}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Ask your classroom administrator"
                    />
                  </label>
                )}
              </>
            )}
            {(signup || !live) && (
              <label>
                Email address
                <input
                  type="email"
                  required
                  maxLength={250}
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={live ? 'Your signed-in ChatGPT email' : 'Your demo email'}
                />
              </label>
            )}
            {!live && (
              <>
                <label htmlFor="entry-password">Password</label>
                <div className="entry-password">
                  <input
                    id="entry-password"
                    type={show ? 'text' : 'password'}
                    required
                    minLength={signup ? 8 : 1}
                    maxLength={128}
                    autoComplete={signup ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={signup ? '8–128 characters' : 'Enter your password'}
                  />
                  <button
                    type="button"
                    aria-label={show ? 'Hide password' : 'Show password'}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {signup && (
                  <label>
                    Confirm password
                    <input
                      type={show ? 'text' : 'password'}
                      required
                      maxLength={128}
                      autoComplete="new-password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Repeat your password"
                    />
                  </label>
                )}
              </>
            )}
            {signup ? (
              <p className="entry-detail">
                Your administrator can see your name, email, role and signup date.{' '}
                {role === 'student'
                  ? 'They will enroll you in a course.'
                  : 'They will assign you a course.'}{' '}
                {!live && 'Use fictional details and a unique demo password.'}
              </p>
            ) : (
              live && (
                <p className="entry-note">
                  Use the ChatGPT account linked to this role. Only the designated owner can set up a new
                  classroom.
                </p>
              )
            )}
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button className="primary entry-submit">
              {busy
                ? 'Please wait…'
                : signup
                  ? 'Create account'
                  : live
                    ? 'Continue with ChatGPT'
                    : 'Sign in as ' + sample.name}
              <ArrowRight size={17} />
            </button>
            <p className="entry-switch">
              {signup ? 'Already registered?' : 'New to LearnLens?'}{' '}
              <button
                type="button"
                onClick={() => {
                  reset();
                  if (role === 'admin') choose('student');
                  setSignup(!signup);
                }}
              >
                {signup ? 'Back to sign in' : 'Sign up'}
              </button>
            </p>
            {!signup && !live && (
              <div className="entry-note">
                <div>
                  <strong>Sample login</strong>
                  <br />
                  {sample.email}
                  <br />
                  Password • {sample.password}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(sample.email);
                    setPassword(sample.password);
                    setError('');
                  }}
                >
                  Fill details
                </button>
              </div>
            )}
          </fieldset>
        </form>
      </section>
    </main>
  );
}
