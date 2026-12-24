import { afterAll, beforeAll, expect, it, vi } from "vitest";

/** Uma IA de mentira: devolve o que o teste mandar, para ver o que o app faz com a leitura. */
const ia = vi.hoisted(() => ({ leu: {} as Record<string, unknown> }));
vi.mock("@anthropic-ai/sdk", () => ({ default: class { messages = { parse: async () => ({ stop_reason: "end_turn", parsed_output: { name: null, tagline: null, purpose: null, feel: [], colors: [], symbols: [], ...ia.leu } }) }; } }));
import { interpret } from "@/server/ai";

beforeAll(() => { process.env.ANTHROPIC_API_KEY = "de-mentira"; });
afterAll(() => { delete process.env.ANTHROPIC_API_KEY; });

it("quando a IA lê e não acha nome, a entrevista pergunta em vez de chutar", async () => { ia.leu = { name: null }; expect((await interpret("a loja se chama Bela Flor")).name).toBeUndefined(); });
it("nome que não está no texto é descartado, e vale o que a pessoa escreveu", async () => { ia.leu = { name: "Marca Inventada" }; expect((await interpret("a loja se chama Bela Flor")).name).toBe("Bela Flor"); ia.leu = { name: "Bela Flor" }; expect(await interpret("a Bela Flor vende rosas")).toMatchObject({ name: "Bela Flor", via: "ia" }); });
