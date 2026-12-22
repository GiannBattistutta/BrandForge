# BrandForge: regras do projeto

Leia `docs/ESTADO.md` primeiro. Produto em português do Brasil, com frases curtas e palavras comuns.

## Regras
- **A IA só interpreta; regras fixas desenham.** Nenhum logo vem de gerador de imagem.
- O servidor redesenha todo arquivo a partir da receita salva (`LogoSpec`). Nunca aceite arte enviada pelo navegador.
- Letras sempre em curvas nos arquivos. Versões de uma cor usam uma cor só.
- Entrevista: texto livre primeiro, e só pergunta o que falta. Nunca pergunta de novo o que já foi dito.
- Descobrir, comparar e ver é grátis e sem login. O preço aparece antes do trabalho da pessoa, nunca só no fim.
- Nada de texto de exemplo em arquivo comprado. Campo vazio não é impresso.
- `LogoSpec` salvo precisa continuar abrindo: campo novo é opcional ou tem valor padrão.
- Não prometa registro de marca nem exclusividade.

## Aparência
Garrafa #0b3d2e, manga #ffb22e, céu #cfe6f5, branco. Só Bricolage Grotesque. Logos aparecem como adesivos recortados. Botão diz a ação. Sem rótulos em maiúsculas, sem degradê, sem setas em botões.

## Limites
- Nunca envie ao GitHub (push), publique, gaste, crie contas externas ou mexa em chaves sem pedido da pessoa dona do projeto. O repositório é público.
- Não leia nem copie `.env.local` para nenhum lugar versionado.
- `TODO(human)` em `src/lib/plans.ts` é uma decisão da pessoa dona. Não implemente.
- Não misture com outros projetos da máquina (Modo Selvagem, Forglume).

## Conferir antes de dizer que terminou
`npm run check` (com o servidor de desenvolvimento desligado). Mudou tela: olhe em 375 px e em desktop. Mudou desenho: `QA=1 npx vitest run qa/sheet.ts` e `qa/pacote.ts`, e olhe as imagens em `qa/out/`. Mudou conta ou compra: `node qa/api.mjs http://localhost:3210` com o servidor ligado.
