import { describe, expect, it, vi } from "vitest";
import { setupServiceWorker, shouldRefuseServiceWorker } from "./pwa";

const published = { production: true, framed: false, hostname: "manifest-impact.lovable.app", search: "" };

describe("Offline registration safety", () => {
  it("allows the published app and custom domains", () => {
    expect(shouldRefuseServiceWorker(published)).toBe(false);
    expect(shouldRefuseServiceWorker({ ...published, hostname: "preview-v2--shop.example.com" })).toBe(false);
  });
  it.each(["id-preview--d4b7b181-395c-4e50-b538-49aa6fdcde3e.lovable.app", "preview-v2--app.gpt-eng.com", "project--app-dev.gptengineer.run", "beta.lovable.dev", "workspace.lovableproject-dev.com"])("refuses preview host %s", (hostname) => {
    expect(shouldRefuseServiceWorker({ ...published, hostname })).toBe(true);
  });
  it("refuses dev, iframes and the offline kill switch", () => {
    expect(shouldRefuseServiceWorker({ ...published, production: false })).toBe(true);
    expect(shouldRefuseServiceWorker({ ...published, framed: true })).toBe(true);
    expect(shouldRefuseServiceWorker({ ...published, search: "?sw=off" })).toBe(true);
  });
  it("unregisters stale app workers in dev without removing messaging workers", async () => {
    const unregisterApp = vi.fn();
    const unregisterMessaging = vi.fn();
    const register = vi.fn();
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: {
      getRegistrations: async () => [
        { active: { scriptURL: "https://localhost/sw.js" }, unregister: unregisterApp },
        { active: { scriptURL: "https://localhost/firebase-messaging-sw.js" }, unregister: unregisterMessaging },
      ], register,
    } });
    try {
      await setupServiceWorker();
      expect(unregisterApp).toHaveBeenCalledOnce();
      expect(unregisterMessaging).not.toHaveBeenCalled();
      expect(register).not.toHaveBeenCalled();
    } finally { Reflect.deleteProperty(navigator, "serviceWorker"); }
  });
});