import { service } from './service.mjs';
import { store, aiDraft } from './store.mjs';
import { fail } from '../app/api/portal/http';
const backend = service(store, process.env.OWNER);
export const { authorize, context, save } = backend;
export const bucket = store;
export const generateDraft = aiDraft;
export function cleanupFiles() {
  return backend.cleanup();
}
export function createClassroom() {
  fail('Classroom already provisioned.', 403);
}
// AWS membership is committed with the classroom record.
export function addMember(ctx, user) {
  const entry = ctx.data.revoked?.find(r => r.email === user.email);
  if (entry?.pending) fail('Finish the pending Cognito deletion before inviting this email.', 409);
  if (entry) ctx.data.revoked = ctx.data.revoked.filter(r => r.id !== entry.id);
}
export function removeMember(ctx, user) {
  (ctx.data.revoked ??= []).push({
    id: user.id, email: user.email, role: user.role, subject: user.subject
  });
}
