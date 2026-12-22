import "server-only";
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client, type InValue } from "@libsql/client";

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
  `CREATE TABLE IF NOT EXISTS hits (key TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (key, slot))`,
  `CREATE TABLE IF NOT EXISTS events (name TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (name, day))`,
];
const g = globalThis as { __bfdb?: Promise<Client> };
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
  const slot = Math.floor(Date.now() / 1000 / seconds);
  const r = await one<{ n: number }>(`INSERT INTO hits (key, slot, n) VALUES (?, ?, 1) ON CONFLICT (key, slot) DO UPDATE SET n = n + 1 RETURNING n`, key, slot);
  if (Math.random() < 0.01) await run(`DELETE FROM hits WHERE key = ? AND slot < ?`, key, slot);
  return Number(r?.n ?? 1) <= max;
}
/** Contagem diária sem dado pessoal: basta para ver onde as pessoas desistem. */
export const track = (name: string) =>
  run(`INSERT INTO events (name, day, n) VALUES (?, ?, 1) ON CONFLICT (name, day) DO UPDATE SET n = n + 1`, name, new Date().toISOString().slice(0, 10)).catch(() => 0);
