"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { contarPasso, useMe } from "@/lib/client";

export const Simbolo = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><path fill="#0b3d2e" d="M14 4h26a16 16 0 0 1 11 27.600A16 16 0 0 1 42 60H14A10 10 0 0 1 4 50V14A10 10 0 0 1 14 4Z" /><path fill="#ffb22e" d="M20 17h18a6 6 0 0 1 0 12H20zM20 36h20a6 6 0 0 1 0 12H20z" /></svg>
);
const I = {
  inicio: "M12 3 2 11h3v9h5v-6h4v6h5v-9h3z", criar: "M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z",
  marcas: "M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z", conta: "M12 12a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9m0 2c-5 0-8 2.500-8 6v1h16v-1c0-3.500-3-6-8-6",
};
export function Topo() {
  const path = usePathname(), me = useMe();
  useEffect(() => { document.body.dataset.tela = path === "/editor" ? "editor" : ""; }, [path]);
  useEffect(() => { contarPasso(path); }, [path]);
  useEffect(() => { if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  return (
    <header className="topo"><div className="larga">
      <Link href="/" className="marca"><Simbolo />BrandForge</Link>
      <nav aria-label="Principal">
        <Link href="/planos">Preços</Link>
        <Link href="/marcas">Meus logos</Link>
        {me ? <Link href="/conta">Conta</Link> : <Link href="/entrar">Entrar</Link>}
        <Link href="/criar" className="bt mini sempre">Criar logo</Link>
      </nav>
    </div></header>
  );
}
export function Barra() {
  const path = usePathname();
  const it = [["/", "Início", I.inicio], ["/criar", "Criar", I.criar], ["/marcas", "Meus logos", I.marcas], ["/conta", "Conta", I.conta]] as const;
  return <nav className="barra" aria-label="Atalhos">{it.map(([h, t, d]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{t}</Link>)}</nav>;
}
