import { uid } from '../../model';
import { fail, str } from './http';
import { admin, courseAllowed } from './policy';
import { addMember, removeMember } from './runtime';
export function saveCourse(ctx: any, b: any) {
  const d = ctx.data;
  admin(ctx);
  const old = d.courses.find((c: any) => c.id === b.id);
  if (old && !courseAllowed(old, ctx)) fail('Course access required.', 403);
  const t = ctx.role === 'teacher' ? ctx.user.id : b.teacher;
  if (!d.users.some((u: any) => u.id === t && u.role === 'teacher')) fail('Choose a teacher.');
  const c = {
    id: old?.id || uid(),
    name: str(b.name, 100),
    code: str(b.code, 30),
    description: str(b.description, 300),
    teacher: t,
    students: old?.students || [],
    color: old?.color || 'blue',
    icon: 'book',
  };
  if (old) Object.assign(old, c);
  else d.courses.push(c);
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
  if (!c || !d.users.some((u: any) => u.id === b.student && u.role === 'student'))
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
  if (d.courses.some((c: any) => c.teacher === u.id))
    fail('Reassign this teacher’s courses before deleting them.');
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
