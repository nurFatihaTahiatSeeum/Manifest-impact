import { useEffect, useRef, useState } from "react";
import { Music2, Repeat, Trash2, Upload } from "lucide-react";
import { Card, Label, Tap } from "./ui";
import { readAudio, saveAudio } from "@/lib/unwind-audio";

export function UnwindAudio() {
  const [track, setTrack] = useState<{ name: string; url: string } | null>(null);
  const [loop, setLoop] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const objectUrl = useRef("");
  const player = useRef<HTMLAudioElement>(null);
  const replace = (name: string, blob: Blob) => {
    player.current?.pause();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(blob);
    setTrack({ name, url: objectUrl.current });
  };
  useEffect(() => {
    let active = true;
    readAudio().then((saved) => {
      if (active && saved) {
        objectUrl.current = URL.createObjectURL(saved.blob);
        setTrack({ name: saved.name, url: objectUrl.current });
      }
    }).catch(() => { if (active) setError("Saved audio couldn't be loaded on this device."); });
    return () => { active = false; if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); };
  }, []);
  return <Card className="space-y-3">
    <Label>Your unwind audio</Label>
    <div className="flex items-center gap-3"><Music2 className="h-5 w-5 shrink-0 text-accent" /><p className="min-w-0 flex-1 break-words font-semibold">{track?.name || "A sound that feels like home"}</p></div>
    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-secondary px-4 py-2.5 text-sm font-semibold"><Upload className="h-4 w-4" />{busy ? "Saving…" : track ? "Replace audio" : "Add audio"}
      <input aria-label="Add unwind audio" type="file" accept="audio/*" hidden disabled={busy} onChange={async (event) => {
        const file = event.target.files?.[0]; event.target.value = "";
        if (!file) return;
        if (!file.type.startsWith("audio/")) { setError("Choose an audio file."); return; }
        setBusy(true); setError("");
        try { await saveAudio({ name: file.name, blob: file }); replace(file.name, file); }
        catch (error) { setError(error instanceof Error ? error.message : "Couldn't save this audio."); }
        finally { setBusy(false); }
      }} />
    </label>
    {track && <>
      <audio ref={player} aria-label="Your unwind audio player" src={track.url} controls loop={loop} preload="metadata" className="w-full" onError={() => setError("This audio format can't be played by your browser. Try MP3 or WAV.")} />
      <div className="flex gap-2"><Tap v={loop ? "lime" : "soft"} aria-pressed={loop} onClick={() => setLoop(!loop)}><Repeat className="h-4 w-4" /> Loop</Tap><Tap v="ghost" disabled={busy} onClick={async () => {
        try { await saveAudio(null); player.current?.pause(); URL.revokeObjectURL(objectUrl.current); objectUrl.current = ""; setTrack(null); setError(""); }
        catch { setError("Couldn't remove this audio."); }
      }}><Trash2 className="h-4 w-4" /> Remove</Tap></div>
      <p className="text-xs text-muted-foreground">Saved on this device · available offline</p>
    </>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </Card>;
}