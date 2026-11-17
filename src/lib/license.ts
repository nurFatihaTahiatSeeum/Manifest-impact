// SHA-256 hashes of valid ImpAct Pro keys (demo key: IMP-DEMO-2026).
const VALID = new Set(["da75d757736a2e952c68f38674c8cd6094c741c987cf32803b715414c4fe2329"]);
export const KEY_FORMAT = /^IMP-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function verifyLicense(key: string): Promise<"format" | "invalid" | "ok"> {
  const k = key.trim().toUpperCase();
  if (!KEY_FORMAT.test(k)) return "format";
  return VALID.has(await sha256(k)) ? "ok" : "invalid";
}
