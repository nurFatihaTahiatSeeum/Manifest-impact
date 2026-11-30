import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InstallSettings, PwaProvider } from "./PwaSupport";

afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe("Install lifecycle", () => {
  it("captures a browser prompt and opens it from Settings", async () => {
    render(<PwaProvider><InstallSettings /></PwaProvider>);
    const prompt = vi.fn(async () => {});
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: "accepted" }) });
    act(() => { window.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(true);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Install App" })); });
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Install App" })).not.toBeInTheDocument();
  });
  it("hides install controls after the app is installed", () => {
    render(<PwaProvider><InstallSettings /></PwaProvider>);
    act(() => { window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: "dismissed" }) })); });
    expect(screen.getByRole("button", { name: "Install App" })).toBeInTheDocument();
    act(() => { window.dispatchEvent(new Event("appinstalled")); });
    expect(screen.queryByRole("button", { name: "Install App" })).not.toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "Install ImpAct" })).not.toBeInTheDocument();
  });
  it("keeps the Settings action available when the banner is dismissed", () => {
    render(<PwaProvider><InstallSettings /></PwaProvider>);
    act(() => { window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: "dismissed" }) })); });
    fireEvent.click(screen.getByRole("button", { name: "Dismiss install banner" }));
    expect(localStorage.getItem("impact-install-dismissed")).toBe("1");
    expect(screen.getByRole("button", { name: "Install App" })).toBeInTheDocument();
  });
  it("does not offer installation when already standalone", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ matches: query === "(display-mode: standalone)", media: query, onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() }));
    render(<PwaProvider><InstallSettings /></PwaProvider>);
    act(() => { window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: "dismissed" }) })); });
    expect(screen.queryByRole("button", { name: "Install App" })).not.toBeInTheDocument();
  });
});