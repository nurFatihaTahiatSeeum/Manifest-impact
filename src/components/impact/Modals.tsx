import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Crown, Download, Upload, Check } from "lucide-react";
import { Label, Tap, inputCls } from "./ui";
import { type ImpactState, setImpact } from "@/lib/impact-store";
import { verifyLicense } from "@/lib/license";

function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div onClick={(e) => e.stopPropagation()} initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="relative w-full max-w-md rounded-t-3xl border border-border bg-popover p-6 sm:rounded-3xl">
            <button aria-label="close" onClick={onClose} className="absolute right-4 top-4 text-muted-foreground"><X className="h-5 w-5" /></button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ProModal({ open, onClose, s }: { open: boolean; onClose: () => void; s: ImpactState }) {
  const [key, setKey] = useState(""); const [msg, setMsg] = useState("");
  const submit = async () => {
    const r = await verifyLicense(key);
    if (r === "format") return setMsg("Keys look like IMP-XXXX-YYYY.");
    if (r === "invalid") return setMsg("That key isn't valid.");
    setImpact((x) => ({ ...x, pro: true })); setMsg("");
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ember shadow-glow"><Crown className="h-7 w-7 text-primary-foreground" /></div>
      <h3 className="text-center text-2xl font-extrabold">ImpAct <span className="text-ember">Pro</span></h3>
      {s.pro ? <p className="mt-4 text-center font-semibold text-accent">✓ Pro unlocked. Thank you!</p> : (
        <>
          <ul className="my-5 space-y-2 text-sm">
            {["30‑day trend insights", "Unlimited 90‑day goals", "Priority wind‑down voices", "Support an indie maker"].map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 text-accent" />{f}</li>)}
          </ul>
          <input className={`${inputCls} font-mono uppercase`} placeholder="IMP-XXXX-YYYY" value={key} onChange={(e) => setKey(e.target.value)} />
          {msg && <p className="mt-2 text-xs text-coral">{msg}</p>}
          <Tap className="mt-3 w-full" onClick={submit}>Activate license</Tap>
          <p className="mt-3 text-center text-xs text-muted-foreground">Try the demo key IMP-DEMO-2026</p>
        </>
      )}
    </Sheet>
  );
}

export function SettingsDrawer({ open, onClose, s, onPro }: { open: boolean; onClose: () => void; s: ImpactState; onPro: () => void }) {
  const [msg, setMsg] = useState("");
  const backup = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: "application/json" })); a.download = `impact-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); };
  const restore = async (f?: File) => { if (!f) return; try { const d = JSON.parse(await f.text()); setImpact((x) => ({ ...x, ...d })); setMsg("Restored ✓"); } catch { setMsg("That file couldn't be read."); } };
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="mb-5 text-xl font-bold">Settings</h3>
      <Label>Your name</Label>
      <input className={inputCls} value={s.name} onChange={(e) => setImpact((x) => ({ ...x, name: e.target.value }))} placeholder="What should we call you?" />
      <Label><span className="mt-5 block">Backup</span></Label>
      <div className="grid grid-cols-2 gap-2">
        <Tap v="soft" onClick={backup}><Download className="h-4 w-4" /> Export</Tap>
        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-4 py-2.5 text-sm font-semibold"><Upload className="h-4 w-4" /> Restore<input type="file" accept="application/json" hidden onChange={(e) => restore(e.target.files?.[0])} /></label>
      </div>
      {msg && <p className="mt-2 text-xs text-accent">{msg}</p>}
      {!s.pro && <Tap className="mt-5 w-full" onClick={() => { onClose(); onPro(); }}><Crown className="h-4 w-4" /> Upgrade to Pro</Tap>}
    </Sheet>
  );
}
