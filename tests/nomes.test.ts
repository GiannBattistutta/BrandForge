import { describe, expect, it } from "vitest";
import { NICHES, nicheOf } from "@/engine/niches";
import { nameIdeas, POR_VEZ, RAMOS_COM_NOME } from "@/engine/nomes";
import { PURPOSES } from "@/engine/purposes";
import { limpa } from "@/engine/text";

const chave = (n: (typeof NICHES)[number]) => n.words[0].replace("*", "");
const voltas = (p: string, t: string, w = "") => Array.from({ length: 3 }, (_, i) => nameIdeas(p, t, w, i));
describe("ideias de nome", () => {
  it("todo ramo tem as suas, e nenhuma linha ficou órfã", () => {
    const ramos = NICHES.map(chave);
    expect(ramos.filter((r) => !RAMOS_COM_NOME.includes(r))).toEqual([]); expect(RAMOS_COM_NOME.filter((r) => !ramos.includes(r))).toEqual([]);
    expect(new Set(ramos).size, "dois ramos com a mesma primeira palavra dividiriam os nomes").toBe(ramos.length);
  });
  it("são seis por vez, diferentes, desenháveis e do tamanho do campo", () => {
    for (const [p, t] of [...NICHES.map((n) => [n.purpose, chave(n)]), ...PURPOSES.map((p) => [p.id, ""])]) for (const w of ["", "ana souza", "da Vila Nova"]) for (const l of voltas(p, t, w)) {
      expect(l, `${p}/${t}/${w}`).toHaveLength(POR_VEZ); expect(new Set(l.map((x) => x.toLowerCase())).size, `${p}/${t}: ${l}`).toBe(POR_VEZ);
      for (const x of l) { expect(limpa(x)).toBe(x); expect(x.length, x).toBeLessThanOrEqual(40); expect(x, x).not.toMatch(/undefined|\s{2}|^\s|\s$/); }
    }
  });
  it("a primeira leva muda de um ramo para outro, e pedir outras traz outras", () => {
    expect(nameIdeas("comida", "marmita")).not.toEqual(nameIdeas("comida", "sorvete"));
    const [a, b] = voltas("comida", "faço marmita fitness"); expect(a.filter((x) => b.includes(x))).toEqual([]);
  });
  it("a palavra da pessoa entra sem o app adivinhar o gênero de ninguém", () => {
    for (const n of NICHES) for (const w of ["Ana", "Luca", "Noah"]) expect(nameIdeas(n.purpose, chave(n), w).join("|"), `${n.purpose}/${chave(n)}`).not.toMatch(new RegExp(`\\bd[ao] ${w}\\b`));
    expect(nameIdeas("comida", "marmita", "ana")).toEqual(expect.arrayContaining(["Cozinha Ana", "Ana Marmitas"]));
    expect(nameIdeas("comida", "marmita", "da ana")).toContain("Cozinha da Ana"); expect(nameIdeas("comida", "marmita", "DJ Kaô")[0]).toContain("DJ Kaô");
    expect(nameIdeas("casal", "", "bia e caio")[0]).toBe("Bia & Caio"); expect(nameIdeas("pessoal", "família", "moreira")[0]).toBe("Família Moreira"); expect(nameIdeas("profissional", "sou advogada", "helena duarte").slice(0, 2)).toEqual(["Helena Duarte", "Helena Duarte Advocacia"]);
  });
  it("só emoji ou espaço não vira ideia", () => { expect(nameIdeas("comida", "bolo", " 🎂 ")).toEqual(nameIdeas("comida", "bolo")); });
  it("escolher uma ideia não troca os símbolos do ramo", () => {
    const trocou = NICHES.flatMap((n) => voltas(n.purpose, chave(n), "Ana").flat().filter((x) => nicheOf(`${chave(n)} ${x}`, n.purpose) !== n).map((x) => `${n.purpose}/${chave(n)}: ${x} -> ${nicheOf(`${chave(n)} ${x}`, n.purpose)?.words[0]}`));
    expect(trocou).toEqual([]);
  });
});
describe("palavra vaga no nome não vence o que a pessoa contou", () => {
  const ramo = (t: string, p?: string) => nicheOf(t, p)?.words[0];
  it.each([["faço sushi Cozinha da Vila", "comida", "sushi"], ["nutricao Consultório Ana", "saude", "nutricao"], ["vendo bolo Massa Leve", "comida", "bolo"], ["seguros Corretora Ipê", "loja", "seguros"], ["advogada Escritório Lima", "profissional", "advogad*"]])("%s", (t, p, r) => expect(ramo(t, p)).toBe(r));
  it.each([["consultório da dra Ana", "medico"], ["sou corretor", "imobiliari*"], ["escritora de romances", "escritor"], ["massa fresca", "marmita"]])("sozinha ainda vale: %s", (t, r) => expect(ramo(t)).toBe(r));
});
