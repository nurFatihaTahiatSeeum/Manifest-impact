import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ImagePlus, Plus, Trash2, X, Heart } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type Gratitude, type ImpactState, today, uid } from "@/lib/impact-store";

type Set = (f: (s: ImpactState) => ImpactState) => void;

// Template looks, inspired by printable gratitude cards.
const THEMES = [
  { name: "Sunrise", card: "bg-ember text-primary-foreground", tag: "bg-background/20" },
  { name: "Meadow", card: "bg-accent text-accent-foreground", tag: "bg-background/15" },
  { name: "Ink", card: "bg-secondary text-foreground border border-border", tag: "bg-primary/20 text-primary" },
  { name: "Coral", card: "bg-coral text-primary-foreground", tag: "bg-background/20" },
];

const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

function shrink(f: File): Promise<string> {
  return new Promise((res) => {
    const img = new Image(); const url = URL.createObjectURL(f);
    img.onload = () => {
      const cv = document.createElement("canvas"); const sc = Math.min(1, 900 / Math.max(img.width, img.height));
      cv.width = img.width * sc; cv.height = img.height * sc;
      cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url); res(cv.toDataURL("image/jpeg", 0.72));
    };
    img.src = url;
  });
}

const pics = (g: Gratitude) => g.photos ?? (g.photo ? [g.photo] : []);

function Entry({ g, onOpen }: { g: Gratitude; onOpen: () => void }) {
  const th = THEMES[(g.theme ?? 0) % THEMES.length]!;
  const p = pics(g);
  return (
    <motion.button layout onClick={onOpen} whileTap={{ scale: 0.97 }} className={`relative w-full overflow-hidden rounded-3xl text-left shadow-glow ${th.card}`}>
      {p[0] && <img src={p[0]} alt="" className="h-44 w-full object-cover" />}
      <div className="p-5">
        <div className="flex items-center justify-between">
          <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest ${th.tag}`}>{fmt(g.date)}</span>
          {p.length > 1 && <span className="font-mono text-[10px] opacity-80">+{p.length - 1} photos</span>}
        </div>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.25em] opacity-70">Today I'm grateful for</p>
        <h3 className="mt-1 text-xl font-extrabold leading-tight">{g.title || g.text.slice(0, 48)}</h3>
        {g.title && <p className="mt-2 line-clamp-2 text-sm opacity-85">{g.text}</p>}
        <p className="mt-3 text-xs font-semibold opacity-80">Read more →</p>
      </div>
      <Heart className="absolute right-4 top-4 h-5 w-5 opacity-60" />
    </motion.button>
  );
}

export function GratitudeJournal({ s, set }: { s: ImpactState; set: Set }) {
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState(""); const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]); const [theme, setTheme] = useState(0);
  const [open, setOpen] = useState<Gratitude | null>(null);

  const add = async (files: FileList | null) => {
    if (!files) return;
    const out = await Promise.all(Array.from(files).slice(0, 6).map(shrink));
    setPhotos((p) => [...p, ...out].slice(0, 6));
  };
  const save = () => {
    if (!text.trim()) return;
    set((x) => ({ ...x, gratitude: [{ id: uid(), title: title.trim() || undefined, text: text.trim(), photos, theme, date: today() }, ...x.gratitude] }));
    setTitle(""); setText(""); setPhotos([]); setWriting(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between pt-4">
        <div><p className="font-mono text-xs text-muted-foreground">Gratitude journal</p><h3 className="text-2xl font-extrabold tracking-tight">Little wins</h3></div>
        <Tap onClick={() => setWriting(!writing)}><Plus className="h-4 w-4" /> Entry</Tap>
      </div>

      {writing && (
        <Card className="space-y-3">
          <input className={inputCls} placeholder="Title (e.g. Coffee with Mum)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className={inputCls} rows={5} placeholder="What happened? Why are you grateful for it?" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <div key={i} className="relative">
                <img src={p} alt="" className="h-16 w-16 rounded-xl object-cover" />
                <button aria-label="remove photo" onClick={() => setPhotos(photos.filter((_, j) => j !== i))} className="absolute -right-1 -top-1 rounded-full bg-background p-0.5"><X className="h-3 w-3" /></button>
              </div>
            ))}
            {photos.length < 6 && (
              <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-xl border border-dashed border-border bg-secondary/60">
                <ImagePlus className="h-5 w-5 text-muted-foreground" />
                <input type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
              </label>
            )}
          </div>
          <Label>Card style</Label>
          <div className="flex gap-2">
            {THEMES.map((t, i) => (
              <button key={t.name} onClick={() => setTheme(i)} className={`flex-1 rounded-xl py-2 text-xs font-semibold ${t.card} ${theme === i ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : "opacity-70"}`}>{t.name}</button>
            ))}
          </div>
          <Tap className="w-full" disabled={!text.trim()} onClick={save}>Save to journal</Tap>
        </Card>
      )}

      <div className="space-y-4">
        {s.gratitude.map((g) => <Entry key={g.id} g={g} onOpen={() => setOpen(g)} />)}
        {!s.gratitude.length && !writing && <Card><p className="text-sm text-muted-foreground">Your journal is empty. Write about one good thing from today — add a photo to make it a memory.</p></Card>}
      </div>

      <AnimatePresence>
        {open && (() => {
          const th = THEMES[(open.theme ?? 0) % THEMES.length]!; const p = pics(open);
          return (
            <motion.div className="fixed inset-0 z-50 overflow-y-auto bg-background/80 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)}>
              <motion.article onClick={(e) => e.stopPropagation()} initial={{ y: 40, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, opacity: 0 }}
                className={`mx-auto my-8 max-w-md overflow-hidden rounded-3xl ${th.card}`}>
                {p[0] && <img src={p[0]} alt="" className="max-h-80 w-full object-cover" />}
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest ${th.tag}`}>{fmt(open.date)}</span>
                    <button aria-label="close" onClick={() => setOpen(null)}><X className="h-5 w-5" /></button>
                  </div>
                  <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.25em] opacity-70">Today I'm grateful for</p>
                  <h2 className="mt-1 text-3xl font-extrabold leading-tight">{open.title || "A good moment"}</h2>
                  <p className="mt-4 whitespace-pre-wrap leading-relaxed opacity-90">{open.text}</p>
                  {p.length > 1 && <div className="mt-5 grid grid-cols-2 gap-2">{p.slice(1).map((x, i) => <img key={i} src={x} alt="" className="aspect-square w-full rounded-2xl object-cover" />)}</div>}
                  <button onClick={() => { set((x) => ({ ...x, gratitude: x.gratitude.filter((y) => y.id !== open.id) })); setOpen(null); }} className="mt-6 flex items-center gap-1 text-xs opacity-70"><Trash2 className="h-3.5 w-3.5" /> Delete entry</button>
                </div>
              </motion.article>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
