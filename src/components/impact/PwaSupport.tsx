import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Download, Share, WifiOff, X } from "lucide-react";
import { Tap } from "./ui";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const PwaContext = createContext({ installed: false, available: false, ios: false, busy: false, install: async () => {} });

export function PwaProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [offline, setOffline] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)");
    const updateMode = () => setInstalled(mode.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const updateNetwork = () => setOffline(!navigator.onLine);
    const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    const completed = () => { setInstalled(true); setPrompt(null); };
    updateMode();
    updateNetwork();
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    try { setDismissed(localStorage.getItem("impact-install-dismissed") === "1"); } catch { setDismissed(false); }
    mode.addEventListener("change", updateMode);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", completed);
    window.addEventListener("online", updateNetwork);
    window.addEventListener("offline", updateNetwork);
    return () => {
      mode.removeEventListener("change", updateMode);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", completed);
      window.removeEventListener("online", updateNetwork);
      window.removeEventListener("offline", updateNetwork);
    };
  }, []);

  const install = async () => {
    if (!prompt || busy) return;
    setBusy(true);
    setNotice("");
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch { setNotice("Installation wasn’t available. Try your browser’s install menu."); }
    finally { setPrompt(null); setBusy(false); }
  };

  return (
    <PwaContext.Provider value={{ installed, available: Boolean(prompt), ios, busy, install }}>
      <div>
      {offline && <div role="status" className="flex items-center justify-center gap-2 border-b border-border bg-secondary px-4 py-2 text-center text-xs text-secondary-foreground"><WifiOff className="h-4 w-4 shrink-0" />Offline · Your changes stay on this device. Cloud sync needs a connection.</div>}
      {children}
      {prompt && !installed && !dismissed && <aside aria-label="Install ImpAct" className="fixed inset-x-4 bottom-28 z-40 mx-auto flex max-w-md items-center gap-3 rounded-lg border border-border bg-popover p-3 shadow-sm lg:bottom-5 lg:left-auto lg:right-6">
        <Download className="h-5 w-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1 text-sm font-semibold">ImpAct, one tap away</span>
        <Tap onClick={() => void install()} disabled={busy} className="shrink-0 px-3 py-2 text-xs">Install</Tap>
        <Tap v="ghost" aria-label="Dismiss install banner" className="shrink-0 border-0 p-2" onClick={() => { setDismissed(true); try { localStorage.setItem("impact-install-dismissed", "1"); } catch { /* Session dismissal remains available. */ } }}><X className="h-4 w-4" /></Tap>
      </aside>}
      {notice && <p role="status" className="fixed inset-x-4 bottom-28 z-50 mx-auto max-w-md rounded-lg border border-border bg-popover p-3 text-sm">{notice}</p>}
      </div>
    </PwaContext.Provider>
  );
}

export function InstallSettings() {
  const { installed, available, ios, busy, install } = useContext(PwaContext);
  if (installed || (!available && !ios)) return null;
  return <div className="mt-5 border-t border-border pt-4">
    {available ? <Tap v="soft" className="w-full" disabled={busy} onClick={() => void install()}><Download className="h-4 w-4" />{busy ? "Opening…" : "Install App"}</Tap>
      : <p className="flex items-center gap-2 text-sm text-muted-foreground"><Share className="h-4 w-4 shrink-0" />Tap Share → Add to Home Screen.</p>}
  </div>;
}