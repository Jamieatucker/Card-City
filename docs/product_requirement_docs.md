# Card City — Product Requirements

## Why this exists

Card City is a single-player card and table-game night that runs entirely on the player's machine. It exists so someone can play blackjack, Texas hold'em, and American roulette without an account, a cashier, or a network. The chips are a local score, not money.

## Problem

A casual player wants familiar games, fair dealing, a record of the night, and a layout that works on a phone, a tablet, and a desktop. They also want the same games as an installable offline PWA (GitHub Pages) and from a Mac app icon.

## Goals

- Ship blackjack, heads-up Texas hold'em, and American roulette under the name Card City.
- Give the games a tropical Vice City night look: a blended neon wash, pink and cyan, and a felt table. Text sits on dark panels so it stays readable.
- Deal cards from one fair shoe per hand. Spin the roulette wheel so every pocket has an equal chance, while the spin itself is unpredictable.
- Chart hands won, hands lost, win percentage, and the most common hand type or number with D3 for blackjack, hold'em, and roulette.
- Keep one wallet across all games.
- Run offline-first as a PWA (`base: './'` for GitHub Pages) and as a double-clickable Mac app.

## Assumptions

- Poker is heads-up against one CPU, not a multiplayer table.
- Roulette is American: 0, 00, and 1–36.
- Blackjack uses one 52-card deck. The dealer stands on soft 17. Blackjack pays 3 to 2. Insurance and surrender are not offered.
- The starting wallet is $1,000. A rebuy back to $1,000 is available when no hand is in progress and the stack is short.
- Win percentage counts pushes in the denominator: wins / hands played.
- "Mostly had" means the most frequent recorded detail. Ties break alphabetically.
- There is no account, no server, and no real-money wager.

## Functional requirements

1. The player can deal blackjack, choose hit, stand, double, or split when the rules allow, and see the settled hand.
2. The player can play heads-up hold'em through the blinds, flop, turn, and river, or end the hand by folding.
3. The player can place straight, color, parity, high/low, dozen, and column bets, then spin.
4. Hold'em allows a custom raise-to amount at least $10 over the current street bet (and not below the table min-raise).
5. The wallet updates only from settled results and survives a refresh via `localStorage`.
6. The stats page shows a win-rate donut, wins versus losses by game, and a bar chart of common outcomes for the three tables.
7. Layouts stay usable from a phone width upward without forced game scroll when possible (especially Roulette). Buttons are at least 44px tall. Brand mark sits left of the Card City title without overlapping the tagline.
8. After a production build, PNG apple-touch / any / maskable (safe-zone) icons and a service worker cache assets so Add to Home Screen and offline play work on iPhone.

## Non-functional requirements

- Game rules are pure functions with unit tests in `tests/`.
- Memory files in `docs/` and `tasks/` stay aligned with the code.
- A feature overview of 500 words or fewer lives in `docs/features/card-city.md`.
- A system diagram lives in `diagrams/card-city.md`.

## Out of scope

Network multiplayer, accounts, payments, side bets beyond the ones listed, and a poker solver.
