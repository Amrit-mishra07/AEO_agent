import { crawlSite } from '../src/lib/crawler.js';
import { analyzeSEO } from '../src/lib/seo-analyzer.js';
import { analyzeSchemas } from '../src/lib/schema-analyzer.js';
import { formatScore } from '../src/utils/scoring.js';

const sites = [
  'react.dev', 'vuejs.org', 'svelte.dev', 'angular.dev', 'astro.build',
  'vite.dev', 'vitest.dev', 'www.typescriptlang.org', 'nodejs.org', 'deno.com',
  'www.python.org', 'www.rust-lang.org', 'go.dev', 'www.ruby-lang.org', 'kotlinlang.org',
  'www.postgresql.org', 'sqlite.org', 'www.nginx.org', 'git-scm.com', 'www.docker.com',
  'tailwindcss.com', 'getbootstrap.com', 'www.djangoproject.com', 'flask.palletsprojects.com',
  'www.gnu.org', 'www.debian.org', 'ubuntu.com', 'www.kernel.org', 'www.openbsd.org', 'www.freebsd.org'
];

const results = [];
const skipped = [];
for (const site of sites) {
  const url = 'https://' + site + '/';
  const pages = await crawlSite(url, {maxDepth:0, maxPages:1}).catch(() => []);
  const page = pages[0];
  if (!page || !page.title || page.wordCount < 15 || /just a moment|access denied|captcha/i.test(page.title)) {
    skipped.push(site);
    continue;
  }
  const seo = analyzeSEO(pages);
  const schema = analyzeSchemas(pages);
  results.push({
    url, checked: new Date().toISOString(), words: page.wordCount,
    seo_score: formatScore(seo.overallScore), schema_score: formatScore(schema.overallScore),
    issues: seo.issues.map(i => i.issue), gaps: schema.gaps.map(g => g.schemaType),
  });
  console.error(results.length, site);
  if (results.length === 20) break;
}
console.log(JSON.stringify({results, skipped}, null, 2));
if (results.length !== 20) process.exitCode = 1;
