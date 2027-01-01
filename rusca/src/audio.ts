import { plain } from "./ru.ts";
import { get } from "./store.ts";
// Rusça seslendirme telefonun kendi sesiyle yapılır.
const S = typeof speechSynthesis === "undefined" ? undefined : speechSynthesis;
let voices: SpeechSynthesisVoice[] = [];
const read = () => { voices = (S?.getVoices() ?? []).filter((v) => /^ru/i.test(v.lang)); };
read(); S?.addEventListener?.("voiceschanged", read);
/** Telefonda ses listesi geldi ama içinde Rusça yoksa true */
export const noRussian = () => !S || (S.getVoices().length > 0 && voices.length === 0);
let run = 0;
function one(text: string, slow: boolean, who: "A" | "B"): Promise<void> {
  return new Promise((res) => {
    if (!S || noRussian()) return res();
    const u = new SpeechSynthesisUtterance(plain(text));
    u.lang = "ru-RU"; u.rate = slow ? 0.55 : 0.88;
    const v = who === "B" && voices.length > 1 ? voices[1] : voices[0];
    if (v) u.voice = v;
    if (who === "B" && voices.length < 2) u.pitch = 0.75;
    let t = 0; const end = () => { clearTimeout(t); res(); };
    t = window.setTimeout(end, 2500 + text.length * (slow ? 260 : 150)); // iOS bazen bitişi bildirmez
    u.onend = u.onerror = end; S.speak(u);
  });
}
export function stop() { run++; S?.cancel(); }
export async function speak(text: string, slow = get().slow, who: "A" | "B" = "A") { stop(); await one(text, slow, who); }
export async function speakAll(lines: { ru: string; who: "A" | "B" }[], slow: boolean, on: (i: number) => void) {
  stop(); const me = run;
  for (let i = 0; i < lines.length; i++) {
    if (run !== me) return; on(i); await one(lines[i].ru, slow, lines[i].who);
    if (run !== me) return; await new Promise((r) => setTimeout(r, 350));
  }
  if (run === me) on(-1);
}
let ctx: AudioContext | undefined;
export function ding(ok: boolean) {
  try {
    ctx ??= new AudioContext(); void ctx.resume();
    (ok ? [660, 880] : [240, 200]).forEach((f, i) => { const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.09; o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.22); });
  } catch { /* ses yoksa ders sürer */ }
}
