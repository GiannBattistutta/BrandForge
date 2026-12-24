import "server-only";
/** Envia pelo Resend quando configurado. Sem chave, só em desenvolvimento, mostra no terminal. */
/** `chave`: se o mesmo envio repetir em 24 horas, o Resend não manda de novo. `responder`: para quem vai a resposta; sem ela, para o atendimento. */
export async function sendMail(to: string, subject: string, text: string, { chave, responder }: { chave?: string; responder?: string } = {}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM, resposta = responder ?? process.env.CONTACT_EMAIL?.trim();
  if (!key || !from) {
    if (process.env.PAYMENTS_MODE === "simulado") console.log(`[e-mail de teste] ${subject}\n${text}`);
    else console.warn("E-mail não enviado: configure RESEND_API_KEY e MAIL_FROM.");
    return false;
  }
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...(chave ? { "idempotency-key": chave } : {}) }, body: JSON.stringify({ from, to, subject, text, ...(resposta ? { reply_to: resposta } : {}) }), signal: AbortSignal.timeout(8000) });
  if (!r.ok) console.error("Falha no envio de e-mail", r.status);
  return r.ok;
}
