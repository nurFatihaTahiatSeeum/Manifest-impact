import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { X, Crown, Download, Upload, Check, Bell, ShieldCheck } from "lucide-react";
import { getPref, savePref, enableMotivation, showMotivation } from "@/lib/motivation";
import { Label, Tap, inputCls } from "./ui";
import { type ImpactState, setImpact } from "@/lib/impact-store";
import { KEY_FORMAT, normalizeLicense } from "@/lib/license";
import { validateLicense } from "@/lib/licenses.functions";
import { useCloudSync, signInWithGoogle, signOut, syncNow } from "@/lib/cloud-sync";
import { InstallSettings } from "./PwaSupport";

function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 backdrop-blur-sm sm:items-center" onClick={onClose}>
          <div onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-border bg-popover p-6 sm:rounded-3xl">
            <button aria-label="close" onClick={onClose} className="absolute right-4 top-4 text-muted-foreground"><X className="h-5 w-5" /></button>
            {children}
          </div>
        </div>
      )}
    </>
  );
}

export function ProModal({ open, onClose, s }: { open: boolean; onClose: () => void; s: ImpactState }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ember shadow-glow"><Crown className="h-7 w-7 text-primary-foreground" /></div>
      <h3 className="text-center text-2xl font-extrabold">ImpAct <span className="text-ember">Pro</span></h3>
      {s.pro ? <p className="mt-4 text-center font-semibold text-accent">✓ Pro unlocked. Thank you!</p> : (
        <>
          <p className="mt-3 text-center text-sm leading-6 text-muted-foreground">Give your next 30 days more clarity, reflection and momentum.</p>
          <ul className="my-5 space-y-2 text-sm">
            {["30-Day Distraction Radar Analytics", "Custom Sleep Scripts", "Custom unwind reading", "Cross-Device Cloud Sync"].map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-accent" />{f}</li>)}
          </ul>
          <Link to="/pricing" onClick={onClose} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ember px-4 py-3 text-sm font-semibold text-primary-foreground shadow-glow"><Crown className="h-4 w-4" /> Activate Pro</Link>
          <p className="mt-3 text-center text-xs text-muted-foreground">View packages and pricing · One-time pass · No auto-renewal</p>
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
      <InstallSettings />
      <MotivationSection />
      <SyncSection pro={s.pro} onPro={() => { onClose(); onPro(); }} />
      <LicenseSection pro={s.pro} />
      {!s.pro && <Tap className="mt-5 w-full" onClick={() => { onClose(); onPro(); }}><Crown className="h-4 w-4" /> Upgrade to Pro</Tap>}
    </Sheet>
  );
}

function LicenseSection({ pro }: { pro: boolean }) {
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const code = normalizeLicense(key);
    if (!KEY_FORMAT.test(code)) return setMsg("Keys look like IMP-XXXX-YYYY.");
    setBusy(true);
    setMsg("");
    try {
      const r = await validateLicense({ data: { code } });
      if (r.status === "invalid") return setMsg("That key isn't valid.");
      if (r.status === "revoked") return setMsg("That key has been revoked. Contact support if you think this is a mistake.");
      if (r.status === "format") return setMsg("Keys look like IMP-XXXX-YYYY.");
      setImpact((x) => ({ ...x, pro: true, licenseCode: code }));
      setMsg("");
    } catch {
      setMsg("We couldn't verify your key. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (pro) return null;
  return (
    <details className="mt-5 rounded-2xl border border-border bg-secondary/35 p-4">
      <summary className="cursor-pointer text-sm font-semibold">Already have a license code?</summary>
      <form className="mt-4" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <input aria-label="Pro license code" className={`${inputCls} font-mono uppercase`} placeholder="IMP-XXXX-YYYY" value={key} onChange={(event) => setKey(event.target.value)} />
        {msg && <p className="mt-2 text-xs text-coral">{msg}</p>}
        <Tap type="submit" v="soft" className="mt-3 w-full" disabled={busy}>{busy ? "Checking…" : "Redeem license"}</Tap>
      </form>
    </details>
  );
}

function MotivationSection() {
  const [p, setP] = useState(() => (typeof window === "undefined" ? { on: false, time: "08:00" } : getPref()));
  const [note, setNote] = useState("");
  const toggle = async () => {
    if (p.on) { const n = { ...p, on: false }; savePref(n); setP(n); return; }
    const r = await enableMotivation(p.time);
    if (r === "ok") { setP({ ...getPref() }); setNote("You'll get a daily spark ✨"); void showMotivation(); }
    else setNote(r === "denied" ? "Notifications are blocked. Allow them in your browser settings." : "This browser can't show notifications.");
  };
  return (
    <div className="mt-5">
      <Label>Daily motivation</Label>
      <div className="flex items-center gap-2">
        <Tap v={p.on ? "lime" : "soft"} onClick={toggle} className="shrink-0 whitespace-nowrap"><Bell className="h-4 w-4" /> {p.on ? "On" : "Turn on"}</Tap>
        <input type="time" aria-label="Reminder time" className={`${inputCls} min-w-0 flex-1`} value={p.time} onChange={(e) => { const n = { ...p, time: e.target.value }; savePref(n); setP(n); }} />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{note || "Shows on your lock screen while ImpAct is open or installed and running."}</p>
    </div>
  );
}

const GoogleG = () => (
  <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function SyncSection({ pro, onPro }: { pro: boolean; onPro: () => void }) {
  const { user, status, lastSynced } = useCloudSync();
  const [err, setErr] = useState("");
  const label = { idle: "", syncing: "Syncing…", synced: lastSynced ? `Synced ${new Date(lastSynced).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Synced", error: "Sync failed — check your connection" }[status];
  return (
    <div className="mt-5">
      <Label>Sync across devices</Label>
      {!user ? (
        <>
          <button type="button" onClick={() => signInWithGoogle().catch(() => setErr("Sign-in didn't work. Try again."))}
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[#8E918F] bg-[#131314] px-3 py-2.5 text-sm font-medium text-[#E3E3E3]">
            <GoogleG /> Continue with Google
          </button>
          <p className="mt-2 text-xs text-muted-foreground">Optional. Pro members keep progress, tasks and Pro status in step on phone and laptop.</p>
          {err && <p className="mt-1 text-xs text-coral">{err}</p>}
        </>
      ) : (
        <div className="rounded-2xl bg-secondary p-3 text-sm">
          <p className="truncate font-semibold">{user.email}</p>
          {pro ? <p className="mt-1 text-xs text-accent">{label || "Sync on"}</p>
               : <p className="mt-1 text-xs text-muted-foreground">Signed in. <button className="font-semibold text-ember underline" onClick={onPro}>Unlock Pro</button> to turn on sync.</p>}
          <div className="mt-3 flex gap-2">
            {pro && <Tap v="soft" onClick={() => void syncNow()}>Sync now</Tap>}
            <Tap v="soft" onClick={() => void signOut()}>Sign out</Tap>
          </div>
          <Link to="/admin" className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground underline"><ShieldCheck className="h-3.5 w-3.5" /> License admin</Link>
        </div>
      )}
    </div>
  );
}
