import type { PackageId } from "./plans";
/** Lista leve para o navegador. O teste saas.test.ts garante que ela bate com a do servidor. */
export const ARQUIVOS: { id: string; label: string; need: PackageId; frase?: true }[] = [
  { id: "logo-png", label: "Logo em imagem (PNG)", need: "logo" }, { id: "logo-fundo-png", label: "Logo com fundo (PNG)", need: "logo" }, { id: "logo-svg", label: "Logo para gráfica (SVG)", need: "logo" }, { id: "logo-pdf", label: "Logo para gráfica (PDF)", need: "logo" },
  { id: "logo-dark-png", label: "Logo para outro fundo (PNG)", need: "identidade" }, { id: "logo-dark-svg", label: "Logo para outro fundo (SVG)", need: "identidade" }, { id: "logo-dark-pdf", label: "Logo para outro fundo (PDF)", need: "identidade" },
  { id: "logo-black-png", label: "Logo todo preto (PNG)", need: "identidade" }, { id: "logo-black-svg", label: "Logo todo preto (SVG)", need: "identidade" }, { id: "logo-black-pdf", label: "Logo todo preto (PDF)", need: "identidade" },
  { id: "logo-white-png", label: "Logo todo branco (PNG)", need: "identidade" }, { id: "logo-white-svg", label: "Logo todo branco (SVG)", need: "identidade" }, { id: "logo-white-pdf", label: "Logo todo branco (PDF)", need: "identidade" },
  { id: "logo-sem-frase-png", label: "Logo sem a frase (PNG)", need: "identidade", frase: true }, { id: "logo-sem-frase-svg", label: "Logo sem a frase (SVG)", need: "identidade", frase: true },
  { id: "simbolo-png", label: "Só o símbolo (PNG)", need: "identidade" }, { id: "simbolo-svg", label: "Só o símbolo (SVG)", need: "identidade" }, { id: "guia", label: "Guia da marca", need: "identidade" },
  { id: "avatar", label: "Foto de perfil", need: "identidade" }, { id: "favicon", label: "Ícone de site", need: "identidade" },
  { id: "post", label: "Post de abertura", need: "kit" }, { id: "story", label: "Story", need: "kit" }, { id: "capa", label: "Capa do YouTube", need: "kit" }, { id: "facebook", label: "Capa do Facebook", need: "kit" }, { id: "cartao", label: "Cartão de visita", need: "kit" }, { id: "verso", label: "Verso do cartão", need: "kit" },
  { id: "assinatura", label: "Assinatura de e-mail", need: "kit" }, { id: "adesivo", label: "Adesivo redondo", need: "kit" }, { id: "etiqueta", label: "Etiqueta de produto", need: "kit" }, { id: "appicon", label: "Ícone de app", need: "kit" },
  { id: "cartao-pdf", label: "Cartão para gráfica", need: "kit" }, { id: "adesivo-pdf", label: "Adesivo para gráfica, redondo de 50 mm", need: "kit" }, { id: "etiqueta-pdf", label: "Etiqueta para gráfica", need: "kit" },
];
/** Agrupa por uso: a pessoa sabe onde vai usar, não o que é um SVG. */
export const GRUPOS: { titulo: string; dica: string; ids: string[] }[] = [
  { titulo: "Para o dia a dia", dica: "WhatsApp, Instagram, documentos e site.", ids: ["logo-fundo-png", "logo-png", "avatar", "favicon"] },
  { titulo: "Para a gráfica", dica: "Mande estes para quem vai imprimir, bordar ou fazer a placa.", ids: ["logo-pdf", "logo-svg", "logo-black-pdf", "cartao-pdf", "adesivo-pdf", "etiqueta-pdf"] },
  { titulo: "Para postar", dica: "Já no tamanho certo de cada rede.", ids: ["post", "story", "capa", "facebook"] },
  { titulo: "Cartão, etiqueta e assinatura", dica: "Os dados saem do que você preencheu em Nome.", ids: ["cartao", "verso", "assinatura", "adesivo", "etiqueta", "appicon"] },
  { titulo: "Para outros fundos", dica: "Quando o logo normal não aparece bem em cima da cor ou da foto.", ids: ["logo-dark-png", "logo-white-png", "logo-black-png", "simbolo-png", "logo-dark-pdf", "logo-white-pdf", "logo-dark-svg", "logo-white-svg", "logo-black-svg", "simbolo-svg"] },
  { titulo: "Para bordar e para tamanhos pequenos", dica: "Sem a frase, o nome fica maior e a linha não embola.", ids: ["logo-sem-frase-svg", "logo-sem-frase-png"] },
  { titulo: "Guia da marca", dica: "As cores e letras do seu logo, para mandar a quem for criar algo para você.", ids: ["guia"] },
];
