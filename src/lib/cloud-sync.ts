import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { type ImpactState, setImpact, subscribeImpact, getImpact } from "./impact-store";
import type { Json } from "@/integrations/supabase/types";

type SyncStatus = "idle" | "syncing" | "synced" | "error";
let user: User | null = null;
let status: SyncStatus = "idle";
let lastSynced: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let pushTimer: ReturnType<typeof setTimeout> | undefined;
let applyingRemote = false;
let started = false;
let ready = false;

async function push(s: ImpactState) {
  if (!user || !s.pro) return;
  status = "syncing"; emit();
  const { error } = await supabase.from("user_state").upsert({ user_id: user.id, data: s as unknown as NonNullable<Json>, updated_at: new Date().toISOString() });
  status = error ? "error" : "synced";
  if (!error) lastSynced = new Date().toISOString();
  emit();
}

async function pullAndMerge() {
  if (!user) return;
  status = "syncing"; emit();
  const { data, error } = await supabase.from("user_state").select("data").eq("user_id", user.id).maybeSingle();
  if (error) { status = "error"; emit(); return; }
  const remote = (data?.data ?? null) as Partial<ImpactState> | null;
  if (remote) {
    applyingRemote = true;
    setImpact((local) => ({ ...local, ...remote, pro: Boolean(local.pro || remote.pro), name: remote.name || local.name }));
    applyingRemote = false;
  }
  const merged = getImpact();
  if (merged.pro) await push(merged);
  else { status = "idle"; emit(); }
}

export function startCloudSync() {
  if (started) return;
  started = true;
  supabase.auth.getUser().then(({ data }) => { user = data.user; ready = true; emit(); if (user) void pullAndMerge(); });
  supabase.auth.onAuthStateChange((event, session) => {
    if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
    const prev = user?.id;
    user = session?.user ?? null; emit();
    if (user && user.id !== prev) void pullAndMerge();
    if (!user) { status = "idle"; emit(); }
  });
  subscribeImpact((s) => {
    if (applyingRemote || !user || !s.pro) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => void push(s), 1500);
  });
}

export async function signInWithGoogle(returnPath: "/" | "/admin" = "/") {
  const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}${returnPath}` });
  if (r.error) throw r.error;
}
export async function signOut() { await supabase.auth.signOut(); }
export const syncNow = () => pullAndMerge();

export function useCloudSync() {
  const [, force] = useState(0);
  useEffect(() => { const l = () => force((n) => n + 1); listeners.add(l); return () => { listeners.delete(l); }; }, []);
  return { user, status, lastSynced, ready };
}
