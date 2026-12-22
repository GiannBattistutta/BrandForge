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
export const loadIcons = () => once("icons", async () => { kit.icons = await (await get("/kit/icons.json")).json(); });
export const loadFont = (id: string) => once(id, async () => {
  const [{ parseFont }, r] = await Promise.all([import("@/engine/kit"), get(`/fonts/${id}.woff`)]);
  kit.fonts.set(id, parseFont(await r.arrayBuffer()));
});
/** Carrega só as letras pedidas. Devolve o kit quando tudo está pronto. */
export function useKit(fonts: string[]): Kit | null {
  const key = [...new Set(fonts)].sort().join(), ready = () => Object.keys(kit.icons).length > 0 && key.split(",").every((f) => !f || kit.fonts.has(f));
  const [, tick] = useState(0);
  useEffect(() => {
    if (ready()) { tick((n) => n + 1); return; }
    let on = true;
    Promise.all([loadIcons(), ...key.split(",").filter(Boolean).map(loadFont)]).then(() => on && tick((n) => n + 1)).catch(() => on && setTimeout(() => tick((n) => n + 1), 2000));
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return ready() ? kit : null;
}

/** Rascunho no aparelho: dá para criar tudo sem conta. */
type Store = { brief: Brief; answers: Answers; draft: LogoSpec; favs: LogoSpec[]; round: number };
export const local = {
  get<K extends keyof Store>(k: K): Store[K] | null { try { return JSON.parse(localStorage.getItem(`bf.${k}`) ?? "null"); } catch { return null; } },
  set<K extends keyof Store>(k: K, v: Store[K] | null) { try { if (v === null) localStorage.removeItem(`bf.${k}`); else localStorage.setItem(`bf.${k}`, JSON.stringify(v)); } catch { /* navegação privada: segue sem salvar */ } },
};
export class ApiError extends Error { constructor(public status: number, m: string, public data: Record<string, unknown>) { super(m); } }
export async function api<T = { ok: true }>(url: string, method = "GET", data?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method, headers: data ? { "content-type": "application/json" } : undefined, body: data ? JSON.stringify(data) : undefined }); }
  catch { throw new ApiError(0, "Sem conexão. Confira a internet e tente de novo.", {}); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, j.error ?? "Não deu certo. Tente de novo.", j);
  return j;
}
export type Me = { email: string; name: string; pro: boolean } | null;
let me: Promise<Me> | null = null;
export const forgetMe = () => { me = null; };
export function useMe(): Me | undefined {
  const [u, set] = useState<Me | undefined>();
  useEffect(() => { (me ??= api<{ user: Me }>("/api/eu").then((r) => r.user).catch(() => { me = null; return null; })).then(set); }, []);
  return u;
}
export async function download(url: string, name: string, init?: RequestInit) {
  const r = await fetch(url, init);
  if (!r.ok) throw new ApiError(r.status, (await r.json().catch(() => ({}))).error ?? "Não deu para baixar. Tente de novo.", {});
  const blob = await r.blob(), real = r.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? name;
  const file = new File([blob], real, { type: blob.type });
  // No celular, abre "Salvar imagem / Compartilhar" em vez de esconder o arquivo numa pasta.
  if (matchMedia("(pointer: coarse)").matches && blob.type.startsWith("image/") && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = real; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
