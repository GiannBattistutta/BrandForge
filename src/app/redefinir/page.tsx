"use client";
import { useState } from "react";
import { api } from "@/lib/client";
export default function Redefinir() {
  const [s, setS] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  return <form className="estreita pilha" style={{ maxWidth: 440, paddingBlock: "2.5rem" }} noValidate onSubmit={async (e) => {
    e.preventDefault(); if (s.length < 8) { setErr("Use pelo menos 8 caracteres na senha."); document.getElementById("s")?.focus(); return; }
    setBusy(true); try { await api("/api/auth/redefinir", "POST", { token: new URLSearchParams(location.search).get("t") ?? "", senha: s }); location.href = "/marcas"; } catch (x) { setErr((x as Error).message); setBusy(false); }
  }}><h1 style={{ fontSize: "2.25rem" }}>Criar nova senha</h1><p className="suave">Ao trocar, a conta sai dos outros aparelhos.</p>
    <div className="campo"><label htmlFor="s">Nova senha</label><input id="s" type="password" autoComplete="new-password" aria-invalid={!!err || undefined} aria-describedby={err ? "s-d s-e" : "s-d"} value={s} onChange={(e) => { setS(e.target.value); setErr(""); }} /><span id="s-d" className="suave pequeno">8 caracteres ou mais</span></div>
    {err && <p className="erro" id="s-e" role="alert">{err}</p>}<button className="bt forte toda" disabled={busy}>Salvar nova senha</button></form>;
}
