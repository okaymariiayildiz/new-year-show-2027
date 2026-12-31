import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, type TargetAndTransition } from "motion/react";
import { Check, ChevronRight, Eye, EyeOff, Mic, Pause, Play, RotateCcw, Send, Share2, Snail, Square, ThumbsDown, ThumbsUp, Trash2, Volume2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { Ripple } from "@/components/magicui/ripple";
import { ShineBorder } from "@/components/magicui/shine-border";
import { SparklesText } from "@/components/magicui/sparkles-text";
import { burst, Cloth, Crew, Face, Gain, GainRow, Key, Options, ROUNDS, SUBS, useG } from "./ui";
import { play, speak } from "./sound";
import { audioUrl, serverNow } from "./game";

const Body = ({ children, center, tight }: { children: ReactNode; center?: boolean; tight?: boolean }) => <div className={cn(tight && "tight", "scroll flex min-h-0 flex-1 flex-col px-4 pt-3 pb-6", center && "justify-center")}>{children}</div>;
const Q = ({ children, big }: { children: ReactNode; big?: boolean }) => <h1 className={cn("show my-auto py-5 text-center", big ? "text-[34px]" : typeof children === "string" && children.length > 70 ? "text-[25px]" : "text-[32px]")}>{children}</h1>;
const Note = ({ children }: { children: ReactNode }) => <p className="py-3 text-center text-lg text-white/80">{children}</p>;
/** Bir adımda tek gönderim; sunucu yanıtlayana kadar seçimi hemen göster */
function useSend() {
  const { s, act } = useG(), [local, setLocal] = useState<{ i: number; p: Record<string, unknown> } | null>(null);
  const mine = s.mine ?? (local?.i === s.i ? local.p : null);
  return { mine, send: async (p: Record<string, unknown>) => { setLocal({ i: s.i, p }); const r = await act("answer", { step: s.i, p }); if (!r) setLocal(null); } };
}

export function Intro() {
  const { s, t } = useG(), x = s.sub ? SUBS[s.sub] : ROUNDS[s.r];
  useEffect(() => play(s.r === 1 ? "start" : s.r === 6 ? "secret" : "round"), [s.r, s.sub]);
  const anim: Record<number, TargetAndTransition> = { 1: { scale: [0, 1.5, 1], rotate: [0, -12, 0] }, 2: { x: [-220, 90, 0], rotate: [0, 30, 0] }, 3: { y: [-300, 0, -50, 0], rotate: [0, 0, 14, 0] }, 4: { scale: [0, 1], rotate: [720, 0] }, 5: { rotateX: [180, 0], scale: [0.4, 1] }, 6: { opacity: [0, 0.2, 0, 1], scale: [1.6, 1] }, 7: { scale: [0, 1.2, 1] }, 8: { y: [260, -20, 0], scale: [0.5, 1.15, 1] } };
  return (
    <Body center>
      <div className="grid justify-items-center gap-5 text-center">
        <motion.div className="text-[112px] leading-none" animate={anim[s.r]} transition={{ duration: 0.9, ease: "easeOut" }}>{x[0]}</motion.div>
        <motion.h1 className="show text-[42px] text-show" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.35, type: "spring", stiffness: 260, damping: 16 }}>{t(x[1], x[2])}</motion.h1>
        <p className="max-w-[24ch] text-[22px] leading-snug">{t(x[3], x[4])}</p>
        {!s.sub && <div className="flex gap-2 pt-2" aria-hidden>{Array.from({ length: 8 }, (_, i) => <span key={i} className={cn("h-2.5 rounded-full", i + 1 === s.r ? "w-8 bg-show" : i + 1 < s.r ? "w-2.5 bg-white/70" : "w-2.5 bg-white/25")} />)}</div>}
      </div>
    </Body>
  );
}

const TYPES: [string, string][] = [["Hangi film?", "Какой фильм?"], ["Hangi şarkı?", "Какая песня?"], ["Hangi deyim?", "Какое выражение?"], ["Hangi şehir?", "Какой город?"], ["Hangi masal?", "Какая сказка?"]];
export function Choice() {
  const { s, t } = useG(), { mine, send } = useSend(), rev = s.k === "mcR", picked = mine?.o ?? null;
  useEffect(() => { if (rev && picked !== null && picked !== s.ok) play("bad"); /* doğruysa ScorePop çalar */ }, [s.i]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Body tight>
      {s.src === "emoji" ? (
        <div className="my-auto grid justify-items-center gap-3 py-4 text-center">
          <div className="flex flex-wrap justify-center gap-1 text-[66px] leading-none">{[...new Intl.Segmenter("tr", { granularity: "grapheme" }).segment(s.q)].map((c, i) => <motion.span key={i} initial={rev ? false : { scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: i * 0.13, type: "spring", stiffness: 300, damping: 14 }}>{c.segment}</motion.span>)}</div>
          <p className="show text-2xl text-show">{t(...TYPES[s.type])}</p>
        </div>
      ) : <Q>{s.q}</Q>}
      <Options items={s.o} picked={picked} ok={rev ? s.ok : undefined} onPick={(o) => void send({ o })} />
      {rev ? <GainRow gains={s.gains} fast={s.fast} /> : <Crew />}
    </Body>
  );
}

export function Free() {
  const { s, t, v, who } = useG(), { mine, send } = useSend(), [w, setW] = useState(""), [edit, setEdit] = useState(false);
  if (s.k === "free") return (
    <Body>
      <Q>{s.q}</Q>
      {mine && !edit ? (
        <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="rounded-[26px_26px_26px_6px] bg-white p-5 text-xl font-semibold text-[#5a0b45]">{mine.w}<button className="mt-3 block min-h-11 text-base underline" onClick={() => { setW(mine.w); setEdit(true); }}>{t("Cevabımı değiştir", "Изменить ответ")}</button></motion.div>
      ) : (
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (w.trim()) { void send({ w }); setEdit(false); } }}>
          <textarea value={w} onChange={(e) => setW(e.target.value)} maxLength={140} rows={3} aria-label={t("Cevabın", "Твой ответ")} placeholder={t("Komik bir şey yaz…", "Напиши что-нибудь смешное…")} className="w-full resize-none rounded-[22px] border-0 bg-white p-4 text-xl font-medium text-[#3b0a30] outline-none placeholder:text-[#3b0a30]/45 focus-visible:ring-4 focus-visible:ring-show" />
          <Key type="submit" disabled={!w.trim()} className={cn(!w.trim() && "opacity-50")}><Send />{t("Gönder", "Отправить")}</Key>
        </form>
      )}
      <Crew />
    </Body>
  );
  if (s.k === "freeV") return (
    <Body>
      <h1 className="show pb-1 text-[22px]">{s.q}</h1>
      <p className="pb-4 text-lg text-white/80">{t("En komik cevaba dokun. Kimin yazdığı gizli.", "Нажми на самый смешной ответ. Авторы скрыты.")}</p>
      <div className="grid gap-3">
        {s.list.map((x: { id: string; w: string; own: boolean }, i: number) => (
          <motion.button key={x.id} initial={{ opacity: 0, scale: 0.7, rotate: i % 2 ? 4 : -4 }} animate={{ opacity: mine && mine.to !== x.id ? 0.45 : 1, scale: 1, rotate: 0 }} transition={{ delay: i * 0.07, type: "spring", stiffness: 300, damping: 18 }} disabled={!!mine || x.own} onPointerDown={() => !x.own && !mine && play("tap")} onClick={() => void send({ to: x.id })}
            className={cn("min-h-16 rounded-[24px_24px_24px_6px] p-4 text-left text-xl font-semibold", x.own ? "bg-white/20" : "bg-white text-[#5a0b45]", mine?.to === x.id && "ring-4 ring-gold")}>{x.w}{x.own && <span className="block pt-1 text-sm font-normal text-white/80">{t("Senin cevabın", "Твой ответ")}</span>}</motion.button>
        ))}
      </div>
      <Crew />
    </Body>
  );
  return (
    <Body>
      <h1 className="show pb-4 text-[22px]">{s.q}</h1>
      <div className="grid gap-3">{s.list.map((x: { p: string; w: string; n: number }, i: number) => (
        <motion.div key={x.p} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.1 }} className={cn("flex items-center gap-3 rounded-3xl p-3.5", i === 0 && x.n > 0 ? "bg-gold text-plum" : "bg-black/30")}>
          <Face p={who(x.p)} size={46} /><div className="min-w-0 flex-1"><p className="text-lg leading-snug font-semibold break-words">{x.w}</p><p className="text-sm opacity-80">{who(x.p).name}{x.p === v.me ? t(" (sen)", " (ты)") : ""}</p></div>
          <span className="show text-xl">{x.n > 0 ? "😂" + x.n : ""}</span>
        </motion.div>))}</div>
    </Body>
  );
}

function PhraseCard({ p, listen = true, compact }: { p: { from: "tr" | "ru"; text: string; read: string }; listen?: boolean; compact?: boolean }) {
  const { t, v } = useG(), [on, setOn] = useState<"" | "n" | "s">("");
  const say = (slow: boolean) => { setOn(slow ? "s" : "n"); speak(p.text, p.from, slow, () => setOn("")); };
  return (
    <Cloth lang={p.from}>
      <p className="pb-2 text-base font-semibold text-white/85">{p.from === "tr" ? t("Türkçe söyle", "Скажи по-турецки") : t("Rusça söyle", "Скажи по-русски")}</p>
      <p className={cn("show leading-tight", compact ? "text-[22px]" : "text-[27px]")} lang={p.from}>{p.text}</p>
      {p.from !== v.lang && <p className={cn("rounded-2xl bg-black/25 px-3.5 leading-snug", compact ? "mt-2 py-1.5 text-[17px]" : "mt-3 py-2.5 text-[19px]")}><span className="block text-sm text-white/75">{t("Böyle okunur", "Читается так")}</span>{p.read}</p>}
      {listen && <div className="mt-3 grid grid-cols-[1fr_auto] gap-2.5">
        <button onClick={() => say(false)} className={cn("flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white text-lg font-bold text-plum active:scale-95", on === "n" && "animate-pulse")}><Volume2 className="size-6" />{t("Örneği dinle", "Послушать")}</button>
        <button onClick={() => say(true)} className={cn("flex min-h-14 items-center gap-2 rounded-2xl bg-white/25 px-4 text-lg font-bold active:scale-95", on === "s" && "animate-pulse")}><Snail className="size-6" />{t("Yavaş", "Медленно")}</button>
      </div>}
    </Cloth>
  );
}

export function Turn() {
  const { s, t, v, who } = useG(), { mine, send } = useSend(), me = s.actor === v.me, a = who(s.actor), twist = s.src === "twist";
  const what = twist ? <PhraseCard p={s.phrase} listen={me && s.k === "prep"} compact /> : <motion.div key={s.text} initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} className="show rounded-[28px] bg-white p-6 text-center text-[27px] text-[#4a0a12]">{s.text}</motion.div>;
  const top = (
    <div className={cn("flex items-center justify-center gap-3", twist ? "pb-3" : "pb-5")}>
      <motion.div animate={s.k === "act" ? { rotate: [-5, 5, -5] } : {}} transition={{ repeat: Infinity, duration: 0.9 }}><Face p={a} size={twist ? 58 : 72} /></motion.div>
      <div><p className="show text-[27px]">{me ? (s.k === "prep" || s.k === "act" ? t("Sıra sende!", "Твой ход!") : t("Sahne senindi", "Ты выступил")) : a.name}</p><p className="text-lg text-white/80">{s.k === "prep" ? t("Hazırlanıyor", "Готовится") : s.k === "act" ? (twist ? t("3 kez söylüyor", "Говорит 3 раза") : t("Sahnede", "На сцене")) : s.k === "vote" ? t("Karar zamanı", "Время решать") : t("Sonuç", "Результат")}</p></div>
    </div>
  );
  return (
    <Body tight>
      <div className="my-auto">{top}{what}</div>
      <div className="grid gap-3 pt-4">
        {s.k === "prep" && (me ? <>
          <Key tone="gold" onClick={() => void send({ go: true })}><Play className="fill-current" />{t("Hazırım, başla", "Готов, начать")}</Key>
          {s.canPass && <Key tone="ghost" onClick={() => void send({ pass: true })}><RotateCcw />{t("Pas geç, başka görev ver (1 hak)", "Пас, дать другое задание (1 раз)")}</Key>}
        </> : <Note>{t("Az sonra başlıyor, izlemeye hazır ol.", "Сейчас начнётся, приготовься смотреть.")}</Note>)}
        {s.k === "act" && (me ? <Key tone="green" onClick={() => void send({ done: true })}><Check />{t("Bitirdim", "Готово")}</Key> : <Note>{t("Telefonu bırak, sahneyi izle!", "Смотри на сцену, а не в телефон!")}</Note>)}
        {s.k === "vote" && (me ? <Note>{t("Arkadaşların karar veriyor…", "Друзья решают…")}</Note> : mine ? <Note>{t("Oyun alındı", "Голос принят")}</Note> : <div className="grid grid-cols-2 gap-3.5">
          <Key tone="green" className="min-h-28 flex-col text-2xl" onClick={() => void send({ y: true })}><ThumbsUp className="size-10" />{t("Başardı", "Справился")}</Key>
          <Key tone="red" className="min-h-28 flex-col text-2xl" onClick={() => void send({ y: false })}><ThumbsDown className="size-10" />{t("Olmadı", "Не вышло")}</Key></div>)}
        {s.k === "voteR" && <motion.div initial={{ scale: 2.4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: -4, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 17 }} className={cn("show mx-auto rounded-2xl border-[5px] px-6 py-3 text-center text-[30px]", s.gains[s.actor] ? "border-gold text-gold" : "border-white/60 text-white/80")}>{s.gains[s.actor] ? "+20" : t("Bu sefer olmadı", "Не в этот раз")}<span className="block pt-1 font-sans text-lg font-bold">👍 {s.yes} 👎 {s.no}</span></motion.div>}
        {s.k === "vote" && <Crew />}
      </div>
    </Body>
  );
}

export function Words() {
  const { s, t, v, act, who } = useG(), [w, setW] = useState(""), ref = useRef<HTMLInputElement>(null), [bad, setBad] = useState<string[]>([]), cur = useRef(s.i);
  const [sent, setSent] = useState(false);
  useEffect(() => { cur.current = s.i; setW(""); setSent(false); setBad([]); if (s.k === "word") ref.current?.focus({ preventScroll: true }); if (s.k === "letter") play("round"); }, [s.i, s.k]);
  // Yazdıkça taslak gider; süre bitince son yazılan geçerlidir.
  useEffect(() => { if (s.k !== "word" || !w || sent) return; const i = s.i, x = setTimeout(() => { if (cur.current === i) void act("answer", { step: i, p: { w } }); }, 350); return () => clearTimeout(x); }, [w]); // eslint-disable-line react-hooks/exhaustive-deps
  const tile = (size: number) => <motion.span key={s.L} initial={{ rotateY: 180, scale: 0.3 }} animate={{ rotateY: 0, scale: 1 }} transition={{ duration: 0.6 }} className="show grid shrink-0 place-items-center rounded-[24%] bg-[#fff6d8] text-[#033b34]" style={{ width: size, height: size, fontSize: size * 0.6, boxShadow: "0 8px 0 #c9b069" }}>{s.L}</motion.span>;
  if (s.k === "letter" || s.k === "word") return (
    <Body>
      {/* Alan harf ekranında da durur ki klavye kategoriler arasında kapanmasın */}
      <div className={cn("flex items-center gap-4 pt-2", s.k === "letter" && "my-auto flex-col text-center")}>
        {tile(s.k === "letter" ? 170 : 78)}
        <div>{s.k === "letter" ? <p className="show text-3xl">{t("Bu harfle 5 kelime", "5 слов на эту букву")}</p> : <motion.p key={s.i} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="show text-[36px] text-show">{s.cat}</motion.p>}
          {s.k === "word" && <div className="flex gap-1.5 pt-2">{[0, 1, 2, 3, 4].map((c) => <span key={c} className={cn("h-2 w-7 rounded-full", c < s.c ? "bg-show" : c === s.c ? "bg-white" : "bg-white/25")} />)}</div>}</div>
      </div>
      <form className="grid gap-3 pt-5" onSubmit={(e) => { e.preventDefault(); if (s.k === "word" && w.trim()) { setSent(true); play("tap"); void act("answer", { step: s.i, p: { w, done: true } }); } }}>
        <Input ref={ref} value={w} onChange={(e) => { setW(e.target.value); setSent(false); }} maxLength={30} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" aria-label={s.cat ?? t("Kelime", "Слово")} placeholder={s.k === "word" ? s.L + "…" : t("Hazır ol: buraya dokun", "Приготовься: нажми сюда")} className={cn("h-[72px] rounded-[22px] border-0 bg-white px-5 text-[26px] font-bold text-[#03242d] placeholder:text-[#03242d]/40 md:text-[26px]", sent && "ring-4 ring-show")} />
        {s.k === "word" && <Key type="submit" disabled={!w.trim() || sent} className={cn((!w.trim() || sent) && "opacity-60")}><Check />{sent ? t("Tamam", "Принято") : t("Yazdım", "Готово")}</Key>}
      </form>
      {s.k === "word" && <Crew />}
    </Body>
  );
  if (s.k === "wordV") return (
    <Body>
      <h1 className="show text-[27px]">{t("Bu kelimeler geçerli mi?", "Эти слова подходят?")}</h1>
      <p className="py-3 text-lg text-white/80">{t("Sözlüğümde yok. Yanlış olana dokun, kalanlar kabul edilir.", "Их нет в моём словаре. Нажми на неверные, остальные засчитаются.")}</p>
      <div className="grid gap-2.5">{s.list.map((x: { id: string; p: string; cat: string; w: string }) => { const no = bad.includes(x.id), own = x.p === v.me; return (
        <button key={x.id} disabled={own || !!s.mine} onClick={() => setBad(no ? bad.filter((b) => b !== x.id) : [...bad, x.id])} aria-pressed={no} className={cn("flex min-h-16 items-center gap-3 rounded-2xl px-3.5 text-left", no ? "bg-xred" : "bg-black/30", own && "opacity-60")}>
          <Face p={who(x.p)} size={38} /><span className="flex-1"><b className={cn("text-xl", no && "line-through")}>{x.w}</b><span className="block text-sm text-white/80">{x.cat}</span></span>{no ? <X className="size-7" /> : <Check className="size-7 text-show" />}</button>); })}</div>
      <div className="pt-4">{s.mine ? <Crew /> : <Key onClick={() => void act("answer", { step: s.i, p: { bad } })}>{t("Onayla", "Подтвердить")}</Key>}</div>
    </Body>
  );
  return (
    <Body>
      <div className="flex items-center gap-4 pb-4">{tile(58)}<h1 className="show text-[27px]">{t("Kelimeler", "Слова")}</h1></div>
      <div className="grid gap-2">{[...v.players].sort((a, b) => (s.gains[b.id] ?? 0) - (s.gains[a.id] ?? 0)).map((p, i) => (
        <motion.div key={p.id} initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.08 }} className={cn("flex items-center gap-2.5 rounded-2xl bg-black/30 p-2.5", p.id === v.me && "ring-2 ring-show")}>
          <Face p={p} size={38} /><div className="flex flex-1 flex-wrap gap-1.5">{s.list.filter((x: { p: string }) => x.p === p.id).map((x: { c: number; w: string; pts: number }) => <span key={x.c} className={cn("rounded-lg px-2 py-0.5 text-[15px] font-semibold", x.pts === 10 ? "bg-show text-ink" : x.pts === 5 ? "bg-white/25" : "bg-black/40 text-white/50 line-through")}>{x.w}</span>)}</div><Gain n={s.gains[p.id]} />
        </motion.div>))}</div>
      <p className="pt-3 text-center text-base text-white/80">{t("Yeşil 10 puan, gri 5 puan (başkasında da var)", "Зелёное — 10 очков, серое — 5 (повтор)")}</p>
    </Body>
  );
}

export function Agent() {
  const { s, t, v, act, who } = useG(), [open, setOpen] = useState(false), [, tick] = useState(0);
  useEffect(() => { const x = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(x); }, []);
  useEffect(() => { setOpen(false); }, [s.pos]);
  // Yandaki görmesin: kart 8 saniye sonra kendiliğinden kapanır
  useEffect(() => { if (!open) return; const x = setTimeout(() => setOpen(false), 8000); return () => clearTimeout(x); }, [open]);
  const ask = s.claims.find((c: { st: string; own: boolean; voted: boolean }) => c.st === "open" && !c.own && !c.voted);
  const old = s.claims.filter((c: { st: string }) => c.st !== "open").slice(-3).reverse();
  const talk = s.talk[Math.floor(Math.max(0, serverNow() - s.start) / 60000) % s.talk.length];
  const n = useRef(s.claims.length); useEffect(() => { if (s.claims.length > n.current) play("secret"); n.current = s.claims.length; }, [s.claims.length]);
  return (
    <Body>
      <p className="text-center text-base text-white/75">{t("Sohbet konusu", "Тема для разговора")}</p>
      <p className="show pb-4 text-center text-[21px]">{talk}</p>
      {s.mission ? (
        <button onClick={() => { play("secret"); setOpen(!open); }} aria-label={t("Gizli görev kartı", "Карта тайного задания")} className="mx-auto my-auto block w-full max-w-[330px]" style={{ perspective: 1100 }}>
          <motion.div key={s.pos} initial={{ y: -500, rotateZ: -30 }} animate={{ y: 0, rotateZ: 0, rotateY: open ? 180 : 0 }} transition={{ type: "spring", stiffness: 130, damping: 17 }} className="relative h-[270px]" style={{ transformStyle: "preserve-3d" }}>
            <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 overflow-hidden rounded-[28px] bg-[#8d1021]" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", backgroundImage: "repeating-linear-gradient(45deg, transparent 0 13px, rgb(0 0 0 / .16) 13px 26px)" }}>
              <ShineBorder borderWidth={3} duration={8} shineColor={["#ff4a5c", "#ffc83d"]} />
              <span className="text-[76px] leading-none">🕵️</span><span className="show text-[25px]">{t(`Gizli görev ${s.pos + 1}/3`, `Тайное задание ${s.pos + 1}/3`)}</span><span className="flex items-center gap-2 text-lg"><Eye className="size-5" />{t("Görmek için dokun", "Нажми, чтобы увидеть")}</span>
            </div>
            <div className="absolute inset-0 grid place-content-center gap-4 rounded-[28px] bg-[#fff6df] p-6 text-center text-[#2a0a12]" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
              <span className="show text-[24px]">{s.mission}</span><span className="flex items-center justify-center gap-2 text-base"><EyeOff className="size-5" />{t("Gizlemek için dokun", "Нажми, чтобы спрятать")}</span>
            </div>
          </motion.div>
        </button>
      ) : <div className="my-auto text-center"><div className="text-[90px]">🏅</div><p className="show text-[28px]">{t("Bütün görevlerin tamam!", "Все задания выполнены!")}</p></div>}
      <div className="pt-6">{s.pending ? <Note>{t("Diğerleri onaylıyor…", "Остальные подтверждают…")}</Note> : s.mission && <Key onClick={() => void act("claim")}><Check />{t("Görevi tamamladım", "Задание выполнено")}</Key>}</div>
      {old.length > 0 && <div className="grid gap-1.5 pt-4">{old.map((c: { id: number; p: string; st: string; text: string }) => <div key={c.id} className="flex items-center gap-2.5 rounded-xl bg-white/10 p-2.5 text-[15px] leading-snug"><Face p={who(c.p)} size={30} /><span className="flex-1">{c.text}</span>{c.st === "yes" ? <Gain n={20} /> : <X className="size-5 text-[#ff8090]" />}</div>)}</div>}
      <AnimatePresence>{ask && (
        <motion.div key={ask.id} initial={{ y: "110%" }} animate={{ y: 0 }} exit={{ y: "110%" }} transition={{ type: "spring", stiffness: 260, damping: 26 }} className="absolute inset-x-0 bottom-0 z-40 rounded-t-[32px] bg-[#fff6df] p-5 pb-8 text-[#2a0a12] shadow-[0_-20px_60px_rgb(0_0_0/.6)]">
          <div className="flex items-center gap-3"><Face p={who(ask.p)} size={54} /><p className="show text-[21px]">{t(`${who(ask.p).name} görevini yaptı mı?`, `${who(ask.p).name}: задание выполнено?`)}</p></div>
          <p className="py-4 text-xl font-semibold">{ask.text}</p>
          <div className="grid grid-cols-2 gap-3"><Key tone="green" onClick={() => void act("confirm", { id: ask.id, y: true })}><ThumbsUp />{t("Evet", "Да")}</Key><Key tone="red" onClick={() => void act("confirm", { id: ask.id, y: false })}><ThumbsDown />{t("Hayır", "Нет")}</Key></div>
        </motion.div>)}</AnimatePresence>
    </Body>
  );
}

export function Proverb() {
  const { s, t, v } = useG(), { mine, send } = useSend(), rd = v.lang;
  const head = (
    <Cloth lang={s.from} className="my-auto p-4">
      <p className="pb-1.5 text-base font-semibold text-white/85">{s.from === "tr" ? t("Türk atasözü", "Турецкая пословица") : t("Rus atasözü", "Русская пословица")}</p>
      <p className="show text-[23px]" lang={s.from}>{s.begin} {s.k === "provA" ? <span className="inline-block w-20 border-b-4 border-dashed border-white/80 align-baseline">&nbsp;</span> : <span className="text-gold">{s.rest}</span>}</p>
      <p className="pt-1.5 text-[16px] text-white/85">{s.startRead}{s.k === "provR" ? " " + s.endRead : ""}</p>
      <p className="mt-2 rounded-xl bg-black/25 px-3 py-1.5 text-[17px]">{s.startLit}{s.k !== "provA" ? " " + s.endLit : " …"}</p>
    </Cloth>
  );
  if (s.k === "provR") return (
    <Body><div className="my-auto grid gap-3">{head}
      <Cloth lang={rd}><p className="pb-1 text-base font-semibold text-white/85">{t("Anlamı", "Смысл")}</p><p className="show text-[22px]">{s.mean}</p><p className="mt-3 rounded-xl bg-black/25 px-3 py-2 text-[17px]"><span className="block text-sm text-white/75">{t("Bizdeki karşılığı", "По-русски говорят")}</span>{s.equiv}</p></Cloth>
      <div className="grid grid-cols-2 gap-3 text-lg font-bold">{[[s.aOk, t("Tamamlama", "Окончание"), 15], [s.bOk, t("Anlam", "Смысл"), 10]].map(([ok, l, n]) => <div key={String(l)} className={cn("rounded-2xl p-3 text-center", ok ? "bg-gold text-plum" : "bg-black/35 text-white/75")}>{l}<span className="show block text-2xl">{ok ? `+${n}` : "0"}</span></div>)}</div>
    </div><GainRow gains={s.gains} /></Body>
  );
  return (
    <Body tight>{head}
      <h1 className="show py-3 text-center text-[21px]">{s.k === "provA" ? t("Nasıl devam eder?", "Какое продолжение?") : t("Ne anlama geliyor?", "Что это значит?")}</h1>
      <Options small picked={mine?.o ?? null} onPick={(o) => void send({ o })} items={s.o.map((o: { t: string; read?: string; lit?: string }) => <><span>{o.t}</span>{o.lit && <span className="block text-[15px] leading-snug font-medium opacity-80">{o.read !== o.t ? o.read + " · " : ""}{o.lit}</span>}</>)} />
      <Crew /></Body>
  );
}

/** Kayıt sırasında gerçek mikrofon dalgası */
function Wave({ an }: { an: AnalyserNode | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!, W = (c.width = c.clientWidth * 2), H = (c.height = c.clientHeight * 2), hist: number[] = Array(48).fill(0), buf = new Uint8Array(an?.fftSize ?? 256);
    let raf = 0, k = 0;
    const draw = () => {
      if (an && k++ % 4 === 0) { an.getByteTimeDomainData(buf); let m = 0; for (const b of buf) m = Math.max(m, Math.abs(b - 128)); hist.push(Math.min(1, m / 90)); hist.shift(); }
      x.clearRect(0, 0, W, H);
      hist.forEach((h, i) => { const w = W / 48, hh = Math.max(8, h * H * 0.94); x.fillStyle = an ? (i > 44 ? "#ffc83d" : "#fff") : "rgba(255,255,255,.35)"; x.beginPath(); x.roundRect?.(i * w + w * 0.2, (H - hh) / 2, w * 0.6, hh, w * 0.3); x.fill(); });
      if (an) raf = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, [an]);
  return <canvas ref={ref} className="h-14 w-full" />;
}
function Player({ src, dark }: { src: string; dark?: boolean }) {
  const { t } = useG(), a = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false), [p, setP] = useState(0);
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl p-2.5", dark ? "bg-black/30" : "bg-white/20")}>
      <audio ref={a} src={src} preload="auto" playsInline onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => { setOn(false); setP(0); }} onTimeUpdate={(e) => { const d = e.currentTarget.duration; setP(Number.isFinite(d) && d ? e.currentTarget.currentTime / d : 0); }} />
      <button aria-label={on ? t("Durdur", "Пауза") : t("Kaydı dinle", "Прослушать")} onClick={() => (on ? a.current!.pause() : void a.current!.play().catch(() => {}))} className="grid size-16 shrink-0 place-items-center rounded-full bg-gold text-plum active:scale-95">{on ? <Pause className="size-8 fill-current" /> : <Play className="size-8 fill-current pl-0.5" />}</button>
      <div className="flex-1 pr-2"><p className="pb-2 text-lg font-bold">{on ? t("Çalıyor", "Играет") : t("Kaydı dinle", "Прослушать запись")}</p><div className="h-2.5 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-gold" style={{ width: p * 100 + "%" }} /></div></div>
    </div>
  );
}
const LIMIT = 15;
export function Recorder({ token }: { token: string }) {
  const { s, t, act } = useG();
  const [st, setSt] = useState<"idle" | "ask" | "rec" | "up" | "have">(s.rec ? "have" : "idle"), [err, setErr] = useState(""), [an, setAn] = useState<AnalyserNode | null>(null), [sec, setSec] = useState(0), [url, setUrl] = useState("");
  const rec = useRef<MediaRecorder | null>(null), stream = useRef<MediaStream | null>(null), ac = useRef<AudioContext | null>(null), dead = useRef(false);
  const stopAll = () => { stream.current?.getTracks().forEach((x) => x.stop()); stream.current = null; void ac.current?.close().catch(() => {}); ac.current = null; setAn(null); };
  useEffect(() => { dead.current = false; return () => { dead.current = true; if (rec.current?.state === "recording") rec.current.stop(); stopAll(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.rec && !url) void audioUrl(token, s.rec.id).then(setUrl).catch(() => {}); }, [s.rec?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (st !== "rec") return; const b = Date.now(), x = setInterval(() => { const d = (Date.now() - b) / 1000; setSec(d); if (d >= LIMIT) rec.current?.state === "recording" && rec.current.stop(); }, 100); return () => clearInterval(x); }, [st]);
  const begin = async () => {
    setErr(""); speechSynthesis?.cancel?.();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setErr(t("Bu tarayıcı ses kaydedemiyor. Bağlantıyı Safari ya da Chrome'da aç.", "Этот браузер не записывает звук. Открой ссылку в Safari или Chrome.")); return; }
    setSt("ask");
    try {
      const m = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (dead.current) { m.getTracks().forEach((x) => x.stop()); return; }
      stream.current = m;
      try { const c = new AudioContext(); ac.current = c; const a = c.createAnalyser(); a.fftSize = 512; c.createMediaStreamSource(m).connect(a); setAn(a); } catch { /* dalga görünmezse kayıt yine çalışır */ }
      const mime = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((x) => MediaRecorder.isTypeSupported(x));
      const r = new MediaRecorder(m, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 64000 }), chunks: Blob[] = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onstop = async () => {
        stopAll(); if (dead.current) return;
        const blob = new Blob(chunks, { type: r.mimeType || mime || "audio/mp4" });
        if (blob.size < 200) { setErr(t("Ses alınamadı, yeniden dene.", "Звук не записался, попробуй ещё.")); setSt("idle"); return; }
        setUrl(URL.createObjectURL(blob)); setSt("up");
        const data = await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(",")[1]); f.readAsDataURL(blob); });
        const v = await act("rec", { step: s.i, mime: blob.type, data });
        if (dead.current) return;
        if (v) setSt("have"); else { setErr(t("Kayıt yüklenemedi, yeniden dene.", "Не удалось загрузить, попробуй ещё.")); setSt("idle"); }
      };
      r.start(250); rec.current = r; setSec(0); setSt("rec");
    } catch { stopAll(); setSt("idle"); setErr(t("Mikrofona izin verilmedi. iPhone'da adres çubuğundaki \"aA\" menüsünden Web Sitesi Ayarları, Mikrofon, İzin Ver'i seç.", "Нет доступа к микрофону. На iPhone: «аА» в адресной строке, Настройки веб-сайта, Микрофон, Разрешить.")); }
  };
  const shared = s.rec?.shared;
  return (
    <Body tight>
      <PhraseCard p={s.phrase} compact />
      <div className="relative mt-3 flex flex-1 shrink-0 flex-col justify-end rounded-[28px] bg-black/35 p-3.5">
        {shared ? <div className="my-auto grid justify-items-center gap-3 text-center"><motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid size-20 place-items-center rounded-full bg-[#19c37d]"><Check className="size-11" strokeWidth={3} /></motion.span><p className="show text-2xl">{t("Kaydın paylaşıldı", "Запись отправлена")}</p><Note>{t("Diğerleri kaydediyor…", "Остальные записывают…")}</Note></div>
        : st === "have" || st === "up" ? <div className="my-auto grid gap-3">
            <Player src={url} dark />
            <Key tone="gold" disabled={st === "up"} onClick={() => void act("share", { step: s.i })}><Share2 />{st === "up" ? t("Yükleniyor…", "Загрузка…") : t("Diğerleriyle paylaş", "Поделиться со всеми")}</Key>
            <Key tone="ghost" onClick={() => { void act("delrec", { step: s.i }); setUrl(""); setSt("idle"); }}><Trash2 />{t("Sil ve yeniden kaydet", "Удалить и записать заново")}</Key>
            <p className="text-center text-[15px] text-white/75">{t("Paylaşmadıkça kimse duyamaz. Tur bitince kayıtlar silinir.", "Пока не поделишься, никто не услышит. После тура записи удаляются.")}</p></div>
        : <div className="my-auto grid justify-items-center gap-2 text-center">
            <Wave an={an} />
            <p className="show text-[26px] tabular-nums" aria-live="off">{`0:${String(Math.floor(st === "rec" ? sec : 0)).padStart(2, "0")}`}<span className="text-white/60"> / 0:{LIMIT}</span></p>
            <div className="relative grid place-items-center">
              {st === "rec" && <div className="absolute size-32"><Ripple mainCircleSize={100} numCircles={2} mainCircleOpacity={0.4} className="mask-none" /></div>}
              <button aria-label={st === "rec" ? t("Kaydı bitir", "Остановить запись") : t("Kayda başla", "Начать запись")} disabled={st === "ask"} onClick={() => (st === "rec" ? rec.current?.stop() : void begin())} className="relative grid size-24 place-items-center rounded-full border-[6px] border-white bg-xred transition-transform active:scale-90 disabled:opacity-60">{st === "rec" ? <Square className="size-11 fill-white" /> : <Mic className="size-13" />}</button>
            </div>
            <p className="text-lg">{st === "rec" ? t("Bitince dokun", "Нажми, когда закончишь") : st === "ask" ? t("Mikrofon izni ver", "Разреши микрофон") : t("Dokun ve cümleyi söyle", "Нажми и скажи фразу")}</p>
            {err && <p role="alert" className="rounded-2xl bg-xred/80 p-3 text-base">{err}</p>}
            {st === "idle" && !s.mine && <button className="min-h-11 px-3 text-base underline" onClick={() => void act("answer", { step: s.i, p: { none: true } })}>{t("Kayıt yapmak istemiyorum", "Не хочу записывать")}</button>}
          </div>}
      </div>
      <Crew />
    </Body>
  );
}
function Scale({ label, max, val, set }: { label: string; max: number; val: number | null; set: (n: number) => void }) {
  const opts = max === 10 ? [0, 2, 4, 6, 8, 10] : [0, 1, 2, 3, 4, 5];
  return <div><p className="flex justify-between pb-1 text-lg font-bold">{label}<span className="text-gold">{val ?? "–"} / {max}</span></p><div className="grid grid-cols-6 gap-1.5">{opts.map((n) => <button key={n} aria-pressed={val === n} onClick={() => { play("tap"); set(n); }} className={cn("show h-12 rounded-2xl text-xl active:scale-95", val !== null && n <= val ? "bg-gold text-plum" : "bg-white/18")}>{n}</button>)}</div></div>;
}
export function Rate({ token }: { token: string }) {
  const { s, t, v, who } = useG(), { mine, send } = useSend(), [url, setUrl] = useState(""), [p, setP] = useState<number | null>(null), [f, setF] = useState<number | null>(null), [c, setC] = useState<number | null>(null), me = s.actor === v.me;
  useEffect(() => { let u = "", dead = false; void audioUrl(token, s.rec).then((x) => { if (dead) URL.revokeObjectURL(x); else { u = x; setUrl(x); } }).catch(() => {}); return () => { dead = true; if (u) URL.revokeObjectURL(u); }; }, [s.rec, token]);
  return (
    <Body tight>
      <div className="flex items-center gap-3 pb-3"><Face p={who(s.actor)} size={56} /><div><p className="show text-2xl">{who(s.actor).name}</p><p className="text-lg text-white/80">{s.phrase.from === "tr" ? t("Türkçe söylüyor", "говорит по-турецки") : t("Rusça söylüyor", "говорит по-русски")}</p></div></div>
      <Cloth lang={s.phrase.from} className="p-3.5"><p className="show pb-2.5 text-lg">{s.phrase.text}</p>{url ? <Player src={url} dark /> : <p className="p-4">{t("Kayıt geliyor…", "Запись загружается…")}</p>}</Cloth>
      {me ? <div className="my-auto"><Note>{t("Bu senin kaydın. Arkadaşların puanlıyor.", "Это твоя запись. Друзья ставят оценки.")}</Note></div> : mine ? <div className="my-auto"><Note>{t("Puanın alındı", "Оценка принята")}</Note></div> : <div className="grid gap-2.5 pt-3">
        <Scale label={t("Telaffuz", "Произношение")} max={10} val={p} set={setP} /><Scale label={t("Akıcılık", "Беглость")} max={5} val={f} set={setF} /><Scale label={t("Cümleyi tamamladı", "Фраза целиком")} max={5} val={c} set={setC} />
        <Key tone="gold" disabled={p === null || f === null || c === null} className={cn((p === null || f === null || c === null) && "opacity-50")} onClick={() => void send({ p, f, t: c })}>{t("Puanı ver", "Поставить оценку")}{p !== null && f !== null && c !== null ? `: ${p + f + c}` : ""}</Key></div>}
      <Crew />
    </Body>
  );
}
export function RateResult() {
  const { s, t, who } = useG();
  return <Body center><h1 className="show pb-5 text-center text-[32px]">{t("Altın mikrofon", "Золотой микрофон")} 🎙️</h1><div className="grid gap-2.5">{s.list.map((x: { id: string; sum: number }, i: number) => <motion.div key={x.id} initial={{ x: 80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.15 }} className={cn("flex items-center gap-3 rounded-2xl p-3", i === 0 ? "bg-gold text-plum" : "bg-black/35")}><Face p={who(x.id)} size={44} /><span className="flex-1 text-xl font-bold">{who(x.id).name}</span><span className="show text-2xl">{x.sum}</span></motion.div>)}</div></Body>;
}

export function Board() {
  const { s, t, v, me, act } = useG(), [now, setNow] = useState(false);
  useEffect(() => { play("round"); const x = setTimeout(() => setNow(true), 1300); return () => clearTimeout(x); }, []);
  const val = (p: { id: string; score: number }) => (now ? p.score : p.score - (s.gains[p.id] ?? 0));
  const list = [...v.players].sort((a, b) => val(b) - val(a) || a.name.localeCompare(b.name)), top = Math.max(1, ...v.players.map((p) => p.score));
  return (
    <Body>
      <h1 className="show pt-1 pb-4 text-center text-[31px]">{t("Puan durumu", "Таблица очков")}</h1>
      <div className="my-auto grid gap-2">{list.map((p, i) => (
        <motion.div layout key={p.id} transition={{ type: "spring", stiffness: 170, damping: 22 }} className={cn("relative flex min-h-[58px] items-center gap-3 overflow-hidden rounded-2xl bg-black/35 px-3", p.id === v.me && "ring-3 ring-white")}>
          <motion.div className={cn("absolute inset-y-0 left-0", val(p) > 0 && val(p) === val(list[0]) ? "bg-gold/45" : "bg-white/13")} initial={{ width: 0 }} animate={{ width: (val(p) / top) * 100 + "%" }} transition={{ duration: 0.8 }} />
          <span className="show relative w-6 text-center text-xl">{list.filter((x) => val(x) > val(p)).length + 1}</span><Face p={p} size={42} /><span className="relative flex-1 truncate text-xl font-bold">{p.name}</span><span className="relative"><Gain n={s.gains[p.id]} /></span><NumberTicker key={String(now)} startValue={p.score - (s.gains[p.id] ?? 0)} value={val(p)} className="show relative min-w-14 text-right text-[22px] tracking-tight text-white" />
        </motion.div>))}</div>
      {me.host && <div className="pt-5"><Key onClick={() => void act("skip", { step: s.i })}>{t("Devam et", "Дальше")}<ChevronRight /></Key></div>}
    </Body>
  );
}

export function Drum() {
  const { t } = useG(); useEffect(() => play("drum"), []);
  return <Body center><motion.div className="grid justify-items-center gap-6 text-center" animate={{ x: [0, -3, 3, -2, 2, 0] }} transition={{ repeat: Infinity, duration: 0.25 }}><span className="text-[110px]">🥁</span><h1 className="show text-[38px] text-gold">{t("Ve 2027'nin şampiyonu…", "И чемпион 2027 года…")}</h1></motion.div></Body>;
}
const AWARDS: [string, string, string][] = [["🏆", "2027 Şampiyonu", "Чемпион 2027 года"], ["🥈", "Gümüş yıldız", "Серебряная звезда"], ["🥉", "Bronz yıldız", "Бронзовая звезда"], ["🎭", "Sahnenin yıldızı", "Звезда сцены"], ["🎈", "Neşe kaynağı", "Источник веселья"], ["🧩", "Sürpriz ustası", "Мастер сюрпризов"], ["💫", "Gecenin sürprizi", "Сюрприз вечера"]];
export function Podium() {
  const { v, t, me, act } = useG(), list = [...v.players].sort((a, b) => b.score - a.score), [st, setSt] = useState(0);
  // Eşit puan aynı dereceyi paylaşır
  const rank = (p: { score: number }) => list.findIndex((x) => x.score === p.score);
  useEffect(() => {
    const ts = [setTimeout(() => { setSt(1); play("good"); }, 700), setTimeout(() => { setSt(2); play("good"); }, 2100), setTimeout(() => { setSt(3); play("final"); burst(true); }, 3900), setTimeout(() => setSt(4), 6400)];
    const iv = setInterval(() => burst(true), 2600), stop = setTimeout(() => clearInterval(iv), 19000);
    return () => { ts.forEach(clearTimeout); clearInterval(iv); clearTimeout(stop); };
  }, []);
  const order = [list[1], list[0], list[2]].filter(Boolean), H = [128, 178, 96], mine = rank(me), champs = list.filter((p) => p.score === list[0].score);
  return (
    <Body>
      <div className="grid justify-items-center pt-1"><SparklesText className="show text-center text-[34px] text-gold" colors={{ first: "#fff", second: "#ffc83d" }}>{st >= 3 ? champs.map((p) => p.name).join(" & ") : "2027"}</SparklesText><p className="pt-1 text-xl">{st >= 3 ? champs.length > 1 ? t("Gecenin şampiyonları!", "Чемпионы вечера!") : t("Gecenin şampiyonu!", "Чемпион вечера!") : t("Sonuçlar", "Результаты")}</p></div>
      <div className="mt-auto flex items-end justify-center gap-2 pt-8">{order.map((p, i) => { const place = i === 1 ? 0 : i === 0 ? 1 : 2, on = st >= 3 - place; return (
        <div key={p.id} className="grid w-[31%] justify-items-center">
          <AnimatePresence>{on && <motion.div initial={{ y: -240, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 170, damping: 13 }} className="grid justify-items-center gap-1.5 pb-2">
            {place === 0 && <motion.span className="-mb-5 z-10 text-[46px]" initial={{ y: -300, rotate: 50 }} animate={{ y: 0, rotate: -8 }} transition={{ delay: 0.5, type: "spring", stiffness: 140, damping: 11 }}>👑</motion.span>}
            <Face p={p} size={place === 0 ? 88 : 66} /><span className="max-w-full truncate text-lg font-bold">{p.name}</span></motion.div>}</AnimatePresence>
          <motion.div initial={{ height: 0 }} animate={{ height: on ? H[i] : 24 }} transition={{ type: "spring", stiffness: 120, damping: 16 }} className={cn("flex w-full flex-col items-center overflow-hidden rounded-t-2xl pt-3", ["bg-[#c9d3e6] text-[#23304d]", "bg-gold text-plum", "bg-[#d98a4e] text-[#3b1a05]"][i])}><span className="show text-[34px]">{rank(p) + 1}</span>{on && <span className="show text-lg">{p.score}</span>}</motion.div>
        </div>); })}</div>
      <div className="grid gap-1.5 rounded-b-2xl bg-black/35 p-3">{list.slice(3).map((p, i) => <div key={p.id} className="flex min-h-11 items-center gap-3 text-lg"><span className="show w-6 text-center">{rank(p) + 1}</span><Face p={p} size={34} /><span className="flex-1 font-semibold">{p.name}</span><span className="show">{p.score}</span></div>)}</div>
      {st >= 4 && <motion.div initial={{ scale: 0.5, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 15 }} className="relative mt-4 flex items-center gap-4 rounded-[26px] bg-[#fff6df] p-4 text-[#3b1c00]"><ShineBorder borderWidth={4} duration={6} shineColor={["#ffc83d", "#e5173f"]} /><span className="text-[56px] leading-none">{AWARDS[mine][0]}</span><div><p className="text-base">{t("Senin ödülün", "Твоя награда")}</p><p className="show text-[23px]">{t(AWARDS[mine][1], AWARDS[mine][2])}</p><p className="text-lg font-bold">{me.score} {t("puan", "очков")}</p></div></motion.div>}
      <p className="show py-5 text-center text-[21px]">{t("Mutlu yıllar!", "С Новым годом!")} 🎄</p>
      {me.host && st >= 4 && <Key tone="red" onClick={() => void act("again")}><RotateCcw />{t("Yeniden oyna", "Сыграть ещё раз")}</Key>}
    </Body>
  );
}
