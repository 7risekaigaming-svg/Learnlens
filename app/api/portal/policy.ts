import { profile } from '../../model';
import { fail } from './http';
export function courseAllowed(c: any, ctx: any) {
  return (
    c && (!c.archived || ctx.role === 'admin') &&
    (ctx.role === 'admin' ||
      (ctx.role === 'teacher' && c.teacher === ctx.user.id) ||
      (ctx.role === 'student' && c.students.includes(ctx.user.id)))
  );
}
export function assignment(ctx: any, id: string) {
  const a = ctx.data.assignments.find((a: any) => a.id === id);
  if (
    !a ||
    !courseAllowed(
      ctx.data.courses.find((c: any) => c.id === a.course),
      ctx,
    ) ||
    (ctx.role === 'student' && !a.published)
  )
    fail('Assignment not found.', 404);
  return a;
}
export function visible(ctx: any) {
  if (ctx.role === 'admin')
    return {
      joinCode: ctx.live ? ctx.workspace : undefined,
      me: ctx.user,
      mode: ctx.live ? 'live' : 'demo',
      version: ctx.version,
      users: ctx.data.users,
      revoked: ctx.data.revoked?.map((r: any) => ({
        id: r.id, email: r.email, role: r.role, linked: !!r.subject, pending: !!r.pending
      })),
      courses: ctx.data.courses,
      retention: ctx.data.retention,
      assignments: [],
      attempts: [],
      submissions: [],
      profiles: {},
      practice: [],
    };
  const d = ctx.data;
  const student = ctx.role === 'student';
  const courses = d.courses.filter((c: any) => courseAllowed(c, ctx));
  const assignments = d.assignments.filter(
    (a: any) => courses.some((c: any) => c.id === a.course) && (!student || a.published),
  );
  const submissions = d.submissions.filter(
    (s: any) =>
      assignments.some((a: any) => a.id === s.assignment) &&
      (student ? s.student === ctx.user.id : s.status !== 'draft'),
  );
  const ids = new Set(courses.flatMap((c: any) => [...c.students, c.teacher]));
  const users = d.users.filter(
    (u: any) =>
      ctx.role === 'admin' || (ctx.role === 'teacher' && ids.has(u.id)) || u.id === ctx.user.id,
  );
  const attempts = d.attempts.filter(
    (p: any) =>
      ctx.role === 'admin' ||
      (student && p.student === ctx.user.id) ||
      (ctx.role === 'teacher' &&
        courses.some(
          (c: any) =>
            c.students.includes(p.student) &&
            assignments.some((a: any) => a.course === c.id && a.skill === p.skill),
        )),
  );
  const scoped = { assignments, submissions, attempts };
  return {
    ...scoped,
    courses: student ? courses.map((c: any) => ({ ...c, students: [ctx.user.id] })) : courses,
    users,
    practice: d.practice,
    retention: d.retention,
    me: ctx.user,
    mode: ctx.live ? 'live' : 'demo',
    hasLive: !!ctx.membership,
    version: ctx.version,
    profiles: Object.fromEntries(
      users.filter((u: any) => u.role === 'student').map((u: any) => [u.id, profile(scoped, u.id)]),
    ),
  };
}
export function teacher(ctx: any) {
  if (ctx.role !== 'teacher') fail('Teacher access required.', 403);
}
export function admin(ctx: any) {
  if (ctx.role !== 'admin') fail('Administrator access required.', 403);
}
export function fileAllowed(ctx: any, f: any) {
  if (!f || ctx.role === 'admin') return false;
  const view = visible(ctx);
  const linked = ctx.data.assignments.some((a: any) => a.files.includes(f.id)) ||
    ctx.data.submissions.some((s: any) =>
      s.files.includes(f.id) || s.history.some((h: any) => h.files?.includes(f.id)));
  return (
    (!linked && f.owner === ctx.user.id) ||
    view.assignments.some((a: any) => a.files.includes(f.id)) ||
    view.submissions.some(
      (s: any) => s.files.includes(f.id) || s.history.some((h: any) => h.files?.includes(f.id)),
    )
  );
}
export function files(ctx: any, ids: any, retained: string[] = []) {
  if (!Array.isArray(ids) || ids.length > 5) fail('Attach no more than five files.');
  return ids.map((id) => {
    const f = ctx.data.files.find((f: any) => f.id === id);
    if (!f || (f.owner !== ctx.user.id && !retained.includes(id))) fail('Attachment unavailable.', 403);
    return id;
  });
}
