import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ImagePlus, Plus, Trash2, X, Heart, Pencil } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type Gratitude, type ImpactState, today, uid } from "@/lib/impact-store";
import { editGratitude, journalEntries, shrinkPhoto, type JournalKind } from "@/lib/journal";

type Set = (f: (s: ImpactState) => ImpactState) => void;

// Template looks, inspired by printable gratitude cards.
const THEMES = [
  { name: "Sunrise", card: "bg-ember text-primary-foreground", tag: "bg-background/20" },
  { name: "Meadow", card: "bg-accent text-accent-foreground", tag: "bg-background/15" },
  { name: "Ink", card: "bg-secondary text-foreground border border-border", tag: "bg-primary/20 text-primary" },
  { name: "Coral", card: "bg-coral text-primary-foreground", tag: "bg-background/20" },
];

const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

const pics = (g: Gratitude) => g.photos ?? (g.photo ? [g.photo] : []);
const themeFor = (index = 0) => THEMES[index % THEMES.length] ?? THEMES[0];

function Entry({ g, onOpen }: { g: Gratitude; onOpen: () => void }) {
  const th = themeFor(g.theme);
  const p = pics(g);
  return (
    <Tap v="soft" onClick={onOpen} className={`relative block w-full overflow-hidden rounded-3xl p-0 text-left shadow-glow ${th?.card}`}>
      {p[0] && <img src={p[0]} alt="" className="h-44 w-full object-cover" />}
      <div className="p-5">
        <div className="flex items-center justify-between">
          <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest ${th?.tag}`}>{fmt(g.date)}</span>
          {p.length > 1 && <span className="font-mono text-[10px] opacity-80">+{p.length - 1} photos</span>}
        </div>
        <p className="mt-3 font-mono text-[10px] uppercase opacity-70">{g.journal === "life" ? "A life worth remembering" : "Today I'm grateful for"}</p>
        <h3 className="mt-1 break-words text-xl font-extrabold leading-tight">{g.title || g.text.slice(0, 48)}</h3>
        {g.title && <p className="mt-2 line-clamp-2 text-sm opacity-85">{g.text}</p>}
        <p className="mt-3 text-xs font-semibold opacity-80">Read more →</p>
      </div>
      <Heart className="absolute right-4 top-4 h-5 w-5 opacity-60" />
    </Tap>
  );
}

export function GratitudeJournal({ s, set, journal = "daily" }: { s: ImpactState; set: Set; journal?: JournalKind }) {
  const [writing, setWriting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState(""); const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]); const [theme, setTheme] = useState(0);
  const [open, setOpen] = useState<Gratitude | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const entries = journalEntries(s.gratitude, journal);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const add = async (files: FileList | null) => {
    if (!files) return;
    setUploading(true); setError("");
    try {
      const out = await Promise.all(Array.from(files).slice(0, 6).map(shrinkPhoto));
      setPhotos((p) => [...p, ...out].slice(0, 6));
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't add that picture."); }
    finally { setUploading(false); }
  };
  const resetDraft = () => {
    setTitle(""); setText(""); setPhotos([]); setTheme(0); setError(""); setEditingId(null); setWriting(false);
  };
  const edit = (entry: Gratitude) => {
    setEditingId(entry.id); setTitle(entry.title ?? ""); setText(entry.text);
    setPhotos(pics(entry)); setTheme(entry.theme ?? 0); setError(""); setOpen(null); setWriting(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const save = () => {
    if (!text.trim()) return;
    const draft = { title: title.trim() || undefined, text: text.trim(), photos, theme };
    set((x) => ({ ...x, gratitude: editingId
      ? editGratitude(x.gratitude, editingId, draft)
      : [{ ...draft, id: uid(), date: today(), journal }, ...x.gratitude] }));
    resetDraft();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between pt-4">
        <div><p className="font-mono text-xs text-muted-foreground">{entries.length} {entries.length === 1 ? "memory" : "memories"}</p><h3 className="text-2xl font-extrabold">{journal === "daily" ? "Little wins" : "Beautiful life"}</h3></div>
        <Tap disabled={uploading} onClick={() => { resetDraft(); if (!writing) setWriting(true); }}>{writing ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{writing ? "Cancel" : "Entry"}</Tap>
      </div>

      {writing && (
        <Card className="space-y-3">
          {editingId && <h4 className="font-semibold">Edit memory</h4>}
          <input aria-label="Entry title" className={inputCls} placeholder="Title (e.g. Coffee with Mum)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea aria-label="Entry story" className={inputCls} rows={5} placeholder="What happened? Why are you grateful for it?" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <div key={i} className="relative">
                <img src={p} alt="" className="h-16 w-16 rounded-xl object-cover" />
                <Tap v="soft" aria-label="remove photo" onClick={() => setPhotos(photos.filter((_, j) => j !== i))} className="absolute -right-1 -top-1 rounded-full bg-background p-0.5"><X className="h-3 w-3" /></Tap>
              </div>
            ))}
            {photos.length < 6 && (
              <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-xl border border-dashed border-border bg-secondary/60">
                <ImagePlus className="h-5 w-5 text-muted-foreground" />
                <input aria-label="Add gratitude pictures" type="file" accept="image/*" multiple hidden disabled={uploading} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
              </label>
            )}
          </div>
          <Label>Card style</Label>
          <div className="flex gap-2">
            {THEMES.map((t, i) => (
              <Tap v="soft" key={t.name} aria-pressed={theme === i} onClick={() => setTheme(i)} className={`flex-1 rounded-xl px-1 py-2 text-xs font-semibold ${t.card} ${theme === i ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : "opacity-70"}`}>{t.name}</Tap>
            ))}
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Tap className="w-full" disabled={!text.trim() || uploading} onClick={save}>{uploading ? "Adding pictures…" : editingId ? "Save changes" : "Save to journal"}</Tap>
        </Card>
      )}

      <div className="journal-grid grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {entries.map((g) => <Entry key={g.id} g={g} onOpen={() => setOpen(g)} />)}
        {!entries.length && !writing && <p className="py-12 text-center text-sm text-muted-foreground">{journal === "daily" ? "One small good thing is enough." : "The people, places and moments you treasure."}</p>}
      </div>

      <AnimatePresence>
        {open && (() => {
          const th = themeFor(open.theme); const p = pics(open);
          return (
            <motion.div className="fixed inset-0 z-50 overflow-y-auto bg-background/80 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)}>
              <motion.article role="dialog" aria-modal="true" aria-label={open.title || "Gratitude memory"} onClick={(e) => e.stopPropagation()} initial={{ y: 40, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, opacity: 0 }}
                className={`mx-auto my-8 max-w-md overflow-hidden rounded-3xl ${th?.card}`}>
                {p[0] && <img src={p[0]} alt="" className="max-h-80 w-full object-cover" />}
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest ${th?.tag}`}>{fmt(open.date)}</span>
                    <Tap v="ghost" aria-label="close" onClick={() => setOpen(null)} className="p-2"><X className="h-5 w-5" /></Tap>
                  </div>
                  <p className="mt-4 font-mono text-[10px] uppercase opacity-70">{open.journal === "life" ? "A life worth remembering" : "Today I'm grateful for"}</p>
                  <h2 className="mt-1 break-words text-3xl font-extrabold leading-tight">{open.title || "A good moment"}</h2>
                  <p className="mt-4 whitespace-pre-wrap break-words leading-relaxed opacity-90">{open.text}</p>
                  {p.length > 1 && <div className="mt-5 grid grid-cols-2 gap-2">{p.slice(1).map((x, i) => <img key={i} src={x} alt="" className="aspect-square w-full rounded-2xl object-cover" />)}</div>}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
                    <Tap v="soft" disabled={uploading} onClick={() => edit(open)}><Pencil className="h-4 w-4" /> Edit entry</Tap>
                    <Tap v="ghost" onClick={() => { if (!window.confirm("Delete this memory?")) return; set((x) => ({ ...x, gratitude: x.gratitude.filter((y) => y.id !== open.id) })); setOpen(null); }} className="text-xs opacity-70"><Trash2 className="h-3.5 w-3.5" /> Delete entry</Tap>
                  </div>
                </div>
              </motion.article>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}

function StoryJournal({ s, set }: { s: ImpactState; set: Set }) {
  const [title, setTitle] = useState(""); const [text, setText] = useState(""); const [editId, setEditId] = useState<string | null>(null);
  const stories = s.stories ?? [];
  const save = () => {
    if (!text.trim()) return;
    const draft = { title: title.trim() || "My story", text: text.trim() };
    set((x) => ({ ...x, stories: editId ? (x.stories ?? []).map((st) => st.id === editId ? { ...st, ...draft } : st) : [{ id: uid(), date: today(), ...draft }, ...(x.stories ?? [])] }));
    setTitle(""); setText(""); setEditId(null);
  };
  return <div className="space-y-4">
    <Card className="space-y-3">
      <h3 className="text-2xl font-extrabold">{editId ? "Edit your story" : "Write your story"}</h3>
      <p className="text-sm text-muted-foreground">Write it once — listen to it in Unwind tonight.</p>
      <input aria-label="Story title" className={inputCls} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea aria-label="Story text" className={inputCls} rows={8} placeholder="Once upon a time, I decided…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex gap-2"><Tap className="flex-1" disabled={!text.trim()} onClick={save}>{editId ? "Save changes" : "Save story"}</Tap>{editId && <Tap v="ghost" onClick={() => { setEditId(null); setTitle(""); setText(""); }}>Cancel</Tap>}</div>
    </Card>
    <div className="journal-grid grid items-start gap-4 lg:grid-cols-2">
      {stories.map((st) => <Card key={st.id}>
        <p className="font-mono text-[11px] text-muted-foreground">{st.date}</p>
        <h4 className="mt-1 text-lg font-bold">{st.title}</h4>
        <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm text-muted-foreground">{st.text}</p>
        <div className="mt-3 flex gap-2"><Tap v="soft" className="text-xs" onClick={() => { setEditId(st.id); setTitle(st.title); setText(st.text); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil className="h-3.5 w-3.5" /> Edit</Tap><Tap v="ghost" className="text-xs" onClick={() => set((x) => ({ ...x, stories: (x.stories ?? []).filter((y) => y.id !== st.id) }))}>Delete</Tap></div>
      </Card>)}
    </div>
  </div>;
}

export function GratitudeSpace({ s, set }: { s: ImpactState; set: Set }) {
  const [journal, setJournal] = useState<JournalKind | "story">("daily");
  return <div className="space-y-4">
    <header className="pt-2"><p className="font-mono text-xs text-muted-foreground">The good in your everyday</p><h2 className="mt-1 text-3xl font-extrabold">Gratitude</h2></header>
    <div role="tablist" aria-label="Gratitude journals" className="flex gap-1 rounded-full border border-border bg-secondary/50 p-1">
      {([ ["daily", "Daily gratitudes"], ["life", "Beautiful life"], ["story", "Write your story"] ] as const).map(([id, label]) => <Tap key={id} role="tab" aria-selected={journal === id} v={journal === id ? "lime" : "soft"} className="flex-1 px-2 text-xs" onClick={() => setJournal(id)}>{label}</Tap>)}
    </div>
    <div role="tabpanel">{journal === "story" ? <StoryJournal s={s} set={set} /> : <GratitudeJournal key={journal} s={s} set={set} journal={journal} />}</div>
  </div>;
}
