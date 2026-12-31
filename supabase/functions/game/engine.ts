import { CATS, known, LETTERS, norm, reading, soundKey, startsOk } from "./words.ts";
import * as C from "./content.ts";

export type Lang = "tr" | "ru";
export type Player = { id: string; name: string; avatar: string; lang: Lang; ready: boolean; is_host: boolean; seat: number; on: boolean; away: number };
// deno-lint-ignore no-explicit-any
export type Step = { k: string; r: number; d: number; [x: string]: any };
// deno-lint-ignore no-explicit-any
export type State = { idx: number; plan: Step[]; start: number; end: number; paused?: number; agent?: any };
// deno-lint-ignore no-explicit-any
export type Answer = { step: number; player: string; payload: any; ms: number };
export type Pt = { player: string; key: string; step: number; round: number; pts: number };
export type Rec = { id: string; player: string; step: number; shared: boolean };
export type Ctx = { state: State; players: Player[]; answers: Answer[]; recs: Rec[]; now: number };

export const MAX = 7;
export const GRACE = 600;
const other = (l: Lang): Lang => (l === "tr" ? "ru" : "tr");
export const shuffle = <T>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};
const pick = (n: number, k: number) => shuffle([...Array(n).keys()]).slice(0, k);
const perm = () => shuffle([0, 1, 2, 3]);

export function buildPlan(players: Player[]): Step[] {
  const p: Step[] = [];
  const intro = (r: number, sub = 0) => p.push({ k: "intro", r, sub, d: sub ? 7 : 9 });
  const board = (r: number) => p.push({ k: "board", r, d: 12 });
  const mc = (r: number, src: string, ids: number[], d: number, rd: number, at = -1) =>
    ids.forEach((q, i) => {
      p.push({ k: "mc", r, src, q, perm: perm(), n: at < 0 ? i + 1 : at + 1, of: at < 0 ? ids.length : 4, d });
      p.push({ k: "mcR", r, src, q, from: p.length - 1, n: at < 0 ? i + 1 : at + 1, of: at < 0 ? ids.length : 4, d: rd });
    });
  const order = () => shuffle(players.map((x) => x.id));

  // Sıra: dil savaşı (7) başta, hızlı bilgi (1) finalden hemen önce. Numaralar bölümün kimliğidir.
  intro(7, 1);
  const tw = { tr: shuffle([...C.TWIST.tr.keys()]), ru: shuffle([...C.TWIST.ru.keys()]) };
  order().forEach((id, i) => {
    const g = { r: 7, src: "twist", actor: id, q: { tr: tw.tr[i], ru: tw.ru[i] }, n: i + 1, of: players.length };
    const b = p.length;
    p.push({ k: "prep", ...g, d: 15 }, { k: "act", ...g, prep: b, d: 25 }, { k: "vote", ...g, prep: b, d: 14 }, { k: "voteR", ...g, from: b + 2, prep: b, d: 5 });
  });
  intro(7, 2);
  const pv = { tr: pick(C.PROV.tr.length, 5), ru: pick(C.PROV.ru.length, 5) };
  for (let i = 0; i < 5; i++) {
    const q = { tr: provQ("tr", pv.tr[i]), ru: provQ("ru", pv.ru[i]) };
    const b = p.length;
    p.push({ k: "provA", r: 7, q, n: i + 1, of: 5, d: 20 }, { k: "provB", r: 7, q, n: i + 1, of: 5, d: 18 }, { k: "provR", r: 7, q, a: b, b: b + 1, n: i + 1, of: 5, d: 9 });
  }
  intro(7, 3);
  const vo = { tr: shuffle([...C.VOICE.tr.keys()]), ru: shuffle([...C.VOICE.ru.keys()]) };
  const rec = p.length;
  const vq = Object.fromEntries(players.map((x, i) => [x.id, { tr: vo.tr[i], ru: vo.ru[i] }]));
  p.push({ k: "rec", r: 7, q: vq, d: 80 });
  order().forEach((id, i) => p.push({ k: "rate", r: 7, actor: id, rec, q: vq[id], n: i + 1, of: players.length, d: 25 }));
  p.push({ k: "rateR", r: 7, rec, d: 10 });
  board(7);

  intro(2); mc(2, "emoji", pick(C.EMOJI.length, 18), 15, 5); board(2);

  intro(3);
  const tr = pick(C.TRAPS.length, 4), fr = pick(C.FREE.length, 4);
  for (let i = 0; i < 4; i++) {
    mc(3, "trap", [tr[i]], 16, 6, i);
    const w = p.length;
    p.push({ k: "free", r: 3, q: fr[i], n: i + 1, of: 4, d: 45 });
    p.push({ k: "freeV", r: 3, q: fr[i], from: w, n: i + 1, of: 4, d: 25 });
    p.push({ k: "freeR", r: 3, q: fr[i], from: w, n: i + 1, of: 4, d: 9 });
  }
  board(3);

  intro(4);
  const ts = pick(C.TASKS.length, players.length * 2);
  order().forEach((id, i) => {
    const g = { r: 4, src: "task", actor: id, q: ts[i], alt: ts[i + players.length], n: i + 1, of: players.length };
    const b = p.length;
    p.push({ k: "prep", ...g, d: 12 }, { k: "act", ...g, prep: b, d: 30 }, { k: "vote", ...g, prep: b, d: 14 }, { k: "voteR", ...g, from: b + 2, prep: b, d: 5 });
  });
  board(4);

  intro(5);
  pick(LETTERS.length, 5).forEach((L, i) => {
    const b = p.length;
    p.push({ k: "letter", r: 5, L, n: i + 1, of: 5, d: 4 });
    for (let c = 0; c < 5; c++) p.push({ k: "word", r: 5, L, c, n: i + 1, of: 5, d: 10 });
    p.push({ k: "wordV", r: 5, L, b: b + 1, n: i + 1, of: 5, d: 16 }, { k: "wordR", r: 5, L, b: b + 1, rev: b + 6, n: i + 1, of: 5, d: 9 });
  });
  board(5);

  intro(6);
  const ms = pick(C.MISSIONS.length, players.length * 3);
  p.push({ k: "agent", r: 6, d: 420, deal: Object.fromEntries(players.map((x, i) => [x.id, ms.slice(i * 3, i * 3 + 3)])) });
  board(6);

  intro(1); mc(1, "quiz", pick(C.QUIZ.length, 12), 12, 5); board(1);

  intro(8); mc(8, "final", pick(C.FINAL.length, 3), 14, 5);
  p.push({ k: "drum", r: 8, d: 6 }, { k: "end", r: 8, d: 1e6 });
  return p;
}

// Seçenekler: başlangıcın devamı (o dilde) + anlam (okuyanın dilinde; anlam ve kültürel karşılığın ikisi de doğru)
function provQ(l: Lang, i: number) {
  const all = C.PROV[l], g = all[i][6];
  const rest = shuffle([...all.keys()].filter((j) => j !== i && all[j][6] !== g));
  return { i, ends: shuffle([i, ...rest.slice(0, 3)]), means: shuffle([[i, 4], [i, 5], [rest[3], 4], [rest[4], 5]]) };
}

const mcItem = (s: Step, l: Lang): { q: string; o: string[]; type?: number } => {
  if (s.src === "emoji") { const e = C.EMOJI[s.q]; return { q: e[0], type: e[1], o: l === "tr" ? e[2] : e[3] }; }
  const e = (s.src === "quiz" ? C.QUIZ : s.src === "trap" ? C.TRAPS : C.FINAL)[s.q];
  return l === "tr" ? { q: e[0], o: e[1] } : { q: e[2], o: e[3] };
};
const at = (c: Ctx, step: number) => c.answers.filter((a) => a.step === step);
const online = (c: Ctx, not?: string) => c.players.filter((p) => p.on && p.id !== not);
const solo = (c: Ctx) => c.players.length < 2;
const byId = (c: Ctx, id: string) => c.players.find((p) => p.id === id);
const missionText = (i: number, l: Lang) => C.MISSIONS[i][l === "tr" ? 0 : 1];

/** Bu adım atlanmalı mı? */
function skip(c: Ctx, i: number): boolean {
  const s = c.state.plan[i];
  // Tek kişilik denemede oy ve değerlendirme ekranı yok.
  if (solo(c) && ["vote", "voteR", "rate", "rateR"].includes(s.k)) return true;
  if (["prep", "act", "vote", "voteR"].includes(s.k)) {
    if (s.k === "voteR") return at(c, s.from).length === 0;
    const a = byId(c, s.actor);
    return !a || a.away > 40000;
  }
  if (s.k === "freeV") return at(c, s.from).length < 2;
  if (s.k === "freeR") return at(c, s.from).length === 0;
  if (s.k === "wordV") return words(c, s.b).filter((w) => w.st === "ask").length === 0;
  if (s.k === "rate") return !c.recs.some((r) => r.step === s.rec && r.player === s.actor && r.shared);
  if (s.k === "rateR") return !c.recs.some((r) => r.step === s.rec && r.shared);
  return false;
}

/** Herkes cevapladıysa süreyi beklemeden geç. */
function complete(c: Ctx): boolean {
  const s = c.state.plan[c.state.idx], a = at(c, c.state.idx);
  const all = (not?: string) => { const o = online(c, not); return o.length > 0 && o.every((p) => a.some((x) => x.player === p.id)); };
  switch (s.k) {
    case "mc": case "free": case "provA": case "provB": case "wordV": return all();
    case "freeV": return all();
    case "word": { const o = online(c); return o.length > 0 && o.every((p) => a.some((x) => x.player === p.id && x.payload.done)); }
    case "prep": return a.some((x) => x.player === s.actor && x.payload.go);
    case "act": return a.some((x) => x.player === s.actor);
    case "vote": case "rate": return all(s.actor);
    case "rec": return online(c).every((p) => a.some((x) => x.player === p.id) || c.recs.some((r) => r.step === c.state.idx && r.player === p.id && r.shared));
    case "agent": return c.players.every((p) => c.state.agent.pos[p.id] >= 3);
  }
  return false;
}

export function words(c: Ctx, b: number, rev?: number) {
  const L = LETTERS[c.state.plan[b].L];
  const reviews = rev === undefined ? [] : at(c, rev);
  const out: { p: string; c: number; w: string; st: "ok" | "ask" | "no"; pts: number }[] = [];
  for (let k = 0; k < 5; k++) {
    const row = at(c, b + k).flatMap((a) => {
      const l = byId(c, a.player)?.lang ?? "tr", w = norm(String(a.payload.w ?? ""), l);
      if (!w) return [];
      let st: "ok" | "ask" | "no" = !startsOk(w, L, l) ? "no" : known(w, k, l) ? "ok" : "ask";
      if (st === "ask" && rev !== undefined) {
        const bad = reviews.filter((r) => r.player !== a.player && (r.payload.bad ?? []).includes(a.player + ":" + k)).length;
        const voters = reviews.filter((r) => r.player !== a.player).length;
        st = bad * 2 > voters ? "no" : "ok";
      }
      return [{ p: a.player, c: k, w, st, pts: 0, key: soundKey(w, l) }];
    });
    for (const x of row) if (x.st === "ok") x.pts = row.filter((y) => y.st === "ok" && y.key === x.key).length > 1 ? 5 : 10;
    out.push(...row.map(({ key: _k, ...x }) => x));
  }
  return out;
}

const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
const rating = (c: Ctx, i: number) => {
  const a = at(c, i).map((x) => x.payload);
  return { p: avg(a.map((x) => x.p)), f: avg(a.map((x) => x.f)), t: avg(a.map((x) => x.t)), n: a.length };
};

/** Adım bitince sunucuda puan hesapla. */
function finish(c: Ctx): Pt[] {
  const i = c.state.idx, s = c.state.plan[i], a = at(c, i), out: Pt[] = [];
  const add = (player: string, key: string, pts: number) => { if (pts > 0) out.push({ player, key: i + ":" + key, step: i, round: s.r, pts }); };
  if (s.k === "mc") {
    const ok = a.filter((x) => x.payload.o === s.perm.indexOf(0)).sort((x, y) => x.ms - y.ms);
    ok.forEach((x, n) => { add(x.player, "ok", 10); if (n === 0 && s.src !== "final") add(x.player, "fast", 5); });
  } else if (s.k === "freeV") a.forEach((v) => add(v.payload.to, "vote:" + v.player, 5));
  else if (s.k === "vote") { const y = a.filter((v) => v.payload.y).length; if (y > 0 && y * 2 >= a.length) add(s.actor, "task", 20); }
  else if (s.k === "wordV" || (s.k === "word" && s.c === 4 && skip(c, i + 1))) {
    const b = s.k === "wordV" ? s.b : i - 4;
    words(c, b, s.k === "wordV" ? i : i + 1).forEach((w) => add(w.p, "w" + w.c, w.pts));
  } else if (s.k === "provA" || s.k === "provB") {
    a.forEach((x) => {
      const q = s.q[other(byId(c, x.player)?.lang ?? "tr")];
      const v = s.k === "provA" ? q.ends[x.payload.o] : q.means[x.payload.o]?.[0];
      if (v === q.i) add(x.player, "ok", s.k === "provA" ? 15 : 10);
    });
  } else if (s.k === "rate") { const r = rating(c, i); add(s.actor, "voice", r.p + r.f + r.t); }
  else if (s.k === "agent") c.state.agent.claims.forEach((cl: Claim) => { if (cl.st === "open") out.push(...settle(c, cl)); });
  return out;
}

export type Claim = { id: number; p: string; m: number; at: number; v: Record<string, boolean>; st: "open" | "yes" | "no" };
function settle(c: Ctx, cl: Claim): Pt[] {
  const v = Object.values(cl.v), y = v.filter(Boolean).length;
  cl.st = solo(c) || (y > 0 && y * 2 >= v.length) ? "yes" : "no";
  if (cl.st === "no") return [];
  c.state.agent.pos[cl.p]++;
  return [{ player: cl.p, key: "mission:" + cl.m, step: c.state.idx, round: 6, pts: 20 }];
}

function enter(c: Ctx, i: number) {
  c.state.idx = i;
  c.state.start = c.now;
  const s = c.state.plan[i];
  c.state.end = c.now + s.d * 1000 * SCALE.v;
  if (s.k === "agent") c.state.agent = { pos: Object.fromEntries(c.players.map((p) => [p.id, 0])), claims: [] };
}
/** Yalnızca yerel testte süreleri kısaltmak için; canlıda 1. */
export const SCALE = { v: 1 };

export function next(c: Ctx): Pt[] {
  const pts = finish(c);
  let i = c.state.idx + 1;
  while (skip(c, i)) i++;
  enter(c, i);
  return pts;
}
/** Bölümün kalanını atla: sıradaki tanıtım ekranına, finaldeyse sonuç ekranına geç. O ana kadarki puanlar korunur. */
export function jump(c: Ctx): Pt[] {
  const from = c.state.idx, pts = finish(c);
  enter(c, c.state.plan.findIndex((x, i) => i > from && ["intro", "drum", "end"].includes(x.k)));
  return pts;
}
/** Zaman dolduysa veya herkes cevapladıysa ilerlet. true: durum değişti. */
export function tick(c: Ctx): { changed: boolean; pts: Pt[] } {
  const st = c.state, pts: Pt[] = [];
  if (st.idx < 0 || st.paused) return { changed: false, pts };
  let changed = false;
  if (st.plan[st.idx].k === "agent") {
    for (const cl of st.agent.claims as Claim[]) {
      const voters = online(c, cl.p);
      if (cl.st === "open" && (solo(c) || c.now > cl.at + 30000 * SCALE.v || (voters.length > 0 && voters.every((p) => p.id in cl.v)))) { pts.push(...settle(c, cl)); changed = true; }
    }
  }
  if (st.plan[st.idx].k !== "end" && (c.now >= st.end + GRACE * SCALE.v || complete(c))) { pts.push(...next(c)); changed = true; }
  return { changed, pts };
}
export function start(c: Ctx) { c.state.plan = buildPlan(c.players); enter(c, 0); }

/** Cevap geçerliyse saklanacak yükü döndürür. */
// deno-lint-ignore no-explicit-any
export function accept(c: Ctx, me: Player, p: any): { payload: any; overwrite: boolean } | null {
  const s = c.state.plan[c.state.idx];
  if (c.state.paused || !p || typeof p !== "object") return null;
  const opt = Number.isInteger(p.o) && p.o >= 0 && p.o < 4;
  const int = (x: unknown, m: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= m;
  switch (s.k) {
    case "mc": case "provA": case "provB": return opt ? { payload: { o: p.o }, overwrite: false } : null;
    case "free": { const w = String(p.w ?? "").trim().slice(0, 140); return w ? { payload: { w }, overwrite: true } : null; }
    case "freeV": return p.to !== me.id && at(c, s.from).some((a) => a.player === p.to) ? { payload: { to: p.to }, overwrite: false } : null;
    case "word": return { payload: { w: String(p.w ?? "").slice(0, 40), done: !!p.done }, overwrite: true };
    case "wordV": return { payload: { bad: Array.isArray(p.bad) ? p.bad.slice(0, 40).map(String) : [] }, overwrite: true };
    case "prep":
      if (s.actor !== me.id) return null;
      if (p.pass) {
        const used = c.state.plan.some((x, i) => x.k === "prep" && x.src === "task" && x.passed && x.actor === me.id && i <= c.state.idx);
        if (s.src !== "task" || used) return null;
        c.state.plan.forEach((x) => { if (x.actor === me.id && x.src === "task") { x.q = x.alt; } });
        s.passed = true;
        c.state.start = c.now; c.state.end = c.now + s.d * 1000 * SCALE.v;
        return { payload: { pass: true }, overwrite: true };
      }
      return { payload: { go: true }, overwrite: true };
    case "act": return s.actor === me.id ? { payload: { done: true }, overwrite: false } : null;
    case "vote": return s.actor !== me.id ? { payload: { y: !!p.y }, overwrite: false } : null;
    case "rate": return s.actor !== me.id && int(p.p, 10) && int(p.f, 5) && int(p.t, 5) ? { payload: { p: p.p, f: p.f, t: p.t }, overwrite: false } : null;
    case "rec": return { payload: { none: true }, overwrite: false };
  }
  return null;
}
export function claim(c: Ctx, me: Player): boolean {
  const s = c.state.plan[c.state.idx], ag = c.state.agent;
  if (s?.k !== "agent" || c.state.paused || ag.pos[me.id] >= 3 || ag.claims.some((x: Claim) => x.p === me.id && x.st === "open")) return false;
  ag.claims.push({ id: ag.claims.length + 1, p: me.id, m: s.deal[me.id][ag.pos[me.id]], at: c.now, v: {}, st: "open" });
  return true;
}
export function confirm(c: Ctx, me: Player, id: number, y: boolean): boolean {
  const cl = c.state.plan[c.state.idx]?.k === "agent" && c.state.agent.claims.find((x: Claim) => x.id === id);
  if (!cl || c.state.paused || cl.st !== "open" || cl.p === me.id || me.id in cl.v) return false;
  cl.v[me.id] = !!y;
  return true;
}

const phrase = (from: Lang, set: "TWIST" | "VOICE", i: number) => ({ from, text: C[set][from][i], read: reading(C[set][from][i], from) });

/** Oyuncuya özel görünüm: gizli bilgi (doğru cevap, başkasının görevi) asla erken gönderilmez. */
export function view(c: Ctx, me: Player, pts: Pt[]) {
  const st = c.state, l = me.lang, li = l === "tr" ? 0 : 1;
  const s = st.idx >= 0 ? st.plan[st.idx] : null;
  const gains = (step: number) => { const g: Record<string, number> = {}; pts.filter((p) => p.step === step).forEach((p) => (g[p.player] = (g[p.player] ?? 0) + p.pts)); return g; };
  // deno-lint-ignore no-explicit-any
  const d: any = {};
  if (s) {
    const a = at(c, st.idx), mine = a.find((x) => x.player === me.id)?.payload ?? null;
    const actorLang = s.actor ? byId(c, s.actor)?.lang ?? "tr" : "tr";
    const doing = () => (s.src === "task" ? { text: C.TASKS[s.q][li] } : { phrase: phrase(other(actorLang), "TWIST", s.q[other(actorLang)]) });
    Object.assign(d, { mine, done: a.filter((x) => s.k !== "word" || x.payload.done).map((x) => x.player) });
    switch (s.k) {
      case "intro": d.sub = s.sub; break;
      case "mc": case "mcR": {
        const it = mcItem(s, l), pm: number[] = s.k === "mc" ? s.perm : st.plan[s.from].perm;
        Object.assign(d, { src: s.src, q: it.q, type: it.type, o: pm.map((x) => it.o[x]) });
        if (s.k === "mcR") {
          const an = at(c, s.from), ok = pm.indexOf(0);
          d.ok = ok; d.mine = an.find((x) => x.player === me.id)?.payload ?? null;
          d.picks = Object.fromEntries(an.map((x) => [x.player, x.payload.o]));
          d.fast = an.filter((x) => x.payload.o === ok).sort((x, y) => x.ms - y.ms)[0]?.player ?? null;
          d.gains = gains(s.from);
        }
        break;
      }
      case "free": case "freeV": case "freeR": {
        d.q = C.FREE[s.q][li];
        if (s.k === "free") break;
        const an = at(c, s.from).map((x) => ({ p: x.player, w: x.payload.w })).sort((x, y) => (x.p < y.p ? -1 : 1));
        if (s.k === "freeV") d.list = an.map((x) => ({ id: x.p, w: x.w, own: x.p === me.id }));
        else { const v = at(c, st.idx - 1); d.list = an.map((x) => ({ w: x.w, p: x.p, n: v.filter((y) => y.payload.to === x.p).length })).sort((x, y) => y.n - x.n); d.gains = gains(st.idx - 1); }
        break;
      }
      case "prep": case "act": case "vote": case "voteR":
        Object.assign(d, { src: s.src, actor: s.actor }, doing());
        if (s.k === "prep") d.canPass = s.src === "task" && !s.passed;
        if (s.k === "voteR") { const v = at(c, s.from); d.yes = v.filter((x) => x.payload.y).length; d.no = v.length - d.yes; d.gains = gains(s.from); }
        break;
      case "letter": case "word": case "wordV": case "wordR": {
        d.L = LETTERS[s.L][l]; d.L2 = LETTERS[s.L][other(l)];
        if (s.k === "word") { d.c = s.c; d.cat = CATS[s.c][li]; }
        if (s.k === "wordV") d.list = words(c, s.b).filter((w) => w.st === "ask").map((w) => ({ id: w.p + ":" + w.c, p: w.p, cat: CATS[w.c][li], w: w.w }));
        if (s.k === "wordR") {
          d.cats = CATS.map((x) => x[li]); d.list = words(c, s.b, s.rev);
          const g: Record<string, number> = {}; d.list.forEach((w: { p: string; pts: number }) => (g[w.p] = (g[w.p] ?? 0) + w.pts)); d.gains = g;
        }
        break;
      }
      case "agent": {
        const pos = st.agent.pos[me.id];
        d.pos = pos; d.mission = pos < 3 ? missionText(s.deal[me.id][pos], l) : null;
        d.talk = C.TALK.map((t) => t[li]);
        d.pending = st.agent.claims.some((x: Claim) => x.p === me.id && x.st === "open");
        d.claims = st.agent.claims.map((x: Claim) => ({ id: x.id, p: x.p, st: x.st, text: missionText(x.m, l), voted: me.id in x.v, own: x.p === me.id, n: Object.keys(x.v).length, end: x.at + 30000 * SCALE.v }));
        break;
      }
      case "provA": case "provB": case "provR": {
        const from = other(l), q = s.q[from], P = C.PROV[from], me0 = P[q.i];
        Object.assign(d, { from, begin: me0[0], startRead: reading(me0[0], from), startLit: me0[2] });
        if (s.k === "provA") d.o = q.ends.map((j: number) => ({ t: P[j][1], read: reading(P[j][1], from), lit: P[j][3] }));
        else { d.rest = me0[1]; d.endLit = me0[3]; }
        if (s.k === "provB") d.o = q.means.map(([j, f]: number[]) => ({ t: P[j][f] }));
        if (s.k === "provR") {
          const x = at(c, s.a).find((y) => y.player === me.id)?.payload.o, y = at(c, s.b).find((z) => z.player === me.id)?.payload.o;
          d.endRead = reading(me0[1], from); d.mean = me0[4]; d.equiv = me0[5];
          d.aOk = x !== undefined && q.ends[x] === q.i; d.bOk = y !== undefined && q.means[y][0] === q.i;
          const g = gains(s.a); Object.entries(gains(s.b)).forEach(([k, v]) => (g[k] = (g[k] ?? 0) + v)); d.gains = g;
        }
        break;
      }
      case "rec": {
        const f = other(l), r = c.recs.find((x) => x.step === st.idx && x.player === me.id);
        d.phrase = phrase(f, "VOICE", s.q[me.id][f]); d.rec = r ? { id: r.id, shared: r.shared } : null;
        d.done = c.players.filter((p) => a.some((x) => x.player === p.id) || c.recs.some((x) => x.step === st.idx && x.player === p.id && x.shared)).map((p) => p.id);
        break;
      }
      case "rate": { const f = other(actorLang); d.actor = s.actor; d.phrase = phrase(f, "VOICE", s.q[f]); d.rec = c.recs.find((x) => x.step === s.rec && x.player === s.actor)?.id; break; }
      case "rateR": d.list = st.plan.flatMap((x, i) => (x.k === "rate" && c.recs.some((r) => r.player === x.actor && r.shared) ? [{ id: x.actor, sum: ((r) => r.p + r.f + r.t)(rating(c, i)) }] : [])).sort((x, y) => y.sum - x.sum); break;
      case "board": { const g: Record<string, number> = {}; pts.filter((p) => p.round === s.r).forEach((p) => (g[p.player] = (g[p.player] ?? 0) + p.pts)); d.gains = g; break; }
    }
  }
  const total = (id: string) => pts.filter((p) => p.player === id).reduce((n, p) => n + p.pts, 0);
  return {
    now: c.now, lang: l, me: me.id,
    players: c.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, lang: p.lang, ready: p.ready, host: p.is_host, on: p.on, score: total(p.id) })),
    paused: !!st.paused,
    step: s ? { i: st.idx, k: s.k, r: s.r, n: s.n, of: s.of, start: st.start, end: st.end, left: st.paused ? st.end - st.paused : 0, ...d } : null,
  };
}
