# Estado (23/12/2026)

## Funciona e foi conferido
- Início, criar, entrevista completa, 12 opções, editor (rápido, nome, símbolo, cores, letra, formato), logo na prática, dados do cartão.
- Conta: criar, entrar, salvar, exportar dados e apagar. Marcas salvas.
- Compra simulada de pacote, upgrade pela diferença e Pro. Arquivos: PNG, SVG, PDF, guia da marca, cartão com sangria, ZIP.
- Preto e branco vazados de verdade (`src/server/vazar.ts`, biblioteca paper, MIT), comparados com o desenho original em todas as letras e formas.
- Emoji e outros alfabetos: ficam fora do desenho, com aviso ao lado do campo. O texto salvo não muda.
- Celular em 375 px. App instalável e abre sem internet (conferido no Chrome; o painel embutido do Claude bloqueia service worker, e isso não é defeito do app).

## Escrito, mas nunca testado de verdade
- Stripe (Pix, cartão, assinatura, reembolso), Anthropic, Resend e Turso: faltam as chaves.
- iPhone e Android físicos. Impressão em gráfica.

## Falta para vender
1. Chaves da Stripe, Turso e Resend; Anthropic é opcional.
2. Hospedagem e domínio.
3. Termos e privacidade: são rascunhos. Precisam de advogado e dos dados da empresa.

## Critério de pronto
Sem falha conhecida grave, `npm run check` e `qa/api.mjs` passando, telas boas em 375 px e desktop, e a seção "Importante" do BACKLOG vazia.

## Diário
- 22/12/2026: primeira versão completa.
- 22/12/2026: telas simplificadas. Etapas numeradas, aba Rápido, controles finos recolhidos, arquivos agrupados por uso, "Mudar minhas respostas" não apaga mais a entrevista. Ainda sem teste com pessoas de verdade.
- 23/12/2026 (noite): preto e branco agora vazam em vez de pintar a outra cor. Emoji não vira mais "?" no logo. "Oficina do Saber" (escola) não recebe mais motor e van; cérebro e outros desenhos em duas cores não viram mancha. O voltar do celular desfaz uma resposta da entrevista e recarregar não perde nada. Conferido: check, api.mjs, folhas de imagem, caminho completo da entrevista ao editor em 375 px e desktop. Não testado: celular físico, corte ou bordado real com o arquivo vazado, teclado e leitor de tela.
