import { Component, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Crown, LogOut, Menu, Pause, Play, Share2, FastForward, SkipForward, Volume2, VolumeX, WifiOff, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { call, useGame, type Act, type Lang, type P, type Session, type View } from "./game";
import { Backdrop, Clock, Ctx, Face, Key, ROUNDS, ScorePop } from "./ui";
import * as R from "./rounds";
import { play, setSound, soundOn } from "./sound";

const AV = ["🦊", "🐼", "🦁", "🐯", "🐸", "🐙", "🦄", "🐧", "🦉", "🐻", "🐱", "🐶", "🎅", "🧑‍🎄", "⛄", "🤖", "👽", "👑"];
const ERR: Record<string, [string, string]> = {
  no_room: ["Bu kodla bir oda yok. Kodu kontrol et.", "Комнаты с таким кодом нет. Проверь код."], full: ["Oda dolu: 7 oyuncu tamam.", "Комната полна: уже 7 игроков."],
  started: ["Oyun başlamış. Daha önce oynuyorsan aynı ismi yaz.", "Игра уже идёт. Если ты играл, введи то же имя."], name_taken: ["Bu isim kullanılıyor. Başka bir isim yaz. Telefonun koptuysa 15 saniye sonra yeniden dene.", "Имя занято. Выбери другое. Если связь прервалась, повтори через 15 секунд."],
  no_session: ["Oturumun kapanmış. Oda koduyla yeniden katıl.", "Сессия закрыта. Войди снова по коду."], network: ["İnternete ulaşılamıyor. Bağlantını kontrol et.", "Нет интернета. Проверь соединение."],
  not_ready: ["Herkes hazır olmalı.", "Все должны быть готовы."], wait_lang: ["Dili bu sorudan sonra değiştirebilirsin.", "Язык можно сменить после этого вопроса."],
};

export default function App() {
  const g = useGame();
  const { view: v } = g;
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("nys-lang") as Lang) || (navigator.language.startsWith("ru") ? "ru" : "tr"));
  const L = v?.lang ?? lang, t = (a: string, b: string) => (L === "tr" ? a : b);
  useEffect(() => { document.documentElement.lang = L; localStorage.setItem("nys-lang", L); }, [L]);
  useEffect(() => { if (!g.error) return; const x = setTimeout(() => g.setError(null), 5000); return () => clearTimeout(x); }, [g.error]); // eslint-disable-line react-hooks/exhaustive-deps
  const err = g.error ? ERR[g.error] ?? ["Bir şey ters gitti, yeniden dene.", "Что-то пошло не так, попробуй ещё."] : null;
  return (
    <div className="stage flex flex-col" data-r={v?.step?.r ?? 0}>
      <Backdrop r={v?.step?.r ?? 0} />
      <div className="pt-safe mx-auto flex min-h-0 w-full max-w-[520px] flex-1 flex-col">
        {!g.session ? <Home lang={lang} setLang={setLang} t={t} enter={g.setSession} fail={g.setError} /> : !v ? <div className="m-auto text-center text-xl"><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }} className="mx-auto mb-4 w-fit text-6xl">❄️</motion.div>{t("Odaya giriliyor…", "Входим в комнату…")}</div>
          : v.step ? <Game v={v} act={g.act} t={t} session={g.session} /> : <Lobby v={v} act={g.act} t={t} leave={() => g.setSession(null)} />}
      </div>
      <AnimatePresence>
        {err && <motion.div key="e" role="alert" initial={{ y: -90 }} animate={{ y: 0 }} exit={{ y: -140 }} className="absolute inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-50 mx-auto flex max-w-[480px] items-center gap-3 rounded-2xl bg-white p-4 text-lg font-semibold text-plum shadow-2xl"><span className="flex-1">{t(err[0], err[1])}</span><button aria-label={t("Kapat", "Закрыть")} className="grid size-11 place-items-center" onClick={() => g.setError(null)}><X /></button></motion.div>}
        {g.offline && <motion.div key="o" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} className="absolute inset-x-0 bottom-0 z-50 flex items-center justify-center gap-2 bg-xred p-3 pb-safe text-lg font-bold"><WifiOff className="size-6" />{t("Bağlantı koptu, yeniden bağlanıyor…", "Связь потеряна, подключаемся…")}</motion.div>}
      </AnimatePresence>
    </div>
  );
}
type T = (a: string, b: string) => string;
function SoundButton({ t }: { t: T }) {
  const [on, set] = useState(soundOn);
  return <button aria-pressed={on} aria-label={on ? t("Sesi kapat", "Выключить звук") : t("Sesi aç", "Включить звук")} onClick={() => { setSound(!on); set(!on); }} className="grid size-12 shrink-0 place-items-center rounded-full bg-black/30 active:scale-90">{on ? <Volume2 className="size-6" /> : <VolumeX className="size-6 text-white/60" />}</button>;
}
const LangPick = ({ lang, set }: { lang: Lang; set: (l: Lang) => void }) => (
  <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Dil / Язык">{(["tr", "ru"] as const).map((l) => <button key={l} aria-pressed={lang === l} onClick={() => { play("tap"); set(l); }} className={cn("relative h-16 rounded-2xl text-xl font-bold transition", l === "tr" ? "cloth-tr" : "cloth-ru", lang === l ? "ring-4 ring-white" : "opacity-55")}>{l === "tr" ? "Türkçe" : "Русский"}{lang === l && <Check className="absolute top-1/2 right-3 size-6 -translate-y-1/2" strokeWidth={3} />}</button>)}</div>
);

function Home({ lang, setLang, t, enter, fail }: { lang: Lang; setLang: (l: Lang) => void; t: T; enter: (s: Session) => void; fail: (e: string) => void }) {
  const url = new URLSearchParams(location.search).get("oda") ?? "";
  const [name, setName] = useState(localStorage.getItem("nys-name") ?? ""), [av, setAv] = useState(() => localStorage.getItem("nys-av") || AV[Math.floor(Math.random() * 12)]), [code, setCode] = useState(url.replace(/\D/g, "").slice(0, 5)), [mode, setMode] = useState<"" | "create" | "join">(url ? "join" : ""), [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); localStorage.setItem("nys-name", name.trim()); localStorage.setItem("nys-av", av);
    try { const r = await call<Session>({ op: mode, name, avatar: av, lang, code }); play("start"); history.replaceState(null, "", location.pathname); enter({ code: r.code, token: r.token }); } catch (e) { fail((e as Error).message); } finally { setBusy(false); }
  };
  if (!mode) return (
    <div className="pb-safe flex min-h-0 flex-1 flex-col px-5">
      <div className="flex justify-end"><SoundButton t={t} /></div>
      <div className="my-auto grid justify-items-center">
        <Midnight />
        <h1 className="show -mt-2 text-center text-[45px]"><span className="block">NEW YEAR</span><span className="block text-gold">SHOW 2027</span></h1>
        <p className="pt-4 text-center text-xl">{t("Herkesin telefonu var, şampiyon tek", "Телефон у каждого, чемпион один")}</p>
      </div>
      <div className="grid gap-4"><LangPick lang={lang} set={setLang} /><Key tone="gold" className="min-h-[72px] text-2xl" onClick={() => setMode("join")}>{t("Odaya katıl", "Войти в комнату")}</Key><Key tone="red" onClick={() => setMode("create")}>{t("Yeni oda kur", "Создать комнату")}</Key></div>
    </div>
  );
  const ok = name.trim() && (mode === "create" || code.length === 5);
  return (
    <form className="pb-safe scroll flex min-h-0 flex-1 flex-col gap-5 px-5" onSubmit={(e) => { e.preventDefault(); if (ok && !busy) void go(); }}>
      <div className="flex items-center gap-2"><button type="button" onClick={() => setMode("")} aria-label={t("Geri", "Назад")} className="grid size-12 place-items-center rounded-full bg-black/30"><X /></button><h1 className="show flex-1 text-center text-2xl">{mode === "create" ? t("Yeni oda", "Новая комната") : t("Odaya katıl", "Войти в комнату")}</h1><span className="size-12" /></div>
      {mode === "join" && <label className="grid gap-2 text-lg font-semibold">{t("Oda kodu", "Код комнаты")}<Input inputMode="numeric" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="00000" className="show h-20 rounded-[22px] border-0 bg-white text-center text-[42px] tracking-[.2em] text-plum placeholder:text-plum/20 md:text-[42px]" /></label>}
      <LangPick lang={lang} set={setLang} />
      <label className="grid gap-2 text-lg font-semibold">{t("İsmin", "Твоё имя")}<Input value={name} maxLength={14} autoComplete="given-name" enterKeyHint="done" onChange={(e) => setName(e.target.value)} className="h-16 rounded-[20px] border-0 bg-white px-5 text-2xl font-bold text-plum md:text-2xl" /></label>
      <div><p className="pb-2 text-lg font-semibold">{t("Avatarın", "Твой аватар")}</p><div className="grid grid-cols-6 gap-2">{AV.map((a) => <button type="button" key={a} aria-label={a} aria-pressed={av === a} onClick={() => { play("tap"); setAv(a); }} className={cn("aspect-square rounded-2xl text-[32px] leading-none transition active:scale-90", av === a ? "scale-105 bg-gold" : "bg-white/12")}>{a}</button>)}</div></div>
      <Key type="submit" tone="gold" disabled={!ok || busy} className={cn("mt-auto shrink-0", (!ok || busy) && "opacity-50")}>{busy ? t("Bekle…", "Подожди…") : mode === "create" ? t("Odayı kur", "Создать") : t("Katıl", "Войти")}</Key>
    </form>
  );
}
/** Açılış: gece yarısına yürüyen saat */
const Midnight = () => (
  <svg viewBox="0 0 220 220" className="w-[min(58vw,30vh)]" aria-hidden>
    <circle cx="110" cy="110" r="98" fill="#e5173f" /><circle cx="110" cy="110" r="80" fill="#14092f" />
    {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; return <motion.circle key={i} cx={110 + 89 * Math.cos(a)} cy={110 + 89 * Math.sin(a)} r="5.5" fill="#ffc83d" animate={{ opacity: [1, 0.25, 1] }} transition={{ duration: 1.4, repeat: Infinity, delay: (i % 2) * 0.7 }} />; })}
    <motion.path d="M110 110V72" stroke="#fff" strokeWidth="9" strokeLinecap="round" style={{ transformOrigin: "110px 110px" }} initial={{ rotate: -60 }} animate={{ rotate: -2 }} transition={{ duration: 2.2, ease: "easeOut" }} />
    <motion.path d="M110 110V50" stroke="#ffc83d" strokeWidth="6" strokeLinecap="round" style={{ transformOrigin: "110px 110px" }} initial={{ rotate: -390 }} animate={{ rotate: -14 }} transition={{ duration: 2.2, ease: "easeOut" }} />
    <circle cx="110" cy="110" r="9" fill="#fff" />
  </svg>
);

function Lobby({ v, act, t, leave }: { v: View; act: Act; t: T; leave: () => void }) {
  const me = v.players.find((p) => p.id === v.me)!, link = `${location.origin}/?oda=${v.code}`, [copied, setCopied] = useState(false), n = v.players.length, wait = v.players.filter((p) => !p.ready && !p.host).length;
  const share = async () => { try { if (navigator.share) { await navigator.share({ title: "NEW YEAR SHOW 2027", text: t(`Oda kodu: ${v.code}`, `Код комнаты: ${v.code}`), url: link }); return; } await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* vazgeçti */ } };
  const count = n; useEffect(() => { play("tap"); }, [count]);
  return (
    <div className="pb-safe scroll flex min-h-0 flex-1 flex-col px-4">
      <div className="flex items-center justify-between"><button aria-label={t("Odadan çık", "Выйти")} onClick={async () => { await act("leave"); leave(); }} className="grid size-12 place-items-center rounded-full bg-black/30"><LogOut className="size-5" /></button><p className="text-lg font-semibold">{t("Oda kodu", "Код комнаты")}</p><SoundButton t={t} /></div>
      <div className="flex items-center justify-center gap-4 pt-1 pb-3">
        <Dialog><DialogTrigger asChild><button aria-label={t("QR kodu büyüt", "Увеличить QR-код")} className="rounded-2xl bg-white p-2"><QRCodeSVG value={link} size={82} fgColor="#1a0b45" /></button></DialogTrigger>
          <DialogContent className="rounded-[28px] border-0 bg-white text-plum" showCloseButton={false}><DialogHeader><DialogTitle className="show text-center text-2xl">{t("Kamerayla okut", "Наведи камеру")}</DialogTitle><DialogDescription className="text-center text-lg text-plum">{t("Ya da şu kodu yaz:", "Или введи код:")} <b>{v.code}</b></DialogDescription></DialogHeader><QRCodeSVG value={link} className="h-auto w-full" fgColor="#1a0b45" /></DialogContent></Dialog>
        <div className="grid gap-2"><p className="show text-[42px] leading-none tracking-wide text-gold" data-testid="code">{v.code}</p><button onClick={() => void share()} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white/15 px-4 text-lg font-bold active:scale-95">{copied ? <Check className="size-5" /> : "share" in navigator ? <Share2 className="size-5" /> : <Copy className="size-5" />}{copied ? t("Kopyalandı", "Скопировано") : t("Davet et", "Пригласить")}</button></div>
      </div>
      <Garland v={v} t={t} me={me} act={act} />
      <div className="mt-auto grid gap-3.5 pt-4"><LangPick lang={v.lang} set={(l) => void act("me", { lang: l })} />
        {me.host ? <Key tone={!wait ? "gold" : "ghost"} disabled={wait > 0} className="min-h-[72px] text-2xl" onClick={() => void act("start")}>{wait ? t(`${wait} kişi hazır değil`, `Не готовы: ${wait}`) : n > 1 ? t(`${n} kişiyle başlat!`, `Начать! Игроков: ${n}`) : t("Tek başına dene", "Попробовать одному")}</Key>
          : <Key tone={me.ready ? "green" : "gold"} className="min-h-[72px] text-2xl" onClick={() => void act("me", { ready: !me.ready })}>{me.ready ? <><Check strokeWidth={3} />{t("Hazırsın", "Ты готов")}</> : t("Hazırım", "Я готов")}</Key>}
      </div>
    </div>
  );
}
/** Işık zincirinde 7 yılbaşı topu: her oyuncu katıldıkça biri dolar. */
function Garland({ v, t, me, act }: { v: View; t: T; me: P; act: Act }) {
  const col = ["#e5173f", "#ffc83d", "#7d4bff", "#1e9bff", "#19c37d", "#ff7a1a", "#ff4fa3"];
  const Ball = ({ i }: { i: number }) => { const p = v.players[i]; return (
    <motion.div className="relative grid w-[82px] justify-items-center" style={{ transformOrigin: "50% -14px" }} animate={{ rotate: [-2.5, 2.5, -2.5] }} transition={{ duration: 3.4, repeat: Infinity, delay: i * 0.37, ease: "easeInOut" }}>
      <span className="h-4 w-0.5 bg-gold" /><span className="h-2.5 w-5 rounded-t bg-gold" />
      <motion.span key={p?.id ?? "x"} initial={p ? { scale: 0.2 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 12 }} className={cn("relative grid size-[70px] place-items-center rounded-full text-[40px] leading-none", !p && "border-[3px] border-dashed border-white/35")} style={p ? { background: `radial-gradient(circle at 32% 26%, #ffffffa0, ${col[i]} 34%, color-mix(in oklab, ${col[i]} 60%, #000))`, opacity: p.on ? 1 : 0.45 } : {}}>
        {p?.avatar}
        {p?.host && <Crown className="absolute -top-2 -left-1 size-6 -rotate-12 fill-gold text-plum" />}
        {p && (p.ready || p.host) && <span className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full border-2 border-plum bg-[#19c37d]"><Check className="size-4" strokeWidth={4} /></span>}
        {p && !p.on && <WifiOff className="absolute -right-1 -bottom-1 size-7 rounded-full bg-zinc-600 p-1" />}
      </motion.span>
      <span className={cn("max-w-full truncate pt-1.5 text-base font-bold", !p && "font-normal text-white/50")}>{p ? p.name : t("Boş", "Пусто")}</span>
      {p && <span className={cn("rounded px-1.5 text-xs font-bold", p.lang === "tr" ? "bg-[#c2142f]" : "bg-[#1652bf]")}>{p.lang === "tr" ? "Türkçe" : "Русский"}</span>}
      {p && me.host && p.id !== me.id && <button aria-label={t(`${p.name} oyuncusunu çıkar`, `Удалить: ${p.name}`)} onClick={() => void act("kick", { id: p.id })} className="absolute -top-1 -right-2 grid size-11 place-items-center"><span className="grid size-6 place-items-center rounded-full bg-black/60"><X className="size-4" /></span></button>}
    </motion.div>); };
  return <div className="my-auto grid gap-2.5 py-1">{[[0, 1, 2, 3], [4, 5, 6]].map((r) => <div key={r[0]} className="relative flex justify-center gap-1.5"><svg className="absolute inset-x-0 -top-1 h-4 w-full" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden><path d="M0 0Q50 12 100 0" fill="none" stroke="#ffc83d" strokeOpacity=".6" strokeWidth="1.500" vectorEffect="non-scaling-stroke" /></svg>{r.map((i) => <Ball key={i} i={i} />)}</div>)}</div>;
}

const TIMED = ["mc", "free", "freeV", "prep", "act", "vote", "word", "wordV", "agent", "provA", "provB", "rec", "rate"];
function Game({ v, act, t, session }: { v: View; act: Act; t: T; session: Session }) {
  const s = v.step!, me = v.players.find((p) => p.id === v.me)!, who = (id: string) => v.players.find((p) => p.id === id) ?? me;
  const place = v.players.filter((p) => p.score > me.score).length + 1;
  const screen = () => { switch (s.k) {
    case "intro": return <R.Intro />; case "mc": case "mcR": return <R.Choice />; case "free": case "freeV": case "freeR": return <R.Free />;
    case "prep": case "act": case "vote": case "voteR": return <R.Turn />; case "letter": case "word": case "wordV": case "wordR": return <R.Words />;
    case "agent": return <R.Agent />; case "provA": case "provB": case "provR": return <R.Proverb />; case "rec": return <R.Recorder token={session.token} />;
    case "rate": return <R.Rate token={session.token} />; case "rateR": return <R.RateResult />; case "board": return <R.Board />; case "drum": return <R.Drum />; case "end": return <R.Podium />;
  } return null; };
  // Kelime turunda ekran aynı kalır (klavye kapanmasın); soru ve sonucu aynı sahnede geçer.
  const key = ["letter", "word"].includes(s.k) ? "w" + s.n : ["mc", "mcR"].includes(s.k) ? "q" + s.r + s.src + s.n : s.i;
  return (
    <>
      <header className="flex items-center gap-2.5 px-3 pb-1">
        <Face p={me} size={46} />
        <div className="min-w-0 flex-1 leading-tight"><p className="show text-[23px] text-gold"><NumberTicker value={me.score} className="tracking-tight text-gold" /></p><p className="truncate text-sm font-semibold text-white/80">{s.k === "end" ? me.name : t(`${place}. sıra`, `${place}-е место`)}{s.of ? ` · ${s.n}/${s.of}` : ""}</p></div>
        {TIMED.includes(s.k) && <Clock s={s} paused={v.paused} />}
        <SoundButton t={t} />
        <GameMenu v={v} me={me} act={act} t={t} />
      </header>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.main key={key} className="flex min-h-0 flex-1 flex-col pb-[env(safe-area-inset-bottom)]" initial={{ x: "100%", rotate: 3 }} animate={{ x: 0, rotate: 0 }} exit={{ x: "-100%", rotate: -3, transition: { duration: 0.22 } }} transition={{ type: "spring", stiffness: 260, damping: 28 }}>{/* Sağlayıcı içeride: çıkan ekran kendi adımının verisiyle kalır */}<Ctx.Provider value={{ v, s, me, act, t, who }}><Guard retry={t("Ekranı yenile", "Обновить экран")}>{screen()}</Guard></Ctx.Provider></motion.main>
        </AnimatePresence>
      </div>
      <ScorePop score={me.score} />
      {v.paused && <div className="absolute inset-0 z-40 grid place-content-center justify-items-center gap-5 bg-plum/90 p-6 text-center"><Pause className="size-20 fill-gold text-gold" /><p className="show text-3xl">{t("Mola", "Пауза")}</p>{me.host ? <Key tone="gold" onClick={() => void act("resume")}><Play className="fill-current" />{t("Devam et", "Продолжить")}</Key> : <p className="text-xl">{t("Yönetici oyunu birazdan sürdürecek.", "Ведущий скоро продолжит игру.")}</p>}</div>}
    </>
  );
}
/** Bir ekran hata verirse oyun kapanmasın; sonraki adımda kendiliğinden düzelir. */
class Guard extends Component<{ children: ReactNode; retry: string }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: Error) { console.error("ekran hatası", e.message); }
  render() { return this.state.bad ? <div className="m-auto px-6"><Key tone="gold" onClick={() => this.setState({ bad: false })}>{this.props.retry}</Key></div> : this.props.children; }
}
function GameMenu({ v, me, act, t }: { v: View; me: P; act: Act; t: T }) {
  const [open, setOpen] = useState(false), [sure, setSure] = useState(false), s = v.step!;
  useEffect(() => setSure(false), [open, s.r]);
  return (
    <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><button aria-label={t("Menü", "Меню")} className="grid size-12 shrink-0 place-items-center rounded-full bg-black/30 active:scale-90"><Menu className="size-6" /></button></DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[88dvh] gap-4 overflow-y-auto rounded-[28px] border-0 bg-[#22104f] p-5"><DialogHeader><DialogTitle className="show text-2xl">{t(ROUNDS[s.r][1], ROUNDS[s.r][2])}</DialogTitle><DialogDescription className="text-lg">{t("Oda kodu", "Код комнаты")}: <b className="text-gold">{v.code}</b></DialogDescription></DialogHeader>
        <LangPick lang={v.lang} set={(l) => void act("me", { lang: l })} />
        <div className="grid gap-1.5">{[...v.players].sort((a, b) => b.score - a.score).map((p) => <div key={p.id} className="flex items-center gap-3 text-lg"><Face p={p} size={34} /><span className="flex-1 truncate font-semibold">{p.name}{p.host && <Crown className="mb-1 ml-1.5 inline size-4 fill-gold text-gold" />}</span>{!p.on && <WifiOff className="size-5 text-white/60" />}<span className="show">{p.score}</span></div>)}</div>
        {me.host && s.k !== "end" && <div className="grid grid-cols-2 gap-2.5"><Key tone="gold" className="text-lg" onClick={() => { void act("pause"); setOpen(false); }}><Pause className="fill-current" />{t("Mola ver", "Пауза")}</Key><Key tone="ghost" className="text-lg" onClick={() => { void act("skip", { step: s.i }); setOpen(false); }}><SkipForward />{t("Bunu geç", "Пропустить")}</Key>
          <Key tone="ghost" className={cn("col-span-2 text-lg", sure && "bg-xred! text-white!")} onClick={() => { if (!sure) { setSure(true); return; } void act("skipround", { step: s.i }); setOpen(false); }}><FastForward />{sure ? t("Emin misin? Atlamak için yine bas", "Точно? Нажми ещё раз") : t("Bölümü atla", "Пропустить раунд")}</Key></div>}
        <Key tone="ghost" onClick={() => setOpen(false)}>{t("Oyuna dön", "Вернуться в игру")}</Key>
      </DialogContent></Dialog>
  );
}
