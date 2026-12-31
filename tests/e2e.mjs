// 7 ayrı tarayıcı oturumu (iPhone boyutu, dokunmatik) ile gerçek arayüz üzerinden oynar.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const OUT = process.env.OUT ?? "test-results"; mkdirSync(OUT, { recursive: true });
const URL_ = process.env.APP ?? "http://localhost:5173";
const br = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const errs = { list: [], push(m) { if (!this.list.includes(m)) { this.list.push(m); console.log("HATA", m); } } }, pages = [], names = ["Okay", "Marina", "Babaanne", "Dmitri", "Elif", "Svetlana", "Can"].slice(0, +(process.env.N ?? 7)), others = names.map((_, i) => i).slice(1);
const ORDER = [7, 2, 3, 4, 5, 6, 1, 8], pos = (r) => { const i = ORDER.indexOf(r); return i < 0 ? 99 : i; };
const signals = Array(7).fill(0);
const small = { width: 375, height: 667 }, big = { width: 393, height: 780 };
for (let i = 0; i < names.length; i++) {
  const c = await br.newContext({ viewport: i === 2 ? small : big, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: i % 2 ? "ru-RU" : "tr-TR", permissions: ["microphone"] });
  const p = await c.newPage(); await p.addInitScript((a) => { window.__api = a; }, process.env.API ?? "/api/game"); p.on("pageerror", (e) => errs.push(names[i] + ": " + e.message)); p.on("console", (m) => m.type() === "error" && !/40\d|Failed to load/.test(m.text()) && errs.push(names[i] + " console: " + m.text().slice(0, 200)));
  p.on("websocket", (w) => w.on("framereceived", (f) => { if (String(f.payload).includes("sync")) signals[i]++; }));
  pages.push(p);
}
const shots = new Set();
const shot = async (i, n) => { if (shots.has(n)) return; shots.add(n); await pages[i].screenshot({ path: `${OUT}/${n}.png` }); };
const enter = async (i, code) => {
  const p = pages[i]; await p.goto(code ? `${URL_}/?oda=${code}` : URL_);
  if (!code) { await p.waitForTimeout(2300); await shot(i, "00-acilis"); await p.getByRole("button", { name: "Yeni oda kur" }).tap(); }
  await p.locator("input[autocomplete=given-name]").fill(names[i]); await p.locator(`button[aria-label]`).filter({ hasText: ["🦊", "🐼", "👑", "🐯", "🦄", "🐧", "🤖"][i] }).first().tap();
  if (i === 1) await shot(i, "01-katil-ru");
  await p.locator("button[type=submit]").tap(); await p.getByTestId("code").waitFor();
};
await enter(0); const code = (await pages[0].getByTestId("code").innerText()).trim();
await Promise.all(others.map((i) => enter(i, code)));
await pages[0].waitForTimeout(700); await shot(0, "02-lobi");
await Promise.all(others.map((i) => pages[i].getByRole("button", { name: i % 2 ? "Я готов" : "Hazırım" }).tap()));
const last = names.length - 1, kucuk = Math.min(2, last); await pages[kucuk].waitForTimeout(500); await shot(kucuk, "03-lobi-kucuk");
await pages[0].getByRole("button", { name: /başlat!|Tek başına/ }).tap();

// Yeniden bağlanma: 4. oyuncu oyun ortasında sayfayı yeniler
let reloaded = false;
const small_ = [];
const audit = async (i, tag) => { // dokunma alanı ve taşma denetimi
  const r = await pages[i].evaluate(() => ({ clip: (() => { const m = document.querySelector("main .scroll"); return m ? m.scrollHeight - m.clientHeight : 0; })(), over: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll("main button")].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 40); }).map((b) => b.innerText.slice(0, 30) || b.ariaLabel) }));
  if (r.clip > 8) console.log('   kaydırma gerekiyor', tag, r.clip + 'px'); if (r.over) small_.push(tag + ": yatay taşma"); if (process.env.V) console.log(tag, JSON.stringify(r)); if (r.small.length) small_.push(tag + ": küçük tuş " + r.small);
};
const state = (i) => pages[i].evaluate(async () => { const s = JSON.parse(localStorage.getItem("nys-session")); return (await fetch(window.__api, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "state", token: s.token }) })).json(); });
const skip = (step) => pages[0].evaluate(async (step) => { const s = JSON.parse(localStorage.getItem("nys-session")); await fetch(window.__api, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "skip", token: s.token, step }) }); }, step);
if (process.env.FROM) await pages[0].evaluate(async ([from, order]) => { // belirli tura atla
  const s = JSON.parse(localStorage.getItem("nys-session")), call = async (b) => (await fetch(window.__api, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: s.token, ...b }) })).json();
  for (;;) { const v = await call({ op: "state" }); if (v.step && order.indexOf(v.step.r) >= from) return; if (v.step) for (let i = v.step.i; i < v.step.i + 5; i++) await call({ op: "skip", step: i }); }
}, [pos(+process.env.FROM), ORDER]);
const tapIf = async (l) => { try { if (await l.count() && await l.first().isEnabled()) { await l.first().tap({ timeout: 700 }); return true; } } catch { /* ekran değişti */ } return false; };
const t0 = Date.now(), upto = Number(process.env.TO ?? 9), limit = Number(process.env.LIMIT ?? 540) * 1000, seen = {};
let prev = -1, fin = null;
while (Date.now() - t0 < limit) {
  const v = await state(0); if (!v.step) continue; const s = v.step, first = s.i !== prev; prev = s.i;
  const id = `${s.r}-${s.k}${s.src ? "-" + s.src : ""}${s.sub ? "-" + s.sub : ""}`;
  if (pos(s.r) > pos(upto)) { fin = v; break; }
  if (s.k === "end") { await pages[0].waitForTimeout(7200); await shot(0, "8-end"); await shot(kucuk, "8-end-kucuk"); fin = v; break; }
  if (!seen[id]) { console.log(Math.round((Date.now() - t0) / 1000) + "s", id); await pages[0].waitForTimeout(s.k === "board" ? 2400 : 650); await Promise.all([shot(0, id), shot(Math.min(1, last), id + "-ru"), shot(kucuk, id + "-kucuk")]); await audit(kucuk, id); seen[id] = 1; }
  // FAST: her türden ilk ikisi oynanır, gerisi yöneticinin "Bunu geç" komutuyla atlanır
  if (process.env.FAST && (s.n > 1 || ["intro", "mcR", "voteR", "freeR", "wordR", "provR", "rateR", "letter"].includes(s.k)) && s.r !== 8) { await skip(s.i); continue; }
  if (s.r === 2 && !reloaded && last >= 3) { reloaded = true; await pages[3].reload(); await pages[3].getByLabel("Меню").waitFor(); }
  await Promise.all(pages.map(async (p, i) => {
    if (s.k !== "agent" && s.done.includes(v.players.find((x) => x.name === names[i]).id)) return;
    const b = (tr, ru) => p.getByRole("button", { name: i % 2 ? ru : tr, exact: true });
    try {
      if (s.k === "mc" || s.k === "provA" || s.k === "provB") await p.locator("main button.key:enabled").nth((i + s.i) % 4).tap({ timeout: 700 });
      else if (s.k === "free") { await p.locator("main textarea").fill(["Buzdolabını sonuna kadar boşaltırdım", "Я бы съел весь оливье, пока никто не видит", "Torunlarımı şaşırtırdım", "Поехал бы на трамвае бесплатно"][i % 4], { timeout: 700 }); await b("Gönder", "Отправить").tap({ timeout: 700 }); }
      else if (s.k === "freeV") await p.locator("main button:enabled").nth(i % 3).tap({ timeout: 700 });
      else if (s.k === "prep") await tapIf(b("Hazırım, başla", "Готов, начать"));
      else if (s.k === "act") await tapIf(b("Bitirdim", "Готово"));
      else if (s.k === "vote") await tapIf(b("Başardı", "Справился"));
      else if (s.k === "word") { const inp = p.locator("main input"); if (!(await inp.inputValue({ timeout: 500 }))) { const L = (await inp.getAttribute("placeholder"))[0].toLowerCase(); await inp.fill(L + (i % 2 ? "ароза" : "alem") + (i > 3 ? i : ""), { timeout: 900 }); await inp.press("Enter"); } }
      else if (s.k === "wordV") await tapIf(b("Onayla", "Подтвердить"));
      else if (s.k === "agent") { if (i === 0 && !seen.card) { seen.card = 1; await b("Gizli görev kartı", "").tap(); await p.waitForTimeout(1100); await shot(0, "6-agent-kart"); await p.waitForTimeout(100); } if (!(await tapIf(b("Evet", "Да")))) await tapIf(b("Görevi tamamladım", "Задание выполнено")); if (await b("Evet", "Да").count()) await shot(i, "6-agent-onay"); }
      else if (s.k === "rec") { if (await tapIf(b("Kayda başla", "Начать запись"))) { await p.waitForTimeout(1700); if (i === 0) await shot(0, "7-rec-kayitta"); await tapIf(b("Kaydı bitir", "Остановить запись")); await b("Diğerleriyle paylaş", "Поделиться со всеми").waitFor({ timeout: 6000 }); if (i === 0) await shot(0, "7-rec-hazir"); await tapIf(b("Diğerleriyle paylaş", "Поделиться со всеми")); } }
      else if (s.k === "rate") { const g = p.locator("main .grid-cols-6"); if (await g.count() === 3) { if (!seen["play" + i]) { seen["play" + i] = 1; await tapIf(b("Kaydı dinle", "Прослушать")); const ok = await p.evaluate(() => new Promise((r) => setTimeout(() => { const a = document.querySelector("audio"); r(!!a && !a.error && a.readyState >= 2); }, 350))); if (!ok) errs.push(names[i] + ": kayıt çalınamadı"); } for (const [k, n] of [[0, 4], [1, 4], [2, 5]]) await g.nth(k).locator("button").nth(n).tap({ timeout: 900 }); await tapIf(b(/Puanı ver/, /Поставить оценку/)); } }
      else if (s.k === "board" && i === 0 && !first) await tapIf(b("Devam et", ""));
      else if (s.k === "intro" && i === 0 && process.env.FAST) await p.waitForTimeout(100);
    } catch (e) { if (!/Timeout|detached|not attached/.test(e.message)) errs.push(names[i] + " " + id + ": " + e.message.slice(0, 160)); }
  }));
}
console.log("adım türleri:", Object.keys(seen).length, "| süre sn:", Math.round((Date.now() - t0) / 1000), "| bitti:", !!fin);
if (fin) { console.log("puanlar:", fin.players.map((p) => p.name + " " + p.score).join(", ")); const all = await Promise.all(pages.map(async (_, i) => (await state(i)).players.map((p) => p.score).join())); console.log("bütün telefonlarda aynı puan:", new Set(all).size === 1); }
console.log("canlı sinyal sayısı:", signals.join()); console.log("ekran sorunları:", small_.length ? small_ : "yok"); console.log("hatalar:", errs.list.length ? errs.list : "yok");
await br.close(); process.exit(fin && !errs.list.length ? 0 : 1);
