import type { LogoSpec } from "@/engine/types";
import { plain } from "@/engine/search";

export type PackageId = "logo" | "identidade" | "kit";
export type Tier = "gratis" | PackageId | "pro";
/** Preços em centavos. Compra avulsa por marca; os pacotes são cumulativos. */
export const PACKAGES: Record<PackageId, { label: string; cents: number; lead: string; items: string[] }> = {
  logo: { label: "Logo", cents: 1990, lead: "Só o logo, para começar a usar hoje", items: ["Imagem grande, com e sem fundo (PNG)", "Arquivos para a gráfica (SVG e PDF)", "Mude cor e letra depois, sem pagar de novo"] },
  identidade: { label: "Identidade", cents: 3490, lead: "O logo certo para cada lugar", items: ["Tudo do pacote Logo", "Versões para fundo claro, escuro, preto, branco e sem a frase", "Foto de perfil, ícone de site e símbolo separado", "Guia com as suas cores e letras (PDF)"] },
  kit: { label: "Kit completo", cents: 4990, lead: "Tudo pronto para postar e imprimir", items: ["Tudo do pacote Identidade", "Post, story e capas do Facebook e do YouTube", "Cartão, adesivo e etiqueta prontos para a gráfica (PDF)", "Assinatura de e-mail e ícone de app"] },
};
export const PACKAGE_IDS = Object.keys(PACKAGES) as PackageId[];
export const PRO = {
  mensal: { label: "Pro mensal", cents: 5990, interval: "month" as const, per: "por mês" },
  anual: { label: "Pro anual", cents: 49900, interval: "year" as const, per: "por ano" },
};
export const PRO_ITEMS = ["Kit completo em todos os seus logos", "Quantos logos quiser", "Para quem cria para clientes ou tem vários projetos", "Cancele pela sua conta, sem falar com ninguém"];
export const FREE_PROJECTS = 5;

export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const RANK: Record<Tier, number> = { gratis: 0, logo: 1, identidade: 2, kit: 3, pro: 3 };
export const covers = (tier: Tier, need: PackageId) => RANK[tier] >= RANK[need];
/** No upgrade, paga-se só a diferença. */
export const priceFor = (want: PackageId, have: Tier) => (have === "gratis" ? PACKAGES[want].cents : have === "pro" ? 0 : Math.max(0, PACKAGES[want].cents - PACKAGES[have].cents));

/** A amostra grátis: o que a pessoa leva sem pagar nada. Ver docs/DECISOES.md. */
export function samplePolicy(_spec: LogoSpec): { width: number; watermark: boolean } {
  // TODO(human): decidir quão generosa é a amostra grátis (largura em px e marca-d'água).
  return { width: 600, watermark: false };
}

export function editDistance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return row[b.length];
}
/** A compra vale para uma marca: corrigir a grafia pode, trocar por outra marca não. */
export function sameBrand(licensed: string, current: string) {
  const a = plain(licensed).replace(/[^a-z0-9]/g, ""), b = plain(current).replace(/[^a-z0-9]/g, "");
  return editDistance(a, b) <= (Math.max(a.length, b.length) > 6 ? 2 : 1);
}
