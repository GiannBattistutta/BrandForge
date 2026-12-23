"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { brl, PACKAGE_IDS, PACKAGES, PRO, PRO_ITEMS, priceFor, type PackageId, type Tier } from "@/lib/plans";
import { api, ApiError } from "@/lib/client";

export function Pacotes({ tier = "gratis", onBuy, busy }: { tier?: Tier; onBuy?: (p: PackageId) => void; busy?: PackageId | null }) {
  return <div className="pacotes">{PACKAGE_IDS.map((id) => {
    const p = PACKAGES[id], cents = priceFor(id, tier), have = cents === 0;
    return <section key={id} className={`pacote${id === "identidade" ? " dest" : ""}`} aria-label={`Pacote ${p.label}`}>
      <div><h3>{p.label}</h3><p className="suave">{p.lead}</p></div>
      <p className="preco">{have ? "Seu" : brl(cents)}</p>
      <p className="pequeno suave">{have ? "Já liberado neste logo" : tier === "gratis" ? "Você paga uma vez só, por logo" : "Só a diferença do que você já pagou"}</p>
      {onBuy && !have && <button className={`bt toda ${id === "identidade" ? "forte" : ""}`} disabled={!!busy} onClick={() => onBuy(id)}>{busy === id ? "Abrindo pagamento…" : `Comprar ${p.label}`}</button>}
      <ul className="lista">{p.items.map((t) => <li key={t}>{t}</li>)}</ul>
    </section>;
  })}</div>;
}
export function Pro() {
  const nav = useRouter(), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const buy = async (plano: keyof typeof PRO) => {
    setBusy(true); setErr("");
    try { location.href = (await api<{ url: string }>("/api/pro", "POST", { plano })).url; }
    catch (e) { setBusy(false); if ((e as ApiError).status === 401) nav.push("/entrar?volta=/planos"); else setErr((e as Error).message); }
  };
  return <section className="pro" aria-label="Plano Pro">
    <div className="pilha"><h3>Pro: para quem faz vários</h3><ul className="lista">{PRO_ITEMS.map((t) => <li key={t}>{t}</li>)}</ul></div>
    <div className="pilha"><button className="bt manga" disabled={busy} onClick={() => buy("mensal")}>Assinar por {brl(PRO.mensal.cents)} ao mês</button>
      <button className="bt leve" disabled={busy} onClick={() => buy("anual")}>Ou {brl(PRO.anual.cents)} ao ano</button></div>
    {err && <p role="alert">{err}</p>}
  </section>;
}
