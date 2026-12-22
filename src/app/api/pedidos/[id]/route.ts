import { requireUser } from "@/server/auth";
import { route } from "@/server/http";
import { refreshOrder } from "@/server/pay";
export const GET = route(async (_r, { params }: { params: Promise<{ id: string }> }) => Response.json({ status: await refreshOrder(await requireUser(), (await params).id) }, { headers: { "cache-control": "no-store" } }));
