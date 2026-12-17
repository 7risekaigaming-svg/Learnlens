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
  useEffect(() => {
    if (!course && data.courses.length) setCourse(data.courses[0].id);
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
                    ? assigned.map((c: any) => c.code).join(', ')
                    : u.role === 'student'
                      ? 'Awaiting enrollment'
                      : 'Awaiting a course'}
                </div>
              </article>
            );
          })}
      </section>
      <CreateCourse data={data} busy={busy} act={act} />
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
              {data.courses.length ? (
                <>
                  {data.courses.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </>
              ) : (
                <option value="">Create a course first</option>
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
                    disabled={busy || !course}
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
              <button
                className="text-button danger"
                disabled={busy}
                onClick={() =>
                  confirm('Remove this member and their work?') &&
                  act('delete-user', { id: u.id }, 'Member and their submitted records removed')
                }
              >
                Remove member
              </button>
            )}
          </div>
        ))}
      </section>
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
