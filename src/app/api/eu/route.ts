import { currentUser } from "@/server/auth";
import { route } from "@/server/http";
import { proActive } from "@/server/projects";
export const GET = route(async () => {
  const u = await currentUser();
  return Response.json(u ? { user: { email: u.email, name: u.name, pro: await proActive(u.id) } } : { user: null }, { headers: { "cache-control": "no-store" } });
});
