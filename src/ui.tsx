import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { play } from "./sound";
import { useLeft, type Act, type Lang, type P, type Step, type View } from "./game";

export type G = { v: View; s: Step; me: P; act: Act; t: (tr: string, ru: string) => string; who: (id: string) => P };
export const Ctx = createContext<G>(null as unknown as G);
export const useG = () => useContext(Ctx);

export const ROUNDS: [string, string, string, string, string][] = [
  ["", "", "", "", ""],
  ["⚡", "Hızlı bilgi", "Быстрые знания", "Doğru cevap 10 puan. En hızlı doğru cevaba 5 puan daha.", "Верный ответ — 10 очков. Самому быстрому ещё 5."],
  ["🔎", "Emoji dedektifi", "Эмодзи-детектив", "Emojilere bak, film, masal, şarkı, şehir ya da deyimi bul.", "Угадай по эмодзи фильм, сказку, песню, город или выражение."],
  ["🎭", "Mantık ve komedi", "Логика и комедия", "Tuzak sorulara dikkat. Komik cevabına gelen her oy 5 puan.", "Осторожно, вопросы с подвохом! Каждый голос за твой ответ — 5 очков."],
  ["🎪", "Komik görevler", "Смешные задания", "Sıran gelince görevini yap, diğerleri karar versin. Başarırsan 20 puan.", "В свой ход выполни задание. Справишься — 20 очков, решают остальные."],
  ["🔤", "Kelime savaşı", "Битва слов", "Harfle başlayan kelimeyi 10 saniyede yaz. Kimsede yoksa 10, varsa 5 puan.", "За 10 секунд напиши слово на букву. Уникальное — 10 очков, повтор — 5."],
  ["🕵️", "Gizli ajan", "Тайный агент", "Sohbet ederken gizli görevini kimseye sezdirmeden yap. Her görev 20 puan.", "Болтайте, а сами незаметно выполняйте тайные задания. Каждое — 20 очков."],
  ["🗣️", "Türk-Rus dil savaşı", "Битва языков", "Türkler Rusça, Ruslar Türkçe konuşuyor!", "Русские говорят по-турецки, турки — по-русски!"],
  ["🏆", "Büyük final", "Большой финал", "Son 3 soru. Her doğru cevap 10 puan.", "Последние 3 вопроса. Каждый верный ответ — 10 очков."],
];
/** Oynanış sırası (bölüm kimlikleri) */
export const ORDER = [7, 2, 3, 4, 5, 6, 1, 8];
export const SUBS: [string, string, string, string, string][] = [
  ["", "", "", "", ""],
  ["👅", "Tekerleme", "Скороговорки", "Karşı dilde bir tekerlemeyi üç kez söyle. 20 puan.", "Скажи скороговорку на другом языке три раза. 20 очков."],
  ["📜", "Atasözünü tamamla", "Закончи пословицу", "Sonunu bul: 15 puan. Anlamını bil: 10 puan.", "Найди конец — 15 очков. Угадай смысл — 10 очков."],
  ["🎙️", "Telaffuz yarışması", "Конкурс произношения", "Cümleyi dinle, kaydet, arkadaşların puanlasın. En çok 20 puan.", "Послушай фразу, запиши себя, друзья оценят. До 20 очков."],
];

export function Backdrop({ r }: { r: number }) {
  const b: Record<number, ReactNode> = {
    1: <i className="rays" />,
    2: <i className="lens" />,
    3: [12, 60, 30, 74, 5].map((x, i) => <i key={i} className="bub" style={{ left: x + "%", top: 12 + i * 18 + "%", width: 60 + i * 22, height: 50 + i * 18, animationDelay: -i * 1.7 + "s" }} />),
    4: <><i className="spot" style={{ left: "-6vw" }} /><i className="spot" style={{ right: "-6vw", animationDelay: "-3s", animationDirection: "alternate-reverse" }} /></>,
    5: [..."AБКЯŞМÇ"].map((c, i) => <i key={i} className="let" style={{ left: i * 14 + 2 + "%", animationDelay: -i * 2.3 + "s", animationDuration: 12 + (i % 3) * 4 + "s" }}>{c}</i>),
    6: <><i className="radar" /><i className="rings" /></>,
    7: <><i className="half-tr" /><i className="half-ru" /></>,
    8: <><i className="rays" style={{ opacity: 0.2, animationDuration: "40s" }} /><Snow n={8} /></>,
  };
  return <div className="bg" aria-hidden>{b[r] ?? <Snow n={16} />}</div>;
}
const Snow = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <i key={i} className="snow" style={{ left: (i * 37) % 100 + "%", animationDuration: 9 + (i % 5) * 3 + "s", animationDelay: -i * 1.9 + "s", scale: String(0.6 + (i % 4) * 0.4) }} />)}</>;

/** Gece yarısı saati: 12 ampul söner, ibre 12'ye yürür. */
export function Clock({ s, paused, size = 74 }: { s: Step; paused: boolean; size?: number }) {
  const left = useLeft(s, paused), total = Math.max(1, (s.end - s.start) / 1000), f = Math.min(1, left / total);
  const n = Math.ceil(left), hot = n <= 5 && n > 0 && !paused, prev = useRef(n);
  useEffect(() => {
    if (n !== prev.current && !paused) { if (n <= 5 && n > 0) play("tick"); else if (n === 0 && prev.current === 1) play("zero"); }
    prev.current = n;
  }, [n, paused]);
  return (
    <>
      {hot && <div className="edge" aria-hidden />}
      <div role="timer" aria-label={String(n)} className={cn("relative shrink-0", hot && "urgent")} style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="size-full">
          <circle cx="50" cy="50" r="48" fill={hot ? "#e5173f" : "rgb(0 0 0 / .38)"} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = ((i + 1) / 12) * Math.PI * 2 - Math.PI / 2, lit = (i + 1) / 12 > 1 - f - 0.001;
            return <circle key={i} cx={50 + 40 * Math.cos(a)} cy={50 + 40 * Math.sin(a)} r={i === 11 ? 5.5 : 4} fill={lit ? (hot ? "#fff" : "#ffc83d") : "rgb(255 255 255 / .2)"} />;
          })}
          <g transform={`rotate(${(1 - f) * 360} 50 50)`}><path d="M50 17v10" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></g>
          <text x="50" y="61" textAnchor="middle" fill="#fff" fontSize={n > 99 ? 24 : 31} fontWeight="800" fontFamily="var(--font-show)">{n > 99 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : n}</text>
        </svg>
      </div>
    </>
  );
}

export function Face({ p, size = 44, dim, badge }: { p: P; size?: number; dim?: boolean; badge?: ReactNode }) {
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center rounded-full bg-white/15 ring-2", p.lang === "tr" ? "ring-[#ff5a70]" : "ring-[#5b9bff]", dim && "opacity-35")} style={{ width: size, height: size, fontSize: size * 0.56, lineHeight: 1 }}>
      <span>{p.avatar}</span>
      {!p.on && <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-black/60 bg-zinc-400" />}
      {badge}
    </span>
  );
}
/** Kim cevapladı şeridi */
export function Crew() {
  const { v, s, t } = useG();
  const done = v.players.filter((p) => s.done.includes(p.id)).length;
  return (
    <div className="crew flex h-[84px] shrink-0 items-start justify-around pt-3" aria-label={t(`${done} kişi tamam`, `Готово: ${done}`)}>
      {v.players.map((p) => { const ok = s.done.includes(p.id); return <motion.div key={p.id} animate={ok ? { y: [0, -9, 0] } : {}} transition={{ duration: 0.35 }}><Face p={p} size={40} dim={!ok} /></motion.div>; })}
    </div>
  );
}

export function Key({ className, tone, children, ...p }: React.ComponentProps<typeof Button> & { tone?: "gold" | "red" | "ghost" | "green" }) {
  const c = { gold: ["#ffc83d", "#2d0b45"], red: ["#e5173f", "#fff"], ghost: ["#ffffff2b", "#fff"], green: ["#19c37d", "#03281a"] }[tone ?? "gold"];
  return <Button {...p} onPointerDown={() => play("tap")} style={{ "--k": tone ? c[0] : undefined, "--ki": tone ? c[1] : undefined, ...(tone === "ghost" ? { boxShadow: "none" } : {}) } as React.CSSProperties} className={cn("key h-auto min-h-16 w-full px-5 py-3 text-xl whitespace-normal hover:bg-[var(--k)] [&_svg:not([class*='size-'])]:size-6", className)}>{children}</Button>;
}

const SHAPES = ["#ffc83d", "#ff5d73", "#4dc4ff", "#5fe39a"];
const ICONS = [
  <path key="s" d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.300 3.500 1.300-7.200-5.200-5 7.100-.9z" />,
  <path key="b" d="M12 2a2 2 0 012 2.100c3.300.9 5 3.600 5 7v4l2 3H3l2-3v-4c0-3.400 1.700-6.100 5-7A2 2 0 0112 2zM9.500 19.500h5a2.500 2.500 0 01-5 0z" />,
  <path key="d" d="M12 1.500L22 12 12 22.500 2 12z" />,
  <path key="t" d="M12 1.500l5.500 7h-3l4.500 6h-3.500l4.500 5.500h-6.500V23h-3v-3H4l4.500-5.500H5l4.500-6h-3z" />,
];
/** Dört büyük cevap tuşu: her birinin rengi ve şekli sabittir (yıldız, çan, elmas, ağaç). */
export function Options({ items, onPick, picked, ok, small }: { items: ReactNode[]; onPick?: (i: number) => void; picked: number | null; ok?: number; small?: boolean }) {
  return (
    <div className="grid gap-3.5">
      {items.map((x, i) => {
        const reveal = ok !== undefined, right = reveal && i === ok, wrong = reveal && picked === i && !right, off = (reveal && !right && !wrong) || (!reveal && picked !== null && picked !== i);
        return (
          <motion.button key={i} type="button" disabled={picked !== null || reveal} onPointerDown={() => picked === null && !reveal && play("tap")} onClick={() => onPick?.(i)}
            initial={reveal ? false : { x: i % 2 ? 60 : -60, opacity: 0 }}
            animate={wrong ? { x: [0, -10, 10, -7, 7, 0], opacity: 1 } : right ? { x: 0, opacity: 1, scale: [1, 1.05, 1] } : { x: 0, opacity: off ? 0.32 : 1 }}
            transition={{ duration: 0.32, delay: reveal ? 0 : i * 0.05 }}
            style={{ "--k": right ? "#19c37d" : wrong ? "#8d1230" : SHAPES[i], "--ki": wrong ? "#fff" : "#1c0c3a" } as React.CSSProperties}
            className={cn("key flex w-full items-center gap-3 px-4 text-left leading-tight outline-none focus-visible:ring-4 focus-visible:ring-white", small ? "min-h-[62px] py-2 text-lg" : "min-h-[68px] py-2.5 text-[21px]", picked === i && !reveal && "ring-4 ring-white")}>
            <svg viewBox="0 0 24 24" className="size-7 shrink-0 opacity-75" fill="currentColor" aria-hidden>{right ? <path d="M9.500 19.500L2.500 12.500l2.800-2.800 4.200 4.200L18.700 4.700l2.800 2.800z" /> : wrong ? <path d="M5 2.500l7 7 7-7L21.500 5l-7 7 7 7-2.500 2.500-7-7-7 7L2.500 19l7-7-7-7z" /> : ICONS[i]}</svg>
            <span className="min-w-0 flex-1">{x}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function burst(big = false) {
  if (reduce()) return;
  const star = confetti.shapeFromPath({ path: "M10 0l3 6.500 7 .9-5.100 4.900 1.300 7L10 16l-6.200 3.300 1.300-7L0 7.400l7-.9z" });
  const colors = ["#ffc83d", "#ffffff", "#e5173f", "#8f5bff", "#4dc4ff"];
  void confetti({ particleCount: big ? 130 : 55, spread: big ? 110 : 75, startVelocity: big ? 48 : 36, origin: { y: 0.42 }, colors, shapes: [star, "square", "circle"], scalar: 1.15, zIndex: 60 });
}
/** Puan artınca: büyük +puan, yıldız yağmuru, konfeti ve ses */
export function ScorePop({ score }: { score: number }) {
  const prev = useRef(score), [pop, setPop] = useState<{ n: number; id: number } | null>(null);
  useEffect(() => {
    const d = score - prev.current; prev.current = score;
    if (d <= 0) return;
    setPop({ n: d, id: Date.now() }); play("good"); const a = setTimeout(() => play("points"), 260); burst(d >= 15);
    const t = setTimeout(() => setPop(null), 1900); return () => { clearTimeout(t); clearTimeout(a); };
  }, [score]);
  return (
    <AnimatePresence>
      {pop && (
        <motion.div key={pop.id} aria-live="polite" className="pointer-events-none absolute inset-0 z-50 grid place-items-center" exit={{ opacity: 0, y: -160, scale: 0.4 }} transition={{ duration: 0.4 }}>
          <motion.div initial={{ scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: -4 }} transition={{ type: "spring", stiffness: 380, damping: 15 }} className="relative">
            {Array.from({ length: 8 }, (_, i) => <motion.span key={i} className="absolute top-1/2 left-1/2" initial={{ x: "-50%", y: "-50%", scale: 0 }} animate={{ x: Math.cos((i * Math.PI) / 4) * 135 - 16, y: Math.sin((i * Math.PI) / 4) * 120 - 16, scale: [0, 1.2, 0], rotate: 200 }} transition={{ duration: 1.1, delay: 0.08 }}><Star className="size-8 fill-gold text-gold" /></motion.span>)}
            <span className="show block text-[84px] text-gold" style={{ textShadow: "0 5px 0 #a8480b, 0 14px 34px rgb(0 0 0 / .6)" }}>+{pop.n}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export const Gain = ({ n }: { n?: number }) => (n ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="show rounded-full bg-gold px-2.5 py-1 text-sm text-plum">+{n}</motion.span> : null);
/** Kim kaç puan aldı */
export function GainRow({ gains, fast }: { gains: Record<string, number>; fast?: string | null }) {
  const { v } = useG();
  return <div className="flex h-[84px] shrink-0 items-start justify-around pt-3">{v.players.map((p) => <div key={p.id} className="grid justify-items-center gap-1"><Face p={p} size={40} dim={!gains[p.id]} badge={fast === p.id ? <span className="absolute -top-2 -right-2 text-lg">⚡</span> : null} /><span className={cn("text-sm font-bold", gains[p.id] ? "text-gold" : "text-white/40")}>{gains[p.id] ? "+" + gains[p.id] : "0"}</span></div>)}</div>;
}
export const Cloth = ({ lang, children, className }: { lang: Lang; children: ReactNode; className?: string }) => (
  <div className={cn("relative shrink-0 overflow-hidden rounded-[26px] p-5 shadow-[0_10px_30px_rgb(0_0_0/.35)]", lang === "tr" ? "cloth-tr" : "cloth-ru", className)}>{children}</div>
);
