import { plain, matchIcons, noSentido } from "./search";
import { emptyBrief, type Brief } from "./propose";
import { HUES, PURPOSES, purpose, STYLES } from "./purposes";
import { nicheOf } from "./niches";
import { limpa } from "./text";
import { STYLE_IDS, type StyleId } from "./types";

/** A entrevista é uma máquina de estados: o estado são as respostas, e a próxima pergunta é a primeira
 *  relevante ainda sem resposta. Assim, o que a pessoa já contou no texto livre não é perguntado de novo. */
export type Duel = { a: StyleId; b: StyleId; pick: "a" | "b" | "ambas" | "nenhuma" };
export type Answers = {
  /** O `about` veio da página de um tipo de logo, não da pessoa: cai se ela disser que é para outra coisa. */
  daPagina?: true;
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
  { id: "name", done: (a) => !!limpa(a.name ?? "") },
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
export const STYLE_FEEL: Record<StyleId, string> = { limpo: "calma", classico: "confianca", elegante: "sofisticacao", divertido: "alegria", marcante: "forca", artesanal: "carinho", tech: "novidade" };

/** Onde o texto diz o nome. "Quero chamar atenção" e "chamar mais clientes" falam de outra coisa. */
const NAO_E_NOME = String.raw`\s+(?:(?:a|muita|mais|bastante|sua)\s+)*aten[çc][ãa]o|\s+(?:(?:os|as|o|mais|muitos|muitas|novos|novas)\s+)+(?:clientes?|gente|p[úu]blico|pessoas|pessoal)|\s+clientes?(?![a-zà-ú])`;
const NOMEIA = new RegExp(String.raw`(?:chamad[oa]s?(?: de)?(?![a-zà-ú])|(?:chamar de|se chama|chama-se)(?![a-zà-ú])|(?:(?:se )?chamar(?! de )|(?<=^|[,.;:]\s*|\be |\bque )chama)(?![a-zà-ú])(?!${NAO_E_NOME})|com o nome(?: de)?(?![a-zà-ú])|nome (?:d[oae]s? (?:minha |meu |nossa |nosso )?[a-zà-ú]+ )?(?:é|e|vai ser|será)(?![a-zà-ú])|nome(?=\s*:))\s*:?\s*(["“'‘]?)((?:[^"“”'‘’.,;\n]|(?<=[a-zà-ú])['’](?=[a-zà-ú])){2,40})`, "gi");
/** Começo que nunca é nome: "o nome é difícil", "com o nome em dourado", "chamado de um jeito". Só em minúscula: "Grande Família" é nome. */
const COMECO = /^(?:(?:e|[oa]s?|ainda|depois|decidid[oa]|definid[oa]|escolhid[oa]|tudo|só|nome)(?![a-zà-ú])|(?:muito |bem |tão |meio |um pouco )?(?:dif[ií]cil|curt[oa]|long[oa]|grande|pequen[oa]|comprid[oa]|simples|importante|igual)(?![a-zà-ú])|(?:em|no|na|nos|nas|com|para|pra|por|bem|mais|mas|que|escrit[oa]|embaixo|d[aeo]s?|del[ae]|um|uma|algum|alguma|meu|minha|nosso|nossa|ess[ea]|est[ea]|iss[oe]|assim)(?![a-zà-ú]))/;
/** Depois de "com" ou "em", estas palavras são pedido, não nome: "Doce Afeto com cores claras". */
const PEDIDO = /^(?:cor|cores|tom|tons|um|uma|uns|umas|o|a|os|as|algo|s[ií]mbolo|[ií]cone|desenho|letras?|fundo|estilo|detalhes?|foto|muit[oa]s?|bastante|meu|minha|instagram|branco|preto|dourado|prata|azul|verde|vermelho|rosa|amarelo|laranja|roxo|marrom|cinza)(?![a-zà-ú])/;
/** O nome acabou e a frase seguiu: "Bela Flor e vende roupas", "Bella Napoli há 10 anos". Seguido de maiúscula ainda é nome: "Bela e a Fera", "Café sobre Rodas". */
const SEGUE = String.raw`\s+(?:(?:(?:e|que)\s+)*(?:mas|por[ée]m|porque|pois|há|sobre|onde|usando|desde|gostaria|precis[oa]|quer(?:o|ia|emos)|vend(?:e|em|o|emos)|faz(?:em|emos)?|faço|trabalh(?:o|a|amos)|atende(?:mos)?|oferece(?:mos)?|fica|funciona|sou|somos|tenho|temos|está|estamos|el[ae]|eu|nós|a gente)|e\s+(?:é|são|tem|(?:(?:o|a|meu|minha|nosso|nossa)\s+)?(?:slogan|frase|logo|cor|ideia|s[íi]mbolo|estilo|desenho|p[úu]blico)))`;
const SEGUE_MISTO = new RegExp(String.raw`${SEGUE}\s+[^\sA-ZÀ-Ú].*$`), SEGUE_MAIUSCULO = new RegExp(String.raw`${SEGUE}\s+\S.*$`, "i");
/** Onde o nome acaba, sem aspas. Na dúvida ("Sabor no Ponto" ou "Doce Jasmim em Recife"?) devolve vazio, e a entrevista pergunta. */
function corta(bruto: string): string {
  const misto = /[a-zà-ú]/.test(bruto);
  const n = bruto.replace(misto ? SEGUE_MISTO : SEGUE_MAIUSCULO, "").replace(new RegExp(String.raw`\s+(?:e\s+(?:quero|queria|eu|vendo|gosto|preciso)|quero|queria|que|vendo)\s.*$`, misto ? "" : "i"), "").trim();
  const m = n.match(/\s(para|pra|com|em|no|na)\s+(\S.*)$/);
  if (!m) return n;
  const [, liga, resto] = m, antes = n.slice(0, m.index).trim(), para = liga === "para" || liga === "pra";
  if (!/^[A-ZÀ-Ú0-9]/.test(resto)) return para || PEDIDO.test(resto) ? antes : "";
  const fim = para || liga === "com" ? corta(resto) : "";
  return fim && `${antes} ${liga} ${fim}`;
}
function achaNome(text: string): string {
  // Em texto todo maiúsculo a letra grande não diz nada: valem as mesmas regras da minúscula.
  const misto = /[a-zà-ú]/.test(text), grande = (s: string) => misto && /^[A-ZÀ-Ú0-9]/.test(s);
  NOMEIA.lastIndex = 0;
  for (let m = NOMEIA.exec(text); m; m = NOMEIA.exec(text)) {
    const antes = text.slice(0, m.index), verbo = m[0].slice(0, m[0].length - m[2].length);
    // "Meu nome é Juliana" apresenta a pessoa. "Preciso chamar motorista" é outro chamar; "vai chamar doce afeto" não.
    if ((/\bmeu\s+$/i.test(antes) && /^nome\s+(?:é|e)\s/i.test(m[0])) || (!m[1] && /^chamar\s*:?\s*$/i.test(verbo) && !/\bvai\s+$/i.test(antes) && !grande(m[2].trim()))) { NOMEIA.lastIndex = m.index + 1; continue; }
    if (m[1]) { if (limpa(m[2])) return m[2].trim(); }
    else {
      const n = m[2].trim(), solto = /(?:\be|com o nome)\s*$/i.test(verbo);
      // "nome e cores" é uma lista de pedidos; "nome e Doce Afeto" é só um acento que faltou.
      if (!COMECO.test(misto ? n : n.toLocaleLowerCase("pt-BR")) && !(solto && !/^[A-ZÀ-Ú0-9]/.test(n))) { const r = corta(n); return limpa(r) ? r : ""; }
    }
    NOMEIA.lastIndex = m.index + 1;
  }
  // Algo "clean" e jeito "vintage" são estilo, não nome.
  for (const m of text.matchAll(/["“]([^"”]{2,40})["”]/g)) { const n = m[1].trim(); if (limpa(n) && (grande(n) || !/(?:algo|estilo|jeito|visual|bem|mais|meio|tipo|tom)\s+$/i.test(text.slice(0, m.index)))) return n; }
  return "";
}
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
  const name = achaNome(text);
  if (name) out.name = name;
  const colors = HUES.filter((h) => new RegExp(`[^a-z]${plain(h.label).slice(0, -1)}(?:o|a|os|as|e|es|l|is|m|ns)[^a-z]`).test(t)).map((h) => h.id);
  if (colors.length) out.colors = colors.slice(0, 3);
  const feel = STYLE_IDS.filter((s) => STYLE_WORDS[s].some(has)).map((s) => STYLE_FEEL[s]);
  if (feel.length) out.feel = feel.slice(0, 2);
  if (/so (?:o|com o)? ?(?:nome|letras)|sem (?:simbolo|desenho|icone)/.test(t)) out.symbol = "nome";
  const clear = noSentido(text, out.purpose);
  // O símbolo do ramo vem antes do que só combina com uma palavra solta.
  const perto = matchIcons(clear, 5), ramo = niche?.icons ?? [];
  const icons = [...new Set([...perto.filter((i) => ramo.includes(i)), ...ramo.slice(0, 2), ...perto.slice(0, niche ? 2 : 5), ...ramo])].slice(0, 5);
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
export const tagIdeas = (purposeId: string, text: string) => { const n = nicheOf(text, purposeId); return n?.purpose === purposeId ? n.tags : purpose(purposeId).tags; };
