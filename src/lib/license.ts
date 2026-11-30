export const KEY_FORMAT = /^IMP-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export function normalizeLicense(key: string): string {
  return key.trim().toUpperCase();
}
