import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Home as HomeI, Sunrise, Sun, Target, Heart, Moon, BarChart3, Settings, Crown, Clock, SlidersHorizontal } from "lucide-react";
import { useImpact } from "@/lib/impact-store";
import { resolveDarkTheme } from "@/lib/theme";
import { Home } from "@/components/impact/Home";
import { Routine } from "@/components/impact/Routine";
import { Controllables } from "@/components/impact/Controllables";
import { Vision } from "@/components/impact/Vision";
import { GratitudeSpace } from "@/components/impact/Gratitude";
import { Tap } from "@/components/impact/ui";
import { Unwind } from "@/components/impact/Unwind";
import { Insights } from "@/components/impact/Insights";
import { useCloudSync, signInWithGoogle } from "@/lib/cloud-sync";
import { ProModal, SettingsDrawer } from "@/components/impact/Modals";
import { Brand } from "@/components/impact/Brand";
import { validateLicense } from "@/lib/licenses.functions";
import type { Destination, RoutineSub } from "@/lib/command-center";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ImpAct — Calm, High‑Performance Daily OS" },
      { name: "description", content: "Lock in your #1 priority, run focus sprints, track goals and unwind — built for students and young professionals." },
      { property: "og:title", content: "ImpAct — Calm, High‑Performance Daily OS" },
      { property: "og:description", content: "Focus sprints, routines, 90‑day goals and night reflection in one calm app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

const TABS = [
  { id: "home", label: "Home", mobileLabel: "Home", Icon: HomeI },
  { id: "routine", label: "Plan & Action", mobileLabel: "Plan", Icon: Sunrise },
  { id: "vision", label: "Vision Board", mobileLabel: "Vision", Icon: Target },
  { id: "gratitude", label: "Gratitude Board", mobileLabel: "Gratitude", Icon: Heart },
  { id: "controllables", label: "Controllables", mobileLabel: "Control", Icon: SlidersHorizontal },
  { id: "unwind", label: "Unwind", mobileLabel: "Unwind", Icon: Moon },
  { id: "insights", label: "Insights", mobileLabel: "Insights", Icon: BarChart3 },
] as const;
type Tab = (typeof TABS)[number]["id"];

function App() {
  const [s, set] = useImpact();
  const [tab, setTab] = useState<Tab>("home");
  const [routineSub, setRoutineSub] = useState<RoutineSub>("breath");
  const openTab = (id: Tab) => { setRoutineSub("breath"); setTab(id); };
  const go = (to: Destination) => { setRoutineSub(to.sub ?? "breath"); setTab(to.tab); window.scrollTo(0, 0); };
  const [pro, setPro] = useState(false);
  const [settings, setSettings] = useState(false);
  const { user, ready } = useCloudSync();
  const [skip, setSkip] = useState(true);
  const [err, setErr] = useState("");
  useEffect(() => { setSkip(localStorage.getItem("impact-skip-signin") === "1"); }, []);
  const displayName = s?.name || (user?.user_metadata?.["full_name"] as string | undefined)?.split(" ")[0] || (user?.user_metadata?.["name"] as string | undefined) || "";
  const [hour, setHour] = useState(12);
  const night = resolveDarkTheme(s?.forceNight ?? null, hour);

  useEffect(() => {
    const updateHour = () => setHour(new Date().getHours());
    updateHour();
    const timer = window.setInterval(updateHour, 60_000);
    window.addEventListener("focus", updateHour);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", updateHour);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("night", night);
    document.documentElement.classList.toggle("dark", night);
  }, [night]);

  useEffect(() => {
    if (!s?.pro) return;
    let active = true;
    const code = s.licenseCode ?? "IMP-DEMO-2026";
    validateLicense({ data: { code } })
      .then((result) => {
        if (active && result.status !== "ok") set((state) => ({ ...state, pro: false }));
      })
      .catch(() => { /* Keep the saved offline state when validation is unavailable. */ });
    return () => { active = false; };
  }, [s?.pro, s?.licenseCode, set]);

  return (
    <div className="min-h-screen bg-glow">
      <aside className="desktop-sidebar hidden lg:flex">
        <Link to="/" aria-label="ImpAct home"><Brand /></Link>
        <nav aria-label="Desktop navigation" className="mt-12 flex flex-col gap-2">
          {TABS.map(({ id, label, Icon }) => <Tap key={id} v={tab === id ? "lime" : "ghost"} aria-label={label} aria-current={tab === id ? "page" : undefined} onClick={() => openTab(id)} className="justify-start rounded-lg border-0 px-4 py-3"><Icon className="h-5 w-5" />{label}</Tap>)}
        </nav>
        <div className="mt-auto border-t border-border pt-5">
          <p className="break-words font-semibold">{displayName || "Your space"}</p>
          <p className="mt-1 text-xs text-muted-foreground">{s?.pro ? "ImpAct Pro" : "ImpAct Free"}</p>
        </div>
      </aside>
      <div className="app-content mx-auto max-w-md px-4 pb-32 pt-4 lg:max-w-none lg:px-10 lg:pb-10 lg:pt-7">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <Link to="/" aria-label="ImpAct home" className="lg:hidden"><Brand compact /></Link>
          <p className="hidden font-mono text-xs text-muted-foreground lg:block">{TABS.find((item) => item.id === tab)?.label} / {new Date().toLocaleDateString(undefined, { month: "long", day: "numeric" })}</p>
          <div className="flex gap-2">
            {s && (
              <div role="group" aria-label="Appearance" className="flex items-center gap-0.5 rounded-full border border-border bg-popover p-1">
                {([
                  { value: null, label: "Auto", Icon: Clock },
                  { value: false, label: "Light", Icon: Sun },
                  { value: true, label: "Dark", Icon: Moon },
                ] as const).map(({ value, label, Icon }) => (
                  <Tap key={label} v={s.forceNight === value ? "ember" : "ghost"} aria-label={`${label} theme`} aria-pressed={s.forceNight === value} title={label === "Auto" ? "Auto: light by day, dark from 7 pm to 5 am" : `${label} theme`} onClick={() => set((state) => ({ ...state, forceNight: value }))} className="h-9 min-w-9 gap-1 rounded-full border-0 px-2 py-0 text-xs">
                    <Icon className="h-4 w-4" />
                    <span className={label === "Auto" ? "" : "hidden sm:inline"}>{label}</span>
                  </Tap>
                ))}
              </div>
            )}
            {s && (
              <Tap v="ember" aria-label="ImpAct Pro" onClick={() => setPro(true)} className="shrink-0 px-3 py-1.5 text-xs"><Crown className="h-4 w-4" /> Pro</Tap>
            )}
            <Tap v="soft" aria-label="Settings" title="Settings" onClick={() => setSettings(true)} className="p-2"><Settings className="h-4 w-4" /></Tap>
          </div>
        </div>
        {s && ready && !user && !skip ? (
          <div className="mx-auto mt-16 max-w-md space-y-5 p-8 text-center">
            <h1 className="text-3xl font-extrabold tracking-tight">Welcome to Imp<span className="text-ember">Act</span></h1>
            <p className="text-muted-foreground">Sign in to personalise your day and keep your progress safe across devices.</p>
            <button onClick={() => signInWithGoogle().catch((e) => setErr(String(e?.message ?? e)))} className="w-full rounded-full bg-ember py-3 font-semibold text-primary-foreground shadow-glow">Continue with Google</button>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <button onClick={() => { localStorage.setItem("impact-skip-signin", "1"); setSkip(true); }} className="text-xs text-muted-foreground underline">Continue without an account</button>
          </div>
        ) : !s ? (
          <div className="glass mt-10 h-40 animate-pulse" />
        ) : (
          <>
            <main className={`section-${tab} lg:mt-8`} key={tab}>
              {tab === "home" && <Home s={s} set={set} name={displayName} go={go} />}
              {tab === "routine" && <Routine s={s} set={set} initialSub={routineSub} />}
              {tab === "controllables" && <Controllables s={s} set={set} />}
              {tab === "vision" && <Vision s={s} set={set} />}
              {tab === "gratitude" && <GratitudeSpace s={s} set={set} />}
              {tab === "unwind" && <Unwind s={s} set={set} />}
              {tab === "insights" && <Insights s={s} onPro={() => setPro(true)} />}
            </main>
          </>
        )}
        <footer className="mt-10 text-center font-mono text-[11px] text-muted-foreground">© {new Date().getFullYear()} ImpAct · In partnership with THE DIVINE</footer>
      </div>

      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-[calc(100%-2rem)] max-w-md justify-between rounded-full border border-border bg-popover/85 p-1.5 backdrop-blur-xl lg:hidden">
        {TABS.map(({ id, label, mobileLabel, Icon }) => (
          <Tap v="ghost" key={id} aria-label={label} title={label} aria-current={tab === id ? "page" : undefined} onClick={() => openTab(id)} className="relative min-w-0 flex-1 flex-col gap-0.5 rounded-full border-0 px-0 py-2 text-[9px] font-semibold">
            {tab === id && <motion.span layoutId="pill" className="absolute inset-0 rounded-full bg-ember" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
            <Icon className={`relative h-5 w-5 ${tab === id ? "text-primary-foreground" : "text-muted-foreground"}`} />
            <span className={`relative ${tab === id ? "text-primary-foreground" : "text-muted-foreground"}`}>{mobileLabel}</span>
          </Tap>
        ))}
      </nav>

      {s && <ProModal open={pro} onClose={() => setPro(false)} s={s} />}
      {s && <SettingsDrawer open={settings} onClose={() => setSettings(false)} s={s} onPro={() => setPro(true)} />}
    </div>
  );
}
