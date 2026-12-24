import { describe, expect, it } from "vitest";
import { emptyBrief, propose } from "@/engine/propose";
import { PURPOSES } from "@/engine/purposes";
import { testar } from "@/engine/teste";
import { serverKit } from "@/engine/server-kit";
import { type LogoSpec } from "@/engine/types";

const kit = serverKit();

describe("teste do logo: propostas", () => {
  const nomes: [string, string][] = [["Bia & Caio", "15 de agosto"], ["Ferragens do Zeca", "tudo para sua obra"], ["Contaí", ""], ["Unidos da Pracinha", "futebol de várzea do bairro novo"], ["Rosa", "flores"]];
  it("nenhuma proposta nasce com defeito", () => {
    const ruins: string[] = [];
    let total = 0, passaram = 0;
    for (const p of PURPOSES) for (const [name, tagline] of nomes) for (const s of propose({ ...emptyBrief(), name, tagline, purpose: p.id }, 12)) for (const c of testar(s, kit)) {
      total++; if (c.nota === "ok") passaram++;
      if (c.nota === "problema" || c.id === "cartao" && c.nota !== "ok") ruins.push(`${p.id} ${name} ${s.layout} ${c.id}: ${c.texto}`);
    }
    expect(ruins).toEqual([]);
    expect(passaram / total).toBeGreaterThan(0.95);
  }, 60_000);
});
