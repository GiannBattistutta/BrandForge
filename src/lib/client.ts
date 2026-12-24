"use client";
import { useEffect, useState } from "react";
import type { Kit } from "@/engine/kit";
import type { LogoSpec } from "@/engine/types";
import type { Brief } from "@/engine/propose";
import type { Answers } from "@/engine/interview";

const kit: Kit = { fonts: new Map(), icons: {} };
const loading = new Map<string, Promise<void>>();
const once = (k: string, f: () => Promise<void>) => {
  let p = loading.get(k);
  if (!p) { p = f().catch((e) => { loading.delete(k); throw e; }); loading.set(k, p); }
  return p;
};
const get = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r; };
/** O número muda quando entram desenhos novos: senão quem já visitou fica com a lista antiga guardada. */
export const loadIcons = () => once("icons", async () => { kit.icons = await (await get("/kit/icons.json?v=4")).json(); });
export const loadFont = (id: string) => once(id, async () => {
  const [{ parseFont }, r] = await Promise.all([import("@/engine/kit"), get(`/fonts/${id}.woff`)]);
  kit.fonts.set(id, parseFont(await r.arrayBuffer()));
});
/** O kit, se estas letras já chegaram. Para quem precisa dele fora de uma tela. */
export const kitCom = (fonts: string[]) => (Object.keys(kit.icons).length > 0 && fonts.every((f) => kit.fonts.has(f)) ? kit : null);
/** Carrega só as letras pedidas. Devolve o kit quando tudo está pronto. */
export function useKit(fonts: string[]): Kit | null {
  const key = [...new Set(fonts)].sort().join(), ready = () => !!kitCom(key.split(",").filter(Boolean));
  const [, tick] = useState(0);
  useEffect(() => {
    if (ready()) { tick((n) => n + 1); return; }
    let on = true, n = 0, t: ReturnType<typeof setTimeout> | undefined;
    // Rede de celular falha: tenta de novo, cada vez com mais calma, e na hora em que a internet volta.
    const carregar = () => {
      clearTimeout(t);
      Promise.all([loadIcons(), ...key.split(",").filter(Boolean).map(loadFont)]).then(() => on && tick((x) => x + 1)).catch(() => { if (on) t = setTimeout(carregar, Math.min(30_000, 2000 * 2 ** n++)); });
    };
    carregar();
    addEventListener("online", carregar);
    return () => { on = false; clearTimeout(t); removeEventListener("online", carregar); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return ready() ? kit : null;
}

/** Rascunho no aparelho: dá para criar tudo sem conta. */
type Store = { brief: Brief; answers: Answers; draft: LogoSpec; favs: LogoSpec[]; round: number;
  /** Como o logo do editor veio das opções. Se `draft` for diferente, a pessoa já mexeu nele. */
  base: LogoSpec;
  /** Mudanças em logos da conta que o servidor ainda não confirmou, uma por logo. */
  pendentes: Record<string, LogoSpec>;
  /** Votações abertas neste aparelho, para voltar a elas sem procurar o link. */
  abertas: { id: string; nome: string; logos: LogoSpec[]; ate: number; /** Votos que quem criou já viu. */ vistos?: number }[];
  /** Votação: quem sou eu como eleitor, em que votei, e a chave das que eu abri. */
  eleitor: string; votos: Record<string, number>; votacoes: Record<string, string> };
/** Com o armazenamento bloqueado ou cheio, o app segue pela memória até a página fechar. */
const mem = new Map<string, string>();
export const local = {
  get<K extends keyof Store>(k: K): Store[K] | null { try { return JSON.parse(mem.get(k) ?? localStorage.getItem(`bf.${k}`) ?? "null"); } catch { return null; } },
  set<K extends keyof Store>(k: K, v: Store[K] | null) {
    try { if (v === null) localStorage.removeItem(`bf.${k}`); else localStorage.setItem(`bf.${k}`, JSON.stringify(v)); mem.delete(k); } catch { mem.set(k, JSON.stringify(v)); }
  },
};
const emOrdem = (_: string, v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
/** Mesma receita, mesmo que os campos estejam em outra ordem. */
export const mesmo = (a: LogoSpec, b: LogoSpec) => JSON.stringify(a, emOrdem) === JSON.stringify(b, emOrdem);
/** Põe uma opção no editor e devolve o endereço. O logo que a pessoa já tinha ajustado vai para os guardados: trocar nunca apaga trabalho. */
export function abrirNoEditor(s: LogoSpec): string {
  const era = local.get("draft"), base = local.get("base"), favs = local.get("favs") ?? [];
  const guarda = !!era && !mesmo(era, s) && !(base && mesmo(era, base)) && !favs.some((f) => mesmo(f, era));
  if (guarda) local.set("favs", [...favs, era]);
  local.set("draft", s); local.set("base", s);
  return guarda ? "/editor?guardei=1" : "/editor";
}
export class ApiError extends Error { constructor(public status: number, m: string, public data: Record<string, unknown>) { super(m); } }
export async function api<T = { ok: true }>(url: string, method = "GET", data?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method, headers: data ? { "content-type": "application/json" } : undefined, body: data ? JSON.stringify(data) : undefined }); }
  catch { throw new ApiError(0, "Sem conexão. Confira a internet e tente de novo.", {}); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, j.error ?? "Não deu certo. Tente de novo.", j);
  return j;
}
const PASSOS = ["visita", "comecou", "opcoes", "editor"] as const;
/** Conta até onde a visita chegou, uma vez por passo. Vai só o nome do passo: ver CAMINHO em src/server/avisos.ts. */
export function contarPasso(path: string) {
  // Quem só abre um link de votação não está fazendo logo, e robô não é gente.
  if (path.startsWith("/v/") || navigator.webdriver) return;
  // Abrir um logo já salvo na conta (`?p=`) é voltar, não é um logo novo chegando ao editor.
  const ate = path === "/criar" || path === "/entrevista" ? 1 : path === "/propostas" ? 2 : path === "/editor" && !new URLSearchParams(location.search).has("p") ? 3 : 0;
  let foi = -1;
  try { foi = Number(sessionStorage.getItem("bf.passo") ?? -1); if (ate <= foi) return; sessionStorage.setItem("bf.passo", String(ate)); } catch { return; } // Sem onde marcar, contaria a mesma visita muitas vezes.
  // Quem começa pelo início cai direto nas opções: os passos pulados contam junto.
  fetch("/api/passo", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ passos: PASSOS.slice(foi + 1, ate + 1) }) }).catch(() => {});
}
export type Me = { email: string; name: string; pro: boolean } | null;
type Eu = { user: Me; /** A IA está ligada: só então a tela fala dela. */ ia?: boolean };
let eu: Promise<Eu> | null = null;
export const forgetMe = () => { eu = null; };
const quem = () => (eu ??= api<Eu>("/api/eu").catch((): Eu => { eu = null; return { user: null }; }));
export function useIA() {
  const [ia, set] = useState(false);
  useEffect(() => { void quem().then((r) => set(!!r.ia)); }, []);
  return ia;
}
export function useMe(): Me | undefined {
  const [u, set] = useState<Me | undefined>();
  useEffect(() => { void quem().then((r) => set(r.user)); }, []);
  return u;
}
export const pendente = {
  de: (id: string) => local.get("pendentes")?.[id],
  poe: (id: string, s: LogoSpec) => local.set("pendentes", { ...local.get("pendentes"), [id]: s }),
  /** Só tira o que o servidor recebeu: uma mudança mais nova continua guardada. */
  tira(id: string, s: LogoSpec) { const { [id]: era, ...resto } = local.get("pendentes") ?? {}; if (era && mesmo(era, s)) local.set("pendentes", Object.keys(resto).length ? resto : null); },
};
/** Uma fila por logo, que vale mesmo trocando de tela: a gravação antiga nunca chega depois da nova. */
const filas = new Map<string, Promise<unknown>>();
export const filaLivre = (id: string) => (filas.get(id) ?? Promise.resolve()).catch(() => {});
export function gravar<T>(id: string, s: LogoSpec) {
  const job = filaLivre(id).then(() => api<T>(`/api/projetos/${id}`, "PUT", s));
  filas.set(id, job);
  return { job, ultima: () => filas.get(id) === job };
}
export async function download(url: string, name: string, init?: RequestInit): Promise<"baixado" | "compartilhado" | "cancelado"> {
  const semRede = () => { throw new ApiError(0, "Sem conexão. Confira a internet e tente de novo.", {}); };
  const r = await fetch(url, init).catch(semRede);
  if (!r.ok) throw new ApiError(r.status, (await r.json().catch(() => ({}))).error ?? "Não deu para baixar. Tente de novo.", {});
  const blob = await r.blob().catch(semRede), real = r.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? name;
  const file = new File([blob], real, { type: blob.type });
  // No celular, abre "Salvar imagem / Compartilhar" em vez de esconder o arquivo numa pasta.
  if (matchMedia("(pointer: coarse)").matches && blob.type.startsWith("image/") && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "compartilhado"; } catch (e) { if ((e as Error).name === "AbortError") return "cancelado"; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = real; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return "baixado";
}
