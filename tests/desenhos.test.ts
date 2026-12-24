import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import tags from "../src/engine/icon-tags.json";
import { ASSUNTOS } from "../src/engine/assuntos";
import { adjust } from "../src/engine/adjust";
import { understand } from "../src/engine/interview";
import { emptyBrief, propose } from "../src/engine/propose";
import { matchIcons } from "../src/engine/search";
import { serverKit } from "../src/engine/server-kit";

const CASA = ["bichos", "beleza", "comida", "vida"];
const desenhos = async () => (await Promise.all(CASA.map((f) => import(`../scripts/casa/${f}.mjs`)))).flatMap((m) => m.default as { id: string; tags: string }[]);
const icones = (b: Partial<ReturnType<typeof emptyBrief>>, n = 9) => propose({ ...emptyBrief(), ...b }, n).map((s) => (s.mark.type === "icon" ? s.mark.id : "")).filter(Boolean);

describe("desenhos da casa", () => {
  it("todos estão no acervo, nas três versões, dentro do quadro", async () => {
    const kit = serverKit(), ds = await desenhos();
    expect(ds.length).toBeGreaterThan(50); expect(new Set(ds.map((d) => d.id)).size).toBe(ds.length);
    for (const d of ds) { const k = kit.icons[d.id]; expect(k, d.id).toBeTruthy(); expect((tags as Record<string, string>)[d.id], d.id).toBe(d.tags); for (const p of [k.fill, k.line, ...k.duo]) expect(p, d.id).toMatch(/^M/); expect(k.fill.length, d.id).toBeLessThan(6000); }
  });
  it("o arquivo que o celular baixa não engorda sem aviso", () => { expect(fs.statSync("public/kit/icons.json").size).toBeLessThan(900_000); });
});
describe("ver por assunto", () => {
  it("nenhum desenho fica de fora e nenhum nome está errado", () => {
    const todos = new Set(ASSUNTOS.flatMap(([, x]) => x));
    expect([...todos].filter((i) => !(i in tags))).toEqual([]); expect(Object.keys(tags).filter((i) => !todos.has(i))).toEqual([]);
    for (const [n, x] of ASSUNTOS) { expect(new Set(x).size, n).toBe(x.length); expect(x.length, n).toBeGreaterThan(8); }
  });
});
describe("a palavra certa leva ao desenho certo", () => {
  it.each([["Pedro", "sketch-logo"], ["Campinas", "tent"], ["Novo Caminho", "truck"], ["Capela", "graduation-cap"], ["lanche", "boat"], ["plantão 24h", "plant"], ["Cristal", "galo"], ["Márcia", "yin-yang"], ["frutos do mar", "orange"], ["frutas", "shrimp"], ["cachorro quente", "dog"], ["caldo de cana", "bowl-steam"], ["João", "bandeirinhas"], ["poste de luz", "poste-de-barbeiro"], ["Barros", "vaso"], ["escritório", "pen-nib"]])("%s não vira %s", (t, i) => { expect(matchIcons(t)).not.toContain(i); });
  it.each([["apicultura mel", "comida", "abelha"], ["revenda de gás", "loja", "botijao"], ["cerâmica artesanal", "loja", "vaso"], ["frango assado", "comida", "coxa-de-frango"], ["açougue do Zé", "comida", "cow"], ["moda praia", "beleza", "biquini"], ["loja de velas aromáticas", "loja", "vela"], ["grupo de capoeira", "time", "berimbau"], ["roda de samba", "musica", "pandeiro"], ["comida mexicana, taco e burrito", "comida", "taco"], ["vidraçaria", "loja", "janela"], ["vidros e esquadrias", "loja", "janela"], ["primeira comunhão da Ana", "evento", "calice"], ["terraplanagem", "loja", "bulldozer"], ["Barros transportes", "loja", "truck"], ["festa safari", "evento", "leao"], ["restaurante de frutos do mar", "comida", "fish"], ["hot dog da praça", "comida", "cachorro-quente"], ["dogão prensado", "comida", "cachorro-quente"]])("%s é %s e começa com %s", (t, p, i) => { const a = understand(t); expect(a.purpose).toBe(p); expect(a.icons?.slice(0, 2)).toContain(i); });
  it.each([["bola de basquete", "basketball"], ["xícara de café", "coffee"], ["chapéu de cowboy", "cowboy-hat"], ["porquinho", "porco"], ["gatinho", "cat"], ["chave", "key"], ["arco-íris", "rainbow"], ["galinha", "galo"], ["máquina de costura", "maquina-de-costura"], ["tucano", "tucano"], ["cobra", "cobra"]])("pedir %s dá %s na entrevista e no editor", (t, i) => { expect(understand(`quero um logo com um ${t}`).icons?.[0]).toBe(i); expect(adjust(propose({ ...emptyBrief(), name: "Forte" }, 1)[0], `coloca ${t}`).spec.mark).toMatchObject({ id: i }); });
  it("tapiocaria não ganha coxinha nem taco: sem desenho próprio, fica com o que combina", () => { const x = icones({ name: "Goma Boa", about: "tapioca", purpose: "comida" }); expect(x.length).toBeGreaterThan(3); for (const i of ["coxinha", "pastel", "taco"]) expect(x).not.toContain(i); });
  it("limpeza de vidros continua na limpeza, e janela no nome não vira vidraçaria", () => { expect(icones({ name: "Brilho", about: "limpeza de vidros", purpose: "loja" })).not.toContain("janela"); expect(icones({ name: "Janela do Avião", about: "agência de viagens", purpose: "loja" })[0]).toBe("airplane-tilt"); });
  it("roda de samba não tem pneu e restaurante de peixe não tem pizza", () => { expect(understand("roda de samba").icons).not.toContain("tire"); expect(understand("restaurante de frutos do mar").icons).not.toContain("pizza"); });
});
describe("o nome também diz o desenho", () => {
  it("Barbearia Leão mostra um leão logo no começo", () => { for (const [name, purpose, i] of [["Barbearia Leão", "beleza", "leao"], ["Pizzaria Sol", "comida", "sun"], ["Mercadinho Coruja", "loja", "coruja"], ["Hamburgueria do Urso", "comida", "urso"]]) expect(icones({ name, purpose }).slice(0, 2), name).toContain(i); });
  it("só a mascote citada aparece", () => { const x = icones({ name: "Lobos FC", purpose: "time" }, 24); expect(x).toContain("lobo"); expect(x).not.toContain("leao"); expect(x).not.toContain("aguia"); });
  it("um só desenho certo não enche a tela", () => { const x = icones({ name: "Touro Bravo", purpose: "time" }, 12); expect(x.filter((i) => i === "touro").length).toBeLessThanOrEqual(Math.ceil(x.length / 2) + 1); expect(new Set(x).size).toBeGreaterThan(3); });
  it("sobrenome de profissional não vira bicho na frente do ofício, e coração de restaurante não é exame", () => { expect(icones({ name: "Coelho Advocacia", purpose: "profissional" })[0]).toBe("scales"); expect(icones({ name: "Coração de Mãe", purpose: "comida" }, 24)).not.toContain("heartbeat"); });
  it.each([["Camila Coelho", "beleza", "rabbit"], ["João Lobo Barbearia", "beleza", "lobo"], ["Rafael Machado", "loja", "axe"], ["Dra. Ana Coelho", "saude", "rabbit"], ["Coelho Advocacia", "profissional", "rabbit"]])("sobrenome não vira desenho: %s", (name, purpose, i) => { expect(icones({ name, purpose }, 24)).not.toContain(i); });
  it.each([["Bar do Lobo", "comida", "lobo"], ["Super Leão", "loja", "leao"], ["Refúgio da Serra", "loja", "mountains"], ["Pet Shop Coelho", "pet", "rabbit"], ["LEÃO BURGER", "comida", "leao"]])("nome de loja vira: %s", (name, purpose, i) => { expect(icones({ name, purpose }).slice(0, 3)).toContain(i); });
  it("podcast com nome de bar mostra também o microfone", () => { const x = icones({ name: "Papo de Boteco", tagline: "o podcast", purpose: "canal" }); expect(x).toContain("microphone"); expect(x).toContain("beer-stein"); });
  it("pedir o bicho no editor troca o símbolo", () => { const s = propose({ ...emptyBrief(), name: "Forte" }, 1)[0]; for (const [t, i] of [["quero um leão", "leao"], ["coloca uma coruja", "coruja"], ["põe um cachorro quente", "cachorro-quente"]]) expect(adjust(s, t).spec.mark, t).toMatchObject({ type: "icon", id: i }); });
});
