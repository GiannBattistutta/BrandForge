import type { StyleId } from "./types";
import { plain } from "./search";

/** Dentro de cada finalidade há negócios muito diferentes: barbearia e manicure são "Beleza", mas não
 *  dividem símbolo nem frase. Quando o texto revela o nicho, ele manda; senão, vale o repertório geral. */
export type Niche = { purpose: string; words: string[]; icons: string[]; tags: string[]; styles?: StyleId[]; hues?: number[] };
export const NICHES: Niche[] = [
  { purpose: "beleza", words: ["barbearia", "barbeiro", "barba", "navalha", "barber"], icons: ["scissors", "crown-simple", "lightning", "skull", "star"], tags: ["barbearia", "cabelo e barba", "barbearia de bairro"], styles: ["classico", "marcante", "artesanal"], hues: [25, 255, 60] },
  { purpose: "beleza", words: ["cabelo", "cabeleireira", "cabeleireiro", "salao", "cachos", "tranca", "penteado"], icons: ["hair-dryer", "scissors", "sparkle", "flower"], tags: ["salão de beleza", "cabelo e cuidado", "estúdio de cabelo"] },
  { purpose: "beleza", words: ["unha", "manicure", "esmalteria", "nail"], icons: ["sparkle", "flower-tulip", "diamond", "heart", "star-four"], tags: ["esmalteria", "unhas e cuidado", "nail designer"] },
  { purpose: "beleza", words: ["sobrancelha", "cilios", "maquiagem", "maquiadora", "estetica", "micropigmentacao"], icons: ["eye", "sparkle", "flower-lotus", "star-four"], tags: ["estética", "olhar e beleza", "maquiagem"] },
  { purpose: "beleza", words: ["brecho", "roupa", "moda", "camiseta", "vestido", "alfaiat", "costura", "costureira", "lingerie"], icons: ["coat-hanger", "dress", "t-shirt", "needle", "tote", "scissors"], tags: ["moda", "roupas e acessórios", "feito sob medida"] },
  { purpose: "beleza", words: ["joia", "semijoia", "bijuteria", "anel", "aliancas", "relojoaria"], icons: ["diamond", "sparkle", "crown-simple", "star-four", "infinity"], tags: ["joias", "semijoias", "joalheria"], styles: ["elegante", "classico", "limpo"] },
  { purpose: "beleza", words: ["tatuagem", "tatuador", "tattoo", "piercing"], icons: ["skull", "sword", "rocket", "feather", "lightning", "eye"], tags: ["tatuagem", "estúdio de tatuagem"], styles: ["marcante", "artesanal", "classico"] },
  { purpose: "comida", words: ["bolo", "doce", "confeitaria", "brigadeiro", "docinho", "doceria", "brownie", "sobremesa", "cupcake"], icons: ["cake", "cookie", "cherries", "heart", "ice-cream"], tags: ["doces artesanais", "bolos e doces", "confeitaria"] },
  { purpose: "comida", words: ["pizza", "pizzaria"], icons: ["pizza", "fire", "chef-hat", "leaf"], tags: ["pizzaria", "forno a lenha"] },
  { purpose: "comida", words: ["hamburguer", "burger", "lanche", "lanchonete", "hamburgueria", "hot dog", "cachorro-quente"], icons: ["hamburger", "fire", "beer-stein", "fork-knife"], tags: ["hambúrguer na brasa", "lanches", "hamburgueria"], styles: ["marcante", "divertido", "artesanal"] },
  { purpose: "comida", words: ["cafe", "cafeteria", "coffee"], icons: ["coffee", "coffee-bean", "cookie", "sun-horizon"], tags: ["café e prosa", "cafeteria", "cafés especiais"], hues: [55, 150, 25] },
  { purpose: "comida", words: ["padaria", "pao", "paes", "panificadora"], icons: ["bread", "grains", "sun-horizon", "chef-hat"], tags: ["padaria", "pães artesanais"], hues: [55, 25, 85] },
  { purpose: "comida", words: ["acai", "sorvete", "sorveteria", "picole", "suco", "gelato"], icons: ["ice-cream", "popsicle", "cherries", "orange", "leaf"], tags: ["sorveteria", "gelado e natural", "sorvetes"] },
  { purpose: "comida", words: ["churrasco", "churrascaria", "espetinho", "espeto", "carnes", "acougue"], icons: ["fire", "cow", "fork-knife", "chef-hat"], tags: ["churrasco", "carnes na brasa"], styles: ["marcante", "classico", "artesanal"], hues: [25, 55] },
  { purpose: "comida", words: ["bar", "boteco", "cerveja", "cervejaria", "chope", "drinks"], icons: ["beer-stein", "martini", "fire", "music-notes"], tags: ["bar e petiscos", "cervejaria", "drinks"], styles: ["marcante", "classico", "divertido"] },
  { purpose: "comida", words: ["vinho", "vinicola", "adega"], icons: ["wine", "leaf", "cherries"], tags: ["vinhos", "adega"], styles: ["elegante", "classico"], hues: [15, 350] },
  { purpose: "comida", words: ["sushi", "japones", "peixe", "peixaria", "frutos do mar", "poke"], icons: ["fish", "shrimp", "bowl-food", "waves"], tags: ["cozinha japonesa", "peixes e frutos do mar"], hues: [25, 195, 255] },
  { purpose: "comida", words: ["marmita", "comida caseira", "restaurante", "quentinha", "buffet", "chef"], icons: ["cooking-pot", "fork-knife", "chef-hat", "bowl-food", "leaf"], tags: ["comida caseira", "restaurante", "marmitas"] },
  { purpose: "saude", words: ["dentista", "odonto", "dental", "ortodont"], icons: ["tooth", "sparkle", "shield"], tags: ["odontologia", "clínica dental"], hues: [195, 255] },
  { purpose: "saude", words: ["psicolog", "terapia", "terapeuta", "saude mental", "psicanal"], icons: ["brain", "leaf", "infinity", "heart", "chat-circle"], tags: ["psicologia", "psicologia e terapia"], styles: ["limpo", "elegante"] },
  { purpose: "saude", words: ["academia", "personal", "crossfit", "musculacao", "treino", "fitness"], icons: ["barbell", "lightning", "person-simple-run", "fire", "target"], tags: ["treinamento", "personal trainer", "academia"], styles: ["marcante", "tech", "limpo"], hues: [25, 55, 255] },
  { purpose: "saude", words: ["yoga", "ioga", "pilates", "meditacao", "massagem", "massoterapia", "reiki", "spa"], icons: ["flower-lotus", "person-simple-tai-chi", "yin-yang", "waves", "leaf"], tags: ["yoga e bem-estar", "pilates", "massoterapia"], styles: ["elegante", "limpo", "artesanal"] },
  { purpose: "saude", words: ["nutricao", "nutricionista", "dieta"], icons: ["carrot", "leaf", "orange", "bowl-food"], tags: ["nutrição"], hues: [145, 55] },
  { purpose: "saude", words: ["fisioterapia", "medico", "medica", "clinica medica", "enfermagem", "farmacia"], icons: ["heartbeat", "stethoscope", "first-aid", "pill", "hand-heart"], tags: ["cuidado e saúde", "clínica"], hues: [195, 255, 145] },
  { purpose: "profissional", words: ["advogad", "advocacia", "juridic", "direito"], icons: ["scales", "gavel", "shield", "briefcase"], tags: ["advocacia", "advocacia e consultoria"], styles: ["classico", "elegante", "limpo"], hues: [255, 60, 160] },
  { purpose: "profissional", words: ["arquitet", "design de interiores", "interiores"], icons: ["pencil-ruler", "buildings", "house-line", "cube"], tags: ["arquitetura", "arquitetura e interiores"], styles: ["limpo", "elegante"] },
  { purpose: "profissional", words: ["fotograf", "filmmaker", "videomaker"], icons: ["camera", "film-slate", "eye", "sun-horizon"], tags: ["fotografia", "foto e vídeo"] },
  { purpose: "profissional", words: ["contador", "contabil", "financeir", "consultoria"], icons: ["chart-line-up", "briefcase", "chart-bar", "piggy-bank"], tags: ["contabilidade", "consultoria"], hues: [255, 160] },
  { purpose: "loja", words: ["mecanica", "oficina mecanica", "auto center", "carro", "moto", "borracharia", "lava jato"], icons: ["car-profile", "wrench", "motorcycle", "engine", "gear-six"], tags: ["centro automotivo", "oficina mecânica"], styles: ["marcante", "classico", "tech"], hues: [25, 255, 55] },
  { purpose: "loja", words: ["construcao", "construtora", "reforma", "pedreiro", "engenharia", "obra"], icons: ["hard-hat", "hammer", "buildings", "house-line"], tags: ["construção e reforma", "engenharia"], styles: ["marcante", "limpo"], hues: [55, 255] },
  { purpose: "loja", words: ["eletricista", "encanador", "marido de aluguel", "manutencao", "ar condicionado"], icons: ["wrench", "plug", "toolbox", "lightning", "drop"], tags: ["manutenção e reparos", "serviços elétricos"], hues: [55, 255] },
  { purpose: "loja", words: ["imobiliaria", "imoveis", "corretor", "corretora"], icons: ["house-line", "key", "buildings", "map-pin"], tags: ["imóveis", "corretor de imóveis"], hues: [255, 160, 25] },
  { purpose: "loja", words: ["floricultura", "flores", "jardinagem", "paisagismo", "plantas"], icons: ["flower-tulip", "potted-plant", "leaf", "flower", "plant"], tags: ["floricultura", "flores e plantas"], styles: ["artesanal", "elegante"], hues: [145, 350] },
  { purpose: "loja", words: ["limpeza", "faxina", "diarista", "lavanderia"], icons: ["spray-bottle", "sparkle", "broom", "drop"], tags: ["limpeza", "casa limpa"], hues: [195, 255] },
  { purpose: "loja", words: ["croche", "artesanato", "bordado", "ceramica", "vela", "macrame", "sabonete"], icons: ["yarn", "needle", "hand-heart", "fire", "flower"], tags: ["feito à mão", "arte em casa"], styles: ["artesanal", "elegante", "divertido"] },
  { purpose: "loja", words: ["viagem", "viagens", "turismo", "excursao", "pousada", "hotel"], icons: ["airplane-tilt", "compass", "suitcase-rolling", "tree-palm", "sun-horizon"], tags: ["viagens e turismo", "pousada"], hues: [195, 255, 55] },
  { purpose: "loja", words: ["livraria", "sebo", "papelaria", "livros"], icons: ["book-open", "book-bookmark", "pencil", "feather"], tags: ["livraria", "papelaria"] },
  { purpose: "canal", words: ["gamer", "gameplay", "games", "twitch", "minecraft", "stream"], icons: ["game-controller", "joystick", "ghost", "sword", "skull"], tags: ["gameplay", "ao vivo"], styles: ["tech", "marcante", "divertido"], hues: [300, 195, 25] },
  { purpose: "canal", words: ["podcast", "entrevistas", "bate-papo"], icons: ["microphone", "headphones", "chat-circle", "broadcast"], tags: ["o podcast", "conversa sem pressa"] },
  { purpose: "time", words: ["futebol", "varzea", "pelada", "society", "futsal"], icons: ["soccer-ball", "shield-star", "trophy", "crown"], tags: ["futebol de várzea", "futebol clube"] },
  { purpose: "time", words: ["volei", "beach tennis", "tenis"], icons: ["volleyball", "tennis-ball", "sun", "trophy"], tags: ["vôlei", "clube"] },
  { purpose: "time", words: ["corrida", "corredores", "pedal", "ciclismo", "bike"], icons: ["person-simple-run", "bicycle", "mountains", "lightning"], tags: ["grupo de corrida", "pedal"] },
  { purpose: "time", words: ["luta", "jiu-jitsu", "muay thai", "boxe", "karate", "judo"], icons: ["boxing-glove", "yin-yang", "shield", "fire"], tags: ["artes marciais", "centro de treinamento"], styles: ["marcante", "classico"] },
];
const norm = NICHES.map((n) => ({ n, words: n.words.map(plain) }));
/** Palavra curta só vale inteira ("bar" não casa com "barato"); longa aceita variação ("advogad…"). */
export function nicheOf(text: string): Niche | undefined {
  const t = ` ${plain(text).replace(/[^a-z0-9-]+/g, " ")} `;
  const score = (ws: string[]) => ws.reduce((s, w) => s + ((w.length < 6 ? new RegExp(` ${w}s? `).test(t) : t.includes(` ${w}`)) ? w.length : 0), 0);
  const best = norm.map((x) => [x.n, score(x.words)] as const).reduce((a, b) => (b[1] > a[1] ? b : a));
  return best[1] ? best[0] : undefined;
}
