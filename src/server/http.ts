import "server-only";
import { z } from "zod";
import { avisarErro } from "./avisos";
import { allow, depois } from "./db";

z.config(z.locales.pt());

export class Fail extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) { super(message); }
}
export const ip = (req: Request) => (process.env.VERCEL ? req.headers.get("x-forwarded-for")?.split(",")[0].trim() : null) || "local";
export const origin = (req: Request) => {
  if (process.env.APP_ORIGIN) return process.env.APP_ORIGIN.replace(/\/$/, "");
  const host = req.headers.get("host") ?? "localhost:3210";
  return `${/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https"}://${host}`;
};
/** Embrulha uma rota: confere a origem, limita o corpo e devolve erros em português. */
export function route<C>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      if (req.method !== "GET") {
        const from = req.headers.get("origin");
        if (!from || !URL.canParse(from) || new URL(from).host !== req.headers.get("host")) throw new Fail(403, "Pedido de outra origem.");
      }
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof Fail) return Response.json({ error: e.message, ...e.extra }, { status: e.status });
      if (e instanceof z.ZodError) return Response.json({ error: e.issues[0]?.message ?? "Dados inválidos.", field: e.issues[0]?.path.join(".") }, { status: 400 });
      console.error(e);
      // Só o nome da rota: o resto do endereço pode ter o número de um logo ou pedido.
      const rota = new URL(req.url).pathname.split("/").slice(0, 3).join("/");
      depois(() => avisarErro(`${req.method} ${rota}`, e));
      return Response.json({ error: "Algo falhou do nosso lado. Tente de novo em instantes." }, { status: 500 });
    }
  };
}
export async function body<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  const raw = await req.text();
  if (raw.length > 20_000) throw new Fail(413, "Pedido grande demais.");
  let json: unknown;
  try { json = JSON.parse(raw); } catch { throw new Fail(400, "Pedido em formato inválido."); }
  return schema.parse(json);
}
export async function limit(key: string, max: number, seconds: number) {
  if (!(await allow(key, max, seconds))) throw new Fail(429, "Muitas tentativas seguidas. Espere um pouco e tente de novo.");
}
