import { uid, now, skills } from '../../model';
import { fail, str } from './http';
import { teacher, courseAllowed, assignment, files } from './policy';
export function publishAssignment(ctx: any, b: any, extra: any) {
  const d = ctx.data;
  teacher(ctx);
  const c = d.courses.find((c: any) => c.id === b.course);
  if (!courseAllowed(c, ctx)) fail('Course access required.', 403);
  const old = b.id ? assignment(ctx, b.id) : null;
  if (old && old.course !== c.id) fail('Assignments cannot be moved between courses.');
  if (
    old &&
    d.submissions.some((s: any) => s.assignment === old.id) &&
    JSON.stringify(old.rubric) !== JSON.stringify(b.rubric)
  )
    fail(
      'Rubrics are locked once students have started. Create a new assignment for a different rubric.',
    );
  if (!skills.includes(b.skill)) fail('Choose a supported skill.');
  if (!Array.isArray(b.rubric) || !b.rubric.length || b.rubric.length > 8)
    fail('Add 1–8 rubric criteria.');
  const rubric = b.rubric.map((r: any) => {
    const max = Number(r.max);
    if (!Number.isFinite(max) || max < 1 || max > 100)
      fail('Criterion points must be between 1 and 100.');
    return { name: str(r.name, 100), max };
  });
  if (!Number.isFinite(Date.parse(b.due))) fail('Choose a valid deadline.');
  const a = {
    id: old?.id || uid(),
    title: str(b.title, 150),
    instructions: str(b.instructions, 10000),
    course: c.id,
    skill: b.skill,
    due: new Date(b.due).toISOString(),
    rubric,
    resubmit: !!b.resubmit,
    published: !!b.published,
    files: files(ctx, b.files || [], old?.files),
  };
  if (old) Object.assign(old, a);
  else d.assignments.push(a);
  extra.id = a.id;
}
export function submitWork(ctx: any, b: any, extra: any) {
  const d = ctx.data;
  if (ctx.role !== 'student') fail('Student access required.', 403);
  const a = assignment(ctx, b.assignment);
  let s = d.submissions.find((s: any) => s.assignment === a.id && s.student === ctx.user.id);
  if (s && s.status !== 'draft' && !a.resubmit)
    fail('Resubmissions are not enabled for this assignment.');
  const text = typeof b.text === 'string' ? b.text.trim() : '';
  if (text.length > 20000) fail('Please keep your response under 20,000 characters.');
  const attached = files(ctx, b.files || []);
  if (!b.draft && !text && !attached.length)
    fail('Write a response or attach a file before submitting.');
  if (!s) {
    s = { id: uid(), assignment: a.id, student: ctx.user.id, history: [] };
    d.submissions.push(s);
  }
  if (s.status === 'returned' && !b.draft) {
    s.history.push({
      text: s.text,
      at: s.returned,
      feedback: s.feedback,
      scores: s.scores,
      files: s.files,
    });
  }
  if (b.draft && s.status !== 'draft' && s.status)
    fail('Use Submit revision to preserve the returned feedback.');
  Object.assign(s, { text, files: attached, status: b.draft ? 'draft' : 'submitted', created: now() });
  if (!b.draft) {
    s.history.push({ text, files: attached, at: now() });
    delete s.feedback;
    delete s.scores;
    delete s.returned;
  }
  extra.message = b.draft ? 'Draft saved' : 'Submission received';
}
export function returnFeedback(ctx: any, b: any) {
  const d = ctx.data;
  teacher(ctx);
  const s = d.submissions.find((s: any) => s.id === b.submission);
  if (!s || s.status !== 'submitted') fail('Choose a submitted response.');
  const a = assignment(ctx, s.assignment);
  if (
    !Array.isArray(b.scores) ||
    b.scores.length !== a.rubric.length ||
    b.scores.some(
      (v: any, i: number) =>
        typeof v !== 'number' || !Number.isFinite(v) || Number(v) < 0 || Number(v) > a.rubric[i].max,
    )
  )
    fail('Each rubric score must be within its points range.');
  s.scores = b.scores.map(Number);
  s.feedback = str(b.feedback, 10000);
  s.status = 'returned';
  s.returned = now();
}
