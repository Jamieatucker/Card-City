/** Table stakes shared by the Card City games. */

export const STARTING_CHIPS = 1000;
export const MIN_BET = 10;
export const SMALL_BLIND = 10;
export const BIG_BLIND = 20;
export const HISTORY_LIMIT = 400;

/** Roulette and general chip sizes. 25 is allowed because those payouts stay whole. */
export const CHIP_DENOMS = [10, 25, 100, 500] as const;

/**
 * Blackjack denoms stay even so a 3:2 blackjack payout is an integer chip amount.
 * 10 * 5/2 = 25, 50 * 5/2 = 125, and so on.
 */
export const BLACKJACK_DENOMS = [10, 50, 100, 500] as const;

export const STORAGE_KEY = "card-city-v1";
/** Previous save name. Read once so an existing wallet is not dropped. */
export const LEGACY_STORAGE_KEY = "local-leisure-v1";
/** IndexedDB database that mirrors the vault when localStorage is tight or cleared. */
export const IDB_NAME = "card-city";
export const IDB_STORE = "vault";
/** One hand or spin past this chip change gets the confetti result. */
export const BIG_SWING = 500;
