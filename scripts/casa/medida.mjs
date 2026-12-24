import sharp from "sharp";
/** Fio ou fresta fina demais some no cartão e entope no bordado. Conta os pontos perdidos ao engrossar e afinar (raio 3,5 na malha de 256). */
export async function finos(d) {
  const N = 256, a = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="${N}" height="${N}"><rect width="256" height="256" fill="#fff"/><path d="${d}"/></svg>`)).greyscale().raw().toBuffer(), v = Uint8Array.from(a, (x) => (x < 128 ? 1 : 0));
  const disco = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 12.3) disco.push([x, y]);
  const op = (s, alvo) => { const o = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o[y * N + x] = disco.some(([i, j]) => { const X = x + i, Y = y + j; return X >= 0 && Y >= 0 && X < N && Y < N && s[Y * N + X] === alvo; }) ? alvo : 1 - alvo; return o; };
  const abre = op(op(v, 0), 1), fecha = op(op(v, 1), 0); let fio = 0, fresta = 0, x0 = N, x1 = 0, y0 = N, y1 = 0, tinta = 0;
  for (let i = 0; i < N * N; i++) { if (v[i]) { tinta++; x0 = Math.min(x0, i % N); x1 = Math.max(x1, i % N); y0 = Math.min(y0, (i / N) | 0); y1 = Math.max(y1, (i / N) | 0); if (!abre[i]) fio++; } else if (fecha[i]) fresta++; }
  return { fio, fresta, caixa: [x0, y0, x1, y1], tinta: Math.round((tinta / (N * N)) * 100) };
}
