import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { CONFIG } from "./config";

export type Lang = "tr" | "ru";
export type P = { id: string; name: string; avatar: string; lang: Lang; ready: boolean; host: boolean; on: boolean; score: number };
// Adımın alanları türüne göre değişir; sunucu üretir.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Step = { i: number; k: string; r: number; n?: number; of?: number; start: number; end: number; left: number; mine: any; done: string[]; [x: string]: any };
export type View = { code: string; now: number; lang: Lang; me: string; players: P[]; paused: boolean; step: Step | null };
export type Session = { code: string; token: string };

const live = !!CONFIG.supabaseUrl;
// Sunucu, veritabanıyla aynı bölgede çalışsın: istek süresi yaklaşık 1,9 sn yerine 0,25 sn olur.
const URL_ = live ? CONFIG.supabaseUrl + "/functions/v1/game?forceFunctionRegion=eu-central-1" : "/api/game";
const headers: Record<string, string> = { "content-type": "application/json", ...(live ? { apikey: CONFIG.supabaseKey } : {}) };
const sb = live ? createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, { auth: { persistSession: false } }) : null;

export class ApiError extends Error {}
export async function call<T = View>(body: object): Promise<T> {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000);
  try {
    const r = await fetch(URL_, { method: "POST", headers, body: JSON.stringify(body), signal: ac.signal });
    const j = await r.json();
    if (!r.ok || j.error) throw new ApiError(j.error ?? "server");
    return j;
  } catch (e) { throw e instanceof ApiError ? e : new ApiError("network"); } finally { clearTimeout(t); }
}
export async function audioUrl(token: string, id: string) {
  const r = await fetch(URL_, { method: "POST", headers, body: JSON.stringify({ op: "audio", token, id }) });
  if (!r.ok) throw new ApiError("network");
  return URL.createObjectURL(await r.blob());
}
function subscribe(code: string, cb: () => void) {
  if (sb) {
    const ch = sb.channel("room:" + code).on("broadcast", { event: "sync" }, cb).subscribe();
    return () => { void sb.removeChannel(ch); };
  }
  const es = new EventSource("/api/events?code=" + code); es.onmessage = cb;
  return () => es.close();
}

const read = (): Session | null => { try { return JSON.parse(localStorage.getItem("nys-session") ?? "null"); } catch { return null; } };
let offset = 0;
export const serverNow = () => Date.now() + offset;

export function useGame() {
  const [session, setS] = useState<Session | null>(read);
  const [view, setView] = useState<View | null>(null);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const best = useRef(Infinity), last = useRef(0), busy = useRef(false), again = useRef(false), seq = useRef(0);

  const setSession = useCallback((s: Session | null) => { if (s) localStorage.setItem("nys-session", JSON.stringify(s)); else localStorage.removeItem("nys-session"); setS(s); setView(null); last.current = 0; }, []);
  const take = useCallback((v: View, t0: number) => {
    const rtt = Date.now() - t0;
    if (rtt < best.current * 1.3) { best.current = Math.min(rtt, best.current); offset = v.now - (t0 + rtt / 2); }
    if (v.now >= last.current) { last.current = v.now; setView(v); }
    setOffline(false);
  }, []);
  const act = useCallback(async (op: string, data: object = {}) => {
    if (!session) return null;
    const t0 = Date.now();
    try { const v = await call<View>({ op, token: session.token, ...data }); if (v.players) take(v, t0); return v; }
    catch (e) {
      const m = (e as Error).message;
      if (m === "no_session") { setSession(null); setError("no_session"); } else if (m === "network" || m === "server") setOffline(true); else setError(m);
      return null;
    }
  }, [session, take, setSession]);
  const sync = useCallback(async () => {
    if (busy.current) { again.current = true; return; }
    busy.current = true; await act("state"); busy.current = false;
    if (again.current) { again.current = false; void sync(); }
  }, [act]);

  useEffect(() => {
    if (!session) return;
    void sync();
    const un = subscribe(session.code, () => void sync());
    const iv = setInterval(() => { if (!document.hidden) void sync(); }, 3000);
    const wake = () => { if (!document.hidden) void sync(); };
    document.addEventListener("visibilitychange", wake); window.addEventListener("online", wake);
    return () => { un(); clearInterval(iv); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [session, sync]);
  // Süre dolunca sunucudan yeni adımı iste
  const end = view?.step && !view.paused ? view.step.end : 0;
  useEffect(() => {
    if (!end) return;
    const d = end - serverNow() + 680;
    if (d > 1e6) return;
    const t = setTimeout(() => void sync(), Math.max(60, d + Math.random() * 120));
    return () => clearTimeout(t);
  }, [end, view?.step?.i, sync]);
  // Oyun sırasında ekran kapanmasın
  const playing = !!view?.step;
  useEffect(() => {
    if (!playing || !("wakeLock" in navigator)) return;
    let l: WakeLockSentinel | undefined;
    const get = () => { if (!document.hidden) navigator.wakeLock.request("screen").then((x) => (l = x)).catch(() => {}); };
    get(); document.addEventListener("visibilitychange", get); ++seq.current;
    return () => { document.removeEventListener("visibilitychange", get); void l?.release(); };
  }, [playing]);
  return { session, setSession, view, act, offline, error, setError };
}
export type Act = ReturnType<typeof useGame>["act"];

/** Kalan süre (sn) */
export function useLeft(step: Step | null, paused: boolean) {
  const calc = () => (!step ? 0 : paused ? step.left / 1000 : Math.max(0, (step.end - serverNow()) / 1000));
  const [l, set] = useState(calc);
  useEffect(() => { set(calc()); const t = setInterval(() => set(calc()), 100); return () => clearInterval(t); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.i, step?.end, paused]);
  return l;
}
