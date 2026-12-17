import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { date } from './shared/dates';
import { Sidebar, Topbar, names } from './shared/Navigation';
import { skills, status } from './model';
import { Badge, Empty, CourseIcon } from './shared/ui';
import { Admin } from './admin/Admin';
import { Assignment } from './assignments/Assignment';

import { Overview } from './dashboard/Overview';
import { Courses } from './courses/Courses';
import { AssignmentList } from './assignments/AssignmentList';
import { Feedback } from './feedback/Feedback';
import { Practice } from './practice/Practice';
import { Progress } from './progress/Progress';
import { Help } from './help/Help';
import { AssignmentEditor } from './assignments/AssignmentEditor';
import type { LoginSession } from './login';
import { useClassroom } from './hooks/useClassroom';
export function Workspace({
  auth,
  leave,
  offline,
}: {
  offline: boolean;
  auth: LoginSession;
  leave: (note?: string) => void;
}) {
  const { role, mode } = auth;
  const [page, setPage] = useState('dashboard'),
    [selected, setSelected] = useState<string | null>(null),
    [course, setCourse] = useState('all'),
    [search, setSearch] = useState(''),
    [menu, setMenu] = useState(false),
    [editor, setEditor] = useState<any>(null),
    [session, setSession] = useState<any>(null),
    [answer, setAnswer] = useState<string[]>([]),
    [hint, setHint] = useState(''),
    [outcome, setOutcome] = useState<any>(null);
  const { data, busy, error, setError, notice, logout, load, act, upload, download } = useClassroom(
    auth,
    leave,
  );
  useEffect(() => {
    const read = () => {
      const [p, id] = location.hash.slice(1).split('/');
      setPage(
        p === 'help'
          ? 'help'
          : role === 'admin'
            ? 'admin'
            : Object.hasOwn(names, p) && p !== 'admin'
              ? p
              : 'dashboard',
      );
      setSelected(id || null);
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  function go(p: string, id?: string) {
    location.hash = p + (id ? '/' + id : '');
    setMenu(false);
    setSearch('');
    setError('');
  }
  async function start(skill: string) {
    const r = await act('practice-start', { skill });
    if (r) {
      setSession(r.session);
      setAnswer(new Array(r.session.q.steps?.length || 1).fill(''));
      setHint('');
      setOutcome(null);
      go('practice');
    }
  }
  if (!data)
    return (
      <main className="loading">
        <span className="brand-mark">
          <BookOpen />
        </span>
        <h1>LearnLens</h1>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button
              onClick={() => {
                setError('');
                load().catch((e) => setError(e.message));
              }}
            >
              Try again
            </button>
            <button onClick={logout}>Sign out</button>
          </>
        ) : (
          <p>Getting your learning space ready…</p>
        )}
      </main>
    );
  if (data.bootstrap)
    return (
      <main className="loading bootstrap">
        <span className="brand-mark">
          <BookOpen />
        </span>
        <h1>Start your LearnLens classroom</h1>
        <p>
          Create a private classroom for your signed-in account, then add people, courses, and
          enrollments.
        </p>
        <button
          className="primary"
          disabled={busy}
          onClick={() => act('classroom', {}, 'Classroom created')}
        >
          Create classroom
          <ArrowRight size={16} />
        </button>
        <button onClick={logout}>Sign out</button>
        {error && <p role="alert">{error}</p>}
      </main>
    );
  const teacher = role === 'teacher';
  const me = data.me;
  const profiles = (data.profiles[me.id] || []).filter((p: any) =>
    data.assignments.some((a: any) => a.skill === p.skill),
  );
  const available = profiles.filter((p: any) =>
    data.practice.some((v: any) => v.skill === p.skill && v.enabled && v.approved),
  );
  const initials = me.name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const returned = data.submissions.filter((s: any) => s.status === 'returned');
  const queue = data.submissions.filter((s: any) => s.status === 'submitted');
  const visible = data.assignments.filter(
    (a: any) =>
      (course === 'all' || a.course === course) &&
      (!search || a.title.toLowerCase().includes(search.toLowerCase())),
  );
  const pending = data.assignments
    .filter((a: any) => !['submitted', 'returned'].includes(status(a, data.submissions, me.id)))
    .sort((a: any, b: any) => Date.parse(a.due) - Date.parse(b.due));
  const completed = data.assignments.filter((a: any) =>
    ['submitted', 'returned'].includes(status(a, data.submissions, me.id)),
  ).length;
  const nextProfile = available.find((p: any) => p.gap !== 'Diagnostic suggested') || available[0];
  const getCourse = (id: string) => data.courses.find((c: any) => c.id === id);
  const getAssignment = (id: string) => data.assignments.find((a: any) => a.id === id);
  const myAttempts = data.attempts.filter((a: any) => a.student === me.id);
  const row = (a: any) => {
    const c = getCourse(a.course);
    const s = status(a, data.submissions, me.id);
    return (
      <button key={a.id} className="assignment-row" onClick={() => go('assignments', a.id)}>
        <CourseIcon course={c} />
        <span className="row-copy">
          <strong>{a.title}</strong>
          <small>
            {c?.name} <span className="dot">·</span> Due {date(a.due)}
          </small>
        </span>
        <Badge
          tone={
            s === 'returned'
              ? 'teal'
              : s === 'overdue'
                ? 'amber'
                : s === 'submitted'
                  ? 'blue'
                  : 'neutral'
          }
        >
          {teacher ? (a.published ? 'Published' : 'Draft') : s}
        </Badge>
        <ChevronRight size={17} />
      </button>
    );
  };
  function newAssignment() {
    setEditor({
      title: '',
      instructions: '',
      course: data.courses[0]?.id || '',
      skill: skills[0],
      due: new Date(Date.now() + 7 * 86400000 - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16),
      resubmit: true,
      published: true,
      files: [],
      rubric: [
        { name: skills[0], max: 10 },
        { name: 'Clarity of explanation', max: 10 },
      ],
    });
  }
  return (
    <div className="app-shell">
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>
      <Sidebar
        role={role}
        page={page}
        menu={menu}
        initials={initials}
        busy={busy}
        logout={logout}
        go={go}
        feedbackCount={teacher ? queue.length : returned.length}
        username={me.name}
        live={data.mode === 'live'}
      />{' '}
      <div className="main-shell">
        <Topbar
          role={role}
          page={page}
          menu={menu}
          initials={initials}
          busy={busy}
          logout={logout}
          setMenu={setMenu}
        />{' '}
        <main id="main" tabIndex={-1}>
          {error && (
            <div className="alert error" role="alert">
              {error}
              <button aria-label="Dismiss error" onClick={() => setError('')}>
                <X size={17} />
              </button>
            </div>
          )}
          {notice && (
            <div className="toast" role="status">
              <CheckCircle2 size={18} />
              {notice}
            </div>
          )}
          {role === 'admin' && page !== 'help' && (
            <Admin
              data={data}
              act={act}
              busy={busy}
              refresh={() => load().catch((e) => setError(e.message))}
            />
          )}
          {role !== 'admin' && !data.courses.length && page !== 'help' && (
            <section className="panel detail-panel">
              <h2>Welcome, {me.name}</h2>
              <p>
                {teacher
                  ? 'Your administrator can now assign you a course.'
                  : 'Your administrator can now enroll you in a course.'}{' '}
                Check back here when your course is ready.
              </p>
              <button className="secondary" onClick={() => load().catch((e) => setError(e.message))}>
                Check for courses
              </button>
            </section>
          )}
          {role !== 'admin' && data.courses.length > 0 && (
            <>
              {page === 'dashboard' && (
                <Overview
                  teacher={teacher}
                  me={me}
                  data={data}
                  go={go}
                  returned={returned}
                  queue={queue}
                  pending={pending}
                  nextProfile={nextProfile}
                  getAssignment={getAssignment}
                  myAttempts={myAttempts}
                  row={row}
                  setCourse={setCourse}
                  busy={busy}
                  start={start}
                />
              )}
              {page === 'courses' && (
                <Courses teacher={teacher} data={data} go={go} setCourse={setCourse} />
              )}
              {page === 'assignments' && !selected && (
                <AssignmentList
                  teacher={teacher}
                  data={data}
                  visible={visible}
                  row={row}
                  newAssignment={newAssignment}
                  search={search}
                  setSearch={setSearch}
                  course={course}
                  setCourse={setCourse}
                />
              )}
              {page === 'assignments' &&
                selected &&
                (() => {
                  const a = getAssignment(selected);
                  return a ? (
                    <Assignment
                      key={a.id + role}
                      a={a}
                      data={data}
                      teacher={teacher}
                      busy={busy}
                      act={act}
                      upload={upload}
                      download={download}
                      go={go}
                      start={start}
                      edit={() =>
                        setEditor({
                          ...a,
                          due: new Date(Date.parse(a.due) - new Date().getTimezoneOffset() * 60000)
                            .toISOString()
                            .slice(0, 16),
                        })
                      }
                    />
                  ) : (
                    <Empty title="Assignment unavailable">
                      Return to the assignments page to see your work.
                    </Empty>
                  );
                })()}
              {page === 'feedback' && (
                <Feedback
                  start={start}
                  teacher={teacher}
                  data={data}
                  go={go}
                  returned={returned}
                  queue={queue}
                  getAssignment={getAssignment}
                  course={course}
                  setCourse={setCourse}
                  act={act}
                  busy={busy}
                  download={download}
                />
              )}
              {page === 'practice' && (
                <Practice
                  teacher={teacher}
                  data={data}
                  go={go}
                  profiles={profiles}
                  available={available}
                  act={act}
                  busy={busy}
                  start={start}
                  session={session}
                  setSession={setSession}
                  hint={hint}
                  setHint={setHint}
                  answer={answer}
                  setAnswer={setAnswer}
                  outcome={outcome}
                  setOutcome={setOutcome}
                />
              )}
              {page === 'progress' && (
                <Progress
                  teacher={teacher}
                  data={data}
                  profiles={profiles}
                  returned={returned}
                  completed={completed}
                  myAttempts={myAttempts}
                />
              )}
            </>
          )}
          {page === 'help' && <Help />}
          <footer>
            <span>
              <BookOpen size={14} />
              LearnLens
            </span>
            <p>
              {offline
                ? 'Offline sample · Files last until reload. Use fictional data only.'
                : 'Made for the way you learn.'}
            </p>
            <span>
              {mode === 'demo' ? (offline ? 'Offline sample' : 'Sample data') : 'Private classroom'}
            </span>
          </footer>
        </main>
      </div>
      {editor && (
        <AssignmentEditor
          data={data}
          go={go}
          editor={editor}
          setEditor={setEditor}
          act={act}
          busy={busy}
          upload={upload}
          error={error}
        />
      )}
    </div>
  );
}
