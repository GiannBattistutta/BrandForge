"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/client";
type M = "entrar" | "criar" | "esqueci";
export default function Entrar() {
  const [m, setM] = useState<M>("criar"), [email, setEmail] = useState(""), [senha, setSenha] = useState(""), [ver, setVer] = useState(false), [err, setErr] = useState(""), [em, setEm] = useState<"" | "em" | "se">(""), [ok, setOk] = useState(false), [busy, setBusy] = useState(false), [volta, setVolta] = useState("/marcas");
  // Só caminhos internos: evita mandar a pessoa para outro site depois de entrar.
  useEffect(() => { const v = new URLSearchParams(location.search).get("volta") ?? ""; if (!v) setM("entrar"); try { const u = new URL(v, location.origin); if (v.startsWith("/") && u.origin === location.origin) setVolta(u.pathname + u.search); } catch { /* fica no padrão */ } }, []);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    const falta = (campo: "em" | "se", t: string) => { setErr(t); setEm(campo); document.getElementById(campo)?.focus(); };
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return falta("em", "Confira o e-mail: parece faltar algo.");
    if (m === "criar" && senha.length < 8) return falta("se", "Use pelo menos 8 caracteres na senha.");
    if (m === "entrar" && !senha) return falta("se", "Digite sua senha.");
    setBusy(true);
    try { await api(`/api/auth/${m}`, "POST", m === "esqueci" ? { email } : { email, senha }); if (m === "esqueci") setOk(true); else { location.href = volta; return; } }
    catch (x) { setErr((x as ApiError).message); setEm(""); }
    setBusy(false);
  };
  const sw = (x: M) => { setM(x); setErr(""); setEm(""); setOk(false); };
  /** Estes botões somem ao tocar: o foco vai para o título da tela nova. */
  const vai = (x: M) => { sw(x); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("tt")?.focus())); };
  return <form className="estreita pilha" style={{ maxWidth: 440, paddingBlock: "2.5rem" }} onSubmit={go} noValidate>
    {m !== "esqueci" && <div className="troca cheia" role="group" aria-label="Você já tem conta?">{([["criar", "Sou novo aqui"], ["entrar", "Já tenho conta"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={m === k} onClick={() => sw(k)}>{t}</button>)}</div>}
    <h1 id="tt" tabIndex={-1} style={{ fontSize: "2.25rem", outline: 0, boxShadow: "none" }}>{{ entrar: "Entrar", criar: "Criar conta", esqueci: "Nova senha" }[m]}</h1>
    <p className="suave">{{ entrar: "Seus logos e compras ficam aqui.", criar: "Para guardar seus logos e abrir em qualquer aparelho. É grátis.", esqueci: "Mandamos um link para você criar outra senha." }[m]}</p>
    <div role="status">{ok && <p className="aviso">Se este e-mail tem conta, o link chega em alguns minutos. Veja também a caixa de spam.</p>}</div>
    {!ok && <>
      <div className="campo"><label htmlFor="em">E-mail</label><input id="em" type="email" autoComplete="email" inputMode="email" value={email} aria-invalid={(!!err && em === "em") || undefined} aria-describedby={err && em === "em" ? "e-e" : undefined} onChange={(e) => { setEmail(e.target.value); setErr(""); }} /></div>
      {m !== "esqueci" && <div className="campo"><label htmlFor="se">Senha</label><input id="se" type={ver ? "text" : "password"} autoComplete={m === "criar" ? "new-password" : "current-password"} value={senha} aria-invalid={(!!err && em === "se") || undefined} aria-describedby={err && em === "se" ? "se-d e-e" : "se-d"} onChange={(e) => { setSenha(e.target.value); setErr(""); }} /><div className="linha" style={{ justifyContent: "space-between" }}><span id="se-d" className="suave pequeno">{m === "criar" ? "8 caracteres ou mais" : ""}</span><button type="button" className="bt mini leve" onClick={() => setVer(!ver)}>{ver ? "Esconder senha" : "Mostrar senha"}</button></div></div>}
      {err && <p className="erro" id="e-e" role="alert">{err}</p>}
      <button className="bt forte toda" disabled={busy}>{busy ? "Um instante…" : { entrar: "Entrar", criar: "Criar conta", esqueci: "Mandar link" }[m]}</button>
      {m === "criar" && <p className="suave pequeno">Ao criar a conta você aceita os <Link href="/termos">termos</Link> e a <Link href="/privacidade">política de privacidade</Link>.</p>}</>}
    <div className="linha">{m === "esqueci" && <button type="button" className="bt mini leve" onClick={() => vai("entrar")}>Voltar para entrar</button>}{m === "entrar" && <button type="button" className="bt mini leve" onClick={() => vai("esqueci")}>Esqueci a senha</button>}</div>
  </form>;
}
