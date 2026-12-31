import type postgres from "npm:postgres@3.4.7";
import { accept, type Answer, claim, confirm, type Ctx, jump, MAX, next, type Player, type Pt, type Rec, start, type State, tick, view } from "./engine.ts";

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization, apikey, x-client-info", "access-control-allow-methods": "POST, OPTIONS" };
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } });
class E extends Error {}
const fail = (m: string): never => { throw new E(m); };
const hash = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const newToken = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
const clean = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const AWAY = 12000;

// deno-lint-ignore no-explicit-any
type Body = any;
export async function handle(req: Request, sql: postgres.Sql): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const b: Body = await req.json().catch(() => fail("bad_request"));
    if (b.op === "audio") return await audio(sql, b);
    return json(await sql.begin((tx) => run(tx as unknown as postgres.Sql, b)));
  } catch (e) {
    if (e instanceof E) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: "server" }, 500);
  }
}

async function audio(sql: postgres.Sql, b: Body) {
  const h = await hash(String(b.token));
  const [r] = await sql`select r.mime, r.data from nys.recordings r join nys.players p on p.room = r.room
    where p.token_hash = ${h} and r.id::text = ${String(b.id)} and (r.shared or r.player = p.id)`;
  if (!r) return json({ error: "not_found" }, 404);
  return new Response(new Uint8Array(r.data), { headers: { ...cors, "content-type": r.mime, "cache-control": "private, no-store" } });
}

async function load(sql: postgres.Sql, code: string): Promise<Ctx> {
  const [room] = await sql`select state from nys.rooms where code = ${code} for update`;
  if (!room) fail("no_room");
  const now = Date.now();
  const ps = await sql`select id, name, avatar, lang, ready, is_host, seat, extract(epoch from (now() - last_seen)) * 1000 as away from nys.players where room = ${code} order by seat`;
  const answers = await sql`select step, player, payload, ms from nys.answers where room = ${code}`;
  const recs = await sql`select id, player, step, shared from nys.recordings where room = ${code}`;
  return {
    state: room.state as State, now,
    players: ps.map((p) => ({ ...p, away: Number(p.away), on: Number(p.away) < AWAY })) as unknown as Player[],
    answers: answers as unknown as Answer[], recs: recs as unknown as Rec[],
  };
}
async function addPoints(sql: postgres.Sql, code: string, pts: Pt[]) {
  for (const p of pts) await sql`insert into nys.points ${sql({ room: code, player: p.player, key: p.key, step: p.step, round: p.round, pts: p.pts })} on conflict do nothing`;
}
/** Kaydet ve odadaki telefonlara "yenile" sinyali gönder (sinyal oyun bilgisi taşımaz). */
async function save(sql: postgres.Sql, code: string, c: Ctx) {
  const [r] = await sql`update nys.rooms set state = ${sql.json(c.state as never)}, version = version + 1 where code = ${code} returning version`;
  await sql`select realtime.send(${sql.json({ v: Number(r.version) })}::jsonb, 'sync', ${"room:" + code}, false)`;
}
async function points(sql: postgres.Sql, code: string) {
  return (await sql`select player, key, step, round, pts from nys.points where room = ${code}`) as unknown as Pt[];
}

async function run(sql: postgres.Sql, b: Body) {
  if (b.op === "create" || b.op === "join") return await enterRoom(sql, b);
  const h = await hash(String(b.token ?? ""));
  const [who] = await sql`select id, room from nys.players where token_hash = ${h}`;
  if (!who) fail("no_session");
  const code = who.room as string;
  await sql`select 1 from nys.rooms where code = ${code} for update`;
  await sql`update nys.players set last_seen = now() where id = ${who.id}`;
  const c = await load(sql, code);
  const me = c.players.find((p) => p.id === who.id) ?? fail("no_session");
  let dirty = false;
  // Süre dolmuşsa önce ilerlet; geç gelen cevap eski adıma yazılamaz.
  const t0 = tick(c);
  if (t0.changed) { await addPoints(sql, code, t0.pts); dirty = true; }

  const st = c.state, step = st.plan[st.idx], lobby = st.idx < 0;
  const host = () => { if (!me.is_host) fail("not_host"); };
  const reset = async () => { for (const t of ["answers", "points", "recordings"]) await sql`delete from ${sql("nys." + t)} where room = ${code}`; c.answers = []; c.recs = []; };
  switch (b.op) {
    case "state": break;
    case "me": {
      const lang = b.lang === "ru" ? "ru" : b.lang === "tr" ? "tr" : me.lang;
      // Oyun sırasında dil değişirse yarım kalan sorunun içeriği karışmasın
      if (lang !== me.lang && step && ["provA", "provB", "rec", "word"].includes(step.k)) fail("wait_lang");
      if (lobby && typeof b.ready === "boolean") me.ready = b.ready;
      me.lang = lang;
      await sql`update nys.players set lang = ${me.lang}, ready = ${me.ready} where id = ${me.id}`;
      dirty = true; break;
    }
    case "leave": case "kick": {
      if (!lobby) fail("in_game");
      if (b.op === "kick") host();
      const id = b.op === "kick" ? String(b.id) : me.id;
      if (b.op === "kick" && id === me.id) break;
      await sql`delete from nys.players where id::text = ${id} and room = ${code}`;
      c.players = c.players.filter((p) => p.id !== id);
      if (b.op === "leave") { await passHost(sql, c, true); await save(sql, code, c); return { left: true }; }
      dirty = true; break;
    }
    case "start":
      host(); if (!lobby) break;
      if (!c.players.every((p) => p.ready || p.is_host)) fail("not_ready");
      await reset(); start(c); dirty = true; break;
    case "answer": {
      if (lobby || b.step !== st.idx) break;
      const r = accept(c, me, b.p);
      if (!r) break;
      const ms = Math.max(0, c.now - st.start);
      const up = r.overwrite
        ? await sql`insert into nys.answers (room, step, player, payload, ms) values (${code}, ${st.idx}, ${me.id}, ${sql.json(r.payload)}, ${ms}) on conflict (room, step, player) do update set payload = excluded.payload, ms = excluded.ms returning 1`
        : await sql`insert into nys.answers (room, step, player, payload, ms) values (${code}, ${st.idx}, ${me.id}, ${sql.json(r.payload)}, ${ms}) on conflict do nothing returning 1`;
      if (up.length) {
        c.answers = c.answers.filter((a) => !(a.step === st.idx && a.player === me.id));
        c.answers.push({ step: st.idx, player: me.id, payload: r.payload, ms });
        if (step.k !== "word" || r.payload.done) dirty = true;
      }
      break;
    }
    case "claim": dirty = claim(c, me) || dirty; break;
    case "confirm": dirty = confirm(c, me, Number(b.id), !!b.y) || dirty; break;
    case "pause":
      host(); if (lobby || st.paused) break;
      st.paused = c.now; dirty = true; break;
    case "resume": {
      host(); if (!st.paused) break;
      const dt = c.now - st.paused; st.start += dt; st.end += dt; delete st.paused;
      st.agent?.claims?.forEach((x: { at: number }) => (x.at += dt));
      dirty = true; break;
    }
    case "skip":
      host(); if (lobby || st.paused || step.k === "end" || b.step !== st.idx) break;
      await addPoints(sql, code, next(c)); dirty = true; break;
    case "skipround":
      host(); if (lobby || st.paused || step.k === "end" || b.step !== st.idx) break;
      await addPoints(sql, code, jump(c)); dirty = true; break;
    case "again":
      host(); if (lobby || step.k !== "end") break;
      await reset(); c.state = { idx: -1, plan: [], start: 0, end: 0 };
      await sql`update nys.players set ready = false where room = ${code}`; c.players.forEach((p) => (p.ready = false));
      dirty = true; break;
    case "rec": {
      if (step?.k !== "rec" || b.step !== st.idx || st.paused) fail("closed");
      const mime = /^audio\/(mp4|webm|ogg|aac|mpeg)/.exec(String(b.mime))?.[0] ?? fail("bad_audio");
      if (String(b.data).length > 1_400_000) fail("too_big");
      const [r] = await sql`insert into nys.recordings (room, player, step, mime, data) values (${code}, ${me.id}, ${st.idx}, ${mime}, ${unb64(b.data) as never})
        on conflict (room, player, step) do update set id = gen_random_uuid(), mime = excluded.mime, data = excluded.data, shared = false returning id`;
      c.recs = c.recs.filter((x) => !(x.player === me.id && x.step === st.idx));
      c.recs.push({ id: r.id, player: me.id, step: st.idx, shared: false });
      break;
    }
    case "share": case "delrec":
      if (step?.k !== "rec" || b.step !== st.idx) fail("closed");
      if (b.op === "share") { await sql`update nys.recordings set shared = true where player = ${me.id} and step = ${st.idx}`; c.recs.forEach((r) => { if (r.player === me.id && r.step === st.idx) r.shared = true; }); }
      else { await sql`delete from nys.recordings where player = ${me.id} and step = ${st.idx}`; c.recs = c.recs.filter((r) => !(r.player === me.id && r.step === st.idx)); }
      dirty = true; break;
    default: fail("bad_op");
  }
  const t1 = tick(c);
  if (t1.changed) { await addPoints(sql, code, t1.pts); dirty = true; }
  if (await passHost(sql, c, false)) dirty = true;
  // Ses kayıtları yalnızca ilgili turda yaşar.
  const cur = c.state.plan[c.state.idx];
  if (cur && c.recs.length && (cur.r > 7 || (cur.r === 7 && cur.k === "board"))) { await sql`delete from nys.recordings where room = ${code}`; c.recs = []; }
  if (dirty) await save(sql, code, c);
  return { code, ...view(c, me, await points(sql, code)) };
}

/** Yönetici uzun süre koparsa yetki bağlı bir oyuncuya geçer. */
async function passHost(sql: postgres.Sql, c: Ctx, force: boolean) {
  const h = c.players.find((p) => p.is_host), n = c.players.find((p) => p.on && !p.is_host);
  if (!n || (h && !force && h.away < 45000)) return false;
  if (h) { h.is_host = false; await sql`update nys.players set is_host = false where id = ${h.id}`; }
  n.is_host = true; await sql`update nys.players set is_host = true where id = ${n.id}`;
  return true;
}

async function enterRoom(sql: postgres.Sql, b: Body) {
  const name = clean(b.name, 14), avatar = clean(b.avatar, 8), lang = b.lang === "ru" ? "ru" : "tr", token = newToken();
  if (!name || !avatar) fail("need_name");
  let code = String(b.code ?? "").replace(/\D/g, "");
  if (b.op === "create") {
    await sql`delete from nys.rooms where created_at < now() - interval '24 hours'`;
    const [n] = await sql`select count(*)::int as n from nys.rooms where created_at > now() - interval '1 hour'`;
    if (n.n > 60) fail("busy");
    for (let i = 0; ; i++) {
      code = String(10000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90000));
      if ((await sql`insert into nys.rooms (code) values (${code}) on conflict do nothing returning 1`).length) break;
      if (i > 8) fail("busy");
    }
  }
  const c = await load(sql, code);
  const same = c.players.find((p) => p.name.toLocaleLowerCase("tr") === name.toLocaleLowerCase("tr"));
  const h = await hash(token);
  if (same) {
    // Aynı isimle geri dönen, bağlantısı kopmuş oyuncu yerini ve puanını geri alır.
    if (same.on) fail("name_taken");
    await sql`update nys.players set token_hash = ${h}, last_seen = now(), lang = ${lang} where id = ${same.id}`;
  } else {
    if (c.state.idx >= 0) fail("started");
    if (c.players.length >= MAX) fail("full");
    const seat = [1, 2, 3, 4, 5, 6, 7].find((s) => !c.players.some((p) => p.seat === s))!;
    await sql`insert into nys.players (room, token_hash, name, avatar, lang, is_host, seat) values (${code}, ${h}, ${name}, ${avatar}, ${lang}, ${c.players.length === 0}, ${seat})`;
  }
  await save(sql, code, c);
  return { code, token };
}
