import { describe, expect, it } from "vitest";
import { editGratitude, journalEntries } from "./journal";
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
  it("edits a legacy gratitude in place while preserving its date and picture", () => {
    const other: Gratitude = { id: "other", text: "A walk", date: "2026-11-18", journal: "life" };
    const result = editGratitude([legacy, other], "old", { title: "  Mum  ", text: "  Our lovely coffee together  ", photos: [legacy.photo ?? ""], theme: 2 });
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ ...legacy, title: "Mum", text: "Our lovely coffee together", photos: [legacy.photo], photo: undefined, theme: 2 });
    expect(result[1]).toBe(other);
    expect(legacy.text).toBe("Coffee with Mum");
  });
  it("edits Beautiful life photos without changing journals or restoring removed photos", () => {
    const memory: Gratitude = { id: "life", text: "Graduation", photo: "old-photo", date: "2026-11-17", journal: "life" };
    const result = editGratitude([memory], "life", { text: "Celebrating with friends", title: "Graduation day", photos: [], theme: 3 });
    expect(result[0]).toEqual({ ...memory, text: "Celebrating with friends", title: "Graduation day", photos: [], photo: undefined, theme: 3 });
    expect(journalEntries(result, "daily")).toEqual([]);
    expect(journalEntries(result, "life")).toEqual(result);
  });
  it("does not overwrite a saved gratitude with an empty story", () => {
    const entries = [legacy];
    expect(editGratitude(entries, "old", { text: "  ", photos: [], theme: 0 })).toBe(entries);
  });
});