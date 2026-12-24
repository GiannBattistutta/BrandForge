import "server-only";
/** Quantas vezes por dia a IA pode ser chamada, somando todo mundo. É o freio do gasto: 0 desliga. "2.000" é dois mil, e não dois. */
export const tetoDaIA = () => { const n = Number(process.env.IA_LIMITE_DIA?.replace(/[.\s]/g, "") || 1000); return Number.isFinite(n) && n >= 0 ? n : 1000; };
/** Fica fora de `ai.ts` para a rota da conta, que toda tela chama, não carregar o pacote da IA junto. */
export const iaLigada = () => !!process.env.ANTHROPIC_API_KEY && tetoDaIA() > 0;
