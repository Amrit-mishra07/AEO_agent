# Homepage benchmark

[Compare any two sites](https://amrit-mishra07.github.io/AEO_agent/compare/) · [Download the measurements](results.json) · [Inspect the runner](../../scripts/benchmark.mjs)

The crawler read 20 public developer homepages on 2026-12-19 UTC. It attempted 22 sites. The runner excluded deno.com and www.ruby-lang.org because it could not obtain a qualifying page. These exclusions carry no score.

The median SEO score was **78/100**. Across 20 pages, 69 SEO checks flagged issues. The most common were meta description length (14 pages), title length (13) and a missing canonical link (11). These flags are prompts for review.

**18 of 20 homepages received zero for structured data.** The analyzer checks expected JSON-LD types in server HTML. Its heuristics can classify long homepages as articles. Zero can also reflect markup that the crawler cannot read. This limits the usefulness of the schema score for comparing different kinds of sites.

| Homepage | SEO | Schema | SEO findings | Schema gaps | Words |
| --- | ---: | ---: | ---: | ---: | ---: |
| [react.dev](https://react.dev/) | 75 | 0 | 4 | 4 | 1021 |
| [vuejs.org](https://vuejs.org/) | 75 | 0 | 4 | 3 | 140 |
| [svelte.dev](https://svelte.dev/) | 69 | 0 | 5 | 2 | 194 |
| [angular.dev](https://angular.dev/) | 81 | 0 | 3 | 2 | 214 |
| [astro.build](https://astro.build/) | 81 | 0 | 3 | 4 | 592 |
| [vite.dev](https://vite.dev/) | 88 | 0 | 2 | 2 | 431 |
| [vitest.dev](https://vitest.dev/) | 81 | 0 | 3 | 2 | 178 |
| [www.typescriptlang.org](https://www.typescriptlang.org/) | 81 | 0 | 3 | 3 | 604 |
| [nodejs.org](https://nodejs.org/) | 94 | 0 | 1 | 2 | 296 |
| [www.python.org](https://www.python.org/) | 75 | 25 | 4 | 1 | 357 |
| [www.rust-lang.org](https://www.rust-lang.org/) | 75 | 0 | 4 | 2 | 387 |
| [go.dev](https://go.dev/) | 75 | 0 | 4 | 3 | 833 |
| [kotlinlang.org](https://kotlinlang.org/) | 88 | 0 | 2 | 4 | 668 |
| [www.postgresql.org](https://www.postgresql.org/) | 88 | 0 | 2 | 3 | 927 |
| [sqlite.org](https://sqlite.org/) | 50 | 0 | 6 | 3 | 230 |
| [www.nginx.org](https://www.nginx.org/) | 69 | 0 | 4 | 3 | 343 |
| [git-scm.com](https://git-scm.com/) | 44 | 0 | 7 | 2 | 73 |
| [www.docker.com](https://www.docker.com/) | 94 | 60 | 1 | 2 | 680 |
| [tailwindcss.com](https://tailwindcss.com/) | 75 | 0 | 4 | 3 | 688 |
| [getbootstrap.com](https://getbootstrap.com/) | 81 | 0 | 3 | 2 | 83 |

## Reproduce

From the repository root with Node.js 22.18 or later and dependencies installed, run `node scripts/benchmark.mjs > new-results.json`. The runner checks robots.txt, requests one page per candidate, and stops after 20 readable results. It skips missing titles, short pages and common challenge pages. Each measurement includes the collection time. Site changes, redirects and region can affect the results.

This run evaluates the crawler, SEO and schema analyzers. It makes no model calls. It does not measure Gemini citation frequency or establish that implementing a suggested change improves visibility.
