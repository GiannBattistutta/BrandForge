import svgpath from "svgpath";
import { cheio, elipse, furo, gira, linha, move, peca, poli, ponto, ret } from "./formas.mjs";
/** Risco preto nas três versões (no cheio, `linha` sozinha seria um corte branco). Vai e volta pelo mesmo caminho para não encher a curva. */
function risco(d, o = {}) {
  const s = []; svgpath(d).abs().unarc().unshort().iterate((c, _i, x, y) => { const [k, ...a] = c; if (k !== "M") s.push([[x, y], k, k === "H" ? [a[0], y] : k === "V" ? [x, a[0]] : a]); });
  const volta = s.reverse().map(([p, k, a]) => (k === "C" ? `C${a[2]} ${a[3]} ${a[0]} ${a[1]} ${p.join(" ")}` : k === "Q" ? `Q${a[0]} ${a[1]} ${p.join(" ")}` : `L${p.join(" ")}`)).join("");
  return [cheio(`${d}${volta}Z`, { ...o, so: "fill" }), linha(d, { ...o, so: "line duo" })];
}
/** Abre um desenho reto em leque (a sanfona): as verticais viram raios que se encontram bem embaixo. */
const leque = (pts, r = 761, y0 = 130) => pts.map(([x, y]) => { const a = (x - 128) / r, q = r + y0 - y; return [Math.round((128 + q * Math.sin(a)) * 100) / 100, Math.round((r + y0 - q * Math.cos(a)) * 100) / 100]; });
const reta = (...pts) => "M" + leque(pts).map((p) => p.join(" ")).join("L");
/** Elipse em quatro curvas suaves: deitada e girada, a de arcos deixa uma quina na borda mais fechada. */
const oval = (x, y, a, b) => { const k = 0.5523; return `M${x - a} ${y}C${x - a} ${y - b * k} ${x - a * k} ${y - b} ${x} ${y - b}S${x + a} ${y - b * k} ${x + a} ${y}S${x + a * k} ${y + b} ${x} ${y + b}S${x - a} ${y + b * k} ${x - a} ${y}Z`; };
/** O berimbau é desenhado em pé e depois inclinado, como quem toca segura. */
const inclina = (d) => move(gira(d, 14), 6, -10);
/** Bandeirinha de largura `w` presa na corda em `x`, caindo com inclinação `g`: os cantos de cima ficam na curva da corda; `v` é a fundura do corte. */
const corda = (x) => { const t = (x - 20) / 216; return [x, 76 + 124 * t * (1 - t)]; };
const bandeira = (x, g, w, h, v) => { const a = (g * Math.PI) / 180, p = corda(x - w / 2), q = corda(x + w / 2), cai = (o, k) => `${Math.round((o[0] - Math.sin(a) * k) * 10) / 10} ${Math.round((o[1] + Math.cos(a) * k) * 10) / 10}`; return `M${cai(p, 0)}L${cai(q, 0)}L${cai(q, h)}L${cai([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], h - v)}L${cai(p, h)}Z`; };
export default [
  { id: "vela", tags: "vela aromática parafina pavio chama aroma castiçal candle", camadas: [
    peca(ret(38, 204, 180, 30, 15)),
    peca("M84 212V114A14 14 0 0 1 98 100H158A14 14 0 0 1 172 114V212Z"),
    linha("M88 136C88 158 112 158 112 140C112 126 136 126 136 142V158C136 176 168 174 168 150", { so: "fill" }),
    linha("M108 100V136", { so: "line duo" }), linha("M132 100V152", { so: "line duo" }),
    linha("M128 100V80", { so: "line duo" }), cheio(ret(123, 84, 10, 20), { so: "fill" }),
    peca("M128 20C136 32 149 43 149 57A21 21 0 0 1 107 57C107 43 120 32 128 20Z"),
  ] },
  { id: "botijao", tags: "botijão gás glp cozinha distribuidora fogão revenda gas", camadas: [
    peca("M76 92V42A24 24 0 0 1 100 18H156A24 24 0 0 1 180 42V92Z"),
    furo(ret(84, 26, 88, 66, 16), { so: "fill" }), furo("M76 92V42A24 24 0 0 1 100 18H156A24 24 0 0 1 180 42V92Z", { so: "duo" }),
    peca("M40 134A54 50 0 0 1 94 84H162A54 50 0 0 1 216 134V162A54 50 0 0 1 162 212H94A54 50 0 0 1 40 162Z", { so: "line duo" }),
    cheio("M40 134A54 50 0 0 1 94 84H162A54 50 0 0 1 216 134V162A54 50 0 0 1 162 212H94A54 50 0 0 1 40 162Z", { so: "fill" }),
    ...risco("M128 80V56"),
    cheio(ret(72, 208, 112, 32, 6), { so: "line duo" }), cheio(ret(78, 214, 100, 20), { so: "fill" }),
    linha("M40 148H216", { so: "line duo" }), linha("M10 148H246", { so: "fill" }),
  ] },
  { id: "vaso", tags: "vaso barro cerâmica argila pote jarro moringa artesanato vase", camadas: [
    peca("M104 26V56C104 88 56 100 56 148C56 190 88 208 96 236H160C168 208 200 190 200 148C200 100 152 88 152 56V26Z"),
    ...risco("M84 26H172"),
    ...risco("M100 62H63A30 30 0 0 0 33 92C33 106 46 114 59 121", { esp: 1 }),
    linha("M61 163L92 186L128 160L164 186L195 163", { so: "line duo" }), linha("M20 134L92 186L128 160L164 186L236 134", { so: "fill" }),
  ] },
  { id: "calice", tags: "cálice hóstia comunhão eucaristia igreja missa católico chalice", camadas: [
    peca(elipse(128, 64, 46)),
    linha("M128 38V80M112 54H144", { so: "fill" }), linha("M128 44V84M114 58H142", { so: "line duo", w: 14 }),
    peca("M64 114H192C192 152 172 176 128 176C84 176 64 152 64 114Z"),
    ...risco("M128 176V236"), ...risco("M84 236H172"),
    cheio(elipse(128, 206, 14, 4), { so: "fill" }), cheio(elipse(128, 206, 20, 10), { so: "line duo" }),
  ] },
  { id: "pipa", tags: "pipa papagaio pandorga rabiola empinar brinquedo kite", camadas: [
    peca(poli([[166, 18], [212, 106], [94, 184], [68, 54]], 4)),
    linha("M157 41L105 161M87 62L193 98", { so: "fill" }), linha("M163.6 23.5L96.4 178.5M73.6 56L206.4 104", { so: "line duo" }),
    ...risco("M94 184C80 212 94 234 118 234C152 234 152 194 184 194C206 194 220 206 226 224"),
  ] },
  { id: "capacete", tags: "capacete moto motoqueiro motociclista viseira piloto motoboy helmet", camadas: [
    peca("M64 222C38 202 24 166 24 126A104 104 0 0 1 226.3 92L233.4 196A24 24 0 0 1 209.4 222Z"),
    peca("M226 92H140A30 30 0 0 0 110 122A30 30 0 0 0 140 152H230Z"),
    linha("M164 187H196"),
  ] },
  { id: "carretel", tags: "carretel linha costura costureira aviamento armarinho retrós ateliê thread", camadas: [
    peca(ret(52, 48, 108, 160)),
    linha("M52 124L160 96M52 160L160 132", { so: "line duo" }), linha("M10 135L200 86M10 171L200 122", { so: "fill" }),
    peca(ret(36, 24, 140, 28, 8), { so: "fill duo" }), peca(ret(36, 204, 140, 28, 8), { so: "fill duo" }),
    cheio(ret(26, 14, 160, 48, 18), { so: "line" }), cheio(ret(26, 194, 160, 48, 18), { so: "line" }),
    ...risco("M164 174H184A26 26 0 0 1 210 200V210A22 22 0 0 0 232 232"),
  ] },
  { id: "bandeirinhas", tags: "bandeirinhas festa junina arraial arraiá quermesse varal quadrilha bunting", camadas: [
    peca(bandeira(128, 0, 34, 82, 28), { so: "fill" }), peca(bandeira(54, 14, 34, 82, 28), { esp: 1, so: "fill" }),
    peca(bandeira(128, 0, 40, 82, 24), { so: "duo" }), peca(bandeira(56, 14, 40, 82, 24), { esp: 1, so: "duo" }),
    linha(bandeira(128, 0, 40, 82, 24), { so: "line", w: 18 }), linha(bandeira(56, 14, 40, 82, 24), { esp: 1, so: "line", w: 18 }),
    ...risco("M20 76Q128 138 236 76", { w: 16 }),
  ] },
  { id: "maquina-de-costura", tags: "máquina de costura costureira ateliê modista confecção alfaiate roupa sewing", camadas: [
    linha("M204 88H232", { so: "line duo" }), linha("M64 140V196", { so: "line duo" }),
    peca("M36 68A24 24 0 0 1 60 44H172A32 32 0 0 1 204 76V194H148V128A20 20 0 0 0 128 108H92V128A12 12 0 0 1 80 140H48A12 12 0 0 1 36 128Z"),
    cheio("M204 88H232Z", { so: "fill" }), ...risco("M232 68V108"),
    peca(ret(20, 194, 216, 40, 12)),
    cheio("M64 140V164Z", { so: "fill" }),
  ] },
  { id: "sanfona", tags: "sanfona acordeão forró gaita sanfoneiro baião fole instrumento accordion", camadas: [
    cheio(reta([60, 58], [77, 68], [94, 58], [111, 68], [128, 58], [145, 68], [162, 58], [179, 68], [196, 58], [196, 200], [179, 190], [162, 200], [145, 190], [128, 200], [111, 190], [94, 200], [77, 190], [60, 200]) + "Z", { so: "fill" }),
    peca(reta([74, 72], [92, 60], [110, 72], [128, 60], [146, 72], [164, 60], [182, 72], [182, 188], [164, 200], [146, 188], [128, 200], [110, 188], [92, 200], [74, 188]) + "Z", { so: "line duo" }),
    linha(reta([110, 72], [110, 188]) + reta([146, 72], [146, 188]), { so: "line duo" }), linha(reta([111, 20], [111, 240]) + reta([145, 20], [145, 240]), { so: "fill" }),
    peca(poli(leque([[30, 48], [62, 48], [62, 212], [30, 212]]), 10), { so: "fill" }), peca(poli(leque([[194, 48], [226, 48], [226, 212], [194, 212]]), 10), { so: "fill" }),
    peca(poli(leque([[30, 48], [74, 48], [74, 212], [30, 212]]), 12), { so: "line duo" }), peca(poli(leque([[182, 48], [226, 48], [226, 212], [182, 212]]), 12), { so: "line duo" }),
    linha([89, 130, 171].map((y) => reta([10, y], [42, y])).join(""), { so: "fill" }), linha([89, 130, 171].map((y) => reta([30, y], [74, y])).join(""), { so: "line duo" }),
    ...[89, 130, 171].map((y) => ponto(elipse(...leque([[210, y]])[0], 8), { so: "fill" })), ...[89, 130, 171].map((y) => ponto(elipse(...leque([[204, y]])[0], 6), { so: "duo" })),
  ] },
  { id: "berimbau", tags: "berimbau capoeira capoeirista bahia cabaça roda instrumento", camadas: [
    peca(inclina(elipse(94, 202, 33)), { so: "fill" }), ponto(inclina(oval(74, 202, 10, 19)), { so: "fill" }),
    peca(inclina("M72 174A35 35 0 1 1 72 230Z"), { so: "line duo" }),
    cheio(inclina("M176 14C96 62 92 198 172 246C106 192 110 72 176 14Z"), { so: "fill" }), cheio(inclina("M176 16L172 244Z"), { so: "fill" }),
    linha(inclina("M174 18C102 66 98 192 170 240"), { so: "line", w: 26 }), linha(inclina("M174 18C102 66 98 192 170 240"), { so: "duo", w: 20 }),
    linha(inclina("M174 18L170 240"), { so: "line", w: 14 }), linha(inclina("M174 18L170 240"), { so: "duo", w: 11 }),
  ] },
  { id: "dinossauro", tags: "dinossauro dino dinossaurinho infantil jurássico brontossauro criança dinosaur", camadas: [
    peca("M20 148C42 158 58 146 74 128C88 111 104 101 124 101C142 101 152 92 152 74V60A36 36 0 0 1 188 24H202A34 34 0 0 1 236 58A20 20 0 0 1 216 78H202A14 14 0 0 0 188 92C188 118 206 130 206 160V230H168V206A18 18 0 0 0 150 188H134A18 18 0 0 0 116 206V230H78V214C78 202 70 197 58 193C38 186 24 170 20 148Z"),
    ponto(elipse(194, 54, 8)),
  ] },
  { id: "unicornio", tags: "unicórnio crina chifre infantil criança cavalo mágico unicorn", camadas: [
    peca("M152 58A36 36 0 0 1 200 86A35 35 0 0 1 214 136A35 35 0 0 1 214 186A36 36 0 0 1 208 235.95H150V100Z"),
    peca("M102 96L52 18L136 66Z"),
    linha("M57 63L99 23", { so: "fill", w: 10 }),
    peca("M116 80L40 150C24 164 32 192 56 192C76 192 84 180 104 180C122 180 130 190 126 206C122 219 110 224 104 236H180C186 200 186 166 178 134C171 104 158 84 154 46C141 49 130 67 116 80Z"),
    ponto(elipse(122, 120, 9)),
  ] },
  { id: "pandeiro", tags: "pandeiro platinela samba pagode roda percussão instrumento tambourine", camadas: [
    peca(gira("M26 83V150C26 182 72 204 128 204S230 182 230 150V83Z", -18, 128, 120)),
    furo(gira("M34.4 70V150C34.4 178 80 196 128 196S221.6 178 221.6 150V70Z", -18, 128, 120), { so: "fill" }),
    furo(gira("M26 83V150C26 182 72 204 128 204S230 182 230 150V83Z", -18, 128, 120), { so: "duo" }),
    cheio(gira(oval(128, 83, 102, 49), -18, 128, 120), { so: "fill" }), peca(gira(oval(128, 83, 102, 49), -18, 128, 120), { so: "line duo" }),
    ...[[68, 154, 18], [128, 168, 0], [188, 154, -18]].map(([x, y, g]) => cheio(gira(gira(elipse(x, y, 13, 5), g, x, y), -18, 128, 120))),
  ] },
  { id: "anjo", tags: "anjo anjinho auréola asas lembrança igreja bebê batizado angel", camadas: [
    peca("M116 142C98 96 58 74 22 72C14 104 24 124 42 134C38 154 50 170 70 170C78 184 92 186 108 176Z", { esp: 1, so: "fill line" }),
    furo("M116 142C98 96 58 74 22 72C14 104 24 124 42 134C38 154 50 170 70 170C78 184 92 186 108 176Z", { esp: 1, so: "duo" }),
    peca("M128 126C148 126 158 138 164 158L184 236H72L92 158C98 138 108 126 128 126Z"),
    peca(elipse(128, 100, 27)),
    ...risco(elipse(128, 34, 38, 17), { w: 16 }),
  ] },
];
