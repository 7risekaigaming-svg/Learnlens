import { gzipSync, gunzipSync } from 'node:zlib';
import {
  DynamoDBClient,
  GetItemCommand,
  PutItemCommand,
  DeleteItemCommand,
  TransactWriteItemsCommand,
} from '@aws-sdk/client-dynamodb';
import { fail as reject } from '../../app/api/portal/http';
const db = new DynamoDBClient({});
const TableName = process.env.TABLE;
const key = (S) => ({ pk: { S } });
const get = async (id) =>
  (await db.send(new GetItemCommand({ TableName, Key: key(id), ConsistentRead: true }))).Item;
export const records = {
  async read() {
    const item = await get('room');
    return item
      ? { version: Number(item.version.N), data: JSON.parse(gunzipSync(item.body.B).toString()) }
      : null;
  },
  async write(data, version, actor, action) {
    const raw = Buffer.from(JSON.stringify(data)),
      body = gzipSync(raw);
    if (body.length > 365000 || raw.length > 3500000)
      reject('Classroom capacity reached. Ask the administrator to clean up old records.', 413);
    const put = {
      TableName,
      Item: { ...key('room'), body: { B: body }, version: { N: String(version + 1) } },
      ...(version
        ? {
            ConditionExpression: '#v = :v',
            ExpressionAttributeNames: { '#v': 'version' },
            ExpressionAttributeValues: { ':v': { N: String(version) } },
          }
        : { ConditionExpression: 'attribute_not_exists(pk)' }),
    };
    const audit = {
      TableName,
      Item: {
        ...key('audit#' + (version + 1)),
        actor: { S: actor },
        action: { S: action },
        at: { S: new Date().toISOString() },
      },
    };
    try {
      await db.send(new TransactWriteItemsCommand({ TransactItems: [{ Put: put }, { Put: audit }] }));
    } catch (e) {
      if (e.name === 'TransactionCanceledException')
        reject('Classroom changed. Refresh and retry.', 409);
      throw e;
    }
  },
  async issue(id, session) {
    await db.send(
      new PutItemCommand({
        TableName,
        Item: {
          ...key('session#' + id),
          value: { S: JSON.stringify(session) },
          ttl: { N: String(Math.ceil(session.expires / 1000)) },
        },
      }),
    );
  },
  async session(id) {
    const item = await get('session#' + id);
    return item && JSON.parse(item.value.S);
  },
  async drop(id) {
    await db.send(new DeleteItemCommand({ TableName, Key: key('session#' + id) }));
  },
};
