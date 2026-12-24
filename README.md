# BrandForge

Crie o logo de qualquer coisa: loja, canal, time, festa, família. Quem não sabe o que quer responde uma entrevista curta e recebe opções prontas para ajustar.

Site em Next.js que funciona no computador e no celular, e pode ser instalado como app (PWA).

## Rodar

```bash
npm install
```
```bash
cp .env.example .env.local
```
```bash
npm run dev
```

Abra http://localhost:3210. Para testar compras sem Stripe, use `PAYMENTS_MODE=simulado` no `.env.local`.

## Conferir

```bash
npm run check
```

Com o servidor ligado, percorre conta, compra, arquivos e exclusão:

```bash
node qa/api.mjs http://localhost:3210
```

## Pastas

- `src/engine`: o desenho do logo. Regras fixas, sem IA.
- `src/server/ai.ts`: a IA, opcional. Lê a entrevista, sugere nome e frase e traduz pedidos do editor em mudanças de uma lista fechada (`src/engine/ordens.ts`). Nunca desenha.
- `src/server`: conta, banco, pagamento e arquivos.
- `src/app`: telas e rotas. `src/components`: peças das telas.
- `docs/ESTADO.md`: o que está pronto e o que falta. Comece por aqui.

Desenhos: Phosphor Icons (MIT). Letras: Google Fonts via Fontsource (OFL).
