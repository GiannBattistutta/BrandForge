import { z } from "zod";
import { checkPassword, endSession, fakeCheck, hashPassword, makeReset, newId, startSession, useReset } from "@/server/auth";
import { one, run, track } from "@/server/db";
import { body, Fail, ip, limit, origin, route } from "@/server/http";
import { sendMail } from "@/server/mail";

const email = z.string().trim().toLowerCase().max(200).pipe(z.email("Confira o e-mail: parece faltar algo."));
const senha = z.string().min(8, "Use pelo menos 8 caracteres na senha.").max(200);

export const POST = route(async (req, { params }: { params: Promise<{ acao: string }> }) => {
  const { acao } = await params;
  if (acao === "sair") { await endSession(); return Response.json({ ok: true }); }
  await limit(`auth:${ip(req)}`, 40, 900);
  if (acao === "criar") {
    const b = await body(req, z.object({ email, senha, nome: z.string().trim().max(80).default("") }));
    if (await one(`SELECT 1 FROM users WHERE email = ?`, b.email)) throw new Fail(409, "Este e-mail já tem conta. Entre com a sua senha.", { field: "email" });
    const id = newId();
    await run(`INSERT INTO users (id, email, name, pass, created_at) VALUES (?, ?, ?, ?, ?)`, id, b.email, b.nome, await hashPassword(b.senha), Date.now());
    await startSession(id); void track("conta");
    return Response.json({ ok: true });
  }
  if (acao === "entrar") {
    const b = await body(req, z.object({ email, senha: z.string().min(1, "Digite a senha.").max(200) }));
    await limit(`login:${b.email}`, 10, 900);
    const u = await one<{ id: string; pass: string }>(`SELECT id, pass FROM users WHERE email = ?`, b.email);
    if (!(u ? await checkPassword(b.senha, u.pass) : await fakeCheck(b.senha))) throw new Fail(401, "E-mail ou senha não conferem.");
    await startSession(u!.id);
    return Response.json({ ok: true });
  }
  if (acao === "esqueci") {
    const b = await body(req, z.object({ email }));
    await limit(`reset:${b.email}`, 3, 3600);
    const u = await one<{ id: string }>(`SELECT id FROM users WHERE email = ?`, b.email);
    if (u) await sendMail(b.email, "Crie uma nova senha no BrandForge", `Abra este link para criar uma nova senha. Ele vale por 1 hora:\n\n${origin(req)}/redefinir?t=${await makeReset(u.id)}\n\nSe não foi você, ignore este e-mail.`);
    return Response.json({ ok: true });
  }
  if (acao === "redefinir") {
    const b = await body(req, z.object({ token: z.string().max(100), senha }));
    await startSession(await useReset(b.token, b.senha));
    return Response.json({ ok: true });
  }
  throw new Fail(404, "Ação desconhecida.");
});
