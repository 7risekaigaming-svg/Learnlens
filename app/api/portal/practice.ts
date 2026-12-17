import { uid, now, profile, exercise } from '../../model';
import { fail } from './http';
import { teacher } from './policy';
export function configurePractice(ctx: any, b: any) {
  const d = ctx.data;
  teacher(ctx);
  if (!d.courses.some((c: any) => !c.archived && c.teacher === ctx.user.id))
    fail('A course assignment is required.', 403);
  const p = d.practice.find((p: any) => p.skill === b.skill);
  if (!p) fail('Skill not found.');
  Object.assign(p, {
    approved: !!b.approved,
    enabled: !!b.enabled,
    title: typeof b.title === 'string' ? b.title.slice(0, 120) : '',
    note: typeof b.note === 'string' ? b.note.slice(0, 1000) : '',
  });
}
function canPractice(ctx: any, skill: string) {
  return ctx.data.courses.some((c: any) => !c.archived && c.students.includes(ctx.user.id) &&
    ctx.data.assignments.some((a: any) => a.course === c.id && a.skill === skill && a.published));
}
export function startPractice(ctx: any, b: any, extra: any) {
  const d = ctx.data;
  if (ctx.role !== 'student') fail('Student access required.', 403);
  const p = d.practice.find((p: any) => p.skill === b.skill);
  if (!p?.approved || !p?.enabled) fail('This practice is not currently available.');
  if (!canPractice(ctx, b.skill)) fail('Enroll in a course with this skill first.', 403);
  const prof = profile(d, ctx.user.id).find((p: any) => p.skill === b.skill)!;
  const q = exercise(
    b.skill,
    prof.level,
    d.attempts.filter((p: any) => p.student === ctx.user.id && p.skill === b.skill).length,
  );
  if (q.type === 'multiple choice') {
    for (let i = q.options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [q.options[i], q.options[j]] = [q.options[j], q.options[i]];
    }
  } else delete q.options;
  const session = {
    id: uid(),
    student: ctx.user.id,
    skill: b.skill,
    level: prof.level,
    q,
    hinted: false,
    created: now(),
  };
  d.sessions = d.sessions.filter((s: any) => s.student !== ctx.user.id);
  d.sessions.push(session);
  const { expected, solution, hint, ...publicQ } = q;
  extra.session = { ...session, q: publicQ };
}
export function giveHint(ctx: any, b: any, extra: any) {
  const d = ctx.data;
  const s = d.sessions.find((s: any) => s.id === b.session && s.student === ctx.user.id);
  if (!s) fail('Start a new practice activity.');
  if (!canPractice(ctx, s.skill)) fail('This practice is no longer available.', 403);
  s.hinted = true;
  extra.hint = s.q.hint;
}
export function checkAnswer(ctx: any, b: any, extra: any) {
  const d = ctx.data;
  if (ctx.role !== 'student') fail('Student access required.', 403);
  const s = d.sessions.find((s: any) => s.id === b.session && s.student === ctx.user.id);
  if (!s) fail('This activity has already been completed.');
  if (!canPractice(ctx, s.skill)) fail('This practice is no longer available.', 403);
  if (
    !Array.isArray(b.answers) ||
    b.answers.length !== s.q.expected.length ||
    b.answers.some((a: any) => typeof a !== 'string' || !a.trim() || a.length > 500)
  )
    fail('Answer each part before checking.');
  const correct = s.q.expected.every(
    (v: string, i: number) => v.toLowerCase().trim() === b.answers[i].toLowerCase().trim(),
  );
  d.attempts.push({
    id: uid(),
    student: ctx.user.id,
    skill: s.skill,
    correct,
    hinted: s.hinted,
    at: now(),
    question: s.q.prompt,
    answer: b.answers.join('; '),
    level: s.level,
  });
  d.sessions = d.sessions.filter((v: any) => v.id !== s.id);
  extra.result = { correct, solution: s.q.solution, hinted: s.hinted };
}
