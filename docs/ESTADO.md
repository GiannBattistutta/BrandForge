# Estado (24/12/2026)

## Funciona e foi conferido
- Início, criar, entrevista completa, 12 opções, editor (rápido, nome, símbolo, cores, letra, formato), logo na prática, dados do cartão.
- Teste do logo: fundo, daltonismo, cartão, celular, placa e bordado, com conserto de um toque.
- Votação entre amigos por link, sem conta, com imagem para o WhatsApp. Os votos aparecem sozinhos para quem criou, e o início avisa quando chega voto novo.
- Comparar o logo com o do começo da edição, e voltar para ele com um toque.
- 28 páginas por tipo de logo (`/logo-para/...`), com exemplos, dicas e começo pelo nome. Os textos ficam em `src/lib/tipos.ts`; os desenhos são imagens prontas no build (`src/server/desenhos.ts`).
- Todas as telas e os caminhos principais têm teste automático com cliques (`tests/telas.test.tsx`).
- Conta: criar, entrar, salvar, exportar dados e apagar. Marcas salvas.
- Trabalho não se perde: mudança que não chegou à conta fica no aparelho e volta sozinha; trocar de opção manda a anterior ajustada para os guardados; quem entra para guardar volta com o logo guardado.
- Compra simulada de pacote, upgrade pela diferença e Pro. Arquivos: PNG, SVG, PDF, versão sem a frase, guia da marca com o tamanho mínimo medido, cartão com sangria, ZIP.
- Preto e branco vazados de verdade (`src/server/vazar.ts`, biblioteca paper, MIT), comparados com o desenho original em todas as letras e formas.
- Emoji e outros alfabetos: ficam fora do desenho, com aviso ao lado do campo. O texto salvo não muda.
- Ajuda (`/ajuda`), pedido de devolução em Conta, e-mails de compra, Pro e devolução, aviso de falha, tarefa diária e contagem de passos. Os e-mails foram conferidos só com um correio de mentira.
- IA (`src/server/ai.ts`): lê a entrevista, dá ideias de nome e de frase e entende pedidos livres no editor. Conferida só com respostas de mentira: com chave, sem chave, com erro e com o limite do dia cheio.
- Celular em 375 px. App instalável e abre sem internet (conferido no Chrome; o painel embutido do Claude bloqueia service worker, e isso não é defeito do app).

## Escrito, mas nunca testado de verdade
- Stripe (Pix, cartão, assinatura, reembolso), Anthropic, Resend e Turso: faltam as chaves.
- iPhone e Android físicos. Impressão em gráfica.

## Falta para vender
O caminho completo, em 6 blocos, está em `docs/PLANO.md`. Aqui ficam só os detalhes técnicos.
1. Chaves da Stripe, Turso e Resend; Anthropic é opcional e liga a IA (`IA_LIMITE_DIA` é o freio do gasto). Os avisos que a Stripe precisa mandar estão em `.env.example`.
2. Hospedagem e domínio. Preencher `APP_ORIGIN` com o endereço do site **antes do build**: sem ele, o `robots.txt` pede para o Google não ler nada. A tarefa diária já existe (`/api/tarefas/diaria`, marcada em `vercel.json` para as 6h): em hospedagem que não seja a Vercel, chamar esse endereço uma vez por dia com `Authorization: Bearer CRON_SECRET`.
3. Termos e privacidade: são rascunhos. Precisam de advogado e dos dados da empresa.

## Critério de pronto
Sem falha conhecida grave, `npm run check` e `qa/api.mjs` passando, telas boas em 375 px e desktop, e a seção "Importante" do BACKLOG vazia.

## Diário
- 22/12/2026: primeira versão completa.
- 22/12/2026: telas simplificadas. Etapas numeradas, aba Rápido, controles finos recolhidos, arquivos agrupados por uso, "Mudar minhas respostas" não apaga mais a entrevista. Ainda sem teste com pessoas de verdade.
- 23/12/2026 (noite): preto e branco agora vazam em vez de pintar a outra cor. Emoji não vira mais "?" no logo. "Oficina do Saber" (escola) não recebe mais motor e van; cérebro e outros desenhos em duas cores não viram mancha. O voltar do celular desfaz uma resposta da entrevista e recarregar não perde nada. Conferido: check, api.mjs, folhas de imagem, caminho completo da entrevista ao editor em 375 px e desktop. Não testado: celular físico, corte ou bordado real com o arquivo vazado, teclado e leitor de tela.
- 23/12/2026 (tarde): revisão tela por tela e diferenciais. Novos: teste do logo com conserto de um toque, votação entre amigos por link, tamanho mínimo medido no guia, arquivo sem a frase. Consertos: "quero chamar atenção" não vira mais nome, casamento na fazenda não vira loja agropecuária, adesivo e assinatura não perdem mais símbolo claro, logo novo começa vazio, compra deixada aberta é encerrada antes de outra ou de apagar o logo, o banco não guarda mais IP nem e-mail na contagem contra robôs e apaga sozinho o que venceu. Também: logo branco em papel branco usa a cor do fundo em vez de cinza (adesivo, assinatura e versão para fundo claro), cada logo da conta grava em fila própria e na ordem certa, guardados de outros nomes e a votação aberta aparecem nas opções, o Pro vale para logo comprado que mudou de nome, assinatura repetida é cancelada. Terceira conferência (10 achados, todos corrigidos): o nome para onde a frase continua ("Bela Flor e vende roupas"), "meu nome é Juliana" não vira logo, "chamar público" não vira nome, o voltar do celular mantém a resposta nova, a escolha feita em Criar vale mais do que a leitura da frase, salão para festas, hotel fazenda e ovo caipira caem no ramo certo. A Stripe foi simulada nos testes (`tests/stripe.test.ts`). Conferido: tipos, 151 testes, build, folhas de imagem, `qa/api.mjs` e o caminho completo com o servidor ligado (entrevista, voltar, votação, editor, criar conta, salvar sozinho, janela de baixar) em 375 px, com opções e meus logos também em 1280 px. **Não conferido:** celular físico, leitor de tela real, impressão e bordado, encerramento de compra na Stripe de verdade.
- 23/12/2026 (noite, 2ª parte): páginas por tipo de logo, aviso de voto novo, votos que chegam sozinhos e comparar com o começo. Consertos no desenho: em nome de duas linhas o acento não encosta mais na linha de cima ("LARA E / TOMÁS" parecia ter uma vírgula) e o enfeite "ponto" fica no fim da última linha. Três revisores acharam 17 problemas no que era novo, e os 17 foram corrigidos. Um quarto conferiu cada um e achou mais cinco sobras, também corrigidas (entre elas: voltar para o início apagava o nome digitado). Os piores: a página de festa tratava toda festa como aniversário, a de banda dava caveira e guitarra para DJ, voltar do editor mostrava a contagem antiga de votos, e as páginas pesavam até 308 KB (agora perto de 5 KB, mais os desenhos). Os testes lentos do motor foram divididos em arquivos que rodam juntos. **Não conferido:** celular físico, leitor de tela real, como o Google e o WhatsApp mostram as páginas (precisa do domínio).
- 23/12/2026 (noite, 3ª parte): quem não tem nome recebe ideias do próprio ramo (antes eram iguais para todos e saía "Seu Aurora") e pode pôr uma palavra sua. A pergunta da entrevista fica sempre no topo. A etiqueta imprime telefone e site, como a tela já prometia. O guia mostra o alfabeto inteiro com acentos. Editor em 320 px: o logo tinha 25 px de altura, agora aparece; celular deitado mostra prévia e ajustes lado a lado; a tela não rola mais 64 px à toa. Palavra vaga no nome ("Cozinha da Vila" para sushi) não troca mais os símbolos do ramo.
- 24/12/2026 (madrugada): clientes de teste (agentes no papel de quem compra e de quem trabalha em gráfica) usaram o app, e um conferente mediu cada queixa: 30 de 32 eram reais. O que mudou:
  - Pedido escrito: cor recusada, tom ("azul escuro"), desenho pedido e "sem desenho" são entendidos na entrevista e no editor. O ramo dito fora do nome ganha do nome ("igreja Nova Aliança" não é joalheria). Desenho que não temos é avisado em vez de trocado calado.
  - Editor: cerca de 25 pedidos comuns que davam "Não entendi" agora funcionam ("fundo branco", "nome maior", "muda o nome para X"). A resposta diz o que foi feito e o que não deu.
  - Cores: vermelho continua vermelho no escuro; dourado, bege e vinho ganham cor vizinha; bicho amarelo sai de uma cor só.
  - Gráfica: tintas calculadas por perfil de cor, cinza e preto só na tinta preta, adesivo e etiqueta em PDF com sangria, nomes de arquivo que se explicam, e LEIA-ME por situação.
  - Também: iniciais de gente ficam ("Ana Souza" é AS), 17 ramos novos, loja de tênis não recebe mais bola de tênis, e logo de letra branca avisa antes da compra que some em papel branco.
  - Conferido: 245 testes, montagem do app, conta e compra simulada no servidor local, desenhos olhados um a um, entrevista em 375 px, editor em 320, 375 e 1280 px. Não conferido: celular físico, impressão de verdade.
- 24/12/2026 (manhã): o acervo passou de 280 para 387 desenhos, 65 deles feitos aqui (`scripts/casa/`): bichos, comida de rua, barbearia, salão, festa junina, capoeira, costura e outros que o acervo aberto não tem.
  - Prova cega em duas rodadas: três agentes no papel de cliente, desenhista e gráfica disseram o que viam sem saber a resposta. Todos os desenhos foram reconhecidos pelos três. Vela, berimbau e unha tiveram a menor certeza; vela e berimbau foram refeitos depois e não voltaram à prova.
  - O nome também diz o desenho: "Barbearia Leão" mostra um leão no começo, "Lobos FC" não mostra outro bicho, e sobrenome ("Camila Coelho") não vira bicho.
  - Editor: aba Símbolo com "Ou veja por assunto" (15 assuntos). Antes, sem buscar, só 60 desenhos apareciam. Pedido com diminutivo e nome composto funciona ("porquinho", "bola de basquete").
  - 214 ramos, com 13 novos ou separados (moda praia, frango, açougue, cerâmica, terraplanagem, transporte escolar, capoeira, surfe, primeira comunhão, safari, fazendinha...). Palavras parecidas não enganam mais: Pedro não é pedra, Campinas não é camping, roda de samba não é pneu.
  - Arquivos: fundo amarelo continua amarelo em todas as peças, capa do Facebook, e-mail comprido cabe no verso do cartão, SVG com tamanho em milímetros.
  - Conferido: 311 testes, montagem do app, conta e compra simulada no servidor local, folhas de desenho, telas em 375 e 1280 px. O arquivo de desenhos que o celular baixa foi de 153 para 258 KB. Não conferido: celular físico, impressão, bordado.
- 24/12/2026 (fim da manhã): Bloco 1 do `docs/PLANO.md` terminado.
  - Novo: página de ajuda, devolução pedida por botão, e-mails depois da compra, limpeza e resumo por tarefa diária, aviso de falha para a pessoa dona e contagem de passos sem identificar ninguém. O código dos e-mails está em `src/server/avisos.ts`.
  - Desenhos: janela e taco novos; unha, vela e berimbau refeitos. Na prova cega, janela, taco, vela e unha passaram (depois da prova, a vela cheia só perdeu o risco da cera, que sujava o tamanho pequeno); o berimbau é reconhecido, mas com certeza média. A tapioca não passou e ficou de fora. Ramos novos: tapioca e vidraçaria.
  - Uma revisão feita para quebrar o código novo achou 13 falhas, todas consertadas. A pior deixava ficar com o Kit por R$ 30,00.
  - Conferido: 355 testes, montagem do app, conta, compra simulada e devolução no servidor local, telas em 375 px. O aviso de falha foi provado chamando o arquivo da montagem de produção, com o banco fora do ar. Não conferido: Stripe, Resend e tarefa diária de verdade, porque faltam as chaves.
- 24/12/2026 (tarde): IA em três lugares, ligada só quando houver a chave da Anthropic.
  - Entrevista: ela lê o texto livre. Nome e frase: ideias embaixo das que as regras já dão. Editor: pedidos como "tá com cara de banco", que as regras não entendem. Ela só escolhe de `src/engine/ordens.ts`; o desenho continua das regras.
  - Sem chave, com erro ou com o limite do dia cheio, valem as regras. Limite de 1.000 usos por dia (`IA_LIMITE_DIA`), gasto somado no resumo da semana, aviso ao dono quando a chave ou o crédito falha.
  - Regras do editor: reclamação vira o pedido contrário ("letra fina demais" engrossa), e "Pronto" só aparece quando o desenho mudou de verdade. "Quero passar confiança" não vira mais um passarinho.
  - Duas revisões tentaram quebrar tudo: 30 problemas reais na primeira e 22 na segunda, quase todos criados pelos consertos da primeira. Todos corrigidos e com teste. A segunda valeu por comparar as regras novas com as antigas, frase por frase: vale repetir quando `src/engine/adjust.ts` mudar.
  - Conferido: 391 testes, montagem do app, conta e compra simulada no servidor local, entrevista e editor no navegador em 375 px. Não conferido: a IA de verdade. Qualidade das respostas, tempo de espera e gasto só se sabem com a chave.
