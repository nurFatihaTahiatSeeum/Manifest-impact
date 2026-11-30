import { describe, expect, it } from "vitest";
import { CHECKOUT_PRICES, PRO_PASS_DAYS, normalizeCheckoutRegion } from "./pricing";

describe("ImpAct Pro pricing", () => {
  it("keeps the Bangladesh 30-day pass at ৳299", () => {
    expect(CHECKOUT_PRICES.bangladesh.amount).toBe(299);
    expect(CHECKOUT_PRICES.bangladesh.currency).toBe("BDT");
  });

  it("keeps the international 30-day pass at $9 USD", () => {
    expect(CHECKOUT_PRICES.international.amount).toBe(9);
    expect(CHECKOUT_PRICES.international.currency).toBe("USD");
  });

  it("makes the current Pro pass last 30 days", () => {
    expect(PRO_PASS_DAYS).toBe(30);
  });

  it("only accepts the two supported checkout regions", () => {
    expect(normalizeCheckoutRegion("international")).toBe("international");
    expect(normalizeCheckoutRegion("bangladesh")).toBe("bangladesh");
    expect(normalizeCheckoutRegion("somewhere-else")).toBe("bangladesh");
  });
});
