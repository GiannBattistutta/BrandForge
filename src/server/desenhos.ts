import "server-only";
import { APPS, renderApp } from "@/engine/apps";
import { descreve } from "@/engine/descreve";
import { toSvg, type Scene } from "@/engine/geom";
import { renderLogo } from "@/engine/logo";
import { hash } from "@/engine/propose";
import { serverKit } from "@/engine/server-kit";
import type { LogoSpec } from "@/engine/types";
import { exemplosDe, TIPOS, type Tipo } from "@/lib/tipos";

/** Os desenhos das páginas por tipo saem como imagem: embutidos, a lista pesava 300 KB e baixava tudo antes de aparecer. */
type Desenho = { nome: string; src: string; fala: string; bg: string; cena: () => Scene };
/** O endereço muda quando a receita muda: sem isso, o desenho guardado no aparelho cairia sobre a cor de fundo nova. */
const endereco = (t: Tipo, nome: string, s: LogoSpec) => `/logo-para/${t.slug}/desenho/${nome}.svg?v=${hash(JSON.stringify(s))}`;
const deLogo = (t: Tipo, nome: string, s: LogoSpec): Desenho => ({ nome, src: endereco(t, nome, s), fala: `Logo de exemplo: ${s.name}, ${descreve(s)}`, bg: s.colors.bg, cena: () => renderLogo(s, serverKit(), { pad: 0 }) });

/** Na lista, o desenho ajuda a achar o tipo mais rápido do que as iniciais. */
export function daLista(t: Tipo): Desenho {
  const xs = exemplosDe(t, 0, 12), ys = xs.filter((s) => s.mark.type === "icon" && s.layout !== "block"), i = TIPOS.indexOf(t);
  return deLogo(t, "lista", ys[i % Math.min(3, ys.length)] ?? xs[0]);
}
export const osExemplos = (t: Tipo): Desenho[] => exemplosDe(t, 0, 4).map((s, i) => deLogo(t, `exemplo-${i + 1}`, s));
export function naPratica(t: Tipo): (Desenho & { titulo: string })[] {
  const [s] = exemplosDe(t, 1, 1);
  return t.usos.map((k) => ({ nome: k, src: endereco(t, k, s), titulo: APPS[k].label, fala: `${APPS[k].label} com o logo ${s.name}`, bg: k === "adesivo" || k === "etiqueta" ? "#cfd8de" : "#dfe9ef", cena: () => renderApp(k, s, serverKit(), true) }));
}
export const desenhosDe = (t: Tipo): Desenho[] => [daLista(t), ...osExemplos(t), ...naPratica(t)];
export const svgDe = (d: Desenho) => toSvg(d.cena());
