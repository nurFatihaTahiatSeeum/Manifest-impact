export type SavedAudio = { name: string; blob: Blob };

function openAudioStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("impact-unwind-audio", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("tracks");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Audio storage is unavailable."));
  });
}

export async function readAudio(): Promise<SavedAudio | undefined> {
  const db = await openAudioStore();
  try {
    return await new Promise<SavedAudio | undefined>((resolve, reject) => {
      const request = db.transaction("tracks").objectStore("tracks").get("current");
      request.onsuccess = () => resolve(request.result as SavedAudio | undefined);
      request.onerror = () => reject(new Error("Couldn't load your audio."));
    });
  } finally { db.close(); }
}

export async function saveAudio(audio: SavedAudio | null): Promise<void> {
  const db = await openAudioStore();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("tracks", "readwrite");
      const store = transaction.objectStore("tracks");
      if (audio) store.put(audio, "current"); else store.delete("current");
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(new Error("Couldn't save audio. Your device may be out of space."));
      transaction.onabort = () => reject(new Error("Audio wasn't saved."));
    });
  } finally { db.close(); }
}