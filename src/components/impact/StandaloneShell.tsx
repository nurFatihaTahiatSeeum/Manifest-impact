import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Brand } from "./Brand";
import { useImpact } from "@/lib/impact-store";
import { resolveDarkTheme } from "@/lib/theme";

export function StandaloneShell({ children }: { children: ReactNode }) {
  const [s] = useImpact();
  const [hour, setHour] = useState(12);
  const night = resolveDarkTheme(s?.forceNight ?? null, hour);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const update = () => setHour(new Date().getHours());
    update();
    const timer = window.setInterval(update, 60_000);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("night", night);
    document.documentElement.classList.toggle("dark", night);
  }, [night]);

  return (
    <div className="min-h-screen bg-glow">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-8">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Link to="/" aria-label="ImpAct home" className="min-w-0"><Brand className="h-16 sm:h-20" /></Link>
          <Link to="/" aria-label="Back to ImpAct" className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Back to app</span>
          </Link>
        </header>
        {children}
        <footer className="mt-12 text-center font-mono text-[11px] text-muted-foreground">© {new Date().getFullYear()} ImpAct · In partnership with THE DEVINE</footer>
      </div>
    </div>
  );
}
