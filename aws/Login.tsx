import { useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  Presentation,
  ShieldCheck,
  ArrowRight,
  LockKeyhole,
} from 'lucide-react';
import { accounts, roles, type Role } from '../app/access';
export type LoginSession = { token: string; role: Role; mode: 'live'; expires: number };
export default function Login({ enter, message }: any) {
  const [role, setRole] = useState<Role>('student'),
    [step, setStep] = useState('login');
  const [email, mail] = useState(''),
    [password, pass] = useState(''),
    [name, rename] = useState(''),
    [code, join] = useState(''),
    [pin, verify] = useState('');
  const [error, report] = useState(message),
    [busy, wait] = useState(false);
  const creating = step === 'signup' || step === 'activate';
  function next(value: string) {
    report('');
    verify('');
    setStep(value);
  }
  async function send(action: string) {
    wait(true);
    report('');
    try {
      const r = await fetch('/api/portal?auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: action, role, email, password, name, code, pin }),
      });
      const data: any = await r.json();
      if (!r.ok) throw Error(data.error || 'Please try again.');
      if (data.confirm) {
        next('confirm');
        return;
      }
      enter(data);
    } catch (e: any) {
      report(e.message);
    } finally {
      wait(false);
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
          Email verification with Amazon Cognito
        </small>
      </section>
      <section className="entry-form">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(step);
          }}
        >
          <h2>
            {step === 'confirm'
              ? 'Verify your email'
              : step === 'activate'
                ? 'Activate administrator'
                : creating
                  ? 'Create your account'
                  : 'Sign in to LearnLens'}
          </h2>
          <fieldset disabled={busy}>
            {step !== 'confirm' && step !== 'activate' && (
              <>
                <legend>Choose your role</legend>
                <div className="entry-roles">
                  {roles
                    .filter((r) => !creating || r !== 'admin')
                    .map((r) => {
                      const Icon = { student: GraduationCap, teacher: Presentation, admin: ShieldCheck }[
                        r
                      ];
                      return (
                        <label key={r} className={role === r ? 'active' : ''}>
                          <input
                            type="radio"
                            name="role"
                            checked={r === role}
                            onChange={() => {
                              setRole(r);
                              report('');
                              pass('');
                              join('');
                            }}
                          />
                          <Icon />
                          {accounts[r].name}
                        </label>
                      );
                    })}
                </div>
              </>
            )}
            {creating && (
              <label>
                Full name
                <input required value={name} onChange={(e) => rename(e.target.value)} maxLength={100} />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => mail(e.target.value)}
                maxLength={250}
              />
            </label>
            <label>
              Password
              <input
                type="password"
                required
                autoComplete={creating ? 'new-password' : 'current-password'}
                minLength={12}
                maxLength={128}
                value={password}
                onChange={(e) => pass(e.target.value)}
              />
            </label>
            {creating && (
              <p>
                Use 12 or more characters with uppercase and lowercase letters, a number and a symbol.
              </p>
            )}
            {role !== 'admin' && (
              <label>
                Classroom code {creating ? '' : '(first sign-in only)'}
                <input
                  value={code}
                  onChange={(e) => join(e.target.value)}
                  placeholder="Provided by your administrator"
                />
              </label>
            )}
            {step === 'confirm' && (
              <label>
                Verification code from your email
                <input
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  required
                  value={pin}
                  onChange={(e) => verify(e.target.value)}
                />
              </label>
            )}
            {creating && (
              <p>Your classroom administrator can see your name, email, role and registration date.</p>
            )}
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button className="primary entry-submit">
              {busy
                ? 'Please wait…'
                : creating
                  ? 'Send verification code'
                  : step === 'confirm'
                    ? 'Verify and sign in'
                    : 'Sign in as ' + accounts[role].name}
              <ArrowRight size={16} />
            </button>
            <p className="entry-switch">
              {step === 'login' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      pass('');
                      next(role === 'admin' ? 'activate' : 'signup');
                    }}
                  >
                    {role === 'admin' ? 'Activate designated owner' : 'Sign up'}
                  </button>{' '}
                  ·{' '}
                  <button type="button" onClick={() => next('confirm')}>
                    Verify email
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => next('login')}>
                  Back to sign in
                </button>
              )}
            </p>
            {step === 'confirm' && (
              <button type="button" className="text-button" onClick={() => send('resend')}>
                Resend code
              </button>
            )}
          </fieldset>
        </form>
      </section>
    </main>
  );
}
