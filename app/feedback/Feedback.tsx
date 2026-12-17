import { coach } from '../ai/classifier';
import { skills } from '../model';
import { ArrowRight } from 'lucide-react';
import { date } from '../shared/dates';
import { Badge, Empty, Heading } from '../shared/ui';
import { Review } from '../feedback/Review';
export function Feedback({
  teacher,
  data,
  go,
  returned,
  start,
  queue,
  getAssignment,
  course,
  setCourse,
  act,
  busy,
  download,
}: any) {
  return (
    <>
      <Heading
        title={teacher ? 'Feedback that moves learning forward.' : 'Good feedback is a new beginning.'}
        sub={
          teacher
            ? 'Review student work, score the rubric, and give one useful next step.'
            : 'Understand what went well, what needs work, and what to do next.'
        }
      />
      {teacher ? (
        <>
          <div className="filters">
            <label>
              Course
              <select value={course} onChange={(e) => setCourse(e.target.value)}>
                <option value="all">All courses</option>
                {data.courses.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <Badge tone="blue">{queue.length} awaiting review</Badge>
          </div>
          {queue
            .filter((s: any) => course === 'all' || getAssignment(s.assignment)?.course === course)
            .map((s: any) => (
              <Review
                key={s.id}
                s={s}
                a={getAssignment(s.assignment)}
                student={data.users.find((u: any) => u.id === s.student)}
                busy={busy}
                act={act}
                download={download}
              />
            ))}
          {!queue.length && (
            <Empty title="Your review queue is clear">New submissions will appear here.</Empty>
          )}
        </>
      ) : (
        <div className="feedback-grid">
          {returned.map((s: any) => (
            <section className="panel feedback-full" key={s.id}>
              <div className="section-heading">
                <Badge tone="teal">Returned {date(s.returned)}</Badge>
                <strong>
                  {s.scores.reduce((a: number, b: number) => a + b, 0)} /{' '}
                  {getAssignment(s.assignment).rubric.reduce((a: number, r: any) => a + r.max, 0)}
                </strong>
              </div>
              <h2>{getAssignment(s.assignment).title}</h2>
              <p>{s.feedback}</p>
              <PracticeTip feedback={s.feedback} skill={getAssignment(s.assignment).skill}
                practice={data.practice} busy={busy} start={start} />
              <button className="text-button" onClick={() => go('assignments', s.assignment)}>
                See rubric & next steps
                <ArrowRight size={16} />
              </button>
            </section>
          ))}
          {!returned.length && (
            <Empty title="Your feedback story starts here">
              Once a teacher returns your work, you’ll see their feedback here.
            </Empty>
          )}
        </div>
      )}
    </>
  );
}

export function PracticeTip({ feedback, skill, practice, busy, start }: any) {
  const index = skills.indexOf(skill);
  const lesson = index >= 0 ? coach(index, feedback || '') : null;
  const match = lesson?.matched.length ? lesson : null;
  const enabled = practice?.some((p: any) => p.skill === skill && p.enabled && p.approved);
  return (
    <div className="next-mini">
      <small>{match ? 'AI practice suggestion based on teacher feedback' : 'Practice the assignment skill'}</small>
      <h3>{match?.title || skill}</h3>
      <p>{match?.tip || 'Try one exercise, then use your teacher’s comments to revise your answer.'}</p>
      {match && <p><strong>Example: </strong>{match.example}</p>}
      {enabled ? (
        <button className="primary" disabled={busy} onClick={() => start(skill)}>
          Try focused practice <ArrowRight size={16} />
        </button>
      ) : <small>Practice exercises are currently unavailable for this skill.</small>}
    </div>
  );
}
