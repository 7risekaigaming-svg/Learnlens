import { skills } from '../../model';
import { fail, str, result } from './http';
import { teacher, visible, assignment } from './policy';
import { generateDraft } from './runtime';
import { coach } from '../../coach';
export async function draftFeedback(ctx: any, b: any) {
  teacher(ctx);
  const item = visible(ctx).submissions.find(
    (s: any) => s.id === b.submission && s.status === 'submitted',
  );
  if (!item) fail('Select a submission to review.', 404);
  const a = assignment(ctx, item.assignment);
  const lesson = coach(skills.indexOf(a.skill), str(b.focus || item.text || a.instructions, 20000));
  return result(await generateDraft(lesson));
}
