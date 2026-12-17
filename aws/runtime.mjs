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
export function addMember() {}
export function removeMember() {}
