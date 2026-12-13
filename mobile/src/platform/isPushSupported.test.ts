import { describe, expect, it, vi } from "vitest";

vi.mock("react-native", () => ({
  Platform: { OS: "web" },
}));

import { isPushSupported } from "@/platform/isPushSupported";

describe("isPushSupported", () => {
  it("returns false on web", () => {
    expect(isPushSupported()).toBe(false);
  });
});