import { HISTORY_LIMIT, MIN_BET, STARTING_CHIPS } from "@config/table";
import {
  blackjackDetail,
  createBlackjack,
  doubleDown,
  hit,
  splitHand,
  stand,
  sumBets,
  type BjAction,
  type BlackjackState,
} from "@/games/blackjack/engine";
import { withCpu } from "@/games/poker/cpu";
import {
  applyAction,
  createPoker,
  pokerDetail,
  type PokerAction,
  type PokerState,
} from "@/games/poker/engine";
import {
  formatPocket,
  resolveBets,
  spinWheel,
  totalStake,
  type Pocket,
  type RouletteBet,
} from "@/games/roulette/engine";
import type { RandomSource } from "@/lib/random";
import { resultFromProfit, type HistoryEntry } from "@/lib/stats";
import { emptyVault, type Vault } from "@/lib/vault";
import type { Card } from "@/lib/cards";

function withHistory(vault: Vault, entry: HistoryEntry): Vault {
  return {
    ...vault,
    history: [...vault.history, entry].slice(-HISTORY_LIMIT),
    notice: null,
  };
}

function entry(vault: Vault, partial: Omit<HistoryEntry, "id" | "at">): HistoryEntry {
  return {
    ...partial,
    id: `h${vault.history.length + 1}`,
    at: Date.now(),
  };
}

export function activeTable(vault: Vault): "blackjack" | "poker" | null {
  if (vault.blackjack && !vault.blackjack.paid) return "blackjack";
  if (vault.poker && !vault.poker.paid) return "poker";
  return null;
}

function settleBlackjack(vault: Vault): Vault {
  const state = vault.blackjack;
  if (!state || state.phase !== "done" || state.paid) return vault;
  const returned = state.hands.reduce((sum, hand) => sum + hand.payout, 0);
  const staked = sumBets(state);
  const profit = returned - staked;
  const paid: BlackjackState = { ...state, paid: true };
  return withHistory(
    { ...vault, chips: vault.chips + returned, blackjack: paid },
    entry(vault, {
      game: "blackjack",
      result: resultFromProfit(profit),
      detail: blackjackDetail(paid),
      profit,
    }),
  );
}

export function startBlackjack(vault: Vault, bet: number, source: RandomSource, deck?: Card[]): Vault {
  const busy = activeTable(vault);
  if (busy) return { ...vault, notice: `Finish the ${busy} hand first.` };
  if (vault.chips < bet) return { ...vault, notice: "Not enough chips for that bet." };
  try {
    const state = createBlackjack(bet, source, deck);
    return settleBlackjack({ ...vault, chips: vault.chips - bet, blackjack: state, notice: null });
  } catch (error) {
    return { ...vault, notice: error instanceof Error ? error.message : "Could not deal." };
  }
}

export function actBlackjack(vault: Vault, action: BjAction): Vault {
  const current = vault.blackjack;
  if (!current || current.paid || current.phase !== "player") {
    return { ...vault, notice: "There is no blackjack hand to play." };
  }
  try {
    const before = sumBets(current);
    let next: BlackjackState;
    if (action === "hit") next = hit(current);
    else if (action === "stand") next = stand(current);
    else if (action === "double") next = doubleDown(current, vault.chips);
    else next = splitHand(current, vault.chips);
    const extra = sumBets(next) - before;
    return settleBlackjack({ ...vault, chips: vault.chips - extra, blackjack: next, notice: null });
  } catch (error) {
    return { ...vault, notice: error instanceof Error ? error.message : "Illegal action." };
  }
}

export function clearBlackjack(vault: Vault): Vault {
  if (vault.blackjack && !vault.blackjack.paid) return vault;
  return { ...vault, blackjack: null, notice: null };
}

function settlePoker(vault: Vault, state: PokerState): Vault {
  const base: Vault = { ...vault, chips: state.players[0].stack, poker: state, notice: null };
  if (state.street !== "complete" || state.paid) return base;
  const profit = state.players[0].stack - state.startingStack;
  const paid: PokerState = { ...state, paid: true };
  return withHistory(
    {
      ...base,
      chips: paid.players[0].stack,
      poker: paid,
      button: state.button === 0 ? 1 : 0,
    },
    entry(vault, {
      game: "poker",
      result: resultFromProfit(profit),
      detail: pokerDetail(paid),
      profit,
    }),
  );
}

export function startPoker(vault: Vault, source: RandomSource, deck?: Card[]): Vault {
  const busy = activeTable(vault);
  if (busy) return { ...vault, notice: `Finish the ${busy} hand first.` };
  try {
    const dealt = createPoker({
      userStack: vault.chips,
      button: vault.button,
      source,
      deck,
    });
    return settlePoker(vault, withCpu(dealt, source));
  } catch (error) {
    return { ...vault, notice: error instanceof Error ? error.message : "Could not deal poker." };
  }
}

export function actPoker(vault: Vault, action: PokerAction, source: RandomSource): Vault {
  const current = vault.poker;
  if (!current || current.paid || current.street === "complete") {
    return { ...vault, notice: "There is no poker hand to play." };
  }
  try {
    const next = withCpu(applyAction(current, 0, action), source);
    return settlePoker(vault, next);
  } catch (error) {
    return { ...vault, notice: error instanceof Error ? error.message : "Illegal poker action." };
  }
}

export function clearPoker(vault: Vault): Vault {
  if (vault.poker && !vault.poker.paid) return vault;
  return { ...vault, poker: null, notice: null };
}

export function playRoulette(
  vault: Vault,
  bets: readonly RouletteBet[],
  source: RandomSource,
  pocket?: Pocket,
): Vault {
  const busy = activeTable(vault);
  if (busy) return { ...vault, notice: `Finish the ${busy} hand first.` };
  try {
    const stake = totalStake(bets);
    if (stake > vault.chips) return { ...vault, notice: "Not enough chips for those bets." };
    const landed = pocket ?? spinWheel(source);
    const resolved = resolveBets(bets, landed);
    return withHistory(
      { ...vault, chips: vault.chips - stake + resolved.returned },
      entry(vault, {
        game: "roulette",
        result: resultFromProfit(resolved.profit),
        detail: formatPocket(landed),
        profit: resolved.profit,
      }),
    );
  } catch (error) {
    return { ...vault, notice: error instanceof Error ? error.message : "The wheel did not spin." };
  }
}

export function rebuy(vault: Vault): Vault {
  if (activeTable(vault)) return { ...vault, notice: "Finish the hand before a rebuy." };
  if (vault.chips >= STARTING_CHIPS) return { ...vault, notice: "You already have a full stack." };
  return { ...vault, chips: STARTING_CHIPS, notice: "Stack refilled to 1000." };
}

export function clearHistory(vault: Vault): Vault {
  if (activeTable(vault)) return { ...vault, notice: "Finish the hand before clearing stats." };
  return { ...vault, history: [], notice: "Stats cleared." };
}

export function freshNight(): Vault {
  return emptyVault();
}

export { MIN_BET };
