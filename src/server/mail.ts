import "server-only";
/** Envia pelo Resend quando configurado. Sem chave, só em desenvolvimento, mostra no terminal. */
export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!key || !from) {
    if (process.env.PAYMENTS_MODE === "simulado") console.log(`[e-mail de teste] ${subject}\n${text}`);
    else console.warn("E-mail não enviado: configure RESEND_API_KEY e MAIL_FROM.");
    return false;
  }
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ from, to, subject, text }), signal: AbortSignal.timeout(8000) });
  if (!r.ok) console.error("Falha no envio de e-mail", r.status);
  return r.ok;
}
