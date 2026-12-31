# NEW YEAR SHOW 2027
7 kişiye kadar Türkçe/Rusça gerçek zamanlı parti oyunu. Herkes kendi telefonundan oynar.

- `src/` telefon arayüzü (React, TypeScript, Tailwind, shadcn/ui, Magic UI, Motion, Lucide)
- `supabase/functions/game/` oyun motoru ve API (Supabase Edge Function). Puanlar yalnızca burada hesaplanır.
- `supabase/migrations/` veritabanı (API'ye kapalı `nys` şeması)
- `server/` yerel test sunucusu. Canlıdaki ile aynı kodu gerçek Postgres üzerinde çalıştırır.
- `tests/` 7 oyunculu uçtan uca testler

Yerel: `npm i`, `npm run db:local`, `npm run api:local`, `npm run dev`. Test: `npm run test:engine`, `npm run test:e2e`.
