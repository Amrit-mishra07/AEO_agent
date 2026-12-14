---
title: AEO Agent
emoji: 🌐
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 3000
pinned: false
license: mit
---

<div align="center">
  <img src="src/app/icon.svg" width="68" height="68" alt="">
  <h1>AEO Agent</h1>
  <p>Find out which pages Gemini cites, what it misses, and what to fix first.</p>
  <p><strong><a href="https://amrit-mishra07.github.io/AEO_agent/">Explore the interactive demo</a></strong> · <a href="#quickstart">Run an audit</a> · <a href="#docker-hosting">Deploy with Docker</a></p>

  [![CI](https://github.com/Amrit-mishra07/AEO_agent/actions/workflows/ci.yml/badge.svg)](https://github.com/Amrit-mishra07/AEO_agent/actions/workflows/ci.yml)
  [![License MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
</div>

[![Northwind Analytics sample report with readiness scores, Gemini citations and priority fixes](docs/screenshots/report.png)](https://amrit-mishra07.github.io/AEO_agent/)

## Try it in a minute

1. Open [Northwind Analytics](https://amrit-mishra07.github.io/AEO_agent/) and select **Gemini citations**. Inspect the difference between a linked source and a brand mention.
2. Open a priority fix and review the suggested change. Use **Copy summary** to share the findings or **Print PDF** to save the report.
3. Switch to [Acme Tools](https://amrit-mishra07.github.io/AEO_agent/tools/) and compare the results. The [scoring guide](https://amrit-mishra07.github.io/AEO_agent/methodology/) lets you change the weights by toggling queries.

The GitHub Pages demo uses fictional reports. It needs no account or API key. Run the full app to audit a real site and save reports.

<details>
<summary>See the full app in dark mode and on mobile</summary>

![Starting an audit in dark mode](docs/screenshots/home-dark.png)

<img src="docs/screenshots/home-mobile.png" width="38%" alt="Mobile audit form"> <img src="docs/screenshots/report-mobile.png" width="38%" alt="Mobile audit report">

</details>

## What the results mean

AEO stands for answer engine optimization. For example, a developer publishing a documentation site can test a question customers ask, see which sources Gemini uses, and improve an unclear answer on the relevant page.

The crawler reads the initial HTML of up to ten pages, following links one level deep. The report checks SEO, structured data, and how clearly the content answers questions. Add up to five queries to sample Gemini responses with Google Search. The report separates sources, mentions and ungrounded answers.

| Score component | With queries | Without queries |
| --- | ---: | ---: |
| SEO | 30% | 35% |
| Structured data | 20% | 25% |
| Content | 30% | 40% |
| AI visibility | 20% | — |

These are the default weights when all requested checks succeed. The score is a project-specific diagnostic. It cannot predict rankings or future citations. Gemini answers vary, and JavaScript-rendered text may be missing. Review generated markup, rewrites and the optional `llms.txt` before publishing.

For a useful comparison, save the first report, make a change and rerun the same questions with **Run fresh**. Otherwise matching completed audits can be reused for seven days.

## Quickstart

Use Node.js 22 and npm. Native SQLite installation may require Python 3, Make and a C++ compiler.

```sh
git clone https://github.com/Amrit-mishra07/AEO_agent.git
cd AEO_agent
npm ci
cp .env.example .env.local
```

Set `GEMINI_API_KEY` in `.env.local` using a [Google AI Studio key](https://aistudio.google.com/apikey). Run `npm run dev` and open [localhost:3000](http://localhost:3000). The [sample report](http://localhost:3000/demo) works without credentials.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server key for scoring, search and generated fixes |
| `AEO_API_KEY` | Shared access password for running audits, viewing reports and using the audit API |
| `GEMINI_MODEL` | Optional model override, defaults to `gemini-3.5-flash-lite` |

**Before sharing a hosted instance**, set a long random `AEO_API_KEY` and use HTTPS. The browser username is `aeo`. Without this password anyone with access can run audits against your quota and read the shared history. Everyone with the password shares the same reports.

Audit only public pages you have permission to inspect. Page content and questions are sent to Gemini. URLs, queries and results are saved in SQLite at `data/audits.db`. Keep secrets and private URLs out of submissions.

## Docker hosting

Build a local container with a persistent volume. Set both keys in `.env.local` first.

```sh
docker build -t aeo-agent .
docker run --rm -p 127.0.0.1:3000:3000 --env-file .env.local \
  -v aeo-data:/app/data aeo-agent
```

### Hugging Face Spaces

1. [Create a Space](https://huggingface.co/new-space) using **Docker**, a blank template and **CPU Basic**.
2. In **Settings → Secrets**, add `GEMINI_API_KEY` and `AEO_API_KEY`. Keep both out of the uploaded files.
3. Upload the contents of the Docker bundle to the Space repository root, including this README and the Dockerfile. To produce the bundle from a clean checkout, run the command below and extract the ZIP first.
4. Once the Space is running, open the direct app URL in a new tab. Check `/api/health` and sign in as `aeo` with your access password.

```sh
git archive -o ../aeo-agent-space.zip HEAD -- Dockerfile .dockerignore README.md LICENSE \
  package.json package-lock.json next.config.mjs jsconfig.json src public \
  docs/screenshots/{home-dark,home-mobile,report,report-mobile}.png
```

The [free CPU tier](https://huggingface.co/docs/hub/spaces-overview) can sleep and its default disk is temporary. Save important reports before restarts or rebuilds. For durable history, mount a writable volume at `/app/data` on a Docker host. [Gemini usage and search charges](https://ai.google.dev/gemini-api/docs/pricing) are separate from hosting.

## API

Use `Authorization: Bearer <AEO_API_KEY>` when access control is enabled. The example assumes the password is exported in your shell.

```sh
curl http://localhost:3000/api/audit \
  -H "Authorization: Bearer $AEO_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com","keywords":["What is Example Domain used for?"]}'
```

- `POST /api/audit` returns an audit ID. Include `"forceRefresh": true` to bypass the cache.
- `GET /api/audit?id=<id>` returns progress and results. Open `/audit/<id>` for the report.
- `GET /api/audit` lists recent audits.
- `GET /api/health` checks SQLite and server key configuration. It makes no Gemini request.

## Development

The full app uses Next.js App Router, React, Cheerio, SQLite and the Google Gen AI SDK. The static app in `showcase/` reuses the report components and fixtures. GitHub Actions tests both builds and publishes only `showcase/out` from `main`.

```sh
npm run lint
npm test
npm run build && npm run test:browser
npm run build:demo && node tests/pages.mjs
```

Browser checks use Google Chrome. Set `CHROME_PATH` if Chrome is installed in a custom location. The test suite uses fixtures and a local mock site.

[MIT license](LICENSE) · [Report a problem](https://github.com/Amrit-mishra07/AEO_agent/issues)
