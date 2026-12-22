import { LogoSpecSchema } from "@/engine/types";
import { track } from "@/server/db";
import { buildSample, slug } from "@/server/files";
import { body, ip, limit, route } from "@/server/http";
export const POST = route(async (req) => {
  await limit(`amostra:${ip(req)}`, 30, 3600);
  const spec = await body(req, LogoSpecSchema);
  void track("amostra");
  return new Response((await buildSample(spec)) as BodyInit, { headers: { "content-type": "image/png", "content-disposition": `attachment; filename="${slug(spec.name)}-amostra.png"` } });
});
