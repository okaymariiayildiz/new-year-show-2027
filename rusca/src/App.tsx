import { useMemo, useState } from "react";
import { BookOpen, Check, ChevronRight, Headphones, Layers, Search, Settings, Sun, Timer, RotateCcw } from "lucide-react";
import { LESSONS, PACK_LIST, UNIT_LIST, WORDS, lessonById } from "./data.ts";
import type { Item } from "./data.ts";
import { PLAN } from "./plan.ts";
import { buildLesson, buildPack, buildReview, shuffle } from "./session.ts";
import type { Step } from "./session.ts";
import { plain } from "./ru.ts";
import { backup, dayNo, due, grade, nextLesson, restore, set, useStore } from "./store.ts";
import { noRussian, speak } from "./audio.ts";
import { ListenCover, Result, Session, Sprint, WordRow } from "./Session.tsx";

type Cover = { k: "run"; steps: Step[]; lesson?: string; pack?: string; title: string; from?: { i: number; miss: string[]; ok: number; total: number } } | { k: "result"; r: { ok: number; total: number; miss: string[] }; title: string; lesson?: string } | { k: "listen"; id: string } | { k: "sprint" };
const LEVELS = ["A1", "A2", "B1", "B2"] as const;
const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
export default function App() {
  const s = useStore(); const [tab, setTab] = useState(0), [cover, setCover] = useState<Cover | null>(null), [sheet, setSheet] = useState<"settings" | { pack: string } | null>(null);
  const wait = due(s), nx = nextLesson(s);
  const startLesson = (id: string) => {
    const l = lessonById(id), r = s.resume;
    if (r?.lesson === id && r.i < r.steps.length) return setCover({ k: "run", steps: r.steps, lesson: id, title: l.tr, from: r });
    setCover({ k: "run", steps: buildLesson(l, wait.filter((w) => w.src !== id)), lesson: id, title: l.tr });
  };
  const review = () => setCover({ k: "run", steps: buildReview(shuffle(wait.slice(0, 20))), title: "Tekrar bitti" });
  const startPack = (id: string) => { const p = PACK_LIST.find((x) => x.id === id)!; setSheet(null); setCover({ k: "run", steps: buildPack(p.words), pack: id, title: p.tr }); };
  const learn = (items: Item[]) => items.forEach((w) => { if (!(w.id in s.cards)) grade(w.id, true); });
  const finish = (c: Extract<Cover, { k: "run" }>, r: { ok: number; total: number; miss: string[] }) => {
    if (c.lesson) { const l = lessonById(c.lesson); learn([...l.words, ...l.sents]); set({ done: { ...s.done, [c.lesson]: dayNo() }, resume: undefined }); }
    if (c.pack) learn(PACK_LIST.find((x) => x.id === c.pack)!.words);
    setCover({ k: "result", r, title: c.lesson ? "Ders tamam" : c.pack ? "Paket tamam" : c.title, lesson: c.lesson });
  };
  const tabs = [["Bugün", Sun], ["Dersler", BookOpen], ["Dinleme", Headphones], ["Kelimeler", Layers]] as const;
  return <div className="app">
    <main className="page" key={tab} inert={!!cover || !!sheet}>
      {tab === 0 && <Today {...{ s, wait, nx, startLesson, review }} openSettings={() => setSheet("settings")} onSprint={() => setCover({ k: "sprint" })} />}
      {tab === 1 && <Lessons start={startLesson} />}
      {tab === 2 && <Listening open={(id) => setCover({ k: "listen", id })} />}
      {tab === 3 && <Vocab wait={wait.length} review={review} sprint={() => setCover({ k: "sprint" })} pack={(id) => setSheet({ pack: id })} />}
    </main>
    <nav className="tabs" inert={!!cover || !!sheet}>{tabs.map(([t, I], i) => <button key={t} className={tab === i ? "on" : ""} aria-current={tab === i ? "page" : undefined} onClick={() => setTab(i)}><I size={24} strokeWidth={tab === i ? 2.3 : 1.9} />{t}{i === 3 && wait.length > 0 && <span className="badge">{wait.length > 99 ? "99+" : wait.length}</span>}</button>)}</nav>
    {cover?.k === "run" && <Session initial={cover.steps} lesson={cover.lesson} from={cover.from} onClose={() => setCover(null)} onDone={(r) => finish(cover, r)} />}
    {cover?.k === "result" && <Result r={cover.r} title={cover.title} lesson={cover.lesson} onClose={() => setCover(null)} />}
    {cover?.k === "listen" && <ListenCover id={cover.id} onClose={() => setCover(null)} />}
    {cover?.k === "sprint" && <Sprint pool={known(s.cards)} onClose={() => setCover(null)} />}
    {sheet === "settings" && <SettingsSheet close={() => setSheet(null)} />}
    {sheet && sheet !== "settings" && <PackSheet id={sheet.pack} close={() => setSheet(null)} start={startPack} />}
  </div>;
}
const known = (cards: Record<string, unknown>) => WORDS.filter((w) => w.id in cards);
const Head = ({ t, sub, right }: { t: string; sub?: string; right?: React.ReactNode }) => <header className="head"><div>{sub && <div className="sub">{sub}</div>}<h1>{t}</h1></div>{right}</header>;
const Warn = () => (noRussian() ? <div className="warn">Bu cihazda Rusça ses bulunamadı, dersler sessiz ilerler. iPhone'da Ayarlar, Erişilebilirlik, Seslendirilen İçerik, Sesler bölümünden Rusça ekleyebilirsin.</div> : null);

function Today({ s, wait, nx, startLesson, review, openSettings, onSprint }: { s: ReturnType<typeof useStore>; wait: Item[]; nx?: (typeof LESSONS)[number]; startLesson: (id: string) => void; review: () => void; openSettings: () => void; onSprint: () => void }) {
  const now = new Date(), t = dayNo(now), wd = (now.getDay() + 6) % 7, n = known(s.cards).length, go = nx && s.resume?.lesson === nx.id;
  return <><Head t="Bugün" sub={now.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })} right={<button className="icon" aria-label="Ayarlar" onClick={openSettings}><Settings size={25} /></button>} />
    <Warn />
    {nx ? <button className="next" onClick={() => startLesson(nx.id)}><div className="k">A1, {nx.n}. ders</div><h2>{nx.tr}</h2><p>{nx.goal}</p><span className="btn">{go ? "Kaldığın yerden sür" : n ? "Derse başla" : "İlk derse başla"}</span></button>
      : <div className="next"><h2>A1 tamam</h2><p>Tekrar ve kelime paketleriyle bilgini taze tut. A2 dersleri hazırlanıyor.</p></div>}
    <div className="sec"><h2>Günlük çalışma</h2></div>
    <div className="list">
      <button className="row ic" disabled={!wait.length} onClick={review}><span className={`sq ${wait.length ? "on" : ""}`}><RotateCcw size={17} /></span><span className="main">Tekrar<div className="sub">{wait.length ? "Unutmadan önce hatırla" : n ? "Bugünlük tekrar yok" : "İlk dersten sonra açılır"}</div></span>{wait.length > 0 && <span className="val">{wait.length}</span>}<ChevronRight size={18} /></button>
      <button className="row ic" disabled={n < 6} onClick={onSprint}><span className={`sq ${n >= 6 ? "on" : ""}`}><Timer size={17} /></span><span className="main">60 saniyelik hız turu<div className="sub">{n < 6 ? "İlk dersten sonra açılır" : s.best ? `Rekorun ${s.best} kelime` : "Bildiklerini hızlandır"}</div></span><ChevronRight size={18} /></button>
    </div>
    <div className="sec"><h2>Bu hafta</h2><span className="sub">{Math.round((s.days[t] ?? 0) / 60)} dk bugün</span></div>
    <div className="list week">{DAYS.map((d, i) => { const on = (s.days[t - wd + i] ?? 0) >= 60; return <div key={d} className={`${on ? "on" : ""} ${i === wd ? "today" : ""}`}>{d}<i>{on && <Check size={17} strokeWidth={3} />}</i></div>; })}</div>
    <p className="foot">{n} kelime çalıştın. A1 sınavının kelime listesi 780 kelimeye kadar çıkar, bu bölümde {WORDS.length} kelime var.</p></>;
}
function Lessons({ start }: { start: (id: string) => void }) {
  const s = useStore(), [lv, setLv] = useState<(typeof LEVELS)[number]>("A1"), nx = nextLesson(s), [ask, setAsk] = useState<string | null>(null);
  return <><Head t="Dersler" /><div className="seg" role="tablist">{LEVELS.map((l) => <button key={l} role="tab" aria-selected={lv === l} className={lv === l ? "on" : ""} onClick={() => setLv(l)}>{l}</button>)}</div>
    {lv === "A1" ? UNIT_LIST.map((u) => <section key={u.name}><div className="sec"><h2>{u.name}</h2><span className="sub">{u.lessons.filter((l) => s.done[l.id]).length}/{u.lessons.length}</span></div>
      <div className="list">{u.lessons.map((l) => { const d = !!s.done[l.id], cur = nx?.id === l.id, later = !d && !cur; return <div key={l.id} style={{ display: "contents" }}><button className="row ic" onClick={() => (later && ask !== l.id ? setAsk(l.id) : start(l.id))}><span className={`sq ${d ? "ok" : cur ? "on" : ""}`}>{d ? <Check size={18} strokeWidth={3} /> : l.n}</span><span className="main">{l.tr}<div className="sub">{ask === l.id ? <span className="link">Önceki dersler bitmedi. Yine de açmak için dokun.</span> : l.goal}</div></span><ChevronRight size={18} /></button></div>; })}</div></section>)
      : <><div className="warn" style={{ marginTop: 16 }}><b>{lv} dersleri henüz yazılmadı.</b> Aşağıda ders planı var. Dersler hazır oldukça burada açılacak.</div>
        <p style={{ margin: "0 4px 12px" }}><b>{PLAN[lv].aim}.</b> <span className="val">Hedef, yaklaşık {PLAN[lv].words} kelime.</span></p>
        <div className="list">{PLAN[lv].units.map((u) => <div className="row" key={u.t}><span className="main"><b style={{ fontWeight: 600 }}>{u.t}</b><div>{u.can}</div><div className="sub">{u.gram}</div></span></div>)}</div></>}</>;
}
function Listening({ open }: { open: (id: string) => void }) {
  const s = useStore();
  return <><Head t="Dinleme" /><Warn /><p className="val" style={{ margin: "0 4px 14px" }}>Kısa günlük konuşmalar. Önce metinsiz dinle, soruları cevapla, sonra metni aç.</p>
    {UNIT_LIST.slice(1).map((u) => <section key={u.name}><div className="sec"><h2>{u.name}</h2></div><div className="list">{u.lessons.filter((l) => l.listen).map((l) => <button className="row ic" key={l.id} onClick={() => open(l.id)}><span className={`sq ${s.heard[l.id] ? "ok" : ""}`}>{s.heard[l.id] ? <Check size={18} strokeWidth={3} /> : <Headphones size={16} />}</span><span className="main">{l.listen!.title}<div className="sub">{s.done[l.id] ? l.tr : `${l.n}. dersin kelimeleriyle`}</div></span><ChevronRight size={18} /></button>)}</div></section>)}</>;
}
const fold = (x: string) => x.toLocaleLowerCase("tr").replace(/ё/g, "е");
function Vocab({ wait, review, sprint, pack }: { wait: number; review: () => void; sprint: () => void; pack: (id: string) => void }) {
  const s = useStore(), [q, setQ] = useState(""), k = known(s.cards);
  const hit = useMemo(() => { const f = fold(q.trim()); return f ? WORDS.filter((w) => fold(w.tr).includes(f) || fold(plain(w.ru)).includes(f)).slice(0, 40) : []; }, [q]);
  return <><Head t="Kelimeler" /><label className="search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Türkçe ya da Rusça ara" aria-label="Kelime ara" autoCorrect="off" autoCapitalize="off" /></label>
    {q.trim() ? <div className="list" style={{ marginTop: 16 }}>{hit.length ? hit.map((w) => <WordRow key={w.id} w={w} />) : <div className="row val">Bu kelime A1 listesinde yok.</div>}</div> : <>
      {wait > 0 && <button className="btn" style={{ marginTop: 16 }} onClick={review}>{Math.min(wait, 20)} kartı tekrar et</button>}
      {k.length >= 6 && <button className="btn soft" style={{ marginTop: 10 }} onClick={sprint}>60 saniyelik hız turu</button>}
      <div className="sec"><h2>Konu paketleri</h2></div><div className="list">{PACK_LIST.map((p) => { const n = p.words.filter((w) => w.id in s.cards).length; return <button className="row" key={p.id} onClick={() => pack(p.id)}><span className="main">{p.tr}</span><span className="val">{n ? `${n}/${p.words.length}` : p.words.length}</span><ChevronRight size={18} /></button>; })}</div>
      {k.length > 0 && <><div className="sec"><h2>Çalıştıkların</h2><span className="sub">{k.length}</span></div><div className="list">{k.slice(-60).reverse().map((w) => <WordRow key={w.id} w={w} />)}</div></>}</>}</>;
}
const Sheet = ({ t, close, children }: { t: string; close: () => void; children: React.ReactNode }) => <><div className="sheetbg" onClick={close} /><section className="sheet" role="dialog" aria-modal="true" aria-label={t}><div className="tt"><span /><b>{t}</b><button onClick={close}>Bitti</button></div>{children}</section></>;
function PackSheet({ id, close, start }: { id: string; close: () => void; start: (id: string) => void }) {
  const p = PACK_LIST.find((x) => x.id === id)!;
  return <Sheet t={p.tr} close={close}><button className="btn" style={{ marginBottom: 16 }} onClick={() => start(id)}>Kartlarla çalış</button><div className="list">{p.words.map((w) => <WordRow key={w.id} w={w} />)}</div></Sheet>;
}
const Toggle = ({ t, sub, on, set: f }: { t: string; sub?: string; on: boolean; set: (v: boolean) => void }) => <div className="row"><span className="main">{t}{sub && <div className="sub">{sub}</div>}</span><button className="sw" role="switch" aria-checked={on} aria-label={t} onClick={() => f(!on)} /></div>;
function SettingsSheet({ close }: { close: () => void }) {
  const s = useStore(), [code, setCode] = useState(""), [msg, setMsg] = useState("");
  const copy = async () => { const c = backup(); try { await navigator.clipboard.writeText(c); setMsg("Kod kopyalandı. Notlar'a yapıştırıp sakla."); } catch { setCode(c); setMsg("Kodu aşağıdan elle kopyala."); } };
  return <Sheet t="Ayarlar" close={close}><div className="list">
    <Toggle t="Okunuşu göster" sub="Türkçe harflerle yaklaşık okunuş" on={s.read} set={(read) => set({ read })} /><Toggle t="Yavaş konuş" on={s.slow} set={(slow) => { set({ slow }); void speak("здра'вствуйте", slow); }} /></div>
    <p className="foot">Okunuş bir başlangıç desteğidir. Kiril'e alışınca kapat. Kalın ünlü vurguludur, ’ işareti önündeki ünsüzü inceltir.</p>
    <div className="sec"><h2>Nasıl öğretiyor?</h2></div><div className="list">
      {[["Aralıklı tekrar", "Bildiğin kelime 1, 3, 7, 16, 35, 90 gün sonra döner. 48 deneyi birleştiren araştırma, aralıklı çalışmanın dil öğreniminde belirgin fark yarattığını gösteriyor (Kim ve Webb, 2022)."], ["Bakmadan hatırlama", "Cevabı görmeden önce kendin söylersin. Yanlışların aynı derste geri gelir."], ["Dört kol", "Anlayarak dinleme, kendini ifade etme, dil bilgisi ve akıcılık birlikte ilerler (Paul Nation'ın dört kol ilkesi)."], ["Türkçeden yola çıkma", "Kurallar, Türkçede bildiğin karşılığıyla ve bir nedenle açıklanır."]].map(([a, b]) => <div className="row" key={a}><span className="main">{a}<div className="sub">{b}</div></span></div>)}</div>
    <div className="sec"><h2>İlerlemeni sakla</h2></div><div className="list"><button className="row link" onClick={() => void copy()}>Yedek kodu kopyala</button></div>
    <textarea rows={3} style={{ marginTop: 10 }} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Yedek kodu buraya yapıştır" aria-label="Yedek kodu" />
    {code.trim() && <button className="btn soft" style={{ marginTop: 8 }} onClick={() => setMsg(restore(code) ? "İlerlemen geri yüklendi." : "Bu kod okunamadı. Tamamını yapıştırdığından emin ol.")}>Koddan geri yükle</button>}
    <p className="foot" role="status">{msg || "İlerleme yalnız bu telefonda durur. Safari, uzun süre girmediğin sitelerin kaydını silebilir. Paylaş menüsünden Ana Ekrana Ekle dersen bu risk azalır. Oradaki uygulama kaydı ayrı tuttuğu için ilerlemeni yedek kodla taşı."}</p></Sheet>;
}
