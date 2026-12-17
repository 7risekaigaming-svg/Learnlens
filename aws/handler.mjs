import { GET, POST } from '../app/api/portal/route';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const headers = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy':
    "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:",
};
const assets = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'application/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
};
export async function handler(event) {
  try {
    const { rawPath: path, rawQueryString: query = '', requestContext: ctx } = event;
    const method = ctx.http.method;
    if (method === 'GET' && Object.hasOwn(assets, path)) {
      const [file, type] = assets[path];
      return {
        statusCode: 200,
        headers: { ...headers, 'content-type': type },
        body: readFileSync(join(process.env.LAMBDA_TASK_ROOT || process.cwd(), file), 'utf8'),
      };
    }
    if (path !== '/api/portal' || !['GET', 'POST'].includes(method))
      return { statusCode: 404, headers, body: 'Not found' };
    const body =
      method === 'POST'
        ? Buffer.from(event.body || '', event.isBase64Encoded ? 'base64' : 'utf8')
        : undefined;
    const req = new Request('https://' + ctx.domainName + path + '?' + query, {
      method,
      headers: event.headers,
      body,
    });
    const response = await (method === 'GET' ? GET : POST)(req);
    const binary = response.headers.has('content-disposition');
    return {
      statusCode: response.status,
      headers: { ...headers, ...Object.fromEntries(response.headers) },
      isBase64Encoded: binary,
      body: binary
        ? Buffer.from(await response.arrayBuffer()).toString('base64')
        : await response.text(),
    };
  } catch {
    return {
      statusCode: 500,
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'Unable to process this request.' }),
    };
  }
}
