// node --test tests/content.test.ts
import { test } from "node:test"; import assert from "node:assert/strict";
import { LESSONS, WORDS, PACK_LIST, needsAccent, tiles, ITEMS } from "../src/data.ts";
import { buildLesson, buildPack, buildReview, checkBuild } from "../src/session.ts";
import { norm } from "../src/ru.ts";
test("harf dersleri yalnız öğrenilmiş harfleri kullanır", () => {
  const known = new Set<string>();
  for (const l of LESSONS.filter((x) => x.letters.length)) { l.letters.forEach((x) => known.add(x.ch.toLowerCase())); for (const w of l.words) for (const c of norm(w.ru).replace(/ /g, "")) assert.ok(known.has(c), `${l.id} ${w.ru}: ${c}`); }
  assert.equal(known.size, 33);
});
test("kelimeler ve Türkçe karşılıkları tek", () => {
  const dup = (a: string[]) => a.filter((x, i) => a.indexOf(x) !== i);
  assert.deepEqual(dup(WORDS.map((w) => w.id)), []); assert.deepEqual(dup(WORDS.map((w) => w.tr)), []);
});
test("vurgusuz kelime kalmadı", () => {
  const bad: string[] = []; const chk = (s: string, at: string) => s.split(/[\s\-.,!?…«»"():;_—]+/).forEach((w) => { if (needsAccent(w)) bad.push(at + ":" + w); });
  for (const w of WORDS) chk(w.ru, w.src);
  for (const l of LESSONS) { chk(l.ru, l.id); l.note.ex.forEach((x) => chk(x, l.id)); l.sents.forEach((s) => { chk(s.ru, l.id); s.extra.forEach((e) => chk(e, l.id + " çeldirici")); }); l.drills.forEach((d) => [d.q, d.a, ...d.wrong].forEach((x) => chk(x, l.id))); l.scene?.turns.forEach((t) => [t.npc, t.good, ...t.bad].forEach((x) => chk(x.ru, l.id))); l.listen?.lines.forEach((x) => chk(x.ru, l.id)); }
  assert.deepEqual(bad, []);
});
test("yapı eksiksiz", () => {
  for (const l of LESSONS.slice(6)) { assert.ok(l.sents.length >= 4 && l.scene!.turns.length === 3 && l.listen!.qs.length === 2, l.id); for (const t of l.scene!.turns) { assert.equal(t.bad.length, 2, l.id); assert.ok(t.good.ru && t.bad.every((b) => b.why), l.id + t.npc.ru); } for (const d of l.drills) { assert.equal(d.wrong.length, 2); assert.ok(d.q.includes("___") && d.why, d.q); } for (const s of l.sents) for (const e of s.extra) assert.ok(!tiles(s.ru).map(norm).includes(norm(e)), `${s.ru} çeldirici cevapta var: ${e}`); }
});
test("her adımın tek ve bulunabilir cevabı var", () => {
  for (let n = 0; n < 20; n++) for (const st of [...LESSONS.map((l) => buildLesson(l, l.n > 3 ? WORDS.slice(0, 5) : [])), ...PACK_LIST.map((p) => buildPack(p.words)), buildReview([...ITEMS.values()])]) for (const s of st) {
    if (s.k === "pick") { const o = s.opts.map((x) => x.t); assert.equal(o.filter((x) => x === s.a).length, 1, JSON.stringify(s)); assert.equal(new Set(o).size, o.length, JSON.stringify(s)); assert.ok(o.length >= 3, JSON.stringify(s)); }
    if (s.k === "build") assert.equal(checkBuild(s.ru, tiles(s.ru)), "ok");
  }
});
console.log("kelime", WORDS.length, "cümle", LESSONS.flatMap((l) => l.sents).length);
