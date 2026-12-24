// Desenhos da casa: cada um é descrito uma vez, em camadas, e daqui saem as três versões do acervo
// (cheio, contorno e duas cores) com as mesmas grossuras do Phosphor. Malha de 256 × 256.
import nucleo from "paper/dist/paper-core.js";
import svgpath from "svgpath";
import sharp from "sharp";
nucleo.setup([1, 1]);
const { Path, CompoundPath } = nucleo;

export const GROSSO = { fill: 16, line: 24, duo: 16 };
const n = (v) => Math.round(v * 100) / 100;

/** Curvas e retas em lista: [["L"|"C", p0, ..., p1], ...] por subcaminho. */
function partes(d) {
  const subs = []; let cur, x0 = 0, y0 = 0;
  svgpath(d).abs().unarc().unshort().iterate((s, _i, x, y) => {
    const [c, ...a] = s, p = [x, y];
    if (c === "M") { cur = { segs: [], fechado: false, ini: [a[0], a[1]] }; subs.push(cur); [x0, y0] = a; return; }
    const reta = (q) => { if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.01) cur.segs.push([p, q]); };
    if (c === "L") reta(a); else if (c === "H") reta([a[0], y]); else if (c === "V") reta([x, a[0]]);
    else if (c === "Q") cur.segs.push([p, [x + (a[0] - x) * 2 / 3, y + (a[1] - y) * 2 / 3], [a[2] + (a[0] - a[2]) * 2 / 3, a[3] + (a[1] - a[3]) * 2 / 3], [a[2], a[3]]]);
    else if (c === "C") cur.segs.push([p, [a[0], a[1]], [a[2], a[3]], [a[4], a[5]]]);
    else if (c === "Z") { reta([x0, y0]); cur.fechado = true; }
  });
  return subs;
}
const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const corta = ([a, b, c, d]) => { const ab = meio(a, b), bc = meio(b, c), cd = meio(c, d), x = meio(ab, bc), y = meio(bc, cd), m = meio(x, y); return [[a, ab, x, m], [m, y, cd, d]]; };
const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 1e-6 ? null : [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const pontas = (s) => s.length === 2 ? [dir(s[0], s[1]), dir(s[0], s[1])] : [dir(s[0], s[1]) ?? dir(s[0], s[2]) ?? dir(s[0], s[3]), dir(s[2], s[3]) ?? dir(s[1], s[3]) ?? dir(s[0], s[3])];
const giro = (a, b) => Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]));
function miudo(s, k = 0) {
  if (s.length === 2) return [s];
  const [t0, t1] = pontas(s), m = corta(s), tm = pontas(m[0])[1];
  return k > 6 || (t0 && t1 && tm && giro(t0, tm) + giro(tm, t1) < 0.6) ? [s] : m.flatMap((x) => miudo(x, k + 1));
}
/** Traço de ponta redonda virado em forma cheia. */
function traco(d, larg) {
  const r = larg / 2; let tudo = null;
  const junta = (p) => { const q = p.unite(undefined, { insert: false }); tudo = tudo ? tudo.unite(q, { insert: false }) : q; };
  for (const sub of partes(d)) {
    if (!sub.segs.length) { junta(new Path.Circle({ center: sub.ini, radius: r, insert: false })); continue; }
    for (const seg of sub.segs.flatMap((s) => miudo(s))) {
      const [t0, t1] = pontas(seg), a = seg[0], b = seg[seg.length - 1];
      const lado = (k) => {
        const p0 = [a[0] - t0[1] * r * k, a[1] + t0[0] * r * k], p1 = [b[0] - t1[1] * r * k, b[1] + t1[0] * r * k];
        if (seg.length === 2) return [p0, p1];
        const c0 = Math.hypot(b[0] - a[0], b[1] - a[1]), c1 = (p1[0] - p0[0]) * (b[0] - a[0]) / c0 + (p1[1] - p0[1]) * (b[1] - a[1]) / c0, z = c1 / c0;
        const h0 = Math.hypot(seg[1][0] - a[0], seg[1][1] - a[1]) * z, h1 = Math.hypot(b[0] - seg[2][0], b[1] - seg[2][1]) * z;
        return [p0, [p0[0] + t0[0] * h0, p0[1] + t0[1] * h0], [p1[0] - t1[0] * h1, p1[1] - t1[1] * h1], p1];
      };
      const L = lado(1), R = lado(-1), P = (q) => `${q[0]} ${q[1]}`, ir = (s) => s.length === 2 ? `L${P(s[1])}` : `C${P(s[1])} ${P(s[2])} ${P(s[3])}`;
      junta(new Path({ pathData: `M${P(R[0])}${ir(R)}A${r} ${r} 0 0 1 ${P(L[L.length - 1])}${ir([...L].reverse())}A${r} ${r} 0 0 1 ${P(R[0])}Z`, insert: false }));
    }
  }
  return tudo;
}
const forma = (d) => new CompoundPath({ pathData: d, fillRule: "nonzero", insert: false }).unite(undefined, { insert: false });
const mais = (a, b) => (a ? a.unite(b, { insert: false }) : b), menos = (a, b) => (a ? a.subtract(b, { insert: false }) : a);
const espelha = (d) => svgpath(d).abs().unarc().matrix([-1, 0, 0, 1, 256, 0]).toString();

/** Abre "esp" em duas camadas e tira as que não valem para a versão pedida. */
const camadas = (des, look) => des.camadas.flatMap((c) => (c.so && !c.so.split(" ").includes(look) ? [] : c.esp ? [c, { ...c, [c.t]: 0, d: espelha(c.d) }] : [c]));

/** Uma versão do desenho. Devolve [recheio, traço]; só o "duo" tem recheio. */
function monta(des, look, folga = 0) {
  const W = GROSSO[look] + folga, vao = 14; let tinta = null, recheio = null;
  for (const c of camadas(des, look)) {
    const w = (c.w ?? W) + (c.w ? folga : 0);
    if (c.t === "peca") {
      const f = forma(c.d);
      if (look === "fill") { const g = mais(f, traco(c.d, W)); if (!c.junto && tinta) tinta = menos(tinta, mais(f, traco(c.d, W + vao * 2))); tinta = mais(tinta, g); }
      else { const b = traco(c.d, W); if (c.junto && tinta) { tinta = menos(tinta, f); tinta = mais(tinta, menos(b, recheioDe(c, look, des))); } else tinta = mais(menos(tinta, f), b); recheio = mais(recheio, f); }
    } else if (c.t === "linha") { const b = traco(c.d, look === "fill" ? (c.w ?? 14) + folga : w); tinta = look === "fill" ? menos(tinta, b) : mais(tinta, b); }
    else if (c.t === "ponto") { const f = forma(c.d), g = look === "line" ? mais(f, traco(c.d, 4 + folga)) : f; tinta = look === "fill" ? menos(tinta, g) : mais(tinta, g); }
    else if (c.t === "furo") { const f = forma(c.d); if (look === "fill") tinta = menos(tinta, f); else { tinta = mais(menos(tinta, f), traco(c.d, W)); recheio = menos(recheio, f); } }
    else if (c.t === "cheio") { const f = forma(c.d); tinta = mais(tinta, look === "fill" ? mais(f, traco(c.d, W)) : mais(f, traco(c.d, 4 + folga))); }
  }
  return [recheio, tinta];
}
/** Peça "junto": some a linha entre ela e a peça de trás, como se fossem uma só. */
function recheioDe(c, look, des) {
  let r = null; for (const x of camadas(des, look)) { if (x.d === c.d) break; if (x.t === "peca") r = mais(r, forma(x.d)); }
  return r ?? new Path({ insert: false });
}

/** A mesma coisa pintada camada por camada, sem conta de curvas. Serve só para conferir a de cima. */
function pintado(des, look) {
  const W = GROSSO[look], P = "#000", B = "#fff", out = [];
  const s = (d, w, cor) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, f = (d, cor) => `<path d="${d}" fill="${cor}"/>`;
  for (const c of camadas(des, look)) {
    if (c.t === "peca" && look === "fill") out.push(...(c.junto ? [] : [f(c.d, B), s(c.d, W + 28, B)]), f(c.d, P), s(c.d, W, P));
    else if (c.t === "peca") { if (c.junto) return null; out.push(f(c.d, B), s(c.d, W, P)); }
    else if (c.t === "linha") out.push(s(c.d, look === "fill" ? c.w ?? 14 : c.w ?? W, look === "fill" ? B : P));
    else if (c.t === "ponto") out.push(f(c.d, look === "fill" ? B : P), ...(look === "line" ? [s(c.d, 4, P)] : []));
    else if (c.t === "furo") out.push(f(c.d, B), ...(look === "fill" ? [] : [s(c.d, W, P)]));
    else if (c.t === "cheio") out.push(f(c.d, P), s(c.d, look === "fill" ? W : 4, P));
  }
  return out.join("");
}
const foto = (dentro, px = 512) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="${px}" height="${px}"><rect width="256" height="256" fill="#fff"/>${dentro}</svg>`)).greyscale().raw().toBuffer();
async function diferenca(a, b) { const [x, y] = await Promise.all([foto(a), foto(b)]); let k = 0; for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - y[i]) > 110) k++; return k; }

const noMeio = (s, t) => { const u = 1 - t, k = s.length === 2 ? [u, t] : [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3]; return [0, 1].map((i) => k.reduce((a, v, j) => a + v * s[j][i], 0)); };
/** Junta dois pedaços vizinhos num só quando a curva única passa pelo mesmo lugar. O cálculo picota; o arquivo não precisa. */
function emenda(a, b) {
  const ta = pontas(a), tb = pontas(b); if (!ta[1] || !tb[0] || giro(ta[1], tb[0]) > 0.06) return null;
  const p = a[0], q = b[b.length - 1];
  if (a.length === 2 && b.length === 2) return giro(ta[0], tb[1]) < 0.012 ? [p, q] : null;
  if (a.length === 2 || b.length === 2) return null;
  const da = Math.hypot(a[3][0] - a[2][0], a[3][1] - a[2][1]), db = Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]), t = da / (da + db || 1); if (t < 0.02 || t > 0.98) return null;
  const x = [p, [p[0] + (a[1][0] - p[0]) / t, p[1] + (a[1][1] - p[1]) / t], [q[0] + (b[2][0] - q[0]) / (1 - t), q[1] + (b[2][1] - q[1]) / (1 - t)], q];
  if (giro(ta[0], tb[1]) > 1.75) return null;
  const linha = Array.from({ length: 41 }, (_, i) => noMeio(x, i / 40));
  for (const s of [a, b]) for (const k of [0.2, 0.4, 0.6, 0.8, 1]) { const m = noMeio(s, k); let d = Infinity; for (let i = 0; i < 40; i++) { const [u, v] = [linha[i], linha[i + 1]], L = (v[0] - u[0]) ** 2 + (v[1] - u[1]) ** 2 || 1, z = Math.max(0, Math.min(1, ((m[0] - u[0]) * (v[0] - u[0]) + (m[1] - u[1]) * (v[1] - u[1])) / L)); d = Math.min(d, Math.hypot(m[0] - u[0] - z * (v[0] - u[0]), m[1] - u[1] - z * (v[1] - u[1]))); } if (d > 0.2) return null; }
  return x;
}
function texto(p) {
  if (!p || p.isEmpty()) return "";
  let out = "";
  for (const sub of partes(p.pathData)) {
    let ss = sub.segs.filter((s) => Math.hypot(s[0][0] - s.at(-1)[0], s[0][1] - s.at(-1)[1]) > 0.12 || s.length === 4 && Math.hypot(s[1][0] - s[2][0], s[1][1] - s[2][1]) > 1);
    // Sobra de conta: um risco sem área não é desenho.
    const area = Math.abs(ss.reduce((a, s) => a + s[0][0] * s.at(-1)[1] - s.at(-1)[0] * s[0][1], 0) / 2); if (ss.length < 2 || (area < 1.5 && ss.length < 6)) continue;
    ss = ss.map((s, i) => { const z = ss[(i + 1) % ss.length][0]; return [...s.slice(0, -1), z]; });
    for (let mudou = true; mudou && ss.length > 2; ) { mudou = false; for (let i = 0; i < ss.length && ss.length > 2; i++) { const j = (i + 1) % ss.length, x = emenda(ss[i], ss[j]); if (x) { ss[i] = x; ss.splice(j, 1); mudou = true; if (j < i) i--; } } }
    out += `M${n(ss[0][0][0])} ${n(ss[0][0][1])}` + ss.map((s) => (s.length === 2 ? "L" : "C") + s.slice(1).map((q) => `${n(q[0])} ${n(q[1])}`).join(" ")).join("") + "Z";
  }
  return svgpath(out).rel().round(1).toString();
}
/** Monta e confere. Quando a biblioteca de curvas tropeça em bordas que coincidem, um fio de diferença na grossura resolve. */
export async function fazer(des) {
  const out = {}, erros = [];
  for (const look of ["fill", "line", "duo"]) {
    const certo = pintado(des, look); let melhor = null, pior = Infinity;
    for (const folga of [0, 0.03, -0.03, 0.07, -0.07, 0.13, -0.13]) {
      let r; try { r = monta(des, look, folga).map(texto); } catch { continue; }
      const dif = certo === null ? 0 : await diferenca(`<path d="${r[1]}"/>`, certo);
      if (dif < pior) { pior = dif; melhor = r; }
      if (pior < 40) break;
    }
    if (!melhor) { erros.push(`${look}: não montou`); melhor = ["", ""]; } else if (pior >= 40) erros.push(`${look}: ${pior} pontos diferentes do pintado`);
    out[look] = look === "duo" ? melhor : melhor[1];
  }
  return { ...out, erros };
}
