import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Lightbulb,
  Sparkles,
  Upload,
  X,
  ArrowLeft,
} from 'lucide-react';
import { fullDate } from '../shared/dates';
import { status } from '../model';
import { uploadLimitMB } from '../platform';
import { Badge, Heading } from '../shared/ui';

export function Assignment({ a, data, teacher, busy, act, upload, download, go, start, edit }: any) {
  const sub = data.submissions.find((s: any) => s.assignment === a.id && s.student === data.me.id);
  const [text, setText] = useState(sub?.text || ''),
    [files, setFiles] = useState<string[]>(sub?.files || []),
    [confirm, setConfirm] = useState(false);
  const submitted = sub && sub.status !== 'draft';
  return (
    <>
      <button className="text-button back" onClick={() => go('assignments')}>
        <ArrowLeft size={17} />
        All assignments
      </button>
      <Heading
        title={a.title}
        sub={`${data.courses.find((c: any) => c.id === a.course)?.name} · Due ${fullDate(a.due)}`}
        action={
          teacher ? (
            <button className="secondary" onClick={edit}>
              Edit assignment
            </button>
          ) : (
            <Badge tone={sub?.status === 'returned' ? 'teal' : 'blue'}>
              {status(a, data.submissions, data.me.id)}
            </Badge>
          )
        }
      />
      <div className="detail-grid">
        <div>
          <section className="panel detail-panel">
            <h2>Your brief</h2>
            <p className="preserve">{a.instructions}</p>
            {a.files.length > 0 && (
              <>
                <h3>Resources</h3>
                {a.files.map((id: string, i: number) => (
                  <button key={id} className="file-button" onClick={() => download(id)}>
                    <FileText size={16} />
                    Download resource {i + 1}
                  </button>
                ))}
              </>
            )}
            <h3>What success looks like</h3>
            {a.rubric.map((r: any, i: number) => (
              <div className="rubric-row" key={i}>
                <span>{r.name}</span>
                <strong>{r.max} points</strong>
              </div>
            ))}
            <p className="tiny-text muted">
              {a.resubmit
                ? 'Your teacher allows resubmissions.'
                : 'One submission is allowed for this assignment.'}
            </p>
          </section>
          {!teacher && (!submitted || a.resubmit) && (
            <section className="panel detail-panel">
              <h2>{submitted ? 'Revise your response' : 'Your response'}</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setConfirm(true);
                }}
              >
                <label>
                  Written response
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={8}
                    maxLength={20000}
                    placeholder="Show your thinking here…"
                  />
                </label>
                <label className="upload-zone">
                  <Upload size={23} />
                  <strong>Attach your work</strong>
                  <span>PDF, TXT, PNG, JPG · Up to {uploadLimitMB} MB per file</span>
                  <input
                    type="file"
                    disabled={busy || files.length >= 5}
                    accept=".pdf,.txt,.png,.jpg,.jpeg"
                    onChange={async (e) => {
                      if (e.target.files?.[0]) {
                        const f = await upload(e.target.files[0]);
                        if (f) setFiles([...files, f.id]);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
                {files.map((id, i) => (
                  <div className="attached" key={id}>
                    <button type="button" className="text-button" onClick={() => download(id)}>
                      <FileText size={16} />
                      Attachment {i + 1}
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Remove attachment ${i + 1}`}
                      onClick={() => setFiles(files.filter((f) => f !== id))}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
                <div className="button-row">
                  {!submitted && (
                    <button
                      className="secondary"
                      disabled={busy}
                      type="button"
                      onClick={() =>
                        act('submit', { assignment: a.id, text, files, draft: true }, 'Draft saved')
                      }
                    >
                      Save draft
                    </button>
                  )}
                  <button className="primary" disabled={busy || (!text.trim() && !files.length)}>
                    {submitted ? 'Submit revision' : 'Submit assignment'}
                    <ArrowRight size={17} />
                  </button>
                </div>
                {confirm && (
                  <div className="confirm-box">
                    <h3>Ready to hand it in?</h3>
                    <p>
                      Your teacher will receive this response and {files.length} attachment(s).
                      {submitted
                        ? ' This replaces the current submission; previous work remains in history.'
                        : ''}
                    </p>
                    <div className="button-row">
                      <button type="button" className="secondary" onClick={() => setConfirm(false)}>
                        Keep editing
                      </button>
                      <button
                        type="button"
                        className="primary"
                        disabled={busy}
                        onClick={async () => {
                          const r = await act(
                            'submit',
                            { assignment: a.id, text, files, draft: false },
                            'Your submission was received',
                          );
                          if (r) setConfirm(false);
                        }}
                      >
                        Confirm submission
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </section>
          )}
          {!teacher && sub && (
            <section className="panel detail-panel">
              <h2>Submission history</h2>
              {sub.history.length ? (
                sub.history
                  .slice()
                  .reverse()
                  .map((h: any, i: number) => (
                    <details key={i}>
                      <summary>
                        {h.feedback ? 'Feedback returned' : 'Submitted'} · {fullDate(h.at)}
                      </summary>
                      <p className="preserve">{h.text}</p>
                      {h.feedback && <p>{h.feedback}</p>}
                      {h.files?.map((id: string, j: number) => (
                        <button className="file-button" key={id} onClick={() => download(id)}>
                          Attachment {j + 1}
                        </button>
                      ))}
                    </details>
                  ))
              ) : (
                <p className="muted">Your draft is saved. Submit it when you’re ready.</p>
              )}
            </section>
          )}
        </div>
        <aside>
          {!teacher && sub?.status === 'returned' ? (
            <section className="panel detail-panel">
              <Badge tone="teal">Feedback is here</Badge>
              <h2>Your teacher’s perspective</h2>
              <p className="preserve">{sub.feedback}</p>
              {a.rubric.map((r: any, i: number) => (
                <div className="rubric-row" key={i}>
                  <span>{r.name}</span>
                  <strong>
                    {sub.scores[i]}/{r.max}
                  </strong>
                </div>
              ))}
              <div className="grade-total">
                <span>Official grade</span>
                <strong>
                  {sub.scores.reduce((x: number, y: number) => x + y, 0)}/
                  {a.rubric.reduce((x: number, r: any) => x + r.max, 0)}
                </strong>
              </div>
              <div className="next-mini">
                <Sparkles size={23} />
                <h3>Turn feedback into progress</h3>
                <p>A short exercise can help you work on {a.skill.toLowerCase()}.</p>
                <button
                  disabled={busy || !data.practice.find((p: any) => p.skill === a.skill)?.enabled}
                  className="primary"
                  onClick={() => start(a.skill)}
                >
                  Try focused practice
                  <ArrowRight size={16} />
                </button>
                <small>Rule-based suggestion · not an official grade</small>
              </div>
            </section>
          ) : (
            <section className="panel detail-panel">
              <span className="practice-symbol">
                <Lightbulb size={25} />
              </span>
              <h2>Show your thinking.</h2>
              <p>
                Make your process visible. Your teacher can give better feedback when they can see how
                you arrived at an answer.
              </p>
              <div className="tip">
                <CheckCircle2 size={17} />
                Read the grading rubric
              </div>
              <div className="tip">
                <CheckCircle2 size={17} />
                Explain your approach
              </div>
              <div className="tip">
                <CheckCircle2 size={17} />
                Check before submitting
              </div>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
