<p align="center">
  <a href="https://amrit-mishra07.github.io/AEO_agent/"><img src="src/app/icon.svg" width="72" height="72" alt="AEO Agent logo"></a>
</p>

<h1 align="center">AEO Agent</h1>

<p align="center">
  An open-source website auditor for answer engine optimization.<br>
  See which pages Gemini cites, inspect its sources, and find the first fix worth making.
</p>

<p align="center">
  <a href="https://aeo-agent-kpuj.onrender.com/"><strong>Open app</strong></a> ·
  <a href="https://amrit-mishra07.github.io/AEO_agent/">Try the demo</a> ·
  <a href="https://amrit-mishra07.github.io/AEO_agent/compare/">Compare 20 sites</a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="https://amrit-mishra07.github.io/AEO_agent/methodology/">Scoring guide</a> ·
  <a href="#docker-hosting">Deploy</a> ·
  <a href="#api">API</a>
</p>

<p align="center">
  <a href="https://github.com/Amrit-mishra07/AEO_agent/actions/workflows/ci.yml"><img alt="Build, tests and deployment" src="https://github.com/Amrit-mishra07/AEO_agent/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2563eb"></a>
</p>

<a href="https://amrit-mishra07.github.io/AEO_agent/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/demo-dark.png">
    <img src="docs/screenshots/demo-light.png" width="100%" alt="Northwind Analytics sample audit. AEO score 75 out of 100. Gemini cited the site in two of four search responses.">
  </picture>
</a>

<p align="center">
  Explore two fictional reports without an account or API key.<br>
  <a href="https://amrit-mishra07.github.io/AEO_agent/">Northwind Analytics</a> ·
  <a href="https://amrit-mishra07.github.io/AEO_agent/tools/">Acme Tools</a>
</p>

## Hosted app

[Open the full app on Render](https://aeo-agent-kpuj.onrender.com/) and use the sign-in page. It may take a moment to wake up. The [public demo](https://aeo-agent-kpuj.onrender.com/demo) needs no password.

The hosted app uses a server-side Gemini key. Enter a public URL for page analysis and add a question to check whether Gemini cites the site. If Google Search hits its quota, the audit stops retrying Search for the remaining questions. Gemini can still suggest links from the question alone. When a link matches the audited domain, the app asks [URL Context](https://ai.google.dev/gemini-api/docs/url-context) to retrieve it. A verified link requires both successful retrieval and either a Google passage attribution to that exact URL or a verbatim match on the same crawled page (at least 40 characters and seven words). Answers without that evidence are labeled as ungrounded.

To limit Gemini usage, the audit requests up to two drafts each for schema, metadata and content rewrites. It generates `llms.txt` once. All crawled pages remain eligible for scoring.

**Reading the results** — Google Search frequency includes only search answers with attributed sources. A verified URL Context link earns 50 base visibility points, compared with 100 for a supported Search citation. It never increases Search frequency. Naming a brand in your question tests whether the model can cite it. Use unbranded questions to measure discovery.

Signed-in accounts have separate histories and three new audits per UTC day by default. Viewing reports and reusing a cached result cost no audits. A fresh run counts when accepted, even if the crawl fails. The public demo does not use your allowance.

## Read a report

In the [Northwind example](https://amrit-mishra07.github.io/AEO_agent/#citations), Gemini links to the site twice, mentions it once without a link, and leaves it out once. That's a **50% citation frequency**. The **75/100 AEO score** also accounts for the site's technical health and content.

| Question | Where to look |
| --- | --- |
| Which page earned a citation? | Open **AI visibility** and expand “best customer analytics api” to see the answer excerpt and the source URL ending in `/docs/api`. |
| What should I fix first? | Open [Priority fixes](https://amrit-mishra07.github.io/AEO_agent/#priority-fixes) to inspect the missing canonical tag and the proposed HTML. |
| How could I improve the answer? | Compare a passage with its [suggested rewrite](https://amrit-mishra07.github.io/AEO_agent/#rewrites). Check the facts before publishing. |
| How do I share the findings? | Use **Copy summary** for an issue or **Print PDF** for a review. |

<details>
<summary>Preview the audit form and mobile experience</summary>

![Full app audit form in dark mode](docs/screenshots/home-dark.png)

<p align="center">
  <img src="docs/screenshots/home-mobile.png" width="40%" alt="Entering a site URL on mobile">
  <img src="docs/screenshots/report-mobile.png" width="40%" alt="Reviewing the score breakdown on mobile">
</p>

</details>

## Quickstart

The public demo uses sample data. To audit your own site, run the full app with **Node.js 22** and npm. A [Gemini API key](https://aistudio.google.com/apikey) enables AI checks. You can also [use Docker](#docker-hosting).

```sh
git clone https://github.com/Amrit-mishra07/AEO_agent.git
cd AEO_agent
npm ci
cp .env.example .env.local
```

Optionally set `GEMINI_API_KEY` in `.env.local`, then start the app.

```sh
npm run dev
```

1. Open [localhost:3000](http://localhost:3000) and enter a public URL you have permission to audit.
2. Select **Add queries** and enter up to five questions your audience asks. Leave this blank to skip the citation check.
3. Select **Run audit**. Review the cited sources and the highest-priority fix before editing your site.
4. After publishing a change, repeat the same questions with **Options → Run fresh**. The app can reuse matching completed reports for seven days.

If the native SQLite dependency needs to compile, install Python 3, Make and a C++ compiler. The [local demo](http://localhost:3000/demo) works without a key.

## Compare audits

Open **Compare** to review two completed reports from the latest 20 runs. When available, the dashboard selects an earlier and later run of the same URL and questions. Swap the selection to reverse the comparison. A dash indicates missing data. Different sites or question sets can produce different scores even if the pages have not changed.

The [public dashboard](https://amrit-mishra07.github.io/AEO_agent/compare/) compares **20 real homepages** from a [technical benchmark](docs/benchmark/README.md). It shows SEO scores, JSON-LD checks and page findings. The hosted demo contains no private audit history.

## How scoring works

The crawler reads the initial HTML of up to ten pages, following links one level from the starting URL. Content that appears only after JavaScript runs may be missing.

| Component | What the audit checks | With queries | Without queries |
| --- | --- | ---: | ---: |
| Technical SEO | Titles, headings, canonical tags, image descriptions and indexing signals | 30% | 35% |
| Structured data | Missing or incomplete schema markup | 20% | 25% |
| Content readiness | Direct answers, definitions, specific facts, structure, FAQs and quotable passages | 30% | 40% |
| AI visibility | Source links and brand mentions in Gemini responses | 20% | — |

These weights apply when all checks succeed. Technical-only runs without Gemini redistribute the SEO and structured data weights in a 35 to 25 ratio and skip the report cache. Failed queries are excluded. The report labels answers produced without live search separately. **Citation frequency** counts links in search responses. **AI visibility** also gives partial credit for mentions and accounts for the tone of the answer.

Results depend on the questions, model and time of the audit. A score cannot predict future citations or search rankings. Review generated HTML, JSON-LD, rewrites and the optional `llms.txt` before using them.

[Explore the scoring guide](https://amrit-mishra07.github.io/AEO_agent/methodology/) · [Inspect the scoring code](src/utils/scoring.js)

## Configuration

| Environment variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server key for Gemini scoring, search and suggested fixes. A user can supply a key for one audit under **Options**. |
| `AEO_API_KEY` | Owner access key and API bearer token. Keep it private. |
| `GOOGLE_CLIENT_ID` | Public web client ID for Google Identity Services. Enables the Google button. |
| `AEO_DAILY_LIMIT` | New runs per signed-in account per UTC day. Defaults to 3. |
| `AEO_ARCHIVE_URL` | Optional server-only Neon connection for [persistent reports](#persistent-reports). |
| `GEMINI_MODEL` | Optional model override. Defaults to `gemini-3.5-flash-lite`. |

> [!WARNING]
> Set a long random `AEO_API_KEY` and use HTTPS before exposing the app to others. Without a password, anyone who can reach the app can use your Gemini quota and read the audit history. Use a separate Google account for each user.

Page content and queries go to Gemini. A personal Gemini key entered in the form passes through the server running the audit. SQLite stores URLs, questions and results in `data/audits.db`. Keep credentials and confidential information out of submitted URLs and questions.

## Docker hosting

### Render

[Deploy the full app on Render](https://render.com/deploy?repo=https://github.com/Amrit-mishra07/AEO_agent) using the [free Docker blueprint](render.yaml). Supply `GEMINI_API_KEY` as a secret during setup or leave it blank for per-audit keys. Use the generated `AEO_API_KEY` in the owner form. Verify `/api/health` and start a test audit. The public `/demo` route serves as the startup health check.

[Render Free](https://render.com/docs/free) can spin down and lose SQLite history. Google bills Gemini separately. Check [model and grounding availability](https://ai.google.dev/gemini-api/docs/pricing) before testing citations.

#### Google sign-in

1. Configure the audience and branding in [Google Auth Platform](https://console.cloud.google.com/auth/clients). Create a **Web application** client.
2. Register your exact HTTPS origin under **Authorized JavaScript origins**. For this deployment use `https://aeo-agent-kpuj.onrender.com`. Add test users if the app is in testing.
3. Set `GOOGLE_CLIENT_ID` on the server and redeploy. The app uses Google's ID token callback and verifies the token on the server. No client secret is needed. For hosts outside Render set `NEXT_PUBLIC_APP_URL` to the canonical HTTPS origin if the app sits behind a reverse proxy.

The owner form works independently and retains access to pre-existing reports. Never share the owner key with visitors. Only owner reports use browser recovery. Clear browser copies in **History** on shared devices. Google accounts are identified by a hash of the Google subject ID. Sessions last up to seven days and end when signed out or when Render replaces its local database.

#### Persistent reports

1. Create a [Neon Free](https://neon.com/docs/introduction/plans) project and run [db/archive.sql](db/archive.sql) in its SQL editor.
2. Give the app a dedicated login with schema usage and only `SELECT` and `INSERT` on `public.aeo_reports`. Grant `SELECT`, `INSERT` and `UPDATE` on `public.aeo_usage` to that login. Existing installations should rerun the SQL before deploying.
3. Set its pooled connection string as `AEO_ARCHIVE_URL` in Render's **Environment** settings and redeploy. Keep the connection string out of Git.

SQLite handles active audits. When an audit completes, the server tries to archive the full report, including page data and questions. History merges the latest 20 server records with copies from this browser. Older archived reports remain accessible by direct link. Clearing browser copies leaves server records intact.

If the archive is unavailable, the app keeps working locally. Writes that fail are logged and have no automatic retry. Keep a PDF of critical results and monitor the free plan's storage allowance.

### Local Docker

From the repository root, set both keys in `.env.local`. This command binds the app to [localhost:3000](http://localhost:3000) and keeps the database in a named volume.

```sh
docker build -t aeo-agent .
docker run --rm -p 127.0.0.1:3000:3000 --env-file .env.local \
  -v aeo-data:/app/data aeo-agent
```

The full app runs audits in the Node.js process. Use a long-running container with a writable `/app/data` directory. GitHub Pages serves only the static demo.

<details>
<summary>Deploy to Hugging Face Spaces</summary>

1. [Create a Space](https://huggingface.co/new-space) with **Docker**, the blank template and **CPU Basic**.
2. Add `AEO_API_KEY` and `GEMINI_API_KEY` under **Settings → Secrets**.
3. Run the following command from a clean checkout. It packages the app with the [Space README](docs/space/README.md) at the archive root and excludes local secrets and audit history.

```sh
git archive -o ../aeo-agent-space.zip --add-file=docs/space/README.md HEAD -- \
  Dockerfile .dockerignore LICENSE package.json package-lock.json next.config.mjs jsconfig.json src public
```

Extract the ZIP and upload its contents to the root of the Space repository. Open the direct app URL, sign in with the owner key and check `/api/health`.

The [free CPU tier](https://huggingface.co/docs/hub/spaces-overview) can sleep and has temporary storage. Export important reports before a restart. [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) is separate from hosting.

</details>

## API

The full app exposes a JSON API. If you enabled access control, export `AEO_API_KEY` in your shell before running the example. Replace the sample URL and question with your own.

```sh
curl -sS http://localhost:3000/api/audit \
  -H "Authorization: Bearer $AEO_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com","keywords":["What is Example Domain used for?"]}'
```

A new audit returns HTTP `201` with an ID. A cache hit returns HTTP `200` with `isCached: true`. Include `"forceRefresh": true` in the request body to start a fresh run.

| Endpoint | Result |
| --- | --- |
| `POST /api/audit` | Starts an audit. Accepts a public `url` and an optional `keywords` array of up to five questions. |
| `GET /api/audit?id=<id>` | Poll until `status` is `completed` or `failed`. Open `/audit/<id>` to view the report. |
| `GET /api/audit` | Lists the 20 most recent audits. |
| `GET /api/health` | Returns `healthy` with a configured server key, `technical` without one, or HTTP 503 on database failure. No Gemini request is made. |

The server allows two concurrent audits and five submission requests per Google account or owner IP per ten minutes. If you receive HTTP `429`, wait before retrying.

## Development

| Area | Entry points |
| --- | --- |
| Audit pipeline | [Next.js route](src/app/api/audit/route.js) · [Crawler](src/lib/crawler.js) · [Citation checks](src/lib/citation-probe.js) |
| Reports | [View model](src/view/audit-view-model.js) · [React components](src/components/report) · [SQLite storage](src/lib/db.js) |
| Static demo | [Pages app](showcase/app) · [Sample reports](src/view/fixtures/sample-audit.js) · [Deployment workflow](.github/workflows/ci.yml) |

Run the same checks as CI before opening a pull request. Browser tests require Google Chrome. Set `CHROME_PATH` for a custom installation.

```sh
npm run lint
npm test
npm run build && npm run test:browser
npm run build:demo && node tests/pages.mjs
```

[Report a bug](https://github.com/Amrit-mishra07/AEO_agent/issues/new) with steps to reproduce, expected behavior and actual results. Remove keys, private URLs and personal data from logs and screenshots.

## License

Released under the [MIT License](LICENSE).
