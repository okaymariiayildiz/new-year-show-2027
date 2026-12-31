// Yerel geliştirme/test: canlıdaki ile AYNI handler + gerçek Postgres. Realtime yerine SSE.
import postgres from "postgres";
import { handle } from "../supabase/functions/game/handler.ts";
import { SCALE } from "../supabase/functions/game/engine.ts";
SCALE.v = Number(process.env.TIME_SCALE ?? 1);
const url = process.env.DB ?? "postgres://postgres@127.0.0.1:5439/nys";
const sql = postgres(url, { max: 6, onnotice: () => {} });
const subs = new Map<string, Set<(s: string) => void>>();
await sql.listen("rt", (p) => { const { t } = JSON.parse(p); subs.get(t)?.forEach((f) => f("data: 1\n\n")); });
Bun.serve({
  port: 8787, idleTimeout: 0,
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname.endsWith("/events")) {
      const t = "room:" + u.searchParams.get("code"); let f: (s: string) => void;
      return new Response(new ReadableStream({ start(c) { f = (s) => { try { c.enqueue(new TextEncoder().encode(s)); } catch { subs.get(t)?.delete(f); } }; f(": ok\n\n"); (subs.get(t) ?? subs.set(t, new Set()).get(t)!).add(f); }, cancel() { subs.get(t)?.delete(f); } }), { headers: { "content-type": "text/event-stream", "access-control-allow-origin": "*" } });
    }
    return handle(req, sql as never);
  },
});
console.log("dev api :8787, scale", SCALE.v);
