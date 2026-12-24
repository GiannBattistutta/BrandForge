import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Barra, Topo } from "@/components/Chrome";
import { VotosNovos } from "@/components/VotosNovos";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3210"),
  title: { default: "BrandForge: crie o logo do que você quiser", template: "%s | BrandForge" },
  description: "Escreva o nome e veja seu logo pronto. Não sabe o que quer? Responda uma entrevista curta. Prévia grátis e arquivos a partir de R$ 19,90.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "BrandForge" },
  appleWebApp: { capable: true, title: "BrandForge", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple.png" },
};
export const viewport: Viewport = { themeColor: "#0b3d2e", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR"><body>
      <a href="#conteudo" className="pular">Ir para o conteúdo</a>
      <Topo />
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <footer className="rodape"><div className="larga linha">
        <p>BrandForge. Logos para tudo o que você inventa.</p>
        <nav aria-label="Rodapé"><Link href="/logo-para">Tipos de logo</Link><Link href="/planos">Preços</Link><Link href="/ajuda">Ajuda</Link><Link href="/termos">Termos</Link><Link href="/privacidade">Privacidade</Link></nav>
      </div></footer>
      <VotosNovos />
      <Barra />
    </body></html>
  );
}
