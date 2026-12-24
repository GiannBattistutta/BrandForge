# BrandForge: regras do projeto

Leia `docs/ESTADO.md` primeiro. Produto em português do Brasil, com frases curtas e palavras comuns.

## Regras
- **A IA só interpreta; regras fixas desenham.** Nenhum logo vem de gerador de imagem. Ela lê texto, sugere nome e frase e escolhe de `src/engine/ordens.ts`; tudo passa por `src/server/ai.ts`, com limite por dia. Sem chave ou com erro, o app tem que continuar inteiro.
- O servidor redesenha todo arquivo a partir da receita salva (`LogoSpec`). Nunca aceite arte enviada pelo navegador.
- Letras sempre em curvas nos arquivos. Versões de uma cor usam uma cor só.
- Entrevista: texto livre primeiro, e só pergunta o que falta. Nunca pergunta de novo o que já foi dito.
- Descobrir, comparar e ver é grátis e sem login. O preço aparece antes do trabalho da pessoa, nunca só no fim.
- Nada de texto de exemplo em arquivo comprado. Campo vazio não é impresso.
- O teste do logo (`src/engine/teste.ts`) só afirma o que mede. Conserto oferecido tem que passar no próprio teste.
- Votação (`/v/...`): sem conta, sem dados do cartão, e a chave de quem criou nunca vai para a página.
- `LogoSpec` salvo precisa continuar abrindo: campo novo é opcional ou tem valor padrão.
- Não prometa registro de marca nem exclusividade.

## Aparência
Garrafa #0b3d2e, manga #ffb22e, céu #cfe6f5, branco. Só Bricolage Grotesque. Logos aparecem como adesivos recortados. Botão diz a ação. Sem rótulos em maiúsculas, sem degradê, sem setas em botões.

## Fácil de entender (pedido da pessoa dona)
Pense em quem nunca fez um logo e está no celular.
- Um botão escuro por tela: o próximo passo. O resto é contorno ou texto.
- Pergunte só o indispensável. O opcional fica recolhido ("Mais ajustes", "Quero escolher...").
- Palavra comum antes do termo técnico: "Logo para gráfica (PDF)". Agrupe por uso, não por formato.
- Tudo que se toca parece botão. Ícone sem texto só para guardar, apagar e refazer.
- Sempre há como voltar e desfazer sem perder o que foi feito.
- Editor abre em "Rápido": reagir a uma versão pronta é mais fácil do que configurar.
- Diga "logo", não "marca", "projeto" ou "rascunho".

## Limites
- Nunca envie ao GitHub (push), publique, gaste, crie contas externas ou mexa em chaves sem pedido da pessoa dona do projeto. O repositório é público.
- Não leia nem copie `.env.local` para nenhum lugar versionado.
- `TODO(human)` em `src/lib/plans.ts` é uma decisão da pessoa dona. Não implemente.
- Não misture com outros projetos da máquina (Modo Selvagem, Forglume).

## Conferir antes de dizer que terminou
`npm run check` (com o servidor de desenvolvimento desligado). Mudou tela: `FOTO=1 npx vitest run tests/telas.test.tsx` monta cada tela sem servidor e guarda em `qa/out/telas/`; abra em 375 px e em desktop. Mudou desenho: `QA=1 npx vitest run qa/sheet.ts` (e `qa/tipos.ts`, `qa/ramos.ts`, `qa/pacote.ts`, `qa/linhas.ts`, `qa/paginas.ts`, `qa/letras.ts`, `qa/folha.ts`; `qa/ideias.ts` lista os nomes sugeridos), e olhe as imagens em `qa/out/`. Desenho novo de símbolo: siga `scripts/casa/LEIA.md`, olhe com `node scripts/casa/ver.mjs`, faça a prova cega com `node scripts/casa/cego.mjs`, ponha em `src/engine/assuntos.ts` e rode `npm run assets`. Mudou conta ou compra: `node qa/api.mjs http://localhost:3210` com o servidor ligado.
