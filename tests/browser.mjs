import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import Database from 'better-sqlite3';
import { chromium } from 'playwright-core';

// Run the standalone build with its own empty database and a dummy key.
const root = mkdtempSync(join(tmpdir(), 'aeo-browser-'));
const base = 'http://127.0.0.1:3197';
const key = 'browser-test-only';
let server, browser, db;
try {
  cpSync('.next/standalone', root, { recursive: true, filter: file => !file.endsWith('/data') });
  cpSync('.next/static', join(root, '.next/static'), { recursive: true });
  cpSync('public', join(root, 'public'), { recursive: true });
  server = spawn(process.execPath, ['server.js'], {
    cwd: root, stdio: 'inherit',
    env: { ...process.env, HOSTNAME: '127.0.0.1', PORT: '3197', GEMINI_API_KEY: key, AEO_API_KEY: key, GOOGLE_CLIENT_ID: '', AEO_ARCHIVE_URL: '', RENDER_EXTERNAL_URL: base },
  });
  for (let i = 0; i < 100 && server.exitCode === null; i++) {
    if (await fetch(base + '/api/health').catch(() => null)) break;
    await delay(100);
  }

  db = new Database(join(root, 'data/audits.db'), { fileMustExist: true });
  db.prepare("INSERT INTO audits (id,url,status,current_stage) VALUES ('sample','https://sample.test','running','content')").run();
  for (const path of ['/', '/history', '/compare', '/audit/sample', '/api/audit?id=sample']) {
    const result = await fetch(base + path, {redirect:'manual'});
    assert.equal(result.headers.get('www-authenticate'), null);
    assert.equal(result.status, path.startsWith('/api/') ? 401 : 307, path);
  }
  assert.equal((await fetch(base + '/demo')).status, 200);

  browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  const page = await browser.newPage({
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('heading', {name:'Sign in to AEO Agent'}).waitFor();
  await page.getByLabel('Owner access key').fill('bad');
  await page.getByRole('button', {name:'Sign in'}).click();
  await page.getByText('Check your owner access key and try again.').waitFor();
  await page.getByLabel('Owner access key').fill(key);
  await page.getByRole('button', {name:'Sign in'}).click();
  await page.getByText(/audits left today/).waitFor();
  const input = page.getByRole('textbox', { name: 'Website URL' });
  await input.fill('sample.test');
  const poll = page.waitForResponse(r => r.url().endsWith('/api/audit?id=sample') && r.status() === 200);
  await page.route('**/api/audit', route => {
    assert.equal(route.request().postDataJSON().url, 'https://sample.test');
    return route.fulfill({ status: 201, json: { id: 'sample', status: 'running' } });
  });
  await page.getByRole('button', { name: 'Run audit' }).click();
  await page.getByText('Step 4 of 6').waitFor();
  await poll;
  db.prepare("UPDATE audits SET status='failed', current_stage='failed' WHERE id='sample'").run();
  await page.getByRole('link', { name: 'Review and retry' }).click();
  await input.waitFor();
  assert.equal(await input.inputValue(), 'https://sample.test');
  await page.getByRole('button', { name: 'Run fresh' }).click();
  assert(await page.getByRole('checkbox').isChecked());
  await page.getByRole('link', { name: 'View demo' }).first().click();
  await page.getByRole('navigation', { name: 'Report sections' }).getByText('Rewrites').click();
  await page.locator('#rewrites summary').click();
  await page.getByText(/Start with the formula/).waitFor();
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.getByRole('link', { name: 'History', exact: true }).click();
  await page.getByRole('searchbox').fill('sample.test');
  await page.locator('a.audit-row').waitFor();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  db.exec(`
    INSERT INTO audits (id,url,status,overall_score,created_at)
    VALUES ('old','https://sample.test','completed',60,'2026-01-01'),
           ('new','https://sample.test','completed',80,'2026-01-02');
    INSERT INTO pages (id,audit_id,url) VALUES ('1','old','https://sample.test'),('2','new','https://sample.test');
  `);
  await page.goto(base + '/compare');
  await page.getByText('+20', {exact:true}).waitFor();
  await page.getByRole('button', {name:'Swap reports'}).click();
  await page.getByText('-20', {exact:true}).waitFor();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const id of ['old', 'new']) {
    await page.goto(base + '/audit/' + id);
    await page.getByText(/Saved in this browser/).waitFor();
  }
  // Simulate a free host losing its disposable SQLite files.
  db.exec("DELETE FROM audits WHERE id IN ('old', 'new')");
  await page.goto(base + '/history');
  await page.getByText('Saved here').first().waitFor();
  await page.locator('a[href="/audit/new"]').click();
  await page.getByText(/Saved copy/).waitFor();
  await page.locator('#summary').waitFor();
  await page.goto(base + '/compare');
  await page.getByText('+20', {exact:true}).waitFor();
  await page.goto(base + '/history');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', {name:'Clear browser copies (2)'}).click();
  await page.getByText('Saved here').first().waitFor({state:'detached'});
  await page.goto(base + '/audit/new');
  await page.getByText(/This report is unavailable/).waitFor();
  await page.getByRole('button', {name:'Sign out'}).click();
  await page.waitForURL('**/sign-in');
  assert.equal((await page.request.get(base+'/api/audit')).status(),401);
  assert.deepEqual(errors, []);
  console.log('Passed private access, submission, polling, retry, demo, mobile history, browser recovery, comparison and clearing saved reports.');
} finally {
  db?.close();
  await browser?.close();
  if (server?.exitCode === null) {
    server.kill();
    await once(server, 'exit');
  }
  rmSync(root, { recursive: true, force: true });
}
