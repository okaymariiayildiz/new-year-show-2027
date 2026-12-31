import { expect, test, beforeAll, afterAll } from "bun:test";
import postgres from "postgres";
import { handle } from "../supabase/functions/game/handler.ts";
import { QUIZ, EMOJI, PROV, FINAL, TRAPS } from "../supabase/functions/game/content.ts";
import { DICT, reading, LETTERS, soundKey } from "../supabase/functions/game/words.ts";
import { SCALE } from "../supabase/functions/game/engine.ts";

const sql = postgres(process.env.DB ?? "postgres://postgres@127.0.0.1:5439/nys", { max: 8, onnotice: () => {} });
const raw = (b: object) => handle(new Request("http://x/", { method: "POST", body: JSON.stringify(b) }), sql as never);
const api = async (b: object) => (await raw(b)).json() as Promise<any>;
afterAll(() => sql.end());

test("içerik: en az 20 soru/bulmaca/atasözü, 4 farklı seçenek", () => {
  expect(QUIZ.length).toBeGreaterThanOrEqual(20); expect(EMOJI.length).toBeGreaterThanOrEqual(20);
  expect(PROV.tr.length).toBeGreaterThanOrEqual(20); expect(PROV.ru.length).toBeGreaterThanOrEqual(20);
  for (const m of [...QUIZ, ...TRAPS, ...FINAL]) for (const o of [m[1], m[3]]) expect(new Set(o).size).toBe(4);
  for (const e of EMOJI) for (const o of [e[2], e[3]]) expect(new Set(o).size).toBe(4);
  for (const l of ["tr", "ru"] as const) LETTERS.forEach((L) => DICT[l].forEach((d) => expect([...d].filter((w) => w[0] === L[l].toLocaleLowerCase(l)).length).toBeGreaterThan(3)));
  expect(reading("Шла Саша", "ru")).toBe("şla saşa");
  expect(soundKey("канада", "ru")).toBe(soundKey("kanada", "tr"));
});

test("oda kuralları: 7 kişi sınırı, hazır olmadan başlamaz, aynı isim, yeniden bağlanma", async () => {
  const h = await api({ op: "create", name: "Okay", avatar: "🦊", lang: "tr" });
  const t = [h.token];
  for (let i = 2; i <= 6; i++) t.push((await api({ op: "join", code: h.code, name: "P" + i, avatar: "🐼", lang: i % 2 ? "ru" : "tr" })).token);
  expect((await api({ op: "join", code: h.code, name: "p2", avatar: "🐼", lang: "tr" })).error).toBe("name_taken");
  t.push((await api({ op: "join", code: h.code, name: "P7", avatar: "🐼", lang: "tr" })).token);
  expect((await api({ op: "join", code: h.code, name: "P8", avatar: "🐼", lang: "tr" })).error).toBe("full");
  expect((await api({ op: "start", token: h.token })).error).toBe("not_ready");
  expect((await api({ op: "start", token: t[3] })).error).toBe("not_host");
  await Promise.all(t.map((token) => api({ op: "me", token, ready: true })));
  expect((await api({ op: "start", token: h.token })).step.k).toBe("intro");
  await sql`update nys.players set last_seen = now() - interval '20 seconds' where name = 'P2' and room = ${h.code}`;
  const back = await api({ op: "join", code: h.code, name: "P2", avatar: "🐼", lang: "tr" });
  expect((await api({ op: "state", token: back.token })).step.k).toBe("intro");
  expect((await api({ op: "state", token: t[1] })).error).toBe("no_session");
});

for (const N of [7, 3, 2, 1]) test(`baştan sona tam oyun: ${N} oyuncu, 8 bölüm, puan defteri tutarlı`, async () => {
  SCALE.v = 0.02;
  const names = ["A", "B", "C", "D", "E", "F", "G"];
  const h = await api({ op: "create", name: names[0], avatar: "🦊", lang: "tr" });
  const T = [h.token];
  for (let i = 1; i < N; i++) T.push((await api({ op: "join", code: h.code, name: names[i], avatar: "🐼", lang: i % 2 ? "ru" : "tr" })).token);
  await Promise.all(T.map((token) => api({ op: "me", token, ready: true })));
  await api({ op: "start", token: T[0] });
  const seen = new Set<string>(); let leaks = 0, passed = false, privateAudio = 0;
  const bot = async (token: string, n: number) => {
    for (let guard = 0; guard < 6000; guard++) {
      const v = await api({ op: "state", token }); const s = v.step;
      if (v.error) throw new Error(v.error);
      seen.add(s.r + s.k + (s.src ?? ""));
      if (s.k === "end") return v;
      if (s.k === "mc" && ("ok" in s || "perm" in s)) leaks++;
      if (s.k === "agent" && s.deal) leaks++;
      const ans = (p: object) => api({ op: "answer", token, step: s.i, p });
      const isActor = s.actor === v.me;
      if (!s.mine && (s.k === "mc" || s.k === "provA" || s.k === "provB")) { await Promise.all([ans({ o: n % 4 }), ans({ o: (n + 1) % 4 })]); }
      else if (s.k === "free") await ans({ w: "komik cevap " + n });
      else if (s.k === "freeV" && !s.mine) await ans({ to: s.list.find((x: any) => !x.own).id });
      else if (s.k === "word") await ans({ w: v.lang === "tr" ? s.L.toLowerCase() + "xyz" + n : s.L.toLowerCase() + "ыч" + n, done: true });
      else if (s.k === "wordV") await ans({ bad: s.list.slice(0, 1).map((x: any) => x.id) });
      else if (s.k === "prep" && isActor) { if (s.canPass && !passed) { passed = true; await ans({ pass: true }); } else await ans({ go: true }); }
      else if (s.k === "act" && isActor) await ans({ done: true });
      else if (s.k === "vote" && !isActor) await ans({ y: true });
      else if (s.k === "rate" && !isActor) { expect((await raw({ op: "audio", token, id: s.rec })).status).toBe(200); await ans({ p: 9, f: 4, t: 5 }); }
      else if (s.k === "agent") { if (!s.pending && s.mission) await api({ op: "claim", token }); for (const c of s.claims) if (!c.own && !c.voted && c.st === "open") await api({ op: "confirm", token, id: c.id, y: true }); }
      else if (s.k === "rec" && !s.rec?.shared) {
        const r = await api({ op: "rec", token, step: s.i, mime: "audio/mp4;codecs=mp4a", data: btoa("ses" + n) });
        if (r.step?.rec) { if ((await raw({ op: "audio", token: T[(n + 1) % N], id: r.step.rec.id })).status === 404) privateAudio++; await api({ op: "share", token, step: s.i }); }
      }
      await Bun.sleep(4);
    }
    throw new Error("bitmedi");
  };
  const end = await Promise.all(T.map(bot));
  SCALE.v = 1;
  expect(leaks).toBe(0); if (N > 1) expect(privateAudio).toBeGreaterThan(0); expect(passed).toBe(true);
  for (const k of ["1mcquiz", "2mcemoji", "3mctrap", "3freeV", "3freeR", "4votetask", "4voteRtask", "5wordV", "5wordR", "6agent", "7acttwist", "7provA", "7provB", "7provR", "7rec", "7rate", "7rateR", "8mcfinal", "8drum"]) if (N > 1 || !/vote|freeV|wordV|rate/.test(k)) expect([...seen]).toContain(k);
  const scores = end.map((e) => e.players.map((p: any) => p.score).join());
  expect(new Set(scores).size).toBe(1);
  const P = await sql`select * from nys.points where room = ${h.code}`;
  expect(P.reduce((n, p) => n + p.pts, 0)).toBe(end[0].players.reduce((n: number, p: any) => n + p.score, 0));
  for (const e of end[0].players) {
    const mine = P.filter((p) => p.player === e.id);
    expect(mine.filter((p) => p.key.endsWith(":task") && p.round === 4).reduce((n, p) => n + p.pts, 0)).toBe(N > 1 ? 20 : 0);
    expect(mine.filter((p) => p.round === 6).length).toBe(3);
    expect(mine.filter((p) => p.round === 8).reduce((n, p) => n + p.pts, 0)).toBeLessThanOrEqual(30);
  }
  const fast = P.filter((p) => p.key.endsWith(":fast")); expect(new Set(fast.map((p) => p.step)).size).toBe(fast.length);
  expect((await sql`select 1 from nys.recordings where room = ${h.code}`).length).toBe(0);
  const again = await api({ op: "again", token: T[0] }); expect(again.step).toBeNull(); expect(again.players.every((p: any) => p.score === 0)).toBe(true);
}, 90000);

test("bölümü atla: yalnız yönetici, sıradaki bölüme geçer, puanlar kalır, sonuç ekranında biter", async () => {
  const h = await api({ op: "create", name: "Okay", avatar: "🦊", lang: "tr" });
  const g = await api({ op: "join", code: h.code, name: "Marina", avatar: "🐼", lang: "ru" });
  await api({ op: "me", token: g.token, ready: true });
  let v = await api({ op: "start", token: h.token }); const seen = [];
  expect((await api({ op: "skipround", token: g.token, step: v.step.i })).error).toBe("not_host");
  expect(v.step.r).toBe(7);
  while (v.step.k !== "provA") v = await api({ op: "skip", token: h.token, step: v.step.i });
  await Promise.all([0, 1, 2, 3].slice(0, 2).map((o, i) => api({ op: "answer", token: [h.token, g.token][i], step: v.step.i, p: { o } })));
  v = await api({ op: "state", token: h.token }); const before = v.players.map((p: any) => p.score).join();
  for (let n = 0; n < 12 && v.step.k !== "end"; n++) {
    if (v.step.r === 7 && v.step.sub === 3) { v = await api({ op: "skip", token: h.token, step: v.step.i }); await api({ op: "rec", token: g.token, step: v.step.i, mime: "audio/mp4", data: btoa("x") }); }
    const old = v.step.i; v = await api({ op: "skipround", token: h.token, step: old });
    expect((await api({ op: "skipround", token: h.token, step: old })).step.i).toBe(v.step.i); // çift basış ikinci bölümü atlamaz
    seen.push(v.step.r + v.step.k + (v.step.sub || ""));
  }
  expect(seen).toEqual(["7intro3", "2intro", "3intro", "4intro", "5intro", "6intro", "1intro", "8intro", "8drum", "8end"]);
  expect(v.players.map((p: any) => p.score).join()).toBe(before);
  expect((await sql`select 1 from nys.recordings where room = ${h.code}`).length).toBe(0);
});
