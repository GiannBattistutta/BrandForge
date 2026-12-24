import type { Instrumentation } from "next";
/** Falha ao montar uma página no servidor. As rotas de /api já avisam sozinhas (`src/server/http.ts`). */
export const onRequestError: Instrumentation.onRequestError = async (erro, pedido, onde) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { avisarErro } = await import("@/server/avisos");
  await avisarErro(`${pedido.method} ${onde.routePath}`, erro);
};
