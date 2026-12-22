import { LogoSpecSchema } from "@/engine/types";
import { requireUser } from "@/server/auth";
import { body, route } from "@/server/http";
import { deleteProject, getProject, saveProject } from "@/server/projects";
type C = { params: Promise<{ id: string }> };
export const GET = route(async (_r, { params }: C) => Response.json(await getProject(await requireUser(), (await params).id), { headers: { "cache-control": "no-store" } }));
export const PUT = route(async (req, { params }: C) => {
  const u = await requireUser(), { id } = await params;
  await saveProject(u, id, await body(req, LogoSpecSchema));
  const p = await getProject(u, id);
  return Response.json({ tier: p.tier, brand: p.brand });
});
export const DELETE = route(async (_r, { params }: C) => { await deleteProject(await requireUser(), (await params).id); return Response.json({ ok: true }); });
