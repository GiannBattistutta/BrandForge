import { hexToOklch, isDark } from "./color";
import tags from "./icon-tags.json";
import { plain } from "./search";
import { initials } from "./marks";
import { HUES } from "./purposes";
import { FONTS, type GEOS, type Layout, type LogoSpec } from "./types";

export const FORMATOS: Record<Layout, string> = { horizontal: "Símbolo ao lado", stacked: "Símbolo em cima", wordmark: "Só o nome", badge: "Selo redondo", block: "Placa" };
export const FORMAS: Record<(typeof GEOS)[number], string> = { petalas: "Pétalas", orbitas: "Órbitas", ondas: "Ondas", raios: "Raios", picos: "Montanhas", tijolos: "Mosaico", elos: "Elos", alvo: "Alvo", folhas: "Folhas", pontos: "Pontos", dobra: "Dobra", cubo: "Cubo" };
/** Duas palavras separam "bola futebol" de "bola basquete". */
export const nomeIcone = (id: string) => {
  const ts = (tags as Record<string, string>)[id]?.split(" "); if (!ts) return "desenho";
  // Os desenhos da casa têm o nome em português no próprio id: "maquina-de-costura" vira "máquina de costura".
  const nome = id.split("-").map((p) => (p === "de" ? p : ts.find((t) => plain(t) === p)));
  return id === "cachorro-quente" || id === "beija-flor" ? id : nome.every(Boolean) ? nome.join(" ") : ts.slice(0, 2).join(" ");
};
export function nomeCor(hex: string) {
  const { l, c, h } = hexToOklch(hex);
  if (c < 0.03) return l > 0.9 ? "branco" : l < 0.4 ? "preto" : "cinza";
  const gap = (x: number) => Math.min(Math.abs(x - h), 360 - Math.abs(x - h));
  const perto = HUES.filter((x) => x.c > 0.1).reduce((a, b) => (gap(b.h) < gap(a.h) ? b : a));
  return (perto.id === "laranja" && c < 0.11 ? "marrom" : perto.label).toLocaleLowerCase("pt-BR");
}
/** O logo em uma frase, para quem ouve a tela em vez de ver. */
export function descreve(s: LogoSpec) {
  const semMarca = s.mark.type === "none" || s.layout === "wordmark";
  const marca = semMarca ? "sem símbolo" : s.mark.type === "icon" ? `símbolo ${nomeIcone(s.mark.id)}` : s.mark.type === "geo" ? `forma ${FORMAS[s.mark.kind].toLocaleLowerCase("pt-BR")}` : `iniciais ${s.mark.type === "monogram" && s.mark.text ? s.mark.text : initials(s.name)}`;
  return `${marca}, ${nomeCor(s.colors.primary)} em fundo ${isDark(s.colors.bg) ? "escuro" : "claro"}, letra ${FONTS.find((f) => f.id === s.font)?.label ?? ""}, ${FORMATOS[s.layout].toLocaleLowerCase("pt-BR")}`;
}
