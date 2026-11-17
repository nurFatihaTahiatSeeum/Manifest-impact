import { describe, expect, it } from "vitest";
import { verifyLicense } from "./license";
import { estimate } from "./food";

describe("Pro license", () => {
  it("rejects keys not shaped IMP-XXXX-YYYY", async () => expect(await verifyLicense("IMP-12-34")).toBe("format"));
  it("rejects well-formed keys whose hash is unknown", async () => expect(await verifyLicense("IMP-AAAA-BBBB")).toBe("invalid"));
  it("accepts the demo key", async () => expect(await verifyLicense("imp-demo-2026")).toBe("ok"));
});
describe("food estimate", () => {
  it("scales biryani by quantity", () => expect(estimate("2 biryani")?.kcal).toBe(1000));
});
