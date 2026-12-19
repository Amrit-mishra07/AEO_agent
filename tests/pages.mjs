import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const live = process.argv[2];
const base = live || 'https://demo.test/AEO_agent/';
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

try {
  const page = await browser.newPage({ colorScheme: 'light', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url());
  });
  page.on('request', request => {
    if (!request.url().startsWith(base)) errors.push(request.url());
  });
  if (!live) {
    // Serve the exported files under the same path prefix as GitHub Pages.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (!url.href.startsWith(base)) return route.abort();
      const file = url.pathname.slice('/AEO_agent/'.length);
      return route.fulfill({ path: 'showcase/out/' + file + (file.endsWith('/') || !file ? 'index.html' : '') });
    });
  }
  await page.goto(base);
  await page.getByRole('heading', { name: 'Northwind Analytics' }).waitFor();
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.getByRole('button', { name: 'Switch to light theme' }).waitFor();
  await page.getByRole('link', { name: 'Developer tools' }).click();
  await page.getByRole('heading', { name: 'Acme Tools' }).waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  await page.getByRole('link', { name: 'How scoring works' }).click();
  await page.getByRole('button', { name: 'Without queries' }).click();
  await page.getByRole('link', { name: 'View a sample report' }).click();
  await page.getByRole('heading', { name: 'Northwind Analytics' }).waitFor();
  await page.goto(base + 'compare/');
  const picks = page.getByRole('combobox');
  assert.equal(await picks.first().locator('option').count(), 20);
  await picks.last().selectOption('3');
  await page.getByRole('button', {name:'Swap reports'}).click();
  assert.equal(await picks.first().inputValue(), '3');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log('Verified both demo reports, theme, mobile width, scoring and asset paths.');
} finally {
  await browser.close();
}
