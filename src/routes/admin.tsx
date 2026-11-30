import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Ban, Check, Copy, KeyRound, LogOut, Plus, Search, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/impact/Brand";
import { Card, Label, Tap, inputCls } from "@/components/impact/ui";
import { signInWithGoogle, signOut, useCloudSync } from "@/lib/cloud-sync";
import { useImpact } from "@/lib/impact-store";
import { resolveDarkTheme } from "@/lib/theme";
import { getAdminAccess, issueLicenses, listLicenses, revokeLicense, type LicenseRecord } from "@/lib/licenses.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "License Admin — ImpAct" },
      { name: "description", content: "Secure ImpAct Pro license administration for viewing, searching, issuing and revoking license codes." },
      { property: "og:title", content: "License Admin — ImpAct" },
      { property: "og:description", content: "Manage ImpAct Pro license codes securely." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [s] = useImpact();
  const { user, ready } = useCloudSync();
  const fetchAccess = useServerFn(getAdminAccess);
  const fetchLicenses = useServerFn(listLicenses);
  const createLicenses = useServerFn(issueLicenses);
  const revoke = useServerFn(revokeLicense);
  const [access, setAccess] = useState<"loading" | "none" | "denied" | "admin">("loading");
  const [rows, setRows] = useState<LicenseRecord[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [showIssue, setShowIssue] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [revoking, setRevoking] = useState("");
  const [copied, setCopied] = useState("");
  const [hour, setHour] = useState(12);
  const night = resolveDarkTheme(s?.forceNight ?? null, hour);

  useEffect(() => {
    const update = () => setHour(new Date().getHours());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("night", night);
    document.documentElement.classList.toggle("dark", night);
  }, [night]);

  useEffect(() => {
    if (!ready) return;
    if (!user) { setAccess("none"); return; }
    let active = true;
    setAccess("loading");
    fetchAccess()
      .then((result) => { if (active) setAccess(result.isAdmin ? "admin" : "denied"); })
      .catch(() => { if (active) setAccess("denied"); });
    return () => { active = false; };
  }, [ready, user, fetchAccess]);

  const load = useCallback(async (term: string) => {
    setLoading(true);
    setError("");
    try {
      setRows(await fetchLicenses({ data: { search: term } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load license codes");
    } finally {
      setLoading(false);
    }
  }, [fetchLicenses]);

  useEffect(() => {
    if (access !== "admin") return;
    const timer = window.setTimeout(() => void load(search), 200);
    return () => window.clearTimeout(timer);
  }, [access, search, load]);

  const submitIssue = async () => {
    setIssuing(true);
    setError("");
    setNotice("");
    try {
      const trimmedEmail = email.trim();
      const trimmedNote = note.trim();
      const issued = await createLicenses({ data: {
        quantity,
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
        ...(trimmedNote ? { note: trimmedNote } : {}),
      } });
      setNotice(`${issued.length} new license ${issued.length === 1 ? "code" : "codes"} issued.`);
      setEmail("");
      setNote("");
      setSearch("");
      setRows(await fetchLicenses({ data: { search: "" } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not issue license codes");
    } finally {
      setIssuing(false);
    }
  };

  const confirmRevoke = async (license: LicenseRecord) => {
    if (!window.confirm(`Revoke ${license.code}? It will no longer activate or renew Pro.`)) return;
    setRevoking(license.id);
    setError("");
    setNotice("");
    try {
      const updated = await revoke({ data: { id: license.id } });
      setRows((current) => current.map((row) => row.id === updated.id ? updated : row));
      setNotice(`${license.code} has been revoked.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not revoke this license");
    } finally {
      setRevoking("");
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied(""), 1500);
    } catch {
      setError("Copy was blocked by this browser. Select the code manually.");
    }
  };

  return (
    <div className="min-h-screen bg-glow">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-8">
        <header className="flex items-center justify-between gap-3">
          <Link to="/" aria-label="Back to ImpAct"><Brand className="h-16 sm:h-20" /></Link>
          <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold"><ArrowLeft className="h-4 w-4" /> Back to app</Link>
        </header>

        <main className="mt-8">
          <div className="mb-6 flex items-start gap-3">
            <span className="rounded-2xl bg-ember p-3 text-primary-foreground shadow-glow"><ShieldCheck className="h-7 w-7" /></span>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">License admin</h1>
              <p className="mt-1 text-sm text-muted-foreground">View, search, issue and revoke ImpAct Pro codes.</p>
            </div>
          </div>

          {!ready || access === "loading" ? (
            <Card className="h-48 animate-pulse" />
          ) : access === "none" ? (
            <Card className="mx-auto max-w-md p-8 text-center">
              <KeyRound className="mx-auto h-9 w-9 text-primary" />
              <h2 className="mt-4 text-xl font-bold">Sign in to continue</h2>
              <p className="mt-2 text-sm text-muted-foreground">Use the Google account approved for license administration.</p>
              <Tap className="mt-5 w-full" onClick={() => signInWithGoogle("/admin").catch(() => setError("Sign-in did not work. Please try again."))}>Continue with Google</Tap>
            </Card>
          ) : access === "denied" ? (
            <Card className="mx-auto max-w-md p-8 text-center">
              <Ban className="mx-auto h-9 w-9 text-coral" />
              <h2 className="mt-4 text-xl font-bold">Admin access required</h2>
              <p className="mt-2 text-sm text-muted-foreground">{user?.email} is signed in, but this account is not a license administrator.</p>
              <Tap v="soft" className="mt-5" onClick={() => void signOut()}><LogOut className="h-4 w-4" /> Sign out</Tap>
            </Card>
          ) : (
            <>
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-md">
                  <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-muted-foreground" />
                  <input aria-label="Search license codes" className={`${inputCls} pl-11`} placeholder="Search license code…" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <Tap v="soft" onClick={() => void signOut()}><LogOut className="h-4 w-4" /> Sign out</Tap>
                  <Tap onClick={() => setShowIssue((value) => !value)}><Plus className="h-4 w-4" /> Issue codes</Tap>
                </div>
              </div>

              {showIssue && (
                <Card className="mb-5">
                  <h2 className="text-lg font-bold">Issue new licenses</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-[100px_1fr_1fr_auto] sm:items-end">
                    <div><Label>Quantity</Label><input aria-label="Number of license codes" type="number" min={1} max={20} className={inputCls} value={quantity} onChange={(e) => setQuantity(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} /></div>
                    <div><Label>Recipient email (optional)</Label><input aria-label="Recipient email (optional)" type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="customer@example.com" /></div>
                    <div><Label>Note (optional)</Label><input aria-label="Note (optional)" className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Order or campaign" /></div>
                    <Tap disabled={issuing} onClick={() => void submitIssue()}>{issuing ? "Issuing…" : "Generate"}</Tap>
                  </div>
                </Card>
              )}

              {error && <p role="alert" className="mb-4 rounded-xl bg-secondary p-3 text-sm text-coral">{error}</p>}
              {notice && <p role="status" className="mb-4 rounded-xl bg-secondary p-3 text-sm text-accent">{notice}</p>}

              <Card className="overflow-hidden p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b border-border bg-secondary/60 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr><th className="px-5 py-4">License code</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Recipient / note</th><th className="px-4 py-4">Issued</th><th className="px-5 py-4 text-right">Action</th></tr>
                    </thead>
                    <tbody>
                      {rows.map((license) => (
                        <tr key={license.id} className="border-b border-border last:border-0">
                          <td className="px-5 py-4">
                            <button type="button" onClick={() => void copyCode(license.code)} className="inline-flex items-center gap-2 font-mono font-semibold" title="Copy license code">
                              {license.code} {copied === license.code ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
                            </button>
                          </td>
                          <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${license.status === "active" ? "bg-accent text-accent-foreground" : "bg-secondary text-coral"}`}>{license.status}</span></td>
                          <td className="max-w-52 px-4 py-4"><p className="truncate">{license.issued_email || "—"}</p>{license.note && <p className="truncate text-xs text-muted-foreground">{license.note}</p>}</td>
                          <td className="px-4 py-4 text-muted-foreground">{new Date(license.created_at).toLocaleDateString()}</td>
                          <td className="px-5 py-4 text-right">{license.status === "active" ? <Tap v="soft" disabled={revoking === license.id} onClick={() => void confirmRevoke(license)} className="px-3 py-1.5 text-xs text-coral"><Ban className="h-3.5 w-3.5" />{revoking === license.id ? "Revoking…" : "Revoke"}</Tap> : <span className="text-xs text-muted-foreground">{license.revoked_at ? new Date(license.revoked_at).toLocaleDateString() : "Revoked"}</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!loading && rows.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">No license codes match this search.</p>}
                {loading && <p className="p-6 text-center text-sm text-muted-foreground">Loading licenses…</p>}
              </Card>
              <p className="mt-3 text-xs text-muted-foreground">Showing up to 200 matching codes. Signed in as {user?.email}.</p>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
