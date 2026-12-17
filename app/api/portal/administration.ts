import { uid } from '../../model';
import { fail, str } from './http';
import { admin, courseAllowed } from './policy';
import { addMember, removeMember } from './runtime';
export function saveCourse(ctx: any, b: any) {
  const d = ctx.data;
  admin(ctx);
  const old = d.courses.find((c: any) => c.id === b.id);
  if (old && !courseAllowed(old, ctx)) fail('Course access required.', 403);
  if (b.id !== undefined && !old) fail('Course not found.', 404);
  const code = str(b.code, 30);
  if (old?.code !== code && d.courses.some((v: any) =>
      v.id !== old?.id && v.code.toLowerCase() === code.toLowerCase()))
    fail('That code is already used by another course.', 409);
  const t = b.teacher;
  if (!d.users.some((u: any) => u.id === t && u.role === 'teacher')) fail('Choose a teacher.');
  const c = {
    id: old?.id || uid(),
    name: str(b.name, 100),
    code,
    description: str(b.description, 300),
    teacher: t,
    students: old?.students || [],
    color: old?.color || 'blue',
    icon: 'book',
  };
  if (old && old.teacher !== t) {
    const resources = new Set(d.assignments.filter((a: any) => a.course === old.id)
      .flatMap((a: any) => a.files));
    for (const f of d.files)
      if (resources.has(f.id) && f.owner === old.teacher) f.owner = t;
  }
  if (old) Object.assign(old, c);
  else d.courses.push(c);
}
function managedCourse(ctx: any, id: string) {
  admin(ctx);
  const c = ctx.data.courses.find((v: any) => v.id === id);
  if (!c) fail('Course not found.', 404);
  return c;
}
export function archiveCourse(ctx: any, b: any) {
  const c = managedCourse(ctx, b.id);
  if (typeof b.archived !== 'boolean') fail('Choose archive or restore.');
  c.archived = b.archived;
}
function references(assignments: any[], submissions: any[]) {
  return new Set([
    ...assignments.flatMap(a => a.files || []),
    ...submissions.flatMap(s => [...(s.files || []), ...s.history.flatMap((h: any) => h.files || [])]),
  ]);
}
export function deleteCourse(ctx: any, b: any) {
  const c = managedCourse(ctx, b.id);
  if (b.confirmCode !== c.code) fail('Type the exact course code to confirm.');
  const d = ctx.data;
  const assignments = d.assignments.filter((v: any) => v.course === c.id);
  const ids = new Set(assignments.map((v: any) => v.id));
  const removed = references(assignments, d.submissions.filter((v: any) => ids.has(v.assignment)));
  d.courses = d.courses.filter((v: any) => v.id !== c.id);
  d.assignments = d.assignments.filter((v: any) => v.course !== c.id);
  d.submissions = d.submissions.filter((v: any) => !ids.has(v.assignment));
  const retained = references(d.assignments, d.submissions);
  // Skill practice is shared between courses. Do not guess which course owns it.
  ctx.removed = [...removed].filter(id => !retained.has(id));
  d.files = d.files.filter((v: any) => !removed.has(v.id) || retained.has(v.id));
}
export async function registerMember(ctx: any, b: any) {
  const d = ctx.data;
  admin(ctx);
  if (!['student', 'teacher'].includes(b.role)) fail('Invalid role.');
  const email = str(b.email, 250).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Enter a valid email address.');
  if (d.users.some((u: any) => u.email === email)) fail('This email is already in the classroom.');
  const u = { id: uid(), email, name: str(b.name, 100), role: b.role };
  await addMember(ctx, u);
  d.users.push(u);
}
export function enrollStudent(ctx: any, b: any) {
  const d = ctx.data;
  admin(ctx);
  const c = d.courses.find((c: any) => c.id === b.course);
  if (!c || c.archived || !d.users.some((u: any) => u.id === b.student && u.role === 'student'))
    fail('Select a student and course.');
  c.students = b.enrolled
    ? [...new Set([...c.students, b.student])]
    : c.students.filter((id: string) => id !== b.student);
}
export function deleteMember(ctx: any, b: any) {
  const d = ctx.data;
  admin(ctx);
  if (!ctx.live && ['s1', 't1'].includes(b.id)) fail('Keep the sample personas for role switching.');
  const u = d.users.find((u: any) => u.id === b.id);
  if (!u || u.id === ctx.user.id) fail('You cannot delete the current account.');
  if (u.role === 'admin') fail('Administrators cannot be removed here.', 403);
  const courses = d.courses.filter((c: any) => c.teacher === u.id);
  if (courses.length) {
    const next = d.users.find((v: any) =>
      v.id === b.replacement && v.role === 'teacher' && v.id !== u.id);
    if (!next) fail('Choose another teacher to take over the assigned courses.');
    for (const c of courses) c.teacher = next.id;
    // Published and draft resources must still be editable by the new instructor.
    const courseIds = new Set(courses.map((c: any) => c.id));
    const resources = new Set(d.assignments.filter((a: any) => courseIds.has(a.course))
      .flatMap((a: any) => a.files || []));
    for (const f of d.files)
      if (resources.has(f.id) && f.owner === u.id) f.owner = next.id;
  }
  // A resource can also belong to another course that changed instructors earlier.
  if (u.role === 'teacher') for (const f of d.files) {
    if (f.owner !== u.id) continue;
    const a = d.assignments.find((x: any) => x.files.includes(f.id));
    const c = a && d.courses.find((x: any) => x.id === a.course);
    if (c) f.owner = c.teacher;
  }
  const removed = d.files.filter((f: any) => f.owner === u.id);
  ctx.removed = removed.map((f: any) => f.id);
  d.files = d.files.filter((f: any) => f.owner !== u.id);
  d.users = d.users.filter((u: any) => u.id !== b.id);
  d.courses.forEach((c: any) => (c.students = c.students.filter((id: string) => id !== b.id)));
  d.submissions = d.submissions.filter((s: any) => s.student !== b.id);
  d.attempts = d.attempts.filter((s: any) => s.student !== b.id);
  d.sessions = d.sessions.filter((s: any) => s.student !== b.id);
  removeMember(ctx, u);
}
export function setRetention(ctx: any, b: any) {
  const d = ctx.data;
  admin(ctx);
  const days = Number(b.days);
  if (![30, 90, 180, 365].includes(days)) fail('Choose a retention period.');
  d.retention = days;
}
export function purgeRecords(ctx: any) {
  const d = ctx.data;
  admin(ctx);
  const cutoff = Date.now() - d.retention * 86400000;
  d.submissions = d.submissions.filter((s: any) => Date.parse(s.created) >= cutoff);
  d.attempts = d.attempts.filter((s: any) => Date.parse(s.at) >= cutoff);
  d.sessions = [];
  const used = new Set([
    ...d.assignments.flatMap((a: any) => a.files),
    ...d.submissions.flatMap((s: any) => [...s.files, ...s.history.flatMap((h: any) => h.files || [])]),
  ]);
  const remove = d.files.filter((f: any) => !used.has(f.id) && Date.parse(f.created) < cutoff);
  ctx.removed = remove.map((f: any) => f.id);
  d.files = d.files.filter((f: any) => !remove.some((r: any) => r.id === f.id));
}
