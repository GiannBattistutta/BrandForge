import tags from "./icon-tags.json";

export const plain = (s: string) => s.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const STOP = new Set(["para", "com", "uma", "que", "minha", "meu", "meus", "dos", "das", "casa", "quero", "logo", "nome", "sobre", "faz", "fazer", "feito", "feita", "vendo", "gosto", "desde", "todo", "toda", "mais", "muito", "estudio", "projeto", "bem", "estar"]);
/** Um time de futebol não quer ver bola de basquete: só a bola mais citada fica. */
export const BALLS = new Set(["soccer-ball", "basketball", "volleyball", "tennis-ball"]);
const index = Object.entries(tags as Record<string, string>).map(([id, t]) => [id, plain(t).split(/\s+/)] as const);

/** Palavras que mudam de sentido conforme o uso: "Oficina do Saber" é escola, não mecânica. */
const SO_EM: Record<string, string[]> = { oficina: ["loja"], oficinas: ["loja"] };
/** Tira do texto as palavras que enganariam a busca de símbolos nesta finalidade. */
export const noSentido = (text: string, purpose?: string) => text.split(/(\s+)/).filter((w) => { const only = SO_EM[plain(w).replace(/[^a-z]/g, "")]; return !only || !purpose || only.includes(purpose); }).join("");

/** Símbolos cujas palavras combinam com o texto. Aceita plural e variação simples (doces → doce). */
export function matchIcons(text: string, max = 12, loose = false): string[] {
  const words = plain(text).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && (loose || !STOP.has(w)));
  if (!words.length) return [];
  const same = (w: string, t: string) => {
    if (w === t) return 3;
    const [a, b] = w.length < t.length ? [w, t] : [t, w];
    if (a.length >= 4 && b.startsWith(a) && b.length - a.length <= (loose ? 9 : 3)) return 2;
    // "advogada" e "advogado" são a mesma ideia; "comunidade" e "comunicação" só começam igual.
    let n = 0; while (n < a.length && a[n] === b[n]) n++;
    return n >= 6 && n / b.length >= 0.7 ? 1.5 : 0;
  };
  return index
    .map(([id, ts]) => [id, words.reduce((n, w) => n + Math.max(0, ...ts.map((t, i) => same(w, t) * (1 - i * 0.04))), 0)] as const)
    .filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1])
    .filter(([id], _, all) => loose || !BALLS.has(id) || id === all.find(([b]) => BALLS.has(b))![0])
    .slice(0, max).map((x) => x[0]);
}
