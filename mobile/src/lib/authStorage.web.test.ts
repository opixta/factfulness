import { beforeEach, describe, expect, it, vi } from "vitest";

import { authStorage } from "@/lib/authStorage.web";

const store = new Map<string, string>();

describe("authStorage (web)", () => {
  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    });
  });

  it("persists supabase session keys", async () => {
    await authStorage.setItem("sb-test", "session-json");
    expect(await authStorage.getItem("sb-test")).toBe("session-json");
    await authStorage.removeItem("sb-test");
    expect(await authStorage.getItem("sb-test")).toBeNull();
  });
});