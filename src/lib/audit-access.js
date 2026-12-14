import { timingSafeEqual } from 'node:crypto';

export function isAuthorized(headers) {
  const key = process.env.AEO_API_KEY;
  if (!key) return true;

  const auth = headers.get('authorization') || '';
  const token = auth.startsWith('Basic ')
    ? Buffer.from(auth.slice(6), 'base64').toString('utf8')
    : auth.startsWith('Bearer ') ? auth.slice(7).trim() : headers.get('x-api-key')?.trim();
  if (!token) return false;
  const expected = Buffer.from(auth.startsWith('Basic ') ? 'aeo:' + key : key);
  const provided = Buffer.from(token);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}
