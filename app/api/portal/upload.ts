import { uid, now } from '../../model';
import { fail, result } from './http';

import { save, bucket } from './runtime';
import { uploadLimitMB } from '../../platform';
export async function upload(req: Request, ctx: any) {
  const d = ctx.data;
  if (!d || ctx.role === 'admin') fail('Classwork access required.', 403);
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0 || file.size > uploadLimitMB * 1024 * 1024)
    fail('Choose a file up to ' + uploadLimitMB + ' MB.');
  const ext = file.name.split('.').at(-1)?.toLowerCase();
  if (!['pdf', 'txt', 'png', 'jpg', 'jpeg'].includes(ext || ''))
    fail('Supported files: PDF, TXT, PNG, and JPG.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = new TextDecoder().decode(bytes.slice(0, 8));
  if (
    (ext === 'pdf' && !head.startsWith('%PDF-')) ||
    (ext === 'png' && !(bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71)) ||
    (['jpg', 'jpeg'].includes(ext || '') && !(bytes[0] === 255 && bytes[1] === 216)) ||
    (ext === 'txt' && bytes.includes(0))
  )
    fail('File contents do not match the file type.');
  if (d.files.length >= 200)
    fail('Workspace file limit reached. Ask your administrator to remove old records.');
  const f = {
    id: uid(),
    owner: ctx.user.id,
    name: file.name.slice(0, 150),
    size: file.size,
    created: now(),
  };
  await bucket.put(ctx.workspace + '/' + f.id, bytes);
  d.files.push(f);
  try {
    await save(ctx);
  } catch (e) {
    await bucket.delete(ctx.workspace + '/' + f.id);
    throw e;
  }
  return result({ file: f });
}
