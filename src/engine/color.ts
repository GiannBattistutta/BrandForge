// Cor em OKLCH: passos iguais parecem iguais ao olho, então contraste e escalas ficam previsíveis.
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
type RGB = { r: number; g: number; b: number };
export type OKLCH = { l: number; c: number; h: number };

export function hexToRgb(hex: string): RGB {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
export function rgbToHex({ r, g, b }: RGB) {
  const t = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
  return `#${t(r)}${t(g)}${t(b)}`;
}
const toLin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const toSrgb = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255;

function rgbToOklab({ r, g, b }: RGB) {
  const [R, G, B] = [toLin(r), toLin(g), toLin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}
function oklabToLin(L: number, a: number, b: number): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}
export function hexToOklch(hex: string): OKLCH {
  const { L, a, b } = rgbToOklab(hexToRgb(hex));
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c: Math.hypot(a, b), h };
}
/** Fora do sRGB, reduz a saturação mantendo tom e claridade. */
export function oklch(l: number, c: number, h: number): string {
  const hr = (h * Math.PI) / 180;
  const ok = (x: RGB) => [x.r, x.g, x.b].every((v) => v >= -1e-4 && v <= 1 + 1e-4);
  let lin = oklabToLin(l, c * Math.cos(hr), c * Math.sin(hr));
  for (let i = 0; i < 60 && !ok(lin) && c > 0; i++) {
    c *= 0.94;
    lin = oklabToLin(l, c * Math.cos(hr), c * Math.sin(hr));
  }
  return rgbToHex({ r: toSrgb(clamp(lin.r)), g: toSrgb(clamp(lin.g)), b: toSrgb(clamp(lin.b)) });
}
export function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** Distância perceptual ×100: < 2 igual ao olho, > 10 claramente diferente. */
export function deltaE(a: string, b: string) {
  const A = rgbToOklab(hexToRgb(a)), B = rgbToOklab(hexToRgb(b));
  return Math.hypot(A.L - B.L, A.a - B.a, A.b - B.b) * 100;
}
export function ensureContrast(fg: string, bg: string, target = 3) {
  if (contrast(fg, bg) >= target) return fg;
  const base = hexToOklch(fg);
  const dir = luminance(bg) > 0.18 ? -1 : 1;
  for (let i = 1; i <= 70; i++) {
    const c = oklch(clamp(base.l + dir * i * 0.015), base.c, base.h);
    if (contrast(c, bg) >= target) return c;
  }
  return dir < 0 ? "#000000" : "#ffffff";
}
/** Como a cor chega a quem não distingue vermelho ou verde (Machado, 2009). */
export function daltonico(hex: string, tipo: "vermelho" | "verde") {
  const { r, g, b } = hexToRgb(hex), [R, G, B] = [toLin(r), toLin(g), toLin(b)];
  const m = tipo === "vermelho"
    ? [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998]
    : [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881];
  const v = (i: number) => toSrgb(clamp(m[i] * R + m[i + 1] * G + m[i + 2] * B));
  return rgbToHex({ r: v(0), g: v(3), b: v(6) });
}
export const isDark = (hex: string) => luminance(hex) < 0.18;
export const onColor = (bg: string, dark = "#16181d") => (contrast("#ffffff", bg) >= Math.min(3, contrast(dark, bg)) ? "#ffffff" : dark);
/** Aproximação para conversa com gráfica; o perfil de cor real é definido por quem imprime. */
export function toCmyk(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const k = 1 - Math.max(R, G, B);
  if (k >= 0.999) return [0, 0, 0, 100];
  return [(1 - R - k) / (1 - k), (1 - G - k) / (1 - k), (1 - B - k) / (1 - k), k].map((v) => Math.round(v * 100));
}
