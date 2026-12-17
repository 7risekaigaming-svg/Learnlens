// Split legacy workspaces on the first successful write. Fixed identifiers only.
const groups = [
  'users',
  'courses',
  'assignments',
  'submissions',
  'attempts',
  'practice',
  'sessions',
  'files',
];
export async function readWorkspace(db: any, id: string) {
  const statements = [
    'SELECT data,version FROM workspaces WHERE id=?',
    ...groups.map((k) => 'SELECT payload FROM ll_' + k + ' WHERE workspace=? ORDER BY ordinal'),
  ];
  const [head, ...parts] = await db.batch(statements.map((sql) => db.prepare(sql).bind(id)));
  const row = head.results[0];
  if (!row) return null;
  const data = JSON.parse(row.data);
  if (data.schema === 2)
    groups.forEach((k, i) => (data[k] = parts[i].results.map((r: any) => JSON.parse(r.payload))));
  return { data, version: row.version };
}
export async function commit(db: any, ctx: any) {
  const { workspace: id, data, version, user, action } = ctx;
  const stmt = (sql: string, ...args: any[]) => db.prepare(sql).bind(...args);
  // A NOT NULL constraint aborts the whole batch on a stale write.
  const batch = [
    stmt(
      'INSERT INTO ll_audit(workspace,version,actor,action) VALUES (?,(SELECT version+1 FROM workspaces WHERE id=? AND version=?),?,?)',
      id,
      id,
      version,
      user.id,
      action,
    ),
    stmt(
      'UPDATE workspaces SET data=?,version=version+1 WHERE id=? AND version=?',
      JSON.stringify({ schema: 2, created: data.created, retention: data.retention }),
      id,
      version,
    ),
  ];
  for (const k of groups) {
    if (ctx.before[k] === JSON.stringify(data[k])) continue;
    batch.push(stmt('DELETE FROM ll_' + k + ' WHERE workspace=?', id));
    // Bind bounded chunks to stay within D1 statement limits.
    let chunk: string[] = [],
      size = 0,
      offset = 0;
    const flush = () => {
      if (!chunk.length) return;
      batch.push(
        stmt(
          'INSERT INTO ll_' +
            k +
            "(workspace,record_id,ordinal,payload) SELECT ?,coalesce(json_extract(value,'$.id'),json_extract(value,'$.skill')),key+?,value FROM json_each(?)",
          id,
          offset,
          '[' + chunk.join(',') + ']',
        ),
      );
      offset += chunk.length;
      chunk = [];
      size = 0;
    };
    for (const item of data[k]) {
      const json = JSON.stringify(item);
      if (size + json.length > 70000) flush();
      chunk.push(json);
      size += json.length;
    }
    flush();
  }
  if (ctx.memberChange) batch.push(ctx.memberChange);
  if (ctx.removed?.length)
    batch.push(
      stmt(
        'INSERT OR IGNORE INTO ll_cleanup(workspace,file_id) SELECT ?,value FROM json_each(?)',
        id,
        JSON.stringify(ctx.removed),
      ),
    );
  try {
    await db.batch(batch);
  } catch (error) {
    const latest = await stmt('SELECT version FROM workspaces WHERE id=?', id).first();
    if (latest?.version !== version)
      throw Object.assign(Error('Workspace changed. Refresh before retrying.'), { code: 409 });
    throw error;
  }
}
export function snapshot(data: any) {
  return data.schema === 2 ? Object.fromEntries(groups.map((k) => [k, JSON.stringify(data[k])])) : {};
}
export async function cleanup(db: any, bucket: any, id: string) {
  const rows = await db
    .prepare('SELECT file_id FROM ll_cleanup WHERE workspace=? LIMIT 200')
    .bind(id)
    .all();
  const ids = rows.results.map((r: any) => r.file_id);
  if (!ids.length) return;
  await bucket.delete(ids.map((key: string) => id + '/' + key));
  await db
    .prepare('DELETE FROM ll_cleanup WHERE workspace=? AND file_id IN (SELECT value FROM json_each(?))')
    .bind(id, JSON.stringify(ids))
    .run();
}
