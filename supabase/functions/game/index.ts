import postgres from "npm:postgres@3.4.7";
import { handle } from "./handler.ts";
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 4, prepare: false, idle_timeout: 20 });
Deno.serve((req) => handle(req, sql));
