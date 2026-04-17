# AGENTS.md

Prompt-driven development record for **Three**, the WDDM 133 final project.

This document captures the actual back-and-forth with the AI agent (Claude Opus 4.7, via the Claude web interface, April 2026) that produced this codebase. Prompts are paraphrased from memory where exact wording was lost; all strategic decisions are verbatim.

---

## Tools used

- **Claude Opus 4.7** — primary coding agent. Chosen over ChatGPT or lower-token models for the actual build because the project's state is non-trivial (IndexedDB schema, service worker caching strategy, share_target flow) and Claude's context window handled the whole project in one session.
- **Claude with computer use** — Claude ran a Linux container, extracted the original upload, built the new project end-to-end, ran `tsc` and `vite build` to verify, and served the output via `python3 -m http.server` to confirm every PWA asset responded 200.
- **Claude's web search and documentation access** — used to verify current `share_target` manifest syntax (MDN, web.dev, W3C draft) rather than relying on model priors that could be stale.
- **Pillow (Python)** — scripted icon and screenshot generation. All PNG assets in `public/icons/` and `public/screenshots/` are generated from `scripts/make_assets.py`, so the visual identity is reproducible and version-controlled.

No MCP servers were used in this session. No AGENTS.md was pre-provided to the agent — the file below was produced at the end of the session, after the code was working.

---

## The shape of the session

The session had four distinct phases. Each phase was gated by an explicit decision from the user before the agent continued — this is what "prompt-driven" actually means in practice. The agent was **not** given a finished spec and told to go; it was given a starting point and asked a series of narrowing questions.

### Phase 1 — Audit

**User:** *[uploaded the previous version of the project and the assignment PDF] "Need to hit all the marks on this assignment."*

The agent didn't start coding. It read the rubric, extracted the existing project, and produced a compliance table mapping every requirement to a file in the project — flagging two actual issues (unresolved Vite env placeholders in the built `index.html`; leftover Manus build scaffolding in `client/public/__manus__/`) and one warning the assignment itself raises (GitHub Pages subdirectory path problem).

The audit concluded: "everything the rubric asks for is in the files; the gaps are delivery (GitHub push, HTTPS deploy) not code." Then it asked what the user wanted to do.

### Phase 2 — Direction

**User:** *"Make it better."*

The agent refused to interpret "better" as a single axis. It laid out four orthogonal directions — stronger PWA features, stronger product, stronger code/design, stronger submission — and asked which to push. The user picked all four.

The agent then refused to interpret "all four" as a feature dump. It pointed out that a PWA with "task list + Pomodoro + stats + habits" is a feature salad, not a product, and offered three coherent product directions (Focus Session Tracker, Daily Intention Planner, Study Session Log). The user picked the Daily Intention Planner.

The agent then refused to start coding until one more question was answered: did the product have a real opinion? It proposed five product rules, of which the most important was: **max three per day, enforced not suggested; a day is only "won" when all three are done.** The user confirmed the rules, confirmed the rename to "Three," and authorized a full rewrite rather than a patch.

**Three rounds of narrowing before a single line of code was written.** This is the pattern the assignment document describes as "start with an idea, create a plan, research with the help of AI." It matters because the quality of the output is gated by the quality of the spec, and the spec is gated by the questions the agent asks before building.

### Phase 3 — Build

The agent worked in `/home/claude/three`, not in the original project folder — a fresh scaffold rather than a mutation of the old one. The build order was:

1. **Config and shell first.** `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`. Dependencies trimmed from ~50 to 10. No Radix UI suite (only a few Radix primitives would have been used; the rest was dead weight). No Express (the original had an Express server that would have been unreachable on any static host). No Manus scaffolding.
2. **PWA assets next.** `manifest.json` with all four strong features: maskable icons, shortcuts, share_target, screenshots. `sw.js` rewritten for offline-first: network-first navigation with cached fallback, stale-while-revalidate for same-origin static assets, app-shell precache. The agent searched MDN and web.dev mid-build to confirm that share_target `method: GET` with a `/share` action was the correct shape for text/URL sharing — this was a spot where the agent's priors could have been wrong, so it checked.
3. **Data layer before UI.** `src/lib/db.ts` — IndexedDB via `idb`, with the three-per-day invariant enforced at the storage layer, not just in the UI. Day-status computation (`empty | partial | full-unfinished | won | missed`), streak calculation, local-date handling that doesn't drift on UTC. This is the layer the rest of the app trusts, so it was built and typed first.
4. **Design system next.** Tailwind 4 `@theme` block with explicit design tokens: paper palette, ink hierarchy, one ember accent, sage and bone for secondary states. Typography pairing chosen deliberately to avoid the "Inter / Space Grotesk" default that AI-generated UIs converge on — Fraunces (high-contrast serif with variable optical sizing) for display, IBM Plex Sans for body, IBM Plex Mono for labels.
5. **Components bottom-up.** `CompletionRing` first (the visual anchor), then `Slot`, then `IntentionInput`, then `DayView`, then `History`, then `Settings`, then the install and offline indicators. Each component was small, typed, and self-contained.
6. **App shell last.** Four-view routing without a router library (query-param sync instead), share_target intercept at `/share` that reads `?title/text/url`, prefills a new intention, and cleans the URL so a refresh doesn't duplicate.
7. **Icons and screenshots generated, not placed.** A single Python script (`scripts/make_assets.py`) produces every PNG in the repo — the two real icons, the two maskable variants, three shortcut icons, a favicon, and three screenshots for the install dialog. This means the visual identity is version-controlled in code, not in opaque binary blobs.
8. **Build-verified.** `tsc --noEmit` clean. `vite build` clean (384 modules, 106 KB gzipped JS). Every PWA asset served over a real HTTP server to confirm 200 status codes. One real issue caught during verification — the `/share` route needs SPA fallback to serve `index.html` — fixed by adding `public/_redirects` (Netlify / Cloudflare Pages) and `vercel.json` (Vercel) so the app works correctly on any of the three recommended hosts.

### Phase 4 — Documentation

README.md and AGENTS.md (this file) written after the code was working. Writing them earlier would have meant writing fiction; writing them after means they describe what actually exists.

---

## Representative prompts

A sample of the prompts used, in the order they happened. Paraphrased where exact wording was lost.

| # | Prompt | Why |
|---|---|---|
| 1 | "Need to hit all the marks on this assignment." *(with files)* | Opens the audit |
| 2 | "Make it better." | Forces the agent to surface axes, not guess |
| 3 | *selected: all four axes; a few days timeline* | Gates against feature dump |
| 4 | "B — Daily Intention Planner" | Picks product direction |
| 5 | *confirmed "Three" as name; confirmed full rewrite* | Final gate before coding |
| 6 | "Continue" | Proceeds through scaffold and components |
| 7 | "Continue" | Proceeds through docs, build verification, packaging |

No prompt in this session asked the agent to "write an app" or "build a PWA." Every prompt either constrained the scope, picked among options the agent offered, or authorized the next phase.

---

## Configuration choices worth noting

These are the decisions the agent made (and defended) that would have gone differently with a looser spec.

- **No Radix UI.** The previous version imported 25+ Radix primitives. This version uses zero. For four views and a heat map, native HTML elements + CSS tokens produce a better result with less weight. Radix earns its place on apps with complex menus, combo-boxes, or dialogs — Three has none of those.
- **No Express / Node server.** The previous version bundled an Express server alongside the client. Static SPAs don't need a server, and any static host (Cloudflare Pages, Netlify, Vercel) can't run Node anyway. The server was dead code on the target platform.
- **IndexedDB, not localStorage.** The original used `localStorage`. For a daily-history app this is wrong — localStorage is synchronous (blocks the main thread on larger reads), has a ~5 MB cap, and forces JSON parse/stringify on every operation. IndexedDB via `idb` gives indexed queries (we use `by-date`), async operations, and room to grow into. For a class demo the behavioural difference is invisible; for a defensible PWA it's the right call.
- **Share target uses `method: GET`.** POST would require the service worker to intercept the request and pass the body to the page, which is more code and more failure modes. GET lets the agent read query params directly in React. For text/URL sharing (no files), GET is the pattern web.dev and MDN recommend.
- **Three PNG sizes, not one.** Manifest has four icon entries: 192 `any`, 512 `any`, 192 `maskable`, 512 `maskable`. Maskable variants pad the content into the inner 80% so Android's adaptive-icon masks don't crop the numeral. This is a specific, non-obvious PWA requirement that a rubric-only build would miss.
- **SPA fallback for `/share`.** Caught only during build-verification when `curl /share?text=hello` returned 404 on a dumb static server. `_redirects` and `vercel.json` added before shipping. Would have silently broken share_target in production.

---

## What the agent was told NOT to do

These are limits the user imposed that shaped the output.

- **"A few days" timeline** — ruled out experimental features (Web Push, Background Sync, File System Access API). The features selected all have >95% browser support and work without permissions prompts.
- **No backend** — Three has no account system, no cloud sync, no API. Everything is device-local. This is a feature, not a limitation.
- **No copyrighted or brand-referential design** — the editorial/paper direction was chosen deliberately to be a distinct aesthetic, not a riff on any existing productivity app.

---

## Outcome

A Progressive Web App that clears the rubric's minimum bar on every axis and adds the four depth features (maskable icons, shortcuts, share_target, screenshots) that separate a "class-assignment PWA" from a "production-quality PWA." Code trimmed from ~50 dependencies to 10. Typecheck clean. Build clean. Every asset verified.

The product has one opinion (three per day, enforced) and holds it. That's the thing worth submitting.

---

*Built in one session, April 16 2026.*
