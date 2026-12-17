import { now } from './common.ts';
export function status(a: any, subs: any[], student: string) {
  const s = subs.find((s: any) => s.assignment === a.id && s.student === student);
  if (s?.status === 'returned' || s?.status === 'submitted') return s.status;
  if (new Date(a.due).getTime() < Date.now()) return 'overdue';
  return s ? 'in progress' : 'not started';
}
