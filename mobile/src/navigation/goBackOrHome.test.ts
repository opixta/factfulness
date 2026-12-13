import { beforeEach, describe, expect, it, vi } from "vitest";

const { back, replace, canGoBack } = vi.hoisted(() => ({
  back: vi.fn(),
  replace: vi.fn(),
  canGoBack: vi.fn(),
}));

vi.mock("expo-router", () => ({
  router: {
    back,
    replace,
    canGoBack,
  },
}));

import { goBackOrHome } from "@/navigation/goBackOrHome";

describe("goBackOrHome", () => {
  beforeEach(() => {
    back.mockClear();
    replace.mockClear();
    canGoBack.mockReset();
  });

  it("calls router.back when history exists", () => {
    canGoBack.mockReturnValue(true);
    goBackOrHome("/");
    expect(back).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it("replaces with fallback when history is empty", () => {
    canGoBack.mockReturnValue(false);
    goBackOrHome("/topic/t1");
    expect(back).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith("/topic/t1");
  });

  it("defaults fallback to home", () => {
    canGoBack.mockReturnValue(false);
    goBackOrHome();
    expect(replace).toHaveBeenCalledWith("/");
  });
});