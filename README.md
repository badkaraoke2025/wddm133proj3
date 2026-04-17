# Three

> Pick three things that matter today. That's it.

**Three** is a quiet, opinionated daily intention planner. Built as a Progressive Web App for the WDDM 133 final project using prompt-driven development.

The opinion is simple: most planners let you pile up tasks forever. Three doesn't. You get three slots per day. When they're full, the input disables. A day is only "won" when all three are done — partial doesn't count. The scoreboard is honest.

---

## Screenshots

| Today (mobile) | History (mobile) | Today (desktop) |
|---|---|---|
| ![Today mobile](public/screenshots/today-mobile.png) | ![History mobile](public/screenshots/history-mobile.png) | ![Today desktop](public/screenshots/today-desktop.png) |

---

## What makes it a real PWA

The assignment's minimum bar is "has a manifest, has a service worker, has icons." Three goes further:

| PWA feature | Implementation |
|---|---|
| Installable | `manifest.json` with name, short_name, id, scope, display: standalone |
| Maskable icons | Separate 192/512 PNGs with 20% safe-zone padding (Android adaptive icons) |
| App shortcuts | Long-press the installed icon on Android: **Today**, **Tomorrow**, **History** |
| Share target | Share a URL or text from any app → Three receives it as a prefilled intention |
| Screenshots | Rich install dialog on Android (narrow + wide form factors) |
| Offline-first | Service worker precaches the shell, stale-while-revalidate for static, network-first nav with cached fallback |
| Auto-update | `SKIP_WAITING` + `controllerchange` flow reloads once a new version is live |
| Standalone detection | Install banner hides once the app is installed, on both Chromium and iOS |
| Responsive to theme | `prefers-color-scheme` honoured; user can override in Settings (saved to IndexedDB) |
| Data persistence | IndexedDB via `idb` — not localStorage. Survives across sessions, devices, and tab closes. |

---

## Features

- **Three slots per day.** Enforced at the data layer, not just the UI. Try to add a fourth and it throws.
- **Today and Tomorrow views.** Plan tomorrow tonight. Don't plan further than that — if it's further out, it's not an intention, it's a wish.
- **History.** A 12-week heat map, GitHub-contribution style. Ember cells are days you won. Tap any cell to see what you picked.
- **Streak, won days, hit rate.** Three stats at the top of History. Your current streak is computed live from the data — no caching drift.
- **Inline editing.** Tap an intention to edit in place. Enter to commit, Escape to cancel.
- **JSON export.** Everything lives on your device. Export it whenever. Nothing syncs to a server — there is no server.
- **Light / Dark / System themes.** Stored in IndexedDB meta, applied before paint on subsequent visits.
- **Offline indicator.** Small, unobtrusive pill. Only shown when the network is down, to confirm the app still works.

---

## Tech stack

Deliberately lean. The previous iteration had 50+ dependencies including the full Radix UI suite, Express, and a pile of Manus build-environment scaffolding. This version has ten:

- **React 19** + **TypeScript 5.7** — UI
- **Vite 6** — dev server and build
- **Tailwind CSS 4** — styling via `@theme` tokens, no config file needed
- **Motion for React** — the new name for Framer Motion. Used sparingly for the completion ring and slot animations.
- **idb** — small wrapper over IndexedDB. Type-safe, promise-based.

No router library — the app has four views and manages them with a `useState` + query-param sync, which is plenty.

---

## Design notes

- **Typography**: Fraunces (variable-weight serif, set at the display optical size) for headings; IBM Plex Sans for body; IBM Plex Mono for labels and dates. The pairing is deliberate — serif warmth against the clean sans, with mono as an editorial accent.
- **Color**: Paper (#f4efe6) ground, near-black ink, one warm ember (#b24a2c) as the single accent. The ember is the brand mark (punctuation dot in the logo) and the "won" state — used only for things that matter.
- **Layout**: Editorial modernism — generous whitespace, asymmetric headings paired with the completion ring, a visible horizontal rule above the slots, Roman numerals (I, II, III) as slot labels because three is the whole point.
- **Motion**: Reserved. The completion ring fills when you toggle a slot. The ring pulses on "won." Slots fade in with a small stagger. Nothing else animates — movement earns its place.

---

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). The service worker registers in production builds only — if you want to test PWA behaviour locally, do `npm run build && npm run preview`.

Other scripts:

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally (SW + PWA active) |
| `npm run typecheck` | TypeScript project-wide check, no emit |

---

## Deploy

This is a static SPA. Any of the assignment-recommended hosts work. **Cloudflare Pages is the recommendation** — it's free, fast, handles SPA fallback via the bundled `_redirects` file, and automatically builds on every push.

### Cloudflare Pages (recommended)

1. Push this repo to GitHub.
2. Cloudflare Pages → **Create a project** → **Connect to Git** → pick the repo.
3. Build settings:
   - **Framework preset**: None (or Vite, either works)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Deploy. The `public/_redirects` file is copied into `dist/` automatically and handles the `/share` route.

### Netlify

Same as Cloudflare Pages — `_redirects` is Netlify's native config.

- **Build command**: `npm run build`
- **Publish directory**: `dist`

### Vercel

Uses `vercel.json` (already in the repo) instead of `_redirects`. The config handles the `/share` rewrite and sets sensible cache headers for `sw.js`, `manifest.json`, and icons.

- **Framework preset**: Vite
- Defaults for build command and output are correct.

### GitHub Pages

Not recommended, as the assignment warns: GitHub Pages serves from `username.github.io/repo-name/` by default, and the manifest uses absolute paths (`/manifest.json`, `start_url: "/"`). Either use a custom domain or rewrite all paths to be repo-relative. The other three hosts just work.

---

## File structure

```
.
├── public/
│   ├── manifest.json           # PWA manifest (shortcuts, share_target, screenshots)
│   ├── sw.js                   # Service worker
│   ├── _redirects              # SPA fallback for Netlify / Cloudflare Pages
│   ├── icons/                  # icon-192/512, maskable variants, shortcut icons, favicon
│   └── screenshots/            # Install-dialog screenshots (3)
├── src/
│   ├── App.tsx                 # Top shell: nav, view state, share_target intercept
│   ├── main.tsx                # Entry + SW registration + auto-update
│   ├── lib/
│   │   └── db.ts               # IndexedDB data layer, day-status, streak
│   ├── components/
│   │   ├── CompletionRing.tsx  # Animated 3-arc ring
│   │   ├── Slot.tsx            # One intention row (toggle, edit, delete)
│   │   ├── IntentionInput.tsx  # The "add" field — disables at 3
│   │   ├── DayView.tsx         # Shared Today/Tomorrow layout
│   │   ├── History.tsx         # 12-week heat map + stats
│   │   ├── Settings.tsx        # Theme, export, clear, install
│   │   ├── InstallPrompt.tsx   # beforeinstallprompt capture
│   │   └── OfflineIndicator.tsx
│   └── styles/
│       └── index.css           # Tailwind 4 @theme + design tokens
├── scripts/
│   └── make_assets.py          # Regenerates all icons + screenshots
├── index.html                  # Shell with PWA meta tags, fonts, iOS polish
├── vite.config.ts              # Vite + React + Tailwind 4 plugins, @ alias
├── vercel.json                 # Vercel SPA rewrite + cache headers
├── AGENTS.md                   # Prompt-driven development log
└── README.md                   # This file
```

---

## Regenerating icons

All icons and screenshots are generated from Python + Pillow. If you want to tweak the logo or bump anything:

```bash
python3 scripts/make_assets.py
```

This rewrites every file in `public/icons/` and `public/screenshots/`.

---

## Author

Created for WDDM 133 — Humber Polytechnic, Spring 2026.

The prompt-driven development process is documented in `AGENTS.md`.
