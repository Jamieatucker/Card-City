# Card City — Technical Notes

## Stack

- Vite 8, React 19, TypeScript 7, React Router (HashRouter)
- `vite-plugin-pwa` with `base: './'`, `filename: 'sw.js'`, Workbox `generateSW`
- D3 7 for the stats marks
- Vitest 5 for engine tests
- Electron 45 and electron-builder for the Mac app
- Self-hosted fonts via `@fontsource/bebas-neue` and `@fontsource/outfit`

Path aliases: `@/` is `src/`, `@config/` is `config/`, `@data/` is `data/`, `@utils/` is `utils/`. TypeScript 7 does not accept `baseUrl`. Paths are written with a `./` prefix.

## Setup

```bash
npm install
npm test
npm run dev
```

Open the Vite URL (default `http://localhost:5173`).

```bash
npm run build
npm run preview
npm run pack:mac
```

`dist/` holds the PWA (`manifest.json`, `sw.js`, icons). On Apple silicon the Electron bundle lands under `release/`.

## Decisions

- **Vite over Next.** `vite-plugin-pwa` and relative GitHub Pages hosting are first-class with Vite. The previous Next static export was replaced; engines and vault stayed the same.
- **Relative base.** `base: './'` plus HashRouter keeps Card City working from a GitHub Pages subdirectory without rewrite rules.
- **Manual SW registration.** `index.html` registers `./sw.js`. The plugin still generates the worker; `injectRegister` is false to match the required registration path.
- **Dual persistence.** `persistVault` writes localStorage when possible and always mirrors JSON to IndexedDB (`card-city` / `vault`). `loadVaultAsync` falls back to IndexedDB if localStorage is empty (quota eviction or cleared site data).
- **PWA verify.** `scripts/verify-pwa.mjs` asserts `dist/sw.js`, `./assets` URLs, and manifest `./` scope. Wired into `npm run build` and `.github/workflows/ci.yml`.
- **iOS / maskable icons.** `icon-180.png` for apple-touch; `icon-192/512.png` (`purpose: any`); `icon-*-maskable.png` with ~80% safe-zone padding (`purpose: maskable`).
- **Compact tables.** `game-compact` / `controls-compact` tighten Roulette (and other tables) to reduce vertical scroll.
- **One shoe.** User and CPU are dealt from the same shuffled deck. That is the fair algorithm for blackjack and hold'em.
- **Rejection sampling.** `uniformInt` and `entropyUniform` in `src/lib/random.ts` avoid modulo bias. Roulette calls `entropyUniform(source, 38)`.
- **Even blackjack bets.** Denominations are $10, $50, $100, and $500 so a 3:2 payout is a whole number of chips. Roulette also offers $25 because 35:1 and 2:1 stay whole.
- **Wallet writes are absolute.** A screen computes the next vault, then replaces state with that object.
- **CPU poker.** `preflopStrength` and `postflopStrength` map a hand to 0–1. A ±0.05 jitter from the random source changes borderline calls. It does not change the cards.
- **Charts.** `StatsBoard` uses `d3-shape`, `d3-scale`, and `d3-axis` inside effects for blackjack, hold'em, and roulette. The SVG also has an `aria-label` with the same numbers, and a table lists recent hands.
- **SVG coordinates are rounded** to three decimals so the roulette wheel stays stable across renders.
- **Card motion** is CSS on newly mounted cards. A face-down card and its later face-up reveal use different keys so the flip plays once. `prefers-reduced-motion` turns motion off.
- **Results** use the newest history line for that table. Every win or loss gets a large banner. A chip change past $500 in that one hand also throws confetti. The wallet key is `card-city-v1`.

## Patterns

Engines throw on programmer mistakes and on illegal scripted actions. `src/games/session.ts` catches those and returns a notice for the banner. Tests call the engines directly so the error text stays covered.

History is capped at 400 entries (`config/table.ts`). The vault version is `1`. A JSON parse failure or a wrong version loads a new wallet. Legacy Bonanza history entries are dropped on load.

## Tests

`npm test` runs Vitest from `tests/`:

- `rng.test.ts` — rejection sampling, entropy mix, shuffle as a permutation
- `blackjack.test.ts` — soft totals, 3:2, dealer peek, soft 17, bust, double, split aces, wallet
- `poker.test.ts` — category order, wheel, kickers, check-down, fold, odd-chip split, CPU aces and 7-2
- `roulette.test.ts` — 38 pockets, payouts, green numbers, session wallet
- `vault-persist.test.ts` — localStorage quota fallback to IndexedDB; drops removed Bonanza fields
- `stats.test.ts` — win percentage, mode, corrupt saves, poker history
- `pages-root-deploy.test.ts` — GitHub Pages root publish layout

## Constraints

No network calls at runtime after the first visit that installs the service worker. Fonts are bundled. The packaged Mac app and the PWA both run offline after build.
