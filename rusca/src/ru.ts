const V = "аеёиоуыэюя";
/** приве'т → приве́т (ekranda) */
export const show = (s: string) => s.replace(/([аеёиоуыэюяАЕЁИОУЫЭЮЯ])'/g, "$1\u0301");
/** Vurgusuz düz yazı (seslendirme ve karşılaştırma için) */
export const plain = (s: string) => s.replace(/'/g, "");
export const norm = (s: string) => plain(s).toLowerCase().replace(/[.,!?…«»"():;—]/g, "").replace(/\s+/g, " ").trim();
export const tokens = (s: string) => s.replace(/[.,!?…«»"():;—]/g, "").split(/\s+/).filter(Boolean);

const C: Record<string, string> = { б: "b", в: "v", г: "g", д: "d", ж: "j", з: "z", й: "y", к: "k", л: "l", м: "m", н: "n", п: "p", р: "r", с: "s", т: "t", ф: "f", х: "h", ц: "ts", ч: "ç", ш: "ş", щ: "şş" };
const VOICELESS: Record<string, string> = { б: "п", в: "ф", г: "к", д: "т", ж: "ш", з: "с" };
const VOICED: Record<string, string> = { п: "б", к: "г", т: "д", с: "з", ш: "ж" };
// Kurala uymayan okunuşlar. Büyük harf yerine * vurgulu ünlüyü izler.
const X: Record<string, string> = {
  "здра'вствуйте": "zdra*stvuyte", "пожа'луйста": "paja*lsta", "что": "şto*", "сего'дня": "sivo*dnya", "его'": "yivo*", "кафе'": "kafe*", "коне'чно": "kanye*şna",
  "со'лнце": "so*ntse", "се'рдце": "sye*rtse", "ле'стница": "lye*snitsa", "пра'здник": "pra*znik", "по'здно": "po*zna", "легко'": "lihko*", "интерне'т": "interne*t", "компью'тер": "kampyu*ter", "сви'тер": "svi*ter", "не": "ni", "но": "no", "дени'з": "deni*z", "сейча'с": "siyça*s", "счёт": "şşo*t", "мужчи'на": "muşşi*na", "пятьдеся'т": "pidisya*t", "шестьдеся'т": "şızdisya*t", "отли'чно": "atli*çna",
  "сча'стье": "şşa*stye", "пятьсо'т": "pitso*t", "шестьсо'т": "şısso*t", "интере'сно": "intirye*sna",
};
export type Seg = { t: string; s: boolean };
/** Türkçe harflerle yaklaşık okunuş; s=true vurgulu parça */
export function reading(src: string): Seg[] {
  const out: Seg[] = [];
  const words = tokens(src).flatMap((w) => w.split("-"));
  const join = words.map((w) => /^[всквбж]$/i.test(w));
  let carry = "";
  words.forEach((w, i) => {
    if (join[i]) { carry = w.toLowerCase(); return; }
    if (out.length) out.push({ t: " ", s: false });
    const low = w.toLowerCase();
    if (carry) out.push({ t: (/^[птксшщчцхф]/.test(low) ? C[VOICELESS[carry] ?? carry] : /^[бгджз]/.test(low) ? C[VOICED[carry] ?? carry] : C[carry]) + " ", s: false });
    const r = one(low, low);
    carry = "";
    out.push(...r);
  });
  return out;
}
function seg(s: string): Seg[] { const m = /^(.*?)(.)\*(.*)$/.exec(s); return m ? [{ t: m[1], s: false }, { t: m[2], s: true }, { t: m[3], s: false }].filter((x) => x.t) : [{ t: s, s: false }]; }
function one(w: string, bare: string): Seg[] {
  if (X[bare]) return seg(X[bare]);
  // harfler ve vurgu
  const ch: string[] = [], st: boolean[] = [];
  for (const c of w) { if (c === "'") st[st.length - 1] = true; else { ch.push(c); st.push(c === "ё"); } }
  const vow = ch.filter((c) => V.includes(c)).length;
  if (vow === 1 && !st.includes(true) && !["не", "из", "и", "а", "но", "на", "без", "до", "во", "у", "по", "за", "от"].includes(bare)) st[ch.findIndex((c) => V.includes(c))] = true;
  const s = ch.join("");
  // ünsüz benzeşmesi, sondan başa
  for (let i = ch.length - 1; i >= 0; i--) {
    let j = i + 1; while (ch[j] === "ь" || ch[j] === "ъ") j++;
    const n = ch[j];
    if (VOICELESS[ch[i]] && (n === undefined || "пткфсшщчцх".includes(n))) ch[i] = VOICELESS[ch[i]];
    else if (VOICED[ch[i]] && n && "бгджз".includes(n)) ch[i] = VOICED[ch[i]];
  }
  const out: Seg[] = [];
  const add = (t: string, str = false) => { const l = out[out.length - 1]; if (l && !str && !l.s) l.t += t; else out.push({ t, s: str }); };
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i], p = ch[i - 1], last = i === ch.length - 1, S = !!st[i];
    if (/(ого|его)$/.test(s) && i === ch.length - 2 && s !== "немного" && s !== "много" && s !== "дорого") { add("v"); continue; }
    if (c === "т" && /ться$|тся$/.test(s) && i >= s.length - 4) { add("tsa"); break; }
    if (C[c]) { if (c === "щ" && p === "щ") continue; add(C[c]); continue; }
    if (c === "ь") { add("’"); continue; }
    if (c === "ъ") continue;
    const open = i === 0 || V.includes(p) || p === "ь" || p === "ъ", hard = "жшц".includes(p), soft = "чщ".includes(p);
    let y = "", v = "";
    switch (c) {
      case "а": v = soft && !S && !last ? "i" : "a"; break;
      case "о": v = S ? "o" : "a"; break;
      case "у": v = "u"; break;
      case "ы": v = "ı"; break;
      case "э": v = S ? "e" : "e"; break;
      case "и": v = hard ? "ı" : "i"; break;
      case "е": y = open || (S && !hard && !soft) ? "y" : ""; v = S || last ? "e" : hard ? "ı" : "i"; break;
      case "ё": y = hard || soft ? "" : "y"; v = "o"; break;
      case "ю": y = soft ? "" : "y"; v = "u"; break;
      case "я": y = open || S || last ? "y" : ""; v = S || last ? "a" : "i"; break;
    }
    if (y) add(y);
    add(v, S);
  }
  return out;
}
export const readStr = (s: string) => reading(s).map((x) => x.t).join("");
