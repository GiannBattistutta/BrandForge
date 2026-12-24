import "server-only";
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { createClient, type Client, type InValue } from "@libsql/client";
import { after } from "next/server";

/** SQLite local em desenvolvimento; Turso (libsql) em produção. O mesmo SQL nos dois. */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '', pass TEXT NOT NULL, stripe_customer TEXT, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, spec TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS projects_user ON projects(user_id, updated_at)`,
  `CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id TEXT, project_id TEXT, package TEXT NOT NULL, brand TEXT NOT NULL, cents INTEGER NOT NULL, status TEXT NOT NULL, session TEXT, payment TEXT, created_at INTEGER NOT NULL, paid_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS orders_project ON orders(project_id, status)`,
  `CREATE TABLE IF NOT EXISTS subs (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, plan TEXT NOT NULL, status TEXT NOT NULL, stripe_sub TEXT, period_end INTEGER NOT NULL, cancel_at_end INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS pro_abertos (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, session TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS polls (id TEXT PRIMARY KEY, specs TEXT NOT NULL, key TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS votes (poll_id TEXT NOT NULL REFERENCES polls(id) ON DELETE CASCADE, voter TEXT NOT NULL, choice INTEGER NOT NULL, PRIMARY KEY (poll_id, voter))`,
  `CREATE TABLE IF NOT EXISTS hits (key TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (key, slot))`,
  `CREATE INDEX IF NOT EXISTS hits_slot ON hits(slot)`,
  `CREATE TABLE IF NOT EXISTS avisos (chave TEXT PRIMARY KEY, em INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS devolucoes (order_id TEXT PRIMARY KEY, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS events (name TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (name, day))`,
];
const g = globalThis as { __bfdb?: Promise<Client>; __bffaxina?: number };
export function db(): Promise<Client> {
  g.__bfdb ??= (async () => {
    let url = process.env.DATABASE_URL;
    if (!url) {
      if (process.env.VERCEL) throw new Error("Configure DATABASE_URL (Turso): o disco da Vercel não guarda dados.");
      const dir = path.join(process.cwd(), ".data");
      fs.mkdirSync(dir, { recursive: true });
      url = `file:${path.join(dir, "brandforge.db")}`;
    }
    const c = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
    if (url.startsWith("file:")) await c.execute("PRAGMA foreign_keys = ON");
    await c.batch(SCHEMA, "write");
    return c;
  })().catch((e) => { g.__bfdb = undefined; throw e; });
  return g.__bfdb;
}
export async function all<T>(sql: string, ...args: InValue[]): Promise<T[]> {
  return (await (await db()).execute({ sql, args })).rows as unknown as T[];
}
export const one = async <T>(sql: string, ...args: InValue[]): Promise<T | undefined> => (await all<T>(sql, ...args))[0];
export const run = async (sql: string, ...args: InValue[]) => (await (await db()).execute({ sql, args })).rowsAffected;

/** Limite por janela fixa, no banco para valer entre instâncias. */
export async function allow(key: string, max: number, seconds: number): Promise<boolean> {
  // `slot` é a hora em que a contagem vence. A chave traz IP ou e-mail: no banco fica só o resumo dela.
  const agora = Math.floor(Date.now() / 1000), slot = (Math.floor(agora / seconds) + 1) * seconds;
  if (agora - (g.__bffaxina ?? 0) > 600) { g.__bffaxina = agora; await faxina(); }
  const r = await one<{ n: number }>(`INSERT INTO hits (key, slot, n) VALUES (?, ?, 1) ON CONFLICT (key, slot) DO UPDATE SET n = n + 1 RETURNING n`, createHash("sha256").update(key).digest("hex"), slot);
  return Number(r?.n ?? 1) <= max;
}
/** Apaga tudo que tem prazo e venceu. Roda sozinha, no máximo a cada 10 minutos, com o uso do site. */
export async function faxina() {
  const agora = Date.now();
  await run(`DELETE FROM hits WHERE slot <= ?`, Math.floor(agora / 1000));
  await run(`DELETE FROM polls WHERE expires_at < ?`, agora);
  // Nem todo banco apaga em cascata: limpa os votos que ficaram sem votação.
  await run(`DELETE FROM votes WHERE poll_id NOT IN (SELECT id FROM polls)`);
  for (const t of ["sessions", "resets"]) await run(`DELETE FROM ${t} WHERE expires_at < ?`, agora);
}
/** Faz depois de responder, sem deixar a pessoa esperando. A hospedagem pode congelar o servidor logo após a resposta: `after` segura até terminar. */
export function depois(f: () => Promise<unknown>) {
  const calmo = () => f().catch((e) => { console.error("Tarefa depois da resposta falhou", e); });
  try { after(calmo); } catch { void calmo(); } // Fora de um pedido (testes, tarefas) não há resposta para esperar.
}
/** Contagem diária sem dado pessoal: basta para ver onde as pessoas desistem. */
export const track = (name: string, n = 1) => depois(() => run(`INSERT INTO events (name, day, n) VALUES (?, ?, ?) ON CONFLICT (name, day) DO UPDATE SET n = n + excluded.n`, name, new Date().toISOString().slice(0, 10), n));
