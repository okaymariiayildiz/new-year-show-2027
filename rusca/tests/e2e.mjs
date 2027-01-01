// Derlenmiş uygulamayı iPhone boyutunda baştan sona oynar: node tests/e2e.mjs [adres] [görüntü klasörü]
import { chromium } from "playwright";
const URL = process.argv[2] ?? "http://127.0.0.1:4173", OUT = process.argv[3];
const VOICE = `(() => { const spoken = (window.__spoken = []); const v = { lang: "ru-RU", name: "Test" }; const s = { getVoices: () => [v], addEventListener() {}, cancel() {}, speak(u) { spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 15); } };
Object.defineProperty(window, "speechSynthesis", { value: s }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; })()`;
const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" });
const errors = [], seen = new Set();
async function phone(w, h, dark) { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: process.env.PART ? "reduce" : "no-preference", isMobile: true, hasTouch: true, colorScheme: dark ? "dark" : "light", locale: "tr-TR" }); const p = await c.newPage(); await p.addInitScript(VOICE); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text())); await p.goto(URL); return p; }
const shot = async (p, n) => { if (OUT) { await p.waitForTimeout(420); await p.screenshot({ path: `${OUT}/${n}.png` }); } };
const fits = async (p, at) => { const bad = await p.evaluate(() => [...document.querySelectorAll(".cover button, .cover p, .cover .ru, .page *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className + ":" + e.textContent.slice(0, 30))); if (bad.length) errors.push(`${at} taşıyor: ${bad[0]}`); };
const strip = (s) => s.normalize("NFD").replace(/\u0301/g, "").replace(/'/g, "").normalize("NFC");
const tap = async (p, sel, txt) => { const ok = await p.evaluate(([sel, txt]) => { const st = (s) => s.normalize("NFD").replace(/\u0301/g, "").replace(/'/g, "").normalize("NFC"); const e = [...document.querySelectorAll(sel)].find((x) => !x.disabled && st(x.textContent.trim()) === st(txt)); if (e) e.click(); return !!e; }, [sel, txt]); if (!ok) throw new Error(`bulunamadı: ${sel} "${txt}" → ${(await p.innerText(".cover")).slice(0, 300)}`); };
const btn = (p, t) => p.click(`.cover button:text-is("${t}")`);
async function play(p, id, tag, wrongEvery = 0, stopAt = Infinity) {
  let n = 0;
  while (true) {
    if (n++ > 120) throw new Error("ders bitmiyor " + id);
    if (await p.$(".stat")) break;
    const r = await p.evaluate(() => JSON.parse(localStorage.getItem("rusca-a1") ?? "{}").resume), s = r ? r.steps[r.i] : { k: "goal" };
    if (r && r.i >= stopAt) return;
    await fits(p, `${tag} ${id} ${s.k}`);
    const key = s.k + (s.ask ?? "") + (s.byEar ?? ""); if (!seen.has(tag + key)) { seen.add(tag + key); await shot(p, `${tag}-${id}-${s.k}-${seen.size}`); }
    const wrong = wrongEvery && n % wrongEvery === 0 && !s.retry;
    if (s.k === "goal") await btn(p, "Başla");
    else if (["letters", "words", "sents"].includes(s.k)) await btn(p, "Devam");
    else if (s.k === "note") await btn(p, "Anladım");
    else if (s.k === "pick") { await tap(p, ".opt", wrong ? s.opts.find((o) => o.t !== s.a).t : s.a); await p.waitForSelector(".fb"); if (!seen.has(tag + "fb" + wrong)) { seen.add(tag + "fb" + wrong); await shot(p, `${tag}-${id}-fb-${wrong ? "yanlis" : "dogru"}`); } await btn(p, "Devam"); }
    else if (s.k === "build") { const c = strip(s.ru).toLowerCase().replace(/[.,!?]/g, "").split(/\s+/); for (const x of c) await p.evaluate((x) => { const st = (s) => s.normalize("NFD").replace(/\u0301/g, "").normalize("NFC").toLowerCase(); [...document.querySelectorAll(".bank .tile")].find((e) => !e.disabled && st(e.textContent) === x).click(); }, x); await btn(p, "Kontrol et"); if (!(await p.$(".fb.good"))) throw new Error("cümle kabul edilmedi " + s.ru); await btn(p, "Devam"); }
    else if (s.k === "spell") { for (const x of strip(s.ru).toLowerCase()) if (x !== " ") await tap(p, ".bank .tile", x); await btn(p, "Kontrol et"); if (!(await p.$(".fb.good"))) throw new Error("kelime kabul edilmedi " + s.ru); await btn(p, "Devam"); }
    else if (s.k === "say") { await btn(p, "Cevabı göster"); await shotOnce(p, tag, "say2"); await btn(p, wrong ? "Bilemedim" : "Bildim"); }
    else if (s.k === "scene") { await tap(p, ".opt", s.turns[0].bad[0].ru); await p.waitForSelector(".cover .warn"); await shotOnce(p, tag, "sahne-yanlis"); for (const t of s.turns) { await p.waitForFunction((x) => [...document.querySelectorAll(".opt")].some((e) => e.textContent.normalize("NFD").replace(/\u0301/g, "").normalize("NFC") === x), strip(t.good.ru), { timeout: 5000 }); await tap(p, ".opt", t.good.ru); } await shotOnce(p, tag, "sahne-son"); await btn(p, "Devam"); }
    else if (s.k === "listen") await listen(p, tag);
    await p.waitForTimeout(15);
  }
}
const shotOnce = async (p, tag, k) => { if (!seen.has(tag + k)) { seen.add(tag + k); await shot(p, `${tag}-${k}`); } };
async function listen(p, tag) { await p.click('.cover [aria-label="Dinle"]'); await p.waitForSelector('.act .btn:not([disabled])', { timeout: 8000 }); await p.click(".act .btn"); for (let i = 0; i < 2; i++) { await p.click(".opt >> nth=0"); await shotOnce(p, tag, "soru"); await btn(p, "Devam"); } await shotOnce(p, tag, "metin"); await btn(p, "Bitir"); }
const open = async (p, t) => { await p.click('.tabs button:has-text("Dersler")'); await p.click(`.row:has-text("${t}")`); if (await p.$("text=Yine de açmak için")) await p.click(`.row:has-text("${t}")`); await p.waitForSelector(".cover"); };

const p = await phone(390, 844, false);
await shot(p, "bugun-ilk"); await p.click(".next");
await play(p, "a1", "14", 7, 8); // yarıda bırak, kaldığı yerden sürsün
await p.click('[aria-label="Kapat"]'); const before = (await p.evaluate(() => JSON.parse(localStorage.getItem("rusca-a1")).resume.i)); await p.reload(); await p.click("text=Kaldığın yerden sür");
if ((await p.evaluate(() => JSON.parse(localStorage.getItem("rusca-a1")).resume.i)) !== before) errors.push("kaldığı yer kayboldu");
await play(p, "a1", "14", 7); await shot(p, "sonuc"); await btn(p, "Bitti");
for (const t of (process.env.PART ? ["Sahte dostlar", "Şehir harfleri", "Y'li sesler", "Hışırtılı harfler", "Son üç harf", "Selamlaşma", "Tanışma", "Ben, sen, o", "Kelimelerin cinsiyeti", "Sayılar ve yaş", "Aile", "Kafede", "Alışveriş", "Yol sorma", "Nerede yaşıyorsun?", "Rusça konuşuyorum", "İstemek ve sevmek", "Zaman ve saat", "Haftanın günleri", "Yolculuk", "Renkler ve sıfatlar", "Hava durumu", "Geçmiş zaman", "Yardım iste"].filter((_, i) => i % 4 === +process.env.PART) : ["Kafede"])) { const row = p.locator(".row", { has: p.locator(`.main:text("${t}")`) }).first(); await p.click('.tabs button:has-text("Dersler")'); await row.click(); if (!(await p.$(".cover"))) await row.click(); await play(p, t.slice(0, 6), "14", 9); await btn(p, "Bitti"); }
// yarın: tekrar kartları gelmeli ve ilerlemeli
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("rusca-a1")); for (const k in s.cards) s.cards[k].d -= 1; localStorage.setItem("rusca-a1", JSON.stringify(s)); }); await p.reload(); await shot(p, "bugun-tekrar");
await p.click('.row:has-text("Tekrar")');
for (let n = 0; n < 60 && !(await p.$(".stat")); n++) { if (await p.$("text=Cevabı göster")) { await btn(p, "Cevabı göster"); await btn(p, "Bildim"); } else if (await p.$(".bank")) { await p.click(".bank .tile >> nth=0"); await btn(p, "Kontrol et"); await btn(p, "Devam"); } else { await p.click(".opt >> nth=0"); await btn(p, "Devam"); } }
const boxes = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem("rusca-a1")).cards).filter((c) => c.b > 0).length); if (!boxes) errors.push("tekrar aralığı uzamadı");
if (await p.$(".stat")) await btn(p, "Bitti"); else await p.click('[aria-label="Kapat"]');
await p.click('.row:has-text("hız turu")'); await p.waitForSelector(".opt"); await shot(p, "hiz"); await p.click('[aria-label="Kapat"]');
await p.click('.tabs button:has-text("Dersler")'); await shot(p, "dersler"); await p.click('.seg button:has-text("B1")'); await shot(p, "b1"); await fits(p, "b1");
await p.click('.tabs button:has-text("Dinleme")'); await shot(p, "dinleme"); await p.click(".row >> nth=0"); await listen(p, "14d");
await p.click('.tabs button:has-text("Kelimeler")'); await shot(p, "kelimeler"); await p.fill("input", "EKMEK"); if (!(await p.$(".row"))) errors.push("arama"); await shot(p, "ara"); await p.fill("input", ""); await p.click('.row:has-text("Giyim")'); await shot(p, "paket"); await p.click('.sheet button:text-is("Bitti")');
await p.click('.tabs button:has-text("Bugün")'); await p.click('[aria-label="Ayarlar"]'); await shot(p, "ayarlar");
// yedek kodu gidip gelmeli
await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(); }); await p.click("text=Yedek kodu kopyala"); const code = await p.inputValue("textarea");
const se = await phone(320, 568, true); await se.click('[aria-label="Ayarlar"]'); await se.fill("textarea", code); await se.click("text=Koddan geri yükle"); if (!(await se.$("text=İlerlemen geri yüklendi."))) errors.push("yedek geri yüklenmedi"); await se.fill("textarea", "bozuk"); await se.click("text=Koddan geri yükle"); await se.waitForSelector("text=Bu kod okunamadı"); await se.click('.sheet button:text-is("Bitti")'); await shot(se, "se-bugun");
await open(se, "Yol sorma"); await play(se, "yol", "se", 8);
await b.close(); console.log(errors.length ? errors : "sorun yok"); process.exit(errors.length ? 1 : 0);
