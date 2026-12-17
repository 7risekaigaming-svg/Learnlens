import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { fullDate } from '../shared/dates';
import { awsPortal } from '../platform';
import { Badge, Empty, Heading } from '../shared/ui';
import { CreateCourse } from '../admin/CreateCourse';

export function Admin({ data, act, busy, refresh }: any) {
  const [name, setName] = useState(''),
    [email, setEmail] = useState(''),
    [role, setRole] = useState('student'),
    [course, setCourse] = useState(data.courses[0]?.id || '');
  const active = data.courses.filter((c: any) => !c.archived);
  useEffect(() => {
    if (!data.courses.some((c: any) => !c.archived && course === c.id))
      setCourse(data.courses.find((c: any) => !c.archived)?.id || '');
  }, [data, course]);
  const students = data.users.filter((u: any) => u.role === 'student');
  return (
    <>
      <Heading
        title="Keep learning spaces healthy."
        sub="Manage people, class enrollment, and the records your workspace keeps."
      />
      <section className="panel registrations">
        <div className="section-heading">
          <h2>New registrations</h2>
          <button className="secondary" type="button" onClick={refresh}>
            Refresh list
          </button>
        </div>
        {data.joinCode && (
          <p>
            Share this classroom code with new students and teachers <code>{data.joinCode}</code>
          </p>
        )}
        {!data.users.some((u: any) => u.registeredAt) && (
          <p>Students and teachers who sign up will appear here.</p>
        )}
        {data.users
          .filter((u: any) => u.registeredAt)
          .reverse()
          .map((u: any) => {
            const assigned = data.courses.filter(
              (c: any) => c.teacher === u.id || c.students.includes(u.id),
            );
            return (
              <article key={u.id}>
                <div>
                  <strong>{u.name}</strong>
                  <p>{u.email}</p>
                </div>
                <div>
                  <Badge tone="teal">{u.role}</Badge>
                  <p>{fullDate(u.registeredAt)}</p>
                </div>
                <div>
                  {assigned.length
                    ? assigned.map((c: any) => c.code + (c.archived ? ' (archived)' : '')).join(', ')
                    : u.role === 'student'
                      ? 'Awaiting enrollment'
                      : 'Awaiting a course'}
                </div>
              </article>
            );
          })}
      </section>
      <CreateCourse data={data} busy={busy} act={act} />
      <ManageCourses data={data} busy={busy} act={act} />
      <div className="admin-grid">
        <section className="panel admin-panel">
          <h2>Invite a member</h2>
          <p>
            {awsPortal
              ? 'A member you add here must sign up and verify the matching email. No invitation email is sent.'
              : 'For self-registration, ask the person to use Sign up instead. Manually added sample profiles have no login. Live members use their invited email.'}
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await act('user', { name, email, role }, 'Member added');
              if (r) {
                setName('');
                setEmail('');
                setRole('student');
              }
            }}
          >
            <label>
              Name
              <input
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
              />
            </label>
            <label>
              Email
              <input
                required
                type="email"
                maxLength={250}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@school.edu"
              />
            </label>
            <label>
              Role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </label>
            <button className="primary" disabled={busy}>
              Add member
              <ArrowRight size={16} />
            </button>
          </form>
        </section>
        <section className="panel admin-panel">
          <h2>Enrollment</h2>
          <p>Give students access to the classes that apply to them.</p>
          <label>
            Course
            <select value={course} onChange={(e) => setCourse(e.target.value)}>
              {active.length ? (
                <>
                  {active.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </>
              ) : (
                <option value="">Create or restore a course first</option>
              )}
            </select>
          </label>
          {students.length ? (
            students.map((u: any) => {
              const enrolled = data.courses.find((c: any) => c.id === course)?.students.includes(u.id);
              return (
                <div className="member-row" key={u.id}>
                  <div>
                    <strong>{u.name}</strong>
                    <small>{u.email}</small>
                  </div>
                  <button
                    className="secondary"
                    disabled={busy || !active.some((c: any) => c.id === course)}
                    onClick={() =>
                      act(
                        'enroll',
                        { course, student: u.id, enrolled: !enrolled },
                        enrolled ? 'Student removed from course' : 'Student enrolled',
                      )
                    }
                  >
                    {enrolled ? 'Remove' : 'Enroll'}
                  </button>
                </div>
              );
            })
          ) : (
            <Empty title="Add students first">They will appear here for enrollment.</Empty>
          )}
        </section>
      </div>
      <section className="panel admin-panel">
        <div className="section-heading">
          <div>
            <h2>Members</h2>
            <p>{data.users.length} records in this classroom</p>
          </div>
          <Badge tone="teal">Server-authorized</Badge>
        </div>
        {data.users.map((u: any) => (
          <div className="member-row" key={u.id}>
            <div>
              <strong>{u.name}</strong>
              <small>
                {u.email} · {u.role}
              </small>
            </div>
            {u.id !== data.me.id && (data.mode === 'live' || !['s1', 't1'].includes(u.id)) && (
              <RemoveMember key={u.id} member={u} data={data} busy={busy} act={act} />
            )}
          </div>
        ))}
      </section>
      {awsPortal && data.revoked?.length > 0 && (
        <section className="panel admin-panel">
          <h2>Removed members</h2>
          <p>Classroom access is blocked. Add a member again to restore access without old work.
            Permanent deletion erases the Cognito login and requires a new signup.</p>
          {data.revoked.map((r: any) => (
            <div className="member-row" key={r.id}>
              <div><strong>{r.email}</strong><small>{r.role}</small></div>
              {!r.linked ? <small>No verified login linked</small> :
                <button type="button" disabled={busy} className="text-button danger"
                  onClick={() => {
                    const value = prompt('This permanently deletes the Cognito account. Type ' + r.email + ' to confirm.');
                    if (value === null) return;
                    if (value.trim() !== r.email) {
                      alert('The email did not match. Nothing was deleted.');
                      return;
                    }
                    act('delete-identity', { id: r.id, confirmEmail: value.trim() }, 'Cognito account no longer present');
                  }}>
                  {r.pending ? 'Retry Cognito deletion' : 'Permanently delete Cognito account'}
                </button>}
            </div>
          ))}
        </section>
      )}
      <section className="panel admin-panel retention">
        <h2>Retention & deletion</h2>
        <p>
          Keep learning records for {data.retention} days, then remove old submissions, practice history,
          and unreferenced files when you run cleanup.
        </p>
        <div className="button-row">
          <label>
            Retention period
            <select
              value={data.retention}
              disabled={busy}
              onChange={(e) =>
                act('retention', { days: Number(e.target.value) }, 'Retention period updated')
              }
            >
              <option value="30">30 days</option>
              <option value="90">90 days</option>
              <option value="180">180 days</option>
              <option value="365">365 days</option>
            </select>
          </label>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              confirm('Remove expired records and old unreferenced files?') &&
              act('purge', {}, 'Expired records were removed')
            }
          >
            Run retention cleanup
          </button>
        </div>
        <small>
          Cleanup is intentionally manual in this release. Review the policy with your school before
          using it with real learner data.
        </small>
      </section>
    </>
  );
}

function RemoveMember({ member, data, act, busy }: any) {
  const [replacement, setReplacement] = useState('');
  const courses = data.courses.filter((c: any) => c.teacher === member.id);
  const teachers = data.users.filter((t: any) => t.role === 'teacher' && t.id !== member.id);
  const next = teachers.find((t: any) => t.id === replacement);
  const transfer = courses.length > 0;
  const names = courses.map((c: any) => c.code).join(', ');
  return (
    <div style={{ maxWidth: '26rem', minWidth: 0 }}>
      {transfer && (
        <label>
          Transfer {names} before removal
          {teachers.length ? (
            <select disabled={busy} value={replacement} onChange={(e) => setReplacement(e.target.value)}>
              <option value="">Choose another teacher</option>
              {teachers.map((t: any) => <option key={t.id} value={t.id}>{t.name} ({t.email})</option>)}
            </select>
          ) : <small>Add another teacher first to keep these courses active.</small>}
        </label>
      )}
      <button type="button" className="text-button danger"
        disabled={busy || (transfer && !next)}
        onClick={() => {
          const message = transfer
            ? 'Transfer ' + names + ' and assignment resources to ' + next.name + ' (' + next.email + ') and remove ' + member.name + '?'
            : 'Remove ' + member.name + ' and delete their submissions, practice records and personal uploads?';
          if (confirm(message + (awsPortal ? ' Classroom access will be revoked. The Cognito account will remain.' : '')))
            act('delete-user', { id: member.id, replacement: transfer ? next.id : undefined },
              transfer ? 'Courses transferred and member removed' : 'Member removed');
        }}>
        {transfer ? 'Transfer and remove' : 'Remove member'}
      </button>
    </div>
  );
}

function ManageCourses({ data, busy, act }: any) {
  const [selection, select] = useState({ id: '', mode: '' });
  const [code, setCode] = useState('');
  const teachers = data.users.filter((u: any) => u.role === 'teacher');
  function open(id = '', mode = '') {
    setCode('');
    select({ id, mode });
  }
  return (
    <section className="panel admin-panel">
      <h2>Manage courses</h2>
      <p>Archive a course to hide it from teachers and students. Restore it here to reopen it.</p>
      {!data.courses.length && <p>No courses yet.</p>}
      {data.courses.map((c: any) => {
        const teacher = teachers.find((u: any) => u.id === c.teacher);
        const mode = selection.id === c.id && selection.mode;
        return (
          <article key={c.id}>
            <div className="member-row">
              <div style={{overflowWrap:'anywhere'}}>
                <strong>{c.code} · {c.name}{c.archived ? ' (archived)' : ''}</strong>
                <small>{teacher?.name || 'Unassigned'} · {c.students.length} enrolled</small>
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:12 }}>
                <button type="button" className="secondary" disabled={busy} onClick={() => open(c.id,'edit')}>Edit course</button>
                <button type="button" className="secondary" disabled={busy} onClick={async () => {
                  if (await act('archive-course', { id:c.id, archived: !c.archived },
                    c.archived ? 'Course restored' : 'Course archived')) open();
                }}>{c.archived ? 'Restore' : 'Archive'}</button>
                <button type="button" className="text-button danger" disabled={busy} onClick={() => open(c.id,'delete')}>Delete course</button>
              </div>
            </div>
            {mode === 'edit' && (
              <form key={data.version} onSubmit={async e => {
                e.preventDefault();
                const values = Object.fromEntries(new FormData(e.currentTarget));
                if (values.teacher !== c.teacher && !confirm('Transfer this course and its assignments to the selected teacher?')) return;
                if (await act('course', {id:c.id, ...values}, 'Course updated')) open();
              }}>
                <div className="form-grid">
                  <label>Course name<input required name="name" maxLength={100} defaultValue={c.name}/></label>
                  <label>Code<input required name="code" maxLength={30} defaultValue={c.code}/></label>
                  <label>Teacher<select required name="teacher" defaultValue={c.teacher}>
                    {teachers.map((t:any) => <option key={t.id} value={t.id}>{t.name} ({t.email})</option>)}
                  </select></label>
                  <label>Description<input required name="description" maxLength={300} defaultValue={c.description}/></label>
                </div>
                <button className="primary" disabled={busy}>Save changes</button>
                <button type="button" className="secondary" disabled={busy} onClick={() => open()}>Cancel</button>
              </form>
            )}
            {mode === 'delete' && (
              <form onSubmit={async e => {
                e.preventDefault();
                if (code !== c.code || !confirm('Permanently delete ' + c.name + ' (' + c.code + ')? This cannot be undone.')) return;
                if (await act('delete-course', {id:c.id, confirmCode:code}, 'Course deleted')) open();
              }}>
                <p className="danger">This permanently deletes enrollments, assignments, submissions, feedback, grades and files used only by this course. Accounts and shared skill practice remain.</p>
                <label>Type {c.code} exactly to confirm
                  <input required autoComplete="off" value={code} onChange={e => setCode(e.target.value)}/>
                </label>
                <button type="button" className="secondary" disabled={busy} onClick={() => open()}>Cancel</button>
                <button className="text-button danger" disabled={busy || code !== c.code}>Permanently delete course</button>
              </form>
            )}
          </article>
        );
      })}
    </section>
  );
}
