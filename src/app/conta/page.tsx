"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError, download, forgetMe } from "@/lib/client";
import { brl, PACKAGES, PRO, type PackageId } from "@/lib/plans";
type C = { email: string; pedidos: { id: string; package: PackageId; brand: string; cents: number; status: string; created_at: number }[]; assinatura: { plan: keyof typeof PRO; status: string; period_end: number; cancel_at_end: number } | null };
const dia = (t: number) => new Date(Number(t)).toLocaleDateString("pt-BR");
export default function Conta() {
  const [c, setC] = useState<C | null | undefined>(), [err, setErr] = useState(""), [pw, setPw] = useState(""), [novo, setNovo] = useState(false);
  useEffect(() => { setNovo(new URLSearchParams(location.search).has("pro")); api<C>("/api/conta").then(setC).catch((e: ApiError) => { if (e.status === 401) setC(null); else setErr(e.message); }); }, []);
  const go = async (f: () => Promise<void>) => { setErr(""); try { await f(); } catch (e) { setErr((e as Error).message); } };
  if (c === null) return <div className="larga cabeca"><div className="vazio-tela"><h1>Sua conta</h1><p>Entre para ver compras, assinatura e marcas salvas.</p><Link className="bt forte" href="/entrar?volta=/conta">Entrar ou criar conta</Link></div></div>;
  if (!c) return <div className="estreita cabeca" aria-busy={!err}>{err && <p className="erro">{err}</p>}</div>;
  const s = c.assinatura, on = s && ["active", "trialing", "past_due"].includes(s.status), paid = c.pedidos.filter((p) => p.status !== "aberto");
  return <div className="estreita pilha" style={{ gap: "2.5rem", paddingBlock: "2rem" }}>
    <div className="pilha"><h1>Sua conta</h1><p>{c.email}</p>{err && <p className="erro" role="alert">{err}</p>}{novo && on && <p className="aviso" role="status">Pro ativado. Todos os arquivos das suas marcas estão liberados.</p>}</div>
    <section className="pilha"><h2>Assinatura</h2>{on ? <><p>{PRO[s.plan].label}. {s.cancel_at_end ? `Cancelada, vale até ${dia(s.period_end)}.` : `Renova em ${dia(s.period_end)} por ${brl(PRO[s.plan].cents)}.`}</p>{s.status === "past_due" && <p className="erro">O último pagamento não passou. Atualize o cartão para não perder o acesso.</p>}<div><button className="bt" onClick={() => go(async () => { location.href = (await api<{ url: string }>("/api/portal", "POST")).url; })}>{s.cancel_at_end ? "Ver assinatura" : "Cancelar ou trocar cartão"}</button></div></> : <p>Você não tem assinatura. <Link href="/planos">Ver o plano Pro</Link></p>}</section>
    <section className="pilha"><h2>Compras</h2>{paid.length ? <table className="pedidos"><thead><tr><th>Marca</th><th>Pacote</th><th>Valor</th><th>Data</th></tr></thead><tbody>{paid.map((p) => <tr key={p.id}><td>{p.brand}</td><td>{PACKAGES[p.package].label}{p.status === "reembolsado" ? " (devolvido)" : ""}</td><td>{brl(Number(p.cents))}</td><td>{dia(p.created_at)}</td></tr>)}</tbody></table> : <p>Nenhuma compra ainda. O que você comprar fica em <Link href="/marcas">Minhas marcas</Link> para baixar de novo.</p>}</section>
    <section className="pilha"><h2>Seus dados</h2><div className="linha"><button className="bt mini" onClick={() => go(() => download("/api/conta?levar", "meus-dados.json"))}>Baixar meus dados</button><button className="bt mini" onClick={() => go(async () => { await api("/api/auth/sair", "POST"); forgetMe(); location.href = "/"; })}>Sair da conta</button></div>
      <details><summary style={{ minHeight: 44, cursor: "pointer" }}>Apagar minha conta</summary><form className="pilha" style={{ marginTop: ".5rem" }} onSubmit={(e) => { e.preventDefault(); void go(async () => { await api("/api/conta", "DELETE", { senha: pw }); location.href = "/"; }); }}><p>Apaga suas marcas e cancela a assinatura. Baixe antes os arquivos que comprou: não dá para recuperar depois.</p><div className="campo"><label htmlFor="pw">Digite sua senha para confirmar</label><input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div><div><button className="bt" style={{ borderColor: "var(--erro)", color: "var(--erro)" }} disabled={!pw}>Apagar conta e marcas</button></div></form></details></section>
  </div>;
}
