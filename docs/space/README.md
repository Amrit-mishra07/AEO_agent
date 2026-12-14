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

# AEO Agent

Audit a public website and see which pages Gemini cites when it answers your questions.

[Explore sample reports](https://amrit-mishra07.github.io/AEO_agent/) · [Source and documentation](https://github.com/Amrit-mishra07/AEO_agent#readme)

## Configure this Space

1. In **Settings → Secrets**, set `AEO_API_KEY` to a long random password and `GEMINI_API_KEY` to a [Google AI Studio key](https://aistudio.google.com/apikey).
2. Open the app in a new tab. Sign in with username `aeo` and the value of `AEO_API_KEY`.
3. Visit `/api/health` on the app URL to check database access and server key configuration.

Anyone with the password can use the shared Gemini quota and read the audit history. Page content and questions go to Gemini. Only submit public information you have permission to analyze.

Default Space storage is temporary. Save important reports with **Print PDF** before restarting or rebuilding the Space.
