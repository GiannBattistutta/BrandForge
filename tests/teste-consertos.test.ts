import { describe, expect, it } from "vitest";
import { emptyBrief, propose } from "@/engine/propose";
import { PURPOSES } from "@/engine/purposes";
import { some, testar } from "@/engine/teste";
import { serverKit } from "@/engine/server-kit";
import { type LogoSpec } from "@/engine/types";

const kit = serverKit();
const spec = propose({ ...emptyBrief(), name: "Doce Jasmim", purpose: "comida" }, 1)[0];

describe("teste do logo: consertos", () => {
  it("nenhum conserto cria outro problema nem promete símbolo que não existe", () => {
    let n = 0;
    for (const name of ["Contaí", "Pipa", "Clínica Veterinária Amigo Fiel"]) for (const p of PURPOSES) for (const s of propose({ ...emptyBrief(), name, tagline: "desde sempre com você", purpose: p.id }, 12)) for (const c of testar(s, kit)) {
      const lido = c.texto.match(/com ([\d,]+) mm.*?(?:Abaixo de|pelo menos) ([\d,]+) mm/); if (lido) expect(lido[1], c.texto).not.toBe(lido[2]);
      if (!c.conserto) continue; n++;
      expect(testar(c.conserto.spec, kit).some((x) => x.id === "registro"), `${name} ${p.id}`).toBe(false);
      if (/símbolo/.test(c.conserto.rotulo)) expect(s.mark.type).not.toBe("none");
    }
    expect(n).toBeGreaterThan(5);
  }, 60_000);
});
