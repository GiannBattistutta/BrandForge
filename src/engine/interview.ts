import { plain, matchIcons, noSentido } from "./search";
import { emptyBrief, type Brief } from "./propose";
import { HUES, PURPOSES, purpose, STYLES } from "./purposes";
import { nicheOf } from "./niches";
import { STYLE_IDS, type StyleId } from "./types";

/** A entrevista é uma máquina de estados: o estado são as respostas, e a próxima pergunta é a primeira
 *  relevante ainda sem resposta. Assim, o que a pessoa já contou no texto livre não é perguntado de novo. */
export type Duel = { a: StyleId; b: StyleId; pick: "a" | "b" | "ambas" | "nenhuma" };
export type Answers = {
  about?: string; purpose?: string; name?: string; tagline?: string; feel?: string[];
  duels?: Duel[]; bother?: string; tie?: StyleId | "tanto-faz"; symbol?: NonNullable<Brief["symbol"]>; colors?: string[]; icons?: string[];
};
export const FEELS: { id: string; label: string; w: Partial<Record<StyleId, number>> }[] = [
  { id: "confianca", label: "Confiança", w: { classico: 2, limpo: 1 } },
  { id: "alegria", label: "Alegria", w: { divertido: 2 } },
  { id: "carinho", label: "Carinho, feito à mão", w: { artesanal: 2, divertido: 0.5 } },
  { id: "forca", label: "Força, energia", w: { marcante: 2 } },
  { id: "sofisticacao", label: "Sofisticação", w: { elegante: 2, classico: 0.5 } },
  { id: "novidade", label: "Novidade, tecnologia", w: { tech: 2, limpo: 1 } },
  { id: "calma", label: "Calma, simplicidade", w: { limpo: 2, elegante: 0.5 } },
];
export const BOTHERS: { id: string; label: string; w: Partial<Record<StyleId, number>> }[] = [
  { id: "serio", label: "Sério demais", w: { divertido: 2, artesanal: 1.5, classico: -2, elegante: -1 } },
  { id: "infantil", label: "Infantil demais", w: { divertido: -3, elegante: 1.5, classico: 1, limpo: 1 } },
  { id: "pesado", label: "Pesado demais", w: { marcante: -3, elegante: 1.5, limpo: 1.5 } },
  { id: "simples", label: "Simples demais", w: { limpo: -2, elegante: -1, artesanal: 1.5, marcante: 1.5 } },
];
export const DUELS = 3;

export function styleScores(a: Answers): Record<StyleId, number> {
  const s = Object.fromEntries(STYLE_IDS.map((x) => [x, 0])) as Record<StyleId, number>;
  const add = (w: Partial<Record<StyleId, number>>) => { for (const [k, v] of Object.entries(w)) s[k as StyleId] += v; };
  if (a.purpose) purpose(a.purpose).styles.forEach((x, i) => (s[x] += 1 - i * 0.25));
  for (const f of a.feel ?? []) add(FEELS.find((x) => x.id === f)?.w ?? {});
  for (const d of a.duels ?? []) {
    if (d.pick === "a" || d.pick === "ambas") s[d.a] += d.pick === "a" ? 2 : 1;
    if (d.pick === "b" || d.pick === "ambas") s[d.b] += d.pick === "b" ? 2 : 1;
    if (d.pick === "a") s[d.b] -= 0.5;
    if (d.pick === "b") s[d.a] -= 0.5;
    if (d.pick === "nenhuma") { s[d.a] -= 1.5; s[d.b] -= 1.5; }
  }
  add(BOTHERS.find((x) => x.id === a.bother)?.w ?? {});
  if (a.tie && a.tie !== "tanto-faz") s[a.tie] += 1.5;
  return s;
}
export const ranked = (a: Answers) => {
  const s = styleScores(a);
  return [...STYLE_IDS].sort((x, y) => s[y] - s[x]);
};
/** Próximo par: o favorito do momento contra o melhor estilo que ainda não apareceu. A posição alterna. */
export function nextDuel(a: Answers): [StyleId, StyleId] {
  const seen = new Set((a.duels ?? []).flatMap((d) => [d.a, d.b]));
  const order = ranked(a);
  const top = order[0], rival = order.find((x) => x !== top && !seen.has(x)) ?? order[1];
  return (a.duels?.length ?? 0) % 2 ? [rival, top] : [top, rival];
}
export type QuestionId = "about" | "purpose" | "name" | "tagline" | "feel" | "duel" | "bother" | "tie" | "symbol" | "colors";
const rejectedTwice = (a: Answers) => (a.duels ?? []).filter((d) => d.pick === "nenhuma").length >= 2;
const tied = (a: Answers) => { const s = styleScores(a), [x, y] = ranked(a); return s[x] - s[y] < 0.5; };
export const QUESTIONS: { id: QuestionId; when?: (a: Answers) => boolean; done: (a: Answers) => boolean }[] = [
  { id: "about", done: (a) => a.about !== undefined },
  { id: "purpose", done: (a) => !!a.purpose },
  { id: "name", done: (a) => !!a.name },
  { id: "tagline", done: (a) => a.tagline !== undefined },
  { id: "feel", done: (a) => a.feel !== undefined },
  { id: "duel", done: (a) => (a.duels?.length ?? 0) >= DUELS || (rejectedTwice(a) && !a.bother) },
  { id: "bother", when: rejectedTwice, done: (a) => a.bother !== undefined },
  { id: "tie", when: (a) => (a.duels?.length ?? 0) >= DUELS && (a.tie !== undefined || tied(a)), done: (a) => a.tie !== undefined },
  { id: "symbol", done: (a) => a.symbol !== undefined },
  { id: "colors", done: (a) => a.colors !== undefined },
];
export function nextQuestion(a: Answers): QuestionId | null {
  // Depois de dizer o que incomoda, as comparações que faltam voltam com outra direção.
  if (a.bother && (a.duels?.length ?? 0) < DUELS) return "duel";
  return QUESTIONS.find((q) => (!q.when || q.when(a)) && !q.done(a))?.id ?? null;
}
/** Total de telas do caminho comum, para dizer quantas faltam. */
export const STEPS = QUESTIONS.filter((q) => !["bother", "tie", "duel"].includes(q.id)).length + DUELS;
export const progress = (a: Answers) => {
  const base = QUESTIONS.filter((q) => !["bother", "tie", "duel"].includes(q.id));
  const n = base.filter((q) => q.done(a)).length + Math.min(DUELS, a.duels?.length ?? 0);
  return n / (base.length + DUELS);
};
export function toBrief(a: Answers): Brief {
  const s = styleScores(a), order = ranked(a);
  const styles = order.filter((x, i) => i === 0 || (i < 3 && s[x] > 0 && s[x] >= s[order[0]] - 1.6));
  return { ...emptyBrief(), about: a.about, name: a.name ?? "", tagline: a.tagline ?? "", purpose: a.purpose ?? "loja", styles, colors: a.colors ?? [], icons: a.icons ?? [], symbol: a.symbol };
}
export function explain(a: Answers): string {
  const [x, y] = toBrief(a).styles;
  const feel = (a.feel ?? []).map((f) => FEELS.find((q) => q.id === f)?.label.toLocaleLowerCase("pt-BR")).filter(Boolean).join(" e ");
  return `Você gostou de um jeito ${STYLES[x].label.toLocaleLowerCase("pt-BR")}${y ? `, um pouco ${STYLES[y].label.toLocaleLowerCase("pt-BR")}` : ""}${feel ? `, que passe ${feel}` : ""}.`;
}

const STYLE_WORDS: Record<StyleId, string[]> = {
  limpo: ["simples", "moderno", "limpo", "minimalista", "clean", "discreto"],
  classico: ["classico", "tradicional", "serio", "antigo", "vintage", "retro"],
  elegante: ["elegante", "delicado", "fino", "sofisticado", "chique", "luxo", "feminino"],
  divertido: ["divertido", "alegre", "colorido", "infantil", "fofo", "engracado"],
  marcante: ["forte", "marcante", "impacto", "pesado", "ousado", "agressivo", "bruto"],
  artesanal: ["artesanal", "caseiro", "rustico", "feito a mao", "natural"],
  tech: ["tecnologico", "futurista", "digital", "gamer", "neon"],
};
const STYLE_FEEL: Record<StyleId, string> = { limpo: "calma", classico: "confianca", elegante: "sofisticacao", divertido: "alegria", marcante: "forca", artesanal: "carinho", tech: "novidade" };

/** Entende o texto livre por palavras-chave. Usado quando a IA não está configurada ou falha. */
export function understand(text: string): Answers {
  const t = ` ${plain(text)} `, out: Answers = { about: text };
  const has = (w: string) => { const p = plain(w); return p.length <= 4 ? new RegExp(`[^a-z]${p.trim()}s?[^a-z]`).test(t) : t.includes(p); };
  const hits = PURPOSES.map((p) => [p.id, p.words.filter(has).length] as const)
    // "Loja" e "vendo" aparecem em quase todo negócio: só valem se nada mais específico aparecer.
    .sort((a, b) => Number(a[0] === "loja") * Number(b[1] > 0) - Number(b[0] === "loja") * Number(a[1] > 0) || b[1] - a[1]);
  const niche = nicheOf(text);
  if (niche) out.purpose = niche.purpose;
  else if (hits[0][1] > 0) out.purpose = hits[0][0];
  const m = text.match(/(?:chamad[oa]s?|(?:se )?chamar(?: de)?|se chama|chama-se|(?<=^|[,.;:]\s*|\be |\bque )chama|nome (?:é|e|do [a-zà-ú]+ é|vai ser|será)|com o nome(?: de)?)\s*:?\s*["“']?([^"”'.,;\n]{2,40})/i) ?? text.match(/["“]([^"”]{2,40})["”]/);
  if (m) {
    const name = m[1].replace(/\s+(?:e\s+(?:quero|eu|vendo|gosto)|quero|que|para|pra|com|vendo|em|no|na)\s.*$/i, "").trim();
    if (name) out.name = name;
  }
  const colors = HUES.filter((h) => new RegExp(`[^a-z]${plain(h.label).slice(0, -1)}(?:o|a|os|as|e|es|l|is|m|ns)[^a-z]`).test(t)).map((h) => h.id);
  if (colors.length) out.colors = colors.slice(0, 3);
  const feel = STYLE_IDS.filter((s) => STYLE_WORDS[s].some(has)).map((s) => STYLE_FEEL[s]);
  if (feel.length) out.feel = feel.slice(0, 2);
  if (/so (?:o|com o)? ?(?:nome|letras)|sem (?:simbolo|desenho|icone)/.test(t)) out.symbol = "nome";
  const clear = noSentido(text, out.purpose);
  const icons = [...new Set([...matchIcons(clear, 3), ...(niche?.icons ?? matchIcons(clear, 5))])].slice(0, 5);
  if (icons.length) out.icons = icons;
  return out;
}
const NAME_PARTS: Record<string, [string[], string[]]> = {
  comida: [["Dona", "Seu", "Cantinho da", "Sabor de", "Forno da"], ["Pitanga", "Jasmim", "Aurora", "Benta", "Vila"]],
  beleza: [["Ateliê", "Studio", "Espaço", "Casa"], ["Marfim", "Lume", "Íris", "Flora", "Alma"]],
  app: [["Nu", "Lu", "Kiva", "Tri", "Olá"], ["vio", "mia", "lab", "zo", "hub"]],
  canal: [["Papo de", "Canal do", "Sem", "Modo"], ["Esquina", "Quintal", "Pausa", "Turbo", "Filtro"]],
  time: [["Real", "União", "Atlético", "Leões do"], ["Vila", "Serra", "Bairro", "Norte", "Porto"]],
  pet: [["Patas", "Amigo", "Focinho", "Mundo"], ["& Cia", "Fiel", "Feliz", "Pet", "Caramelo"]],
};
export function nameIdeas(purposeId: string, round = 0): string[] {
  const [a, b] = NAME_PARTS[purposeId] ?? [["Casa", "Vila", "Ponto", "Oficina", "Grupo"], ["Aurora", "Jacarandá", "Farol", "Ipê", "Horizonte"]];
  return [0, 1, 2].map((i) => `${a[(i + round) % a.length]}${purposeId === "app" ? "" : " "}${b[(i * 2 + round) % b.length]}`);
}
/** Frases sugeridas: as do nicho, quando o texto o revela; senão, as da finalidade. */
export const tagIdeas = (purposeId: string, text: string) => { const n = nicheOf(text); return n?.purpose === purposeId ? n.tags : purpose(purposeId).tags; };
