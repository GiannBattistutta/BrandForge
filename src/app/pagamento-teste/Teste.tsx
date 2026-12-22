"use client";
import { useState } from "react";
import { api } from "@/lib/client";
export function Teste() {
  const [err, setErr] = useState("");
  return <div className="estreita cabeca"><h1>Pagamento de teste</h1><p className="aviso">Nenhum dinheiro é cobrado. Esta tela só existe enquanto a Stripe não está configurada.</p>{err && <p className="erro" role="alert">{err}</p>}
    <div className="linha"><button className="bt forte" onClick={async () => { const p = new URLSearchParams(location.search); try { location.href = (await api<{ url: string }>("/api/teste/pagar", "POST", { ...(p.get("pedido") ? { pedido: p.get("pedido") } : {}), ...(p.get("plano") ? { plano: p.get("plano") } : {}) })).url; } catch (e) { setErr((e as Error).message); } }}>Simular pagamento aprovado</button><button className="bt" onClick={() => history.back()}>Voltar sem pagar</button></div></div>;
}
