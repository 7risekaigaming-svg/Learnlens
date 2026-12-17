import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
} from '@aws-sdk/client-s3';
const s3 = new S3Client({});
const Bucket = process.env.BUCKET;
export const attachments = {
  async put(Key, Body) {
    await s3.send(new PutObjectCommand({ Bucket, Key, Body, ContentType: 'application/octet-stream' }));
  },
  async get(Key) {
    const r = await s3.send(new GetObjectCommand({ Bucket, Key }));
    return { body: await r.Body.transformToByteArray() };
  },
  async delete(Key) {
    await s3.send(new DeleteObjectCommand({ Bucket, Key }));
  },
  async removeMany(keys) {
    const r = await s3.send(
      new DeleteObjectsCommand({ Bucket, Delete: { Objects: keys.map((Key) => ({ Key })) } }),
    );
    if (r.Errors?.length) throw Error('Incomplete deletion');
  },
};
