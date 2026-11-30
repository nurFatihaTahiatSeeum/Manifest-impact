import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Crown, Leaf, ShieldCheck, Sparkles } from "lucide-react";
import { StandaloneShell } from "@/components/impact/StandaloneShell";
import { Card, Label } from "@/components/impact/ui";
import { useImpact } from "@/lib/impact-store";
import { CHECKOUT_PRICES, PRO_FEATURES, PRO_PASS_DAYS, type CheckoutRegion } from "@/lib/pricing";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Simple Pro Pricing — ImpAct" },
      { name: "description", content: "Choose ImpAct Free or a 30-day Pro pass for deeper insights, custom wind-downs and cross-device sync." },
      { property: "og:title", content: "Simple Pro Pricing — ImpAct" },
      { property: "og:description", content: "Start free, then unlock 30 days of ImpAct Pro with one simple pass." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PricingPage,
});

const FREE_FEATURES = ["Daily priority and task planning", "Breathing and focus sprints", "Goals, vision board and journals", "Offline access and local backups"];

function PricingPage() {
  const [s] = useImpact();
  const [region, setRegion] = useState<CheckoutRegion>("bangladesh");
  const price = CHECKOUT_PRICES[region];

  return (
    <StandaloneShell>
      <main className="mt-10 sm:mt-14">
        <section className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-primary"><Sparkles className="h-3.5 w-3.5" /> A little investment in your best self</p>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Build days you're<br className="hidden sm:block" /> <span className="text-ember">proud to remember.</span></h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">Keep your daily essentials free, or unlock a month of deeper reflection and seamless sync. No complicated tiers. No auto-renewal.</p>
        </section>

        <div role="group" aria-label="Pricing region" className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-2 rounded-2xl border border-border bg-card p-1.5">
          {([
            ["bangladesh", "Bangladesh", "bKash · Nagad"],
            ["international", "International", "Card · USD"],
          ] as const).map(([value, label, detail]) => (
            <button key={value} type="button" aria-pressed={region === value} onClick={() => setRegion(value)} className={`rounded-xl px-3 py-3 text-left transition-colors ${region === value ? "bg-ember text-primary-foreground shadow-glow" : "text-foreground"}`}>
              <span className="block text-sm font-bold">{label}</span><span className="mt-0.5 block text-xs opacity-75">{detail}</span>
            </button>
          ))}
        </div>

        <section aria-label="Packages" className="mx-auto mt-8 grid max-w-4xl gap-5 md:grid-cols-2">
          <Card className="flex flex-col p-6 sm:p-8">
            <div className="flex items-center justify-between"><Label>ImpAct Free</Label><Leaf className="h-5 w-5 text-accent" /></div>
            <h2 className="text-2xl font-extrabold">Your everyday foundation</h2>
            <p className="mt-2 text-sm text-muted-foreground">For building a calm, consistent daily rhythm.</p>
            <p className="mt-7 font-mono text-4xl font-semibold">$0</p>
            <p className="mt-1 text-xs text-muted-foreground">Free for as long as you like</p>
            <ul className="my-7 flex-1 space-y-3 text-sm">
              {FREE_FEATURES.map((feature) => <li key={feature} className="flex items-start gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" /><span>{feature}</span></li>)}
            </ul>
            <Link to="/" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground">Continue with Free</Link>
          </Card>

          <Card className="relative flex flex-col overflow-hidden border-primary p-6 shadow-glow sm:p-8">
            <span className="absolute right-5 top-5 rounded-full bg-ember px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">A fresh start</span>
            <div className="flex items-center justify-between"><Label>ImpAct Pro</Label><Crown className="h-5 w-5 text-primary" /></div>
            <h2 className="mt-1 text-2xl font-extrabold">Your next 30 days, upgraded</h2>
            <p className="mt-2 text-sm text-muted-foreground">For turning intention into a life you can see.</p>
            <div className="mt-7 flex items-end gap-2"><p className="font-mono text-5xl font-semibold tracking-tight">{price.display}</p><span className="pb-1.5 text-xs text-muted-foreground">one-time</span></div>
            <p className="mt-2 text-xs font-semibold text-primary">{price.daily} · {PRO_PASS_DAYS} full days</p>
            <ul className="my-7 flex-1 space-y-3 text-sm">
              {PRO_FEATURES.map((feature) => <li key={feature} className="flex items-start gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" /><span>{feature}</span></li>)}
            </ul>
            {s?.pro ? (
              <button type="button" disabled className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground"><Check className="h-4 w-4" /> Pro is active</button>
            ) : (
              <Link to="/checkout/$region" params={{ region }} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ember px-4 py-3 text-sm font-semibold text-primary-foreground shadow-glow">Buy now <ArrowRight className="h-4 w-4" /></Link>
            )}
            <p className="mt-3 text-center text-xs text-muted-foreground">One pass. No surprise renewal.</p>
          </Card>
        </section>

        <section className="mx-auto mt-6 grid max-w-4xl gap-3 rounded-2xl border border-border bg-card p-5 text-center sm:grid-cols-3">
          <p className="flex items-center justify-center gap-2 text-xs font-semibold"><ShieldCheck className="h-4 w-4 text-accent" /> No auto-renewal</p>
          <p className="flex items-center justify-center gap-2 text-xs font-semibold"><Leaf className="h-4 w-4 text-accent" /> Offline essentials stay free</p>
          <p className="flex items-center justify-center gap-2 text-xs font-semibold"><Sparkles className="h-4 w-4 text-accent" /> Upgrade only when you're ready</p>
        </section>
        <p className="mt-5 text-center text-xs text-muted-foreground">Checkout is in preview while payment accounts are being connected. You won't be charged.</p>
      </main>
    </StandaloneShell>
  );
}
