export function assertAdmin(isAdmin: boolean): void {
  if (!isAdmin) throw new Error("Forbidden");
}
