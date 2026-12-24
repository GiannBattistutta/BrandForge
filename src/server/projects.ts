import "server-only";
import { LogoSpecSchema, type LogoSpec } from "@/engine/types";
import { covers, FREE_PROJECTS, sameBrand, type PackageId, type Tier } from "@/lib/plans";
import { newId, type User } from "./auth";
import { all, one, run } from "./db";
import { Fail } from "./http";
import { fecharAbertos } from "./stripe";

export type Project = { id: string; spec: LogoSpec; tier: Tier; brand: string | null; updatedAt: number };
type Row = { id: string; spec: string; updated_at: number };

export async function proActive(userId: string) {
  const s = await one<{ status: string; period_end: number }>(`SELECT status, period_end FROM subs WHERE user_id = ?`, userId);
  // Três dias de folga para a cobrança do cartão se resolver sem travar o trabalho da pessoa.
  return !!s && ["active", "trialing", "past_due"].includes(s.status) && Number(s.period_end) + 3 * 864e5 > Date.now();
}
type Paid = { project_id: string; package: PackageId; brand: string };
/** O direito vem sempre do banco. `paid` ignora o Pro, para calcular a diferença do upgrade. */
function tierOf(spec: LogoSpec, orders: Paid[], pro: boolean): { tier: Tier; brand: string | null } {
  let tier: Tier = "gratis", brand: string | null = null;
  for (const o of orders) if (sameBrand(o.brand, spec.name)) { if (!covers(tier, o.package)) tier = o.package; } else brand = o.brand;
  if (tier !== "gratis" || pro) brand = null; // O Pro vale para qualquer nome.
  return { tier: pro ? "pro" : tier, brand };
}
export async function listProjects(u: User): Promise<Project[]> {
  const [rows, orders, pro] = await Promise.all([
    all<Row>(`SELECT id, spec, updated_at FROM projects WHERE user_id = ? ORDER BY updated_at DESC LIMIT 200`, u.id),
    all<Paid>(`SELECT project_id, package, brand FROM orders WHERE user_id = ? AND status = 'pago'`, u.id),
    proActive(u.id),
  ]);
  return rows.map((r) => { const spec = JSON.parse(r.spec) as LogoSpec; return { id: r.id, spec, updatedAt: Number(r.updated_at), ...tierOf(spec, orders.filter((o) => o.project_id === r.id), pro) }; });
}
export async function getProject(u: User, id: string, ignorePro = false): Promise<Project> {
  const r = await one<Row>(`SELECT id, spec, updated_at FROM projects WHERE id = ? AND user_id = ?`, id, u.id);
  if (!r) throw new Fail(404, "Não encontramos este logo na sua conta.");
  const spec = LogoSpecSchema.parse(JSON.parse(r.spec));
  const orders = await all<Paid>(`SELECT project_id, package, brand FROM orders WHERE project_id = ? AND user_id = ? AND status = 'pago'`, id, u.id);
  return { id, spec, updatedAt: Number(r.updated_at), ...tierOf(spec, orders, !ignorePro && (await proActive(u.id))) };
}
export async function createProject(u: User, spec: LogoSpec) {
  if (!(await proActive(u.id))) {
    // Marcas pagas não ocupam vaga.
    const n = await one<{ n: number }>(`SELECT COUNT(*) n FROM projects p WHERE user_id = ? AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.project_id = p.id AND o.status = 'pago')`, u.id);
    if (Number(n?.n) >= FREE_PROJECTS) throw new Fail(402, `Você já guardou ${FREE_PROJECTS} logos grátis. Apague um ou compre um deles para abrir espaço.`, { code: "limite" });
  }
  const id = newId(), now = Date.now();
  await run(`INSERT INTO projects (id, user_id, spec, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`, id, u.id, JSON.stringify(spec), now, now);
  return id;
}
export async function saveProject(u: User, id: string, spec: LogoSpec) {
  if (!(await run(`UPDATE projects SET spec = ?, updated_at = ? WHERE id = ? AND user_id = ?`, JSON.stringify(spec), Date.now(), id, u.id))) throw new Fail(404, "Não encontramos este logo na sua conta.");
}
export async function deleteProject(u: User, id: string) {
  const paid = await one(`SELECT 1 FROM orders WHERE project_id = ? AND user_id = ? AND status = 'pago'`, id, u.id);
  if (paid) throw new Fail(409, "Este logo foi comprado e fica guardado para você baixar de novo quando quiser.");
  if (!(await one(`SELECT 1 FROM projects WHERE id = ? AND user_id = ?`, id, u.id))) return;
  await fecharAbertos("project_id", id);
  await run(`DELETE FROM projects WHERE id = ? AND user_id = ?`, id, u.id);
}
