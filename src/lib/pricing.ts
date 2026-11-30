export const PRO_PASS_DAYS = 30;

export const CHECKOUT_PRICES = {
  bangladesh: {
    amount: 299,
    currency: "BDT",
    display: "৳299",
    daily: "About ৳10 a day",
    paymentLabel: "bKash / Nagad",
  },
  international: {
    amount: 9,
    currency: "USD",
    display: "$9",
    daily: "Just $0.30 a day",
    paymentLabel: "Card",
  },
} as const;

export type CheckoutRegion = keyof typeof CHECKOUT_PRICES;

export function normalizeCheckoutRegion(value: string): CheckoutRegion {
  return value === "international" ? "international" : "bangladesh";
}

export const PRO_FEATURES = [
  "30-day distraction radar analytics",
  "Custom sleep scripts and unwind reading",
  "Cross-device cloud sync",
  "Your routines, goals and journals on every device",
] as const;
