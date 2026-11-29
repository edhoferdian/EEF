---
max_turns: 6
timeout_seconds: 240
allowed_tools: [Read, Glob, Grep, Skill]
tags: [id, coverage]
---

Aplikasi kami sekarang cuma bahasa Inggris, filenya `locales/en.json` (sekitar 200 key, pakai vue-i18n). Tolong tambahkan bahasa Indonesia, dan pastikan nanti kalau ada key baru di en.json tapi lupa diterjemahkan, ketahuan di CI.
