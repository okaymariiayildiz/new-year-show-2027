import { useSyncExternalStore } from "react";
import { ITEMS, LESSONS } from "./data.ts";
import type { Step } from "./session.ts";

export type Card = { b: number; d: number };
export type State = { v: 1; done: Record<string, number>; cards: Record<string, Card>; days: Record<string, number>; heard: Record<string, 1>; best: number; read: boolean; slow: boolean; resume?: { lesson: string; i: number; steps: Step[]; miss: string[]; total: number; ok: number } };
const KEY = "rusca-a1", fresh: State = { v: 1, done: {}, cards: {}, days: {}, heard: {}, best: 0, read: true, slow: false };
const load = (): State => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? ""); return s?.v === 1 ? { ...fresh, ...s } : fresh; } catch { return fresh; } };
let state = load(); const subs = new Set<() => void>();
export const get = () => state;
export function set(p: Partial<State>) { state = { ...state, ...p }; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* özel pencerede kayıt kapalı olabilir */ } subs.forEach((f) => f()); }
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, get);

/** Yerel takvim günü (gece yarısında değişir) */
export const dayNo = (t = new Date()) => Math.floor((t.getTime() - t.getTimezoneOffset() * 60000) / 86400000);
// Aralıklar her doğru hatırlamada uzar, yanlışta başa döner.
export const GAPS = [1, 3, 7, 16, 35, 90];
export function grade(id: string, ok: boolean) {
  if (!ITEMS.has(id)) return;
  const c = state.cards[id], t = dayNo();
  // Günü gelmemiş kart doğru bilinince ilerlemez; aynı gün tekrar etmek aralığı uzatmasın.
  const b = !ok ? 0 : !c ? 0 : c.d <= t ? Math.min(c.b + 1, GAPS.length - 1) : c.b;
  const d = ok && c && c.d > t ? c.d : t + GAPS[b];
  set({ cards: { ...state.cards, [id]: { b, d } } });
}
export const due = (s: State) => Object.entries(s.cards).filter(([id, c]) => c.d <= dayNo() && ITEMS.has(id)).sort((a, b) => a[1].d - b[1].d).map(([id]) => ITEMS.get(id)!);
export const addTime = (sec: number) => set({ days: { ...state.days, [dayNo()]: (state.days[dayNo()] ?? 0) + Math.min(sec, 120) } });
export const nextLesson = (s: State) => LESSONS.find((l) => !s.done[l.id]);
export const backup = () => { const { resume: _, ...s } = state; return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s)))); };
export function restore(code: string): boolean {
  try {
    const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.trim()), (c) => c.charCodeAt(0))));
    if (s?.v !== 1 || typeof s.done !== "object" || typeof s.cards !== "object") return false;
    set({ ...fresh, ...s, resume: undefined }); return true;
  } catch { return false; }
}
