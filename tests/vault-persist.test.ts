import { describe, expect, it } from "vitest";
import { STORAGE_KEY } from "@config/table";
import { deserializeVault, emptyVault, loadVaultAsync, persistVault, serializeVault } from "@/lib/vault";
import { memoryVaultIdb } from "@/lib/vaultIdb";

function memoryStorage(seed: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(seed));
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key) {
      map.delete(key);
    },
    setItem(key, value) {
      map.set(key, value);
    },
  } as Storage;
}

describe("vault localStorage + IndexedDB persistence", () => {
  it("mirrors saves into IndexedDB while localStorage works", async () => {
    const storage = memoryStorage();
    const idb = memoryVaultIdb();
    const vault = { ...emptyVault(), chips: 777 };
    const result = await persistVault(storage, vault, idb);
    expect(result).toEqual({ localStorage: true, indexedDB: true });
    expect(storage.getItem(STORAGE_KEY)).toBe(serializeVault(vault));
    expect(await idb.get(STORAGE_KEY)).toBe(serializeVault(vault));
  });

  it("falls back to IndexedDB when localStorage is empty", async () => {
    const storage = memoryStorage();
    const idb = memoryVaultIdb({ [STORAGE_KEY]: serializeVault({ ...emptyVault(), chips: 424 }) });
    const loaded = await loadVaultAsync(storage, idb);
    expect(loaded.chips).toBe(424);
  });

  it("drops removed Bonanza history and vault fields from older saves", () => {
    const legacy = {
      version: 1 as const,
      chips: 880,
      history: [
        {
          id: "h1",
          game: "blackjack",
          result: "win" as const,
          detail: "Blackjack",
          profit: 15,
          at: 1,
        },
        {
          id: "h2",
          game: "bonanza",
          result: "loss" as const,
          detail: "Kitty",
          profit: -40,
          at: 2,
        },
      ],
      button: 0 as const,
      bonanzaDealer: 2,
      bonanzaPlayers: 6,
      blackjack: null,
      poker: null,
      bonanza: { phase: "claims", paid: false },
      notice: null,
    };
    const loaded = deserializeVault(JSON.stringify(legacy));
    expect(loaded.chips).toBe(880);
    expect(loaded.history).toHaveLength(1);
    expect(loaded.history[0]?.game).toBe("blackjack");
    expect(loaded).not.toHaveProperty("bonanza");
    expect(loaded).not.toHaveProperty("bonanzaPlayers");
    expect(loaded).not.toHaveProperty("bonanzaDealer");
  });

  it("still saves to IndexedDB when localStorage throws a quota error", async () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("QuotaExceededError");
      },
      removeItem: () => undefined,
    } as Pick<Storage, "getItem" | "setItem" | "removeItem">;
    const idb = memoryVaultIdb();
    const vault = { ...emptyVault(), chips: 333 };
    const result = await persistVault(storage, vault, idb);
    expect(result.localStorage).toBe(false);
    expect(result.indexedDB).toBe(true);
    const loaded = await loadVaultAsync(memoryStorage(), idb);
    expect(loaded.chips).toBe(333);
  });
});
