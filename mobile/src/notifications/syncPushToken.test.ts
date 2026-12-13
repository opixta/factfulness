import { describe, expect, it, vi } from "vitest";

import { syncPushTokenWithApi } from "@/notifications/syncPushToken";

vi.mock("@/platform/isPushSupported", () => ({
  isPushSupported: () => false,
}));

vi.mock("@/notifications/registerPush", () => ({
  registerPushNotificationsStub: vi.fn(),
}));

describe("syncPushTokenWithApi on web", () => {
  it("skips push registration but clears token when prefs off", async () => {
    const setPushTokenDev = vi.fn();
    const repo = {
      setPushTokenDev,
      setNotificationPrefs: vi.fn(),
    };
    await syncPushTokenWithApi(repo as never, { notifyVerdictChange: false });
    expect(setPushTokenDev).toHaveBeenCalledWith(null);
  });
});