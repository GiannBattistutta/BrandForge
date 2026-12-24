import svgpath from "svgpath";
// Ajudantes para escrever as camadas. Malha de 256 × 256, centro em 128.
const n = (v) => Math.round(v * 100) / 100;
export const elipse = (x, y, rx, ry = rx) => `M${n(x - rx)} ${n(y)}A${rx} ${ry} 0 1 1 ${n(x + rx)} ${n(y)}A${rx} ${ry} 0 1 1 ${n(x - rx)} ${n(y)}Z`;
export const ret = (x, y, w, h, r = 0) => (r ? `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${r} ${r} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${r} ${r} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${n(y)}Z` : `M${n(x)} ${n(y)}H${n(x + w)}V${n(y + h)}H${n(x)}Z`);
/** Polígono de cantos arredondados. Cada ponto aceita um raio próprio: [x, y, raio]. */
export function poli(pts, r = 0) {
  return pts.map((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], q = p[2] ?? r;
    const vai = (o) => { const L = Math.hypot(o[0] - p[0], o[1] - p[1]), k = Math.min(q, L / 2) / (L || 1); return [n(p[0] + (o[0] - p[0]) * k), n(p[1] + (o[1] - p[1]) * k)]; };
    const u = vai(a), v = vai(b); return `${i ? "L" : "M"}${u.join(" ")}Q${n(p[0])} ${n(p[1])} ${v.join(" ")}`;
  }).join("") + "Z";
}
/** Contorno ondulado (juba, flor, massa): `gomos` ondas em volta do centro. */
export function ondulado(x, y, r, gomos, fundo = 0.12, giro = -90) {
  const p = (k, q) => { const a = ((giro + (360 / gomos) * k) * Math.PI) / 180; return `${n(x + q * Math.cos(a))} ${n(y + q * Math.sin(a))}`; };
  return `M${p(0, r * (1 - fundo))}` + Array.from({ length: gomos }, (_, i) => `Q${p(i + 0.5, r * (1 + fundo))} ${p(i + 1, r * (1 - fundo))}`).join("") + "Z";
}
export const gira = (d, graus, x = 128, y = 128) => svgpath(d).abs().unarc().rotate(graus, x, y).round(2).toString();
export const move = (d, dx, dy) => svgpath(d).abs().translate(dx, dy).round(2).toString();
export const escala = (d, k, x = 128, y = 128) => svgpath(d).abs().unarc().translate(-x, -y).scale(k).translate(x, y).round(2).toString();
// As cinco camadas. `esp: 1` repete espelhado (x vira 256 − x). `so: "line duo"` limita a versão. `w` muda a grossura do traço.
export const peca = (d, o) => ({ t: "peca", d, ...o }), linha = (d, o) => ({ t: "linha", d, ...o }), ponto = (d, o) => ({ t: "ponto", d, ...o }), furo = (d, o) => ({ t: "furo", d, ...o }), cheio = (d, o) => ({ t: "cheio", d, ...o });
