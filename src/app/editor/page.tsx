"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Baixar } from "@/components/Baixar";
import { Aplicacao, Logo, Marca } from "@/components/Logo";
import { adjust } from "@/engine/adjust";
import { APP_KINDS, APPS } from "@/engine/apps";
import { contrast, ensureContrast } from "@/engine/color";
import { initials } from "@/engine/marks";
import { palette } from "@/engine/propose";
import { HUES, purpose } from "@/engine/purposes";
import { nicheOf } from "@/engine/niches";
import { matchIcons } from "@/engine/search";
import iconTags from "@/engine/icon-tags.json";
import { DETAILS, FONTS, GEOS, LAYOUTS, LogoSpecSchema, SHAPES, type LogoSpec } from "@/engine/types";
import type { Tier } from "@/lib/plans";
import { api, ApiError, local, useMe } from "@/lib/client";

const TABS = [["texto", "Texto"], ["simbolo", "Símbolo"], ["letra", "Letra"], ["montagem", "Montagem"], ["cores", "Cores"], ["pedir", "Pedir"]] as const;
const L = { horizontal: "Símbolo ao lado", stacked: "Símbolo em cima", wordmark: "Só o nome", badge: "Selo redondo", block: "Placa" };
const S = { none: "Sem forma", circle: "Círculo", squircle: "Quadrado", shield: "Escudo", hexagon: "Hexágono", ring: "Anel", scallop: "Flor", arch: "Arco" };
const D = { none: "Nenhum", underline: "Traço", dot: "Ponto", bars: "Barra" };
const Seta = ({ flip }: { flip?: boolean }) => <svg viewBox="0 0 24 24" style={{ fill: "none", stroke: "currentColor", strokeWidth: 2.2, transform: flip ? "scaleX(-1)" : undefined }}><path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function Editor() {
  const nav = useRouter(), me = useMe();
  const [spec, setSpec] = useState<LogoSpec | null>(null), [past, setPast] = useState<LogoSpec[]>([]), [next, setNext] = useState<LogoSpec[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("texto"), [view, setView] = useState<"logo" | "usos">("logo"), [open, setOpen] = useState(false);
  const [id, setId] = useState<string | null>(null), [tier, setTier] = useState<Tier>("gratis"), [brand, setBrand] = useState<string | null>(null);
  const [state, setState] = useState<"" | "salvando" | "salvo" | "falhou">(""), [load, setLoad] = useState<"" | "vazio" | string>(""), [toast, setToast] = useState("");
  const [find, setFind] = useState(""), [ask, setAsk] = useState(""), [said, setSaid] = useState(""), [name, setName] = useState("");
  const burst = useRef(""), stamp = useRef(0), dirty = useRef(false), saving = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    const p = new URLSearchParams(location.search), pid = p.get("p"), buy = p.get("compra");
    const start = (s: LogoSpec) => { setSpec(s); setName(s.name); };
    if (p.get("baixar")) setOpen(true);
    if (!pid) { const d = LogoSpecSchema.safeParse(local.get("draft")); if (d.success) start(d.data); else setLoad("vazio"); return; }
    let on = true;
    (async () => {
      try {
        if (buy) {
          let st = "";
          for (let i = 0; i < 4 && on; i++) { st = (await api<{ status: string }>(`/api/pedidos/${buy}`)).status; if (st === "pago") break; await new Promise((r) => setTimeout(r, 1500)); }
          setToast(st === "pago" ? "Compra confirmada. Seus arquivos estão liberados." : "Pagamento em análise. Se foi Pix, os arquivos liberam assim que o banco confirmar.");
          if (st === "pago") setOpen(true);
          history.replaceState(null, "", `/editor?p=${pid}`);
        }
        const r = await api<{ spec: LogoSpec; tier: Tier; brand: string | null }>(`/api/projetos/${pid}`);
        if (!on) return;
        setId(pid); setTier(r.tier); setBrand(r.brand); start(r.spec);
      } catch (e) { if ((e as ApiError).status === 401) nav.replace(`/entrar?volta=${encodeURIComponent(location.pathname + location.search)}`); else setLoad((e as Error).message); }
    })();
    return () => { on = false; };
  }, [nav]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 7000); return () => clearTimeout(t); }, [toast]);

  const save = useCallback(async (s: LogoSpec, pid: string) => {
    setState("salvando");
    const job = saving.current.catch(() => {}).then(() => api<{ tier: Tier; brand: string | null }>(`/api/projetos/${pid}`, "PUT", s));
    saving.current = job;
    try { const r = await job; dirty.current = false; setTier(r.tier); setBrand(r.brand); setState("salvo"); return true; }
    catch { setState("falhou"); return false; }
  }, []);
  useEffect(() => {
    if (!spec || !dirty.current) return;
    if (!id) { local.set("draft", spec); return; }
    const t = setTimeout(() => void save(spec, id), 900);
    return () => clearTimeout(t);
  }, [spec, id, save]);
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (id && dirty.current) e.preventDefault(); }; addEventListener("beforeunload", f); return () => removeEventListener("beforeunload", f); }, [id]);

  /** `group` junta arrastos do mesmo controle num só passo do desfazer. */
  const set = useCallback((p: Partial<LogoSpec>, group = "") => {
    setSpec((cur) => {
      if (!cur) return cur;
      const now = Date.now();
      if (!group || group !== burst.current || now - stamp.current > 900) setPast((x) => [...x.slice(-60), cur]);
      burst.current = group; stamp.current = now; dirty.current = true;
      return { ...cur, ...p };
    });
    setNext([]);
  }, []);
  const undo = useCallback(() => { if (!past.length || !spec) return; dirty.current = true; burst.current = ""; setNext([spec, ...next]); const p = past.at(-1)!; setSpec(p); setName(p.name); setPast(past.slice(0, -1)); }, [past, next, spec]);
  const redo = useCallback(() => { if (!next.length || !spec) return; dirty.current = true; burst.current = ""; setPast([...past, spec]); setSpec(next[0]); setName(next[0].name); setNext(next.slice(1)); }, [past, next, spec]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || (e.target as HTMLElement).matches("input:not([type=range]):not([type=color]), textarea")) return; e.preventDefault(); if (e.shiftKey) redo(); else undo(); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [undo, redo]);

  const icons = useMemo(() => { if (!spec) return []; const all = Object.keys(iconTags); if (find.trim()) return matchIcons(find, 60, true); const near = [...new Set([...matchIcons(`${spec.tagline} ${spec.name}`, 6), ...(nicheOf(`${spec.tagline} ${spec.name}`)?.icons ?? []), ...purpose(spec.purpose).icons])]; return [...near, ...all.filter((i) => !near.includes(i))].slice(0, 60); }, [find, spec?.purpose, spec?.tagline, spec?.name]); // eslint-disable-line react-hooks/exhaustive-deps
  if (load) return <div className="larga cabeca"><div className="vazio-tela"><h1>{load === "vazio" ? "Nenhum logo aberto" : "Não abriu"}</h1><p>{load === "vazio" ? "Crie um novo ou abra uma das suas marcas." : load}</p><div className="linha"><Link href="/criar" className="bt forte">Criar logo</Link><Link href="/marcas" className="bt">Ver minhas marcas</Link></div></div></div>;
  if (!spec) return <div className="editor" aria-busy="true"><div className="palco"><span /><div className="tela logo vazio" /></div><div className="painel" /></div>;

  const c = spec.colors, bad = [contrast(c.text, c.bg) < 4.5 && "O nome", contrast(c.primary, c.bg) < (c.primary === c.text ? 4.5 : 1.8) && "A cor principal"].filter(Boolean) as string[];
  const upMark = (mark: LogoSpec["mark"]) => set({ mark, ...(spec.layout === "wordmark" && mark.type !== "none" ? { layout: "horizontal" as const } : {}) });
  const thumb = (p: Partial<LogoSpec>): LogoSpec => ({ ...spec, tagline: "", ...p });
  const ensure = async (): Promise<string | null> => {
    if (id) { if (dirty.current && !(await save(spec, id))) { setToast("Não deu para salvar. Confira a internet e tente de novo."); return null; } return id; }
    local.set("draft", spec);
    if (!me) { nav.push(`/entrar?volta=${encodeURIComponent("/editor?baixar=1")}`); return null; }
    try { const r = await api<{ id: string }>("/api/projetos", "POST", spec); dirty.current = false; setId(r.id); setState("salvo"); history.replaceState(null, "", `/editor?p=${r.id}`); return r.id; }
    catch (e) { setToast((e as Error).message); return null; }
  };
  const doAsk = (t: string) => { const r = adjust(spec, t); const no = r.missed ? ` Não temos desenho de “${r.missed}”; procure um parecido na aba Símbolo.` : ""; if (r.did.length) { set(r.spec); setSaid(`Pronto: ${r.did.join(", ")}.${no}`); setAsk(""); } else if (no) setSaid(no.trim()); else setSaid("Não entendi esse pedido. Tente algo como “letra mais fina” ou “símbolo maior”."); };
  const status = id ? { "": "Salvo na conta", salvando: "Salvando…", salvo: "Salvo na conta", falhou: "Sem salvar: confira a internet" }[state] : "Salvo só neste aparelho";

  return <div className="editor">
    <section className={`palco${view === "usos" ? " usando" : ""}`} aria-label="Prévia">
      <div className="palco-barra"><span className="nome">{spec.name}</span>
        <button className="icone" onClick={undo} disabled={!past.length} aria-label="Desfazer" title="Desfazer"><Seta /></button><button className="icone" onClick={redo} disabled={!next.length} aria-label="Refazer" title="Refazer"><Seta flip /></button>
        <button className="bt forte mini" onClick={() => setOpen(true)}>Baixar</button></div>
      {view === "logo" ? <div className="tela" style={{ background: c.bg }}><Logo spec={spec} /></div>
        : <div className="usoslista">{[...new Set([...purpose(spec.purpose).apps, ...APP_KINDS])].map((k) => <figure key={k}><div className="quadro" style={{ background: k === "adesivo" || k === "etiqueta" ? "#cfd8de" : k === "favicon" ? "#fff" : "#dfe9ef" }}><Aplicacao spec={spec} kind={k} /></div><figcaption>{APPS[k].label}<br /><span className="suave pequeno">{APPS[k].note}</span></figcaption></figure>)}</div>}
      <div className="palco-pe"><div className="troca" role="group" aria-label="Prévia">{([["logo", "Logo"], ["usos", "Em uso"]] as const).map(([k, t]) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)}>{t}</button>)}</div>{!id && <button className="bt mini" onClick={async () => { if (await ensure()) setToast("Salvo em Minhas marcas."); }}>Salvar na conta</button>}<span className="suave pequeno estado" role="status">{status}</span></div>
    </section>
    <section className="painel" aria-label="Ajustes">
      <div className="abas" role="tablist">
        {TABS.map(([k, t]) => <button key={k} role="tab" id={`t-${k}`} aria-selected={tab === k} aria-controls="ferr" onClick={() => setTab(k)}>{t}</button>)}</div>
      <div className="ferr" id="ferr" role="tabpanel" aria-labelledby={`t-${tab}`}>
        {bad.length > 0 && <div className="aviso"><p>{bad.join(" e ")} {bad.length > 1 ? "somem" : "some"} neste fundo.</p><button className="bt mini" style={{ marginTop: ".5rem" }} onClick={() => set({ colors: { ...c, text: ensureContrast(c.text, c.bg, 4.6), primary: ensureContrast(c.primary, c.bg, c.primary === c.text ? 4.6 : 3) } })}>Corrigir cores</button></div>}
        {brand && <p className="aviso">A compra feita aqui vale para “{brand}”. Volte ao nome para baixar, ou crie um logo novo para outra marca.</p>}

        {tab === "texto" && <>
          <div className="campo"><label htmlFor="e-n">Nome</label><input id="e-n" value={name} maxLength={40} autoComplete="off" aria-invalid={!name.trim() || undefined} onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) set({ name: e.target.value.replace(/\s+/g, " ").trimStart() }, "nome"); }} onBlur={() => { if (!name.trim()) setName(spec.name); }} /></div>
          <div className="campo"><label htmlFor="e-t">Frase embaixo do nome</label><input id="e-t" value={spec.tagline} maxLength={60} autoComplete="off" onChange={(e) => set({ tagline: e.target.value }, "frase")} /></div>
          <Escolha titulo="Maiúsculas" op={[["original", "Como escrevi"], ["upper", "TUDO MAIÚSCULO"], ["lower", "tudo minúsculo"]]} v={spec.letterCase} on={(v) => set({ letterCase: v })} />
          <Escolha titulo="Detalhe" op={DETAILS.map((d) => [d, D[d]] as const)} v={spec.detail} on={(v) => set({ detail: v })} />
          {spec.name.trim().includes(" ") && <Escolha titulo="Última palavra" op={[["n", "Mesma cor"], ["s", "Cor de destaque"]]} v={spec.accentWord ? "s" : "n"} on={(v) => set({ accentWord: v === "s" })} />}
          <details className="dobra"><summary>Dados do cartão, assinatura e etiqueta</summary><div className="pilha">
            <p className="suave pequeno">Não aparecem no logo. O que ficar vazio não é impresso.</p>
            {([["name", "Nome da pessoa", 40], ["role", "Cargo", 40], ["phone", "Telefone ou WhatsApp", 40], ["link", "Site ou perfil", 50], ["product", "Nome do produto, para a etiqueta", 30]] as const).map(([k, t, m]) => <div key={k} className="campo"><label htmlFor={`d-${k}`}>{t}</label><input id={`d-${k}`} autoComplete="off" maxLength={m} value={spec.contact?.[k] ?? ""} onFocus={() => setView("usos")} onChange={(e) => set({ contact: { ...spec.contact, [k]: e.target.value } }, `d${k}`)} /></div>)}
          </div></details>
          <Faixa rotulo="Espaço entre letras" min={-0.06} max={0.4} step={0.01} v={spec.tracking} on={(v) => set({ tracking: v }, "esp")} />
        </>}
        {tab === "simbolo" && <>
          <div className="chips"><button className="chip" aria-pressed={spec.mark.type === "monogram"} onClick={() => { upMark({ type: "monogram", text: "" }); if (spec.shape === "none") set({ shape: "circle" }, "m"); }}>Iniciais {initials(spec.name)}</button><button className="chip" aria-pressed={spec.mark.type === "none"} onClick={() => set({ mark: { type: "none" }, ...(spec.layout === "horizontal" || spec.layout === "stacked" ? { layout: "wordmark" as const } : {}) })}>Sem símbolo</button></div>
          {spec.mark.type === "monogram" && <div className="campo"><label htmlFor="e-i">Letras (até 3)</label><input id="e-i" value={spec.mark.text} maxLength={3} placeholder={initials(spec.name)} onChange={(e) => set({ mark: { type: "monogram", text: e.target.value } }, "ini")} /></div>}
          {spec.mark.type === "icon" && <Escolha titulo="Traço do desenho" op={[["fill", "Cheio"], ["line", "Contorno"], ["duo", "Duas cores"]]} v={spec.mark.look} on={(v) => spec.mark.type === "icon" && set({ mark: { ...spec.mark, look: v } })} />}
          {spec.mark.type !== "none" && spec.layout !== "badge" && spec.layout !== "block" && <Escolha titulo="Forma em volta" op={SHAPES.map((s) => [s, S[s]] as const)} v={spec.shape} on={(v) => set({ shape: v })} />}
          {spec.mark.type !== "none" && <Faixa rotulo="Tamanho do símbolo" min={0.5} max={1.8} step={0.05} v={spec.markScale} on={(v) => set({ markScale: v }, "tam")} />}
          <div className="campo"><label htmlFor="e-b">Buscar desenho</label><input id="e-b" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Ex.: café, futebol, coração" /></div>
          {icons.length ? <div className="minis">{icons.map((i) => <button key={i} className="mostra" aria-label={(iconTags as Record<string, string>)[i].split(" ")[0]} title={(iconTags as Record<string, string>)[i].split(" ")[0]} aria-pressed={spec.mark.type === "icon" && spec.mark.id === i} onClick={() => upMark({ type: "icon", id: i, look: spec.mark.type === "icon" ? spec.mark.look : "fill" })}><Marca mark={{ type: "icon", id: i, look: "fill" }} /></button>)}</div> : <p className="suave">Nada com “{find}”. Tente uma palavra mais simples.</p>}
          <div className="pilha"><h3>Formas abstratas</h3><div className="minis">{GEOS.map((k) => <button key={k} className="mostra" aria-label={`Forma ${k}`} aria-pressed={spec.mark.type === "geo" && spec.mark.kind === k} onClick={() => { upMark({ type: "geo", kind: k, seed: spec.mark.type === "geo" ? spec.mark.seed : 7 }); }}><Marca mark={{ type: "geo", kind: k, seed: spec.mark.type === "geo" ? spec.mark.seed : 7 }} /></button>)}</div>
            {spec.mark.type === "geo" && <button className="bt mini" onClick={() => spec.mark.type === "geo" && set({ mark: { ...spec.mark, seed: (spec.mark.seed * 7 + 13) % 9999 } })}>Variar esta forma</button>}</div>
        </>}
        {tab === "letra" && <div className="minis m2">{[...FONTS].sort((a, b) => Number(b.mood.includes(spec.style)) - Number(a.mood.includes(spec.style))).map((f) => <button key={f.id} className="mostra larga-m" aria-label={`Letra ${f.label}`} title={f.label} aria-pressed={spec.font === f.id} style={{ background: c.bg }} onClick={() => set({ font: f.id })}><Logo decor spec={thumb({ font: f.id, layout: "wordmark", mark: { type: "none" }, detail: "none" })} /></button>)}</div>}
        {tab === "montagem" && <>
          <div className="minis m2">{LAYOUTS.map((l) => <button key={l} className="mostra larga-m" aria-label={L[l]} title={L[l]} aria-pressed={spec.layout === l} style={{ background: c.bg }} onClick={() => set({ layout: l, ...(l !== "wordmark" && spec.mark.type === "none" && l !== "block" ? { mark: { type: "monogram" as const, text: "" }, shape: spec.shape === "none" ? ("circle" as const) : spec.shape } : {}) })}><Logo decor spec={{ ...spec, layout: l, ...(l !== "wordmark" && spec.mark.type === "none" && l !== "block" ? { mark: { type: "monogram", text: "" } } : {}) }} /></button>)}</div>
          {spec.layout === "badge" && <Escolha titulo="Estilo do selo" op={[["circle", "Cheio"], ["ring", "Contorno"], ["scallop", "Recortado"]]} v={spec.shape === "ring" || spec.shape === "none" ? "ring" : spec.shape === "scallop" ? "scallop" : "circle"} on={(v) => set({ shape: v })} />}
          {spec.layout !== "badge" && spec.layout !== "wordmark" && <Faixa rotulo="Distância do símbolo" min={0.3} max={2} step={0.05} v={spec.gap} on={(v) => set({ gap: v }, "gap")} />}
        </>}
        {tab === "cores" && <>
          <div className="pilha"><h3>Combinações prontas</h3><div className="minis">{HUES.flatMap((h, i) => [false, true].map((dk) => { const p = palette(h.id, spec.style, () => ((i * 0.37 + 0.2) % 1), dk); return <button key={h.id + dk} className="mostra" style={{ padding: 0, overflow: "hidden", background: p.bg }} aria-label={`${h.label}, fundo ${dk ? "escuro" : "claro"}`} onClick={() => set({ colors: p })}><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="24" cy="30" r="14" fill={p.primary} /><circle cx="40" cy="30" r="8" fill={p.accent} /></svg></button>; }))}</div></div>
          {([["primary", "Principal"], ["accent", "Destaque"], ["text", "Nome"], ["bg", "Fundo"]] as const).map(([k, t]) => <Cor key={k} rotulo={t} v={c[k]} on={(v) => set({ colors: { ...c, [k]: v } }, `cor${k}`)} />)}
        </>}
        {tab === "pedir" && <form className="pilha" onSubmit={(e) => { e.preventDefault(); if (ask.trim()) doAsk(ask); }}>
          <div className="campo"><label htmlFor="e-p">O que você quer mudar?</label><input id="e-p" value={ask} maxLength={200} autoComplete="off" onChange={(e) => setAsk(e.target.value)} placeholder="Ex.: menos chamativo e com letra mais fina" /></div>
          <button className="bt forte" disabled={!ask.trim()}>Mudar o logo</button><p role="status">{said}</p>
          <div className="chips">{["Menos chamativo", "Símbolo maior", "Letra arredondada", "Letra mais fina", "Fundo escuro", "Montar como selo", "Mais espaço"].map((t) => <button key={t} type="button" className="chip" onClick={() => doAsk(t)}>{t}</button>)}</div>
          <p className="suave pequeno">Só muda o que você pedir. O resto fica igual, e dá para desfazer.</p></form>}
      </div>
    </section>
    {open && <Baixar spec={spec} id={id} tier={brand ? "gratis" : tier} ensure={ensure} onClose={() => setOpen(false)} />}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>;
}
function Escolha<T extends string>({ titulo, op, v, on }: { titulo: string; op: readonly (readonly [T, string])[]; v: T; on: (v: T) => void }) {
  return <fieldset><legend style={{ fontWeight: 600, marginBottom: ".5rem" }}>{titulo}</legend><div className="chips">{op.map(([k, t]) => <button key={k} type="button" className="chip" aria-pressed={v === k} onClick={() => on(k)}>{t}</button>)}</div></fieldset>;
}
function Faixa({ rotulo, v, on, ...r }: { rotulo: string; v: number; on: (v: number) => void; min: number; max: number; step: number }) {
  return <label className="faixa"><span style={{ fontWeight: 600 }}>{rotulo}</span><input type="range" {...r} value={v} onChange={(e) => on(Number(e.target.value))} /></label>;
}
function Cor({ rotulo, v, on }: { rotulo: string; v: string; on: (v: string) => void }) {
  const [t, setT] = useState(v);
  useEffect(() => setT(v), [v]);
  return <div className="pega"><input type="color" aria-label={`${rotulo}, abrir seletor`} value={v} onChange={(e) => on(e.target.value)} /><div className="campo"><label htmlFor={`c-${rotulo}`}>{rotulo}</label><input id={`c-${rotulo}`} value={t} maxLength={7} spellCheck={false} onChange={(e) => { const x = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`; setT(x); if (/^#[0-9a-f]{6}$/i.test(x)) on(x.toLowerCase()); }} onBlur={() => setT(v)} /></div></div>;
}
