import { RAW, UNITS } from "./content.ts";
import { PACKS } from "./packs.ts";
import { LISTENING } from "./listening.ts";
import { norm, plain, tokens } from "./ru.ts";

export type Item = { id: string; ru: string; tr: string; g?: string; src: string; sent?: boolean };
export type Letter = { ch: string; snd: string; tip: string };
export type Sent = Item & { extra: string[] };
export type Drill = { q: string; tr: string; a: string; wrong: string[]; why: string };
export type Line = { ru: string; tr: string };
export type Turn = { npc: Line; good: Line; bad: (Line & { why: string })[] };
export type Listen = { id: string; title: string; lines: (Line & { who: "A" | "B" })[]; qs: { q: string; a: string; wrong: string[] }[] };
export type Lesson = { id: string; unit: number; n: number; ru: string; tr: string; goal: string; note: { title: string; ex: string[]; text: string }; letters: Letter[]; words: Item[]; sents: Sent[]; drills: Drill[]; scene?: { who: string; where: string; turns: Turn[] }; listen?: Listen };

const rows = (s?: string) => (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean).map((x) => x.split("|"));
const word = (src: string) => ([ru, tr, g]: string[]): Item => ({ id: norm(ru), ru, tr, g, src });

// Çeldirici kelimelere vurguyu içerikten otomatik ekle: vurgusuz kalan kelime cevabı ele verir.
const ACC = new Map<string, string>();
const every = [...RAW.flatMap((r) => [r.words, r.sents ?? "", r.drills ?? "", r.scene?.text ?? "", ...r.note[0][1]]), ...PACKS.map((p) => p.words), ...Object.values(LISTENING).map((l) => l.text)].join(" ").split(/[\s|;]+/);
for (const w of every) { const t = w.replace(/[.,!?…«»"():“”]/g, "").toLowerCase(); if (/[а-яё]'/.test(t) && !ACC.has(plain(t))) ACC.set(plain(t), t); }
const EXTRA: Record<string, string> = { дом: "дом", вторника: "вто'рника", нужна: "нужна'", большая: "больша'я", центре: "це'нтре", завтра: "за'втра", голову: "го'лову" };
export const accent = (w: string) => { const k = w.toLowerCase(); const a = EXTRA[k] ?? ACC.get(k); return a ? (w[0] === k[0] ? a : a[0].toUpperCase() + a.slice(1)) : w; };
export const needsAccent = (w: string) => !/['ё]/i.test(w) && (w.match(/[аеёиоуыэюя]/gi) ?? []).length > 1;

const PROPER = /^(Ту'рц|Росс|Стамб|Москв|Дени'|А'нн|Ива'н|Ма'ш|Турц)/;
/** Cümle kurma taşları: cümle başındaki büyük harf ipucu olmasın */
export const tiles = (s: string) => tokens(s).map((w) => (PROPER.test(w) ? w : w.toLowerCase()));

export const LESSONS: Lesson[] = RAW.map((r, i) => ({
  id: r.id, unit: r.line, n: i + 1, ru: r.ru, tr: r.tr, goal: r.goal,
  note: { title: r.note[0][0], ex: r.note[0][1], text: r.note[0][2] },
  letters: rows(r.letters).map(([ch, snd, tip]) => ({ ch, snd, tip })),
  words: rows(r.words).map(word(r.id)),
  sents: rows(r.sents).map(([ru, tr, ex]) => ({ id: norm(ru), ru, tr, src: r.id, sent: true, extra: (ex ?? "").split(" ").filter(Boolean).map(accent) })),
  drills: rows(r.drills).map(([q, tr, a, w, why]) => ({ q, tr, a, wrong: w.split(";"), why })),
  scene: r.scene && { who: r.scene.who, where: r.scene.where, turns: turns(r.scene.text) },
  listen: LISTENING[r.id] && listen(r.id),
}));
function turns(t: string): Turn[] {
  const out: Turn[] = [];
  for (const l of t.split("\n")) {
    const [ru, tr, why] = l.slice(2).split("|");
    if (l[0] === ">") out.push({ npc: { ru, tr }, good: { ru: "", tr: "" }, bad: [] });
    else if (l[0] === "+") out[out.length - 1].good = { ru, tr };
    else out[out.length - 1].bad.push({ ru, tr, why });
  }
  return out;
}
function listen(id: string): Listen {
  const l = LISTENING[id], lines: Listen["lines"] = [], qs: Listen["qs"] = [];
  for (const x of l.text.split("\n")) {
    if (x[0] === "?") { const [q, a, w] = x.slice(2).split("|"); qs.push({ q, a, wrong: w.split(";") }); }
    else { const [ru, tr] = x.slice(3).split("|"); lines.push({ who: x[0] as "A" | "B", ru, tr }); }
  }
  return { id, title: l.title, lines, qs };
}
export const PACK_LIST = PACKS.map((p) => ({ id: p.id, tr: p.tr, words: rows(p.words).map(word(p.id)) }));
export const UNIT_LIST = UNITS.map((u, i) => ({ ...u, lessons: LESSONS.filter((l) => l.unit === i) }));
export const WORDS: Item[] = [...LESSONS.flatMap((l) => l.words), ...PACK_LIST.flatMap((p) => p.words)];
export const ITEMS = new Map<string, Item>();
for (const w of [...WORDS, ...LESSONS.flatMap((l) => l.sents)]) if (!ITEMS.has(w.id)) ITEMS.set(w.id, w);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id)!;
