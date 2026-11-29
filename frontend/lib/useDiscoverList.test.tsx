import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { SWRConfig, useSWRConfig } from "swr";
import type { DiscoverItem, DiscoverList } from "@/lib/api/discover-types";

const apiFetch = vi.fn();
vi.mock("@/lib/api/client", () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args), ApiError: class extends Error {} }));

import { EXIT_MS, useDiscoverList } from "./useDiscoverList";

const ADDED = { ticker: "KSTR", name: "Kestrel Systems", asset_type: "STOCK" } as DiscoverItem;
const EMPTY: DiscoverList = { items: [], missing: [] };

afterEach(() => vi.useRealTimers());

describe("useDiscoverList card motion", () => {
  it("still takes away a card removed while the list read after adding it is on its way", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let release: (list: DiscoverList) => void = () => {};
    let reads = 0;
    apiFetch.mockImplementation((_path: string, init?: RequestInit) => {
      if (init?.method) return Promise.resolve({ id: 1 });
      reads += 1;
      return reads === 1 ? Promise.resolve(EMPTY) : new Promise<DiscoverList>((resolve) => (release = resolve));
    });
    const { result } = renderHook(() => ({ list: useDiscoverList(), mutate: useSWRConfig().mutate }), {
      wrapper: ({ children }) => <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>{children}</SWRConfig>,
    });
    await waitFor(() => expect(result.current.list.loading).toBe(false));

    let adding: Promise<boolean> | undefined;
    act(() => void (adding = result.current.list.add({ symbol: "KSTR", name: "Kestrel Systems", type: "STOCK", exchange: "NYSE" })));
    await waitFor(() => expect(reads).toBe(2));
    // The card reaches the shared list another way, and is removed before the read answers.
    await act(async () => void (await result.current.mutate("/discover", { items: [ADDED], missing: [] }, { revalidate: false })));
    act(() => result.current.list.remove(ADDED));
    await act(async () => {
      release({ items: [ADDED], missing: [] });
      await adding;
    });
    await act(async () => void vi.advanceTimersByTime(EXIT_MS + 2000));

    expect(result.current.list.items).toEqual([]);
  });
});
