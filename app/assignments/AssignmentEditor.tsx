import { ArrowRight, X } from 'lucide-react';

import { skills } from '../model';

export function AssignmentEditor({ data, go, editor, setEditor, act, busy, upload, error }: any) {
  return (
    <div className="modal-backdrop">
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <div className="section-heading">
          <h2 id="editor-title">{editor.id ? 'Edit assignment' : 'Create an assignment'}</h2>
          <button
            className="icon-button"
            onClick={() => setEditor(null)}
            aria-label="Close assignment editor"
          >
            <X />
          </button>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await act(
              'assignment',
              { ...editor, due: new Date(editor.due).toISOString() },
              editor.published ? 'Assignment published' : 'Assignment saved',
            );
            if (r) {
              setEditor(null);
              go('assignments', r.id);
            }
          }}
        >
          <label>
            Assignment title
            <input
              required
              autoFocus
              maxLength={150}
              value={editor.title}
              onChange={(e) => setEditor({ ...editor, title: e.target.value })}
              placeholder="Give your students a clear goal"
            />
          </label>
          <div className="form-grid">
            <label>
              Course
              <select
                value={editor.course}
                onChange={(e) => setEditor({ ...editor, course: e.target.value })}
              >
                {data.courses.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Due date & time
              <input
                required
                type="datetime-local"
                value={editor.due}
                onChange={(e) => setEditor({ ...editor, due: e.target.value })}
              />
            </label>
          </div>
          <label>
            Instructions
            <textarea
              required
              rows={4}
              maxLength={10000}
              value={editor.instructions}
              onChange={(e) => setEditor({ ...editor, instructions: e.target.value })}
              placeholder="What should students do? What does success look like?"
            />
          </label>
          <label>
            Target skill
            <select
              value={editor.skill}
              onChange={(e) =>
                setEditor({
                  ...editor,
                  skill: e.target.value,
                  rubric: editor.rubric.map((r: any, i: number) =>
                    i === 0 ? { ...r, name: e.target.value } : r,
                  ),
                })
              }
            >
              {skills.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <h3>Grading rubric</h3>
          {editor.rubric.map((r: any, i: number) => (
            <div className="rubric-editor" key={i}>
              <label>
                Criterion {i + 1}
                <input
                  required
                  maxLength={100}
                  value={r.name}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      rubric: editor.rubric.map((r: any, j: number) =>
                        i === j ? { ...r, name: e.target.value } : r,
                      ),
                    })
                  }
                />
              </label>
              <label>
                Points
                <input
                  required
                  type="number"
                  min={1}
                  max={100}
                  value={r.max}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      rubric: editor.rubric.map((r: any, j: number) =>
                        i === j ? { ...r, max: Number(e.target.value) } : r,
                      ),
                    })
                  }
                />
              </label>
            </div>
          ))}
          <label className="check-label">
            <input
              type="checkbox"
              checked={editor.resubmit}
              onChange={(e) => setEditor({ ...editor, resubmit: e.target.checked })}
            />
            Allow resubmissions
          </label>
          <label className="check-label">
            <input
              type="checkbox"
              checked={editor.published}
              onChange={(e) => setEditor({ ...editor, published: e.target.checked })}
            />
            Publish for students
          </label>
          <label>
            Resource attachment
            <input
              type="file"
              accept=".pdf,.txt,.png,.jpg,.jpeg"
              disabled={busy}
              onChange={async (e) => {
                if (e.target.files?.[0]) {
                  const f = await upload(e.target.files[0]);
                  if (f) setEditor((v: any) => ({ ...v, files: [...v.files, f.id] }));
                }
              }}
            />
          </label>
          <small>{editor.files.length} file(s) attached · maximum 5</small>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="button-row">
            <button type="button" className="secondary" onClick={() => setEditor(null)}>
              Cancel
            </button>
            <button disabled={busy} className="primary">
              {busy ? 'Saving…' : editor.published ? 'Publish assignment' : 'Save draft'}
              <ArrowRight size={17} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
