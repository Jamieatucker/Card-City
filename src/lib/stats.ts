export type GameId = "blackjack" | "poker" | "roulette";
export type HandResult = "win" | "loss" | "push";

export interface HistoryEntry {
  id: string;
  game: GameId;
  result: HandResult;
  /** Hand name, blackjack total, or roulette pocket. */
  detail: string;
  profit: number;
  at: number;
}

export interface DetailCount {
  detail: string;
  count: number;
}

export interface GameTally {
  wins: number;
  losses: number;
  pushes: number;
}

export interface Summary {
  hands: number;
  wins: number;
  losses: number;
  pushes: number;
  /** Wins divided by every completed hand, including pushes. */
  winPercentage: number;
  net: number;
  mostCommon: DetailCount | null;
  byDetail: DetailCount[];
  byGame: Record<GameId, GameTally>;
}

export const GAME_IDS: GameId[] = ["blackjack", "poker", "roulette"];

function emptyTally(): GameTally {
  return { wins: 0, losses: 0, pushes: 0 };
}

export function summarize(entries: readonly HistoryEntry[], game?: GameId): Summary {
  const filtered = game ? entries.filter((entry) => entry.game === game) : entries;
  const byGame: Record<GameId, GameTally> = {
    blackjack: emptyTally(),
    poker: emptyTally(),
    roulette: emptyTally(),
  };
  const details = new Map<string, number>();
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  let net = 0;

  for (const entry of filtered) {
    net += entry.profit;
    const tally = byGame[entry.game];
    if (entry.result === "win") {
      wins += 1;
      tally.wins += 1;
    } else if (entry.result === "loss") {
      losses += 1;
      tally.losses += 1;
    } else {
      pushes += 1;
      tally.pushes += 1;
    }
    details.set(entry.detail, (details.get(entry.detail) ?? 0) + 1);
  }

  const byDetail = [...details.entries()]
    .map(([detail, count]) => ({ detail, count }))
    .sort((left, right) => right.count - left.count || left.detail.localeCompare(right.detail));

  const hands = filtered.length;
  return {
    hands,
    wins,
    losses,
    pushes,
    winPercentage: hands === 0 ? 0 : (wins / hands) * 100,
    net,
    mostCommon: byDetail[0] ?? null,
    byDetail,
    byGame,
  };
}

export function resultFromProfit(profit: number): HandResult {
  if (profit > 0) return "win";
  if (profit < 0) return "loss";
  return "push";
}
