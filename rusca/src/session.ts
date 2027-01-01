import { ITEMS, LESSONS, WORDS, accent, tiles } from "./data.ts";
import type { Drill, Item, Lesson, Letter, Listen, Sent, Turn } from "./data.ts";
import { norm, readStr } from "./ru.ts";

export type Opt = { t: string; ru?: boolean };
export type Step =
  | { k: "goal"; lesson: string; warm: number }
  | { k: "letters"; items: Letter[] }
  | { k: "words"; items: Item[] }
  | { k: "note"; lesson: string }
  | { k: "sents"; items: Item[] }
  | { k: "pick"; ask: string; ru?: string; tr?: string; audio?: string; hide?: boolean; big?: boolean; opts: Opt[]; a: string; card?: string; why?: string; full?: string; retry?: boolean }
  | { k: "build"; id: string; ru: string; tr: string; bank: string[]; byEar: boolean; retry?: boolean }
  | { k: "spell"; id: string; ru: string; tr: string; bank: string[]; retry?: boolean }
  | { k: "say"; id: string; ru: string; tr: string; retry?: boolean }
  | { k: "scene"; who: string; where: string; turns: Turn[] }
  | { k: "listen"; id: string };

export const shuffle = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const uniq = <T,>(a: T[]) => [...new Set(a)];

/** Aynı dersten, yetmezse önceki derslerden çeldirici seçer; anlamı aynı olanı almaz. */
function others(it: Item, n: number): Item[] {
  const at = WORDS.findIndex((w) => w.id === it.id);
  const same = shuffle(WORDS.filter((w) => w.src === it.src && w.id !== it.id && w.tr !== it.tr));
  const prev = shuffle(WORDS.slice(0, Math.max(at, 12)).filter((w) => w.src !== it.src && w.id !== it.id && w.tr !== it.tr));
  return [...same, ...prev].slice(0, n);
}
export function quiz(it: Item, kind: "listen" | "ru2tr" | "tr2ru" | "read"): Step {
  const o = others(it, 3);
  if (kind === "read") return { k: "pick", ask: "Nasıl okunur?", ru: it.ru, big: true, audio: it.ru, hide: true, opts: shuffle([it, ...o.filter((x) => readStr(x.ru) !== readStr(it.ru))]).map((x) => ({ t: readStr(x.ru) })), a: readStr(it.ru), card: it.id, full: it.tr };
  if (kind === "tr2ru") return { k: "pick", ask: "Rusçası hangisi?", tr: it.tr, big: true, opts: shuffle([it, ...o]).map((x) => ({ t: x.ru, ru: true })), a: it.ru, card: it.id };
  return { k: "pick", ask: kind === "listen" ? "Ne duydun?" : "Ne demek?", ru: kind === "ru2tr" ? it.ru : undefined, audio: it.ru, big: true, opts: shuffle([it, ...o]).map((x) => ({ t: x.tr })), a: it.tr, card: it.id, full: kind === "listen" ? it.ru : undefined };
}
function letterQuiz(l: Letter, pool: Letter[], rev: boolean): Step {
  const o = shuffle(pool.filter((x) => x.ch !== l.ch && x.snd !== l.snd)).slice(0, 3);
  return rev
    ? { k: "pick", ask: "Hangi harf bu sesi verir?", tr: l.snd, big: true, opts: shuffle([l, ...o]).map((x) => ({ t: x.ch, ru: true })), a: l.ch, why: l.tip }
    : { k: "pick", ask: "Bu harf nasıl okunur?", ru: l.ch, big: true, opts: shuffle([l, ...o]).map((x) => ({ t: x.snd })), a: l.snd, why: l.tip };
}
const build = (s: Sent | Item, byEar: boolean): Step => ({ k: "build", id: s.id, ru: s.ru, tr: s.tr, byEar, bank: shuffle([...tiles(s.ru), ...("extra" in s ? s.extra : [])]) });
export const spell = (w: Item, letters = "аеиоуыяюбвгдзклмнпрстхшч".split("")): Step => {
  const ls = norm(w.ru).split(""); const pool = letters.filter((c) => !ls.includes(c));
  return { k: "spell", id: w.id, ru: w.ru, tr: w.tr, bank: shuffle([...ls, ...shuffle(pool).slice(0, 2)]) };
};
const drill = (d: Drill): Step => ({ k: "pick", ask: "Boşluğa ne gelir?", ru: d.q, tr: d.tr, opts: shuffle([d.a, ...d.wrong]).map((t) => ({ t: accent(t), ru: true })), a: accent(d.a), why: d.why, full: d.q.replace("___", d.a) });

const chunk = <T,>(a: T[], n: number) => { const parts = Math.ceil(a.length / n), out: T[][] = []; let i = 0; for (let p = 0; p < parts; p++) { const len = Math.ceil((a.length - i) / (parts - p)); out.push(a.slice(i, i + len)); i += len; } return out; };

/** Ders akışı: ısınma, harf/kelime, kural, cümle, alıştırma, konuşma, dinleme, hatırlama */
export function buildLesson(l: Lesson, due: Item[]): Step[] {
  const warm = shuffle(due.filter((d) => !d.sent)).slice(0, 3);
  const st: Step[] = [{ k: "goal", lesson: l.id, warm: warm.length }, ...warm.map((w) => quiz(w, "tr2ru"))];
  const known = LESSONS.filter((x) => x.n <= l.n).flatMap((x) => x.letters);
  chunk(l.letters, 3).forEach((c) => {
    st.push({ k: "letters", items: c });
    const upto = known.slice(0, known.indexOf(c[c.length - 1]) + 1); const pool = upto.length > 3 ? upto : l.letters;
    st.push(...shuffle(c).map((x) => letterQuiz(x, pool, false)), ...shuffle(c).slice(0, 2).map((x) => letterQuiz(x, pool, true)));
  });
  if (l.letters.length) st.push({ k: "note", lesson: l.id });
  const alpha = l.letters.length > 0;
  chunk(l.words, 4).forEach((c, ci) => {
    st.push({ k: "words", items: c });
    const kinds = alpha ? (["read", "ru2tr", "listen", "read"] as const) : (["listen", "ru2tr", "tr2ru", "listen"] as const);
    st.push(...shuffle(c).map((w, i) => quiz(w, kinds[(i + ci) % 4])));
    if (alpha) st.push(...shuffle(c).slice(0, 2).map((w) => spell(w, known.map((x) => x.ch.toLowerCase()))));
    else st.push(...shuffle(c).slice(0, 2).map((w) => quiz(w, "tr2ru")));
  });
  if (!alpha) st.push({ k: "note", lesson: l.id });
  if (l.sents.length) {
    chunk(l.sents, 3).forEach((c) => { st.push({ k: "sents", items: c }); st.push(...shuffle(c).map((s, i) => build(s, i % 2 === 1))); });
  }
  st.push(...l.drills.map(drill));
  if (l.scene) st.push({ k: "scene", ...l.scene });
  if (l.listen) st.push({ k: "listen", id: l.id });
  const recall: Item[] = [...shuffle(l.sents).slice(0, 2), ...shuffle(l.words).slice(0, alpha ? 3 : 2)];
  st.push(...recall.map((s): Step => ({ k: "say", id: s.id, ru: s.ru, tr: s.tr })));
  return st;
}
/** Tekrar: önce hatırla, sonra gör. Araya dinleme ve yazma karışır. */
export function buildReview(items: Item[]): Step[] {
  return items.map((it, i): Step => it.sent ? (i % 2 ? build({ ...it, extra: [] } as Sent, true) : { k: "say", id: it.id, ru: it.ru, tr: it.tr }) : i % 4 === 1 ? quiz(it, "listen") : i % 4 === 3 && !it.ru.includes(" ") && it.ru.length < 11 ? spell(it) : { k: "say", id: it.id, ru: it.ru, tr: it.tr });
}
export function buildPack(items: Item[]): Step[] {
  return chunk(items, 4).flatMap((c): Step[] => [{ k: "words", items: c }, ...shuffle(c).map((w, i) => quiz(w, i % 2 ? "listen" : "ru2tr")), ...shuffle(c).map((w) => quiz(w, "tr2ru"))]).concat(shuffle(items).slice(0, 5).map((w): Step => ({ k: "say", id: w.id, ru: w.ru, tr: w.tr })));
}
export const answerIds = (s: Step) => ("card" in s && s.card ? s.card : "id" in s && s.k !== "listen" ? s.id : undefined);
export const again = (s: Step): Step => s.k === "pick" ? { ...s, opts: shuffle(s.opts), retry: true } : s.k === "build" || s.k === "spell" ? { ...s, bank: shuffle(s.bank), retry: true } : s.k === "say" ? { ...s, retry: true } : s;
/** Doğru kelimeler ama farklı sıra: Rusçada çoğu zaman anlaşılır, yanlış sayılmaz. */
export function checkBuild(ru: string, got: string[]): "ok" | "order" | "no" {
  const a = tiles(ru).map(norm), b = got.map(norm);
  if (a.join(" ") === b.join(" ")) return "ok";
  return uniq(a).length && [...a].sort().join(" ") === [...b].sort().join(" ") ? "order" : "no";
}
export const itemOf = (id: string) => ITEMS.get(id);
export type { Listen };
