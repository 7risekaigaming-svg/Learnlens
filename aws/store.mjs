import { records } from './services/dynamodb.mjs';
import { identity } from './services/cognito.mjs';
import { attachments } from './services/s3.mjs';
export { aiDraft } from './services/feedback.mjs';

export const store = { ...records, ...identity, ...attachments };
