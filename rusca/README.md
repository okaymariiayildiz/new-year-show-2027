# Rusça
Türkçe konuşan yetişkinler için günlük konuşma Rusçası. Tek kişilik, telefonda çalışır. A1 hazır; A2, B1 ve B2'nin yalnız planı var (`src/plan.ts`).

- `src/content.ts` dersler, `src/listening.ts` dinleme, `src/packs.ts` kelime paketleri. Vurgu, ünlüden sonra `'` ile yazılır.
- `src/session.ts` ders akışı, `src/store.ts` aralıklı tekrar ve kayıt (yalnız telefonda), `src/ru.ts` Türkçe harflerle okunuş.
- `npm test` içerik denetimi. `tests/check.py` vurgu ve cinsiyeti OpenRussian sözlüğüyle karşılaştırır.
- `npm run build && npx vite preview`, sonra `node tests/e2e.mjs` (PART=0..3 ile bütün dersler).
