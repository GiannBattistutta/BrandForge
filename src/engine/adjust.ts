import { contrast, ensureContrast, hexToOklch, isDark, oklch } from "./color";
import { SCRIPT_FONTS, variantColors } from "./logo";
import { matchIcons, plain } from "./search";
import { comAcento, corDe, corDoFundo, daCor, lePedido, semInho } from "./pedido";
import { MIN_COR, palette } from "./propose";
import { LETRA, sobreCor } from "./teste";
import { FONTS, type LogoSpec, type StyleId } from "./types";

export type Change = { spec: LogoSpec; did: string[]; /** Desenho pedido que o acervo não tem. */ missed?: string;
  /** O mesmo que tocar num dos quatro botões do "Rápido". */ pede?: "cores" | "letra" | "simbolo" | "formato";
  /** Resposta que não muda o desenho. */ aviso?: string;
  /** Frase de conversa ("parece coisa de banco"): as regras podem ter pegado só uma palavra solta. */ vago?: boolean };
const JEITOS: [RegExp, StyleId, string][] = [
  [/modern|minimalist|clean|limp[oa]|simples/, "limpo", "moderna"], [/elegant|chique|delicad|refinad|sofisticad|feminin/, "elegante", "elegante"], [/infantil|divertid|fof[oa]|brincalh/, "divertido", "divertida"],
  [/profission|formal|classic|tradicional/, "classico", "clássica"], [/retro|antig|vintage|rustic|artesanal|caseir/, "artesanal", "artesanal"], [/tecnolog|futurist|digital/, "tech", "tecnológica"], [/impactant|marcante|poderos/, "marcante", "marcante"],
];
/** Branco ou quase preto: o que se lê melhor em cima desta cor. */
const legivel = (bg: string) => (contrast("#ffffff", bg) >= contrast("#1a1d24", bg) ? "#ffffff" : "#1a1d24");
/** Cor de fundo no meio do caminho não deixa ler nem branco nem preto: escurece até o branco passar. */
const firme = (bg: string) => (contrast(legivel(bg), bg) >= LETRA + 0.1 ? bg : ensureContrast(bg, "#ffffff", LETRA + 0.1));
const VAGO = /demais|(?<![a-z])(?:parec\w*|ficou|achei|quero que|cara de|jeito de|combin\w*|tao)(?![a-z])|(?<![a-z])(?:ta|esta|estao) (?:muito|meio|um pouco) /;
/** Reclamação pede o contrário: "letra fina demais" quer letra grossa. Cada regra lê "assunto adjetivo", e não a frase inteira. */
const AVESSO: [RegExp, string][] = [
  [/^(?:letra|fonte) (?:fin|lev|delicad)/, "letra mais grossa"], [/^(?:letra|fonte) (?:gross|pesad|fort|gord)/, "letra mais fina"],
  [/^(?:simbolo|desenho|icone|figura) grand/, "símbolo menor"], [/^(?:simbolo|desenho|icone|figura) pequen/, "símbolo maior"],
  [/^(?:nome|letra|texto) pequen/, "nome maior"], [/^(?:nome|letra|texto) grand/, "nome menor"],
  [/^fundo escur/, "fundo claro"], [/^fundo clar[oa]/, "fundo escuro"], [/^(?:cor|simbolo|desenho|icone|figura)? ?escur/, "cores mais claras"], [/^(?:cor|simbolo|desenho|icone|figura)? ?clar[oa]/, "cores mais escuras"],
  [/^(?!fundo)[a-z]* ?(?:apagad|desbotad)/, "cores mais vibrantes"], [/^(?!fundo)[a-z]* ?(?:colorid|chamativ|vibrante|berrante)|^cor fort/, "menos chamativo"],
  [/(?:^| )(?:junt[oa]|apertad|grudad)/, "mais espaço"], [/(?:^| )(?:separad|espacad|afastad)/, "menos espaço"],
  [/(?:^| )(?:infanti|bob[oa]|brincalh)/, "mais clássico"], [/(?:^| )(?:serio|formal|chat[oa])|^(?:letra|fonte|cor) seria/, "mais divertido"], [/(?:^| )(?:antig|velh)/, "mais moderno"],
];
/** Quem já diz o que fazer ("só deixa mais escuro"), recusa ou atenua não está pedindo o contrário. */
const JA_PEDE = /(?<![a-z])(?:deix\w*|mud\w*|tro[cq]\w*|coloc\w*|poe|por|bot[ae]\w*|tir[ae]\w*|aument\w*|diminu\w*|quer\w*|mais|menos|pouco|nao|nem|sem|com)(?![a-z])/;
/** Troca cada reclamação pela mudança que ela pede e deixa o resto da frase como foi escrito. Sem reclamação, devolve null. */
function semQueixa(request: string): string | null {
  const partes = request.split(/(\s*[,.;!]\s*|\s+(?:e|mas)\s+)/i), so = partes.filter((x, i) => !(i % 2) && x.trim()).length === 1;
  let achou = false;
  const novas = partes.map((x, i) => {
    const p = plain(x).trim(); if (i % 2 || JA_PEDE.test(p)) return x;
    const demais = p.match(/([a-z]+) demais/)?.[1], muito = p.match(/(?<![a-z])(?:muito|tao) ([a-z]+)/)?.[1];
    const adj = demais ?? (/(?<![a-z])(?:ta|esta|estao|ficou|ficaram|parece|achei)(?![a-z])/.test(p) || (so && /^(?:muito|tao) [a-z]+$/.test(p)) ? muito : undefined); if (!adj) return x;
    const assunto = p.match(/(?<![a-z])(letra|fonte|simbolo|desenho|icone|figura|nome|texto|fundo|cor)(?:e?s)?(?![a-z])/)?.[1] ?? "", a = AVESSO.find(([re]) => re.test(`${assunto} ${adj}`.trim()));
    if (a) achou = true; return a ? a[1] : x;
  });
  return achou ? novas.join("") : null;
}
/** Pedidos em português ("menos chamativo", "letra mais fina") viram mudanças pontuais. O que não foi citado fica igual. */
export function adjust(spec: LogoSpec, request: string): Change {
  const r = muda(spec, request);
  // Nome e frase são da pessoa: "Bom Demais" não é reclamação.
  if (/^mudei (?:o nome|a frase)$/.test(r.did[0] ?? "")) return r;
  const direto = semQueixa(request); if (direto) return muda(spec, direto);
  return VAGO.test(` ${plain(request)} `) ? { ...r, vago: true } : r;
}
function muda(spec: LogoSpec, request: string): Change {
  const t = ` ${plain(request).replace(/cachorros?[ -]quentes?|hot[ -]dogs?/g, "hotdog")} `, did: string[] = [];
  let s: LogoSpec = structuredClone(spec), missed: string | undefined, aviso: string | undefined;
  // "Muda o nome para Casa Azul" troca o nome e mais nada: "azul" ali não é cor.
  const novo = request.match(/(?<![\p{L}])(nome|frase|slogan)\s*(?::|(?:para|pra|por)(?![\p{L}]))\s*["“']?(.*?)["”']?\s*$/iu);
  if (novo && /[\p{L}\p{N}]/u.test(novo[2]) && !/^(?:cima|baixo|perto|longe|mais|menos|outr|maiuscul|minuscul|letra|cursiv|negrito|ao lado|[oa] (?:lado|direita|esquerda|meio|centro))/.test(plain(novo[2])) && !daCor(plain(novo[2]))) {
    const nome = /nome/i.test(novo[1]); if (nome) s.name = novo[2].slice(0, 40).trim(); else s.tagline = novo[2].slice(0, 60).trim();
    return { spec: s, did: [nome ? "mudei o nome" : "mudei a frase"] };
  }
  // "Tira o vermelho" e "não quero azul" recusam a cor; o resto da frase pede.
  const lido = lePedido(request.replace(/(?<![\p{L}])(?:tir\p{L}*|remov\p{L}*)\s+(?:[oa]s?\s+)?/giu, "sem "));
  const has = (re: RegExp) => re.test(t);
  const say = (m: string) => did.push(m);
  const font = (ids: string[], m: string) => { const pool = ids.filter((f) => f !== s.font); s.font = pool[0]; if (SCRIPT_FONTS.has(s.font)) { s.letterCase = "original"; s.tracking = Math.max(0, Math.min(0.02, s.tracking)); } say(m); };
  const contato = has(/telefone|celular|whats|(?<![a-z])zap(?![a-z])|endereco|instagram|(?<![a-z])insta(?![a-z])|(?<![a-z])site(?![a-z])|e-?mail|horario/) && !has(/simbolo|icone|desenho/);
  if (contato) aviso = "Telefone, endereço e perfil não vão no logo: vão no cartão e na etiqueta. Preencha em Nome, “Telefone e dados para o cartão”.";
  if (has(/sombra|degrade|brilh|(?<![a-z])3d(?![a-z])|neon|metalic/)) aviso = "Aqui o logo não tem sombra, brilho nem degradê: assim ele também funciona no carimbo, no bordado e em uma cor só.";
  /** Só o nome aparece: o que mexe no símbolo não se vê. */
  const soNome = () => s.layout === "wordmark" || (s.mark.type === "none" && s.layout !== "badge" && s.layout !== "block"), umaCor = () => soNome() && !(s.accentWord && s.name.trim().includes(" "));
  const semSimbolo = () => (s.mark.type === "none" && s.layout !== "badge" ? "Este logo não tem símbolo. Escolha um em Símbolo." : s.layout === "wordmark" ? "Este logo está só com o nome. Peça “símbolo ao lado” para o desenho aparecer." : undefined);
  const byMood = (m: string) => FONTS.filter((f) => (f.mood as string[]).includes(m) && f.id !== s.font).map((f) => f.id);

  if (has(/sem (o )?(simbolo|desenho|icone|figura)|tir\w+ (o )?(simbolo|desenho|icone)|so (o )?(nome|as letras)/)) { s.mark = { type: "none" }; s.layout = s.layout === "badge" || s.layout === "block" ? s.layout : "wordmark"; say("tirei o símbolo"); }
  else if (has(/iniciais|monograma/)) { s.mark = { type: "monogram", text: "" }; if (s.shape === "none") s.shape = "circle"; if (s.layout === "wordmark") s.layout = "stacked"; say("troquei o símbolo pelas iniciais"); }
  else if (has(/abstrat|geometric/)) { s.mark = { type: "geo", kind: "petalas", seed: Math.floor(Math.random() * 9999) }; s.shape = "none"; if (s.layout === "wordmark") s.layout = "horizontal"; say("usei uma forma abstrata"); }
  else {
    const m = t.replace(/ quero (?:colocar|por|botar|ter|usar|que tenha|que tivesse|adicionar|incluir|inserir|acrescentar|desenhar) (?!n[ao]s? |em |de )| quero (?:um |o |meu )?logo (?:com|de) | quero (?:trocar|mudar|substituir) (?:(?:o |a )?[a-z]+ )?(?:por|para|pra) (?=(?:um|uma|o|a) )/, " coloca ").match(/(?<!nao |nem |combin[a-z]* )(coloc\w+|poe|bota|quero|usa\w*|troc\w+ (?:o |a )?\w+ por|com) ((?:um |uma |o |a )?(?:simbolo de |desenho de |icone de |figura de )?)([a-z ]{3,30})/);
    // "Quero passar confiança" não pede um passarinho: depois de "quero" vem verbo, a não ser que haja artigo.
    const verbo = !!m && m[1] === "quero" && !m[2] && /^[a-z]+(?:ar|er|ir)(?: |$)/.test(m[3]) && !/^(?:mar|bar|lar|solar|celular|mulher|hamburguer|burger|gamer|talher|colher|colar|radar)(?: |$)/.test(m[3]);
    // "quero o símbolo maior" fala do símbolo que já existe; "coloca uma tesoura" pede outro.
    const wants = m && !verbo && !contato && !(m[3].startsWith("cara de ") && (!m[2] || m[1] === "com")) && !/^(que|coisa|logo|tom|tons|pouco|letra|fonte|cor|cores|fundo|nome|simbolo|desenho|icone|circulo|escudo|selo|carimbo|maiuscul\w*|minuscul\w*|cursiv\w*|maior|menor|mais|menos|tudo|algo|jeito|estilo|ar|frase|slogan|quadrado|hexagono|escudo|borda|moldura|espaco|iniciais|outr[oa]s?|negrito|sombra|degrade|brilho|efeito)$/.test(m[3].split(" ")[0]) && !(daCor(m[3].split(" ")[0]) && lido.cores.length + lido.semCor.length) ? m[3].trim() : undefined;
    // "Bola de basquete" e "máquina de costura": a primeira palavra diz a família, a frase inteira escolhe qual.
    const familia = wants ? matchIcons(wants.split(" ")[0], 40, true) : [];
    const ic = wants ? (matchIcons(wants.split(/ (?:e|com|no|na|em|bem) /)[0], 40, true).find((i) => familia.includes(i)) ?? familia[0] ?? matchIcons(semInho(wants.split(" ")[0]), 1, true)[0] ?? matchIcons(wants.split(/ (?:e|com|no|na|em|bem) /)[0], 1, true)[0]) : undefined;
    if (wants && !ic) missed = comAcento(wants.split(/ (e|com|no|na|em|bem) /)[0], request);
    if (ic) { s.mark = { type: "icon", id: ic, look: s.mark.type === "icon" ? s.mark.look : "fill" }; if (s.layout === "wordmark") s.layout = "horizontal"; say("troquei o símbolo"); }
  }
  // "Não quero tesoura" num logo de tesoura: entram as iniciais.
  if (s.mark.type === "icon" && lido.semDesenho.has(s.mark.id)) { s.mark = { type: "monogram", text: "" }; if (s.shape === "none") s.shape = "circle"; say("troquei o símbolo pelas iniciais"); }
  if (has(/(simbolo|desenho|icone|figura)[a-z ]* maior|(aument|cresc)\w+ (o )?(simbolo|desenho|icone)/)) { if (semSimbolo()) aviso = semSimbolo(); else { s.markScale = Math.min(1.8, s.markScale * 1.25); say("aumentei o símbolo"); } }
  if (has(/(simbolo|desenho|icone|figura)[a-z ]* menor|diminu\w+ (o )?(simbolo|desenho|icone)/)) { if (semSimbolo()) aviso = semSimbolo(); else { s.markScale = Math.max(0.5, s.markScale * 0.8); say("diminuí o símbolo"); } }
  const nomeMaior = has(/(?<![a-z])(?:nome|letras?|texto) (?:bem |mais |um pouco |muito )*(?:maior|grande)|(?:aument|cresc)\w* (?:o |a |as )?(?:nome|letra|texto)/), nomeMenor = has(/(?<![a-z])(?:nome|letras?|texto) (?:bem |mais |um pouco |muito )*(?:menor|pequen)|diminu\w* (?:o |a |as )?(?:nome|letra|texto)/);
  if (nomeMaior || nomeMenor) {
    const alvo = nomeMaior ? Math.max(0.5, s.markScale * 0.8) : Math.min(1.8, s.markScale * 1.25);
    if (soNome() || (s.mark.type === "none" && s.layout !== "badge")) aviso = "O nome já ocupa o logo inteiro. O tamanho você escolhe onde for usar.";
    else if (s.layout === "badge") aviso = "No selo, o nome acompanha o círculo. Peça “símbolo ao lado” para o nome crescer.";
    else if (alvo === s.markScale) aviso = `O nome já está no ${nomeMaior ? "maior" : "menor"} tamanho para este formato.`;
    else { s.markScale = alvo; say(nomeMaior ? "deixei o nome maior perto do símbolo" : "deixei o nome menor perto do símbolo"); }
  }
  if (has(/(?:sem|tir\w+|remov\w+) (?:a |o )?(?:frase|slogan|subtitulo)/)) { if (s.tagline) { s.tagline = ""; say("tirei a frase"); } else aviso = "O logo já está sem frase."; }
  if (has(/mais espaco|separ|afast|respir/)) { s.tracking = Math.min(0.4, Math.max(s.layout === "badge" ? 0.03 : -1, s.tracking) + 0.05); s.gap = Math.min(2, s.gap * 1.25); say("abri os espaços"); }
  if (has(/mais (junto|proximo|apertad)|menos espaco|aproxim/)) { s.tracking = Math.max(-0.06, s.tracking - 0.04); s.gap = Math.max(0.3, s.gap * 0.8); say("aproximei as partes"); }
  if (has(/maiuscul/)) { s.letterCase = "upper"; say("pus em maiúsculas"); }
  else if (has(/minuscul/)) { s.letterCase = "lower"; say("pus em minúsculas"); }
  if (has(/cursiv|manuscrit|(?:escrita a|letra de) mao|caligraf/)) { font(["dancing-script", "pacifico", "yellowtail"], "usei letra cursiva"); s.letterCase = "original"; s.tracking = 0; }
  else if (has(/(letra|fonte)[a-z ]* (mais )?(fin|lev|delicad|elegant)/)) font(byMood("elegante"), "usei uma letra mais fina");
  else if (has(/(letra|fonte)[a-z ]* (mais )?(gross|fort|pesad|gord)|negrito/)) font(["archivo-black", "rubik", "alfa-slab-one"], "usei uma letra mais pesada");
  else if (has(/arredondad|(letra|fonte)[a-z ]* redond/)) font(["fredoka", "quicksand", "baloo-2"], "usei uma letra arredondada");
  else if (has(/(outra|troc\w+ (a )?|mud\w+ (a )?)(letra|fonte)/)) font(byMood(s.style), "troquei a letra");
  const jeito = s.font === spec.font && !has(/letra|fonte/) ? JEITOS.find(([re]) => new RegExp(`(?:mais|bem|jeito|estilo|ar|algo) (?:[a-z]+ )?(?:${re.source})`).test(t)) : undefined;
  if (jeito) { s.style = jeito[1]; if (/simples|minimalist|clean/.test(t)) s.detail = "none"; font(byMood(jeito[1]), `usei uma letra mais ${jeito[2]}`); }
  if (s.mark.type === "none" && has(/ao lado|horizontal|deitad|em cima|acima|empilhad|vertical/)) aviso = semSimbolo() ?? "Este selo não tem símbolo. Escolha um em Símbolo.";
  else if (has(/ao lado|horizontal|deitad/)) { s.layout = "horizontal"; say("pus o símbolo ao lado"); }
  else if (has(/em cima|acima|empilhad|vertical/)) { s.layout = "stacked"; say("pus o símbolo em cima"); }
  else if (has(/centraliz|no (?:meio|centro)/)) { if (s.layout === "horizontal") { s.layout = "stacked"; say("pus o símbolo em cima, no centro"); } else aviso = "O logo já está centralizado."; }
  const forma = (id: LogoSpec["shape"], m: string) => { const vazio = s.mark.type === "none"; s.shape = id; if (vazio) s.mark = { type: "monogram", text: "" }; if (s.layout === "wordmark") s.layout = "stacked"; say(vazio ? m.replace("pus", "pus as iniciais") : m); };
  // A recusa vem antes: "sem escudo" não pode pôr um escudo.
  if (has(/(?:sem|tir\w+|remov\w+) (?:[oae]ss?[ae] |[oa] )?(?:circulo|escudo|brasao|moldura|borda|quadrado|forma|contorno|hexagono|selo|carimbo|emblema)/)) {
    if (s.shape === "none" && s.layout !== "badge" && s.layout !== "block") aviso = "Este logo não tem forma em volta do símbolo.";
    else { s.shape = "none"; if (s.layout === "badge" || s.layout === "block") s.layout = s.mark.type === "none" ? "wordmark" : "stacked"; say("tirei a forma em volta"); }
  }
  else if (s.layout === "badge" && has(/carimbo|selo|emblema/)) aviso = "O logo já é um selo.";
  else if (has(/carimbo|selo|emblema/)) { s.layout = "badge"; if (s.shape === "none") s.shape = "ring"; say("montei como selo"); }
  else if (has(/escudo|brasao/)) forma("shield", "pus num escudo");
  else if (has(/(num|em um|dentro de um|com um|no) circulo/) || (has(/redond[oa]/) && !has(/letra|fonte|arredond/))) forma("circle", "pus num círculo");
  else if (has(/(num|em um|dentro de um|com um|no) quadrad|(?<![a-z])quadrado(?![a-z])/)) forma("squircle", "pus num quadrado");
  else if (has(/hexagon/)) forma("hexagon", "pus num hexágono");
  const c = s.colors;
  const nome = (id: string) => corDe(id)!.label.toLocaleLowerCase("pt-BR"), meio = () => 0.5;
  /** A cor pedida, no tom pedido, legível em cima do fundo dado. */
  const tinta = (id: string, bg: string) => { const p = palette(id, s.style, meio, isDark(bg), false, undefined, lido.tons[id]).primary; return contrast(p, bg) >= MIN_COR ? p : ensureContrast(p, bg, 3); };
  const parecida = (hex: string, id: string) => { const o = hexToOklch(hex), h = corDe(id)!; return id === "bege" ? o.l > 0.3 && o.c > 0.02 && o.c < 0.07 && Math.abs(o.h - h.h) < 8 : id === "preto" ? o.l < 0.36 && o.c < 0.03 : id === "cinza" ? o.l > 0.4 && o.l < 0.9 && o.c < 0.03 : o.c > 0.05 && Math.abs(((o.h - h.h + 540) % 360) - 180) < 18; };
  const base = corDoFundo(t), doFundo = base && base !== "branco" && lido.cores.includes(base) ? base : undefined, [pedida, par] = lido.cores.filter((x) => x !== doFundo);
  if (has(/preto e branco|branco e preto|sem cores/)) { s.colors = { bg: "#ffffff", primary: "#17181c", accent: "#6b6f78", text: "#17181c" }; say("pus em preto e branco"); return { spec: s, did, ...(missed ? { missed } : {}) }; }
  if (has(/(?<![a-z])(?:letras?|nome|texto) (?:em |bem |tod[ao] )*branc/)) { if (isDark(c.bg)) { s.colors = { ...c, text: "#ffffff" }; say("pus a letra branca"); } else { s.colors = variantColors(c, "dark"); say("pus a letra branca e escureci o fundo, para dar leitura"); } }
  else if (has(/invert\w*/)) { const bg = firme(c.primary), f = legivel(bg); s.colors = { bg, primary: contrast(c.bg, bg) >= 3 ? c.bg : f, accent: contrast(c.accent, bg) >= MIN_COR ? c.accent : f, text: contrast(c.bg, bg) >= LETRA ? c.bg : f }; say("inverti as cores"); }
  else if (has(/fundo (mais )?escur/) && !isDark(c.bg)) { s.colors = variantColors(c, "dark"); say("escureci o fundo"); }
  else if (has(/fundo (mais )?(clar|branc)/) && isDark(c.bg)) { s.colors = variantColors(c, "dark"); say("clareei o fundo"); }
  else if (has(/fundo (?:(?:todo|bem|na cor|cor) )*branc/)) {
    if (c.bg.toLowerCase() === "#ffffff") aviso = "O fundo já é branco.";
    else { s.colors = { bg: "#ffffff", primary: contrast(c.primary, "#ffffff") >= 3 ? c.primary : "#1a1d24", accent: contrast(c.accent, "#ffffff") >= MIN_COR ? c.accent : "#1a1d24", text: contrast(c.text, "#ffffff") >= LETRA ? c.text : "#1a1d24" }; say("pus fundo branco"); }
  }
  else if (has(/fundo transparente|(sem|tir\w+) (o )?fundo/)) aviso = "O logo já vem sem fundo no arquivo PNG. Aqui o fundo é só para você ver.";
  else if (doFundo) {
    // Bege, cinza e lilás de fundo são claros: no tom de letra virariam uma parede escura.
    const h = corDe(doFundo)!, tm = lido.tons[doFundo], suave = tm === "claro" || (!tm && ["bege", "cinza", "lilas"].includes(doFundo));
    const bg = doFundo === "preto" ? "#17181c" : suave ? oklch(0.9, Math.min(h.c, 0.05), h.h) : firme(palette(doFundo, s.style, meio, false, false, undefined, tm).primary), forte = legivel(bg);
    const fica = (x: string, min: number) => (contrast(x, bg) >= min ? x : forte);
    s.colors = { bg, primary: fica(c.primary, 3), accent: fica(c.accent, MIN_COR), text: fica(c.text, LETRA) }; say(`pus fundo ${nome(doFundo)}`);
  }
  if (pedida) {
    const c = s.colors, cor = tinta(pedida, c.bg), soLetra = has(/(?<![a-z])(letras?|nome|texto|escrita)(?![a-z])/) && !has(/simbolo|desenho|icone|tudo|logo/), soSimbolo = has(/simbolo|desenho|icone/) && !has(/(?<![a-z])(letras?|nome|texto|tudo)(?![a-z])/);
    // A letra precisa passar no teste do próprio app: cor clara demais escurece, e a pessoa fica sabendo.
    const naLetra = (x: string) => ensureContrast(x, c.bg, LETRA + 0.1), tom = contrast(cor, c.bg) < LETRA ? ` mais ${isDark(c.bg) ? "claro" : "escuro"}, para dar leitura` : "";
    if (soLetra) { s.colors = { ...c, text: naLetra(cor) }; say(`pus a letra em ${nome(pedida)}${tom}`); }
    else if (soSimbolo && semSimbolo()) aviso = semSimbolo();
    else if (soSimbolo) { s.colors = { ...c, primary: cor }; say(`pus o símbolo em ${nome(pedida)}`); }
    else {
      const h = corDe(pedida)!, escura = oklch(0.26, Math.min(0.07, h.c), h.h);
      // Só com o nome na tela, a cor pedida tem que ir para ele: no símbolo ninguém veria.
      if (!par && umaCor()) { s.colors = { ...c, primary: cor, text: naLetra(cor) }; say(`mudei para ${nome(pedida)}${tom}`); }
      else if (!par) { s.colors = { ...c, primary: cor, text: isDark(c.bg) || contrast(escura, c.bg) < LETRA ? c.text : escura }; say(`mudei para ${nome(pedida)}`); }
      else if (sobreCor(s) || (s.mark.type === "none" && !s.name.trim().includes(" "))) { s.colors = { ...c, primary: cor, accent: tinta(par, c.bg), text: naLetra(cor) }; say(`mudei para ${nome(pedida)}: este formato mostra uma cor só`); }
      else {
        // As duas cores têm que aparecer: a que se lê melhor vai no nome e a outra no símbolo (ou na última palavra).
        const outra = tinta(par, c.bg), [letra, simbolo] = contrast(cor, c.bg) >= contrast(outra, c.bg) ? [cor, outra] : [outra, cor];
        s.colors = { ...c, primary: simbolo, accent: simbolo, text: naLetra(letra) }; if (s.mark.type === "none") s.accentWord = true;
        say(`mudei para ${nome(pedida)} e ${nome(par)}`);
      }
    }
  }
  for (const id of lido.semCor) {
    if (pedida === id || !corDe(id)) continue;
    const c = s.colors, ruim = (["bg", "primary", "text", "accent"] as const).filter((k) => parecida(c[k], id)); if (!ruim.length) { aviso = `O ${nome(id)} já não está no logo.`; continue; }
    // Sai a cor recusada e entra a primeira que não foi recusada nem já está no logo.
    const nova = ["azul", "verde", "laranja", "roxo", "marrom"].find((x) => !lido.semCor.includes(x) && ![c.primary, c.accent, c.bg].some((h) => parecida(h, x))) ?? ["azul", "verde", "laranja", "roxo", "marrom", "cinza", "preto"].find((x) => !lido.semCor.includes(x))!;
    const bg = ruim.includes("bg") ? "#ffffff" : c.bg, ok = (x: string, min: number) => (contrast(x, bg) >= min ? x : isDark(bg) ? "#ffffff" : "#1a1d24");
    s.colors = { bg, primary: ruim.includes("primary") ? tinta(nova, bg) : ok(c.primary, MIN_COR), accent: ruim.includes("accent") ? tinta(ruim.includes("primary") ? "cinza" : nova, bg) : ok(c.accent, MIN_COR), text: ruim.includes("text") ? ensureContrast(isDark(bg) ? "#ffffff" : id === "preto" ? oklch(0.36, 0.09, hexToOklch(c.primary).h) : "#1a1d24", bg, LETRA + 0.1) : ok(c.text, 4.5) };
    say(`tirei o ${nome(id)}`);
  }
  /** Muda o tom do que aparece: num logo só com o nome, é a letra. */
  const tons = (f: (x: string, min: number) => string, min: number, letra = s.colors.text) => { const c = s.colors; s.colors = { ...c, primary: f(c.primary, min), accent: f(c.accent, min), ...(umaCor() ? { text: f(letra, LETRA + 0.1) } : {}) }; };
  if (!has(/fundo/) && has(/mais (escur|clar)/)) {
    const d = has(/mais escur/) ? -0.12 : 0.1, fundo = s.colors.bg;
    tons((x, min) => { const o = hexToOklch(x); return ensureContrast(oklch(Math.min(0.92, Math.max(0.2, o.l + d)), o.c, o.h), fundo, min); }, MIN_COR); say(d < 0 ? "escureci as cores" : "clareei as cores");
  }
  if (has(/menos (chamativ|forte|vibrante|colorid)|mais (discret|suave|sobri|serio)/)) {
    const fundo = s.colors.bg; tons((x, min) => { const o = hexToOklch(x); return ensureContrast(oklch(o.l, o.c * 0.55, o.h), fundo, min); }, 3); s.detail = "none";
    say("suavizei as cores");
  }
  if (has(/mais (chamativ|vibrante|viv|alegre)|(?<!menos )colorid/)) {
    // Letra quase preta não tem cor para avivar: usa a cor do logo.
    const fundo = s.colors.bg; tons((x, min) => { const o = hexToOklch(x); return ensureContrast(oklch(o.l, Math.min(0.24, Math.max(0.12, o.c * 1.5)), o.h), fundo, min); }, 3, hexToOklch(s.colors.text).c < 0.03 ? s.colors.primary : s.colors.text);
    say("deixei as cores mais vivas");
  }
  if (did.length || missed || aviso) return { spec: s, did, ...(missed ? { missed } : {}), ...(aviso ? { aviso } : {}) };
  // Nada mudou: talvez a pessoa peça "outra", sem dizer qual, ou só esteja dizendo o que achou.
  const outra = (que: string) => has(new RegExp(`(?:outr[oa]s?|troc\\w*|troqu\\w*|mud\\w*|(?:nao |des)gost\\w* d?|nova?) ?(?:de |[oae]ss?[ae] |[oa]s? )?(?:${que})`));
  if (outra("cor(?:es)?(?![a-z])")) return { spec, did, pede: "cores" };
  if (outra("simbolo|desenho|icone|figura")) return { spec, did, pede: "simbolo" };
  if (outra("letra|fonte") || has(/(letra|fonte) (?:mais )?(?:bonita|legal|diferente)/)) return { spec, did, pede: "letra" };
  if (outra("formato|jeito|posicao|forma(?![a-z])|modelo")) return { spec, did, pede: "formato" };
  if (has(/nao gost|desgost|fei[oa]|horrivel|ruim|estranh|bonit|melhor/)) return { spec, did, vago: true, aviso: "O que mudar primeiro? Toque em Outras cores, Outra letra, Outro símbolo ou Outro formato, aqui em cima." };
  if (has(/gostei|perfeit|lind[oa]|amei|otim[oa]|show/)) return { spec, did, vago: true, aviso: "Que bom! Toque em Baixar para ver os arquivos." };
  if (/ que tal (?:um|uma|o|a) /.test(t)) return muda(spec, request.replace(/que tal/i, "coloca"));
  return { spec, did };
}
