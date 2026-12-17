import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { fullDate } from '../shared/dates';
import { Badge } from '../shared/ui';

export function Review({ s, a, student, busy, act, download }: any) {
  const [source, setSource] = useState(''),
    [focus, setFocus] = useState('');
  const [scores, setScores] = useState(a.rubric.map(() => '')),
    [feedback, setFeedback] = useState('');
  return (
    <section className="panel review">
      <div className="section-heading">
        <div>
          <h2>{a.title}</h2>
          <p>
            {student?.name} · Submitted {fullDate(s.created)}
          </p>
        </div>
        <Badge tone="blue">Ready to review</Badge>
      </div>
      <div className="review-grid">
        <div className="student-work">
          <h3>Student response</h3>
          <p className="preserve">{s.text || 'See attached work.'}</p>
          {s.files.map((id: string, i: number) => (
            <button className="file-button" key={id} onClick={() => download(id)}>
              Attachment {i + 1}
            </button>
          ))}
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await act(
              'feedback',
              { submission: s.id, scores: scores.map(Number), feedback },
              'Feedback returned to student',
            );
          }}
        >
          <h3>Rubric scores</h3>
          {a.rubric.map((r: any, i: number) => (
            <label className="score-label" key={i}>
              <span>{r.name}</span>
              <input
                required
                type="number"
                min={0}
                max={r.max}
                step="0.5"
                value={scores[i]}
                onChange={(e) =>
                  setScores(scores.map((v: string, j: number) => (i === j ? e.target.value : v)))
                }
              />
              <span>/ {r.max}</span>
            </label>
          ))}
          <div className="draft">
            <label>
              Coaching focus (optional)
              <input
                value={focus}
                maxLength={250}
                placeholder="For example, check by substitution"
                onChange={(e) => setFocus(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={async () => {
                const r = await act('ai-draft', { submission: s.id, focus: focus.trim() });
                if (r) {
                  setSource(r.source);
                  setFeedback((f) => (f ? f + ' ' + r.text : r.text));
                }
              }}
            >
              <Sparkles size={16} />
              Draft feedback with AI
            </button>
            <p aria-live="polite">{source || 'Review and edit the suggestion before returning it.'}</p>
          </div>
          <label>
            Actionable feedback
            <textarea
              required
              minLength={1}
              maxLength={10000}
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="What went well? What should the student try next?"
            />
          </label>
          <button className="primary" disabled={busy}>
            Return feedback
            <ArrowRight size={17} />
          </button>
        </form>
      </div>
    </section>
  );
}
