import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import Database from 'better-sqlite3';
import { getDB, setDB, createAudit, updateAudit, addPages } from '@/lib/db';
import { POST as login, DELETE as logout } from '@/app/api/session/route';
import { POST as submit, GET as reports } from '@/app/api/audit/route';
import { remaining, reserveAudit } from '@/lib/usage';
import * as crawler from '@/lib/crawler';

const origin = 'https://aeo.test';
const request = (path, body, cookie = '', source = origin) => new NextRequest(origin + path, {
  method: body ? 'POST' : 'GET', headers: { cookie, origin: source, 'content-type': 'application/json' },
  body: body ? JSON.stringify(body) : undefined,
});
beforeEach(() => {
  setDB(new Database(':memory:'));
  vi.stubEnv('GOOGLE_CLIENT_ID', 'test.apps.googleusercontent.com');
  vi.stubEnv('RENDER_EXTERNAL_URL', origin);
  vi.stubEnv('AEO_ARCHIVE_URL', '');
  vi.stubEnv('GEMINI_API_KEY', 'test');
  vi.stubEnv('AEO_API_KEY', 'private');
  vi.stubEnv('AEO_DAILY_LIMIT', '3');
});
afterEach(() => {
  getDB().close();
  setDB(null);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it('requires same-origin sign-in and rejects invalid Google credentials', async () => {
  const verify = vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockRejectedValue(new Error('invalid'));
  expect((await login(request('/api/session', { key:'private' }, '', 'https://wrong.test'))).status).toBe(401);
  expect((await login(request('/api/session', { credential:'bad' }))).status).toBe(401);
  expect(verify).toHaveBeenCalledWith({ idToken:'bad', audience:'test.apps.googleusercontent.com' });
});

it('isolates Google accounts, cache and direct links, blocks a fourth new run, revokes logout', async () => {
  vi.spyOn(OAuth2Client.prototype,'verifyIdToken').mockImplementation(async ({ idToken }) =>
    ({ getPayload: () => ({ sub: idToken, email_verified: true }) }));
  vi.spyOn(crawler, 'validateSafeUrl').mockResolvedValue({ valid: true });
  vi.spyOn(crawler, 'crawlSite').mockResolvedValue([]);
  async function sign(credential) {
    const response = await login(request('/api/session', { credential }));
    const cookie = response.headers.get('set-cookie');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    return cookie.split(';')[0];
  }
  const alice = await sign('alice');
  const bob = await sign('bob');
  const url = 'https://example.org';
  createAudit(url);
  const run = cookie => submit(request('/api/audit', {url, forceRefresh:true},cookie));
  const first = await run(alice);
  const {id} = await first.json();
  await vi.waitFor(() => expect(getDB().prepare('SELECT status FROM audits WHERE id=?').get(id).status).toBe('failed'));
  addPages(id,[{url}]);
  updateAudit(id,{status:'completed',completed_at:new Date().toISOString()});
  expect((await reports(request('/api/audit?id='+id,null,bob))).status).toBe(404);
  expect(await (await reports(request('/api/audit',null,bob))).json()).toEqual([]);
  expect((await submit(request('/api/audit',{url},bob))).status).toBe(201);
  expect((await run(alice)).status).toBe(201);
  expect((await run(alice)).status).toBe(201);
  expect((await run(await sign('alice'))).status).toBe(429);
  expect((await submit(request('/api/audit',{url},alice))).status).toBe(200);
  expect((await logout(request('/api/session',null,alice))).status).toBe(200);
  expect((await reports(request('/api/audit',null,alice))).status).toBe(401);
});

it('enforces atomic daily limits and resets on a new UTC day', async () => {
  const results = await Promise.all(Array.from({length:8},()=>reserveAudit('alice')));
  expect(results.filter(Boolean)).toHaveLength(3);
  expect(await remaining('alice')).toBe(0);
  expect(await remaining('bob')).toBe(3);
  getDB().exec("UPDATE aeo_usage SET day='2020-01-01'");
  expect(await reserveAudit('alice')).toBe(true);
  expect(await remaining('alice')).toBe(2);
});
