import tags from "./icon-tags.json";

export const plain = (s: string) => s.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const IRREGULAR: Record<string, string> = { paes: "pao", caes: "cao", barros: "barros", rios: "rios", neves: "neves" };
/** Singular sem acento: "corações" e "coração" viram a mesma palavra. */
export const raiz = (w: string) => IRREGULAR[w] ?? (w.length < 4 ? w : w.replace(/(?:oes|aos)$/, "ao").replace(/([rz])es$/, "$1").replace(/ais$/, "al").replace(/eis$/, "el").replace(/ns$/, "m").replace(/([aeiou])s$/, "$1"));
/** "LéoGamer77" e "MegaPizza" são duas palavras; "E.C." é "EC". */
const separa = (s: string) => s.replace(/(?<=^|\s)((?:[A-Za-zÀ-ú]\.){2,})(?=\s|$)/g, (m) => m.replace(/\./g, "")).replace(/([a-zà-ú])(?=[A-ZÀ-Ú0-9])/g, "$1 ");
export const palavras = (s: string) => plain(separa(s).replace(/\bfaç\S*/gi, " ")).split(/[^a-z0-9]+/).filter(Boolean).map(raiz);

const conjunto = (s: string) => new Set(s.split(" ").map((w) => raiz(plain(w))));
/** Palavras comuns em nome e frase de negócio, que não dizem o ramo. */
const STOP = conjunto("para com uma que minha meu dos das casa quero logo nome sobre faz fazer feito feita vendo gosto desde todo toda mais muito estudio studio projeto bem estar social parte atendimento leve caixa quatro juntos sua seu nosso nossa novo nova dia vida ano grande espaço mundo digital gráfica sempre melhor você aqui edição loja clínica");
/** Pesam menos: "proteção das águas" fala de água, não de escudo. */
const FRACAS = conjunto("proteção cuidado saúde natural equipe energia alegria força arte infantil rápido");
const CURTAS = new Set(["dj", "mc", "ia", "tv"]);
/** Um time de futebol não quer ver bola de basquete: só a bola mais citada fica. */
export const BALLS = new Set(["soccer-ball", "basketball", "volleyball", "tennis-ball"]);
/** Parecidas na escrita, outras no sentido: Pedro não é pedra, Campinas não é camping, caminho não é caminhão. */
const OUTRAS = new Set(["acorda acordo", "banca banco", "calcada calcado", "caminhada caminhao", "caminho caminhao", "campina camping", "capela capelo", "carreto carretel", "conserta conserva", "conserto conserva", "conserte conserva", "consultorio consultoria", "cristal crista", "cristal cristao", "crista cristao", "escritorio escritor", "lanche lancha", "marcia marcial", "milha milho", "passar passaro", "pedro pedra", "plantao planta", "posta poste", "posta posto", "programa programacao", "serio serie", "tesoura tesouro", "trance tranca", "pessoal pessoa"].flatMap((p) => { const [a, b] = p.split(" "); return [p, `${b} ${a}`]; }));
const index = Object.entries(tags as Record<string, string>).map(([id, t]) => [id, plain(t).split(/\s+/), palavras(t)] as const);

/** A busca corta plurais ("tênis" vira "teni"): a chave precisa passar pelo mesmo corte, senão a regra nunca vale. */
function porRaiz(t: Record<string, string[]>) { return Object.fromEntries(Object.entries(t).map(([w, ps]) => [raiz(w), ps])) as Record<string, string[] | undefined>; }
/** Palavras que mudam de sentido conforme o uso: "Oficina do Saber" é escola, não mecânica. */
const SO_EM = porRaiz({
  oficina: ["loja"], shop: ["pet"], terra: ["ong", "escola"], design: ["profissional"], designer: ["profissional"], produto: ["app"],
  fazenda: ["loja", "comida", "pet", "pessoal", "evento"], sitio: ["loja", "comida", "pet", "pessoal", "evento"], banho: ["loja"], obra: ["loja", "profissional"], tenis: ["time", "escola", "saude", "evento"], limpeza: ["loja"], feira: ["loja", "comida"], familia: ["pessoal", "ong", "igreja"], amor: ["casal", "pessoal"], paixao: ["casal"], comunidade: ["ong", "igreja"], canal: ["canal"], festa: ["evento"], compra: [], cha: ["comida", "loja"], controle: ["canal", "time"], roda: ["loja"], cruz: ["igreja", "saude", "pessoal"], machado: ["loja", "time", "pessoal"], leite: ["comida", "loja"], aluguel: ["app"], peca: ["escola", "saude"],
});
/** Tira do texto as palavras que enganariam a busca de símbolos nesta finalidade. */
export const noSentido = (text: string, purpose?: string) => (!/raquet|quadra|aula|torneio/i.test(text) && (purpose === "loja" || purpose === "beleza") ? text.replace(/(?<!\p{L})t[êe]nis(?!\p{L})/giu, "calçado") : text.replace(/t[êe]nis de mesa/giu, "pingue-pongue")).split(/(\s+)/).filter((w) => { const only = SO_EM[raiz(plain(w).replace(/[^a-z]/g, ""))]; return !only || !purpose || only.includes(purpose); }).join("");

/** Símbolos cujas palavras combinam com o texto. `loose` é a busca digitada: aceita palavra pela metade. */
export function matchIcons(texto: string, max = 12, loose = false): string[] {
  // "Cachorro quente" não é bicho, frutos do mar não são fruta e poste de luz não é o da barbearia.
  const text = texto.replace(/cachorr[oa]s?[ -]quentes?|hot[ -]dogs?/gi, "hotdog").replace(/frutos? do mar/gi, "marisco").replace(/caldos? de cana/gi, "suco").replace(/postes?(?! de barb)/gi, " ").replace(/(?:barcos?|escola|aulas?) (?:a|à|de) velas?/gi, "veleiro");
  const words = loose ? plain(text).split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !/^(?:de|do|da|dos|das|com|em|no|na|um|uma)$/.test(w)) : palavras(text).filter((w) => (w.length >= 3 && !STOP.has(w)) || CURTAS.has(w));
  if (!words.length) return [];
  const same = (w: string, t: string) => {
    if (w === t) return 3;
    if (!loose && OUTRAS.has(`${w} ${t}`)) return 0;
    const [a, b] = w.length < t.length ? [w, t] : [t, w];
    if (loose) return a.length >= 3 && b.startsWith(a) && b.length - a.length <= 9 ? 2 : 0;
    // "médica" e "médico" são a mesma ideia; "cana" e "canal" só começam igual.
    if (a.length >= 5 && a.length === b.length && a.slice(0, -1) === b.slice(0, -1) && /[aoe]$/.test(a) && /[aoe]$/.test(b)) return 2;
    let n = 0; while (n < a.length && a[n] === b[n]) n++;
    return n >= 6 && n / b.length >= 0.7 ? 1.5 : 0;
  };
  return index
    .map(([id, cru, sing]) => { const ts = loose ? cru : sing; return [id, words.reduce((n, w) => n + Math.max(0, ...ts.map((t, i) => same(w, t) * (1 - i * 0.04))) * (!loose && FRACAS.has(w) ? 0.4 : 1), 0)] as const; })
    .filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1])
    .filter(([id], _, all) => loose || !BALLS.has(id) || id === all.find(([b]) => BALLS.has(b))![0])
    .slice(0, max).map((x) => x[0]);
}

/** Desenhos chamados pelo próprio nome: em "Barbearia Leão", o leão. A primeira palavra de cada desenho é o nome dele. */
export function chamados(text: string): string[] {
  const ws = palavras(text).filter((w) => w.length >= 3 && !STOP.has(w));
  return ws.flatMap((w) => index.filter(([, , sing]) => sing[0] === w).slice(0, 1).map(([id]) => id));
}
