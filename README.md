# Card City

<p align="center">
  <img src="public/icons/icon-192.png" alt="Card City logo" width="96" height="96" />
</p>

Offline Progressive Web App for local card tables: blackjack, Texas hold'em, American roulette, and Bonanza Rummy. One wallet. Saves stay in this browser (`localStorage`). No backend.

Live site: [jamieatucker.github.io/Card-City](https://jamieatucker.github.io/Card-City/). The Vite `base` is `./` so relative asset URLs work on GitHub Pages.

**Deploy:** The live site is published from the production `dist/` PWA (site root `/`, not `/docs`). Build with `npm run build`, sync the shell into the repo root with `npm run pages:sync` (writes root `index.html` + `manifest.json` plus `assets/` / `icons/` / `sw.js`, and clears those files from `docs/`), then commit and push `main`. GitHub Actions (`.github/workflows/deploy-pages.yml`) builds `dist/` and deploys it to Pages. In Settings → Pages, set Source to **GitHub Actions**. `npm run dev` / `npm run build` restore the Vite entry from `scripts/vite-index.html` before starting Vite.

## Run locally

Use Vite — do **not** run `npx serve .` on the project root. That serves unbuilt source, so `/src/main.tsx` is raw TypeScript and `manifest.json` / icons / `sw.js` 404 (they live under `public/` and `dist/`).

```bash
npm install
npm test
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). Vite maps `public/manifest.json` and `public/icons/` correctly and transforms the React app.

Production build (service worker + offline assets):

```bash
npm run build
npm run preview
```

To use a static file server instead of Vite preview, serve the **build output** only:

```bash
npm run build
npx serve dist
```

Install from the browser (“Add to Home Screen” / install icon) after a production build is served over HTTPS or localhost.

## Game rules

### Blackjack

- One 52-card shoe deals both seats.
- Dealer stands on every soft 17.
- Blackjack (two-card 21) pays 3 to 2.
- One split is allowed. Split aces take one card each.
- Double down on the first two cards of a hand when the wallet covers it.
- No insurance and no surrender.

### Texas hold'em

- Heads-up against the house. Blinds are 10 / 20.
- One shared shuffled shoe. Two hole cards, then flop, turn, and river.
- Odd chip on a split pot goes to the player who was not the button for that hand.
- Folding ends the hand; the house takes the pot.

### American roulette

- Wheel has 38 pockets: 0, 00, and 1–36. Each pocket is 1 in 38.
- Straight-up pays 35 to 1. Dozens and columns pay 2 to 1. Red/black, odd/even, and high/low pay 1 to 1.
- Greens (0 / 00) lose outside color and parity bets.

### Bonanza (Michigan Rummy)

Based on Parker Brothers / Hasbro Bonanza Rummy (see [Hasbro rules PDF](https://www.hasbro.com/common/instruct/BonanzaRummy.PDF) and [Spielbound overview](https://spielbound.org/game-title/bonanza-rummy)).

- Two players (you and the house). Each antes one chip on all ten board pots: Joker, Q♠/J♦, Sequence, 10♦/2♠, Poker, A♠, K♥, Q♦, J♣, and the Kitty.
- A 52-card pack plus one joker is dealt entirely, including an unseen widow hand. The dealer keeps their hand or takes the widow.
- Upper board: claim the Joker pot, Q♠+J♦, the best three-card same-suit sequence, 10♦+2♠, then compare best five-card poker hands for the Poker pot.
- Michigan: play ascending cards in a suit. A♠, K♥, Q♦, and J♣ pay their pots when played. First player to empty their hand wins the Kitty plus one ante per card left in the other hand.

### Wallet and stats

- Starting stack is $1,000. Rebuy restores $1,000 only between hands.
- History and chips persist in `localStorage` under `card-city-v1`.
- Stats charts count wins / every finished hand (pushes included in the denominator).
