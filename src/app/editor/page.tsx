"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Baixar } from "@/components/Baixar";
import { Comparar } from "@/components/Comparar";
import { Aplicacao, Logo, Marca, mesmoDesenho } from "@/components/Logo";
import { adjust } from "@/engine/adjust";
import { APP_KINDS, APPS } from "@/engine/apps";
import { ASSUNTOS } from "@/engine/assuntos";
import { descreve, FORMAS, FORMATOS, nomeCor, nomeIcone } from "@/engine/descreve";
import { conferir, cumprir, JA_ASSIM, temOrdem, TROCOU, type Ordem } from "@/engine/ordens";
import { avisoDeCor, corrigirCores, some } from "@/engine/teste";
import { initials, pareceRegistro } from "@/engine/marks";
import { palette, pista } from "@/engine/propose";
import { HUES, purpose } from "@/engine/purposes";
import { nicheOf } from "@/engine/niches";
import { matchIcons, noSentido } from "@/engine/search";
import { limpa } from "@/engine/text";
import { SemLetra } from "@/components/SemLetra";
import { Teste } from "@/components/Teste";
import iconTags from "@/engine/icon-tags.json";
import { DETAILS, FONTS, GEOS, LAYOUTS, LogoSpecSchema, SHAPES, type LogoSpec } from "@/engine/types";
import type { Tier } from "@/lib/plans";
import { api, ApiError, filaLivre, gravar, local, mesmo, pendente, useIA } from "@/lib/client";

const TABS = [
  ["rapido", "Rápido", "M13 2 4 14h6l-1 8 9-12h-6z"], ["texto", "Nome", "M4 5h16v4h-2.500V7.500h-4v9.500H16v2.500H8V17h2.500V7.500h-4V9H4z"],
  ["simbolo", "Símbolo", "m12 2.500 2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.400-6 3.400 1.300-6.700-5-4.700 6.800-.8z"], ["cores", "Cores", "M12 2.500S5 10 5 15a7 7 0 0 0 14 0c0-5-7-12.500-7-12.500"],
  ["letra", "Letra", "M10.500 4h3l5.500 16h-3l-1.300-4H9.300L8 20H5zM10.100 13.500h3.800L12 7.500z"], ["montagem", "Formato", "M3 4h8v8H3zm10 1h8v2.500h-8zm0 4h6v2.500h-6zM3 15h18v2.500H3zm0 4h12v2.500H3z"],
] as const;
const NAO_ENTENDI = "Não entendi esse pedido. Tente algo como “letra mais fina” ou “símbolo maior”.", LENDO = "Lendo o seu pedido…";
/** O aviso que manda tocar em Desfazer só vale até a próxima mudança. */
const semDesfazer = (x: string) => (x.endsWith("Toque em Desfazer.") ? "" : x);
const NAO_LEU = "Não deu para ler esse pedido agora. Tente mais tarde ou peça algo como “letra mais fina”.";
const S = { none: "Sem forma", circle: "Círculo", squircle: "Quadrado", shield: "Escudo", hexagon: "Hexágono", ring: "Anel", scallop: "Flor", arch: "Arco" };
const D = { none: "Nenhum", underline: "Traço", dot: "Ponto", bars: "Barra" };
const Seta = ({ flip }: { flip?: boolean }) => <svg aria-hidden="true" viewBox="0 0 24 24" style={{ fill: "none", stroke: "currentColor", strokeWidth: 2.2, transform: flip ? "scaleX(-1)" : undefined }}><path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function Editor() {
  const nav = useRouter();
  const [spec, setSpec] = useState<LogoSpec | null>(null), [past, setPast] = useState<LogoSpec[]>([]), [next, setNext] = useState<LogoSpec[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("rapido"), [view, setView] = useState<"logo" | "usos" | "teste">("logo"), [open, setOpen] = useState(false);
  const [id, setId] = useState<string | null>(null), [tier, setTier] = useState<Tier>("gratis"), [brand, setBrand] = useState<string | null>(null);
  const [state, setState] = useState<"" | "salvando" | "salvo" | "falhou" | "recusou" | "saiu">(""), [load, setLoad] = useState<"" | "vazio" | string>(""), [toast, setToast] = useState(""), [compra, setCompra] = useState("");
  const [assunto, setAssunto] = useState(""), [find, setFind] = useState(""), [ask, setAsk] = useState(""), [said, setSaid] = useState(""), [name, setName] = useState(""), [back, setBack] = useState(["/criar", "Novo logo"]);
  /** O que mudou, em palavras, para quem ouve a tela. `avisar` marca a próxima mudança como digna de anúncio. */
  const avisar = useRef(""), [fala, setFala] = useState("");
  /** O logo como era quando esta edição começou, para comparar com o de agora. */
  const [inicio, setInicio] = useState<LogoSpec | null>(null), [comparar, setComparar] = useState(false);
  const burst = useRef(""), stamp = useRef(0), dirty = useRef(false);
  /** O logo como está na tela agora. Só dá para dizer "salvo" se foi este que o servidor recebeu. */
  const agora = useRef<{ spec: LogoSpec | null; id: string | null }>({ spec: null, id: null }), criando = useRef<Promise<string | null> | null>(null), guardarJa = useRef(false), viva = useRef(true), pedido = useRef(0);
  const ia = useIA(), [lendo, setLendo] = useState(false);
  useEffect(() => { viva.current = true; return () => { viva.current = false; }; }, []);

  useEffect(() => {
    const p = new URLSearchParams(location.search), pid = p.get("p"), buy = p.get("compra");
    const start = (s: LogoSpec) => { setSpec(s); setName(s.name); };
    if (p.get("baixar")) setOpen(true);
    guardarJa.current = p.has("guardar");
    if (p.has("guardei")) { setToast("O logo que você estava ajustando foi para os guardados, em Outras opções."); history.replaceState(null, "", "/editor"); }
    setBack(pid ? ["/marcas", "Meus logos"] : local.get("brief")?.name ? ["/propostas", "Outras opções"] : ["/criar", "Novo logo"]);
    if (!pid) { const d = LogoSpecSchema.safeParse(local.get("draft")); if (d.success) { start(d.data); setInicio(LogoSpecSchema.safeParse(local.get("base")).data ?? d.data); } else setLoad("vazio"); return; }
    let on = true;
    (async () => {
      try {
        if (buy) {
          let st = "";
          for (let i = 0; i < 4 && on; i++) { st = (await api<{ status: string }>(`/api/pedidos/${buy}`)).status; if (st === "pago") break; await new Promise((r) => setTimeout(r, 1500)); }
          if (st === "pago") { setCompra("Compra confirmada. Seus arquivos estão liberados."); setOpen(true); }
          else setToast("Pagamento em análise. Se foi Pix, os arquivos liberam assim que o banco confirmar.");
          history.replaceState(null, "", `/editor?p=${pid}`);
        }
        await filaLivre(pid); // A gravação de quem acabou de sair desta tela termina antes de ler de novo.
        const r = await api<{ spec: LogoSpec; tier: Tier; brand: string | null }>(`/api/projetos/${pid}`);
        if (!on) return;
        setInicio(LogoSpecSchema.safeParse(r.spec).data ?? r.spec);
        setId(pid); setTier(r.tier); setBrand(r.brand);
        // Mudança que não chegou à conta (caiu a internet, a sessão terminou): volta para a tela, e "Desfazer" traz a versão salva.
        const salvo = LogoSpecSchema.safeParse(r.spec).data ?? r.spec, minha = LogoSpecSchema.safeParse(pendente.de(pid)).data;
        if (minha && !mesmo(minha, salvo)) { setPast([salvo]); dirty.current = true; start(minha); setToast("Trouxemos de volta as mudanças que não tinham sido salvas."); }
        else { if (minha) pendente.tira(pid, minha); start(salvo); }
      } catch (e) { if ((e as ApiError).status === 401) nav.replace(`/entrar?volta=${encodeURIComponent(location.pathname + location.search)}`); else setLoad((e as Error).message); }
    })();
    return () => { on = false; };
  }, [nav]);
  useEffect(() => { if (!spec || !avisar.current) return; setFala(`${avisar.current} ${descreve(spec)}.`); avisar.current = ""; }, [spec]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 7000); return () => clearTimeout(t); }, [toast]);

  const save = useCallback(async (s: LogoSpec, pid: string) => {
    setState("salvando");
    const { job, ultima } = gravar<{ tier: Tier; brand: string | null }>(pid, s);
    try {
      const r = await job; setTier(r.tier); setBrand(r.brand);
      if (ultima()) { pendente.tira(pid, s); if (agora.current.spec === s) { dirty.current = false; setState("salvo"); } }
      return null;
    } catch (x) {
      const e = x as ApiError, passa = e.status === 0 || e.status === 429 || e.status >= 500;
      setState(e.status === 401 ? "saiu" : passa ? "falhou" : "recusou"); if (e.status !== 401 && !passa) setToast(e.message);
      return e;
    }
  }, []);
  useEffect(() => {
    agora.current = { spec, id };
    if (!spec || !dirty.current) return;
    // Os dois juntos: outra aba pode ter trocado o começo, e comparar mostraria o logo de outro nome.
    if (!id) { local.set("draft", spec); if (inicio) local.set("base", inicio); return; }
    pendente.poe(id, spec); setState("salvando");
    const t = setTimeout(() => void save(spec, id), 900);
    return () => clearTimeout(t);
  }, [spec, id, inicio, save]);
  // Falhou por causa da rede: tenta sozinho, e na hora em que a internet volta.
  useEffect(() => {
    if (state !== "falhou" || !id) return;
    const f = () => { if (agora.current.spec) void save(agora.current.spec, id); }, t = setTimeout(f, 8000);
    addEventListener("online", f);
    return () => { clearTimeout(t); removeEventListener("online", f); };
  }, [state, id, save]);
  // Sair da tela antes da pausa de 0,9 s não perde a última mudança.
  useEffect(() => () => { const { spec: s, id: pid } = agora.current; if (s && pid && dirty.current) void save(s, pid); }, [save]);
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
    // O "toque em Desfazer" de um pedido antigo desfaria esta mudança, e não aquela.
    setNext([]); setSaid((x) => (x === LENDO ? x : "")); setToast(semDesfazer);
  }, []);
  /** Desiste do pedido que a IA está lendo: quem desfez não quer mais uma mudança chegando depois. */
  const larga = () => { pedido.current++; setLendo(false); setSaid(""); setToast(semDesfazer); };
  const undo = useCallback(() => { if (!past.length || !spec) return; avisar.current = "Desfeito. Agora:"; larga(); dirty.current = true; burst.current = ""; setNext([spec, ...next]); const p = past.at(-1)!; setSpec(p); setName(p.name); setPast(past.slice(0, -1)); }, [past, next, spec]);
  const redo = useCallback(() => { if (!next.length || !spec) return; avisar.current = "Refeito. Agora:"; larga(); if (next.length === 1) document.getElementById("desfazer")?.focus(); dirty.current = true; burst.current = ""; setPast([...past, spec]); setSpec(next[0]); setName(next[0].name); setNext(next.slice(1)); }, [past, next, spec]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || (e.target as HTMLElement).matches("input:not([type=range]):not([type=color]), textarea")) return; e.preventDefault(); if (e.shiftKey) redo(); else undo(); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [undo, redo]);

  const ensure = async (para: "baixar" | "guardar" = "baixar"): Promise<string | null> => {
    if (!spec) return null;
    // Com internet lenta a resposta pode chegar em outra tela: ninguém é tirado de onde está.
    const entrar = () => { if (viva.current) nav.push(`/entrar?volta=${encodeURIComponent(id ? `/editor?p=${id}&${para}=1` : `/editor?${para}=1`)}`); return null; };
    if (id) { const e = dirty.current ? await save(spec, id) : null; if (!e) return id; if (e.status === 401) return entrar(); throw e; }
    local.set("draft", spec); if (inicio) local.set("base", inicio);
    // Quem diz se há conta aberta é o servidor (401). Uma falha de rede não pode mandar quem já entrou para o login.
    // Dois toques seguidos esperam a mesma resposta, em vez de criar dois logos iguais.
    return (criando.current ??= (async () => {
      try {
        const r = await api<{ id: string }>("/api/projetos", "POST", spec);
        const d = local.get("draft"), ultima = agora.current.spec ?? spec;
        // O rascunho só sai do aparelho se for este logo: a pessoa pode ter saído e começado outro.
        if (!d || mesmo(d, spec) || mesmo(d, ultima)) { local.set("draft", null); local.set("base", null); }
        if (!viva.current) { if (!mesmo(ultima, spec)) { pendente.poe(r.id, ultima); void save(ultima, r.id); } return null; }
        if (agora.current.spec === spec) { dirty.current = false; setState("salvo"); }
        setId(r.id); history.replaceState(null, "", `/editor?p=${r.id}`); return r.id;
      } catch (e) { if ((e as ApiError).status === 401) return entrar(); throw e; } finally { criando.current = null; }
    })());
  };
  const guardar = async () => { try { if (await ensure("guardar")) { setToast("Salvo em Meus logos.");
    // O botão Guardar some, e o foco iria junto. Quem já está em outro campo fica onde está.
    const f = document.activeElement; if (!f || f === document.body || f.id === "guardar") document.getElementById("desfazer")?.focus(); } } catch (e) { setToast((e as Error).message); } };
  // Quem tocou em Guardar e precisou entrar volta com o logo já guardado, sem tocar de novo.
  useEffect(() => {
    if (!guardarJa.current || !spec) return;
    guardarJa.current = false; history.replaceState(null, "", id ? `/editor?p=${id}` : "/editor");
    void guardar();
  });

  const near = useMemo(() => (spec ? [...new Set([...matchIcons(noSentido(pista(spec), spec.purpose), 6), ...(nicheOf(pista(spec), spec.purpose)?.icons ?? []), ...purpose(spec.purpose).icons])] : []), [spec?.purpose, spec?.tagline, spec?.name]); // eslint-disable-line react-hooks/exhaustive-deps
  const icons = useMemo(() => find.trim() ? matchIcons(find, 60, true) : assunto ? ASSUNTOS.find(([n]) => n === assunto)![1] : near.slice(0, 16), [find, near, assunto]);
  if (load) return <div className="larga cabeca"><div className="vazio-tela"><h1>{load === "vazio" ? "Nenhum logo aberto" : "Não abriu"}</h1><p>{load === "vazio" ? "Crie um novo ou abra um dos seus logos." : load}</p><div className="linha">{load === "vazio" ? <Link href="/criar" className="bt forte">Criar logo</Link> : <button className="bt forte" onClick={() => location.reload()}>Tentar de novo</button>}<Link href="/marcas" className="bt">Ver meus logos</Link></div></div></div>;
  if (!spec) return <div className="editor" aria-busy="true"><div className="palco"><span /><div className="tela logo vazio" /></div><div className="painel" /></div>;

  const c = spec.colors, bad = some(spec);
  // Telefone e cargo não aparecem no logo: não contam como mudança nem voltam atrás.
  const mudou = !!inicio && !mesmo({ ...inicio, contact: undefined }, { ...spec, contact: undefined });
  const upMark = (mark: LogoSpec["mark"]) => set({ mark, ...(spec.layout === "wordmark" && mark.type !== "none" ? { layout: "horizontal" as const } : {}) });
  /** Iniciais soltas parecem erro: ganham uma forma. C, R e P não vão em círculo, que vira ©, ® e ℗. */
  const formaInicial = spec.shape !== "none" && !pareceRegistro(initials(spec.name), spec.shape) ? spec.shape : pareceRegistro(initials(spec.name), "circle") ? "squircle" as const : "circle" as const;
  /** Trocar de formato às vezes pede um símbolo; quem está sem ganha as iniciais. */
  const asLayout = (l: LogoSpec["layout"]): Partial<LogoSpec> => ({ layout: l, ...(l !== "wordmark" && spec.mark.type === "none" && l !== "block" ? { mark: { type: "monogram" as const, text: "" }, shape: formaInicial } : {}) });
  const after = <T,>(xs: readonly T[], x: T | undefined) => xs[(xs.indexOf(x as T) + 1) % xs.length];
  const outro = {
    cores: () => { const others = HUES.filter((h) => { const p = palette(h.id, spec.style, () => 0.5); return p.primary !== c.primary; }), h = others[Math.floor(Math.random() * others.length)]; set({ colors: palette(h.id, spec.style, Math.random, Math.random() < 0.3) }); },
    letra: () => { const fit = FONTS.filter((f) => f.mood.includes(spec.style)).map((f) => f.id); set({ font: after(fit.length > 1 ? fit : FONTS.map((f) => f.id), spec.font) }); },
    simbolo: () => { const id = after(near, spec.mark.type === "icon" ? spec.mark.id : undefined); upMark({ type: "icon", id, look: spec.mark.type === "icon" ? spec.mark.look : "fill" }); },
    formato: () => set(asLayout(after(LAYOUTS, spec.layout))),
  };
  const thumb = (p: Partial<LogoSpec>): LogoSpec => ({ ...spec, tagline: "", ...p });
  const irAba = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex(([k]) => k === tab), n = { ArrowRight: (i + 1) % TABS.length, ArrowLeft: (i + TABS.length - 1) % TABS.length, Home: 0, End: TABS.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault(); setTab(TABS[n][0]); document.getElementById(`t-${TABS[n][0]}`)?.focus();
  };
  /** O pedido respondido sai do campo; o que a pessoa já começou a escrever depois fica. */
  const limpaCampo = (t: string) => setAsk((x) => (x.trim() === t.trim() ? "" : x));
  /** A IA traduz a frase em mudanças que as regras sabem fazer. `reserva` é o que as regras diriam sem ela. */
  const traduz = async (t: string, reserva: string, falta?: string) => {
    const n = pedido.current, m = spec.mark; setLendo(true); setSaid(LENDO);
    // Quem foi para outra aba enquanto esperava também precisa saber por que o logo mudou.
    const diz = (x: string) => { setSaid(x); if (!document.getElementById("e-p")) setToast(x); };
    const logo = { layout: spec.layout, style: spec.style, shape: spec.shape, font: spec.font, simbolo: m.type === "icon" ? m.id : m.type === "none" ? "nenhum" : m.type === "geo" ? "forma abstrata" : "iniciais", cor: nomeCor(c.primary), fundo: nomeCor(c.bg), frase: !!spec.tagline };
    const { ordem } = await api<{ ordem: Ordem | null }>("/api/ia/ajuste", "POST", { pedido: t, logo }).catch(() => ({ ordem: null }));
    // Quem saiu da tela, desfez ou já pediu outra coisa seguiu em frente.
    if (!viva.current || n !== pedido.current) return;
    setLendo(false);
    // Vale o logo de agora: a pessoa pode ter mexido nele enquanto esperava. Sem resposta da IA, valem as regras.
    const s = agora.current.spec ?? spec, regras = ordem ? null : conferir(s, adjust(s, t), mesmoDesenho), r = !ordem ? (regras!.did.length && limpa(regras!.spec.name) ? regras : null) : temOrdem(ordem) ? cumprir(s, ordem, mesmoDesenho) : null;
    if (r?.did.length) {
      const resto = r.did.filter((d) => d !== TROCOU), parecido = ordem && falta && r.did.includes(TROCOU);
      set(r.spec); if (r.spec.name !== s.name) setName(r.spec.name); limpaCampo(t);
      diz(`${parecido ? `Não temos desenho de “${falta}”. Pus um parecido${resto.length ? ` e ${resto.join(", ")}` : ""}` : `Entendi assim: ${r.did.join(", ")}`}. Não era isso? Toque em Desfazer.`);
    }
    // Resposta nula é falha nossa (sem internet, limite do dia): não é a pessoa que escreveu mal.
    else diz(r ? (falta ? reserva : r.aviso ?? JA_ASSIM) : reserva || (ordem ? NAO_ENTENDI : NAO_LEU));
  };
  const doAsk = (t: string) => {
    pedido.current++; setLendo(false);
    const r = conferir(spec, adjust(spec, t), mesmoDesenho), extra = [r.aviso, r.missed && `Não temos desenho de “${r.missed}”; procure um parecido em Símbolo.`].filter(Boolean).join(" ");
    if (ia && !r.pede && (r.vago || (!r.did.length && !r.aviso))) void traduz(t, r.did.length ? "" : extra, r.missed);
    else if (r.did.length && !limpa(r.spec.name)) setSaid("Esse nome não tem letras que dê para desenhar.");
    else if (r.did.length) { set(r.spec); setName(r.spec.name); setSaid(`Pronto: ${r.did.join(", ")}.${extra ? ` ${extra}` : ""}`); limpaCampo(t); }
    else if (r.pede) { outro[r.pede](); setSaid(`Pronto: ${{ cores: "outras cores", letra: "outra letra", simbolo: "outro símbolo", formato: "outro formato" }[r.pede]}. Se não gostou, peça de novo.`); }
    else setSaid(extra || NAO_ENTENDI);
  };
  const status = id ? { "": "Salvo na conta", salvando: "Salvando…", salvo: "Salvo na conta", falhou: "Ainda não salvou. Tentando de novo…", recusou: "Não salvou", saiu: "Entre para salvar" }[state] : "Salvo só neste aparelho";

  return <div className="editor">
    <h1 className="sr">Editor do logo {spec.name}</h1><p className="sr" role="status">{fala}</p>
    <section className={`palco${view === "logo" ? "" : " usando"}`} aria-label="Prévia">
      <div className="palco-barra"><Link href={back[0]} className="volta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.500 5-7 7 7 7" /></svg>{back[1]}</Link>
        <button id="desfazer" className="bt mini leve desf" onClick={undo} aria-disabled={!past.length || undefined}><Seta />Desfazer</button>{next.length > 0 && <button className="icone" onClick={redo} aria-label="Refazer" title="Refazer"><Seta flip /></button>}
        <button className="bt forte mini" onClick={() => { if (lendo) larga(); setOpen(true); }}>Baixar</button></div>
      {view === "logo" ? <div className="tela" style={{ background: c.bg }}><Logo spec={spec} /></div>
        : view === "teste" ? <Teste spec={spec} aoCorrigir={(s, r) => { avisar.current = `${r}. Agora:`; set(s); document.getElementById("teste-t")?.focus(); }} />
        : <div className="usoslista">{[...new Set([...purpose(spec.purpose).apps, ...APP_KINDS])].map((k) => <figure key={k}><div className="quadro" style={{ background: k === "adesivo" || k === "etiqueta" ? "#cfd8de" : k === "favicon" ? "#fff" : "#dfe9ef" }}><Aplicacao spec={spec} kind={k} /></div><figcaption>{APPS[k].label}<br /><span className="suave pequeno">{APPS[k].note}</span></figcaption></figure>)}</div>}
      <div className="palco-pe"><div className="troca" role="group" aria-label="Prévia">{([["logo", "Logo"], ["usos", "Na prática"], ["teste", "Teste"]] as const).map(([k, t]) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)}>{t}</button>)}</div>{!id && <button id="guardar" className="bt mini" onClick={guardar}><span>Guardar<span className="largo"> na conta</span></span></button>}{state === "saiu" && <a className="bt mini" href={`/entrar?volta=${encodeURIComponent(`/editor?p=${id}`)}`}>Entrar de novo</a>}<span className={id ? "suave pequeno estado" : "sr"} role="status">{status}</span></div>
    </section>
    <section className="painel" aria-label="Ajustes">
      <div className="abas" role="tablist" aria-label="Ajustes do logo" onKeyDown={irAba}>
        {TABS.map(([k, t, d]) => <button key={k} role="tab" id={`t-${k}`} aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} aria-controls="ferr" onClick={() => setTab(k)}><svg viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d={d} /></svg>{t}</button>)}</div>
      <div key={tab} className="ferr" id="ferr" role="tabpanel" aria-labelledby={`t-${tab}`}>
        <div role="status" className={bad.length && view !== "teste" ? "aviso" : "sr"}>{bad.length > 0 && view !== "teste" && <><p>{avisoDeCor(bad)}</p><button className="bt mini" style={{ marginTop: ".5rem" }} onClick={() => { avisar.current = "Cores corrigidas. Agora:"; set(corrigirCores(spec)); document.getElementById(`t-${tab}`)?.focus(); }}>Corrigir cores</button></>}</div>
        {brand && <p className="aviso">A compra feita aqui vale para “{brand}”. Volte a esse nome para baixar. Para outro nome, crie um logo novo.</p>}

        {tab === "rapido" && <>
          <div className="pilha"><h2 className="menor">Toque para ver outra versão</h2>
            <div className="outros">{([["cores", "Outras cores", 3], ["letra", "Outra letra", 4], ["simbolo", "Outro símbolo", 2], ["formato", "Outro formato", 5]] as const).map(([k, t, n]) => <button key={k} type="button" className="outro" onClick={() => { avisar.current = `${t}:`; outro[k](); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d={TABS[n][2]} /></svg>{t}</button>)}</div>
            <p className="suave pequeno">Não gostou? Toque em Desfazer.</p>
            <button type="button" className="bt mini" style={{ justifySelf: "start" }} aria-disabled={!mudou || undefined} onClick={() => mudou && setComparar(true)}>Comparar com o do começo</button></div>
          <form className="pilha" onSubmit={(e) => { e.preventDefault(); if (ask.trim() && !lendo) doAsk(ask); }}>
            <div className="campo"><label htmlFor="e-p">Ou escreva o que quer mudar</label><div className="junto"><input id="e-p" value={ask} maxLength={200} autoComplete="off" onChange={(e) => setAsk(e.target.value)} placeholder={ia ? "Ex.: parece sério demais" : "Ex.: letra mais fina"} /><button className="bt" aria-disabled={!ask.trim() || lendo || undefined}>{lendo ? "Lendo…" : "Mudar"}</button></div>{ia && <p className="suave pequeno">Escreva do seu jeito. Uma IA ajuda a entender.</p>}</div>
            <p role="status" className={said ? "aviso" : "sr"}>{said}</p>
            <div className="chips">{["Símbolo maior", "Letra arredondada", "Letra mais fina", "Menos chamativo", "Fundo escuro", "Mais espaço"].map((t) => <button key={t} type="button" className="chip" onClick={() => doAsk(t)}>{t}</button>)}</div></form>
        </>}
        {tab === "texto" && <>
          <div className="campo"><label htmlFor="e-n">Nome</label><input id="e-n" value={name} maxLength={40} autoComplete="off" aria-invalid={!limpa(name) || undefined} onChange={(e) => { setName(e.target.value); if (limpa(e.target.value)) set({ name: e.target.value.replace(/\s+/g, " ").trimStart() }, "nome"); }} onBlur={() => { if (!limpa(name)) setName(spec.name); }} /><SemLetra t={name} /></div>
          <div className="campo"><label htmlFor="e-t">Frase embaixo do nome</label><input id="e-t" value={spec.tagline} maxLength={60} autoComplete="off" onChange={(e) => set({ tagline: e.target.value }, "frase")} /><SemLetra t={spec.tagline} /></div>
          <Escolha titulo="Maiúsculas" op={[["original", "Como escrevi"], ["upper", "TUDO MAIÚSCULO"], ["lower", "tudo minúsculo"]]} v={spec.letterCase} on={(v) => set({ letterCase: v })} />
          <details className="dobra"><summary>Telefone e dados para o cartão</summary><div className="pilha">
            <p className="suave pequeno">Vão no cartão, na assinatura e na etiqueta, não no logo. O site ou perfil sai também no post. O que ficar vazio não aparece.</p>
            {([["name", "Nome da pessoa", 40], ["role", "Cargo", 40], ["phone", "Telefone ou WhatsApp", 40], ["link", "Site ou perfil", 50], ["product", "Nome do produto, para a etiqueta", 30]] as const).map(([k, t, m]) => <div key={k} className="campo"><label htmlFor={`d-${k}`}>{t}</label><input id={`d-${k}`} autoComplete="off" maxLength={m} value={spec.contact?.[k] ?? ""} onFocus={() => setView("usos")} onChange={(e) => set({ contact: { ...spec.contact, [k]: e.target.value } }, `d${k}`)} /></div>)}
          </div></details>
          <details className="dobra"><summary>Mais ajustes</summary><div className="pilha">
          <Escolha titulo="Enfeite embaixo do nome" op={DETAILS.map((d) => [d, D[d]] as const)} v={spec.detail} on={(v) => set({ detail: v })} />
          {spec.name.trim().includes(" ") && <Escolha titulo="Cor da última palavra" op={[["n", "Igual"], ["s", "Diferente"]]} v={spec.accentWord ? "s" : "n"} on={(v) => set({ accentWord: v === "s" })} />}
          <Faixa rotulo="Espaço entre letras" min={-0.06} max={0.4} step={0.01} v={spec.tracking} on={(v) => set({ tracking: v }, "esp")} />
          </div></details>
          <Endereco nome={spec.name} />
        </>}
        {tab === "simbolo" && <>
          <div className="chips"><button className="chip" aria-pressed={spec.mark.type === "monogram"} onClick={() => set({ mark: { type: "monogram", text: "" }, shape: formaInicial, ...(spec.layout === "wordmark" ? { layout: "horizontal" as const } : {}) })}>Iniciais {initials(spec.name)}</button><button className="chip" aria-pressed={spec.mark.type === "none"} onClick={() => set({ mark: { type: "none" }, ...(spec.layout === "horizontal" || spec.layout === "stacked" ? { layout: "wordmark" as const } : {}) })}>Sem símbolo</button></div>
          {spec.mark.type === "monogram" && <div className="campo"><label htmlFor="e-i">Letras (até 3)</label><input id="e-i" value={spec.mark.text} maxLength={3} placeholder={initials(spec.name)} onChange={(e) => set({ mark: { type: "monogram", text: e.target.value } }, "ini")} /></div>}
          <div className="campo"><label htmlFor="e-b">Buscar desenho</label><input id="e-b" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Ex.: café, futebol, coração" /></div>
          <div className="campo"><label htmlFor="e-as">Ou veja por assunto</label><select id="e-as" value={find.trim() ? "busca" : assunto} onChange={(e) => { setFind(""); setAssunto(e.target.value); }}>{find.trim() && <option value="busca" disabled>Resultado da busca</option>}<option value="">Os que combinam com este logo</option>{ASSUNTOS.map(([n]) => <option key={n}>{n}</option>)}</select></div>
          {icons.length ? <div className="minis">{icons.map((i) => <button key={i} className="mostra" aria-label={nomeIcone(i)} title={nomeIcone(i)} aria-pressed={spec.mark.type === "icon" && spec.mark.id === i} onClick={() => upMark({ type: "icon", id: i, look: spec.mark.type === "icon" ? spec.mark.look : "fill" })}><Marca mark={{ type: "icon", id: i, look: "fill" }} /></button>)}</div> : <p className="suave">Nada com “{find}”. Tente uma palavra mais simples.</p>}
          {spec.mark.type !== "none" && spec.layout !== "wordmark" && <Faixa rotulo="Tamanho do símbolo" min={0.5} max={1.8} step={0.05} v={spec.markScale} on={(v) => set({ markScale: v }, "tam")} />}
          {spec.mark.type !== "none" && spec.layout !== "wordmark" && spec.layout !== "badge" && spec.layout !== "block" && <Escolha titulo="Forma em volta" op={SHAPES.map((s) => [s, S[s]] as const)} v={spec.shape} on={(v) => set({ shape: v })} />}
          {spec.mark.type === "icon" && spec.layout !== "wordmark" && <Escolha titulo="Como o desenho é pintado" op={[["fill", "Cheio"], ["line", "Contorno"], ["duo", "Duas cores"]]} v={spec.mark.look} on={(v) => spec.mark.type === "icon" && set({ mark: { ...spec.mark, look: v } })} />}
          <div className="pilha"><h2 className="menor">Ou use uma forma</h2><div className="minis">{GEOS.map((k) => <button key={k} className="mostra" aria-label={`Forma ${FORMAS[k].toLocaleLowerCase("pt-BR")}`} title={FORMAS[k]} aria-pressed={spec.mark.type === "geo" && spec.mark.kind === k} onClick={() => { upMark({ type: "geo", kind: k, seed: spec.mark.type === "geo" ? spec.mark.seed : 7 }); }}><Marca mark={{ type: "geo", kind: k, seed: spec.mark.type === "geo" ? spec.mark.seed : 7 }} /></button>)}</div>
            {spec.mark.type === "geo" && <button className="bt mini" onClick={() => spec.mark.type === "geo" && set({ mark: { ...spec.mark, seed: (spec.mark.seed * 7 + 13) % 9999 } })}>Variar esta forma</button>}</div>
        </>}
        {tab === "letra" && <div className="minis m2">{[...FONTS].sort((a, b) => Number(b.mood.includes(spec.style)) - Number(a.mood.includes(spec.style))).map((f) => <button key={f.id} className="mostra larga-m" aria-label={`Letra ${f.label}`} title={f.label} aria-pressed={spec.font === f.id} style={{ background: c.bg }} onClick={() => set({ font: f.id })}><Logo decor spec={thumb({ font: f.id, layout: "wordmark", mark: { type: "none" }, detail: "none" })} /></button>)}</div>}
        {tab === "montagem" && <>
          <div className="minis m2">{LAYOUTS.map((l) => <div key={l} className="comnome"><button className="mostra larga-m" aria-label={FORMATOS[l]} aria-pressed={spec.layout === l} style={{ background: c.bg }} onClick={() => set(asLayout(l))}><Logo decor spec={{ ...spec, ...asLayout(l) }} /></button><span className="pequeno" aria-hidden="true">{FORMATOS[l]}</span></div>)}</div>
          {spec.layout === "badge" && <Escolha titulo="Estilo do selo" op={[["circle", "Cheio"], ["ring", "Contorno"], ["scallop", "Recortado"]]} v={spec.shape === "ring" || spec.shape === "none" ? "ring" : spec.shape === "scallop" ? "scallop" : "circle"} on={(v) => set({ shape: v })} />}
          {spec.layout !== "badge" && spec.layout !== "wordmark" && <Faixa rotulo="Distância do símbolo" min={0.3} max={2} step={0.05} v={spec.gap} on={(v) => set({ gap: v }, "gap")} />}
        </>}
        {tab === "cores" && <>
          <div className="pilha"><h2 className="menor">Combinações prontas</h2><div className="minis">{HUES.flatMap((h, i) => [false, true].map((dk) => { const p = palette(h.id, spec.style, () => ((i * 0.37 + 0.2) % 1), dk); return <button key={h.id + dk} className="mostra" style={{ padding: 0, overflow: "hidden", background: p.bg }} aria-label={`${h.label}, fundo ${dk ? "escuro" : "claro"}`} aria-pressed={p.primary === c.primary && p.bg === c.bg} onClick={() => set({ colors: p })}><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="24" cy="30" r="14" fill={p.primary} /><circle cx="40" cy="30" r="8" fill={p.accent} /></svg></button>; }))}</div></div>
          <details className="dobra"><summary>Escolher cor por cor</summary><div className="pilha">
          {([["primary", "Símbolo"], ["accent", "Detalhes"], ["text", "Nome"], ["bg", "Fundo"]] as const).map(([k, t]) => <Cor key={k} rotulo={t} v={c[k]} on={(v) => set({ colors: { ...c, [k]: v } }, `cor${k}`)} />)}
          </div></details>
        </>}
      </div>
    </section>
    {open && <Baixar spec={spec} id={id} tier={brand ? "gratis" : tier} ensure={ensure} aviso={compra} aoTestar={() => { setOpen(false); setView("teste"); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("teste-t")?.focus())); }} onClose={() => { setOpen(false); setCompra(""); }} />}
    {comparar && inicio && <Comparar antes={inicio} agora={spec} aoVoltar={() => { avisar.current = "Voltou para o do começo:"; larga(); set({ ...inicio, contact: spec.contact }); setName(inicio.name); }} onClose={() => setComparar(false)} />}
    <div className={toast ? "toast" : "sr"} role="status">{toast}</div>
  </div>;
}
/** Consulta de domínio: ajuda a decidir o nome, então fica junto dele. */
function Endereco({ nome }: { nome: string }) {
  const [r, setR] = useState<{ nome: string; status: string }[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), lista = useRef<HTMLDivElement>(null);
  useEffect(() => { setR(null); setErr(""); }, [nome]);
  useEffect(() => { if (r) lista.current?.focus(); }, [r]);
  return <div className="pilha" style={{ gap: ".5rem", justifyItems: "start" }}>
    {!r && <button type="button" className="bt mini" aria-disabled={busy || undefined} onClick={async () => { if (busy) return; setBusy(true); setErr(""); try { setR((await api<{ dominios: { nome: string; status: string }[] }>(`/api/dominio?nome=${encodeURIComponent(nome)}`)).dominios); } catch (e) { setErr((e as Error).message); } setBusy(false); }}>{busy ? "Consultando…" : "Este nome está livre para um site?"}</button>}
    <div role="status" ref={lista} tabIndex={-1} style={{ outline: 0, boxShadow: "none" }}>{r && <ul>{r.map((d) => <li key={d.nome}><strong>{d.nome}</strong>: {{ livre: "parece livre", ocupado: "já tem dono", "nao-verificado": "não deu para verificar" }[d.status]}</li>)}</ul>}{err && <p className="erro">{err}</p>}</div></div>;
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
