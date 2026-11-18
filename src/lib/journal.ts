import type { Gratitude } from "./impact-store";

export type JournalKind = "daily" | "life";
export const journalEntries = (entries: Gratitude[], journal: JournalKind) =>
  entries.filter((entry) => (entry.journal ?? "daily") === journal);

export function editGratitude(entries: Gratitude[], id: string, draft: Pick<Gratitude, "title" | "text" | "photos" | "theme">): Gratitude[] {
  if (!draft.text.trim()) return entries;
  return entries.map((entry) => entry.id === id ? {
    ...entry,
    title: draft.title?.trim() || undefined,
    text: draft.text.trim(),
    photos: draft.photos,
    photo: undefined,
    theme: draft.theme,
  } : entry);
}

export function shrinkPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("This picture couldn't be opened. Try another one.")); };
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 900 / Math.max(image.width, image.height));
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      if (!context) { URL.revokeObjectURL(url); reject(new Error("This picture couldn't be saved.")); return; }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    image.src = url;
  });
}