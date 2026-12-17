import { Check, CheckCircle2, GraduationCap, Lightbulb, Target, Users } from 'lucide-react';
import { date } from '../shared/dates';
import { Badge, Empty, Heading, SkillBars } from '../shared/ui';

export function Progress({ teacher, data, profiles, returned, completed, myAttempts }: any) {
  return (
    <>
      <Heading
        title={teacher ? 'See the learning behind the grades.' : 'Look how far you’re coming.'}
        sub="Grades, completion, and practice tell different parts of your story."
      />
      {teacher ? (
        <div className="student-profiles">
          {data.users
            .filter((u: any) => u.role === 'student')
            .map((u: any) => (
              <section className="panel" key={u.id}>
                <h2>
                  <Users size={20} />
                  {u.name}
                </h2>
                <SkillBars profiles={data.profiles[u.id] || []} />
              </section>
            ))}
        </div>
      ) : (
        <>
          <div className="stats">
            <div className="stat">
              <span className="stat-icon blue">
                <CheckCircle2 />
              </span>
              <div>
                <span>Assignment completion</span>
                <strong>
                  {completed}/{data.assignments.length}
                </strong>
                <small>Submitted or returned</small>
              </div>
            </div>
            <div className="stat">
              <span className="stat-icon teal">
                <Target />
              </span>
              <div>
                <span>Practice accuracy</span>
                <strong>
                  {myAttempts.length
                    ? Math.round(
                        (myAttempts.filter((a: any) => a.correct).length / myAttempts.length) * 100,
                      ) + '%'
                    : '—'}
                </strong>
                <small>{myAttempts.length} attempts, including hints</small>
              </div>
            </div>
            <div className="stat">
              <span className="stat-icon purple">
                <GraduationCap />
              </span>
              <div>
                <span>Official graded work</span>
                <strong>{returned.length}</strong>
                <small>Teacher-assigned grades only</small>
              </div>
            </div>
          </div>
          <div className="dashboard-grid">
            <section className="panel progress-panel">
              <h2>Your skill picture</h2>
              <p className="muted">
                Estimated accuracy from up to 8 recent independent attempts. At least 3 are needed; this
                is not a mastery certification.
              </p>
              <SkillBars profiles={profiles} />
            </section>
            <section className="panel progress-panel">
              <h2>Practice, over time</h2>
              <p className="muted">Each bar represents one completed activity.</p>
              <div
                className="history-bars"
                role="img"
                aria-label={myAttempts
                  .slice(-10)
                  .map((a: any) => date(a.at) + ': ' + (a.correct ? 'correct' : 'needs practice'))
                  .join(', ')}
              >
                {myAttempts.slice(-10).map((a: any, i: number) => (
                  <div key={a.id}>
                    <div
                      className={'history-bar ' + (a.correct ? 'right' : 'wrong')}
                      style={{ height: a.correct ? 110 : 35 }}
                    />
                    <span>{i + 1}</span>
                  </div>
                ))}
              </div>
              <div className="chart-legend">
                <span>
                  <i className="teal-dot" />
                  Correct
                </span>
                <span>
                  <i className="gray-dot" />
                  Needs practice
                </span>
              </div>
              <p className="muted tiny-text">
                Attempts are shown in chronological order. Hinted attempts remain in this history.
              </p>
            </section>
          </div>
          <section className="panel progress-panel">
            <div className="section-heading">
              <h2>Recent practice</h2>
              <Badge tone="teal">Every attempt is a step forward</Badge>
            </div>
            {myAttempts
              .slice(-6)
              .reverse()
              .map((a: any) => (
                <div className="history-row" key={a.id}>
                  <span className={'history-icon ' + (a.correct ? 'teal' : 'amber')}>
                    {a.correct ? <Check size={17} /> : <Lightbulb size={17} />}
                  </span>
                  <div>
                    <strong>{a.skill}</strong>
                    <small>
                      {date(a.at)} · {a.hinted ? 'With a hint' : 'Independent attempt'}
                    </small>
                  </div>
                  <Badge tone={a.correct ? 'teal' : 'neutral'}>
                    {a.correct ? 'Correct' : 'Keep practicing'}
                  </Badge>
                </div>
              ))}
            {!myAttempts.length && (
              <Empty title="Your progress starts with one step">
                Complete a diagnostic to begin your practice history.
              </Empty>
            )}
          </section>
        </>
      )}
    </>
  );
}
