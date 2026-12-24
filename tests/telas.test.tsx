// @vitest-environment happy-dom
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { act, type ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { abrir, acha, ate, defeitos, digita, espera, fechar, foto, nav, rotas, tecla, texto, toca } from "./navegador";
import { Barra, Topo } from "@/components/Chrome";
import { VotosNovos } from "@/components/VotosNovos";
import Ajuda from "@/app/ajuda/page";
import Conta from "@/app/conta/page";
import Travou from "@/app/error";
import Criar from "@/app/criar/page";
import Editor from "@/app/editor/page";
import Entrar from "@/app/entrar/page";
import Entrevista from "@/app/entrevista/page";
import Inicio from "@/app/page";
import Marcas from "@/app/marcas/page";
import NaoAchou from "@/app/not-found";
import Planos from "@/app/planos/page";
import Privacidade from "@/app/privacidade/page";
import Propostas from "@/app/propostas/page";
import Redefinir from "@/app/redefinir/page";
import Termos from "@/app/termos/page";
import Votacao from "@/app/v/[id]/page";
import { Votacao as VotacaoNaTela } from "@/app/v/[id]/Votacao";
import { emptyBrief, propose } from "@/engine/propose";
import type { LogoSpec } from "@/engine/types";
import { abrirNoEditor, contarPasso, download, forgetMe, local } from "@/lib/client";
import { abrirVotacao, apagarVotacao, verVotacao, votar } from "@/server/votos";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bf-t-"));
const brief = { ...emptyBrief(), name: "Doce Jasmim", tagline: "Bolos de festa", purpose: "comida" };
const Tela = ({ children }: { children: ReactNode }) => <><Topo />{children}<Barra /></>;
const falha = async (f: () => Promise<unknown>) => { try { return { status: 200, data: await f() }; } catch (e) { return { status: (e as { status?: number }).status ?? 500, data: { error: (e as Error).message } }; } };
beforeAll(() => {
  process.env.DATABASE_URL = `file:${path.join(dir, "t.db")}`;
  rotas["/api/eu"] = () => ({ status: 200, data: { user: null } });
  rotas["/api/projetos"] = () => ({ status: 401, data: { error: "Entre na sua conta." } });
  rotas["/api/votos"] = (u, m, b) => falha(async () => {
    const id = u.pathname.split("/")[3], d = b as { opcoes: LogoSpec[]; eleitor: string; escolha: number; chave: string };
    if (!id) return abrirVotacao(d.opcoes);
    if (m === "DELETE") { await apagarVotacao(id, d.chave); return { ok: true }; }
    if (m === "POST") await votar(id, d.eleitor, d.escolha);
    const { opcoes, votos, ate } = await verVotacao(id); return { opcoes, votos, ate };
  });
});
afterAll(async () => { await fechar(); fs.rmSync(dir, { recursive: true, force: true }); });
const semConta = { "/api/eu": () => ({ status: 200, data: { user: null } }), "/api/projetos": () => ({ status: 401, data: { error: "Entre na sua conta." } }) };
beforeEach(async () => { await fechar(); localStorage.clear(); forgetMe(); Object.assign(rotas, semConta); nav.push.mockClear(); nav.replace.mockClear(); });

describe("toda tela abre sem defeito", () => {
  const telas: [string, string, () => ReactNode][] = [["inicio", "/", () => <Inicio />], ["criar", "/criar", () => <Criar />], ["entrevista", "/entrevista", () => <Entrevista />], ["propostas-vazia", "/propostas", () => <Propostas />], ["editor-vazio", "/editor", () => <Editor />], ["marcas", "/marcas", () => <Marcas />], ["conta", "/conta", () => <Conta />], ["entrar", "/entrar", () => <Entrar />], ["redefinir", "/redefinir?t=x", () => <Redefinir />], ["planos", "/planos", () => <Planos />], ["ajuda", "/ajuda", () => <Ajuda />], ["travou", "/criar", () => <Travou error={new Error("x")} reset={() => {}} />], ["termos", "/termos", () => <Termos />], ["privacidade", "/privacidade", () => <Privacidade />], ["nao-achou", "/xyz", () => <NaoAchou />]];
  for (const [nome, url, f] of telas) it(nome, async () => { await abrir(<Tela>{f()}</Tela>, url); await espera(60); foto(nome); if (nav.push.mock.calls.length || nav.replace.mock.calls.length) return; expect(defeitos()).toEqual([]); });
});
describe("criar e escolher", () => {
  it("do nome às propostas", async () => {
    await abrir(<Tela><Criar /></Tela>, "/criar");
    await digita(/^Nome/, "Doce Jasmim"); await toca(/Comida e bebida/); foto("criar-preenchido");
    expect(defeitos()).toEqual([]);
    await toca("Ver meus logos"); expect(nav.push).toHaveBeenCalledWith("/propostas"); expect(local.get("brief")).toMatchObject({ name: "Doce Jasmim", purpose: "comida" });
  });
  it("sem nome avisa e leva ao campo", async () => { await abrir(<Tela><Criar /></Tela>, "/criar"); await toca("Ver meus logos"); expect(nav.push).not.toHaveBeenCalled(); expect(document.activeElement?.tagName).toBe("INPUT"); expect(document.activeElement?.getAttribute("aria-invalid")).toBe("true"); });
  it("a entrevista inteira, respondendo tudo", async () => {
    await abrir(<Tela><Entrevista /></Tela>, "/entrevista");
    await digita(/./, "faço brigadeiro em casa"); let n = 0;
    foto("entrevista-1");
    while (!nav.push.mock.calls.some(([u]) => u === "/propostas")) {
      expect(++n, texto().slice(0, 400)).toBeLessThan(25); expect(defeitos(), texto().slice(0, 200)).toEqual([]);
      if (n === 4) foto("entrevista-4");
      const campo = document.querySelector<HTMLInputElement>("main input[type=text], main input:not([type]), main textarea");
      if (campo && !campo.value && /nome/i.test(document.querySelector("h1")!.textContent!)) await digita(new RegExp("."), "Doce Afeto");
      const forte = [...document.querySelectorAll<HTMLElement>("main .bt.forte")].at(-1), opcao = document.querySelector<HTMLElement>("main .opcao, main .chip[aria-pressed=false]");
      if (opcao && !(campo && campo.value)) await toca(opcao);
      if (forte?.isConnected) await toca(forte);
      await espera(30);
    }
    expect(local.get("brief")?.name).toBe("Doce Afeto");
  }, 30_000);
  it("guardar dois logos e abrir a votação", async () => {
    local.set("brief", brief); await abrir(<Tela><Propostas /></Tela>, "/propostas"); foto("propostas");
    expect(document.querySelectorAll(".prop")).toHaveLength(12);
    await toca("Guardar logo 1 para comparar"); expect(texto()).toContain("Guarde mais um"); await toca("Guardar logo 3 para comparar"); await toca("Ver os 2"); expect(document.querySelectorAll(".prop")).toHaveLength(2); await toca("Ver todos"); foto("propostas-guardadas");
    expect(defeitos()).toEqual([]);
    await toca("Perguntar para amigos"); await ate(() => nav.push.mock.calls.length);
    const url = nav.push.mock.calls[0][0] as string; expect(url).toMatch(/^\/v\/.+/); expect(Object.keys(local.get("votacoes")!)).toEqual([url.slice(3)]);
    await abrir(<Tela><Propostas /></Tela>, "/propostas"); expect(acha("Ver votação").getAttribute("href")).toBe(url); expect(defeitos()).toEqual([]); nav.push.mockClear(); await toca("Perguntar para amigos"); expect(nav.push).toHaveBeenCalledWith(url);
  });
});
describe("nada do que a pessoa fez se perde nem se mistura", () => {
  it("logo novo começa vazio; mudar o logo traz o que já foi escrito", async () => {
    local.set("brief", { ...brief, colors: ["azul"] });
    await abrir(<Tela><Criar /></Tela>, "/criar"); expect((acha(/^Nome/) as HTMLInputElement).value).toBe(""); expect(document.querySelector("details")!.open).toBe(false);
    await abrir(<Tela><Criar /></Tela>, "/criar?mudar=1"); expect((acha(/^Nome/) as HTMLInputElement).value).toBe("Doce Jasmim"); expect(document.querySelector("details")!.open).toBe(true); expect(document.querySelector("h1")!.textContent).toBe("Mudar nome ou estilo"); expect(defeitos()).toEqual([]);
    await toca("Ver meus logos"); expect(local.get("brief")).toMatchObject({ name: "Doce Jasmim", tagline: "Bolos de festa", colors: ["azul"] });
  });
  it("\"Me ajude a decidir\" leva o nome e o uso já escolhidos", async () => {
    local.set("answers", { name: "Logo Antigo" }); await abrir(<Tela><Criar /></Tela>, "/criar"); await digita(/^Nome/, "Lua Nova"); await toca(/Comida e bebida/); await toca("Me ajude a decidir");
    expect(local.get("answers")).toEqual({ name: "Lua Nova", purpose: "comida" });
    await abrir(<Tela><Criar /></Tela>, "/criar"); await toca("Me ajude a decidir"); expect(local.get("answers"), "vazio, a entrevista pela metade continua").toEqual({ name: "Lua Nova", purpose: "comida" });
    await digita(/^Nome/, "🎂🎂"); await toca(/Comida e bebida/); await toca(/^Quero escolher/); await digita(/^Frase/, "Doces da vó"); await toca("Azul"); await toca("Me ajude a decidir"); expect(local.get("answers")).toEqual({ purpose: "comida", tagline: "Doces da vó", colors: ["azul"] });
    expect(history.state.criar).toMatchObject({ picked: true, b: { tagline: "Doces da vó" } });
  });
  it("entrevista terminada recomeça do zero, a não ser que a pessoa peça para mudar", async () => {
    const pronta = { about: "x", purpose: "comida", name: "Lua Nova", tagline: "", feel: [], duels: [1, 2, 3, 4, 5, 6].map(() => ({ a: "moderno", b: "classico", pick: "a" })), tie: "tanto-faz", bother: "nao-sei", symbol: "icone", colors: ["azul"] };
    localStorage.setItem("bf.answers", JSON.stringify(pronta)); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); expect(texto()).toContain("Conte do seu jeito");
    await fechar(); localStorage.setItem("bf.answers", JSON.stringify(pronta)); await abrir(<Tela><Entrevista /></Tela>, "/entrevista?mudar=1"); expect(document.querySelector("h1")!.textContent).toBe("Alguma cor em mente?");
    expect(acha("Azul").getAttribute("aria-pressed")).toBe("true"); expect(defeitos()).toEqual([]);
    await toca("Mudar Comida e bebida"); await toca(/^Comida e bebida/); expect(nav.push).toHaveBeenCalledWith("/propostas"); expect(local.get("answers")!.duels).toHaveLength(6); expect(local.get("brief")!.colors).toEqual(["azul"]);
  });
  describe("mudar uma resposta de uma entrevista terminada", () => {
    const pronta = { about: "x", purpose: "comida", name: "Lua Nova", tagline: "", feel: ["calma"], duels: [1, 2, 3, 4, 5, 6].map(() => ({ a: "moderno", b: "classico", pick: "a" })), tie: "tanto-faz", bother: "nao-sei", symbol: "icone", colors: ["azul"] };
    const mudar = async (estado: unknown = null) => { if (!estado) localStorage.setItem("bf.answers", JSON.stringify(pronta)); await abrir(<Tela><Entrevista /></Tela>, "/entrevista?mudar=1", estado); };
    const marcada = (n: string) => acha(n).getAttribute("aria-pressed");
    it("voltar das opções traz a escolha nova, e a próxima mudança parte dela", async () => {
      await mudar(); await toca("Azul"); await toca("Verde"); await toca("Ver meus logos"); expect(local.get("brief")!.colors).toEqual(["verde"]);
      await mudar(history.state); expect([marcada("Azul"), marcada("Verde")]).toEqual(["false", "true"]); expect(local.get("answers")!.colors).toEqual(["verde"]); expect(defeitos()).toEqual([]);
      await toca("Mudar Lua Nova"); expect((acha(/^Escreva como/) as HTMLInputElement).value).toBe("Lua Nova"); await digita(/^Escreva como/, "Lua Cheia"); await toca("Usar este nome"); expect(local.get("brief")).toMatchObject({ name: "Lua Cheia", colors: ["verde"] });
      await mudar(history.state); expect((acha(/^Escreva como/) as HTMLInputElement).value).toBe("Lua Cheia");
    });
    it("passar por uma tela antiga no voltar não desfaz a resposta nova", async () => {
      await mudar(); const primeira = history.state; await toca(/^Mudar Calma/); await toca(/^Calma/); await toca(/^Alegria/); await toca("Continuar"); expect(local.get("answers")!.feel).toEqual(["alegria"]);
      await mudar(primeira); expect(local.get("answers")!.feel).toEqual(["alegria"]);
    });
    it("o que já estava marcado vai junto quando a pessoa toca em outra resposta", async () => {
      await mudar(); await toca("Azul"); await toca("Verde"); await toca("Mudar Lua Nova"); await digita(/^Escreva como/, "Lua Cheia"); await toca("Mudar Verde"); await toca("Ver meus logos");
      expect(nav.push).toHaveBeenCalledWith("/propostas"); expect(local.get("brief")).toMatchObject({ name: "Lua Cheia", colors: ["verde"] });
    });
  });
  it("o que foi escolhido em Criar vale mais do que a leitura da frase", async () => {
    rotas["/api/entender"] = () => ({ status: 200, data: { about: "y", purpose: "loja", name: "Outro", tagline: "outra frase", feel: ["calma"], colors: ["rosa"], icons: ["flower"] } });
    local.set("answers", { tagline: "Doces da vó", feel: ["sofisticacao"], colors: ["azul"] }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await digita(/Uma frase/, "vendo rosas"); await toca("Continuar"); delete rotas["/api/entender"];
    expect(local.get("answers")).toEqual({ about: "vendo rosas", purpose: "loja", name: "Outro", tagline: "Doces da vó", feel: ["sofisticacao"], colors: ["azul"], icons: ["flower"] });
  });
  it("começar de novo começa vazio", async () => {
    rotas["/api/entender"] = () => ({ status: 200, data: { about: "bolo", purpose: "comida", name: "Lua Nova" } }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await digita(/Uma frase/, "faço bolo, chama Lua Nova"); await toca("Continuar"); await toca("Começar de novo"); delete rotas["/api/entender"];
    expect((acha(/Uma frase/) as HTMLTextAreaElement).value).toBe(""); expect(local.get("answers")).toEqual({});
  });
  it("mudou o nome no editor e escolheu outra opção: o logo ajustado aparece nas opções", async () => {
    const [a, b] = propose(brief, 2); local.set("brief", brief); abrirNoEditor(a); local.set("draft", { ...a, name: "Ateliê da Ana" }); abrirNoEditor(b);
    await abrir(<Tela><Propostas /></Tela>, "/propostas"); expect(texto()).toContain("Guardados de outros nomes (1)"); expect(document.querySelector(".guardados")).toBeNull(); expect(defeitos()).toEqual([]); foto("propostas-outros");
    await toca(/^Abrir Ateliê da Ana/); expect(local.get("draft")!.name).toBe("Ateliê da Ana");
    local.set("brief", null); await abrir(<Tela><Propostas /></Tela>, "/propostas"); expect(defeitos()).toEqual([]); await toca(/^Tirar Ateliê/); await espera(60); expect(local.get("favs")).toEqual([]); expect(document.activeElement?.tagName).toBe("H1");
  });
  it("tocar no que já foi dito abre essa pergunta, preenchida, e o texto digitado continua lá", async () => {
    local.set("answers", { name: "Lua Nova" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await digita(/Uma frase/, "faço brigadeiro");
    await toca("Mudar Lua Nova"); expect(document.querySelector("h1")!.textContent).toBe("Qual nome vai no logo?"); expect((acha(/^Escreva como/) as HTMLInputElement).value).toBe("Lua Nova");
    await toca("Ainda não tenho nome"); await digita(/^Escreva como/, "Lua Cheia"); await toca("Usar este nome"); expect((acha(/Uma frase/) as HTMLTextAreaElement).value).toBe("faço brigadeiro"); expect(local.get("answers")!.name).toBe("Lua Cheia");
  });
  it("quem não tem nome recebe ideias do ramo que contou, com a palavra que quiser", async () => {
    local.set("answers", { about: "faço marmita fitness", purpose: "comida", colors: ["verde"] }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await toca("Ainda não tenho nome");
    const ideias = () => [...document.querySelectorAll("[aria-label='Ideias de nome'] button")].map((b) => b.textContent); expect(ideias()).toContain("Panela Cheia"); expect(ideias()).toHaveLength(6); const antes = ideias();
    await toca("Outras ideias"); expect(ideias()).not.toEqual(antes); await digita(/^Quer pôr/, "ana"); expect(ideias()).toContain("Ana Marmitas"); expect(defeitos()).toEqual([]); foto("entrevista-ideias");
    await toca("Ana Marmitas"); expect((acha(/^Escreva como/) as HTMLInputElement).value).toBe("Ana Marmitas"); await toca("Usar este nome"); expect(local.get("answers")!.name).toBe("Ana Marmitas");
  });
  it("a pergunta vem antes do resumo do que já foi dito", async () => {
    local.set("answers", { about: "x", purpose: "comida", name: "Lua" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); const h1 = document.querySelector("h1")!, resumo = document.querySelector(".entendi")!;
    expect(h1.compareDocumentPosition(resumo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); expect(acha("Mudar Lua")).toBeTruthy();
  });
  it("resposta atrasada da leitura não desfaz o que veio depois, e o nome escrito vale mais", async () => {
    let solta = () => {}; const nasce = (r: unknown) => { rotas["/api/entender"] = () => new Promise((ok) => { solta = () => ok({ status: 200, data: r }); }); };
    nasce({ name: "Outro", purpose: "pet" }); local.set("answers", { name: "Lua Nova" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista");
    await digita(/Uma frase/, "um texto"); await toca("Continuar"); await toca("Pular e só responder perguntas"); const antes = local.get("answers"); solta(); await espera(40); expect(local.get("answers")).toEqual(antes);
    await fechar(); history.replaceState(null, "", "/"); local.set("answers", { name: "Lua Nova" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await digita(/Uma frase/, "um texto"); await toca("Continuar"); solta(); await espera(40); expect(local.get("answers")).toMatchObject({ name: "Lua Nova", purpose: "pet" });
    delete rotas["/api/entender"];
  });
  it("guardados de outro logo continuam guardados, e o foco não some", async () => {
    const outro = propose({ ...brief, name: "Barba Boa" }, 1)[0]; local.set("favs", [outro]); local.set("brief", brief); await abrir(<Tela><Propostas /></Tela>, "/propostas");
    await toca("Guardar logo 1 para comparar"); await toca("Guardar logo 3 para comparar"); expect(local.get("favs")).toHaveLength(3); expect(local.get("favs")![0].name).toBe("Barba Boa");
    await toca("Ver os 2"); await toca(document.getElementById("fav-1")!); await espera(60); expect(document.activeElement?.id).toBe("fav-0"); await toca(document.getElementById("fav-0")!); await espera(60); expect(document.activeElement?.tagName).toBe("H1"); expect(local.get("favs")).toEqual([outro]);
  });
  it("escolher outro logo guarda o que já tinha sido ajustado", () => {
    const [a, b] = propose(brief, 2); expect(abrirNoEditor(a)).toBe("/editor"); expect(abrirNoEditor(b)).toBe("/editor"); expect(local.get("favs")).toBeNull();
    const meu = { ...b, tracking: 0.11 }; local.set("draft", meu); expect(abrirNoEditor(a)).toBe("/editor?guardei=1"); expect(local.get("favs")).toEqual([meu]); expect(local.get("draft")).toEqual(a);
  });
  it("sem espaço no aparelho o app segue pela memória", () => {
    const cheio = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("cheio"); });
    try { local.set("brief", brief); expect(local.get("brief")).toEqual(brief); } finally { cheio.mockRestore(); }
    local.set("brief", null); expect(local.get("brief")).toBeNull();
  });
  it("sem internet, baixar avisa em português", async () => { const f = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch")); try { await expect(download("/x", "x.png")).rejects.toThrow("Sem conexão"); } finally { f.mockRestore(); } });
});
describe("votação", () => {
  const specs = propose(brief, 3);
  it("amigo vota, troca o voto e só então vê o placar", async () => {
    const { id } = await abrirVotacao(specs); await votar(id, "outro-aparelho-qualquer", 0);
    await abrir(<Tela>{await Votacao({ params: Promise.resolve({ id }) })}</Tela>, `/v/${id}`); foto("votacao");
    expect(defeitos()).toEqual([]); expect(texto()).not.toContain("1 voto");
    await toca(/^Votar no logo 2/); await ate(() => texto().includes("Voto no logo 2 contado")); expect((await verVotacao(id)).votos).toEqual([1, 1, 0]);
    await toca(/^Votar no logo 1/); await ate(() => texto().includes("Voto no logo 1 contado")); expect((await verVotacao(id)).votos).toEqual([2, 0, 0]); foto("votacao-votada");
    expect(acha(/^Votar no logo 1/).getAttribute("aria-pressed")).toBe("true"); expect(defeitos()).toEqual([]);
  });
  it("quem criou vê os votos, escolhe e apaga", async () => {
    const { id, chave } = await abrirVotacao(specs); await votar(id, "outro-aparelho-qualquer", 1); local.set("votacoes", { [id]: chave }); local.set("abertas", [{ id, nome: brief.name, logos: specs, ate: Date.now() + 9e9 }]);
    const tela = async () => abrir(<Tela>{await Votacao({ params: Promise.resolve({ id }) })}</Tela>, `/v/${id}`);
    await tela(); foto("votacao-dono"); expect(texto()).toContain("1 voto, na frente"); expect(defeitos()).toEqual([]);
    expect(decodeURIComponent(acha("Enviar no WhatsApp").getAttribute("href")!)).toContain(`/v/${id}`);
    await toca(/^Escolher logo 2/); expect(nav.push).toHaveBeenCalledWith("/editor"); expect(local.get("draft")).toEqual(specs[1]);
    await toca("Apagar votação"); expect(document.activeElement?.textContent).toBe("Manter votação"); await toca("Apagar votação"); await ate(() => nav.replace.mock.calls.length); expect(local.get("abertas")).toEqual([]);
    await tela(); expect(texto()).toContain("Esta votação terminou"); expect(defeitos()).toEqual([]);
  });
  const volta = () => act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
  it("quem criou volta do WhatsApp e os votos novos já estão lá", async () => {
    const { id, chave } = await abrirVotacao(specs); local.set("votacoes", { [id]: chave }); local.set("abertas", [{ id, nome: brief.name, logos: specs, ate: Date.now() + 9e9 }]);
    await abrir(<Tela>{await Votacao({ params: Promise.resolve({ id }) })}</Tela>, `/v/${id}`); expect(texto()).not.toContain("Chegou");
    await votar(id, "aparelho-de-um-amigo", 2); await volta(); await ate(() => texto().includes("Chegou 1 voto novo.")); expect(texto()).toContain("1 voto, na frente"); expect(local.get("abertas")![0].vistos).toBe(1);
    await votar(id, "aparelho-de-outro", 2); await votar(id, "aparelho-de-mais-um", 0); await volta(); await ate(() => texto().includes("Chegaram 2 votos novos."));
  });
  it("voltar do editor não mostra contagem velha nem avisa de novo o que já foi visto", async () => {
    const { id, chave } = await abrirVotacao(specs); for (const e of ["um", "dois", "tres"]) await votar(id, `aparelho-numero-${e}`, 1);
    local.set("votacoes", { [id]: chave }); local.set("abertas", [{ id, nome: brief.name, logos: specs, ate: Date.now() + 9e9, vistos: 3 }]);
    const velha = <VotacaoNaTela id={id} opcoes={specs.map((spec) => ({ spec, svg: "<svg></svg>", fala: spec.font }))} votos={specs.map(() => 0)} ate={Date.now() + 9e9} />; await abrir(<Tela>{velha}</Tela>, `/v/${id}`); await ate(() => texto().includes("3 votos, na frente"));
    expect(texto()).not.toContain("Cheg"); expect(local.get("abertas")![0].vistos).toBe(3);
  });
  it("a internet cai na volta do WhatsApp: o aviso fica, e volta sozinho com a internet", async () => {
    const { id } = await abrirVotacao(specs); await votar(id, "aparelho-de-um-amigo", 1); local.set("abertas", [{ id, nome: brief.name, logos: specs, ate: Date.now() + 9e9 }]);
    const real = rotas["/api/votos"], cai = () => { rotas["/api/votos"] = () => { throw new TypeError("Failed to fetch"); }; };
    cai(); await abrir(<Tela><Inicio /><VotosNovos /></Tela>, "/"); await espera(60); expect(document.querySelector(".novos")).toBeNull();
    rotas["/api/votos"] = real; await act(async () => { dispatchEvent(new Event("online")); }); await ate(() => document.querySelector(".novos"));
    cai(); await volta(); await espera(60); expect(document.querySelector(".novos")).toBeTruthy(); rotas["/api/votos"] = real;
  });
  it("o início avisa que chegou voto, uma vez só, e nada aparece para quem não abriu votação", async () => {
    const chamadas: string[] = [], real = rotas["/api/votos"]; rotas["/api/votos"] = (u, m, b) => { chamadas.push(u.pathname); return real(u, m, b); };
    const inicio = async () => { await abrir(<Tela><Inicio /><VotosNovos /></Tela>, "/"); await espera(60); };
    await inicio(); expect(chamadas).toEqual([]); expect(document.querySelector(".novos")).toBeNull();
    const { id } = await abrirVotacao(specs); local.set("abertas", [{ id, nome: brief.name, logos: specs, ate: Date.now() + 9e9 }]);
    await inicio(); expect(document.querySelector(".novos")).toBeNull();
    await votar(id, "aparelho-de-um-amigo", 1); await volta(); await ate(() => document.querySelector(".novos")); expect(texto()).toContain("Chegou 1 voto para Doce Jasmim."); expect(acha("Ver votos").getAttribute("href")).toBe(`/v/${id}`); expect(defeitos()).toEqual([]); foto("inicio-votos");
    await toca("Agora não"); expect(document.querySelector(".novos")).toBeNull(); expect(document.activeElement?.id).toBe("conteudo"); await inicio(); expect(document.querySelector(".novos")).toBeNull();
    await votar(id, "aparelho-de-outro", 1); await inicio(); expect(texto()).toContain("Chegou 1 voto para");
    // Votação apagada ou vencida no servidor: some da lista e não pergunta mais.
    local.set("abertas", [{ id: "nao-existe", nome: "X", logos: specs, ate: Date.now() + 9e9 }]); await inicio(); await ate(() => local.get("abertas")!.length === 0); rotas["/api/votos"] = real;
  });
  it("nas opções, o botão da votação diz quantos votos chegaram", async () => {
    const { id } = await abrirVotacao(specs); await votar(id, "aparelho-de-um-amigo", 1); local.set("brief", brief); local.set("abertas", [{ id, nome: brief.name, logos: specs, ate: Date.now() + 9e9 }]);
    await abrir(<Tela><Propostas /></Tela>, "/propostas"); await ate(() => texto().includes("Ver votação (1 voto novo)")); expect(defeitos()).toEqual([]);
    // Outra votação, mais nova e também com voto, não esconde a desta tela.
    const o = await abrirVotacao(specs.map((s) => ({ ...s, name: "Outro Nome" }))); await votar(o.id, "aparelho-de-um-amigo", 0); local.set("abertas", [...local.get("abertas")!, { id: o.id, nome: "Outro Nome", logos: specs, ate: Date.now() + 9e9 }]);
    await abrir(<Tela><Propostas /></Tela>, "/propostas"); await ate(() => texto().includes("Ver votação (1 voto novo)"));
  });
});
describe("editor", () => {
  const abre = async (s: LogoSpec = propose(brief, 1)[0]) => { local.set("draft", s); await abrir(<Tela><Editor /></Tela>, "/editor"); };
  it("todas as abas e prévias, sem defeito", async () => {
    await abre();
    for (const aba of ["Rápido", "Nome", "Símbolo", "Cores", "Letra", "Formato"]) { await toca(acha(aba, "[role=tab]")); await ate(() => !document.querySelector(".logo.vazio")); expect(defeitos(), aba).toEqual([]); foto(`editor-${aba.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()}`); }
    for (const v of ["Na prática", "Teste"]) { await toca(v); await ate(() => !document.querySelector(".logo.vazio")); expect(defeitos(), v).toEqual([]); foto(v === "Teste" ? "editor-teste" : "editor-usos"); }
  }, 20_000);
  it("muda, desfaz e refaz, e conta em voz alta", async () => {
    await abre(); const antes = local.get("draft")!;
    await toca("Outra letra"); expect(local.get("draft")!.font).not.toBe(antes.font); expect(document.querySelector("p.sr[role=status]")!.textContent).toMatch(/^Outra letra: /);
    await toca("Desfazer"); expect(local.get("draft")).toEqual(antes); expect(document.querySelector("p.sr[role=status]")!.textContent).toMatch(/^Desfeito/);
    await toca("Refazer"); expect(local.get("draft")!.font).not.toBe(antes.font); expect(document.activeElement?.id).toBe("desfazer");
    for (const b of ["Outras cores", "Outro símbolo", "Outro formato"]) { const x = JSON.stringify(local.get("draft")); await toca(b); expect(JSON.stringify(local.get("draft")), b).not.toBe(x); }
  });
  it("compara com o do começo, volta para ele num passo só e guarda o telefone", async () => {
    const [s] = propose(brief, 1); local.set("base", s); await abre(s);
    expect(acha("Comparar com o do começo").getAttribute("aria-disabled")).toBe("true"); await toca("Comparar com o do começo"); expect(document.querySelector("dialog")).toBeNull();
    await toca("Outras cores"); await toca("Outra letra"); await toca("Outro formato"); const mexido = local.get("draft")!;
    await toca(acha("Nome", "[role=tab]")); await digita("Telefone ou WhatsApp", "11 99999-0000"); await toca(acha("Rápido", "[role=tab]"));
    await toca("Comparar com o do começo"); await ate(() => !document.querySelector(".logo.vazio")); foto("editor-comparar"); expect(defeitos()).toEqual([]);
    await toca(/^Voltar para este/); expect(document.querySelector("dialog")).toBeNull(); expect(local.get("draft")).toEqual({ ...s, contact: { phone: "11 99999-0000" } });
    expect(acha("Comparar com o do começo").getAttribute("aria-disabled")).toBe("true");
    await toca("Desfazer"); expect(local.get("draft")).toMatchObject({ font: mexido.font, layout: mexido.layout, colors: mexido.colors });
    await toca("Comparar com o do começo"); await toca(/^Ficar com este/); expect(local.get("draft")).toMatchObject({ font: mexido.font }); expect(document.querySelector("dialog")).toBeNull();
  });
  it("outra aba trocou de logo: comparar continua mostrando o começo deste", async () => {
    const [s] = propose(brief, 1), [outro] = propose({ ...brief, name: "Barbearia Sol" }, 1); local.set("base", s); await abre(s);
    local.set("draft", outro); local.set("base", outro); await toca("Outras cores"); expect(local.get("draft")!.name).toBe(s.name); expect(local.get("base")).toEqual(s);
    // Sem conta e sem mexer em mais nada, pedir para guardar também leva o começo certo.
    local.set("draft", outro); local.set("base", outro); await toca(/^Guardar/); expect(local.get("draft")!.name).toBe(s.name); expect(local.get("base")).toEqual(s);
  });
  it("as abas andam com as setas", async () => { await abre(); acha("Rápido", "[role=tab]").focus(); await tecla("ArrowRight"); expect(document.activeElement?.textContent).toBe("Nome"); await tecla("End"); expect(document.activeElement?.textContent).toBe("Formato"); await tecla("ArrowRight"); expect(document.activeElement?.textContent).toBe("Rápido"); });
  it("o teste acha o defeito e o botão conserta", async () => {
    await abre({ ...propose(brief, 1)[0], layout: "stacked", colors: { primary: "#f6f1c0", accent: "#ffffff", text: "#eeeeee", bg: "#ffffff" } });
    await toca("Teste"); expect(texto()).toContain("O nome e a cor principal somem neste fundo."); foto("editor-teste-defeito");
    await toca(acha("Corrigir cores", ".testes button")); expect(texto()).toContain("O nome e o símbolo têm contraste"); expect(document.activeElement?.id).toBe("teste-t");
  });
  it("iniciais entram num passo só e voltam num passo só", async () => { await abre({ ...propose(brief, 1)[0], layout: "wordmark", mark: { type: "none" }, shape: "none" }); const antes = local.get("draft"); await toca(acha("Símbolo", "[role=tab]")); await toca(/^Iniciais/); expect(local.get("draft")).toMatchObject({ mark: { type: "monogram" }, layout: "horizontal" }); expect(local.get("draft")!.shape).not.toBe("none"); await toca("Desfazer"); expect(local.get("draft")).toEqual(antes); });
  it("baixar mostra preço e o que falta, sem conta leva ao login", async () => {
    await abre({ ...propose(brief, 1)[0], tagline: "" }); await toca("Baixar"); foto("editor-baixar"); expect(texto()).toContain("19,90");
    await toca("Comprar Logo"); expect(nav.push.mock.calls[0][0]).toMatch(/^\/entrar\?volta=/);
  });
  it("letra branca é avisada antes da compra, e só quando some no papel", async () => {
    const branco = { primary: "#6fbf73", accent: "#6fbf73", text: "#ffffff", bg: "#0c1a10" };
    await abre({ ...propose(brief, 1)[0], layout: "stacked", colors: branco }); await toca("Baixar"); foto("editor-baixar-branco"); expect(texto()).toContain("somem em papel branco");
  });
  it("letra branca dentro de um bloco de cor não dá aviso", async () => {
    await abre({ ...propose(brief, 1)[0], layout: "block", colors: { primary: "#0b3d2e", accent: "#ffb22e", text: "#ffffff", bg: "#ffffff" } }); await toca("Baixar"); expect(texto()).not.toContain("somem em papel branco");
  });
  describe("com conta", () => {
    const base = propose(brief, 1)[0]; let noServidor: LogoSpec, estado = 200, criados = 0, puts = 0;
    beforeEach(() => {
      noServidor = base; estado = 200; criados = 0; puts = 0;
      rotas["/api/eu"] = () => ({ status: 200, data: { user: { email: "ana@teste.test", name: "", pro: false } } });
      rotas["/api/projetos"] = async (_u, m, b) => { if (m === "POST") { criados++; noServidor = b as LogoSpec; await new Promise((r) => setTimeout(r, 20)); } return { status: 200, data: { id: "p1" } }; };
      rotas["/api/projetos/p1"] = (_u, m, b) => { if (m === "PUT") { puts++; if (estado !== 200) return { status: estado, data: { error: "Entre na sua conta." } }; noServidor = b as LogoSpec; } return { status: 200, data: { spec: noServidor, tier: "gratis", brand: null } }; };
    });
    const abre1 = () => abrir(<Tela><Editor /></Tela>, "/editor?p=p1");
    it("salva sozinho, e sair antes da pausa também salva", async () => { await abre1(); await toca("Outra letra"); expect(texto()).toContain("Salvando…"); await fechar(); await ate(() => puts); await espera(30); expect(noServidor.font).not.toBe(base.font); expect(local.get("pendentes")).toBeNull(); });
    it("sessão terminada: avisa, oferece entrar, e a mudança volta com Desfazer à mão", async () => {
      await abre1(); estado = 401; await toca("Outra letra"); await ate(() => texto().includes("Entrar de novo")); expect(acha("Entrar de novo").getAttribute("href")).toBe("/entrar?volta=%2Feditor%3Fp%3Dp1"); expect(defeitos()).toEqual([]); foto("editor-sessao");
      await fechar(); await espera(20); estado = 200; await abre1(); expect(texto()).toContain("Trouxemos de volta"); await ate(() => noServidor.font !== base.font); await toca("Desfazer"); await ate(() => noServidor.font === base.font);
    });
    it("a internet caiu e voltou: salva sozinho", async () => { await abre1(); estado = 503; await toca("Outra letra"); await ate(() => texto().includes("Ainda não salvou")); estado = 200; await act(async () => { dispatchEvent(new Event("online")); }); await ate(() => texto().includes("Salvo na conta")); expect(noServidor.font).not.toBe(base.font); });
    it("quem entrou para guardar volta com o logo guardado, uma vez só", async () => {
      local.set("draft", base); await abrir(<Tela><Editor /></Tela>, "/editor?guardar=1"); await ate(() => texto().includes("Salvo em Meus logos")); expect(criados).toBe(1); expect(local.get("draft")).toBeNull(); expect(location.search).toBe("?p=p1");
    });
    it("uma falha isolada ao conferir a conta não manda quem já entrou para o login", async () => { rotas["/api/eu"] = () => ({ status: 503, data: {} }); local.set("draft", base); await abrir(<Tela><Editor /></Tela>, "/editor?guardar=1"); await ate(() => texto().includes("Salvo em Meus logos")); expect(criados).toBe(1); expect(nav.push).not.toHaveBeenCalled(); });
    it("o foco só vai para Desfazer se estava no botão que sumiu", async () => {
      const criar = rotas["/api/projetos"]; rotas["/api/projetos"] = async (...x) => { await new Promise((r) => setTimeout(r, 150)); return criar(...x); };
      local.set("draft", base); await abrir(<Tela><Editor /></Tela>, "/editor?guardar=1"); await toca("Nome"); const campo = document.getElementById("e-n") as HTMLInputElement; await act(async () => campo.focus()); await ate(() => texto().includes("Salvo em Meus logos")); expect(document.activeElement?.id).toBe("e-n");
      local.set("draft", base); await abrir(<Tela><Editor /></Tela>, "/editor"); await toca(/^Guardar/); await ate(() => texto().includes("Salvo em Meus logos")); expect(document.activeElement?.id).toBe("desfazer");
    });
    it("sem conta e com internet lenta, quem já saiu do editor não é levado ao login", async () => {
      let solta = () => {}; rotas["/api/projetos"] = () => new Promise((ok) => { solta = () => ok({ status: 401, data: { error: "Entre na sua conta." } }); });
      local.set("draft", base); await abrir(<Tela><Editor /></Tela>, "/editor"); await toca(/^Guardar/); await fechar(); solta(); await espera(40); expect(nav.push).not.toHaveBeenCalled(); expect(local.get("draft")).toEqual(base);
    });
    it("mudança não salva de um logo não some ao mexer em outro", async () => {
      const contas: Record<string, LogoSpec> = { p1: base, p2: { ...base, name: "Barba Boa" } }; let cai = true;
      for (const k of ["p1", "p2"]) rotas[`/api/projetos/${k}`] = (_u, m, b) => { if (m === "PUT") { if (cai) return { status: 503, data: {} }; contas[k] = b as LogoSpec; } return { status: 200, data: { spec: contas[k], tier: "gratis", brand: null } }; };
      await abre1(); await toca("Outra letra"); await ate(() => texto().includes("Ainda não salvou")); await fechar(); await espera(30); cai = false;
      await abrir(<Tela><Editor /></Tela>, "/editor?p=p2"); await toca("Outra letra"); await ate(() => texto().includes("Salvo na conta")); expect(Object.keys(local.get("pendentes")!)).toEqual(["p1"]);
      await abre1(); expect(texto()).toContain("Trouxemos de volta"); await ate(() => contas.p1.font !== base.font); await ate(() => !local.get("pendentes"));
    });
    it("sair logo depois de Guardar não perde a última mudança nem mexe no logo seguinte", async () => {
      local.set("draft", base); await abrir(<Tela><Editor /></Tela>, "/editor"); await act(async () => { acha(/^Guardar/).click(); }); await act(async () => { acha("Outra letra").click(); }); await fechar(); history.replaceState(null, "", "/propostas");
      await ate(() => puts); await espera(40); expect(noServidor.font).not.toBe(base.font); expect(local.get("draft")).toBeNull(); expect(location.pathname).toBe("/propostas");
      const [, outro] = propose(brief, 2); criados = 0; local.set("draft", base); await abrir(<Tela><Editor /></Tela>, "/editor"); await act(async () => { acha(/^Guardar/).click(); }); await fechar(); local.set("draft", outro); await ate(() => criados); await espera(60); expect(local.get("draft")).toEqual(outro);
    });
    it("internet lenta: a gravação antiga nunca chega depois da nova", async () => {
      const lento = [300, 0]; rotas["/api/projetos/p1"] = async (_u, m, b) => { if (m === "PUT") { await new Promise((r) => setTimeout(r, lento.shift() ?? 0)); puts++; noServidor = b as LogoSpec; } return { status: 200, data: { spec: noServidor, tier: "gratis", brand: null } }; };
      await abre1(); await toca("Outra letra"); await fechar(); await abre1(); await toca("Outro formato"); await ate(() => texto().includes("Salvo na conta")); await espera(350);
      expect(puts).toBe(2); expect(noServidor.layout).not.toBe(base.layout); expect(noServidor.font).not.toBe(base.font); expect(local.get("pendentes")).toBeNull();
    });
    it("dois toques em Guardar criam um logo só", async () => { local.set("draft", base); await abrir(<Tela><Editor /></Tela>, "/editor"); const b = acha(/^Guardar/); await act(async () => { b.click(); b.click(); }); await ate(() => texto().includes("Salvo em Meus logos")); expect(criados).toBe(1); });
  });
});
describe("com a IA ligada", () => {
  const nada = { mudancas: [], pintar: [], tirar: [], desenho: null, nome: null, frase: null }; let pedidos: Record<string, unknown>[] = [];
  const liga = (rota: string, r: (b: Record<string, unknown>) => unknown) => { pedidos = []; rotas["/api/eu"] = () => ({ status: 200, data: { user: null, ia: true } }); rotas[rota] = async (_u, _m, b) => { pedidos.push(b as Record<string, unknown>); return { status: 200, data: await r(b as Record<string, unknown>) }; }; };
  const da = () => [...document.querySelectorAll("[aria-label='Ideias da IA'] button")].map((b) => b.textContent), dito = () => document.querySelector("form p[role=status]")!.textContent;
  afterEach(() => { delete rotas["/api/ia/ideias"]; delete rotas["/api/ia/ajuste"]; });
  it("quem não tem nome vê primeiro as ideias das regras e depois as da IA, embaixo", async () => {
    let solta = () => {}, vez = 0; liga("/api/ia/ideias", () => new Promise((ok) => { solta = () => ok({ ideias: vez++ ? ["Colher Nova"] : ["Marmita da Praça", "Fogo Baixo"] }); }));
    local.set("answers", { about: "faço marmita fitness", purpose: "comida" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await toca("Ainda não tenho nome");
    expect(acha("Panela Cheia")).toBeTruthy(); expect(texto()).toContain("A IA está pensando"); expect(da()).toEqual([]); solta(); await ate(() => da().length); expect(da()).toEqual(["Marmita da Praça", "Fogo Baixo"]); expect(defeitos()).toEqual([]); foto("entrevista-ideias-ia");
    expect(pedidos[0]).toMatchObject({ tipo: "nome", uso: "comida", sobre: "faço marmita fitness" }); expect(pedidos[0].ja).toContain("Panela Cheia");
    for (let i = 0; i < 4; i++) await toca("Outras ideias"); expect(pedidos).toHaveLength(1); await ate(() => pedidos.length > 1); solta(); await ate(() => da().includes("Colher Nova")); expect(pedidos).toHaveLength(2); expect(pedidos[1].ja).toContain("Fogo Baixo"); await espera(520); await toca("Colher Nova"); await toca("Usar este nome"); expect(local.get("answers")!.name).toBe("Colher Nova");
  });
  it("digitar a palavra faz um pedido só, no fim", async () => {
    liga("/api/ia/ideias", () => ({ ideias: ["Ana Doces"] })); local.set("answers", { about: "doces", purpose: "comida" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await toca("Ainda não tenho nome"); await ate(() => da().length); pedidos = [];
    for (const p of ["a", "an", "ana", "ana "]) await digita(/^Quer pôr/, p); expect(pedidos).toHaveLength(0); await ate(() => pedidos.length, 3000); await espera(50); expect(pedidos).toHaveLength(1); expect(pedidos[0].palavra).toBe("ana");
  });
  it("a frase também ganha ideias, e a falha da IA não aparece", async () => {
    liga("/api/ia/ideias", () => ({ ideias: ["Comida com calma"] })); local.set("answers", { about: "faço marmita", purpose: "comida", name: "Lua" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await ate(() => da().length); expect(defeitos()).toEqual([]); foto("entrevista-frase-ia"); await digita(/^Frase/, "minha frase"); await toca("Comida com calma"); expect((acha(/^Frase/) as HTMLInputElement).value, "toque no instante em que ela aparece").toBe("minha frase"); await espera(520); await toca("Comida com calma"); await toca("Usar esta frase"); expect(local.get("answers")!.tagline).toBe("Comida com calma");
    await fechar(); history.replaceState(null, "", "/"); rotas["/api/ia/ideias"] = () => ({ status: 429, data: { error: "Muitas tentativas" } }); local.set("answers", { about: "faço marmita", purpose: "comida", name: "Lua" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await espera(80); expect(da()).toEqual([]); expect(texto()).not.toMatch(/pensando|tentativas/); expect(defeitos()).toEqual([]);
  });
  const abre = async () => { local.set("draft", { ...propose(brief, 1)[0], layout: "horizontal" }); await abrir(<Tela><Editor /></Tela>, "/editor"); await espera(20); };
  const pede = async (t: string) => { await digita(/^Ou escreva/, t); await toca("Mudar"); };
  it("pedido que as regras entendem não chama a IA; o que elas não entendem, chama", async () => {
    liga("/api/ia/ajuste", () => ({ ordem: { ...nada, mudancas: ["divertido"], desenho: "sun" } })); await abre(); const antes = local.get("draft")!;
    await pede("letra mais fina"); expect(pedidos).toHaveLength(0); await toca("Desfazer"); expect(local.get("draft")).toEqual(antes);
    await pede("parece coisa de banco"); await ate(() => dito()!.startsWith("Entendi assim")); expect(dito()).toBe("Entendi assim: troquei o símbolo, usei uma letra mais divertida. Não era isso? Toque em Desfazer."); expect(local.get("draft")!.mark).toMatchObject({ id: "sun" }); expect(defeitos()).toEqual([]); foto("editor-ia");
    expect(JSON.stringify(pedidos[0])).not.toContain("Doce Jasmim"); await toca("Desfazer"); expect(local.get("draft")).toEqual(antes);
  });
  it("mexer no logo enquanto a IA lê não perde o que foi feito, e pedir outra coisa cancela", async () => {
    let solta = () => {}; liga("/api/ia/ajuste", () => new Promise((ok) => { solta = () => ok({ ordem: { ...nada, desenho: "sun" } }); })); await abre(); await pede("cara de verão"); expect(dito()).toBe("Lendo o seu pedido…"); await toca("Lendo…"); expect(pedidos).toHaveLength(1);
    await toca("Outra letra"); const letra = local.get("draft")!.font; solta(); await ate(() => dito()!.startsWith("Entendi")); expect(local.get("draft")).toMatchObject({ font: letra, mark: { id: "sun" } });
    await pede("cara de inverno"); await toca("Símbolo maior"); const agora = local.get("draft"); solta(); await espera(40); expect(local.get("draft")).toEqual(agora); expect(dito()).toBe("Pronto: aumentei o símbolo."); expect(acha("Mudar")).toBeTruthy();
  });
  it("sem desenho pedido, ela põe o mais perto e diz; sem resposta, fica o aviso de sempre", async () => {
    liga("/api/ia/ajuste", () => ({ ordem: { ...nada, desenho: "leaf" } })); await abre(); await pede("coloca um caipora"); await ate(() => dito()!.includes("parecido")); expect(dito()).toBe("Não temos desenho de “caipora”. Pus um parecido. Não era isso? Toque em Desfazer.");
    await pede("coloca uma samambaia"); await ate(() => dito()!.includes("samambaia")); expect(dito(), "o parecido já estava lá").toBe("Não temos desenho de “samambaia”; procure um parecido em Símbolo.");
    rotas["/api/ia/ajuste"] = () => ({ status: 200, data: { ordem: null } }); await pede("blablabla"); await ate(() => dito()!.startsWith("Não deu para ler")); expect((acha(/^Ou escreva/) as HTMLInputElement).value).toBe("blablabla"); rotas["/api/ia/ajuste"] = () => ({ status: 200, data: { ordem: nada } }); await pede("qual a capital da França"); await ate(() => dito()!.startsWith("Não entendi")); expect(acha("Mudar")).toBeTruthy();
  });
  it("frase de conversa vai para a IA, mesmo com uma palavra que as regras conhecem; reclamação clara as regras resolvem", async () => {
    liga("/api/ia/ajuste", () => ({ ordem: { ...nada, mudancas: ["elegante"] } })); await abre(); const antes = local.get("draft")!;
    for (const t of ["quero que a minha avó consiga ler", "quero parecer mais caro", "quero vender mais", "tá ruim de ler", "parece cartaz de show", "parece quadrado demais", "com cara de natal", "não combina com criança"]) { pedidos = []; await pede(t); await ate(() => dito()!.startsWith("Entendi")); expect(pedidos, t).toHaveLength(1); expect(dito(), t).toBe("Entendi assim: usei uma letra mais elegante. Não era isso? Toque em Desfazer."); await toca("Desfazer"); }
    pedidos = []; for (const [t, d] of [["tá colorido demais", "suavizei as cores"], ["a letra tá muito fina", "usei uma letra mais pesada"], ["parece sério demais", "usei uma letra mais divertida"]]) { await pede(t); expect(dito(), t).toBe(`Pronto: ${d}.`); await toca("Desfazer"); } expect(pedidos).toHaveLength(0); expect(local.get("draft")).toEqual(antes);
    rotas["/api/ia/ajuste"] = () => ({ status: 200, data: { ordem: nada } }); await pede("ficou lindo, amei"); await ate(() => dito()!.startsWith("Que bom")); 
  });
  it("o que a pessoa escreve enquanto espera fica no campo, e desfazer cancela o pedido", async () => {
    let solta = () => {}; liga("/api/ia/ajuste", () => new Promise((ok) => { solta = () => ok({ ordem: { ...nada, desenho: "sun" } }); })); await abre(); await pede("cara de verão"); await digita(/^Ou escreva/, "e a letra bem grossa"); solta(); await ate(() => dito()!.startsWith("Entendi")); expect((acha(/^Ou escreva/) as HTMLInputElement).value).toBe("e a letra bem grossa");
    await toca("Outra letra"); expect(dito(), "o Desfazer agora é da letra").toBe(""); await pede("cara de inverno"); await toca("Desfazer"); const volta = local.get("draft"); solta(); await espera(40); expect(local.get("draft")).toEqual(volta); expect(acha("Refazer")).toBeTruthy(); expect(acha("Mudar")).toBeTruthy();
  });
  it("quem foi para outra aba também fica sabendo, e o nome que está sendo escrito não volta", async () => {
    let solta = () => {}; liga("/api/ia/ajuste", () => new Promise((ok) => { solta = () => ok({ ordem: { ...nada, desenho: "sun" } }); })); await abre(); await pede("cara de verão"); await toca("Nome"); await digita(/^Nome$/, ""); expect((acha(/^Nome$/, "input") as HTMLInputElement).id).toBe("e-n"); solta(); await ate(() => document.querySelector(".toast")?.textContent?.startsWith("Entendi")); expect((acha(/^Nome$/, "input") as HTMLInputElement).value).toBe(""); expect(local.get("draft")!.mark).toMatchObject({ id: "sun" });
  });
  it("sem resposta da IA, as regras fazem o que entenderam, no logo de agora", async () => {
    let solta = () => {}; liga("/api/ia/ajuste", () => new Promise((ok) => { solta = () => ok({ ordem: null }); })); await abre(); await pede("quero que a letra seja mais fina"); await toca("Outro símbolo"); const meio = local.get("draft")!; solta(); await ate(() => dito()!.startsWith("Entendi")); expect(dito()).toBe("Entendi assim: usei uma letra mais fina. Não era isso? Toque em Desfazer."); expect(local.get("draft")!.mark).toEqual(meio.mark); expect(local.get("draft")!.font).not.toBe(meio.font);
    await pede("quero que tenha uma flor"); solta(); await ate(() => local.get("draft")!.mark.type === "icon" && (local.get("draft")!.mark as { id: string }).id === "flower");
  });
  it("Baixar e o logo do começo cancelam o pedido, e o aviso da outra aba some na próxima mudança", async () => {
    let solta = () => {}; const sol = () => new Promise((ok) => { solta = () => ok({ ordem: { ...nada, desenho: "sun" } }); }); liga("/api/ia/ajuste", sol as never); await abre(); const antes = local.get("draft");
    await pede("cara de verão"); await toca(/^Baixar$/); solta(); await espera(40); expect(local.get("draft"), "o que se baixa é o que estava na tela").toEqual(antes); await toca("Fechar");
    await toca("Outra letra"); await pede("cara de verão"); await toca("Comparar com o do começo"); await toca(/^Voltar para este/); solta(); await espera(40); expect(local.get("draft")).toEqual(antes);
    await pede("cara de verão"); await toca("Nome"); solta(); await ate(() => document.querySelector(".toast")?.textContent?.startsWith("Entendi")); await toca("Desfazer"); expect(document.querySelector(".toast")?.textContent ?? "").toBe("");
  });
  it("não diz que fez o que não aparece", async () => { local.set("draft", { ...propose(brief, 1)[0], layout: "wordmark", mark: { type: "none" } }); await abrir(<Tela><Editor /></Tela>, "/editor"); await espera(60); const antes = local.get("draft"); await toca("Símbolo maior"); expect(dito()).toBe("Este logo não tem símbolo. Escolha um em Símbolo."); expect(local.get("draft")).toEqual(antes); });
  it("desligada, nada na tela fala dela", async () => { local.set("answers", { about: "x", purpose: "comida" }); await abrir(<Tela><Entrevista /></Tela>, "/entrevista"); await toca("Ainda não tenho nome"); await espera(40); expect(document.getElementById("conteudo")!.textContent).not.toMatch(/IA/); await fechar(); history.replaceState(null, "", "/"); await abre(); await pede("parece coisa de banco"); expect(dito()).toMatch(/^Não entendi/); });
});
describe("ajuda e devolução", () => {
  const compra = (id: string, brand: string, dias: number, resto: object = {}) => ({ id, package: "kit", brand, cents: 4990, status: "pago", created_at: Date.now() - dias * 864e5, paid_at: Date.now() - dias * 864e5, devolucao: null, ...resto });
  const conta = (pedidos: object[]) => { rotas["/api/conta"] = () => ({ status: 200, data: { email: "ana@teste.test", nome: "", pedidos, assinatura: null } }); };
  it("a ajuda mostra o contato só quando ele existe", async () => {
    delete process.env.CONTACT_EMAIL; await abrir(<Tela><Ajuda /></Tela>, "/ajuda"); expect(texto()).toContain("abre junto com as vendas"); expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
    process.env.CONTACT_EMAIL = "ajuda@teste.test"; try { await abrir(<Tela><Ajuda /></Tela>, "/ajuda"); expect(acha("Escrever e-mail").getAttribute("href")).toContain("mailto:ajuda@teste.test"); foto("ajuda-contato"); expect(defeitos()).toEqual([]); } finally { delete process.env.CONTACT_EMAIL; }
  });
  it("pede a devolução com uma confirmação, e dá para desistir de desistir", async () => {
    const pedidos: string[] = []; conta([compra("p1", "Doce Jasmim", 1), compra("p2", "Loja Velha", 20)]); rotas["/api/pedidos/"] = (u, m) => { pedidos.push(`${m} ${u.pathname}`); return { status: 200, data: { pedidoEm: Date.now() } }; };
    await abrir(<Tela><Conta /></Tela>, "/conta"); await ate(() => texto().includes("Mudou de ideia?")); foto("conta-compras"); expect(defeitos()).toEqual([]); expect(texto()).not.toContain("desistir do pacote Kit completo de “Loja Velha”");
    await toca(/^Pedir devolução do pacote Kit completo de “Doce Jasmim”/); expect(texto()).toMatch(/receber R\$\s49,90 de volta/); foto("conta-devolver"); expect(document.activeElement?.textContent).toBe("Ficar com o pacote"); expect(document.getElementById(document.activeElement!.getAttribute("aria-describedby")!)?.textContent).toMatch(/receber R\$\s49,90/); expect(defeitos()).toEqual([]);
    await toca("Ficar com o pacote"); expect(document.activeElement?.textContent).toBe("Pedir devolução"); expect(pedidos).toEqual([]);
    await toca(/^Pedir devolução do/); await toca("Sim, pedir devolução"); expect(pedidos).toEqual(["POST /api/pedidos/p1/devolver"]); await ate(() => document.activeElement?.id === "dev-p1"); expect(texto()).toContain("em até 5 dias"); foto("conta-devolucao-pedida"); expect(defeitos()).toEqual([]);
  });
  it("se o pedido falhar, diz por quê e deixa tentar de novo", async () => { conta([compra("p1", "Doce Jasmim", 1)]); rotas["/api/pedidos/"] = () => ({ status: 409, data: { error: "Peça primeiro a devolução dele." } }); await abrir(<Tela><Conta /></Tela>, "/conta"); await toca(/^Pedir devolução do/); await toca("Sim, pedir devolução"); await ate(() => texto().includes("Peça primeiro")); expect(acha("Sim, pedir devolução").getAttribute("aria-disabled")).toBeNull(); });
  it("compra devolvida não oferece devolver de novo", async () => { conta([compra("p1", "Doce Jasmim", 1, { status: "reembolsado", devolucao: Date.now() })]); await abrir(<Tela><Conta /></Tela>, "/conta"); expect(texto()).toContain("(devolvido)"); expect(texto()).not.toContain("Mudou de ideia?"); expect(texto()).not.toContain("A resposta chega"); });
});
describe("contagem de passos", () => {
  it("cada passo conta uma vez por visita, e quem pula um passo conta nele também", async () => {
    const foi: string[][] = []; rotas["/api/passo"] = (_, __, b) => { foi.push((b as { passos: string[] }).passos); return { status: 200, data: { ok: true } }; }; sessionStorage.clear();
    Object.defineProperty(navigator, "webdriver", { value: true, configurable: true }); sessionStorage.clear(); contarPasso("/"); await espera(20); expect(foi, "robô não conta").toEqual([]);
    Object.defineProperty(navigator, "webdriver", { value: false, configurable: true });
    const vai = (u: string) => { history.replaceState(null, "", u); contarPasso(location.pathname); };
    for (const u of ["/v/abc", "/", "/planos", "/propostas", "/criar", "/editor?p=1", "/editor", "/editor"]) vai(u);
    await espera(20); expect(foi).toEqual([["visita"], ["comecou", "opcoes"], ["editor"]]);
    sessionStorage.clear(); foi.length = 0; vai("/editor?p=1"); await espera(20); expect(foi).toEqual([["visita"]]);
  });
});
