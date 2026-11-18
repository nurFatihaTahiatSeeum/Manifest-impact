import { describe, expect, it } from "vitest";
import { journalEntries } from "./journal";
import type { Gratitude } from "./impact-store";

describe("Gratitude preservation", () => {
  const legacy: Gratitude = { id: "old", text: "Coffee with Mum", photo: "data:image/jpeg;base64,old", date: "2026-11-17" };
  it("keeps previously saved text and photos in daily gratitudes", () => {
    expect(journalEntries([legacy], "daily")).toEqual([legacy]);
    expect(journalEntries([legacy], "daily")[0]?.photo).toBe("data:image/jpeg;base64,old");
  });
  it("keeps Beautiful life separate without removing existing entries", () => {
    const memory: Gratitude = { id: "life", text: "Graduation day", photos: ["photo"], date: "2026-11-18", journal: "life" };
    const entries = [legacy, memory];
    expect(journalEntries(entries, "daily")).toEqual([legacy]);
    expect(journalEntries(entries, "life")).toEqual([memory]);
    expect(entries).toEqual([legacy, memory]);
  });
});