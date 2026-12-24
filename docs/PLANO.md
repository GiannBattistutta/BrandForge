# Plano até o final

**Objetivo:** uma pessoa que não conhece você faz um logo no celular, paga e baixa os arquivos, sem precisar de ajuda.

Os blocos 1 e 2 podem andar juntos. Do 3 em diante, um depende do outro. Cada bloco termina quando a frase "Pronto quando" é verdade. Marcar com `[x]` o que for feito.

## Bloco 1: Terminar o que falta no app (Claude)
- [x] Página de ajuda, com contato e o passo a passo para pedir o dinheiro de volta. O pedido é feito em Conta, com um botão.
- [x] E-mail depois da compra, com o link para baixar de novo. Também do Pro e da devolução. Só sai de verdade com a chave do Resend (Bloco 3).
- [x] Limpeza diária do banco por um endereço protegido (`/api/tarefas/diaria`). Precisa da senha `CRON_SECRET` (Bloco 3).
- [x] Aviso por e-mail para a pessoa dona quando algo quebrar no site.
- [x] Contagem simples, sem identificar ninguém: quantos começam, terminam e compram. Chega num resumo toda segunda.
- [x] IA em três lugares: lê a entrevista, dá ideias de nome e de frase, e entende pedidos livres no editor. Fica desligada até existir a chave (Bloco 3).
- [x] Desenho de janela, e nova prova cega de vela e berimbau. A tapioca não passou: três desenhos, e ninguém disse "tapioca" de primeira. Ela não entrou no app.

Pronto quando: tudo acima funciona no computador e os testes passam.

## Bloco 2: Decisões (pessoa dona)
- [ ] Amostra grátis: tamanho da imagem e se leva marca-d'água (`samplePolicy`, em `src/lib/plans.ts`). Hoje: 600 px, sem marca.
- [ ] Confirmar os preços: R$ 19,90, R$ 34,90 e R$ 49,90; Pro a R$ 59,90 por mês ou R$ 499 por ano.
- [ ] Endereço do site (domínio).
- [ ] E-mail de atendimento que vai aparecer no site, e o e-mail que recebe falhas, devoluções e o resumo da semana. Pode ser o mesmo.
- [ ] Confirmar a promessa de responder um pedido de devolução em até 5 dias. Está na Ajuda, em Conta e no e-mail.
- [ ] Em nome de quem vai vender: empresa, MEI ou pessoa física. Confirmar com contador.

Pronto quando: as cinco respostas estão dadas.

## Bloco 3: Site no ar, ainda sem vender (juntos)
- [ ] Pessoa dona cria as contas: hospedagem, domínio, Turso (banco), Resend (e-mail) e Stripe em modo de teste.
- [ ] Para ligar a IA: pessoa dona cria a conta na Anthropic (Claude Console), põe um crédito pequeno, define ali um limite de gasto por mês e cria uma chave. Opcional: sem ela, o app funciona com as regras.
- [ ] Pessoa dona cola as chaves no painel da hospedagem, junto com `CONTACT_EMAIL`, `OWNER_EMAIL` e `CRON_SECRET`. Nunca no GitHub nem na conversa.
- [ ] Claude prepara a publicação, com `APP_ORIGIN` preenchido antes do build, e confere tudo no endereço novo.
- [ ] Testar no site: criar conta, receber e-mail, comprar com cartão de teste, baixar e pedir devolução. Conferir se a tarefa diária rodou.
- [ ] Com a IA ligada, Claude testa 20 frases e 20 pedidos de verdade (custa centavos) e ajusta as instruções. Até aqui ela só foi testada com respostas de mentira.
- [ ] Conferir se dá para recuperar o banco de uma cópia.

Pronto quando: o site abre no celular pelo endereço e a compra de teste passa inteira.

## Bloco 4: Testar no mundo real (pessoa dona testa, Claude conserta)
- [ ] 3 pessoas que nunca viram o app fazem um logo sozinhas. Anotar onde travam, sem ajudar.
- [ ] Usar em um iPhone e em um Android.
- [ ] Imprimir um cartão em gráfica. Se der, também um bordado e uma placa.
- [ ] Usar com o leitor de tela do celular (VoiceOver ou TalkBack).

Pronto quando: as 3 pessoas terminam sem ajuda e a gráfica aceita o arquivo.

## Bloco 5: Abrir as vendas (pessoa dona, com Claude)
- [ ] Advogado revisa os termos e a privacidade, que hoje são rascunhos, e entram os dados de quem vende.
- [ ] Combinar com o contador como emitir nota fiscal. O app não emite.
- [ ] Ativar a conta da Stripe para vender de verdade, com Pix e cartão, e trocar as chaves de teste.
- [ ] Fazer uma compra real no Pix e outra no cartão, baixar os arquivos e devolver o dinheiro.
- [ ] Assinar e cancelar o Pro uma vez.

Pronto quando: o dinheiro entra, os arquivos saem e a devolução funciona.

## Bloco 6: Lançar (juntos)
- [ ] Cadastrar o site no Google Search Console.
- [ ] Divulgar para o primeiro grupo de clientes.
- [ ] Ver toda semana onde as pessoas desistem e consertar o pior ponto.

Pronto quando: sai a primeira venda para alguém que não conhece você.

## Depois do final
App na App Store e no Google Play, programa de indicação, outros idiomas, mais desenhos (dragão, girafa, macaco, onça...), mais modelos de cartão. Nada disso é preciso para vender.
