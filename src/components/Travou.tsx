"use client";
import { useEffect } from "react";
/** Conta para nós que a tela travou, uma vez, sem dizer de quem é. Se nem isso der certo, a pessoa não vê nada a mais. */
export function useTravou(erro: Error) {
  useEffect(() => {
    fetch("/api/erro", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ tela: location.pathname.slice(0, 200), erro: `${erro.name}: ${erro.message}`.slice(0, 300) }) }).catch(() => {});
  }, [erro]);
}
