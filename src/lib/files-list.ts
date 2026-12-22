import type { PackageId } from "./plans";
/** Lista leve para o navegador. O teste saas.test.ts garante que ela bate com a do servidor. */
export const ARQUIVOS: { id: string; label: string; need: PackageId }[] = [
  { id: "logo-png", label: "Logo em PNG", need: "logo" }, { id: "logo-svg", label: "Logo em SVG", need: "logo" }, { id: "logo-pdf", label: "Logo em PDF", need: "logo" },
  { id: "logo-dark-png", label: "Logo fundo contrário, PNG", need: "identidade" }, { id: "logo-dark-svg", label: "Logo fundo contrário, SVG", need: "identidade" },
  { id: "logo-black-png", label: "Logo preto, PNG", need: "identidade" }, { id: "logo-black-svg", label: "Logo preto, SVG", need: "identidade" },
  { id: "logo-white-png", label: "Logo branco, PNG", need: "identidade" }, { id: "logo-white-svg", label: "Logo branco, SVG", need: "identidade" },
  { id: "simbolo-png", label: "Símbolo em PNG", need: "identidade" }, { id: "simbolo-svg", label: "Símbolo em SVG", need: "identidade" }, { id: "guia", label: "Guia da marca", need: "identidade" },
  { id: "avatar", label: "Foto de perfil", need: "identidade" }, { id: "favicon", label: "Ícone de site", need: "identidade" },
  { id: "post", label: "Post de abertura", need: "kit" }, { id: "story", label: "Story", need: "kit" }, { id: "capa", label: "Capa do YouTube", need: "kit" }, { id: "cartao", label: "Cartão de visita", need: "kit" }, { id: "verso", label: "Verso do cartão", need: "kit" },
  { id: "assinatura", label: "Assinatura de e-mail", need: "kit" }, { id: "adesivo", label: "Adesivo redondo", need: "kit" }, { id: "etiqueta", label: "Etiqueta de produto", need: "kit" }, { id: "appicon", label: "Ícone de app", need: "kit" },
  { id: "cartao-pdf", label: "Cartão para gráfica", need: "kit" }, { id: "adesivo-pdf", label: "Adesivo de 50 mm", need: "kit" },
];
