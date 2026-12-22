import { z } from "zod";
import fontList from "./fonts.json";

export const FONTS = fontList as { id: string; label: string; weight: number; mood: StyleId[] }[];
export const STYLE_IDS = ["limpo", "classico", "elegante", "divertido", "marcante", "artesanal", "tech"] as const;
export type StyleId = (typeof STYLE_IDS)[number];
export const LAYOUTS = ["horizontal", "stacked", "wordmark", "badge", "block"] as const;
export type Layout = (typeof LAYOUTS)[number];
export const SHAPES = ["none", "circle", "squircle", "shield", "hexagon", "ring", "scallop", "arch"] as const;
export type Shape = (typeof SHAPES)[number];
export const GEOS = ["petalas", "orbitas", "ondas", "raios", "picos", "tijolos", "elos", "alvo", "folhas", "pontos", "dobra", "cubo"] as const;
export const ICON_STYLES = ["fill", "line", "duo"] as const;
export const DETAILS = ["none", "underline", "dot", "bars"] as const;

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const text = (max: number) => z.string().max(max).transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim());

export const LogoSpecSchema = z.object({
  v: z.literal(1),
  name: text(40).refine((s) => s.length > 0, "Escreva um nome."),
  tagline: text(60).default(""),
  purpose: z.string().max(30),
  style: z.enum(STYLE_IDS),
  layout: z.enum(LAYOUTS),
  mark: z.discriminatedUnion("type", [
    z.object({ type: z.literal("icon"), id: z.string().max(40).regex(/^[a-z0-9-]+$/), look: z.enum(ICON_STYLES) }),
    z.object({ type: z.literal("monogram"), text: text(3) }),
    z.object({ type: z.literal("geo"), kind: z.enum(GEOS), seed: z.number().int().min(0).max(9999) }),
    z.object({ type: z.literal("none") }),
  ]),
  shape: z.enum(SHAPES),
  font: z.string().refine((f) => FONTS.some((x) => x.id === f), "Fonte desconhecida."),
  letterCase: z.enum(["original", "upper", "lower"]),
  tracking: z.number().min(-0.06).max(0.4),
  markScale: z.number().min(0.5).max(1.8),
  gap: z.number().min(0.3).max(2),
  detail: z.enum(DETAILS).default("none"),
  accentWord: z.boolean().default(false),
  /** Dados impressos no cartão, na assinatura e na etiqueta. Não entram no logo. */
  contact: z.object({ name: text(40), role: text(40), phone: text(40), link: text(50), product: text(30) }).partial().optional(),
  colors: z.object({ primary: hex, accent: hex, text: hex, bg: hex }),
});
export type LogoSpec = z.infer<typeof LogoSpecSchema>;

export type IconData = Record<string, { t: string; fill: string; line: string; duo: [string, string] }>;
