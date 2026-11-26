import { describe, expect, it } from "vitest";
import { resolveDarkTheme } from "./theme";

describe("appearance preference", () => {
  it("defaults to light during daytime", () => {
    expect(resolveDarkTheme(null, 5)).toBe(false);
    expect(resolveDarkTheme(null, 12)).toBe(false);
    expect(resolveDarkTheme(null, 18)).toBe(false);
  });
  it("defaults to dark during evenings and overnight", () => {
    expect(resolveDarkTheme(null, 19)).toBe(true);
    expect(resolveDarkTheme(null, 23)).toBe(true);
    expect(resolveDarkTheme(null, 4)).toBe(true);
  });
  it("keeps the user's light or dark choice regardless of time", () => {
    expect(resolveDarkTheme(false, 22)).toBe(false);
    expect(resolveDarkTheme(true, 12)).toBe(true);
  });
});