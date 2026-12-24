"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, download, forgetMe, local } from "@/lib/client";
import { DIAS_PARA_RESPONDER, fimDoPrazo } from "@/lib/devolucao";
import { brl, PACKAGES, PRO, type PackageId } from "@/lib/plans";
type C = { email: string; pedidos: { id: string; package: PackageId; brand: string; cents: number; status: string; created_at: number; paid_at?: number | null; devolucao?: number | null }[]; assinatura: { plan: keyof typeof PRO; status: string; period_end: number; cancel_at_end: number } | null };
type Compra = C["pedidos"][number];
const dia = (t: number) => new Date(Number(t)).toLocaleDateString("pt-BR");
/** Uma compra que ainda dá para devolver, ou que já espera a resposta. */
function Devolver({ p, aoPedir }: { p: Compra; aoPedir: (quando: number) => void }) {
  const [certeza, setCerteza] = useState(false), [indo, setIndo] = useState(false), [erro, setErro] = useState(""), foco = useRef<HTMLButtonElement>(null), volta = useRef<HTMLButtonElement>(null), abriu = useRef(false);
  useEffect(() => { if (certeza) { abriu.current = true; foco.current?.focus(); } else if (abriu.current) volta.current?.focus(); }, [certeza]);
  const o = `${PACKAGES[p.package].label} de “${p.brand}”`;
  if (p.devolucao) return <li className="aviso" id={`dev-${p.id}`} tabIndex={-1}>Devolução do pacote {o} pedida em {dia(p.devolucao)}. A resposta chega no seu e-mail em até {DIAS_PARA_RESPONDER} dias.</li>;
  const pedir = async () => {
    if (indo) return;
    setIndo(true); setErro("");
    try { aoPedir((await api<{ pedidoEm: number }>(`/api/pedidos/${p.id}/devolver`, "POST")).pedidoEm); requestAnimationFrame(() => document.getElementById(`dev-${p.id}`)?.focus()); }
    catch (e) { setErro((e as Error).message); setIndo(false); }
  };
  return <li className="pilha" style={{ gap: ".5rem" }}>
    <div className="linha"><p style={{ flex: "1 1 14rem" }}>Mudou de ideia? Você pode desistir do pacote {o} até {dia(fimDoPrazo(Number(p.paid_at)) - 1)}.</p>{!certeza && <button ref={volta} className="bt mini" aria-label={`Pedir devolução do pacote ${o}`} onClick={() => setCerteza(true)}>Pedir devolução</button>}</div>
    {certeza && <div className="vazio-tela" style={{ padding: "1.25rem" }}><p id={`q-${p.id}`}>Quer desistir do pacote {o} e receber {brl(Number(p.cents))} de volta? Quando o dinheiro voltar, o pacote sai do logo. O logo continua salvo.</p>
      <div className="linha"><button className="bt" aria-describedby={`q-${p.id}`} aria-disabled={indo || undefined} onClick={pedir}>{indo ? "Pedindo…" : "Sim, pedir devolução"}</button><button ref={foco} className="bt leve" aria-describedby={`q-${p.id}`} onClick={() => { setErro(""); setCerteza(false); }}>Ficar com o pacote</button></div></div>}
    <p role="alert" className={erro ? "erro" : "sr"}>{erro}</p></li>;
}
export default function Conta() {
  const [c, setC] = useState<C | null | undefined>(), [err, setErr] = useState(""), [pw, setPw] = useState(""), [delErr, setDelErr] = useState(""), [novo, setNovo] = useState(false);
  useEffect(() => { setNovo(new URLSearchParams(location.search).has("pro")); api<C>("/api/conta").then(setC).catch((e: ApiError) => { if (e.status === 401) setC(null); else setErr(e.message); }); }, []);
  const go = async (f: () => Promise<void>) => { setErr(""); try { await f(); } catch (e) { setErr((e as Error).message); } };
  if (c === null) return <div className="larga cabeca"><div className="vazio-tela"><h1>Sua conta</h1><p>Entre para ver suas compras, a assinatura e os logos guardados.</p><Link className="bt forte" href="/entrar?volta=/conta">Entrar ou criar conta</Link></div></div>;
  if (!c && err) return <div className="larga cabeca"><div className="vazio-tela"><h1>Sua conta não abriu</h1><p role="alert">{err}</p><button className="bt forte" onClick={() => location.reload()}>Tentar de novo</button></div></div>;
  if (!c) return <div className="estreita cabeca" aria-busy="true" />;
  const s = c.assinatura, on = s && ["active", "trialing", "past_due"].includes(s.status), paid = c.pedidos.filter((p) => p.status !== "aberto"), devolver = paid.filter((p) => p.status === "pago" && (p.devolucao || (p.paid_at && Date.now() < fimDoPrazo(Number(p.paid_at)))));
  return <div className="estreita pilha" style={{ gap: "2.5rem", paddingBlock: "2rem" }}>
    <div className="pilha"><h1>Sua conta</h1><p>{c.email}</p>{err && <p className="erro" role="alert">{err}</p>}{novo && on && <p className="aviso" role="status">Pro ativado. Todos os arquivos dos seus logos estão liberados.</p>}</div>
    <section className="pilha"><h2>Assinatura</h2>{on ? <><p>{PRO[s.plan].label}. {s.cancel_at_end ? `Cancelada, vale até ${dia(s.period_end)}.` : `Renova em ${dia(s.period_end)} por ${brl(PRO[s.plan].cents)}.`}</p>{s.status === "past_due" && <p className="erro">O último pagamento não passou. Atualize o cartão para não perder o acesso.</p>}<div><button className="bt" onClick={() => go(async () => { location.href = (await api<{ url: string }>("/api/portal", "POST")).url; })}>{s.cancel_at_end ? "Ver assinatura" : "Cancelar ou trocar cartão"}</button></div></> : <p>Você não tem assinatura. <Link href="/planos">Ver o plano Pro</Link></p>}</section>
    <section className="pilha"><h2>Compras</h2>{paid.length ? <table className="pedidos"><thead><tr><th>Logo</th><th>Pacote</th><th>Valor</th><th>Data</th></tr></thead><tbody>{paid.map((p) => <tr key={p.id}><td>{p.brand}</td><td>{PACKAGES[p.package].label}{p.status === "reembolsado" ? " (devolvido)" : ""}</td><td>{brl(Number(p.cents))}</td><td>{dia(p.created_at)}</td></tr>)}</tbody></table> : <p>Nenhuma compra ainda. O que você comprar fica em <Link href="/marcas">Meus logos</Link> para baixar de novo.</p>}
      {devolver.length > 0 && <ul className="pilha">{devolver.map((p) => <Devolver key={p.id} p={p} aoPedir={(quando) => setC({ ...c, pedidos: c.pedidos.map((x) => (x.id === p.id ? { ...x, devolucao: quando } : x)) })} />)}</ul>}
      <p className="pequeno">Algo deu errado com uma compra? <Link href="/ajuda">Ver a ajuda</Link></p></section>
    <section className="pilha"><h2>Seus dados</h2><div className="linha"><button className="bt mini" onClick={() => go(async () => { await download("/api/conta?levar", "meus-dados.json"); })}>Baixar meus dados</button><button className="bt mini" onClick={() => go(async () => { await api("/api/auth/sair", "POST"); forgetMe(); local.set("pendentes", null); location.href = "/"; })}>Sair da conta</button></div>
      <details><summary style={{ minHeight: 44, cursor: "pointer" }}>Apagar minha conta</summary><form className="pilha" style={{ marginTop: ".5rem" }} onSubmit={(e) => { e.preventDefault(); setDelErr(""); api("/api/conta", "DELETE", { senha: pw }).then(() => { local.set("pendentes", null); location.href = "/"; }).catch((x: Error) => { setDelErr(x.message); document.getElementById("pw")?.focus(); }); }}><p>Apaga seus logos e cancela a assinatura. Baixe antes os arquivos que comprou: não dá para recuperar depois. Se quer o dinheiro de uma compra de volta, peça a devolução e espere a resposta antes de apagar.</p><div className="campo"><label htmlFor="pw">Digite sua senha para confirmar</label><input id="pw" type="password" autoComplete="current-password" value={pw} aria-invalid={!!delErr || undefined} aria-describedby={delErr ? "pw-e" : undefined} onChange={(e) => { setPw(e.target.value); setDelErr(""); }} />{delErr && <p className="erro" id="pw-e" role="alert">{delErr}</p>}</div><div><button className="bt" style={{ borderColor: "var(--erro)", color: "var(--erro)" }} disabled={!pw}>Apagar conta e logos</button></div></form></details></section>
  </div>;
}
