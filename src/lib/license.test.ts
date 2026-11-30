import { describe, expect, it } from "vitest";
import { KEY_FORMAT, normalizeLicense } from "./license";
import { assertAdmin } from "./license-admin";
import { estimate } from "./food";

describe("Pro license", () => {
  it("normalizes a valid license for server validation", () => {
    const code = normalizeLicense(" imp-demo-2026 ");
    expect(code).toBe("IMP-DEMO-2026");
    expect(KEY_FORMAT.test(code)).toBe(true);
  });
  it("rejects keys not shaped IMP-XXXX-YYYY", () => expect(KEY_FORMAT.test("IMP-12-34")).toBe(false));
});
describe("license administration permission", () => {
  it("allows an administrator", () => expect(() => assertAdmin(true)).not.toThrow());
  it("rejects a non-administrator", () => expect(() => assertAdmin(false)).toThrow("Forbidden"));
});
describe("food estimate", () => {
  it("scales biryani by quantity", () => expect(estimate("2 biryani")?.kcal).toBe(1000));
});
