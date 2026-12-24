# Decisões

| Tema | Decisão | Por quê |
|---|---|---|
| Preços avulsos | R$ 19,90, R$ 34,90 e R$ 49,90 por marca | Vieram dos documentos do projeto |
| Pro | R$ 59,90/mês ou R$ 499/ano | **Hipótese**, ainda sem validação com clientes |
| Rascunhos grátis | 5 | Hipótese. Marca paga não ocupa vaga |
| Celular | Site instalável (PWA) | Um código só. Loja de apps fica para depois |
| Compra ligada ao nome | Corrigir grafia pode, trocar de marca não | Evita um pacote servir para várias marcas |
| Amostra grátis | 600 px sem marca-d'água | **Provisório**, em aberto: `samplePolicy()` em `src/lib/plans.ts` |
| Diferencial | Teste do logo e votação entre amigos, os dois grátis | Resolvem as dúvidas de quem nunca fez um logo: "funciona?" e "qual escolho?" |
| Teste do logo | Só mede o que dá para medir: contraste, tamanho, distância, daltonismo | Nota de "beleza" seria opinião disfarçada de número |
| Votação | Sem conta, até 4 logos, apaga em 30 dias, quem vota só vê o placar depois | Voto sem influência e pouco dado guardado |
| Regras do desenho | Mudaram em 23/12/2026 (quebra de linha, tamanho da frase, símbolos) | Ainda não há cliente. Depois do primeiro, mudança assim precisa de versão no `LogoSpec` |
| Compra em aberto | Abrir outra compra, apagar o logo ou a conta encerra a anterior; se o dinheiro já está a caminho, avisa e para | Ninguém paga duas vezes nem paga por logo apagado |
| Mudança não salva | Fica no aparelho e volta ao abrir, com a versão da conta no Desfazer | Internet de celular cai; perder trabalho é pior do que rever |
| Páginas por tipo | Texto próprio em cada uma, exemplos com nome inventado e aviso disso | Página repetida só trocando a palavra não ajuda ninguém e o Google ignora |
| Palavra da página | O ramo vem da página, mas o nome escrito manda mais; cai se a pessoa disser que é para outra coisa | Quem escreve "Formatura 3B" na página de festa não quer balão de aniversário |
| Aviso de voto | Dentro do app, sem e-mail nem notificação do celular | Não pede dado novo de ninguém |
| Ideias de nome | Quatro prontas por ramo mais combinações, e a palavra da pessoa entra sem "da" nem "do" ("Cozinha Ana") | O app não adivinha o gênero de ninguém; quem escreve "da Ana" recebe "Cozinha da Ana" |
| Resumo da entrevista | "Já sei, toque para mudar" fica embaixo da pergunta | Em cima, escondia o botão principal nos celulares pequenos |
| Pedido escrito | A palavra vale pelo que está ao lado: "não quero rosa" recusa, "com uma pomba" pede, "quero passar confiança" não pede pássaro | Palavra solta engana; o app mostra o que entendeu e deixa corrigir |
| Resposta do editor | Diz o que fez, o que não deu e abre a parte certa quando o pedido é vago ("outra letra") | Dizer "pronto" sem mudar nada é pior do que dizer que não entendeu |
| Cor da letra pedida | Escurece ou clareia até passar no teste do próprio app, e avisa | O app não pode entregar o que ele mesmo reprova |
| Tintas (CMYK) | Pelo perfil de cor; cinza e quase preto só na tinta preta | Letra pequena em quatro tintas borra se a máquina desalinhar |
| Quebra de linha | "Dona Panela / da Cida": o "da" pode abrir a linha de baixo | Um cliente de teste estranhou, mas é o costume da tipografia e fica bem nas imagens |
| Iniciais | Ficam as da pessoa; só "CU", "SS" e "KK" nunca saem | Trocar "AS" por "A" some com o sobrenome de quem pediu |
| Desenhos da casa | Feitos por nós em código (`scripts/casa/`), com as mesmas regras do acervo aberto, e só entram se três pessoas que não sabem o que é disserem o nome certo | O acervo aberto não tem leão, coxinha nem bigode, que é o que se pede aqui; gerador de imagem está proibido no projeto |
| Nome que é um desenho | "Barbearia Leão" mostra um leão logo no começo; em nome de profissional não ("Coelho Advocacia" começa pela balança) | No comércio o nome é a mascote; na placa do escritório é o sobrenome |
| Mascote | Bicho citado no nome tira os outros bichos das opções | O time dos Lobos não quer um leão no escudo |
| Ver por assunto | 15 assuntos numa lista, com o mais procurado primeiro | Quem não sabe que palavra buscar precisa olhar; antes só 60 desenhos apareciam sem busca |
| Desistir da compra | Pedido por um botão em Conta, até o fim do sétimo dia. A pessoa dona devolve pela Stripe e responde em até 5 dias | A lei dá 7 dias para desistir. Devolver sozinho seria mais rápido, mas mexer em dinheiro sem ninguém olhar é arriscado no começo |
| Devolução e pacote maior | Com uma devolução pedida, não se compra outro pacote do mesmo logo; pedir a devolução fecha a compra que estava aberta | O pacote maior desconta o que já foi pago. Sem isso, dava para ficar com o Kit por R$ 30,00 |
| Dinheiro do Pro devolvido | O site avisa a pessoa dona, mas não encerra a assinatura sozinho | Pode ser só uma gentileza, com o Pro continuando |
| E-mails | Cada um sai uma vez só. Se falhar, a tarefa do dia tenta de novo | Aviso em dobro assusta, e aviso perdido quebra a promessa da tela |
| Aviso de falha | Um por hora para cada falha, até 15 por dia do site e 5 de telas. Sem e-mail, telefone nem número de logo | Uma falha repetida não pode encher a caixa de ninguém |
| Aviso de tela travada | Sai sem endereços e diz que o texto pode ser falso | Qualquer estranho pode escrever naquela rota |
| Contagem | Conta visitas por dia, sem guardar quem é. Resumo toda segunda | Basta para ver onde as pessoas desistem, e não precisa de aviso de cookies |
| Tapioca | Fica sem desenho próprio | Três desenhos foram à prova cega e nenhum foi lido como tapioca. O primeiro virou o desenho de taco |
| Onde a IA ajuda | Ler a entrevista, sugerir nome e frase, entender pedido livre no editor. O desenho continua com as regras | É onde o texto é livre e regra nenhuma dá conta. Desenho por IA sairia borrado, sem curva e sem garantia de leitura |
| Pedido livre no editor | A IA só escolhe de uma lista de mudanças que o editor já faz, e a tela diz o que entendeu | Se ela errar, a pessoa lê, desfaz e segue. Nada fora da lista acontece |
| Regra antes da IA | O editor tenta as regras primeiro. A IA entra quando elas não entendem ou quando a frase é de conversa ("parece coisa de banco") | Regra é na hora e de graça. Mas numa frase de conversa ela pega uma palavra solta e muda a coisa errada |
| "Fina demais" | Reclamação com "demais" ou "tá muito" vira o pedido contrário, só quando o adjetivo vem colado e a frase não diz o que fazer | "Letra fina demais" deixava a letra ainda mais fina. Regra mais larga que isso invertia pedido certo ("tá bom, só deixa mais escuro") |
| "Pronto" só se dá para ver | O editor compara os dois desenhos antes de dizer que mudou | "Símbolo maior" num logo sem símbolo respondia "aumentei o símbolo" |
| Ideias da IA | Chegam embaixo das ideias das regras, que aparecem na hora | Ninguém espera. Um toque no meio segundo em que elas aparecem não conta: era para o que estava ali antes |
| Frase inventada | A IA sugere frase, mas sem promessa ("o melhor", "garantido"), preço ou número que a pessoa não disse | A frase vai impressa embaixo do nome de alguém |
| Modelo da IA | Claude Haiku 5.5, com esforço baixo. Perto de US$ 0,001 por uso, em conta de tamanho e preço, ainda não medido | É tarefa curta, e o mais barato responde mais rápido. Troca por uma variável, se faltar qualidade |
| Freio de gasto | 1.000 usos por dia no site todo (`IA_LIMITE_DIA`), e 20 a 40 por hora por endereço | Perto de US$ 1 por dia no pior caso. Passou disso, valem as regras |
| O que a IA recebe | O texto da entrevista, o pedido do editor e, só para sugerir frase, o nome do logo | O que não ajuda na resposta não sai daqui |
