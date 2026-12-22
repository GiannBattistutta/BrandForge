import { LogoSpecSchema } from "@/engine/types";
import { requireUser } from "@/server/auth";
import { body, limit, route } from "@/server/http";
import { createProject, listProjects } from "@/server/projects";
export const GET = route(async () => Response.json({ projetos: await listProjects(await requireUser()) }, { headers: { "cache-control": "no-store" } }));
export const POST = route(async (req) => {
  const u = await requireUser();
  await limit(`novo:${u.id}`, 60, 3600);
  return Response.json({ id: await createProject(u, await body(req, LogoSpecSchema)) }, { status: 201 });
});
