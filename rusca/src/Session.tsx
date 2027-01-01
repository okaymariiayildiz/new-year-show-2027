import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Play, Snail, Square, Volume2, X } from "lucide-react";
import { LESSONS, lessonById, ITEMS } from "./data.ts";
import type { Item, Listen, Turn } from "./data.ts";
import { again, answerIds, checkBuild, shuffle } from "./session.ts";
import type { Step } from "./session.ts";
import { norm, reading, show } from "./ru.ts";
import { addTime, dayNo, get, grade, set, useStore } from "./store.ts";
import { ding, noRussian, speak, speakAll, stop } from "./audio.ts";

export const Ru = ({ t, c = "ru" }: { t: string; c?: string }) => <span className={c} lang="ru">{show(t)}</span>;
export function Say({ t }: { t: string }) {
  const { read } = useStore(); if (!read) return null;
  return <span className="say">{reading(t).map((s, i) => (s.s ? <b key={i}>{s.t}</b> : s.t))}</span>;
}
export const WordRow = ({ w, right }: { w: Item; right?: React.ReactNode }) => (
  <button className="row" onClick={() => void speak(w.ru)} aria-label={`${w.tr}, dinle`}>
    <span className="main"><Ru t={w.ru} c="ruline" /> <Say t={w.ru} /><br /><span className="sub">{w.tr}{w.g && <> ({{ m: "eril", f: "dişil", n: "nötr" }[w.g]})</>}</span></span>{right ?? <Volume2 size={20} />}
  </button>);
type Fb = { kind: "good" | "bad" | "soso"; title: string; ru?: string; tr?: string; why?: string };

export function Session({ initial, lesson, from, onClose, onDone }: { initial: Step[]; lesson?: string; from?: { i: number; miss: string[]; ok: number; total: number }; onClose: () => void; onDone: (r: { ok: number; total: number; miss: string[] }) => void }) {
  const [steps, setSteps] = useState(initial), [i, setI] = useState(from?.i ?? 0), [fb, setFb] = useState<Fb | null>(null);
  const r = useRef({ ok: from?.ok ?? 0, total: from?.total ?? 0, miss: from?.miss ?? [] as string[], t: Date.now() });
  const body = useRef<HTMLDivElement>(null);
  const s = steps[i];
  useEffect(() => { body.current?.scrollTo(0, 0); return stop; }, [i]);
  const next = () => {
    addTime((Date.now() - r.current.t) / 1000); r.current.t = Date.now(); setFb(null);
    const { ok, total, miss } = r.current;
    if (i + 1 >= steps.length) { stop(); return onDone({ ok, total, miss }); }
    if (lesson) set({ resume: { lesson, i: i + 1, steps, ok, total, miss } });
    setI(i + 1);
  };
  const answer = (ok: boolean, f: Fb | null) => {
    const id = answerIds(s), retry = "retry" in s && s.retry;
    if (!retry) { r.current.total++; if (ok) r.current.ok++; else if (id) r.current.miss.push(id); }
    if (id && !retry) { const c = get().cards[id]; if (c && c.d <= dayNo()) grade(id, ok); else if (!ok && c) grade(id, false); }
    if (!ok) setSteps((a) => { const b = [...a]; b.splice(Math.min(i + 4, b.length), 0, again(s)); return b; });
    if (f) { ding(ok); setFb(f); } else next();
  };
  return (
    <section className="cover" aria-label="Ders">
      <div className="top"><button className="icon" aria-label="Kapat" onClick={() => { stop(); onClose(); }}><X size={24} /></button><div className="bar" role="progressbar" aria-valuenow={i} aria-valuemax={steps.length}><i style={{ width: `${(i / steps.length) * 100}%` }} /></div></div>
      <View key={i} s={s} body={body} locked={!!fb} next={next} answer={answer} />
      {fb && <div className={`fb ${fb.kind}`} role="status">
        <h3>{fb.title}</h3>{fb.ru && <p><Ru t={fb.ru} /> <Say t={fb.ru} /></p>}{fb.tr && <p>{fb.tr}</p>}{fb.why && <p>{fb.why}</p>}
        <button className={`btn ${fb.kind === "bad" ? "bad" : fb.kind === "good" ? "good" : ""}`} autoFocus onClick={next}>Devam</button></div>}
    </section>);
}
type P = { body: React.RefObject<HTMLDivElement | null>; locked: boolean; next: () => void; answer: (ok: boolean, f: Fb | null) => void };
function View({ s, ...p }: P & { s: Step }) {
  switch (s.k) {
    case "goal": { const l = lessonById(s.lesson); return <Shell p={p} btn="Başla">
      <p className="sub">{l.n}. ders</p><h1>{l.tr}</h1><p style={{ marginTop: 8 }}>{l.goal}.</p>
      <div className="list" style={{ marginTop: 22 }}>{[s.warm > 0 && `Isınma: eski derslerden ${s.warm} kelime`, l.letters.length > 0 && `${l.letters.length} yeni harf`, `${l.words.length} kelime`, l.sents.length > 0 && `${l.sents.length} günlük cümle`, l.scene && `Konuşma: ${l.scene.where}`, l.listen && `Dinleme: ${l.listen.title}`, "Kapanış: görmeden hatırla"].filter(Boolean).map((t) => <div className="row" key={t as string}><span className="main">{t}</span></div>)}</div>
      <p className="foot">Yanlış yaptıkların ders bitmeden yeniden karşına çıkar. Yarıda bırakırsan kaldığın yerden sürer.</p></Shell>; }
    case "letters": return <Shell p={p} btn="Devam"><p className="ask">Yeni harfler</p><p className="sub">Küçük ve büyük hâline bak, sesini oku.</p>
      {s.items.map((l) => <div className="note" key={l.ch} style={{ display: "flex", gap: 18, alignItems: "center" }}><Ru t={"ЬЪЫ".includes(l.ch) ? l.ch.toLowerCase() : `${l.ch} ${l.ch.toLowerCase()}`} c="ltrbig" /><div><b style={{ fontSize: 20 }}>{l.snd}</b><div className="sub">{l.tip}</div></div></div>)}</Shell>;
    case "words": return <Learn p={p} title="Yeni kelimeler" items={s.items} />;
    case "sents": return <Learn p={p} title="Günlük cümleler" items={s.items} />;
    case "note": { const n = lessonById(s.lesson).note; return <Shell p={p} btn="Anladım"><p className="sub">Nasıl çalışır?</p><p className="ask">{n.title}</p><div className="note"><div className="exs">{n.ex.map((e) => <button key={e} onClick={() => void speak(e)}><Volume2 size={20} /><span><Ru t={e} /> <Say t={e} /></span></button>)}</div><p>{n.text}</p></div></Shell>; }
    case "pick": return <Pick s={s} p={p} />;
    case "build": return <Build s={s} p={p} />;
    case "spell": return <Spell s={s} p={p} />;
    case "say": return <SayIt s={s} p={p} />;
    case "scene": return <Scene s={s} p={p} />;
    case "listen": return <ListenView l={lessonById(s.id).listen!} p={p} />;
  }
}
const Shell = ({ p, btn, children, disabled, onClick }: { p: P; btn?: string; disabled?: boolean; onClick?: () => void; children: React.ReactNode }) => <><div className="body" ref={p.body}>{children}</div>{btn && !p.locked && <div className="act"><button className="btn" disabled={disabled} onClick={onClick ?? p.next}>{btn}</button></div>}</>;

function Learn({ p, title, items }: { p: P; title: string; items: Item[] }) {
  useEffect(() => { void speakAll(items.map((x) => ({ ru: x.ru, who: "A" })), get().slow, () => {}); }, []);
  return <Shell p={p} btn="Devam"><p className="ask">{title}</p><p className="sub" style={{ marginBottom: 14 }}>Dokun, dinle, sesli tekrar et.</p><div className="list">{items.map((w) => <WordRow key={w.id} w={w} />)}</div></Shell>;
}
const Listener = ({ t }: { t: string }) => <div className="pair"><button className="play" aria-label="Dinle" onClick={() => void speak(t, false)}><Volume2 size={34} /></button><button className="mini" onClick={() => void speak(t, true)}><Snail size={18} />Yavaş</button></div>;

function Pick({ s, p }: { s: Extract<Step, { k: "pick" }>; p: P }) {
  const [sel, setSel] = useState<string | null>(null), mute = noRussian();
  const ear = !!s.audio && !s.ru && !s.tr;
  useEffect(() => { if (s.audio && !s.hide) void speak(s.audio); }, []);
  const choose = (t: string) => {
    if (sel) return; setSel(t); const ok = t === s.a;
    if (s.full || s.hide || s.opts[0].ru) { const say = s.opts[0].ru ? s.full ?? s.a : s.audio ?? ""; if (say.length > 1) void speak(say); }
    const fullRu = s.full && /[а-яё]/i.test(s.full);
    p.answer(ok, { kind: ok ? "good" : "bad", title: ok ? "Doğru" : "Doğrusu şu", ru: fullRu ? s.full : !ok && s.opts[0].ru ? s.a : undefined, tr: s.hide ? `${s.a}: ${s.full}` : !ok && !s.opts[0].ru ? s.a : fullRu ? s.tr : undefined, why: s.why });
  };
  const short = s.opts.length === 4 && s.opts.every((o) => o.t.replace("'", "").length <= 7);
  return <><div className="body" ref={p.body}><p className="ask">{s.ask}</p>
    <div className="prompt">{ear && !mute && <Listener t={s.audio!} />}{ear && mute && <Ru t={s.audio!} />}
      {s.ru && <Ru t={s.ru.replace("___", "____")} c={s.ru.length === 1 ? "ltr" : s.big ? "ru" : "ru mid"} />}
      {s.ru && s.audio && !s.hide && <button className="mini" onClick={() => void speak(s.audio!)}><Volume2 size={18} />Dinle</button>}
      {s.tr && <span className={s.ru ? "sub" : "tr"}>{s.tr}</span>}</div>
    <div className={`opts ${short ? "two" : ""}`}>{s.opts.map((o) => <button key={o.t} className={`opt ${sel ? (o.t === s.a ? "good" : o.t === sel ? "bad" : "dim") : ""}`} disabled={!!sel} onClick={() => choose(o.t)}>{o.ru ? <Ru t={o.t} c="" /> : o.t}</button>)}</div></div></>;
}
function Build({ s, p }: { s: Extract<Step, { k: "build" }>; p: P }) {
  const [got, setGot] = useState<number[]>([]), mute = noRussian(), ear = s.byEar && !mute;
  useEffect(() => { if (ear) void speak(s.ru); }, []);
  const check = () => {
    const c = checkBuild(s.ru, got.map((i) => s.bank[i])); void speak(s.ru);
    p.answer(c !== "no", { kind: c === "ok" ? "good" : c === "order" ? "soso" : "bad", title: c === "ok" ? "Doğru" : c === "order" ? "Kelimeler doğru, sıra farklı" : "Doğrusu şu", ru: s.ru, tr: s.tr, why: c === "order" ? "Rusçada sıra esnektir ama en doğal söyleyiş bu." : undefined });
  };
  return <Shell p={p} btn="Kontrol et" disabled={!got.length} onClick={check}><p className="ask">{ear ? "Duyduğun cümleyi kur" : "Rusça söyle"}</p>
    <div className="prompt">{ear ? <Listener t={s.ru} /> : <span className="tr mid">{s.tr}</span>}</div>
    <div className="slot" aria-label="Cümlen">{got.map((i) => <button key={i} className="tile" disabled={p.locked} style={{ opacity: 1 }} onClick={() => setGot(got.filter((x) => x !== i))}><Ru t={s.bank[i]} c="" /></button>)}</div>
    <div className="bank">{s.bank.map((w, i) => <button key={i} className="tile" disabled={got.includes(i) || p.locked} onClick={() => setGot([...got, i])}><Ru t={w} c="" /></button>)}</div></Shell>;
}
function Spell({ s, p }: { s: Extract<Step, { k: "spell" }>; p: P }) {
  const [got, setGot] = useState<number[]>([]), want = norm(s.ru);
  useEffect(() => { void speak(s.ru); }, []);
  const word = got.map((i) => s.bank[i]).join("");
  const check = () => { const ok = word === want; p.answer(ok, { kind: ok ? "good" : "bad", title: ok ? "Doğru" : "Doğrusu şu", ru: s.ru, tr: s.tr }); };
  return <Shell p={p} btn="Kontrol et" disabled={!got.length} onClick={check}><p className="ask">Harfleri sırala</p>
    <div className="prompt"><span className="tr">{s.tr}</span><button className="mini" onClick={() => void speak(s.ru)}><Volume2 size={18} />Dinle</button></div>
    <div className="slot" style={{ justifyContent: "center", minHeight: 72 }} aria-label="Kelimen">{got.map((i) => <button key={i} className="tile" disabled={p.locked} style={{ opacity: 1 }} onClick={() => setGot(got.filter((x) => x !== i))}>{s.bank[i]}</button>)}</div>
    <div className="bank">{s.bank.map((w, i) => <button key={i} className="tile" disabled={got.includes(i) || p.locked} onClick={() => setGot([...got, i])}>{w}</button>)}</div></Shell>;
}
function SayIt({ s, p }: { s: Extract<Step, { k: "say" }>; p: P }) {
  const [open, setOpen] = useState(false);
  return <><div className="body" ref={p.body}><p className="ask">Rusçasını sesli söyle</p><p className="sub">{open ? "Söylediğinle karşılaştır, kendine dürüst ol." : "Önce bakmadan söyle, sonra cevabı aç."}</p>
    <div className="prompt"><span className={`tr ${s.tr.length > 24 ? "mid" : ""}`}>{s.tr}</span>{open && <><Ru t={s.ru} /><Say t={s.ru} /><button className="mini" onClick={() => void speak(s.ru)}><Volume2 size={18} />Dinle</button></>}</div></div>
    <div className="act">{open ? <div className="opts two"><button className="btn soft" onClick={() => p.answer(false, null)}>Bilemedim</button><button className="btn" onClick={() => p.answer(true, null)}>Bildim</button></div> : <button className="btn" onClick={() => { setOpen(true); void speak(s.ru); }}>Cevabı göster</button>}</div></>;
}
function Scene({ s, p }: { s: Extract<Step, { k: "scene" }>; p: P }) {
  const [t, setT] = useState(0), [wrong, setWrong] = useState<number | null>(null), [done, setDone] = useState(false), [tr, setTr] = useState<Record<number, boolean>>({});
  const turns: Turn[] = s.turns, cur = turns[t], opts = useMemo(() => shuffle([cur.good, ...cur.bad]), [t]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!done) void speak(cur.npc.ru, get().slow, "B"); }, [t]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [t, wrong, done]);
  const pick = (ru: string, i: number) => {
    if (ru !== cur.good.ru) { ding(false); setWrong(i); return; }
    ding(true); setWrong(null);
    const said = speak(ru); setLocked(true);
    if (t + 1 < turns.length) void said.then(() => setTimeout(() => setT(t + 1), 450));
    if (t + 1 >= turns.length) setDone(true);
  };
  const [locked, setLocked] = useState(false); useEffect(() => setLocked(false), [t]);
  const w = wrong === null ? null : (opts[wrong] as Turn["bad"][number]);
  return <><div className="body" ref={p.body}><p className="ask">{s.who} ile konuş</p><p className="sub">{s.where}. Çevirisi için balona dokun.</p>
    <div className="chat">{turns.slice(0, t + 1).map((x, i) => <div key={i} style={{ display: "contents" }}>
      <button className="msg" onClick={() => { setTr({ ...tr, [i]: true }); void speak(x.npc.ru, get().slow, "B"); }}><Ru t={x.npc.ru} />{tr[i] && <div className="sub">{x.npc.tr}</div>}</button>
      {(i < t || done || locked) && <button className="msg me" onClick={() => void speak(x.good.ru)}><Ru t={x.good.ru} /><div className="sub">{x.good.tr}</div></button>}</div>)}<div ref={end} /></div></div>
    {done ? <div className="act"><button className="btn" onClick={p.next}>Devam</button></div> : !locked && <div className="act"><div className="opts">
      {w && <div className="warn" style={{ margin: 0 }} role="status"><b>{w.tr.startsWith("(") ? "Olmadı." : `“${w.tr}”`}</b> {w.why}</div>}
      {opts.map((o, i) => <button key={o.ru} className={`opt ${wrong === i ? "bad" : ""}`} onClick={() => pick(o.ru, i)}><Ru t={o.ru} c="" /></button>)}</div></div>}</>;
}
export function ListenView({ l, p }: { l: Listen; p: P }) {
  const mute = noRussian(); const [at, setAt] = useState(-1), [heard, setHeard] = useState(mute), [q, setQ] = useState(-1), [sel, setSel] = useState<string | null>(null);
  const opts = useMemo(() => (q >= 0 && q < l.qs.length ? shuffle([l.qs[q].a, ...l.qs[q].wrong]) : []), [q]);
  useEffect(() => stop, []);
  const play = (slow: boolean) => { if (at >= 0) { stop(); setAt(-1); return; } void speakAll(l.lines, slow, (i) => { setAt(i); if (i === -1 || i === l.lines.length - 1) setHeard(true); }); };
  const over = q >= l.qs.length;
  useEffect(() => { if (over) set({ heard: { ...get().heard, [l.id]: 1 } }); }, [over]);
  const Player = <div className="pair" style={{ justifyContent: "center", margin: "14px 0" }}><button className="play" disabled={mute} aria-label={at >= 0 ? "Durdur" : "Dinle"} onClick={() => play(false)}>{at >= 0 ? <Square size={28} fill="currentColor" /> : <Play size={34} fill="currentColor" />}</button><button className="mini" disabled={mute || at >= 0} onClick={() => play(true)}><Snail size={18} />Yavaş</button></div>;
  if (over || (mute && q < 0)) return <Shell p={p} btn={over ? "Bitir" : "Sorulara geç"} onClick={over ? undefined : () => setQ(0)}><p className="ask">{l.title}</p><p className="sub">{over ? "Şimdi metni izleyerek bir daha dinle. Satırlara dokunabilirsin." : "Telefonda Rusça ses yok, bu yüzden metni oku."}</p>{!mute && Player}
    <div className="chat" style={{ marginTop: 0 }}>{l.lines.map((x, i) => <button key={i} className={`msg ${x.who === "B" ? "me" : ""} ${at === i ? "now" : ""}`} onClick={() => { setAt(-1); void speak(x.ru, get().slow, x.who); }}><Ru t={x.ru} />{over && <div className="sub">{x.tr}</div>}</button>)}</div></Shell>;
  if (q < 0) return <Shell p={p} btn="Sorulara geç" disabled={!heard} onClick={() => { stop(); setAt(-1); setQ(0); }}><p className="ask">{l.title}</p><p className="sub">Metni görmeden dinle. Her kelimeyi değil, konuyu yakalamaya çalış.</p>
    <div className="prompt">{Player}<span className="sub" aria-live="polite">{at >= 0 ? `${at + 1}. replik, toplam ${l.lines.length}` : heard ? "İstersen bir daha dinle" : `${l.lines.length} replik`}</span></div></Shell>;
  const Q = l.qs[q];
  return <Shell p={p} btn={sel ? "Devam" : undefined} onClick={() => { stop(); setAt(-1); setSel(null); setQ(q + 1); }}><p className="ask">{Q.q}</p><div className="prompt">{Player}</div>
    <div className="opts">{opts.map((o) => <button key={o} disabled={!!sel} className={`opt ${sel ? (o === Q.a ? "good" : o === sel ? "bad" : "dim") : ""}`} onClick={() => { setSel(o); ding(o === Q.a); }}>{o}</button>)}</div></Shell>;
}
export function ListenCover({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useRef(Date.now()), body = useRef<HTMLDivElement>(null);
  const close = () => { addTime((Date.now() - t.current) / 1000); stop(); onClose(); };
  return <section className="cover"><div className="top"><button className="icon" aria-label="Kapat" onClick={close}><X size={24} /></button></div><ListenView l={lessonById(id).listen!} p={{ body, locked: false, next: close, answer: () => {} }} /></section>;
}
/** 60 saniyelik akıcılık turu: yalnız bilinen kelimeler */
export function Sprint({ pool, onClose }: { pool: Item[]; onClose: () => void }) {
  const mk = () => { const a = pool[Math.floor(Math.random() * pool.length)]; return { a, o: shuffle([a, ...shuffle(pool.filter((x) => x.tr !== a.tr)).slice(0, 2)]) }; };
  const [left, setLeft] = useState(60), [n, setN] = useState(0), [q, setQ] = useState(mk), [bad, setBad] = useState<string | null>(null), best = useRef(get().best);
  useEffect(() => { const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000); return () => clearInterval(t); }, []);
  const over = left === 0;
  useEffect(() => { if (over) { addTime(60); if (n > get().best) set({ best: n }); } }, [over]);
  const pick = (x: Item) => { if (bad) return; if (x.id === q.a.id) { ding(true); setN(n + 1); setQ(mk()); } else { ding(false); setBad(x.id); setTimeout(() => { setBad(null); setQ(mk()); }, 1100); } };
  return <section className="cover"><div className="top"><button className="icon" aria-label="Kapat" onClick={onClose}><X size={24} /></button><div className="bar"><i style={{ width: `${(left / 60) * 100}%`, transition: "width 1s linear" }} /></div><span className="val" style={{ minWidth: 26, textAlign: "right" }}>{left}</span></div>
    {over ? <><div className="body"><div className="prompt"><h1>{n} kelime</h1><p className="sub">{n > best.current ? "Yeni rekorun!" : `Rekorun ${best.current}`}</p></div></div><div className="act"><button className="btn" onClick={onClose}>Bitir</button></div></>
      : <div className="body"><p className="ask">{n} doğru</p><div className="prompt"><Ru t={q.a.ru} /></div><div className="opts">{q.o.map((x) => <button key={x.id} className={`opt ${bad ? (x.id === q.a.id ? "good" : x.id === bad ? "bad" : "dim") : ""}`} onClick={() => pick(x)}>{x.tr}</button>)}</div></div>}</section>;
}
export function Result({ r, title, lesson, onClose }: { r: { ok: number; total: number; miss: string[] }; title: string; lesson?: string; onClose: () => void }) {
  const miss = [...new Set(r.miss)].map((id) => ITEMS.get(id)).filter((x) => !!x), nx = lesson && LESSONS[lessonById(lesson).n];
  return <section className="cover"><div className="body" style={{ paddingTop: 60 }}><span style={{ color: "var(--green)" }}><Check size={52} strokeWidth={2.5} /></span><h1 style={{ marginTop: 10 }}>{title}</h1>
    <div className="stat"><div><b>{r.total ? Math.round((r.ok / r.total) * 100) : 100}%</b><span>ilk denemede doğru</span></div><div><b>{r.total}</b><span>soru</span></div></div>
    {miss.length > 0 && <><div className="sec" style={{ marginTop: 8 }}><h2>Bunlara dikkat</h2></div><div className="list">{miss.map((w) => <WordRow key={w.id} w={w} />)}</div></>}
    <p className="foot">{lesson ? <>Bu dersin kelimeleri yarın “Tekrar” bölümünde seni bekleyecek.{nx && <> Sıradaki ders: {nx.tr}.</>}</> : "Bildiklerin daha seyrek, bilemediklerin yarın yeniden gelir."}</p></div>
    <div className="act"><button className="btn" onClick={onClose}>Bitti</button></div></section>;
}
