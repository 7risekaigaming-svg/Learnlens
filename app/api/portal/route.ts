import { fail, result } from './http';
import { visible, fileAllowed } from './policy';
import { authorize, context, save, bucket, cleanupFiles, createClassroom } from './runtime';
import { publishAssignment, submitWork, returnFeedback } from './classwork';
import { configurePractice, startPractice, giveHint, checkAnswer } from './practice';
import {
  archiveCourse,
  deleteCourse,
  saveCourse,
  registerMember,
  enrollStudent,
  deleteMember,
  setRetention,
  purgeRecords,
} from './administration';
import { permissions, type Role } from '../../access';
import { draftFeedback } from './draftFeedback';
import { upload } from './upload';
export const dynamic = 'force-dynamic';
const actions: Record<string, (ctx: any, payload: any, extra: any) => void | Promise<void>> = {
  assignment: publishAssignment,
  submit: submitWork,
  feedback: returnFeedback,
  'practice-settings': configurePractice,
  'practice-start': startPractice,
  hint: giveHint,
  answer: checkAnswer,
  course: saveCourse,
  'archive-course': archiveCourse,
  'delete-course': deleteCourse,
  user: registerMember,
  enroll: enrollStudent,
  'delete-user': deleteMember,
  'delete-identity': async (ctx, b) => {
    if (!ctx.purgeIdentity || ctx.role !== 'admin') fail('Owner access required.', 403);
    await ctx.purgeIdentity(ctx, b);
  },
  retention: setRetention,
  purge: purgeRecords,
};
function bootstrap(ctx: any) {
  return !ctx.data ? result({ bootstrap: true, me: ctx.user, mode: 'live' }) : null;
}
export async function GET(req: Request) {
  try {
    const access = await authorize(req);
    if (access instanceof Response) return access;
    const ctx = await context(req, access);
    const pending = bootstrap(ctx);
    if (pending) return pending;
    const id = new URL(req.url).searchParams.get('file');
    if (id) {
      const f = ctx.data.files.find((f: any) => f.id === id);
      if (!fileAllowed(ctx, f)) fail('File not found.', 404);
      const object = await bucket.get(ctx.workspace + '/' + id);
      if (!object) fail('File no longer available.', 404);
      return new Response(object.body, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, no-store',
        },
      });
    }
    return result(visible(ctx));
  } catch (e: any) {
    return result({ error: e.code ? e.message : 'Cannot load the classroom.' }, e.code || 500);
  }
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get('origin');
    if (origin && origin !== new URL(req.url).origin) fail('Cross-site request rejected.', 403);
    if (Number(req.headers.get('content-length')) > 6 * 1024 * 1024)
      fail('The request is too large.', 413);
    const access = await authorize(req);
    if (access instanceof Response) return access;
    const ctx: any = await context(req, access);
    const d = ctx.data;
    const version = req.headers.get('x-workspace-version');
    if (version !== null && Number(version) !== ctx.version)
      fail('Workspace changed. Refresh and try again.', 409);
    ctx.action = 'upload';

    if (req.headers.get('content-type')?.includes('multipart/form-data')) {
      return await upload(req, ctx);
    }
    const b: any = await req.json().catch(() => null);
    if (typeof b?.action !== 'string') fail('Choose a valid action.');
    if (!d && b.action !== 'classroom') fail('Create a classroom first.', 403);
    if (d && !permissions[ctx.role as Role]?.includes(b.action))
      fail('Your role cannot perform this action.', 403);
    ctx.action = b.action;
    if (JSON.stringify(b).length > 100000) fail('Request is too large.');
    let extra: any = {};
    if (b.action === 'ai-draft') return await draftFeedback(ctx, b);
    if (b.action === 'classroom') return await createClassroom(ctx);
    if (!Object.hasOwn(actions, b.action)) fail('Unknown action.');
    await actions[b.action](ctx, b, extra);
    await save(ctx);
    if (ctx.removed)
      try {
        await cleanupFiles(ctx);
      } catch {
        extra.cleanupPending = true;
      }
    return result({ ok: true, ...extra });
  } catch (e: any) {
    return result(
      {
        error: e.code
          ? e.message
          : 'The operation could not be completed. Please refresh and try again.',
      },
      e.code || 500,
    );
  }
}
