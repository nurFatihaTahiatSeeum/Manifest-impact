// Daily motivation reminder: one notification per day at the chosen time.
// Browsers can only fire it while ImpAct is open or running in the background.
export const MOTIVATIONS = [
  "Small steps still move you forward. Take one today 🌱",
  "You don't have to be perfect, just present. You've got this ✨",
  "Every action is a vote for who you're becoming 🗳️",
  "Breathe in calm, breathe out doubt. Today is yours 🌊",
  "Progress, not pressure. One task at a time 🧭",
  "Your future self is cheering for you right now 🎉",
  "Be gentle with yourself and bold with your goals 💜",
  "Focus on the one thing that makes everything easier 🎯",
];
const KEY = "impact-motivation"; // { on: boolean, time: "HH:MM", last?: "YYYY-MM-DD" }
type Pref = { on: boolean; time: string; last?: string };
export const getPref = (): Pref => { try { return { on: false, time: "08:00", ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return { on: false, time: "08:00" }; } };
export const savePref = (p: Pref) => localStorage.setItem(KEY, JSON.stringify(p));
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export async function showMotivation() {
  const body = MOTIVATIONS[Math.floor(Math.random() * MOTIVATIONS.length)] ?? MOTIVATIONS[0]!;
  const opts = { body, icon: "/icon-192.png", badge: "/icon-192.png", tag: "impact-daily" };
  const reg = await navigator.serviceWorker?.getRegistration?.().catch(() => undefined);
  if (reg) await reg.showNotification("ImpAct · Daily spark", opts);
  else new Notification("ImpAct · Daily spark", opts);
}

export async function enableMotivation(time: string) {
  if (!("Notification" in window)) return "unsupported";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return "denied";
  savePref({ ...getPref(), on: true, time });
  return "ok";
}

let started = false;
export function startMotivation() {
  if (started || typeof window === "undefined" || !("Notification" in window)) return;
  started = true;
  const tick = () => {
    const p = getPref();
    if (!p.on || Notification.permission !== "granted") return;
    const now = new Date(); const today = localDay(now);
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (p.last !== today && hhmm >= p.time) { savePref({ ...p, last: today }); void showMotivation(); }
  };
  tick(); setInterval(tick, 60000);
}
