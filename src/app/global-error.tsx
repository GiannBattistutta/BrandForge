"use client";
import { useTravou } from "@/components/Travou";
import "./globals.css";
/** Quando nem o topo do site abriu. Aqui não há menu: a saída é tentar de novo ou voltar ao começo. */
export default function G({ error, reset }: { error: Error; reset: () => void }) {
  useTravou(error);
  return <html lang="pt-BR"><body><title>O site travou | BrandForge</title><main className="larga cabeca"><div className="vazio-tela"><h1>O site travou</h1><p>Seu logo continua guardado neste aparelho.</p><div className="linha"><button className="bt forte" onClick={reset}>Tentar de novo</button>{/* Endereço comum de propósito: recarrega tudo do zero. */}<a className="bt" href="/">Voltar ao início</a></div></div></main></body></html>;
}
