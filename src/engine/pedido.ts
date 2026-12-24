import { HUES, PURPOSES } from "./purposes";
import tags from "./icon-tags.json";
import { nicheOf } from "./niches";
import { matchIcons, plain, raiz } from "./search";

/** Jeitos de dizer cada cor. "Lilás", "vinho" e "dourado" são pedidos comuns; branco é o fundo e não vira cor principal. */
const FALADAS: Record<string, string> = {
  vermelho: "vermelh[oa]s?|vermelhinh[oa]", laranja: "laranjas?|laranjinha|salmao|coral", amarelo: "amarel[oa]s?|amarelinh[oa]", verde: "verdes?|verdinh[oa]", turquesa: "turquesa|verde agua|azul turquesa|ciano", azul: "azu(?:l|is)|azulzinh[oa]",
  roxo: "rox[oa]s?|roxinh[oa]|violeta", rosa: "rosas?|rosinha|pink|magenta|fucsia|rose(?: gold)?", marrom: "marro(?:m|ns)|marronzinho", preto: "pret[oa]s?|pretinh[oa]|black",
  dourado: "dourad[oa]s?|cor de ouro|ouro", cinza: "cinzas?|cinzinha|grafite|chumbo|pratead[oa]s?|(?:cor )?prata", lilas: "lilas|lavanda", vinho: "vinho|bordo|marsala", bege: "beges?|nude|creme", branco: "branc[oa]s?|branquinh[oa]",
};
const TOM = "(?: (?:clar[oa]s?|clarinh[oa]s?|escur[oa]s?|bebe|marinho|royal|ceu|agua|musgo|bandeira|limao|oliva|choque|neon|pastel|queimad[oa]|serenity|petroleo|tiffany|gold|antigo|forte|bem))?";
const COR = `(?:${Object.values(FALADAS).join("|")})${TOM}`;
export const daCor = (w: string) => Object.keys(FALADAS).find((k) => new RegExp(`^(?:${FALADAS[k]})${TOM}$`).test(plain(w)));

/** "Azul marinho" é escuro e "rosa bebê" é claro. O resto fica no tom de sempre. */
export type Tom = "claro" | "escuro";
const tomDe = (w: string): Tom | undefined => (/ (?:escur|marinho|musgo|petroleo|bandeira|oliva|queimad)|^(?:grafite|chumbo)/.test(w) ? "escuro" : / (?:clar|bebe|ceu|pastel|serenity|agua)/.test(w) && !/^verde agua/.test(w) ? "claro" : undefined);
/** "Azul com fundo bege": a cor que vem depois de "fundo" é do fundo. */
export const corDoFundo = (t: string) => { const m = plain(t).match(new RegExp(`(?<![a-z])fundo (?:(?:todo|bem|mais|na|no|em|da|de|cor|com|um|tom) )*(${COR})(?![a-z])`)); return m ? daCor(m[1]) : undefined; };
/** Palavras que são cor e também coisa: vinho, laranja, rosas, um coral. Decide uma por uma, pelas vizinhas. */
const DUPLA = /^(?:laranjas?|vinho|rosas?|rose|creme|prata|ouro|coral)$/;
const PEDE_COR = /(?:(?<![a-z])(?:cor|cores|tom|tons|combinacao|mistura|paleta|gosto|gostaria|gostamos|prefiro|adoro|amo|curto|em|fundo|detalhes?|letras?)(?: (?:de|d[oa]|a|o|em|bem|meio|mais|muito|que|seja|ser|com|e))*|(?<![a-z])(?:quero|queria|usar|logo|nome|marca|algo|tudo|pode ser|meio|bem)(?: (?:um|uma|o|a|logo|marca|nome|algo|tudo|ser|bem|meio|mais|em|que|seja|com))*) $/;
const E_COISA = /(?<![a-z])(?:de|vendo|vendemos|vende|faco|fazemos|produzo|produzimos|planto|colho|compro|importo|suco|flor|flores|loja|taca|garrafa|adega|dona|tia|e|com|n?um|no|meu|nosso|o) $/;
const AO_LADO = [new RegExp(`(?<![a-z])(?:${COR})(?: e| com| ou|,)* $`), new RegExp(`^(?: e| com| ou|,)+ ?(?:${COR})(?![a-z])`)];
function ehCoisa(w: string, antes: string, depois: string) {
  if (!DUPLA.test(w) || PEDE_COR.test(antes)) return false;
  if (/(?<![a-z])(?:vendo|vendemos|faco|fazemos|produzo|produzimos) $/.test(antes) || (w !== "rosa" && /[a-z]{3,} de $/.test(antes))) return true;
  if (AO_LADO[0].test(antes) || AO_LADO[1].test(depois)) return false;
  if (E_COISA.test(antes) && !(w === "rosa" && /(?:com|loja) $/.test(antes))) return true;
  if (w === "vinho") return !antes.trim() || /^ (?:artesana|tinto|branco|seco|suave|colonial|importad|naciona|natura|de mesa)/.test(depois);
  if (w === "coral") return /(?<![a-z])(?:igreja|vozes|voz|cant[oa]\w*|jove[mn]\w*|infantil|music\w*|louvor|maestr\w*|regente|municipal)(?![a-z])/.test(antes + depois);
  return w === "rosas" || w === "laranjas" || w === "ouro" || (w === "creme" && /^ (?:de|para|pra) /.test(depois));
}

/** Palavras entre o "não quero" e a coisa recusada. */
const MEIO = "(?:(?:mais|nada|de|d[oa]s?|o|a|os|as|um|uma|uns|umas|muit[oa]s?|tao|bem|ter|ver|usar|por|colocar|que|tenha|tem|seja|ess[ea]s?|aquel[ea]s?|nenhum|nenhuma|cor|cores|tom|tons|desenhos?|simbolos?|icones?|fotos?|imagem|figura) )*";
const RECUSA = new RegExp(`(?<![a-z0-9])(?:(?:nao|n|nem) (?:quero|queria|queremos|gosto|gostaria|gostamos|curto|precisa|poe|bota|coloca|coloque|usa|use|pode)|nao(?= (?:muito|tao) )|(?<!se )nao(?= (?:de |d[ao] )?(?:${COR})(?![a-z]))|odeio|detesto|evit(?:a|ar|e|o)|nada|sem|(?<!(?:ou|pelo|ao) )menos) ${MEIO}((?:${COR})(?:(?: e| ou| nem)(?: de)? (?:${COR}))*(?![a-z])|[a-z][a-z-]+(?:(?: ou| nem)(?: de)? [a-z][a-z-]+)*)`, "g");
/** Onde o logo vai ser usado não diz o ramo: "pra colocar na camiseta" não é loja de roupa. */
const USO = /(?<![a-z])(?:pra|para|p|e|quero)? ?(?:colocar|botar|bota|por|usar|fazer|imprimir|estampar|bordar|mandar fazer|personalizar) (?:(?:n[oa]s?|em|o|a|os|as|um|uma|uns|umas|meu|minha|meus|minhas|nosso|nossa|de|do|da) )*(?:camisetas?|camisas?|uniformes?|adesivos?|banners?|canecas?|cart(?:ao|oes)(?: de visita)?|insta(?:gram)?|whats(?:app)?|zap|face(?:book)?|tiktok|youtube|carros?|motos?|fachadas?|placas?|embalage(?:m|ns)|sacolas?|sacolinhas?|convites?|perfil|status|bones?)(?![a-z])/g;
/** Conversa e expressão que a busca entenderia ao pé da letra. O tamanho do texto não importa depois daqui. */
const TROCA: [RegExp, string][] = [[/(?<![a-z])a gente(?![a-z])|(?<![a-z])as? pessoas?(?![a-z])/g, " "], [/cachorr(?:o|os)[ -]quentes?|hot[ -]dogs?|(?<![a-z])dogao(?![a-z])/g, "hotdog"], [/cama[s]? elasticas?|pula[ -]?pula/g, "brinquedo inflavel"], [/semi[ -]joias?/g, "semijoia"], [/pet ?ch?op|pet ?shop/g, "pet shop"], [/xaveir/g, "chaveir"], [/(?<![a-z])passar (?!roupa)/g, " "], [/(?<![a-z])pecas? (?:de|em) (?=barro|ceramica|argila|roupa|croche|madeira|decoracao|resina|tric)/g, " "], [/beija[ -]flor(?:es)?/g, "passarinho"], [/(?<![a-z])gas e agua/g, "agua e gas"]];
/** Quando há outra pista, entrega é só o jeito de vender: delivery de açaí é açaí. */
const ENTREGA = /(?<![a-z])(?:delivery|deliveri|entregas?|entregamos|entrego|motoboy)(?![a-z])/g;

/** Palavras que já dizem o que é, fora "loja". Motoboy que só faz entrega continua sendo entrega. */
const RAMOS_SOLTOS = new RegExp(`(?<![a-z])(?:${PURPOSES.filter((p) => p.id !== "loja").flatMap((p) => p.words.map((w) => plain(w).trim())).filter((w) => w.length > 3).join("|")})`);
const ROUPA = /(?<![a-z])(?:camisetas?|camisas?|uniformes?|canecas?|adesivos?|banners?)(?![a-z])/g;
const BICHOS = /^(?:lea[o]|leo[a]|lobo|loba|coruja|urso|ursa|elefante|abelha|galo|galinha|tigre|cobra|dragao|fenix|unicornio|girafa|macaco|raposa|pantera|onca|tubarao|golfinho|baleia|tartaruga|sapo|porco|pavao|arara|tucano|flamingo|aguia|falcao|gaviao|safari|dinossauro|sereia|anjo|sorriso)$/;
const liso = (s: string) => plain(s.replace(/\bfaç\S*/gi, " ")).replace(/[ \t]+/g, " ");
/** Diminutivo que o acervo não conhece: "casinha", "folhinha", "robozinho". */
/** "Porquinho" é porco, "foguinho" é fogo, "florzinha" é flor. */
export const semInho = (w: string) => w.replace(/zinh[oa]s?$/, "").replace(/quinh([oa])s?$/, "c$1").replace(/guinh([oa])s?$/, "g$1").replace(/inh([oa])s?$/, "$1");
/** Todos os desenhos marcados com a palavra. "Casa" conta aqui, embora a busca do ramo a ignore. */
const PALAVRAS = Object.entries(tags as Record<string, string>).map(([id, t]) => [id, new Set(plain(t).split(/[^a-z0-9]+/).map(raiz))] as const);
/** O nome de cada desenho. Quem pede "chave" quer a de porta antes da "chave-inglesa". */
const NOME = Object.entries(tags as Record<string, string>).map(([id, t]) => [id, raiz(plain(t.split(" ")[0]))] as const);
const desenhos = (w: string) => { for (const x of [raiz(w), raiz(semInho(w))]) { const a = [...new Set([...PALAVRAS.filter(([, t]) => t.has(x)).map(([id]) => id), ...matchIcons(x, 40)])]; if (a.length) return a; } return []; };

/** Símbolo pedido com todas as letras: "quero um leão", "com uma coroa", "tema safari". */
const QUER = /(?<![a-z])(?:quero|queria|com|coloca|colocar|bota|botar|tenha|tivesse|ter|pode ser|desenho de|simbolo de|tema)(?: (?:que|tenha|tivesse|ter))* (?:(?:um|uma|uns|umas|o|a|os|as|desenho|simbolo|icone|figura|de|do|da) )*([a-z]{3,})(?: e (?:um |uma )?([a-z]{3,}))?/g;
const NAO_E_COISA = /^(?:logo\w*|marca|algo|coisa|cor|cores|tons?|nome|letras?|uma?|estilo|jeito|carinho|amor|muit\w+|bem|bom|boa|mais|menos|tudo|que|seja|ajuda|fundo|visual|pecas?|energia|simples|modern\w+|elegante|delicad\w+|divertid\w+|fazer|criar|mudar|abrir|tenho|site|cartao|loja|empresa|negocio|profissional|casa|estar|ser|ideia|identidade|arte|clientes?)$/;
/** A palavra como a pessoa escreveu: "leao" volta a ser "leão". */
export const comAcento = (w: string, text: string) => w.split(" ").map((p) => text.toLocaleLowerCase("pt-BR").split(/[^\p{L}-]+/u).find((x) => plain(x) === p) ?? p).join(" ");
export type Pedido = { /** O texto sem recusas, usos e conversa. */ limpo: string; cores: string[]; tons: Partial<Record<string, Tom>>; branco: boolean; semCor: string[]; semDesenho: Set<string>; /** Desenhos pedidos, na ordem. */ quer: string[]; /** Desenho pedido que o acervo não tem. */ faltou?: string };
/** Separa o que a pessoa pediu do que ela recusou. Vale para a entrevista e para o desenho das opções. */
export function lePedido(text: string): Pedido {
  const semCor: string[] = [], semDesenho = new Set<string>();
  let t = ` ${liso(text)} `.replace(RECUSA, (tudo, coisa: string) => {
    const partes = coisa.split(/ (?:e|ou|nem)(?: de)? /);
    for (const p of partes) { const c = daCor(p); if (c) semCor.push(c); else desenhos(p).forEach((i) => semDesenho.add(i)); }
    return tudo.includes("sem ") && !partes.some((p) => daCor(p) || desenhos(p).length) ? tudo : " , ";
  });
  for (const [re, por] of TROCA) t = t.replace(re, por);
  t = t.replace(USO, " , ");
  // Cor dentro do nome não é pedido: "Casa Rosa", "Tia Rosa", "Ouro Preto". Só dá para saber quando há maiúscula.
  const misto = /[a-zà-ú]/.test(text), noNome = new Set<string>();
  if (misto) for (const m of text.matchAll(/(?<=[A-ZÀ-Ú][\wà-úÀ-Ú]*\s)([A-ZÀ-Ú][\wà-ú]+)/g)) if (daCor(m[1])) noNome.add(plain(m[1]));
  const cores: string[] = [], tons: Pedido["tons"] = {}; let branco = false;
  t = t.replace(new RegExp(`(?<![a-z])(${COR})(?![a-z])`, "g"), (w: string, _c: string, at: number, all: string) => {
    if (noNome.has(w)) return w;
    // "Vendo rosas" é flor. "Chá de rosas" continua chá.
    if (ehCoisa(w, all.slice(0, at), all.slice(at + w.length))) return w === "rosas" && !/(?<!loja|venda|buque) de $/.test(all.slice(0, at)) ? "flores" : w;
    const c = daCor(w)!; if (c === "branco") branco = true; else { if (!cores.includes(c)) cores.push(c); const tm = tomDe(w); if (tm) tons[c] = tm; }
    return ",";
  });
  // "Cor verde" já foi lida: a palavra "cor" sozinha traria uma paleta de pintor.
  t = t.replace(/(?<![a-z])(?:cor|cores|tom|tons)(?= *,)/g, " ");
  const quer: string[] = []; let faltou: string | undefined;
  for (const m of t.matchAll(QUER)) for (const w of [m[1], m[2]]) {
    if (!w || NAO_E_COISA.test(w) || daCor(w)) continue;
    // "Quero passar confiança" não pede pássaro: sem "um", "uma" ou "desenho de", só vale o nome exato do desenho.
    const claro = / (?:uma?|uns|umas|desenho|simbolo|icone|figura|tema) /.test(` ${m[0]}`); if (!claro && /[aei]r$/.test(w)) continue;
    // Só o que está na primeira palavra da lista de cada desenho é o próprio desenho: "coroa" é coroa; "festa" não é bolo.
    const eu = [raiz(w), raiz(semInho(w))], livres = NOME.filter(([id]) => !semDesenho.has(id)), x = [...livres.filter(([, p]) => eu.includes(p)), ...livres.filter(([, p]) => p.includes("-") && eu.includes(p.split("-")[0]))].map(([id]) => id);
    // "Bola de basquete", "xícara de café", "chapéu de cowboy": vale o desenho que tem as duas palavras.
    const par = w === (m[2] ?? m[1]) && t.slice(m.index + m[0].length).match(/^ (?:de|do|da) ([a-z]{3,})/), dois = par && par[1] ? desenhos(par[1]).find((i) => !semDesenho.has(i) && desenhos(w).includes(i)) : undefined;
    if (dois) quer.push(dois); else if (x.length) quer.push(x[0]); else { const y = claro || BICHOS.test(semInho(w)) || BICHOS.test(w) ? desenhos(w).filter((i) => !semDesenho.has(i)) : []; if (y.length) quer.push(y[0]); else if (BICHOS.test(semInho(w)) || BICHOS.test(w)) faltou ??= w; }
  }
  // "Família Silva, camiseta pra viagem": a camiseta é onde vai o logo, não o ramo.
  const semRoupa = t.replace(ROUPA, " "), outro = semRoupa !== t && nicheOf(semRoupa);
  if (outro && ["pessoal", "time", "evento", "escola", "igreja", "saude", "comida", "pet", "musica", "canal", "ong"].includes(outro.purpose)) t = semRoupa;
  const semEntrega = t.replace(ENTREGA, " ");
  return { limpo: nicheOf(semEntrega) || RAMOS_SOLTOS.test(semEntrega) ? semEntrega : t, cores, tons, branco, semCor: [...new Set(semCor)], semDesenho, quer: [...new Set(quer)], ...(faltou ? { faltou: comAcento(faltou, text) } : {}) };
}
export const corDe = (id: string) => HUES.find((h) => h.id === id);

/** Corta a lista de cores que ficou grudada no fim do nome: "Doce da Nay rosa e marrom". Com maiúscula é nome: "Bela Rosa". Uma cor só, sem maiúscula nenhuma na frase, pode ser do nome e fica. */
export function semCorNoFim(nome: string, frase: string): string {
  const misto = /[a-zà-ú]/.test(frase) && /[A-ZÀ-Ú]/.test(nome), ps = nome.split(/\s+/); let fim = ps.length, n = 0;
  const liga = (w: string) => /^(?:e|com|em|de|na|nas|no|nos|cor|cores|tons?|,)$/.test(plain(w));
  for (let i = ps.length; i > 1; ) {
    const dois = ps.slice(i - 2, i).join(" "), um = ps[i - 1], cor = i > 2 && / /.test(dois) && daCor(dois) && !liga(ps[i - 2]) ? 2 : daCor(um) ? 1 : 0;
    if (!cor || (misto && /^[A-ZÀ-Ú]/.test(ps[i - cor]))) break;
    i -= cor; n += cor === 2 && !daCor(ps[i]) ? 1 : cor; fim = i;
    while (i > 1 && liga(ps[i - 1])) i--;
    if (i !== fim) fim = i;
  }
  return fim < 1 || (n < 2 && !misto) ? nome : ps.slice(0, fim).join(" ");
}
/** Palavra que começa pedido ou conversa, e nunca o nome. */
const INICIO = /^(?:oi+|ola|opa|bom|boa|blz|gente|mano|quero|queria|preciso|gostaria|vou|vendo|faco|fazemos|tenho|temos|sou|somos|meu|minha|nosso|nossa|logo\w*|para|pra|uma?|criar|fazer|eh?|e|so|entao|loja|lojinha|empresa|eu|ele|ela|to|estou|trabalho|abri|abrir|o|a|os|as|nao|nome|marca)$/;
/** Nome provável, para já vir escrito no campo. Nunca é usado sem a pessoa confirmar. */
export function palpiteNome(frase: string): string {
  const texto = frase.trim().replace(/\s+/g, " "), misto = /[a-zà-ú]/.test(texto) && /[A-ZÀ-Ú]/.test(texto.slice(1));
  const cabe = (n: string) => { const x = semCorNoFim(n.replace(/\s+(?:creci|oab|crm|cro|crp|crn)(?![\p{L}]).*$/iu, "").replace(/^[\s,.;:@-]+|[\s,.;:-]+$/g, ""), texto).trim(); return x.length > 1 && x.length <= 40 ? x : ""; };
  const marca = texto.match(/(?<![\p{L}])(?:nome(?: d[oae] [\p{L}]+)?|chama|chamad[oa]|insta(?:gram)? (?:é|e))\s*:?\s+(?!(?:é|e|ainda|nao|não|aten|de|em|com|para|pra)(?![\p{L}]))([^,.;:!?\n]+)/iu);
  if (marca && !(misto && /^(?:Chama|Nome)/.test(marca[0]) && marca.index! > 0) && !(misto && !/^[A-ZÀ-Ú0-9]/.test(marca[1]))) return cabe(misto ? (marca[1].match(/^(?:[A-ZÀ-Ú0-9][^\s]*|d[aeo]s?|e|&|com|sem|na|no|que)(?:\s+(?:[A-ZÀ-Ú0-9][^\s]*|(?:d[aeo]s?|e|&|com|sem|na|no|que)(?=\s+[A-ZÀ-Ú0-9])))*/)?.[0] ?? "") : marca[1].replace(/\s+(?:quero|queria|mas|sem|e vend|e faz|que|com|n[ãa]o)\s.*$/i, ""));
  if (misto) {
    const T = "[A-ZÀ-Ú0-9@][^\\s,.;:!?]*", re = new RegExp(`(?:Dra?\\. ?)?${T}(?:\\s+(?:(?:d[aeo]s?|e(?: d[ao])?|&|com|sem|na|no|que)\\s+)?${T}|\\s+&)*`, "g");
    const xs = [...texto.matchAll(re)].map((m) => ({ n: /^ (?:de|anos?|horas?|h)(?![\p{L}])/u.test(texto.slice(m.index + m[0].length)) ? m[0].replace(/\s+\d+$/, "") : m[0], i: m.index })).filter((x) => /[\p{L}]/u.test(x.n) && !/^(?:instagram|insta|whatsapp|youtube|tiktok|facebook|google|twitch|preciso|quero|gostaria|obrigad[oa])$/i.test(x.n) && !(x.i > 0 && /\s(?:em|no|na|cidade de|creci|oab|crm)\s$/.test(texto.slice(0, x.i))) && !(x.i === 0 && (INICIO.test(plain(x.n.split(" ")[0])) || !x.n.includes(" "))) && !/^\d+$/.test(x.n));
    if (!xs.length) return "";
    const fam = /(fam[ií]lia)\s+$/i.exec(texto.slice(0, xs.at(-1)!.i)); if (fam) return cabe(`${fam[1]} ${xs.at(-1)!.n}`);
    const m = xs.at(-1)!, antes = texto.slice(0, m.i), dono = antes.match(/([\p{L}]+(?:\s+(?:gourmet|jato|rapida|rápida|fit))?)\s+(d[aeo]s?(?:\s+(?:dona|seu|tia|tio|mestre|vo|vó))?|24h? d[aeo])\s+$/iu);
    return cabe(dono && !/^(?:projeto|bairro|aniversario|aniversário|festa|time|empresa|loja|nome|natura|boticario|boticário|cidade|tema|bebe|bebê|anos)$/i.test(dono[1]) ? `${dono[0]}${m.n}` : m.n);
  }
  // Tudo minúsculo ou tudo maiúsculo: frase curta que não começa por pedido já é o nome. "hamburgueria do ze".
  const ps = texto.split(" ");
  return ps.length <= 6 && ps.length > 1 && !/[,.;:]/.test(texto) && !INICIO.test(plain(ps[0])) && /\s(?:d[ao]s?\s|(?:e|&)\s(?:cia|companhia|filhos?)$)/i.test(texto) && !/\s(?:quero|para|pra|em|nao|não|sem)\s/i.test(texto) ? cabe(texto) : "";
}
