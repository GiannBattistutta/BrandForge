import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { one, run } from "./db";
import { Fail } from "./http";

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, n: number, o: object) => Promise<Buffer>;
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const COOKIE = "bf_sessao", DAYS = 60;
export type User = { id: string; email: string; name: string; stripe_customer: string | null };
export const newId = () => randomBytes(12).toString("base64url");
const digest = (t: string) => createHash("sha256").update(t).digest("hex");

export async function hashPassword(p: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await scrypt(p.normalize("NFKC"), salt, 32, COST)).toString("base64")}`;
}
export async function checkPassword(p: string, stored: string) {
  const [s, h] = stored.split(".").map((x) => Buffer.from(x, "base64"));
  return timingSafeEqual(h, await scrypt(p.normalize("NFKC"), s, 32, COST));
}
let dummy: Promise<string> | null = null;
/** Gasta o mesmo tempo quando o e-mail não existe, para não revelar quem tem conta. */
export const fakeCheck = async (p: string) => { await checkPassword(p, await (dummy ??= hashPassword("x"))); return false; };

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url"), exp = Date.now() + DAYS * 864e5;
  await run(`DELETE FROM sessions WHERE expires_at < ?`, Date.now());
  await run(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`, digest(token), userId, exp);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIES, path: "/", expires: new Date(exp) });
}
export async function endSession() {
  const jar = await cookies(), t = jar.get(COOKIE)?.value;
  if (t) await run(`DELETE FROM sessions WHERE token = ?`, digest(t));
  jar.delete(COOKIE);
}
export async function currentUser(): Promise<User | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  return (await one<User>(`SELECT u.id, u.email, u.name, u.stripe_customer FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?`, digest(t), Date.now())) ?? null;
}
export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) throw new Fail(401, "Entre na sua conta para continuar.");
  return u;
}
export async function makeReset(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await run(`DELETE FROM resets WHERE user_id = ?`, userId);
  await run(`INSERT INTO resets (token, user_id, expires_at) VALUES (?, ?, ?)`, digest(token), userId, Date.now() + 36e5);
  return token;
}
export async function useReset(token: string, password: string) {
  const r = await one<{ user_id: string }>(`DELETE FROM resets WHERE token = ? AND expires_at > ? RETURNING user_id`, digest(token), Date.now());
  if (!r) throw new Fail(400, "Este link venceu ou já foi usado. Peça um novo.");
  await run(`UPDATE users SET pass = ? WHERE id = ?`, await hashPassword(password), r.user_id);
  await run(`DELETE FROM sessions WHERE user_id = ?`, r.user_id);
  return r.user_id;
}
