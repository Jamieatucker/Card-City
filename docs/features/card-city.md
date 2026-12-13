# Card City

Card City is an offline night of blackjack, heads-up Texas hold'em, and American roulette. One wallet starts at $1,000 and moves with the player. Chips are not money. A finished round shows a large You win or You lose. A swing over $500 throws confetti. D3 charts the wins, losses, win percentage, and the hand or number that shows up most. The production build is a Progressive Web App: relative `base: './'` for GitHub Pages, a manifest with `start_url`/`scope` of `./`, and a Workbox service worker (`sw.js`) that caches the app shell for offline use.

## What it does

Blackjack is the player against the dealer. Hit, stand, double, or split. Face cards are 10 and aces are 1 or 11. A two-card 21 pays 3 to 2. The dealer peeks for blackjack and stands on every 17, including soft 17. Split aces get one card and cannot be a blackjack.

Hold'em is heads-up and no-limit. Blinds are $10 and $20. The button posts the small blind and acts first before the flop. After the flop, the big blind acts first. The best five-card hand wins. A tie splits the pot, and the odd chip goes to the big blind. The CPU bets from hand strength. It is a house opponent, not a solver.

Roulette uses the American wheel: 0, 00, and 1 through 36. A straight pays 35 to 1. A dozen or column pays 2 to 1. Red, black, odd, even, low, and high pay 1 to 1 and lose on green.

The stats board keeps every finished hand for blackjack, hold'em, and roulette. Win percentage is wins divided by all hands, so a push counts in the denominator. Filter the charts by game. Clear stats leaves the wallet alone. Saves stay in `localStorage` under `card-city-v1`.

## How it was built

The rules are pure TypeScript in `src/games`, which is why the tests do not need a browser. Blackjack and hold'em deal from one shuffled 52-card shoe. The shuffle is Fisher-Yates with rejection sampling. Roulette mixes a second random word with XOR without changing 1-in-38 odds.

React screens in `src/components` call those engines through `src/games/session.ts`. Vite builds the SPA; `vite-plugin-pwa` emits `sw.js`. HashRouter keeps client routes working on GitHub Pages. Electron can serve `dist/` as a Mac app.

## How to change it

Payouts and dealer rules live in `src/games/blackjack/engine.ts`. Poker betting and hand ranks live in `src/games/poker`. Wheel odds live in `src/games/roulette/engine.ts`. Colors and layout live in `src/styles/globals.css`. Add a case to `tests/` before trusting a rule change, then run `npm test`. `npm run dev` opens Vite. `npm run build` writes the offline PWA into `dist/`.
