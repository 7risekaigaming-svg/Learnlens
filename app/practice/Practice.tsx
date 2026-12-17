import { ArrowRight, Clock3, Lightbulb, Target, ArrowLeft, ShieldCheck } from 'lucide-react';

import { Badge, Heading } from '../shared/ui';
import { Coach } from '../practice/Coach';
export function Practice({
  teacher,
  data,
  go,
  profiles,
  available,
  act,
  busy,
  start,
  session,
  setSession,
  hint,
  setHint,
  answer,
  setAnswer,
  outcome,
  setOutcome,
}: any) {
  return (
    <>
      <Heading
        title="A little practice. A clearer understanding."
        sub="Build confidence in the skills that matter to you."
      />
      <div className="info-strip">
        <ShieldCheck size={19} />
        <span>
          <strong>Transparent learning support.</strong> The AI coach matches your question to a study
          strategy on this device. Practice never changes official grades.
        </span>
      </div>
      {!teacher && !session && available.length > 0 && (
        <Coach profiles={available} start={start} busy={busy} />
      )}
      {teacher ? (
        <div className="practice-grid">
          {data.practice.map((p: any) => (
            <section className="panel practice-card" key={p.skill}>
              <Badge tone={p.enabled ? 'teal' : 'neutral'}>
                {p.enabled ? 'Available to students' : 'Disabled'}
              </Badge>
              <h2>{p.skill}</h2>
              <p>Curated multiple-choice, short-answer, and step-by-step exercises.</p>
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  act(
                    'practice-settings',
                    { ...p, enabled: !p.enabled },
                    p.enabled ? 'Practice disabled' : 'Practice enabled',
                  )
                }
              >
                {p.enabled ? 'Disable practice' : 'Enable practice'}
              </button>
            </section>
          ))}
        </div>
      ) : session ? (
        <section className="panel exercise">
          <button className="text-button" onClick={() => setSession(null)}>
            <ArrowLeft size={16} />
            Back to practice
          </button>
          <div className="exercise-meta">
            <Badge tone="blue">{session.skill}</Badge>
            <span>
              {session.level === 1 ? 'Foundation' : 'Developing'} · {session.q.type} · 3 min
            </span>
          </div>
          <h2>{session.q.prompt}</h2>
          <p className="muted">Learning goal: apply {session.skill.toLowerCase()} independently.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await act('answer', { session: session.id, answers: answer });
              if (r) setOutcome(r.result);
            }}
          >
            {session.q.type === 'multiple choice' ? (
              <fieldset disabled={!!outcome}>
                <legend className="sr-only">Choose an answer</legend>
                {session.q.options.map((o: string) => (
                  <label className={'choice ' + (answer[0] === o ? 'chosen' : '')} key={o}>
                    <input
                      type="radio"
                      name="answer"
                      required
                      checked={answer[0] === o}
                      onChange={() => setAnswer([o])}
                    />
                    {o}
                  </label>
                ))}
              </fieldset>
            ) : (
              <div className="answer-fields">
                {(session.q.steps || ['Your answer']).map((step: string, i: number) => (
                  <label key={i}>
                    {session.q.steps && <span className="step-number">{i + 1}</span>}
                    {step}
                    <input
                      required
                      disabled={!!outcome}
                      maxLength={500}
                      value={answer[i] || ''}
                      onChange={(e) =>
                        setAnswer(answer.map((v: string, j: number) => (j === i ? e.target.value : v)))
                      }
                      placeholder="Type your answer"
                      autoComplete="off"
                    />
                  </label>
                ))}
              </div>
            )}
            {hint && (
              <div className="hint">
                <Lightbulb size={19} />
                {hint}
              </div>
            )}
            {!outcome && (
              <div className="button-row">
                <button
                  type="button"
                  className="text-button"
                  disabled={busy || !!hint}
                  onClick={async () => {
                    const r = await act('hint', { session: session.id });
                    if (r) setHint(r.hint);
                  }}
                >
                  <Lightbulb size={17} />
                  Give me a hint
                </button>
                <button className="primary" disabled={busy}>
                  Check my answer
                  <ArrowRight size={17} />
                </button>
              </div>
            )}
          </form>
          {outcome && (
            <div className={'result ' + (outcome.correct ? 'correct' : '')}>
              <h3>{outcome.correct ? 'You’ve got it.' : 'This is a good place to learn.'}</h3>
              <p>{outcome.solution}</p>
              <small>
                {outcome.hinted
                  ? 'Completed with a hint. Saved as supported practice.'
                  : 'Saved to your practice history.'}{' '}
                One answer does not establish mastery.
              </small>
              <div className="button-row">
                <button
                  className="secondary"
                  onClick={() => {
                    setSession(null);
                    go('progress');
                  }}
                >
                  See my progress
                </button>
                <button className="primary" disabled={busy} onClick={() => start(session.skill)}>
                  Practice again
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <div className="practice-grid">
          {profiles
            .filter((p: any) => data.assignments.some((a: any) => a.skill === p.skill))
            .map((p: any) => {
              const enabled = data.practice.find((v: any) => v.skill === p.skill)?.enabled;
              return (
                <section className="panel practice-card" key={p.skill}>
                  <span className="practice-symbol">
                    <Target size={24} />
                  </span>
                  <Badge tone={p.gap === 'Tentative focus' ? 'amber' : 'teal'}>{p.gap}</Badge>
                  <h2>{p.skill}</h2>
                  <p>{p.reason}</p>
                  <div className="practice-detail">
                    <Clock3 size={15} />3 minutes <span>·</span>
                    {p.level === 1 ? 'Foundation' : 'Developing'}
                  </div>
                  {p.evidence.length > 0 && (
                    <details>
                      <summary>Why this was recommended</summary>
                      {p.evidence.map((e: any) => (
                        <p key={e.id}>
                          <strong>
                            {e.title}: {e.score}/{e.max}
                          </strong>
                          <br />
                          {e.feedback}
                        </p>
                      ))}
                    </details>
                  )}
                  <button className="primary" disabled={busy || !enabled} onClick={() => start(p.skill)}>
                    {enabled
                      ? p.attempts
                        ? 'Continue practice'
                        : 'Try a diagnostic'
                      : 'Disabled by teacher'}
                    <ArrowRight size={16} />
                  </button>
                </section>
              );
            })}
        </div>
      )}
    </>
  );
}
