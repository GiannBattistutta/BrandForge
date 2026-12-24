import { desenhosDe, svgDe } from "@/server/desenhos";
import { tipoDeLogo } from "@/lib/tipos";
import fs from "node:fs";
import path from "node:path";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { vi } from "vitest";

/** Um navegador de mentira com o app de verdade dentro: letras, símbolos e rotas reais, sem abrir servidor. */
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
export const nav = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => nav, usePathname: () => location.pathname, useSearchParams: () => new URLSearchParams(location.search) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

type Rota = (url: URL, method: string, body: unknown) => Promise<{ status: number; data: unknown }> | { status: number; data: unknown };
export const rotas: Record<string, Rota> = {};
const resposta = (status: number, buf: Buffer) => ({ ok: status < 400, status, headers: new Map(), json: async () => JSON.parse(buf.toString()), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), blob: async () => new Blob([new Uint8Array(buf)]) });
vi.stubGlobal("fetch", async (u: string, init: RequestInit = {}) => {
  const url = new URL(u, "http://localhost:3210"), m = init.method ?? "GET";
  if (url.pathname.startsWith("/api/")) {
    const k = Object.keys(rotas).sort((a, b) => b.length - a.length).find((x) => url.pathname.startsWith(x));
    const r = k ? await rotas[k](url, m, init.body ? JSON.parse(String(init.body)) : undefined) : { status: 404, data: { error: `sem rota de teste: ${url.pathname}` } };
    return resposta(r.status, Buffer.from(JSON.stringify(r.data)));
  }
  return resposta(200, fs.readFileSync(path.join(process.cwd(), "public", url.pathname)));
});

let raiz: Root | null = null;
export const espera = (ms = 0) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
export async function ate(f: () => unknown, max = 4000) { for (const t = Date.now(); Date.now() - t < max;) { if (f()) return; await espera(10); } throw new Error(`não aconteceu: ${f}`); }
/** `estado` é o que o histórico guardava quando a pessoa saiu: abrir com ele é o voltar do celular. */
export async function abrir(el: ReactElement, endereco = "/", estado: unknown = null) {
  await fechar();
  history.replaceState(estado, "", endereco);
  document.body.innerHTML = '<main id="conteudo" tabindex="-1"></main>';
  raiz = createRoot(document.getElementById("conteudo")!);
  await act(async () => raiz!.render(el));
  await ate(() => !document.querySelector(".logo.vazio, [aria-busy=true]"));
}
export async function fechar() { if (raiz) await act(async () => raiz!.unmount()); raiz = null; }
/** Acha pelo nome que o leitor de tela diria. */
export function acha(nome: string | RegExp, sel = "button, a, summary, input, textarea, select, [role=tab]"): HTMLElement {
  const diz = (e: Element) => (e.getAttribute("aria-label") || (e.id && document.querySelector(`label[for="${e.id}"]`)?.textContent) || e.textContent || "").trim();
  const xs = [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => e.getAttribute("aria-hidden") !== "true"), ok = (t: string) => (typeof nome === "string" ? t === nome : nome.test(t));
  const r = xs.find((e) => ok(diz(e)));
  if (!r) throw new Error(`não achei ${nome}. Tem: ${xs.map(diz).join(" | ").slice(0, 900)}`);
  return r;
}
export const toca = async (nome: string | RegExp | HTMLElement) => { const e = nome instanceof HTMLElement ? nome : acha(nome); await act(async () => { e.focus(); e.click(); }); await espera(30); };
export async function digita(nome: string | RegExp, valor: string) {
  const e = acha(nome, "input, textarea") as HTMLInputElement, proto = Object.getPrototypeOf(e);
  await act(async () => { e.focus(); Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(e, valor); e.dispatchEvent(new Event("input", { bubbles: true })); });
  await espera(20);
}
export const tecla = async (key: string, alvo: Element = document.activeElement!) => { await act(async () => { alvo.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); }); };
export const texto = () => document.body.textContent ?? "";
/** Com FOTO=1 guarda a tela montada em qa/out/telas, para abrir e olhar. */
export function foto(nome: string) {
  if (!process.env.FOTO) return;
  const pasta = path.join(process.cwd(), "qa/out/telas"), css = fs.readFileSync("src/app/globals.css", "utf8").replace(/url\((\/fonts\/[^)]+)\)/g, (_, u) => `url(data:font/woff2;base64,${fs.readFileSync(path.join("public", u)).toString("base64")})`);
  fs.mkdirSync(pasta, { recursive: true });
  const tela = location.pathname === "/editor" ? "editor" : "", d = document.querySelector("dialog");
  // Fora do navegador não há camada de cima: o diálogo aberto é desenhado no lugar.
  const noArquivo = (_: string, t: string, n: string) => `src="data:image/svg+xml;base64,${Buffer.from(svgDe(desenhosDe(tipoDeLogo(t)!).find((x) => x.nome === n)!)).toString("base64")}"`;
  const corpo = document.body.innerHTML.replace(/src="\/logo-para\/([^/]+)\/desenho\/([^"]+)\.svg\?v=\d+"/g, noArquivo).replace(/<dialog[^>]*>/, d ? '<dialog open style="position:fixed;inset:0;z-index:99;box-shadow:0 0 0 100vmax rgb(8 36 27/.6)">' : "$&");
  fs.writeFileSync(path.join(pasta, `${nome}.html`), `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${nome}</title><style>${css}</style><body data-tela="${tela}">${corpo}</body></html>`);
}
/** Regras que valem em qualquer tela. Devolve o que está errado, em palavras. */
export function defeitos(): string[] {
  const out: string[] = [], vistos = new Set<string>();
  for (const e of document.querySelectorAll("[id]")) { if (vistos.has(e.id)) out.push(`id repetido: ${e.id}`); vistos.add(e.id); }
  for (const e of document.querySelectorAll("button, a")) if (e.getAttribute("aria-hidden") !== "true" && !(e.getAttribute("aria-label") ?? e.textContent)?.trim()) out.push(`botão sem nome: ${e.outerHTML.slice(0, 120)}`);
  for (const e of document.querySelectorAll("input, textarea, select")) if (!e.getAttribute("aria-label") && !e.closest("label") && !document.querySelector(`label[for="${e.id}"]`)) out.push(`campo sem rótulo: ${e.id}`);
  for (const e of document.querySelectorAll("[aria-describedby], [aria-labelledby], [aria-controls]")) for (const a of ["aria-describedby", "aria-labelledby", "aria-controls"]) for (const id of (e.getAttribute(a) ?? "").split(" ").filter(Boolean)) if (!document.getElementById(id)) out.push(`${a} aponta para nada: ${id}`);
  const h1 = document.querySelectorAll("h1").length; if (h1 !== 1) out.push(`${h1} títulos principais`);
  const fortes = [...document.querySelectorAll(".bt.forte")].filter((e) => !e.closest("dialog")).length; if (fortes > 1) out.push(`${fortes} botões escuros`);
  if (/undefined|NaN|\[object/.test(texto())) out.push("texto técnico na tela");
  let nivel = 0;
  for (const e of document.querySelectorAll("h1, h2, h3")) { const n = Number(e.tagName[1]); if (nivel && n > nivel + 1) out.push(`pulou título: ${e.textContent}`); nivel = n; }
  return out;
}
