// @vitest-environment happy-dom
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { abrir, ate, defeitos, digita, espera, fechar, foto, nav, texto, toca } from "./navegador";
import { Barra, Topo } from "@/components/Chrome";
import Tipos from "@/app/logo-para/page";
import Pagina, { generateMetadata, generateStaticParams } from "@/app/logo-para/[tipo]/page";
import * as desenhos from "@/app/logo-para/[tipo]/desenho/[nome]/route";
import Entrevista from "@/app/entrevista/page";
import { Hero } from "@/components/Hero";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { nicheOf } from "@/engine/niches";
import { propose } from "@/engine/propose";
import { nextQuestion } from "@/engine/interview";
import { local } from "@/lib/client";
import { exemplosDe, tipoDeLogo, TIPOS } from "@/lib/tipos";

const campo = () => (document.getElementById("nome") as HTMLInputElement).value;
const p = (tipo: string) => ({ params: Promise.resolve({ tipo }) });
beforeEach(async () => { await fechar(); localStorage.clear(); nav.push.mockClear(); });

describe("páginas por tipo de logo", () => {
  it("cada uma tem texto próprio, sem promessa que não cumprimos", () => {
    expect(new Set(TIPOS.map((t) => t.slug)).size).toBe(TIPOS.length); expect(TIPOS.length % 4, "a lista tem 4 colunas; sobra vira buraco").toBe(0);
    const frases = TIPOS.flatMap((t) => [t.abre, ...t.dicas.flat()]);
    expect(frases.filter((f, i) => frases.indexOf(f) !== i)).toEqual([]);
    for (const t of TIPOS) {
      expect(t.slug).toMatch(/^[a-z0-9-]+$/); expect(t.dicas).toHaveLength(3); expect(t.exemplos).toHaveLength(2); expect(t.usos).toHaveLength(3);
      for (const [titulo, x] of t.dicas) { expect(titulo.length, titulo).toBeLessThan(48); expect(x.length, x).toBeLessThan(190); }
      expect(JSON.stringify(t)).not.toMatch(/exclusiv|marca registrada|garanti/i);
    }
  });
  it("o que a pessoa vê combina com o tipo: os símbolos saem do ramo dele", () => {
    for (const t of TIPOS) {
      const ramo = nicheOf(t.about, t.purpose);
      if (ramo) expect(ramo.purpose, t.slug).toBe(t.purpose);
      for (const q of [0, 1]) { const logos = exemplosDe(t, q, 4); expect(logos).toHaveLength(4); expect(new Set(logos.map((s) => `${s.layout}${s.mark.type}`)).size, t.slug).toBeGreaterThan(2); }
      const usados = propose({ name: "Nome Novo", tagline: "", purpose: t.purpose, about: t.about, styles: [], colors: [], icons: [], avoid: [] }).flatMap((s) => (s.mark.type === "icon" ? [s.mark.id] : []));
      if (ramo) expect(usados.some((i) => ramo.icons.includes(i)), `${t.slug}: ${usados}`).toBe(true);
    }
  });
  it("o nome escrito manda mais do que a página: festa não é só aniversário, banda não é só rock", () => {
    const sai = (slug: string, name: string) => { const t = tipoDeLogo(slug)!; return propose({ name, tagline: "", purpose: t.purpose, about: t.about, styles: [], colors: [], icons: [], avoid: [] }).flatMap((s) => (s.mark.type === "icon" ? [s.mark.id] : [])).join(" "); };
    expect(sai("festa", "Arraiá do Bairro")).toMatch(/campfire/); expect(sai("festa", "Formatura 3B")).toMatch(/graduation-cap/); expect(sai("festa", "Davi faz 5")).toMatch(/cake|balloon|confetti/);
    expect(sai("banda", "DJ Kleber")).toMatch(/headphones|vinyl/); expect(sai("banda", "MC Kauã")).toMatch(/microphone/); expect(sai("banda", "DJ Kleber")).not.toMatch(/skull/); expect(sai("banda", "Os Vagalumes")).toMatch(/guitar/);
    expect(sai("escola", "Ballet da Praça")).toMatch(/music/); expect(sai("escola", "Oficina do Saber")).toMatch(/book|pencil|backpack|graduation/);
  });
  it("todas as páginas montam sem defeito", async () => {
    const rotas = desenhos.generateStaticParams().map((x) => `/logo-para/${x.tipo}/desenho/${x.nome}`);
    for (const { tipo } of generateStaticParams()) {
      await abrir(<><Topo />{await Pagina(p(tipo))}<Barra /></>, `/logo-para/${tipo}`);
      expect(defeitos(), tipo).toEqual([]);
      const usadas = [...document.querySelectorAll<HTMLImageElement>(".adesivo img, .cena img")]; expect(usadas, tipo).toHaveLength(7); expect(new Set(usadas.map((x) => x.alt)).size, tipo).toBe(7);
      for (const x of usadas) expect(rotas, tipo).toContain(x.getAttribute("src")!.replace(/\?v=\d+$/, "")); expect(JSON.stringify(document.body.innerHTML).length, "página leve").toBeLessThan(20_000);
      if (["barbearia", "casamento", "aplicativo"].includes(tipo)) foto(`tipo-${tipo}`);
      const m = await generateMetadata(p(tipo)); expect(m.title).toBe(`Logo para ${tipoDeLogo(tipo)!.para}`); expect(String(m.description).length, tipo).toBeLessThan(230);
    }
  }, 60_000);
  it("cada desenho das páginas abre como imagem, e nome inventado não", async () => {
    const pede = (tipo: string, nome: string) => desenhos.GET(new Request("http://x"), { params: Promise.resolve({ tipo, nome }) });
    for (const { tipo, nome } of desenhos.generateStaticParams()) { const r = await pede(tipo, nome); expect(r.status, `${tipo}/${nome}`).toBe(200); expect(r.headers.get("content-type")).toContain("image/svg+xml"); expect(await r.text()).toMatch(/^<svg [^>]+viewBox="0 0 [\d.]+ [\d.]+">(<path [^<>]+\/>)+<\/svg>$/); }
    expect((await pede("barbearia", "outro.svg")).status).toBe(404); expect((await pede("nao-existe", "lista.svg")).status).toBe(404);
  }, 60_000);
  it("a lista leva a todas", async () => {
    await abrir(<><Topo /><Tipos /><Barra /></>, "/logo-para"); foto("tipos"); expect(defeitos()).toEqual([]);
    for (const t of TIPOS) expect(document.querySelector(`a[href="/logo-para/${t.slug}"]`), t.slug).toBeTruthy();
  });
  it("com o nome, vai direto às opções do ramo; sem nome, avisa", async () => {
    await abrir(await Pagina(p("barbearia")), "/logo-para/barbearia");
    await toca("Ver meus logos"); expect(nav.push).not.toHaveBeenCalled(); expect(document.activeElement?.id).toBe("nome"); expect(texto()).toContain("Escreva um nome.");
    const antes = document.querySelector(".adesivo")!.innerHTML;
    await digita(/^Nome/, "Corte Fino"); await ate(() => !document.querySelector(".logo.vazio")); expect(document.querySelector(".adesivo")!.innerHTML).not.toBe(antes);
    await toca("Ver meus logos"); expect(nav.push).toHaveBeenCalledWith("/propostas"); expect(local.get("brief")).toMatchObject({ name: "Corte Fino", purpose: "beleza", about: "barbearia", tagline: "" });
  });
  it("quem não sabe o que quer não responde de novo para o que é", async () => {
    await abrir(await Pagina(p("pizzaria")), "/logo-para/pizzaria");
    await digita(/^Nome/, "Forno Alto"); await toca(/Não sei o que quero/); expect(nav.push).toHaveBeenCalledWith("/entrevista");
    expect(["about", "purpose", "name"]).not.toContain(nextQuestion(local.get("answers")!)); await espera();
    for (const t of TIPOS) expect(["about", "purpose"], t.slug).not.toContain(nextQuestion({ about: t.about, purpose: t.purpose, daPagina: true }));
  });
  it("o voltar do celular encontra o nome que já estava escrito", async () => {
    await abrir(await Pagina(p("pizzaria")), "/logo-para/pizzaria"); await digita(/^Nome/, "Forno Alto"); const estado = history.state;
    await abrir(await Pagina(p("pizzaria")), "/logo-para/pizzaria"); expect(campo()).toBe("");
    await abrir(await Pagina(p("pizzaria")), "/logo-para/pizzaria", estado); await ate(() => campo() === "Forno Alto");
  });
  it("quem corrige para o que é não leva os símbolos da página de onde veio", async () => {
    local.set("answers", { about: "barbearia", purpose: "beleza", daPagina: true }); await abrir(<Entrevista />, "/entrevista");
    await toca(/Beleza e moda/); await toca(/Comida e bebida/); expect(local.get("answers")).toMatchObject({ about: "", purpose: "comida" }); expect(local.get("answers")!.daPagina).toBeUndefined();
  });
  it("quem abre a finalidade e escolhe a mesma continua com o que a página já sabia", async () => {
    local.set("answers", { about: "barbearia", purpose: "beleza", daPagina: true }); await abrir(<Entrevista />, "/entrevista");
    await toca(/Beleza e moda/); await toca(/Beleza e moda/); expect(local.get("answers")).toMatchObject({ about: "barbearia", purpose: "beleza", daPagina: true });
  });
  it("no início também: voltar encontra o nome e para o que é", async () => {
    await abrir(<Hero />); await digita(/^Nome/, "Forno Alto"); const uso = () => document.getElementById("uso") as HTMLSelectElement;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(uso(), "comida"); uso().dispatchEvent(new Event("change", { bubbles: true })); });
    const estado = history.state; await abrir(<Hero />); expect(campo()).toBe(""); expect(uso().value).toBe("");
    await abrir(<Hero />, "/", estado); await ate(() => campo() === "Forno Alto"); expect(uso().value).toBe("comida");
  });
});
describe("o que o Google pode ver", () => {
  it("sem endereço público, a cópia fica fora da busca; com ele, o mapa lista todas as páginas", () => {
    vi.stubEnv("APP_ORIGIN", ""); expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    vi.stubEnv("APP_ORIGIN", "https://exemplo.test/"); expect(robots()).toMatchObject({ sitemap: "https://exemplo.test/sitemap.xml" });
    const urls = sitemap().map((x) => x.url); for (const t of TIPOS) expect(urls).toContain(`https://exemplo.test/logo-para/${t.slug}`);
    expect(urls.filter((u) => /editor|conta|marcas|propostas|entrar|\/v\//.test(u))).toEqual([]); vi.unstubAllEnvs();
  });
});
