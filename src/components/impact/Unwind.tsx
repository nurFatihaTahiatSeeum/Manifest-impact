import { useEffect, useRef, useState } from "react";
import { Moon, Play, Square, Repeat, BookOpen } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type ImpactState, today } from "@/lib/impact-store";

const WIND = "Breathe slowly. Today is complete. You showed up, and that counts. Let your shoulders drop. Whatever is unfinished will wait for morning. You are safe, you are enough, and you are allowed to rest.";

export function Unwind({ s, set }: { s: ImpactState; set: (f: (s: ImpactState) => ImpactState) => void }) {
  const [text, setText] = useState(WIND);
  const [rate, setRate] = useState(0.9);
  const [loop, setLoop] = useState(false);
  const [timer, setTimer] = useState(0);
  const [playing, setPlaying] = useState(false);
  const loopRef = useRef(loop); loopRef.current = loop;
  const stopAt = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const rank = (v: SpeechSynthesisVoice) => (/en-IN/i.test(v.lang) ? 0 : /^(hi|bn|ta|te|mr|ur)|en-(PK|BD|SG|PH|MY|LK)/i.test(v.lang) ? 1 : /natural|neural|google|premium|enhanced/i.test(v.name) ? 2 : /^en/i.test(v.lang) ? 3 : 4);
    const loadV = () => { const list = speechSynthesis.getVoices().filter((v) => rank(v) < 4).sort((a, b) => rank(a) - rank(b)); setVoices(list); setVoiceName((cur) => cur || localStorage.getItem("impact-voice") || list[0]?.name || ""); };
    loadV(); speechSynthesis.addEventListener("voiceschanged", loadV);
    return () => speechSynthesis.removeEventListener("voiceschanged", loadV);
  }, []);

  const stop = () => { speechSynthesis.cancel(); setPlaying(false); clearTimeout(stopAt.current); };
  const speak = (say = text) => {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(say); u.rate = rate; u.pitch = 1.05;
    const v = voices.find((x) => x.name === voiceName); if (v) { u.voice = v; u.lang = v.lang; }
    u.onend = () => (loopRef.current ? speak(say) : setPlaying(false));
    speechSynthesis.speak(u); setPlaying(true);
    if (timer) { clearTimeout(stopAt.current); stopAt.current = setTimeout(stop, timer * 60000); }
  };
  useEffect(() => () => { if (typeof window !== "undefined") speechSynthesis?.cancel(); }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between pt-2">
        <div><p className="font-mono text-xs text-muted-foreground">night mode</p><h2 className="text-3xl font-extrabold tracking-tight">Unwind</h2></div>
        <Tap v="soft" onClick={() => set((x) => ({ ...x, forceNight: x.forceNight ? null : true }))}><Moon className="h-4 w-4" /> {s.forceNight ? "Auto" : "Night"}</Tap>
      </div>
      <Card>
        <Label>Priority review</Label>
        <p className="text-lg font-semibold">{s.priority.text || "No priority set today."}</p>
        <p className={`mt-1 text-sm ${s.priority.done ? "text-accent" : "text-muted-foreground"}`}>{s.priority.done ? "✓ You did the thing." : "Not finished — that's data, not failure."}</p>
      </Card>
      <Card>
        <Label>Evening reflection</Label>
        <textarea className={inputCls} rows={4} placeholder="What went well? What will I do differently tomorrow?"
          value={s.reflection[today()] ?? ""} onChange={(e) => set((x) => ({ ...x, reflection: { ...x.reflection, [today()]: e.target.value } }))} />
      </Card>
      <Card>
        <Label>Your story</Label>
        {(() => { const st = s.stories?.[0]; return st ? <><p className="text-lg font-semibold">{st.title}</p><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{st.text}</p><Tap className="mt-3" onClick={() => { const say = `${st.title}. ${st.text}`; setText(say); speak(say); }}><BookOpen className="h-4 w-4" /> Hear your story</Tap></> : <p className="text-sm text-muted-foreground">Write a story in Gratitude → Write your story, then hear it here.</p>; })()}
      </Card>
      <Card>
        <Label>Wind‑down reader</Label>
        {(s.stories?.length ?? 0) > 0 && <select aria-label="Play your story" className={`${inputCls} mb-2`} defaultValue="" onChange={(e) => { const st = s.stories?.find((x) => x.id === e.target.value); setText(st ? `${st.title}. ${st.text}` : WIND); }}>
          <option value="">Calm wind-down script</option>
          {s.stories?.map((st) => <option key={st.id} value={st.id}>Your story: {st.title}</option>)}
        </select>}
        <textarea className={inputCls} rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        {voices.length > 0 && <label className="mt-3 flex items-center gap-3 text-xs"><span className="text-muted-foreground">Voice</span>
          <select aria-label="Reading voice" className={`${inputCls} py-1.5`} value={voiceName} onChange={(e) => { setVoiceName(e.target.value); localStorage.setItem("impact-voice", e.target.value); }}>
            {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
          </select></label>}
        <div className="mt-3 flex items-center gap-3 text-xs">
          <span className="text-muted-foreground">Speed</span>
          <input type="range" min={0.5} max={1.5} step={0.1} value={rate} onChange={(e) => setRate(+e.target.value)} className="flex-1 accent-primary" />
          <span className="font-mono">{rate.toFixed(1)}×</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Tap onClick={playing ? stop : () => speak()}>{playing ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}{playing ? "Stop" : "Play"}</Tap>
          <Tap v={loop ? "lime" : "ghost"} onClick={() => setLoop(!loop)}><Repeat className="h-4 w-4" /> Loop</Tap>
          {[0, 5, 15, 30].map((m) => <Tap key={m} v={timer === m ? "lime" : "soft"} className="px-3 text-xs" onClick={() => setTimer(m)}>{m ? `${m}m` : "No timer"}</Tap>)}
        </div>
      </Card>
    </div>
  );
}
