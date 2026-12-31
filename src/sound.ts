// Tüm efektler Web Audio ile üretilir; dosya indirmez, gecikmesizdir.
let ctx: AudioContext | null = null, out: GainNode;
export let soundOn = localStorage.getItem("nys-sound") !== "0";
export const setSound = (v: boolean) => { soundOn = v; localStorage.setItem("nys-sound", v ? "1" : "0"); if (v) { unlock(); play("good"); } };
export function unlock() {
  const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!A) return;
  if (!ctx) { ctx = new A(); const c = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.55; out.connect(c).connect(ctx.destination); }
  if (ctx.state !== "running") void ctx.resume();
}
["pointerdown", "touchend", "click"].forEach((e) => window.addEventListener(e, unlock, { passive: true }));
function n(f: number, t: number, d: number, type: OscillatorType = "triangle", v = 0.3, to?: number) {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), s = ctx!.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g).connect(out); o.start(s); o.stop(s + d + 0.05);
}
const bell = (f: number, t: number, d = 1.1, v = 0.2) => { n(f, t, d, "sine", v); n(f * 2.76, t, d * 0.5, "sine", v * 0.35); n(f * 5.4, t, d * 0.2, "sine", v * 0.15); };
const FX = {
  start: () => { [392, 523, 659, 784].forEach((f, i) => n(f, i * 0.12, 0.3, "sawtooth", 0.13)); [523, 659, 784, 1047].forEach((f) => n(f, 0.52, 0.9, "triangle", 0.16)); bell(2093, 0.55); },
  round: () => { n(180, 0, 0.45, "sawtooth", 0.12, 900); bell(1318, 0.38, 0.9); bell(1976, 0.5, 0.9); },
  tick: () => { n(1200, 0, 0.06, "square", 0.12); n(600, 0, 0.08, "sine", 0.22); },
  zero: () => bell(660, 0, 1.2, 0.3),
  tap: () => n(520, 0, 0.09, "triangle", 0.22, 780),
  good: () => { n(659, 0, 0.14, "triangle", 0.28); n(988, 0.1, 0.32, "triangle", 0.28); },
  bad: () => { n(233, 0, 0.2, "sawtooth", 0.13, 196); n(175, 0.18, 0.38, "sawtooth", 0.13, 116); },
  points: () => [1047, 1319, 1568, 2093].forEach((f, i) => bell(f, i * 0.07, 0.6, 0.15)),
  secret: () => { n(110, 0, 0.8, "sine", 0.35, 82); n(466, 0.1, 0.5, "triangle", 0.1); n(440, 0.35, 0.7, "triangle", 0.1); },
  drum: () => { for (let i = 0; i < 50; i++) n(95 + Math.random() * 25, i * 0.1 * (1 - i / 160), 0.09, "triangle", 0.1 + i / 260); },
  final: () => {
    const m: [number, number, number][] = [[523, 0, 0.18], [523, 0.18, 0.18], [523, 0.36, 0.18], [698, 0.54, 0.5], [880, 1.04, 0.5], [784, 1.54, 0.25], [880, 1.79, 0.25], [1047, 2.04, 1.4]];
    m.forEach(([f, t, d]) => { n(f, t, d + 0.1, "sawtooth", 0.11); n(f / 2, t, d + 0.1, "triangle", 0.18); n(f * 1.26, t, d, "triangle", 0.07); });
    for (let i = 0; i < 12; i++) bell(1047 + (i % 4) * 262, 2.1 + i * 0.14, 0.8, 0.09);
  },
};
export type Fx = keyof typeof FX;
export function play(k: Fx) { if (!soundOn || !ctx || ctx.state !== "running") return; try { FX[k](); } catch { /* ses yoksa oyun sürer */ } }

/** Örnek okuma: telefonun kendi Türkçe/Rusça sesi. */
export const canSpeak = (l: "tr" | "ru") => "speechSynthesis" in window && (speechSynthesis.getVoices().length === 0 || speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(l)));
if ("speechSynthesis" in window) speechSynthesis.getVoices();
export function speak(text: string, l: "tr" | "ru", slow: boolean, end: () => void) {
  if (!("speechSynthesis" in window)) return end();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = l === "tr" ? "tr-TR" : "ru-RU"; u.rate = slow ? 0.6 : 0.9;
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(l)); if (v) u.voice = v;
  u.onend = u.onerror = end; speechSynthesis.speak(u);
}
