export function fail(message: string, code = 400): never {
  throw Object.assign(new Error(message), { code });
}
export function str(v: any, max = 2000) {
  if (typeof v !== 'string' || !v.trim() || v.length > max)
    fail('Please complete all required fields within the stated limits.');
  return v.trim();
}
export function result(data: any, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
