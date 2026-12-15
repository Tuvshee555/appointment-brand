<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## ⛔ IRON RULE: paid model calls (owner, 2026-12-15)

One Anthropic account pays for several projects, including the Uudam client's live bot.

- NEVER send scripted, looped, parallel or bulk messages to a live or deployed model route (demo chat, bot,
  webhook, eval route) in ANY project. No exception for "testing" or "QA".
- Test on a local server without a model key, or with the model stubbed.
- A run that must call a paid model: say the number of calls and the cost first, run it ONCE, at most 150 calls,
  never from parallel agents. Put this in every brief you give an agent that could reach a model.
- A public route that calls a model ships only with a daily limit enforced in code across all instances.

Why: on 13-14 Dec 2026 a test script sent about 3,500 messages to a live demo chat, spent about $17 of a $20
top-up in one day and left the client's bot without AI.
