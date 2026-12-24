import { cheio, elipse, escala, furo, gira, linha, peca, poli, ponto } from "./formas.mjs";
/** Elipse ao contrário: dentro de um furo, ela continua preta (nariz, narina, pupila no cheio). */
const ilha = (x, y, rx, ry = rx) => `M${x - rx} ${y}A${rx} ${ry} 0 1 0 ${x + rx} ${y}A${rx} ${ry} 0 1 0 ${x - rx} ${y}Z`;
/** Metade direita de um contorno (de cima até embaixo, começando e acabando em x = 128) fechada com o seu espelho. */
const dobra = (meia) => {
  const p = meia.map((s) => s.map(([x, y]) => [x, y])), m = ([x, y]) => `${Math.round((256 - x) * 100) / 100} ${y}`;
  let d = `M${p[0][0].join(" ")}`; for (const s of p.slice(1)) d += (s.length === 1 ? "L" : s.length === 2 ? "Q" : "C") + s.map((q) => q.join(" ")).join(" ");
  for (let i = p.length - 1; i > 0; i--) { const s = p[i], fim = p[i - 1].at(-1); d += (s.length === 1 ? "L" : s.length === 2 ? "Q" : "C") + [...s.slice(0, -1).reverse(), fim].map(m).join(" "); }
  return d + "Z";
};
const CARA_TIGRE = dobra([[[128, 44]], [[176, 44], [212, 66], [218, 108]], [[234, 128], [238, 160], [222, 180]], [[206, 200], [178, 232], [128, 232]]]);
const TESTA_TOURO = dobra([[[128, 64]], [[166, 64], [192, 82], [190, 110]], [[188, 140], [174, 154], [172, 172]], [[170, 184], [158, 188], [128, 188]]]);
const JUBA = dobra([[[128, 38]], [[148, 16], [184, 16], [208, 40]], [[200, 52]], [[226, 66], [238, 92], [234, 124]], [[220, 126]], [[232, 148], [230, 176], [214, 200]], [[200, 192]], [[196, 212], [182, 226], [164, 232]], [[156, 222]], [[150, 230], [140, 236], [128, 238]]]);
const JUBA_ABERTA = dobra([[[128, 34]], [[150, 14], [188, 14], [210, 40]], [[206, 47]], [[232, 60], [242, 94], [234, 124]], [[228, 126]], [[239, 150], [236, 180], [217, 202]], [[209, 198]], [[204, 214], [194, 224], [179, 230]], [[174, 225]], [[160, 236], [144, 238], [128, 238]]]);
export default [
  { id: "leao", tags: "leão leões leoa juba selva safári lion", camadas: [
    peca(JUBA, { so: "fill" }), peca(JUBA_ABERTA, { so: "line duo" }),
    furo(dobra([[[128, 82]], [[140, 82], [148, 82], [154, 84]], [[158, 72], [168, 70], [174, 72]], [[188, 76], [188, 96], [178, 104]], [[178, 160], [164, 192], [128, 192]]]) + ilha(104, 124, 11) + ilha(152, 124, 11), { so: "fill" }),
    furo(dobra([[[128, 68]], [[166, 68], [188, 82], [188, 118]], [[188, 168], [166, 203], [128, 203]]]), { so: "line duo" }), cheio(elipse(187, 82, 13), { esp: 1, so: "line duo" }),
    ponto(elipse(100, 111, 10), { esp: 1, so: "line duo" }),
    ponto(poli([[102, 133], [154, 133], [134, 154, 3], [134, 164], [122, 164], [122, 154, 3]], 5), { so: "line duo" }), linha("M128 160C126 173 110 175 105 166M128 160C130 173 146 175 151 166", { so: "line duo", w: 13 }), cheio("M114 149L142 149L128 162Z", { so: "fill" }), cheio("M127 158L129 158L129 198L127 198Z", { so: "fill" }),
  ] },
  { id: "lobo", tags: "lobo loba lobos alcateia uivo wolf", camadas: [
    peca(dobra([[[128, 80]], [[160, 68]], [[192, 20]], [[198, 60], [214, 96], [234, 144]], [[206, 156]], [[212, 194]], [[174, 188]], [[152, 226]], [[128, 236]]])),
    ponto(poli([[74, 110], [112, 128], [106, 143], [84, 134]], 3), { esp: 1 }),
    ponto(poli([[104, 184], [152, 184], [128, 210]], 6)),
  ] },
  { id: "urso", tags: "urso ursa ursinho pelúcia bear", camadas: [
    peca(elipse(62, 66, 32), { esp: 1 }), peca("M128 44C188 44 226 84 226 140C226 196 184 232 128 232C72 232 30 196 30 140C30 84 68 44 128 44Z", { so: "line duo" }),
    peca("M128 44C188 44 226 84 226 140C226 196 184 232 128 232C72 232 30 196 30 140C30 84 68 44 128 44Z", { so: "fill", junto: 1 }),
    ponto(elipse(84, 112, 11), { esp: 1, so: "fill" }), ponto(elipse(78, 104, 11), { esp: 1, so: "line duo" }), furo(elipse(128, 166, 46, 32) + ilha(128, 158, 19, 13), { so: "fill" }),
    furo(elipse(128, 162, 50, 32), { so: "line duo" }), ponto(elipse(128, 158, 14, 8), { so: "line duo" }),
  ] },
  { id: "touro", tags: "touro boi bovino rodeio chifre peão boiadeiro churrascaria bull", camadas: [
    peca("M88 86C56 86 38 64 36 24C4 66 28 118 84 118Z", { esp: 1, so: "fill duo" }), cheio("M88 88C58 88 46 64 44 28C44 12 28 12 24 26C8 74 32 122 84 122Z", { esp: 1, so: "line" }),
    peca("M76 110C52 110 36 122 24 138C40 154 64 154 80 146Z", { esp: 1 }),
    peca(TESTA_TOURO, { junto: 1, so: "fill" }), peca(TESTA_TOURO, { so: "line duo" }),
    ponto("M84 106L116 118C114 131 105 136 98 134C89 131 84 122 84 106Z", { esp: 1, so: "fill" }), ponto("M91 108L117 118C115 129 108 133 102 131C95 129 91 121 91 108Z", { esp: 1, so: "line duo" }),
    cheio(elipse(128, 210, 18), { so: "fill" }), furo(elipse(128, 212, 13), { so: "fill" }), linha(elipse(128, 212, 19), { so: "line duo", w: 15 }),
  ] },
  { id: "tigre", tags: "tigre tigresa felino listras selva tiger", camadas: [
    peca(elipse(58, 62, 28), { esp: 1 }),
    peca(CARA_TIGRE, { so: "line duo" }), peca(CARA_TIGRE, { so: "fill", junto: 1 }), furo(escala(CARA_TIGRE, 0.91, 128, 140), { so: "fill" }),
    cheio("M122 50H134L128 90Z", { so: "fill" }), cheio("M84 58L98 50L104 82Z", { esp: 1, so: "fill" }), cheio("M44 100L40 112L72 116Z", { esp: 1, so: "fill" }), cheio("M29 153L35 169L76 158Z", { esp: 1, so: "fill" }),
    ponto(poli([[114, 44], [142, 44], [128, 100, 16]], 4), { so: "line duo" }), ponto(poli([[78, 52], [104, 44], [106, 96, 16]], 4), { esp: 1, so: "line duo" }), ponto(poli([[38, 92], [30, 122], [82, 118, 16]], 4), { esp: 1, so: "line duo" }), ponto(poli([[24, 146], [32, 180], [86, 157, 16]], 4), { esp: 1, so: "line duo" }),
    cheio(elipse(94, 130, 4), { esp: 1, so: "fill" }), ponto(elipse(94, 130, 11), { esp: 1, so: "line duo" }),
    cheio("M116 162H140L128 172Z", { so: "fill" }), ponto("M106 156H150L138 172V184H118V172Z", { so: "line" }), ponto("M108 156H148L136 172V184H120V172Z", { so: "duo" }), linha("M128 182C126 198 104 200 98 188M128 182C130 198 152 200 158 188", { so: "line duo" }),
    cheio("M127 172L128 186C126 202 104 202 100 190C105 200 126 200 127 172ZM129 172L128 186C130 202 152 202 156 190C151 200 130 200 129 172Z", { so: "fill" }),
  ] },
  { id: "raposa", tags: "raposa raposinha fox", camadas: [
    peca(dobra([[[128, 86]], [[148, 86], [164, 79], [176, 66]], [[212, 26]], [[224, 60], [232, 100], [232, 136]], [[208, 176], [172, 208], [128, 232]]])),
    furo("M38 138C76 122 108 144 116 200Q117 211 108 206C78 190 54 168 35 144Q33 140 38 138Z", { so: "fill", esp: 1 }), linha("M28 140C76 124 110 150 128 224", { esp: 1, so: "line duo" }),
    ponto(elipse(94, 110, 11), { esp: 1, so: "fill" }), ponto(elipse(98, 114, 10), { esp: 1, so: "line duo" }),
  ] },
  { id: "aguia", tags: "águia gavião falcão rapina eagle", camadas: [
    peca("M24 208C28 104 60 44 124 44C152 44 168 52 180 64C216 64 240 80 236 132C224 116 204 112 172 120C172 140 184 156 196 172L164 180L164 212L128 200L108 232L80 204L52 224L48 200Z"),
    linha("M180 64C168 80 164 100 172 120", { so: "line duo" }), linha("M188 50C168 74 163 98 178 130", { so: "fill" }), ponto("M104 84L148 98C146 110 138 114 130 114C116 114 106 102 104 84Z"),
  ] },
  { id: "coruja", tags: "coruja corujinha mocho sabedoria noturno pedagogia owl", camadas: [
    peca(dobra([[[128, 48]], [[164, 48], [188, 40], [208, 24]], [[221, 60], [221, 100], [221, 136]], [[221, 200], [184, 232], [128, 232]]]), { so: "fill" }),
    peca(dobra([[[128, 46]], [[164, 46], [194, 40], [212, 24]], [[226, 60], [226, 100], [226, 136]], [[226, 200], [186, 232], [128, 232]]]), { so: "line duo" }),
    furo(elipse(90, 104, 34) + ilha(90, 104, 16), { esp: 1, so: "fill" }), furo(elipse(91, 106, 28), { esp: 1, so: "line" }), furo(elipse(92, 106, 31), { esp: 1, so: "duo" }), linha("M91 106H91", { esp: 1, so: "line", w: 18 }), ponto(elipse(92, 106, 11), { esp: 1, so: "duo" }),
    ponto("M112 140H144L128 164Z", { so: "fill" }), ponto("M114 122H142L150 138L128 166L106 138Z", { so: "line duo" }),
    linha("M32 158C70 162 96 186 98 224", { esp: 1, so: "line duo" }), linha("M16 155C63 163 92 192 96 240", { esp: 1, so: "fill" }),
  ] },
  { id: "galo", tags: "galo galinha frango galeto galinheiro granja crista rooster", camadas: [
    peca("M64 124C36 108 32 74 44 58C56 56 63 59 70 65C67 45 76 32 92 24C103 30 110 38 114 48C121 37 134 28 152 28C160 48 158 68 152 84L152 112Z"),
    peca("M32 232C34 208 42 190 52 168C60 151 64 142 68 124C76 92 100 80 126 80C154 80 172 92 180 108L232 128L180 140C150 146 138 176 152 232L125 212L98 236L62 212Z"),
    cheio("M192 144C202 157 209 170 209 182A17 17 0 0 1 175 182C175 170 182 157 192 144Z"),
    ponto(elipse(136, 118, 11)),
  ] },
  { id: "porco", tags: "porco porquinho leitão suíno torresmo bacon pig", camadas: [
    peca(elipse(128, 140, 100, 90)),
    peca(poli([[30, 32], [96, 44], [43, 110]], 14), { esp: 1, so: "line duo" }), peca(poli([[24, 34], [80, 46], [38, 104]], 14), { esp: 1, so: "fill" }),
    ponto(elipse(90, 122, 11), { esp: 1, so: "fill" }), ponto(elipse(89, 112, 10), { esp: 1, so: "line duo" }),
    furo(elipse(128, 168, 46, 30) + ilha(110, 168, 8, 12) + ilha(146, 168, 8, 12), { so: "fill" }), furo(elipse(128, 166, 48, 29), { so: "line duo" }), ponto(elipse(114, 166, 5, 6), { esp: 1, so: "line" }), ponto(elipse(112, 166, 7, 9), { esp: 1, so: "duo" }),
  ] },
  { id: "abelha", tags: "abelha abelhinha mel apiário colmeia apicultor própolis bee", camadas: [
    peca(gira(elipse(172, 82, 30, 54), 34, 172, 82)), peca(gira(elipse(112, 72, 30, 50), -14, 112, 72)),
    peca("M24 160C24 124 60 108 108 108C168 108 212 128 236 164C212 200 168 220 108 220C60 220 24 200 24 160Z"),
    linha("M100 110C112 144 112 184 100 218", { so: "line duo" }), linha("M148 114C160 144 160 184 148 214", { so: "line duo" }),
    linha("M97 96C110 144 110 184 96 238", { so: "fill", w: 18 }), linha("M145 101C160 146 160 184 146 232", { so: "fill", w: 18 }), ponto(elipse(60, 148, 11)),
  ] },
  { id: "elefante", tags: "elefante elefantinho tromba safári elephant", camadas: [
    peca("M104 56C60 20 20 48 20 100C20 156 56 192 108 144Z", { esp: 1, so: "fill" }), peca("M104 56C60 20 20 48 20 98C20 148 56 174 104 140Z", { esp: 1, so: "line duo" }),
    peca("M128 40C168 40 184 72 184 104C184 136 156 152 152 178C149 199 166 207 186 199L193 221C182 231 166 234 148 234C116 234 106 208 104 178C101 152 72 136 72 104C72 72 88 40 128 40Z", { so: "fill" }),
    peca("M128 40C168 40 184 72 184 104C184 136 156 150 152 172C150 186 158 190 172 186C190 182 202 194 200 208C197 226 172 236 148 236C116 236 106 208 104 178C101 152 72 136 72 104C72 72 88 40 128 40Z", { so: "line duo" }),
    ponto(elipse(104, 108, 10), { esp: 1 }),
  ] },
  { id: "tubarao", tags: "tubarão mar surf mergulho pesca shark", camadas: [
    peca("M24 128C52 100 84 88 112 88C116 60 132 40 160 32C152 56 156 76 164 92C180 98 194 106 204 116L232 64C240 92 236 116 226 130C232 146 236 160 236 180L204 142C184 160 166 172 148 176C152 196 160 208 172 220C144 220 120 208 108 184C88 186 72 184 52 176L84 152C60 150 36 144 24 128Z", { so: "fill" }),
    peca("M20 122C42 93 69 78 103 76C109 52 124 34 150 26C144 48 146 66 153 81C169 87 179 95 187 103C199 91 215 70 236 57C234 86 228 105 220 124C229 145 234 164 236 192C216 180 199 163 187 149C174 167 160 177 144 181C148 201 156 215 166 228C139 226 114 214 104 187C85 191 66 189 47 181L77 157C50 153 32 143 20 122Z", { so: "line duo" }),
    ponto(elipse(90, 118, 10)), linha("M128 118V146M158 120V142", { so: "fill" }), linha("M138 114V144", { so: "line duo", w: 14 }),
  ] },
  { id: "tucano", tags: "tucano ave pássaro mata floresta tropical brasil brasileiro turismo viagem pousada ecoturismo toucan", camadas: [
    peca("M118 46C100 26 62 28 42 52C22 78 20 120 28 156C32 176 40 190 48 204L34 238H80L98 208C142 196 154 150 124 114Z"),
    peca("M118 46C184 34 236 62 237 137C212 112 180 110 124 114C114 92 112 66 118 46Z", { so: "line duo" }), peca("M132 48C194 38 240 66 240 140C214 114 184 112 136 116C126 94 126 68 132 48Z", { so: "fill" }),
    ponto(elipse(74, 80, 11)), linha("M196 56C186 76 184 96 188 112", { so: "line duo" }), linha("M202 52C190 76 188 100 193 124", { so: "fill" }),
    cheio("M20 206H190V207H20Z", { so: "fill" }), linha("M20 204H188", { so: "line duo" }),
  ] },
  { id: "tartaruga", tags: "tartaruga tartaruguinha mar praia surfe mergulho ambiental preservação aquário turtle", camadas: [
    peca("M92 90C62 60 28 78 18 136C42 126 60 132 74 152Z", { esp: 1 }),
    peca("M76 178C56 190 46 210 46 236C74 236 96 226 112 206Z", { esp: 1 }),
    peca(elipse(128, 46, 25, 28)),
    peca(elipse(128, 140, 66, 70)),
    linha(poli([[128, 109], [155, 124], [155, 156], [128, 171], [101, 156], [101, 124]], 4), { so: "fill duo", w: 14 }), linha("M128 109V87M128 171V193M155 124L174 113M155 156L174 167M101 124L82 113M101 156L82 167", { so: "fill", w: 14 }),
    linha(poli([[128, 107], [157, 123], [157, 157], [128, 173], [99, 157], [99, 123]], 4), { so: "line", w: 14 }), linha("M128 109V72M128 171V208M155 124L184 107M155 156L184 173M101 124L72 107M101 156L72 173", { so: "line duo", w: 14 }),
  ] },
  { id: "cobra", tags: "cobra serpente víbora réptil tatuagem time snake", camadas: [
    peca("M86 29H120C136 29 144 18 162 18C188 18 208 33 208 48C208 63 188 75 162 75C144 75 136 71 120 71H86A20 20 0 0 0 86 111H170A62 62 0 0 1 170 235C120 235 70 229 22 209C70 205 120 193 170 193A20 20 0 0 0 170 153H86A62 62 0 0 1 86 29Z"),
    ponto(elipse(168, 43, 9)), linha("M206 48H224M224 48L240 36M224 48L240 60", { so: "line duo", w: 14 }), cheio("M206 48H222L238 36L222 48L238 60L222 48Z", { so: "fill" }),
  ] },
  { id: "beija-flor", tags: "beija-flor colibri ave pássaro jardim flores ateliê estética delicado hummingbird", camadas: [
    peca("M102 122C72 98 60 62 78 18C114 34 136 66 134 106Z"),
    peca("M112 136C76 138 36 118 18 76C58 66 100 82 126 110Z"),
    cheio("M178 76L238 34Q246 32 244 40L188 98Z", { so: "line duo" }),
    peca("M156 64C178 64 190 80 190 100C190 144 164 174 124 186C106 200 94 216 86 238L64 214L34 202C62 184 92 156 118 122C128 94 132 64 156 64Z"),
    cheio("M178 84L240 40L186 94Z", { so: "fill" }), ponto(elipse(158, 98, 9)),
  ] },
  { id: "golfinho", tags: "golfinho boto mar praia piscina natação aquático mergulho dolphin", camadas: [
    peca("M227 181C212 179 199 173 187 161C181 155 174 152 167 150C165 174 152 193 127 205C123 185 125 164 133 146C109 148 91 164 85 191C97 205 101 218 99 234C85 224 72 220 58 220C44 220 32 222 19 228C25 209 35 195 50 187C48 140 71 99 111 79C113 59 107 44 95 28C124 28 148 41 160 63C189 73 209 100 213 135C224 143 232 155 236 169Q237 181 227 181Z"),
    ponto(elipse(176, 116, 9)),
  ] },
];
