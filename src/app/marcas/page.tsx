"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { LogoSpecSchema, type LogoSpec } from "@/engine/types";
import { PACKAGES, type Tier } from "@/lib/plans";
import { api, local, useMe } from "@/lib/client";
type P = { id: string; spec: LogoSpec; tier: Tier };
export default function Marcas() {
  const me = useMe(), [list, setList] = useState<P[] | null>(null), [draft, setDraft] = useState<LogoSpec | null>(null), [err, setErr] = useState(""), [del, setDel] = useState<string | null>(null), [fala, setFala] = useState("");
  useEffect(() => { const d = LogoSpecSchema.safeParse(local.get("draft")); if (d.success) setDraft(d.data); }, []);
  useEffect(() => { if (me) api<{ projetos: P[] }>("/api/projetos").then((r) => setList(r.projetos)).catch((e) => setErr(e.message)); }, [me]);
  const rm = async (id: string) => { setErr(""); try { await api(`/api/projetos/${id}`, "DELETE"); setFala(`Logo ${list?.find((p) => p.id === id)?.spec.name ?? ""} apagado.`); setList((l) => l!.filter((p) => p.id !== id)); document.getElementById("t")?.focus(); } catch (e) { setErr((e as Error).message); } setDel(null); };
  const known = draft && list?.some((p) => JSON.stringify(p.spec) === JSON.stringify(draft));
  return <div className="larga"><div className="cabeca"><h1 id="t" tabIndex={-1} style={{ outline: 0, boxShadow: "none" }}>Meus logos</h1><p className="sr" role="status">{fala}</p>{err && <p className="erro" role="alert">{err}</p>}</div>
    {me === null && <div className="vazio-tela" style={{ marginBottom: "1.5rem" }}><h2>Entre para ver seus logos</h2><p>Sem conta, só o último logo fica guardado, e só neste aparelho.</p><Link className="bt forte" href="/entrar?volta=/marcas">Entrar ou criar conta</Link></div>}
    {me && !list && !err && <div className="grade" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="prop"><div className="quadro logo vazio" /><div className="pe" /></div>)}</div>}
    {me && list?.length === 0 && !draft && <div className="vazio-tela"><h2>Nenhum logo ainda</h2><p>Escreva um nome e veja as primeiras opções em segundos.</p><Link className="bt forte" href="/criar">Criar logo</Link></div>}
    <ul className="grade">
      {draft && !known && me !== undefined && (me === null || list) && <li className="prop"><Link className="abrir" href="/editor"><span className="quadro" style={{ display: "block", background: draft.colors.bg }}><Logo spec={draft} /></span></Link><div className="pe"><span>{draft.name}<br /><span className="suave pequeno">Só neste aparelho</span></span><Link className="bt mini" href="/editor">Abrir</Link></div></li>}
      {list?.map((p) => <li key={p.id} className="prop"><Link className="abrir" href={`/editor?p=${p.id}`}><span className="quadro" style={{ display: "block", background: p.spec.colors.bg }}><Logo spec={p.spec} /></span></Link>
        <div className="pe">{del === p.id ? <><span id={`q-${p.id}`}>Apagar para sempre?</span><button className="bt mini" onClick={() => rm(p.id)}>Apagar {p.spec.name}</button><button className="bt mini leve" autoFocus aria-describedby={`q-${p.id}`} onClick={() => { setDel(null); requestAnimationFrame(() => document.getElementById(`x-${p.id}`)?.focus()); }}>Manter</button></>
          : <><span>{p.spec.name}<br /><span className="suave pequeno">{p.tier === "gratis" ? "Ainda não comprado" : p.tier === "pro" ? "Liberado pelo Pro" : `Pacote ${PACKAGES[p.tier].label}`}</span></span><Link className="bt mini" href={`/editor?p=${p.id}`} aria-label={`Abrir ${p.spec.name}`}>Abrir</Link>{(p.tier === "gratis" || p.tier === "pro") && <button className="icone" id={`x-${p.id}`} aria-label={`Apagar ${p.spec.name}`} title="Apagar" onClick={() => setDel(p.id)}><svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4zM6 9h12l-1 12H7z" /></svg></button>}</>}</div></li>)}
    </ul></div>;
}
