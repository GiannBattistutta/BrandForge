import { cheio, elipse, escala, furo, gira, linha, move, peca, poli, ponto, ret } from "./formas.mjs";
/** Peça preta no cheio e sem cor nas duas cores. */
const branca = (d, o) => [peca(d, { ...o, so: "fill" }), furo(d, { ...o, so: "line duo" })];
/** Aro inteiro, com o miolo aberto. */
const aro = (x, y, r) => `${elipse(x, y, r + 5)}M${x - r + 5} ${y}A${r - 5} ${r - 5} 0 1 0 ${x + r - 5} ${y}A${r - 5} ${r - 5} 0 1 0 ${x - r + 5} ${y}Z`;
/** Risco em arco, do ângulo a ao b: corta um aro em paralelo à borda do outro. */
const risco = (x, y, r, a, b) => { const p = (g) => `${(x + r * Math.cos(g * Math.PI / 180)).toFixed(2)} ${(y + r * Math.sin(g * Math.PI / 180)).toFixed(2)}`; return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`; };
/** Aro de centro x que passa por trás do aro de centro q (lado: -1 em cima, 1 embaixo). Some dos dois lados dele com o mesmo vão de 14, em corte paralelo à borda. */
const atras = (x, q, y, r, lado) => [["line", 10], ["duo", 6]].map(([so, m]) => {
  const D = Math.abs(q - x), k = Math.sign(q - x), R = r + m, S = r - m, perto = S - 18, longe = R + 18, w = k * lado > 0 ? 1 : 0;
  const p = (raio, corte) => { const a = (raio * raio + D * D - corte * corte) / (2 * D); return `${(x + k * a).toFixed(2)} ${(y + lado * Math.sqrt(raio * raio - a * a)).toFixed(2)}`; };
  return cheio(`M${p(R, longe)}A${R} ${R} 0 1 ${w} ${p(R, perto)}A${perto} ${perto} 0 0 ${w} ${p(S, perto)}A${S} ${S} 0 1 ${1 - w} ${p(S, longe)}A${longe} ${longe} 0 0 ${1 - w} ${p(R, longe)}Z`, { so });
});
export default [
  { id: "esmalte", tags: "esmalte unha manicure pedicure esmalteria nail", camadas: [
    ...branca(poli([[108, 24], [148, 24], [160, 144], [96, 144]], 10)),
    peca("M104 136H152C182 136 200 156 200 184C200 202 193 216 182 228H74C63 216 56 202 56 184C56 156 74 136 104 136Z"),
  ] },
  { id: "batom", tags: "batom maquiagem make boca lábios maquiadora cosmético", camadas: [
    peca("M96 120V84C96 56 132 24 152 24Q160 24 160 32V120Z"),
    ...branca(ret(84, 100, 88, 60, 8)),
    peca(ret(68, 144, 120, 88, 12)),
  ] },
  { id: "cilios", tags: "cílios olho lash designer extensão sobrancelha maquiagem", camadas: [
    peca("M28 76C52 48 88 32 128 32C168 32 204 48 228 76C208 120 172 144 128 144C84 144 48 120 28 76Z", { so: "duo" }),
    linha("M28 60C48 104 84 128 128 128C172 128 208 104 228 60", { so: "line" }),
    ...["M148 146C150 168 156 192 164 212", "M184 131C188 152 196 172 208 188", "M213 104C218 120 226 132 238 142"].flatMap((d) => [linha(d, { so: "duo", esp: 1 }), linha(move(d, 0, -16), { so: "line", esp: 1 })]),
    cheio("M24 56C48 100 84 120 128 120C172 120 208 100 232 56C212 116 172 138 128 138C84 138 44 116 24 56Z", { so: "fill" }),
    ...["M142 136C144 160 152 184 168 204C160 184 156 160 156 134Z", "M178 124C184 148 196 166 214 178C202 162 196 144 192 116Z", "M206 102C214 118 226 128 240 132C230 120 222 106 218 88Z"].map((d) => cheio(d, { so: "fill", esp: 1 })),
  ] },
  { id: "navalha", tags: "navalha barbear barbearia barbeiro barba lâmina", camadas: (() => {
    const v = (d, g) => gira(move(escala(d, 0.94, 0, 0), 64, 164), g, 64, 164);
    return [
      peca(v("M0 -8C52 -14 112 -22 152 -8C172 0 168 26 146 22C110 12 52 8 0 8A8 8 0 0 1 0 -8Z", 20), { so: "fill" }), peca(v("M4 -14C52 -22 104 -34 142 -24C176 -14 170 32 138 28C100 20 52 14 4 12Z", 20), { so: "line" }), peca(v("M4 -10C52 -16 112 -26 152 -12C172 -4 168 30 146 26C110 16 52 12 4 10Z", 20), { so: "duo" }),
      peca(v("M-28 -16C-20 -10 -12 -8 0 -8H40L52 -14H148Q156 -14 156 -6V28H60Q52 28 48 20L42 8H0C-16 8 -26 0 -28 -16Z", -64)), ponto(elipse(64, 164, 7), { so: "fill" }),
    ]; })() },
  { id: "bigode", tags: "bigode barba barbearia barbeiro cavalheiro", camadas: [
    peca("M128 102C116 82 102 72 86 72C52 72 58 126 34 126C24 126 20 114 24 96C8 124 24 180 76 180C102 180 120 160 128 134C136 160 154 180 180 180C232 180 248 124 232 96C236 114 232 126 222 126C198 126 204 72 170 72C154 72 140 82 128 102Z", { so: "fill duo" }),
    peca("M128 92C119 75 107 64 94 64C70 64 76 126 48 126C34 126 24 112 25 88C10 130 28 190 78 190C105 190 122 168 128 142C134 168 151 190 178 190C228 190 246 130 231 88C232 112 222 126 208 126C180 126 186 64 162 64C149 64 137 75 128 92Z", { so: "line" }),
  ] },
  { id: "poste-de-barbeiro", tags: "poste barbeiro barbearia barber cabelo barba", camadas: [
    peca(ret(84, 60, 88, 136)),
    ...[98, 128, 158].map((y) => linha(`M100 ${y + 13}L156 ${y - 13}`, { so: "fill" })),
    furo("M84 126L172 86V134L84 174Z", { so: "line duo" }),
    cheio(ret(72, 54, 112, 12, 6), { so: "fill" }), cheio(ret(72, 190, 112, 12, 6), { so: "fill" }), linha("M68 60H188M68 196H188", { so: "line duo" }),
    cheio(elipse(128, 32, 12), { so: "fill" }), cheio(elipse(128, 224, 12), { so: "fill" }), cheio(elipse(128, 34, 18), { so: "line duo" }), cheio(elipse(128, 222, 18), { so: "line duo" }),
  ] },
  { id: "perfume", tags: "perfume perfumaria fragrância cosmético colônia aroma cheiro", camadas: [
    linha("M148 48H180C200 48 212 60 212 76", { so: "line duo" }),
    peca(elipse(212, 100, 22, 28)),
    ...branca(ret(84, 64, 48, 48)),
    ...branca(ret(68, 28, 80, 40, 8)),
    peca("M108 104C152 104 176 132 176 172C176 196 168 212 156 228H60C48 212 40 196 40 172C40 132 64 104 108 104Z"),
    cheio("M148 48H180C200 48 212 60 212 80C212 60 200 48 180 48Z", { so: "fill" }),
  ] },
  { id: "aliancas", tags: "alianças casamento noivado anel joia joalheria noivos cerimonial", camadas: [
    cheio(aro(90, 162, 62), { so: "fill" }), cheio(aro(166, 162, 62), { so: "fill" }),
    ...[risco(166, 162, 82, 205, 245), risco(166, 162, 42, 205, 262), risco(90, 162, 82, 25, 65), risco(90, 162, 42, 25, 82)].map((d) => linha(d, { so: "fill" })),
    ...atras(90, 166, 162, 62, -1), ...atras(166, 90, 162, 62, 1),
    cheio(poli([[146, 26], [186, 26], [206, 52], [166, 97], [126, 52]], 6), { so: "fill" }), peca(poli([[146, 28], [186, 28], [206, 54], [166, 100], [126, 54]], 6), { so: "line duo" }),
  ] },
  { id: "laco", tags: "laço laçarote fita presente infantil boutique lacinho", camadas: [
    peca("M92 124C82 150 62 173 38 190L77 197L94 232C105 204 110 168 110 116Z", { esp: 1 }),
    peca("M120 92C96 60 68 40 44 40C24 40 20 64 20 92C20 120 24 144 44 144C68 144 96 132 120 112Z", { esp: 1 }),
    peca(ret(104, 76, 48, 52, 16)),
  ] },
  { id: "biquini", tags: "biquíni moda praia maiô verão banho", camadas: [
    peca("M40 116C44 80 60 56 80 44C100 56 112 84 112 116Z", { esp: 1 }),
    linha("M80 44L104 20", { so: "line duo", esp: 1 }), linha("M24 116H232", { so: "line duo" }),
    cheio("M80 44L104 20Z", { so: "fill", esp: 1 }), cheio("M24 116H232Z", { so: "fill" }),
    peca("M36 160H220L214 184C184 188 160 208 152 232H104C96 208 72 188 42 184Z"),
  ] },
  { id: "chinelo", tags: "chinelo chinelos sandália rasteirinha praia verão dedo", camadas: [
    peca("M68 24C96 24 112 48 112 84C112 108 104 126 104 150C104 166 108 174 108 192C108 216 92 232 69 232C45 232 32 216 32 192C32 176 31 161 28 149C25 137 20 110 20 84C20 48 40 24 68 24Z", { esp: 1 }),
    linha("M0 128C22 104 50 84 68 72C86 84 110 104 132 128", { so: "fill", esp: 1 }), linha("M26 128C33 104 50 86 68 74C84 86 98 104 104 128", { so: "line duo", esp: 1 }),
  ] },
  { id: "sapatilha", tags: "sapatilha sapatilhas balé ballet bailarina dança", camadas: (() => {
    const pe = (d) => gira(move(d, 86, 98), 13, 86, 98), laco = "M128 42C112 26 88 18 76 20C62 24 62 60 76 64C88 66 112 58 128 42Z";
    return [
      linha("M86 98C90 78 106 60 128 42", { so: "line duo", esp: 1 }),
      cheio(laco, { so: "fill", esp: 1 }), peca(laco, { so: "line duo", esp: 1 }),
      peca(pe("M0 0C20 0 34 22 34 50C34 78 27 96 24 112C22 125 13 132 0 132C-13 132 -22 125 -24 112C-27 96 -34 78 -34 50C-34 22 -20 0 0 0Z"), { esp: 1 }),
      cheio("M84 102C89 78 105 59 128 41C108 62 93 80 88 102Z", { so: "fill", esp: 1 }),
      furo(pe("M0 12C13 12 20 30 20 48C20 66 12 74 0 74C-12 74 -20 66 -20 48C-20 30 -13 12 0 12Z"), { so: "fill", esp: 1 }),
      linha(pe("M-33 58C-24 84 24 84 33 58"), { so: "line", esp: 1 }), furo(pe("M0 0C20 0 34 22 34 50L33 58C24 84 -24 84 -33 58L-34 50C-34 22 -20 0 0 0Z"), { so: "duo", esp: 1 }),
    ]; })() },
  { id: "pente", tags: "pente cabelo salão barbearia cabeleireiro", camadas: [
    peca(gira(ret(28, 72, 200, 112, 16), -45), { so: "fill" }),
    ...[53, 83, 113, 143, 173, 203].map((x) => linha(gira(`M${x} 122V204`, -45), { so: "fill" })),
    ...[28, 68, 108, 148, 188, 228].map((x) => linha(gira(`M${x} 112V184`, -45), { so: "line duo" })),
    peca(gira("M44 72H212A16 16 0 0 1 228 88V112H28V88A16 16 0 0 1 44 72Z", -45), { so: "line duo" }),
  ] },
  { id: "cabelo", tags: "cabelo salão cabeleireira cabeleireiro mulher penteado progressiva megahair hair beleza", camadas: (() => {
    const v = (d) => move(d, 10, 0);
    return [
      peca(v("M100 60C132 22 196 36 200 78C201 88 196 94 198 102C201 110 209 115 211 121C212 128 207 131 201 131C199 135 205 139 206 145C206 149 199 150 199 153C199 156 205 157 204 162C203 166 198 168 199 175C201 190 184 196 160 187C150 196 154 216 178 236H100Z"), { so: "fill" }),
      furo(v("M100 60C132 22 196 36 200 78C201 88 196 95 199 103C202 111 211 117 212 123C213 129 208 132 202 133C207 143 208 152 202 160C204 184 188 194 160 187C150 196 154 216 178 236H100Z"), { so: "line duo" }),
      peca(v("M174 44C152 18 116 12 86 24C48 38 42 72 52 98C58 114 51 123 42 132C33 141 23 148 22 162C20 190 48 196 22 232C48 238 73 241 90 233C103 226 111 217 114 204C119 184 104 170 108 150C113 126 138 118 152 100C164 84 170 66 174 44Z")),
      linha(v("M128 56C94 60 86 84 92 106C100 138 66 150 68 188"), { so: "fill" }), linha(v("M116 60C90 66 84 86 88 106C94 138 64 146 64 178"), { so: "line duo" }),
    ]; })() },
  { id: "cachos", tags: "cachos cacheado cacheada crespo crespa afro cabelo salão cabeleireira", camadas: (() => {
    const p = (k) => { const a = ((40 * k - 70) * Math.PI) / 180; return `${(128 + 76 * Math.cos(a)).toFixed(2)} ${(108 + 76 * Math.sin(a)).toFixed(2)}`; }, nuvem = `M${p(0)}${[1, 2, 3, 5, 6, 7, 8, 9].map((k) => `${k === 5 ? "L" : "A28 28 0 0 1 "}${p(k)}`).join("")}Z`;
    const rosto = "M82 146C82 124 100 118 128 118C156 118 174 124 174 146C174 188 154 216 128 216C102 216 82 188 82 146Z", boca = "M110 178Q119 190 128 190Q137 190 146 178Q136 171 128 175Q120 171 110 178Z";
    return [
      peca(nuvem),
      cheio(rosto, { so: "fill" }), furo(`M92 148C92 130 106 126 128 126C150 126 164 130 164 148C164 184 149 208 128 208C107 208 92 184 92 148Z${boca}`, { so: "fill" }),
      furo(rosto, { so: "line duo" }), cheio(boca, { so: "line duo" }),
      cheio(elipse(58, 220, 14), { so: "fill", esp: 1 }), ponto(elipse(58, 220, 11), { so: "fill", esp: 1 }), linha(elipse(58, 220, 17), { so: "line duo", esp: 1, w: 16 }),
    ]; })() },
  { id: "unha", tags: "unha unhas manicure esmalteria nail", camadas: (() => {
    // Quatro dedos: x e base da unha. O polegar é o mesmo desenho, girado.
    const dedos = [[56, 108], [96, 76], [136, 64], [176, 84]], pol = (d) => gira(d, 34, 214, 148), v = (d, dx = -6) => move(escala(d, 0.95), dx, 3);
    const dedo = (x, y, h, pe) => `M${x - 6.5} ${pe}V${y - h * 0.35}C${x - 6.5} ${y - h * 0.7} ${x - 4} ${y - h} ${x} ${y - h}C${x + 4} ${y - h} ${x + 6.5} ${y - h * 0.7} ${x + 6.5} ${y - h * 0.35}V${pe}Z`;
    // Vão entre a unha e o dedo, mais largo nas pontas para os cantos ficarem redondos.
    const vinco = (x, y) => `M${x - 18} ${y - 9}H${x - 15}Q${x - 14} ${y - 3} ${x - 8} ${y - 1}Q${x} ${y + 1} ${x + 8} ${y - 1}Q${x + 14} ${y - 3} ${x + 15} ${y - 9}H${x + 18}V${y + 14}H${x + 15}Q${x + 14} ${y + 9} ${x + 9} ${y + 10}Q${x} ${y + 13} ${x - 9} ${y + 10}Q${x - 14} ${y + 9} ${x - 15} ${y + 14}H${x - 18}Z`;
    const unha = (x, y, w, h) => `M${x - w} ${y}V${y - h * 0.35}C${x - w} ${y - h * 0.7} ${x - w / 2} ${y - h} ${x} ${y - h}C${x + w / 2} ${y - h} ${x + w} ${y - h * 0.7} ${x + w} ${y - h * 0.35}V${y}Q${x} ${y + w * 0.6} ${x - w} ${y}Z`;
    const unhas = (h) => dedos.map(([x, y]) => unha(x, y, 20, h)).join("") + pol(unha(216, 140, 19, h - 6));
    return [
      cheio(v(dedos.map(([x, y]) => dedo(x, y, 44, 170)).join("") + pol(dedo(214, 140, 40, 185))), { so: "fill" }),
      cheio(v("M49.5 156H182V168L196.7 162.8L198.7 182.3C184 204 156 202 151 222L148 236H84L81 222C76 202 49.5 192 49.5 164Z"), { so: "fill" }),
      furo(v(dedos.map(([x, y]) => vinco(x, y)).join("") + pol(vinco(214, 140))), { so: "fill" }),
      linha(v("M36 108V160C36 194 66 200 72 224L76 240H156L160 224C165 206 194 214 213.5 186.2L235.9 153.1M204.4 131.9L196 144V84M76 76V150M116 64V150M156 64V150", -8), { so: "line", w: 20 }), linha(v(unhas(54), -8), { so: "line", w: 20 }),
      furo(v("M36 104V160C36 194 66 200 72 224L76 240H156L160 224C165 206 194 214 213.5 186.2L235.9 153.1L204.4 131.9L196 144V78H156V58H116V70H76V102H36Z"), { so: "duo" }), linha(v("M76 96V150M116 66V150M156 72V150"), { so: "duo" }), peca(v(unhas(52)), { so: "duo" }),
    ]; })() },
];
