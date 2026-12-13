import { rankValue, type Card } from "@/lib/cards";

export const HAND_CATEGORIES = [
  "high-card",
  "pair",
  "two-pair",
  "three-of-a-kind",
  "straight",
  "flush",
  "full-house",
  "four-of-a-kind",
  "straight-flush",
] as const;

export type HandCategory = (typeof HAND_CATEGORIES)[number];

export interface HandRank {
  category: HandCategory;
  label: string;
  score: number;
  cards: Card[];
}

const CATEGORY_SCORE: Record<HandCategory, number> = {
  "high-card": 0,
  pair: 1,
  "two-pair": 2,
  "three-of-a-kind": 3,
  straight: 4,
  flush: 5,
  "full-house": 6,
  "four-of-a-kind": 7,
  "straight-flush": 8,
};

function packScore(category: HandCategory, kickers: number[]): number {
  const padded = kickers.slice(0, 5);
  while (padded.length < 5) padded.push(0);
  let score = CATEGORY_SCORE[category];
  for (const kicker of padded) score = score * 15 + kicker;
  return score;
}

/** Highest straight, or null. Wheel (A-2-3-4-5) ranks as a five-high straight. */
export function straightHigh(values: readonly number[]): number | null {
  const unique = [...new Set(values)];
  if (unique.includes(14)) unique.push(1);
  unique.sort((left, right) => right - left);
  for (let index = 0; index <= unique.length - 5; index += 1) {
    const window = unique.slice(index, index + 5);
    if (window[0] - window[4] !== 4) continue;
    if (window.includes(1) && window[0] === 5) return 5;
    return window[0];
  }
  return null;
}

function evaluateFive(cards: Card[]): HandRank {
  const values = cards.map((card) => rankValue(card.rank)).sort((left, right) => right - left);
  const flush = cards.every((card) => card.suit === cards[0].suit);
  const counts = new Map<number, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const groups = [...counts.entries()].sort((left, right) => right[1] - left[1] || right[0] - left[0]);
  const straight = straightHigh(values);

  if (flush && straight) {
    return {
      category: "straight-flush",
      label: straight === 14 ? "Royal flush" : "Straight flush",
      score: packScore("straight-flush", [straight]),
      cards,
    };
  }
  if (groups[0][1] === 4) {
    return {
      category: "four-of-a-kind",
      label: "Four of a kind",
      score: packScore("four-of-a-kind", [groups[0][0], groups[1][0]]),
      cards,
    };
  }
  if (groups[0][1] === 3 && groups[1]?.[1] === 2) {
    return {
      category: "full-house",
      label: "Full house",
      score: packScore("full-house", [groups[0][0], groups[1][0]]),
      cards,
    };
  }
  if (flush) {
    return { category: "flush", label: "Flush", score: packScore("flush", values), cards };
  }
  if (straight) {
    return { category: "straight", label: "Straight", score: packScore("straight", [straight]), cards };
  }
  if (groups[0][1] === 3) {
    const kickers = groups.slice(1).map(([value]) => value);
    return {
      category: "three-of-a-kind",
      label: "Three of a kind",
      score: packScore("three-of-a-kind", [groups[0][0], ...kickers]),
      cards,
    };
  }
  if (groups[0][1] === 2 && groups[1]?.[1] === 2) {
    const pairs = [groups[0][0], groups[1][0]].sort((left, right) => right - left);
    return {
      category: "two-pair",
      label: "Two pair",
      score: packScore("two-pair", [pairs[0], pairs[1], groups[2][0]]),
      cards,
    };
  }
  if (groups[0][1] === 2) {
    const kickers = groups.slice(1).map(([value]) => value);
    return {
      category: "pair",
      label: "Pair",
      score: packScore("pair", [groups[0][0], ...kickers]),
      cards,
    };
  }
  return { category: "high-card", label: "High card", score: packScore("high-card", values), cards };
}

function combinations(cards: Card[], size: number): Card[][] {
  const found: Card[][] = [];
  const current: Card[] = [];
  const walk = (start: number) => {
    if (current.length === size) {
      found.push(current.slice());
      return;
    }
    for (let index = start; index < cards.length; index += 1) {
      current.push(cards[index]);
      walk(index + 1);
      current.pop();
    }
  };
  walk(0);
  return found;
}

/** Best five-card hand inside 5, 6, or 7 cards. */
export function bestHand(cards: readonly Card[]): HandRank {
  if (cards.length < 5 || cards.length > 7) {
    throw new Error("A poker hand needs 5 to 7 cards");
  }
  return bestFiveFrom(cards);
}

/** Best five-card poker hand from five or more cards. */
export function bestFiveFrom(cards: readonly Card[]): HandRank {
  if (cards.length < 5) throw new Error("A poker hand needs at least 5 cards");
  const pool = cards.map((card) => ({ ...card }));
  let best: HandRank | null = null;
  for (const combo of combinations(pool, 5)) {
    const rank = evaluateFive(combo);
    if (!best || rank.score > best.score) best = rank;
  }
  if (!best) throw new Error("Could not rank the hand");
  return best;
}
