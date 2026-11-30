import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Clock3, CreditCard, Crown, LockKeyhole, Smartphone } from "lucide-react";
import { StandaloneShell } from "@/components/impact/StandaloneShell";
import { Card, Label, Tap } from "@/components/impact/ui";
import { useCloudSync } from "@/lib/cloud-sync";
import { CHECKOUT_PRICES, PRO_PASS_DAYS, normalizeCheckoutRegion } from "@/lib/pricing";

export const Route = createFileRoute("/checkout/$region")({
  head: () => ({
    meta: [
      { title: "Pro Checkout Preview — ImpAct" },
      { name: "description", content: "Preview the ImpAct Pro order and payment experience. Payments are coming soon and no charge is taken." },
      { property: "og:title", content: "Pro Checkout Preview — ImpAct" },
      { property: "og:description", content: "Review your 30-day ImpAct Pro pass and preferred payment method." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const params = Route.useParams();
  const navigate = useNavigate();
  const region = normalizeCheckoutRegion(params.region);
  const price = CHECKOUT_PRICES[region];
  const { user } = useCloudSync();
  const bangladesh = region === "bangladesh";

  return (
    <StandaloneShell>
      <main className="mx-auto mt-8 max-w-2xl sm:mt-12">
        <Link to="/pricing" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Back to packages</Link>

        <div className="mt-5 flex items-center gap-3" aria-label="Checkout progress">
          <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-full bg-ember font-mono text-sm font-bold text-primary-foreground">1</span><span className="text-xs font-bold sm:text-sm">Order & pay</span></div>
          <div className="h-px flex-1 bg-border" />
          <div className="flex items-center gap-2 opacity-55"><span className="grid h-9 w-9 place-items-center rounded-full bg-secondary font-mono text-sm font-bold">2</span><span className="text-xs font-bold sm:text-sm">Confirm</span></div>
        </div>

        <Card className="mt-6 p-5 sm:p-7">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border border-primary/40 bg-secondary/45 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ember text-primary-foreground"><Crown className="h-5 w-5" /></span>
              <div className="min-w-0"><h1 className="text-sm font-extrabold leading-5 sm:text-lg">ImpAct Pro · {PRO_PASS_DAYS} days</h1><p className="truncate text-xs text-muted-foreground">{user?.email ? `For ${user.email}` : "Guest checkout preview"}</p></div>
            </div>
            <p className="shrink-0 font-mono text-xl font-semibold text-primary sm:text-2xl">{price.display}</p>
          </div>

          <div className="mt-7">
            <Label>Where are you paying from?</Label>
            <div role="group" aria-label="Payment region" className="grid grid-cols-2 gap-3">
              {([
                ["bangladesh", "BD", "Bangladesh", "bKash · Nagad"],
                ["international", "INT", "International", "Debit · Credit card"],
              ] as const).map(([value, short, label, detail]) => (
                <button key={value} type="button" aria-pressed={region === value} onClick={() => void navigate({ to: "/checkout/$region", params: { region: value }, replace: true })} className={`flex min-w-0 flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-colors sm:flex-row sm:items-center sm:gap-3 sm:p-4 ${region === value ? "border-primary bg-secondary/60" : "border-border bg-card"}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-mono text-xs font-bold ${region === value ? "bg-ember text-primary-foreground" : "bg-secondary"}`}>{short}</span>
                  <span className="min-w-0"><span className="block text-sm font-bold">{label}</span><span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">{detail}</span></span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-border bg-secondary/35 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {bangladesh ? <Smartphone className="h-5 w-5 shrink-0 text-primary" /> : <CreditCard className="h-5 w-5 shrink-0 text-primary" />}
                <div><h2 className="text-sm font-bold">{price.paymentLabel}</h2><p className="mt-1 text-xs text-muted-foreground">{bangladesh ? "Pay from your preferred Bangladesh mobile wallet" : "Pay with an international debit or credit card"}</p></div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-[10px] font-bold text-accent"><Clock3 className="h-3 w-3" /> Coming soon</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center text-[10px] text-muted-foreground sm:text-xs">
              <p><span className="mr-1 font-mono font-bold text-primary">1</span> Tap pay</p><p><span className="mr-1 font-mono font-bold text-primary">2</span> Confirm payment</p><p><span className="mr-1 font-mono font-bold text-primary">3</span> Get your key</p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-secondary/60 p-4 text-center">
            <p className="flex items-center justify-center gap-2 text-sm font-bold"><LockKeyhole className="h-4 w-4 text-primary" /> Payment setup is in progress</p>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-muted-foreground">This is a checkout preview, so no payment will be taken. Automatic license delivery will switch on only after verified payments are connected.</p>
          </div>

          <Tap disabled className="mt-5 w-full py-3.5">Pay {price.display} with {price.paymentLabel} <ArrowRight className="h-4 w-4" /></Tap>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-accent" /> No charge today · No automatic renewal</p>
        </Card>
      </main>
    </StandaloneShell>
  );
}
