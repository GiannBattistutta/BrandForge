import { currentUser } from "@/server/auth";
import { route } from "@/server/http";
import { iaLigada } from "@/server/ia-ligada";
import { proActive } from "@/server/projects";
export const GET = route(async () => {
  const u = await currentUser();
  return Response.json({ user: u ? { email: u.email, name: u.name, pro: await proActive(u.id) } : null, ia: iaLigada() }, { headers: { "cache-control": "no-store" } });
});
