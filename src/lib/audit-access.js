import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { getDB } from './db';

export const SESSION = 'aeo_session';
export const MAX_AGE = 7 * 86400;
export const protectedApp = () => Boolean(process.env.AEO_API_KEY || process.env.GOOGLE_CLIENT_ID);
const digest = value => createHash('sha256').update(value).digest('hex');

export function operatorKey(value) {
  const key = process.env.AEO_API_KEY;
  return Boolean(key && typeof value === 'string' && timingSafeEqual(Buffer.from(digest(value)), Buffer.from(digest(key))));
}

function sessionToken(headers) {
  return headers.get('cookie')?.match(/(?:^|;\s*)aeo_session=([a-f0-9]{64})(?:;|$)/)?.[1];
}

export function endSession(headers) {
  const token = sessionToken(headers);
  if (token) getDB().prepare('DELETE FROM sessions WHERE digest = ?').run(digest(token));
}

export function startSession(account) {
  const token = randomBytes(32).toString('hex');
  const db = getDB();
  db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(digest(token), account, Date.now() + MAX_AGE * 1000);
  return token;
}

export function viewer(headers, api = false) {
  if (!protectedApp()) return 'operator';
  const token = sessionToken(headers);
  if (token) {
    const row = getDB().prepare('SELECT account FROM sessions WHERE digest = ? AND expires > ?').get(digest(token), Date.now());
    if (row) return row.account;
  }
  if (!api) return null;
  const auth = headers.get('authorization') || '';
  const key = auth.startsWith('Basic ')
    ? Buffer.from(auth.slice(6), 'base64').toString('utf8').match(/^aeo:(.+)$/)?.[1]
    : auth.startsWith('Bearer ') ? auth.slice(7).trim() : headers.get('x-api-key');
  return operatorKey(key) ? 'operator' : null;
}
