import { cheio, elipse, furo, gira, linha, peca, poli, ponto, ret } from "./formas.mjs";
/** Haste solta: no cheio tem 16; no contorno, a grossura do traço. `volta` refaz o caminho ao contrário, quando é curvo. */
const haste = (d, volta = "") => [cheio(d + volta, { so: "fill" }), linha(d, { so: "line duo" })];
/** Peça que fica sem a segunda cor (forminha, palha, osso). */
const branca = (d, so = "fill line") => [peca(d, { so }), furo(d, { so: "duo" })];
/** Dobra da forminha: no cheio para antes do fundo; no contorno vai até ele. */
const dobra = (x0, y0, x1, y1) => { const k = (y1 - 20 - y0) / (y1 - y0); return [linha(`M${x0} ${y0}L${x1} ${y1}`, { so: "line duo" }), linha(`M${x0} ${y0}L${x0 + (x1 - x0) * k} ${y1 - 20}`, { so: "fill" })]; };
/** `gomos` ondas sobre um arco de raio r, do ângulo a0 ao a1. */
const borda = (x, y, r, gomos, a0, a1) => {
  const t = (v) => Math.round(v * 100) / 100, p = (k) => { const a = ((a0 + ((a1 - a0) / gomos) * k) * Math.PI) / 180; return [t(x + r * Math.cos(a)), t(y + r * Math.sin(a))]; };
  const q = t(Math.hypot(p(1)[0] - p(0)[0], p(1)[1] - p(0)[1]) * 0.58);
  return `M${p(0).join(" ")}` + Array.from({ length: gomos }, (_, i) => `A${q} ${q} 0 0 1 ${p(i + 1).join(" ")}`).join("");
};
/** Casca do abacaxi: dois pares de diagonais de borda a borda da elipse. `sobra` passa da borda. */
const rede = (x, y, rx, ry, vao, sobra = 0) => [1, -1].flatMap((s) => [vao, -vao].map((o) => {
  const a = 1 / rx ** 2 + 1 / ry ** 2, b = (2 * o) / ry ** 2, r = Math.sqrt(b * b - 4 * a * ((o * o) / ry ** 2 - 1)), t = (v) => Math.round(v * 100) / 100;
  const [u, v] = [(-b - r) / (2 * a) - sobra, (-b + r) / (2 * a) + sobra];
  return `M${t(x + s * u)} ${t(y + u + o)}L${t(x + s * v)} ${t(y + v + o)}`;
})).join("");
/** Tira ondulada de arcos iguais, desenhada ao contrário: dentro de uma forma cheia, abre um risco branco também no contorno. */
const tira = (x, y, passo, voltas, h) => {
  const t = (v) => Math.round(v * 100) / 100, R = passo / Math.SQRT2, k = h / Math.SQRT2, i = [...Array(voltas).keys()], p = (j, s) => `${t(x + passo * j + (j % 2 ? -s : s) * k)} ${t(y + s * k)}`;
  const arco = (j, s, fim) => `A${t(R + (j % 2 ? s : -s) * h)} ${t(R + (j % 2 ? s : -s) * h)} 0 0 ${j % 2 === (s > 0 ? 0 : 1) ? 1 : 0} ${p(fim, s)}`, ponta = `A${h} ${h} 0 0 0 `;
  return `M${p(0, 1)}${i.map((j) => arco(j, 1, j + 1)).join("")}${ponta}${p(voltas, -1)}${i.reverse().map((j) => arco(j, -1, j)).join("")}${ponta}${p(0, 1)}Z`;
};
/** Bolinhas ao contrário: dentro de um buraco, voltam a ser massa. */
const avesso = (...bolas) => bolas.map(([x, y, r]) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`).join("");
/** Pingo redondo do contorno, com a largura dada. */
const pingo = (x, y, w) => linha(`M${x} ${y}h0`, { so: "line duo", w });
/** As três sementes da rodela de banana. */
const sementes = (x, y, d, r) => [[x, y - d, r], [x - d * 0.87, y + d / 2, r], [x + d * 0.87, y + d / 2, r]];
/** Grão de trigo: folha gorda da base (x, y) até a ponta, para fora e para cima. `g` é a barriga; `w` negativo vira para a direita. */
const grao = (x, y, w, h, g) => `M${x} ${y}C${x - w * g} ${y} ${x - w} ${y - h * (1 - g)} ${x - w} ${y - h}C${x - w * (1 - g)} ${y - h} ${x} ${y - h * g} ${x} ${y}Z`;
export default [
  { id: "coxinha", tags: "coxinha salgado salgadinho frango fritura lanchonete boteco", camadas: [
    peca("M128 26C134 50 152 68 180 86A27 27 0 0 0 172 131A29 29 0 0 0 215 156V160C215 208 180 232 128 232C76 232 41 208 41 160C41 104 114 82 128 26Z"),
    ponto(elipse(120, 116, 9)), ponto(elipse(88, 150, 9)), ponto(elipse(134, 162, 9)), ponto(elipse(102, 194, 9)), ponto(elipse(162, 196, 9)),
  ] },
  { id: "brigadeiro", tags: "brigadeiro docinho doce confeitaria doceira granulado chocolate", camadas: [
    peca(elipse(128, 101, 76)),
    linha("M84 92L92 82", { w: 14 }), linha("M112 58L124 54", { w: 14 }), linha("M148 60L157 69", { w: 14 }), linha("M122 100L134 96", { w: 14 }), linha("M172 92L168 103", { w: 14 }),
    ...branca(poli([[28, 142], [53, 162], [78, 146], [103, 162], [128, 146], [153, 162], [178, 146], [203, 162], [228, 142], [204, 232], [52, 232]], 8)),
    linha("M78 146L90 232M128 146V232M178 146L166 232", { so: "line duo" }), linha("M81 168L87 211M128 168V211M175 168L169 211", { so: "fill" }),
  ] },
  { id: "cupcake", tags: "cupcake bolinho muffin confeitaria bolo doce glacê", camadas: [
    ...branca(poli([[52, 140], [204, 140], [184, 232], [72, 232]], 10)), ...dobra(102, 150, 108, 232), ...dobra(154, 150, 148, 232),
    peca("M56 154A25 25 0 0 1 56 104H62A22 22 0 0 1 80 68C98 66 108 60 116 54H140C148 60 158 66 176 68A22 22 0 0 1 194 104H200A25 25 0 0 1 200 154Z"),
    linha("M62 104C92 112 124 110 146 100"),
    peca(elipse(128, 36, 12), { so: "fill" }), cheio(elipse(128, 38, 18), { so: "line duo" }),
  ] },
  { id: "espetinho", tags: "espetinho espeto churrasco churrasqueiro churrascaria carne grelha boteco", camadas: [
    ...haste(gira("M128 -22V276", 45)),
    ...[[[86, 10], [164, 6], [170, 52], [90, 52]], [[84, 90], [168, 90], [172, 134], [88, 134]], [[88, 172], [170, 172], [166, 218], [86, 214]]].flatMap((q) => [cheio(gira(poli(q, 18), 45), { so: "fill" }), peca(gira(poli(q, 18), 45), { so: "line duo" })]),
  ] },
  { id: "cachorro-quente", tags: "hotdog dogão salsicha lanche lanchonete food", camadas: [
    peca(gira(ret(36, 48, 184, 160, 54), -45), { so: "fill duo" }), peca(gira(ret(33, 42, 190, 172, 60), -45), { so: "line" }),
    ...branca(gira(ret(-2, 90, 260, 76, 38), -45), "fill"),
    linha(gira("M42 128C54 115 66 115 78 128S102 141 114 128S138 115 150 128S174 141 186 128S206 116 214 121", -45), { so: "fill duo", w: 16 }),
    cheio(gira(ret(0, 94, 256, 68, 34) + tira(56, 128, 36, 4, 9), -45), { so: "line" }), // no contorno a salsicha é cheia: com tudo em linha, pão e salsicha pesavam igual
  ] },
  { id: "milho", tags: "milho espiga pamonha curau junina roça milharal corn", camadas: [
    peca("M68 200V112C68 60 98 22 128 22C158 22 188 60 188 112V200Z"),
    linha("M106 0V220M150 0V220M50 64H206M50 102H206", { so: "fill" }),
    linha("M109 30V204M147 30V204M74 76Q128 88 182 76M68 118Q128 130 188 118", { so: "line duo", w: 12 }),
    ...branca("M44 146C88 150 122 178 128 216C134 178 168 150 212 146C212 204 180 235 128 235C76 235 44 204 44 146Z"),
  ] },
  { id: "abacaxi", tags: "abacaxi fruta suco hortifruti tropical pineapple", camadas: [
    peca("M100 106C92 92 72 87 46 88C56 68 74 59 94 64C92 48 86 37 72 26C94 26 108 36 116 50C118 37 122 28 128 20C134 28 138 37 140 50C148 36 162 26 184 26C170 37 164 48 162 64C182 59 200 68 210 88C184 87 164 92 156 106Z", { so: "fill" }),
    peca(elipse(128, 170, 66), { so: "fill" }), linha(rede(128, 170, 66, 66, 32, 8), { so: "fill" }), // no cheio a fruta passa na frente da coroa: a borda de cima sai limpa
    peca(elipse(128, 166, 66, 68), { so: "line duo" }), linha(rede(128, 166, 66, 68, 27), { so: "line duo", w: 14 }),
    ...branca("M100 102C74 100 52 82 44 48C70 46 90 54 104 70C106 50 114 32 128 20C142 32 150 50 152 70C166 54 186 46 212 48C204 82 182 100 156 102Z", "line"), // três folhas largas: com cinco, o traço do contorno entope
  ] },
  { id: "morango", tags: "morango fruta hortifruti geleia confeitaria strawberry", camadas: [
    peca("M128 234C104 234 36 182 36 120C36 84 60 66 90 66C106 66 120 72 128 76C136 72 150 66 166 66C196 66 220 84 220 120C220 182 152 234 128 234Z"),
    furo("M51.75 79.5C61.5 70.5 75 66 90 66C106 66 120 72 128 76C136 72 150 66 166 66C181 66 194.5 70.5 204.25 79.5C198 104 188 114 176 118C166 116 158 110 152 101C146 116 138 128 128 136C118 128 110 116 104 101C98 110 90 116 80 118C68 114 58 104 51.75 79.5Z", { so: "duo" }),
    linha("M51.75 79.5C58 104 68 114 80 118C90 116 98 110 104 101C110 116 118 128 128 136C138 128 146 116 152 101C158 110 166 116 176 118C188 114 198 104 204.25 79.5", { so: "line" }),
    linha("M44 56C52 96 66 114 80 118C90 116 98 110 104 101C110 116 118 128 128 136C138 128 146 116 152 101C158 110 166 116 176 118C190 114 204 96 212 56", { so: "fill" }),
    ponto(elipse(78, 152, 7, 10), { esp: 1 }), ponto(elipse(104, 176, 7, 10), { esp: 1 }), ponto(elipse(128, 202, 7, 10)),
    ...haste("M128 72C128 46 134 32 148 24", "C134 32 128 46 128 72"),
  ] },
  { id: "uva", tags: "uva cacho vinho vinícola parreira fruta suco grape", camadas: [
    peca("M130 54C136 30 160 16 204 20C200 48 172 64 130 54Z", { so: "fill" }),
    ...[[62, 100], [128, 100], [194, 100], [95, 157], [161, 157], [128, 214]].map(([x, y]) => peca(elipse(x, y, 18), { so: "fill" })),
    ...[[72, 107], [128, 107], [184, 107], [100, 155.5], [156, 155.5], [128, 204]].map(([x, y]) => peca(elipse(x, y, 28), { so: "line duo" })),
    cheio("M126 54C123 40 113 30 98 24C113 30 123 40 126 54", { so: "fill" }), linha("M128 60C128 42 116 30 98 24", { so: "line duo" }),
    ...branca("M128 68C130 36 156 18 206 22C204 56 176 78 128 68Z", "line"),
  ] },
  { id: "coxa-de-frango", tags: "coxa frango galeto assado frito galinha churrasco", camadas: [
    ...branca(gira("M108 180V208A22 22 0 1 0 128 243A22 22 0 1 0 148 208V180Z", 45)),
    peca(gira("M128 14C172 14 196 46 196 84C196 128 158 138 152 176C150 192 106 192 104 176C98 138 60 128 60 84C60 46 84 14 128 14Z", 45)),
    linha(gira("M94 84C94 64 106 48 124 46", 45)),
  ] },
  { id: "batata-frita", tags: "batata batatinha frita porção lanche lanchonete food fries", camadas: [
    ...[[51, 64], [97, 28], [143, 44], [189, 72]].map(([x, y]) => peca(ret(x, y, 16, 120, 4), { so: "fill" })),
    ...[[48, 64], [88, 28], [128, 48], [168, 72]].map(([x, y]) => peca(ret(x, y, 40, 120, 4), { so: "line duo" })),
    ...branca("M40 120C35 120 31 124 32 129L52 224A10 10 0 0 0 62 232H194A10 10 0 0 0 204 224L224 129C225 124 221 120 216 120C196 120 184 156 128 156C72 156 60 120 40 120Z"),
  ] },
  { id: "cuia", tags: "cuia chimarrão mate ervateira gaúcho tererê", camadas: [
    cheio("M60 74C54 62 58 52 68 48C74 36 92 32 102 40C114 34 130 40 134 52C146 54 154 62 156 74Z", { so: "fill" }), cheio("M148 66L182 26H222H182Z", { so: "fill" }),
    linha("M30 78H190", { so: "fill", w: 12 }), cheio("M46 92H174C181 92 183 99 178 104C166 114 154 120 154 134C154 150 186 154 186 186C186 218 152 238 110 238C68 238 34 218 34 186C34 154 66 150 66 134C66 120 54 114 42 104C37 99 39 92 46 92Z", { so: "fill" }), // erva e bomba são uma massa só; o vão fica entre elas e a boca
    ...branca("M52 92A24 24 0 0 1 58 52A22 22 0 0 1 96 36A20 20 0 0 1 124 60A20 20 0 0 1 140 92Z", "line"),
    linha("M156 92L188 26H224", { so: "line duo" }),
    peca("M46 92H174C181 92 183 99 178 104C166 114 154 120 154 134C154 150 186 154 186 186C186 218 152 238 110 238C68 238 34 218 34 186C34 154 66 150 66 134C66 120 54 114 42 104C37 99 39 92 46 92Z", { so: "line duo" }),
    ponto(gira("M74 188C83 175 96 168 110 168C124 168 137 175 146 188C137 201 124 208 110 208C96 208 83 201 74 188Z", -36, 110, 188)),
  ] },
  { id: "pastel", tags: "pastel pastelaria pasteleiro salgado fritura feira empanada", camadas: [
    peca(gira(borda(125, 168, 99, 7, 180, 360) + "V180A16 16 0 0 1 208 196H42A16 16 0 0 1 26 180Z", -20, 128, 134)),
    linha(gira("M72 156A54 54 0 0 1 178 156", -20, 128, 134)),
  ] },
  { id: "trigo", tags: "trigo espiga padaria padeiro pão panificadora farinha moinho cereal integral wheat", camadas: [
    linha("M128 60V236", { so: "line duo" }),
    peca("M128 78C114 68 107 59 107 49C107 37 117 27 128 15C139 27 149 37 149 49C149 59 142 68 128 78Z", { so: "fill" }),
    peca("M128 76C104 66 98 58 98 46C98 34 112 24 128 18C144 24 158 34 158 46C158 58 152 66 128 76Z", { so: "line duo" }),
    ...[122, 164, 206].map((y) => peca(grao(128, y, 58, 50, 0.62) + grao(128, y, -58, 50, 0.62), { so: "fill" })),
    linha("M128 84V190", { so: "fill", w: 10 }), cheio("M128 212V236V212", { so: "fill" }),
    ...[108, 154, 200].map((y) => peca(grao(128, y, 60, 56, 0.72), { so: "line duo", esp: 1 })),
  ] },
  { id: "acai", tags: "açaí açaiteria tigela granola sobremesa sorveteria lanchonete bowl", camadas: [
    linha("M176 84L224 24", { so: "line duo" }),
    peca("M32 130C28 96 48 74 74 72C86 40 124 32 146 48C178 42 200 66 198 88C216 96 226 112 222 130Z", { so: "fill" }), cheio("M190 66L224 24L190 66", { so: "fill" }),
    ponto(elipse(86, 102, 25) + avesso(...sementes(86, 102, 8, 4.5)), { so: "fill" }), ponto(elipse(144, 82, 25) + avesso(...sementes(144, 82, 8, 4.5)), { so: "fill" }),
    linha("M106 58L114 55M182 86L186 95", { so: "fill", w: 11 }),
    peca("M84 130L96 56C116 36 146 38 158 54C188 50 206 74 200 94C214 100 224 114 220 130Z", { so: "line duo" }),
    ...branca(elipse(80, 86, 36), "line"), ...sementes(80, 87, 9).map((b) => pingo(b[0], b[1], 11)),
    ...[[150, 82], [176, 98], [144, 108]].map((b) => pingo(...b, 15)),
    ...branca("M20 136H236C236 176 212 206 176 216V232H80V216C44 206 20 176 20 136Z"),
  ] },
  { id: "taco", tags: "taco mexicano tortilha recheio burrito lanche", camadas: [
    peca("M60 214C60 128 100 74 154 74C208 74 244 126 244 196A18 18 0 0 1 226 214Z"),
    ...[[94, 92, 30], [184, 94, 30], [139, 74, 32]].map(([x, y, r]) => peca(elipse(x, y, r))),
    peca("M12 196C12 142 52 104 104 104C156 104 196 142 196 196A18 18 0 0 1 178 214H30A18 18 0 0 1 12 196Z"),
    ...[[56, 180], [84, 146], [104, 184], [130, 152], [154, 182]].map(([x, y]) => ponto(elipse(x, y, 8))),
  ] },
  { id: "marmita", tags: "marmita marmitex quentinha marmitaria refeição almoço comida restaurante bandeja", camadas: [
    peca(ret(22, 28, 156, 200, 34)), furo("M22 128V62A34 34 0 0 1 56 28H144A34 34 0 0 1 178 62V128Z", { so: "duo" }),
    linha("M44 131H156M100 155V206", { so: "fill" }), linha("M22 128H178M100 128V228", { so: "line duo" }),
    linha("M54 72L64 64M86 62L96 70M120 60L132 64M62 100L72 104M96 98L108 92M132 92L140 100", { w: 13 }),
    ponto("M37 182C36 168 46 157 58 158C68 158 72 164 79 168C88 174 86 190 76 195C68 199 64 202 56 201C44 200 38 194 37 182Z" + avesso([60, 179, 9]), { so: "fill" }), ponto(elipse(61, 178, 14), { so: "line duo" }),
    ponto(gira("M139 152C150.2 158 155 167 155 178C155 189 150.2 198 139 204C127.8 198 123 189 123 178C123 167 127.8 158 139 152Z", 30, 139, 178)),
    cheio(poli([[214, 28, 2], [238, 28, 2], [238, 90, 12], [214, 90, 12]]), { so: "fill" }), linha("M218 10V58M234 10V58", { so: "fill", w: 8 }), cheio("M226 100V228V100", { so: "fill" }),
    cheio("M208 27A2 2 0 0 1 212 27V60H224V27A2 2 0 0 1 228 27V60H240V27A2 2 0 0 1 244 27V66C244 82 240 88 233 93V227A7 7 0 0 1 219 227V93C212 88 208 82 208 66Z", { so: "line duo" }),
  ] },
];
