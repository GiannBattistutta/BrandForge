import "server-only";
import { createHash } from "node:crypto";
import { LogoSpecSchema, type LogoSpec } from "@/engine/types";
import { newId } from "./auth";
import { all, one, run } from "./db";
import { Fail } from "./http";

export const DIAS = 30;
export const MAX_OPCOES = 4;
const digest = (t: string) => createHash("sha256").update(t).digest("hex");

/** Só o desenho vai para a página pública. Telefone e dados do cartão ficam de fora. */
const publico = (s: LogoSpec): LogoSpec => { const { contact: _, ...resto } = LogoSpecSchema.parse(s); return resto; };

/** Abre uma votação. A chave só existe no aparelho de quem criou; no banco fica o resumo dela. */
export async function abrirVotacao(specs: LogoSpec[]) {
  const id = newId(), chave = newId() + newId(), now = Date.now();
  await run(`INSERT INTO polls (id, specs, key, created_at, expires_at) VALUES (?, ?, ?, ?, ?)`, id, JSON.stringify(specs.map(publico)), digest(chave), now, now + DIAS * 864e5);
  return { id, chave };
}
export async function verVotacao(id: string) {
  const p = await one<{ specs: string; key: string; expires_at: number }>(`SELECT specs, key, expires_at FROM polls WHERE id = ? AND expires_at > ?`, id, Date.now());
  if (!p) throw new Fail(404, "Esta votação terminou ou foi apagada.");
  const opcoes = (JSON.parse(p.specs) as unknown[]).map((s) => LogoSpecSchema.parse(s));
  const rows = await all<{ choice: number; n: number }>(`SELECT choice, COUNT(*) n FROM votes WHERE poll_id = ? GROUP BY choice`, id);
  return { opcoes, votos: opcoes.map((_, i) => Number(rows.find((r) => Number(r.choice) === i)?.n ?? 0)), ate: Number(p.expires_at), key: p.key };
}
/** Um voto por aparelho; votar de novo troca a escolha. */
export async function votar(id: string, eleitor: string, escolha: number) {
  const { opcoes } = await verVotacao(id);
  if (escolha >= opcoes.length) throw new Fail(400, "Escolha um dos logos da lista.");
  await run(`INSERT INTO votes (poll_id, voter, choice) VALUES (?, ?, ?) ON CONFLICT (poll_id, voter) DO UPDATE SET choice = excluded.choice`, id, digest(eleitor), escolha);
}
export async function apagarVotacao(id: string, chave: string) {
  if (!(await run(`DELETE FROM polls WHERE id = ? AND key = ?`, id, digest(chave)))) throw new Fail(404, "Esta votação já não existe.");
  await run(`DELETE FROM votes WHERE poll_id = ?`, id);
}
