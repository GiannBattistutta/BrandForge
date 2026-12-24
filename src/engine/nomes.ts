import { nicheOf } from "./niches";
import { limpa } from "./text";

/** Ideias de nome para quem ainda não tem. Uma linha por ramo:
 *  primeira palavra do ramo em niches.ts | o que vem antes ("Ateliê Ana") | o que vem depois ("Ana Doces") | nomes prontos.
 *  Nada de "da Ana" ou "do Ana": o app não adivinha o gênero de ninguém. Quem quiser escreve "da Ana" e o encaixe respeita. */
const RAMOS = `
barbearia|Barbearia|Cortes|Navalha Fina;Régua Certa;Bigode e Prosa;Fio Afiado
cabelo|Studio|Cabelos|Cacho Solto;Fio a Fio;Espelho Meu;Casa dos Fios
unha|Esmalteria|Unhas|Mão de Fada;Ponta de Cor;Dez Dedos;Brilho na Mão
sobrancelha|Studio|Olhares|Bem no Olhar;Arco Perfeito;Olho Vivo;Traço do Olhar
estetica|Espaço|Estética|Pele Nova;Bem na Pele;Toque Leve;Flor da Pele
perfume|Casa|Aromas|Rastro Bom;Gota de Flor;Cheiro de Casa;Frasco Azul
brecho|Loja|Moda|Cabide Colorido;Vira Moda;Guarda-Roupa Aberto;Pano pra Manga
moda praia|Loja|Praia|Pé na Areia;Sol e Sal;Maré Mansa;Fim de Praia
costura|Ateliê|Costuras|Ponto Certo;Linha e Prosa;Agulha Fina;Sob Medida
calcado|Loja|Calçados|Pé Direito;Passo Largo;Sola Boa;Pé na Rua
joia|Ateliê|Joias|Fio de Ouro;Pedra Rara;Brilho Miúdo;Laço de Prata
tatuagem|Estúdio|Tattoo|Pele e Tinta;Agulha Preta;Traço Eterno;Tinta Viva
bolo|Ateliê|Doces|Colher de Açúcar;Doce Demora;Massa Leve;Açúcar e Afeto
pizza|Pizzaria|Pizzas|Massa Fina;Lenha Acesa;Oito Fatias;Borda Dourada
hamburguer|Lanches|Burger|Chapa Quente;Pão com Tudo;Brasa e Pão;Mordida Boa
salgado|Casa|Salgados|Crocante;Na Hora;Massa Dourada;Mão na Massa
frango|Casa|Galeto|Galeto Dourado;Domingo Crocante;Coxa e Asa;Panela de Domingo
cafe|Café|Café|Grão da Manhã;Xícara Cheia;Café com Prosa;Pausa Quente
tapioca|Tapiocaria|Tapiocas|Goma Boa;Na Chapa;Recheio Farto;Massa Leve
padaria|Padaria|Pães|Pão Primeiro;Forno Cedo;Miolo Macio;Casca Dourada
acai|Açaí|Açaí|Tigela Roxa;Roxinho;Açaí na Praça;Colher Gelada
sorvete|Sorveteria|Gelados|Bola Dupla;Casquinha;Frio Bom;Doce Neve
suco|Sucos|Sucos|Copo Cheio;Copo Colorido;Gole Fresco;Pé de Laranja
hortifruti|Quitanda|Hortifruti|Feira Boa;Cesta Verde;Da Terra;Folha Fresca
churrasco|Churrasco|Grill|Brasa Mansa;Ponto da Carne;Fogo de Domingo;Espeto Certo
acougue|Açougue|Carnes|Bom Corte;Faca Fina;Corte Certo;Peça Nobre
bar|Bar|Bar|Mesa de Canto;Saideira;Copo na Mão;Fim de Tarde
vinho|Adega|Vinhos|Taça Alta;Rolha Solta;Boa Safra;Uva Rara
sushi|Cozinha|Sushi|Peixe e Arroz;Hashi;Folha de Alga;Maré Alta
peixe|Peixaria|Pescados|Maré Cheia;Rede Boa;Do Mar à Mesa;Barco Azul
marmita|Cozinha|Marmitas|Panela Cheia;Prato Leve;Bom de Garfo;Tempero de Casa
queijo|Empório|Queijos|Meia Cura;Leite e Lenha;Tábua Farta;Queijo da Serra
pipoca|Pipocas|Pipocas|Estoura;Panela de Pipoca;Milho Feliz;Pula-Pula
vegano|Cozinha|Natural|Folha e Fogo;Prato Verde;Raiz Boa;Leve na Mesa
tempero|Casa|Temperos|Pitada;Sal e Brasa;Pimenta na Mesa;Moinho Velho
cha|Casa|Chás|Folha Morna;Água Quente;Erva Boa;Hora do Chá
mel|Sítio|Mel|Colmeia;Favo Dourado;Ninho Caipira;Flor do Campo
ovo|Sítio|Granja|Ninho Cheio;Galinheiro da Serra;Gema Boa;Quintal Caipira
dentista|Clínica|Odontologia|Sorriso Aberto;Riso Solto;Bom Sorriso;Dente de Leite
psicolog|Espaço|Psicologia|Respirar;Escuta;Fio da Conversa;Boa Escuta
academia|Academia|Treino|Ritmo Forte;Passo Firme;Corpo em Dia;Força Diária
yoga|Espaço|Yoga|Respiro;Corpo Calmo;Lua Cheia;Flor de Lótus
nutricao|Consultório|Nutrição|Prato em Dia;Comer Bem;Boa Medida;Fruta e Cia
fisioterap|Clínica|Fisioterapia|Em Movimento;Passo a Passo;Corpo Livre;Boa Postura
medico|Clínica|Saúde|Cuidar;Vida em Dia;Boa Saúde;Pulso
farmacia|Farmácia|Farma|Bem Cuidar;Gota Certa;Farmácia da Praça;Dose Boa
laboratorio|Laboratório|Análises|Lupa;Gota a Gota;Exata;Resultado Certo
fonoaudiolog|Clínica|Fono|Boa Voz;Som e Fala;Ouvir Bem;Voz Clara
cuidador|Casa|Cuidados|Mão Amiga;Colo de Casa;Bem Acompanhado;Tempo Bom
terapia ocupacional|Espaço|Terapias|Brincar e Crescer;Do Meu Jeito;Peça por Peça;Mãos à Obra
advogad|Escritório|Advocacia|Justa Medida;Pilar;Palavra Firme;Causa Certa
arquitet|Estúdio|Arquitetura|Vão Livre;Planta Baixa;Linha Reta;Luz da Manhã
engenheir|Escritório|Engenharia|Viga Mestra;Prumo;Base Sólida;Bom Cálculo
fotograf|Estúdio|Fotografia|Luz Natural;Foco Solto;Quadro a Quadro;Olhar de Perto
contador|Escritório|Contabilidade|Conta Certa;Saldo Bom;Livro em Dia;Soma
designer|Estúdio|Design|Traço Livre;Papel e Cor;Linha Clara;Ideia Solta
marketing|Agência|Marketing|Boca a Boca;Megafone;Boa Ideia;Gira Gira
programador|Estúdio|Dev|Código Limpo;Linha de Código;Aba Aberta;Liga e Roda
coach|Espaço|Mentoria|Próximo Passo;Rumo Certo;Vira a Chave;Norte
escritor|Estúdio|Textos|Letra por Letra;Boa Prosa;Ponto e Vírgula;Entrelinha
cerimonialista|Assessoria|Eventos|Dia Perfeito;Tudo Pronto;Sim Senhor;Festa Certa
mecanica|Oficina|Auto Center|Chave Dez;Motor em Dia;Roda Livre;Pé na Tábua
moto|Oficina|Motos|Duas Rodas;Giro Alto;Guidão;Corrente Solta
construcao|Construtora|Reformas|Prumo;Tijolo a Tijolo;Casa Pronta;Mão na Obra
terraplanagem|Terraplanagem|Máquinas|Chão Firme;Terra Plana;Pá Carregada;Terreno Pronto
vidracaria|Vidraçaria|Vidros|Vista Clara;Janela Aberta;Luz na Casa;Vidro Certo
ferragem|Casa|Ferragens|Parafuso Certo;Caixa de Ferramentas;Prego e Cia;Bucha e Parafuso
marcenaria|Marcenaria|Móveis|Madeira Boa;Encaixe;Lasca;Serra e Cola
pintor|Pinturas|Pinturas|Mão de Tinta;Parede Nova;Rolo e Pincel;Cor na Parede
eletric|Elétrica|Elétrica|Luz Acesa;Fio Terra;Tomada Certa;Liga Já
energia solar|Solar|Solar|Sol no Telhado;Dia de Sol;Luz do Céu;Sol a Pino
encanador|Hidráulica|Hidráulica|Cano Limpo;Gota Zero;Água Certa;Registro
ar condicionado|Clima|Refrigeração|Ar Puro;Clima Bom;Brisa;Vinte e Dois Graus
marido de aluguel|Oficina|Reparos|Conserta Já;Faz e Acontece;Mão Boa;Tudo no Lugar
celular|Assistência|Celulares|Tela Nova;Sinal Cheio;Bateria Cheia;Liga de Novo
imobiliari|Imobiliária|Imóveis|Chave na Mão;Porta Aberta;Casa Certa;Endereço Bom
floricultura|Floricultura|Flores|Pétala;Flor na Porta;Jardim da Vila;Ramo Verde
limpeza|Casa|Limpeza|Casa Cheirosa;Brilho e Balde;Pano Limpo;Tudo Brilhando
lavanderia|Lavanderia|Lavanderia|Varal Cheio;Roupa Cheirosa;Bolha de Sabão;Sol no Varal
croche|Ateliê|Artesanato|Ponto Alto;Fio da Meada;Mãos de Linha;Laço e Nó
ceramica|Ateliê|Cerâmica|Mão no Barro;Forno Alto;Terra e Fogo;Torno Lento
vela|Ateliê|Velas|Pavio Aceso;Cera e Calma;Luz Mansa;Chama Boa
presente|Ateliê|Presentes|Laço de Fita;Caixinha;Mimo Meu;Embrulho
brinquedo|Loja|Brinquedos|Pião;Roda Pião;Faz de Conta;Pega-Pega
bebe|Loja|Baby|Primeiro Passo;Ninho Macio;Soninho;Pezinho
viagem|Agência|Viagens|Mala Pronta;Janela do Avião;Bom Destino;Pé na Estrada
pousada|Pousada|Pousada|Rede na Varanda;Vista do Vale;Canto dos Pássaros;Porta da Praia
livraria|Livraria|Livros|Página Virada;Folha Solta;Capa Dura;Outra História
papelaria|Papelaria|Papelaria|Lápis de Cor;Folha em Branco;Caderno Novo;Papel e Cor
grafica|Gráfica|Impressos|Tinta Fresca;Papel Passado;Boa Impressão;Prova de Cor
moveis|Casa|Móveis|Casa Arrumada;Sala de Estar;Canto da Sala;Pé de Mesa
mercado|Mercadinho|Mercado|Tem de Tudo;Cesta Cheia;Aqui Pertinho;Compra Boa
agropecuaria|Agro|Agro|Terra Boa;Porteira Aberta;Boa Colheita;Campo Aberto
transportadora|Transportes|Transportes|Chega Bem;Estrada Boa;Carga Certa;Pé na Estrada
transporte escolar|Van|Escolar|Rota da Escola;Chega na Hora;Banco da Janela;Vai e Volta
vigilancia|Segurança|Segurança|Olho Vivo;Porta Segura;Guarda Alta;Sentinela
autoescola|Autoescola|Autoescola|Mão no Volante;Primeira Marcha;Siga em Frente;Via Livre
piscina|Piscinas|Piscinas|Água Azul;Mergulho;Água Clara;Borda Azul
seguros|Corretora|Seguros|Bem Guardado;Guarda-Chuva;Porto Calmo;Durma Bem
esoteric|Casa|Místico|Lua Nova;Pedra da Lua;Incenso e Flor;Carta Aberta
otica|Ótica|Ótica|Vista Boa;Olhar Nítido;Lente Clara;De Olho
brindes corporativos|Bazar|Variedades|Tem Aqui;De Tudo um Pouco;Achadinhos;Preço Bom
gamer|Canal|Joga|Só Mais Uma;Fase Final;Aperta Start;Vida Extra
podcast|Conversa com|Cast|Papo de Varanda;Fala Aí;Puxa a Cadeira;Dois Dedos de Prosa
curiosidade|Aprenda com|Ensina|Como Assim;Passo a Passo;Você Sabia;Sem Complicar
receita|Cozinha|na Cozinha|Panela no Fogo;Receita de Casa;Mexe e Prova;Só um Fio de Óleo
humor|Risadas com|Ri|Rindo à Toa;Piada Pronta;Sem Graça Nenhuma;Ri de Tudo
noticia|Jornal|Notícias|Praça Central;Deu na Rua;Voz do Bairro;Hoje Cedo
filme|Sessão|Filmes|Sessão Pipoca;Última Fila;Créditos Finais;Luz Apagada
vlog|Diário|Viaja|Mochila nas Costas;Sem Mapa;Pé na Estrada;Janela Aberta
investimento|Finanças com|Finanças|Moeda a Moeda;Conta Fechada;Cofrinho;Dinheiro sem Medo
unboxing|Testes com|Tech|Abre a Caixa;Vale a Pena;Liga e Testa;Tela Cheia
dj|DJ|Live|Batida Alta;Pista Cheia;Volume Dez;Noite Alta
rock|Banda|Rock|Os Vizinhos de Cima;Garagem 12;Ruído Bom;Asfalto Quente
banda|Banda|ao Vivo|Som na Calçada;Os Vizinhos;Voz Solta;Primeiro Acorde
samba|Samba|Samba|Pandeiro na Mesa;Roda de Quintal;Cavaco e Cia;Só na Palma da Mão
sertanejo|Moda|Modão|Viola e Lua;Estrada de Terra;Porteira Velha;Chapéu de Palha
rap|MC|MC|Rima Solta;Beco Sonoro;Verso Livre;Fita Rara
jazz|Quarteto|Jazz|Meia-Luz;Nota Azul;Compasso;Sala Pequena
gospel|Voz|Louvor|Nova Canção;Voz e Paz;Harpa Viva;Canto de Fé
futebol|Unidos|FC|Pelada de Quinta;Bola Murcha;Canela de Ouro;Madrugada FC
volei|Vôlei|Vôlei|Bola no Alto;Rede Alta;Manchete;Saque Forte
tenis de mesa|Clube|Mesa|Mesa Doze;Ponto na Mesa;Efeito Certo;Bola Branca
tenis|Tênis|Tennis|Areia Quente;Set Point;Bola na Linha;Raquetada
basquete|Basquete|Basquete|Cesta de Três;Aro Alto;Quadra Cheia;Garrafão
corrida|Corredores|Corre|Passada Longa;Quilômetro Zero;Fôlego Novo;Acorda e Corre
pedal|Pedal|Pedal|Pedal da Serra;Roda Solta;Marcha Leve;Sobe Morro
luta|Equipe|Team|Guarda Alta;Faixa Firme;Tatame;Punho Firme
capoeira|Grupo|Capoeira|Ginga Solta;Roda de Rua;Volta do Mundo;Pé no Terreiro
natacao|Equipe|Natação|Braçada;Raia Oito;Fôlego;Maré Alta
surf|Escola|Surf|Onda Boa;Mar Aberto;Quebra-Mar;Prancha Velha
esports|Equipe|eSports|Última Vida;Modo Turbo;Nova Fase;Lobos da Madrugada
atletica|Atlética|Atlética|Atlética Trovão;Atlética Coruja;Atlética Furacão;Atlética Gavião
trilha|Trilhas|Trilhas|Bota no Barro;Mato Adentro;Topo do Morro;Passo na Trilha
motoclube|Moto Clube|Moto Clube|Asas de Aço;Estrada Aberta;Lobos do Asfalto;Rota do Sol
kart|Equipe|Racing|Pé Embaixo;Curva Fechada;Pole;Bandeira Quadriculada
pesca|Pescadores|Pesca|Linha Funda;Isca Boa;Barco Furado;História de Pescador
congresso|Congresso|Congresso|Ponto de Encontro;Ideias na Mesa;Roda de Ideias;Diálogos
salao de festa|Espaço|Festas|Salão da Praça;Noite Boa;Espaço Alegria;Casa de Festa
aniversario|Festa|Faz Festa|Mais Um Ano;Dia de Festa;Bolo e Balão;Parabéns
formatura|Turma|Formatura|Até que Enfim;Canudo na Mão;Missão Cumprida;Última Aula
junina|Arraiá|no Arraiá|Arraiá da Vila;Fogueira Acesa;Pé de Moleque;Arraiá do Quintal
cha de bebe|Chá|a Caminho|Está Chegando;Pequeno Amor;Bem-Vindo ao Ninho;Chá de Nuvem
primeira comunhao|Comunhão|na Comunhão|Meu Grande Dia;Pão e Luz;Dia de Graça;Mesa Santa
safari|Safari|no Safari|Expedição Alegria;Selva de Brincadeira;Aventura na Mata;Rugido
fazendinha|Fazendinha|na Fazendinha|Porteira Colorida;Dia no Sítio;Curral Feliz;Cocoricó
natal|Natal|no Natal|Noite Feliz;Estrela Guia;Natal na Vila;Ceia em Família
balada|Festa|a Festa|Noite Adentro;Última Música;Bloco da Esquina;Luz Neon
feira de ciencias|Feira|Ciências|Tubo de Ensaio;Mentes Curiosas;Experimenta;Faísca
feira|Feira|Feira|Feira da Praça;Mãos da Terra;Barraca Aberta;Feira do Quintal
sustentabilidade|Projeto|Verde|Planta e Cuida;Terra Viva;Amanhã Verde;Raiz Nova
campeonato|Copa|Cup|Copa da Vila;Taça de Lata;Vale Troféu;Última Rodada
jovem|Juventude|Jovens|Geração Viva;Fogo Novo;Conectados;Juventude Farol
ministerio infantil|Turminha|Kids|Sementinha;Pequenos Passos;Arca Colorida;Luzinha
louvor|Ministério|Louvor|Nova Canção;Som do Céu;Altar Aceso;Voz e Paz
catolica|Paróquia|Paróquia|Boa Nova;Luz e Fé;Caminho de Paz;Pão e Vinho
missoes|Missão|Missões|Ide;Pés no Mundo;Pés a Caminho;Além da Rua
ministerio de mulheres|Encontro|em Fé|Raízes de Fé;Mesa Posta;Fé e Afeto;Juntas na Fé
app de entrega|Chega|Já|Chegou;Portão;Vapt;Pertim
fintech|Conta|Pay|Troco;Contaí;Bolso;Saldo Zen
healthtech|Saúde|Saúde|Consulta Já;Pulsa;Doutor Perto;Cuida Aí
edtech|Aula|Aprende|Sabido;Aprendaí;Lição;Lousa
inteligencia artificial|Robô|IA|Faísca;Neurônio;Pensaí;Lampeja
agendamento|Agenda|Agenda|Marcaí;Hora Boa;Encaixa;Tá Marcado
proptech|Casa|Lar|Chavinha;Achei Casa;Cantinho;Moraí
ingles|Escola|Idiomas|Boa Conversa;Outra Língua;Mundo Afora;Fala Solta
creche|Escolinha|Kids|Pequeno Girassol;Tico-Tico;Pé de Amora;Ciranda
reforco escolar|Espaço|Reforço|Nota Dez;Tabuada;Lição de Casa;Saber Mais
escola de musica|Escola|Música|Dó Ré Mi;Boa Nota;Som na Sala;Compasso
danca|Estúdio|Dança|Na Ponta do Pé;Passo Leve;Gira Saia;Corpo e Som
robotica|Oficina|Robótica|Parafuso Solto;Monta Robô;Faísca;Engrenagem
vestibular|Cursinho|Vestibulares|Aprova;Gabarito;Reta Final;Lista Um
turma de medicina|Turma|Medicina|Turma do Jaleco;Plantão;Pulso Firme;Turma 01
turma de direito|Turma|Direito|Turma da Balança;Data Venia;Causa Nobre;Turma 01
turma de engenharia|Turma|Engenharia|Turma do Cálculo;Prumo;Capacete Amarelo;Turma 01
curso de desenho|Ateliê|Arte|Lápis Solto;Mão Livre;Papel em Branco;Rabisco
curso de culinaria|Escola|na Cozinha|Mão na Massa;Avental Novo;Colher de Pau;Receita Certa
meio ambiente|Projeto|Verde|Rio Limpo;Semente;Terra Nossa;Broto
resgate de animais|Lar|Resgate|Patas Livres;Lar de Focinho;Quatro Patas;Segunda Chance
projeto infantil|Projeto|Criança|Pipa no Céu;Ciranda;Pé no Chão;Semear
combate a fome|Projeto|Solidário|Prato Cheio;Mesa para Todos;Pão Dividido;Sopa Quente
doacao de sangue|Corrente|pela Vida|Gota de Vida;Corrente do Bem;Vida em Gota;Veia Boa
biblioteca comunitaria|Biblioteca|Leitura|Livro na Rua;Estante Aberta;Página da Vila;Ler Junto
coletivo feminista|Coletivo|em Rede|Rede de Todas;Juntas;Voz Delas;Mão na Mão
associacao de moradores|Associação|Moradores|Vizinhos da Vila;Nossa Rua;Praça Viva;Bairro Unido
coletivo cultural|Coletivo|Cultura|Palco Aberto;Rua em Cena;Cultura na Praça;Lona Azul
inclusao|Projeto|Inclusão|Para Todos;Rampa;Do Meu Jeito;Lugar de Todos
lgbt|Coletivo|Diversidade|Todas as Cores;Arco Aberto;Orgulho da Vila;Ser Quem É
banho e tosa|Pet|Pet|Patas Limpas;Focinho Feliz;Rabo Abanando;Quatro Patas
gateira|Casa|Gatos|Sete Vidas;Bigode de Gato;Miado;Ronrom
veterinari|Clínica|Vet|Focinho Bom;Bicho Bem;Pata Amiga;Quatro Patas
aquario|Aquários|Aquários|Peixe Dourado;Água Viva;Bolha;Fundo Azul
passaro|Casa|Aves|Asa Leve;Canto Livre;Ninho Alto;Pena Azul
haras|Haras|Haras|Galope;Sela Boa;Crina ao Vento;Campo Largo
adocao de pets|Lar|Adota|Leva pra Casa;Lar de Patas;Meu Novo Amigo;Segunda Chance
familia|Família|Família|Casa Cheia;Mesa Grande;Raiz Forte;Nossa Gente
clube do livro|Clube|Lê|Página 50;Clube da Estante;Mais um Capítulo;Café e Capítulo
viagem em familia|Família|na Estrada|Mala Cheia;Férias da Turma;Rumo ao Mar;Todos no Carro
grupo de amigos|Turma|e Amigos|Turma da Resenha;Os de Sempre;Churrasco de Sexta;Mesa do Fundo
dedetizadora|Controle|Dedetização|Xô Bicho;Zero Inseto;Bicho Fora;Lar em Paz
banca de jornal|Banca|Banca|Primeira Página;Banca da Praça;Manchete do Dia;Boa Leitura
sex shop|Boutique|Boutique|Entre Nós;Meia-Noite;Segredo Nosso;Pele a Pele
taxi|Motorista|Leva|Chega Já;Boa Corrida;Banco de Trás;Rota Boa
guincho|Guincho|Guincho|Me Leva;Puxa Já;Estrada Segura;Chegou Ajuda
condominio|Condomínio|Condomínio|Jardim do Lago;Vista Alta;Parque das Figueiras;Portal do Sol
gas de cozinha|Gás|Gás|Chama Azul;Fogo Aceso;Chama Já;Boa Chama
distribuidora|Distribuidora|Distribuidora|Tem no Estoque;Carga Cheia;Caixa Fechada;Bom Estoque
poco artesiano|Poços|Poços|Água Funda;Fonte Boa;Nascente;Veio d'Água
discord|Servidor|Online|Sala de Estar;Todo Mundo On;Canal Aberto;Lobby
cha de panela|Chá|Casa Nova|Panela Nova;Casa Nova;Chave e Chá;Lar Doce Lar
bodas||Sim|Ainda Sim;Mais Um Sim;Nós Dois;Até Aqui
espirita|Centro|Fraterno|Luz e Caridade;Caminho de Luz;Casa Fraterna;Boa Semente
umbanda|Casa|de Fé|Casa de Luz;Folha e Fé;Mar e Mata;Raiz de Fé
gremio estudantil|Chapa|em Ação|Voz da Turma;Fala Estudante;Chapa Nova;Nossa Vez
republica de estudante|República|República|Os do Terceiro Andar;Casa sem Lei;Última Chave;Geladeira Vazia`;
/** Quando o ramo não aparece no texto, vale a finalidade. */
const GERAIS: Record<string, string> = {
  loja: "Loja|Store|Casa Boa;Ponto Certo;Porta Azul;Vitrine Acesa;Tudo Aqui;Balcão", comida: "Cozinha|Sabores|Panela Cheia;Mesa Posta;Pitada;Bom de Garfo;Colher de Pau;Hora Boa", beleza: "Ateliê|Studio|Espelho Meu;Flor da Pele;Toque de Cor;Laço de Seda;Bem Bonito;Dia Lindo",
  saude: "Espaço|Saúde|Respirar;Bem Cuidar;Corpo Calmo;Vida em Dia;Respiro;Viver Leve", canal: "Canal|TV|Fala Aí;Sem Roteiro;Papo de Varanda;Liga a Câmera;Volta Já;Sem Pressa", musica: "Banda|Som|Primeiro Ensaio;Som da Vila;Hora do Show;Alto-Falante;Bis;Palco Pequeno",
  time: "Unidos|FC|Canela de Ouro;Trovão;Madrugada FC;Quinta-Feira FC;Bate-Bola;Os de Sempre", evento: "Festa|Faz Festa|Todo Mundo Vem;Grande Dia;Casa Cheia;Nos Vemos Lá;Dia Marcado;Até Lá", casal: "|Sim|Nós Dois;Enfim Juntos;O Nosso Sim;Agora Sim;Dia do Sim;Para a Vida Toda",
  igreja: "Comunidade|em Fé|Porta Aberta;Boa Nova;Mesa Posta;Luz do Vale;Pão e Paz;Casa de Todos", app: "App|App|Vapt;Pertim;Lampeja;Marcaí;Prontim;Fácil Aí", escola: "Escola|Cursos|Lápis na Mão;Nota Dez;Ciranda;Saber Mais;Caderno Aberto;Aprender Junto",
  ong: "Projeto|Solidário|Mão na Mão;Semente;Lugar de Todos;Corrente do Bem;Nossa Vez;Rua Viva", profissional: "Estúdio|Consultoria|Traço Livre;Rumo Certo;Linha Clara;Boa Medida;Mesa Limpa;Bom Trabalho", pet: "Pet|Pet|Focinho Feliz;Quatro Patas;Rabo Abanando;Pata Amiga;Au Au Miau;Bicho Solto",
  pessoal: "Família|Família|Os de Casa;Sempre Juntos;Todo Domingo;Nossa Turma;Gente Nossa;Domingo Cheio",
};
/** Complementos que ficam certos depois de qualquer palavra. Só para quem tem um lugar ou grupo no nome. */
const LUGAR = ["da Vila", "do Ipê", "da Serra", "da Praça", "do Farol", "da Esquina", "do Quintal", "do Vale", "da Ladeira", "da Figueira"], CALMO = ["Aurora", "Jasmim", "Horizonte", "Jacarandá", "Girassol", "Serena", "Ipê", "Lume"];
/** Para quem fica na roça: haras não tem esquina. */
const CAMPO = ["do Vale", "da Serra", "do Ipê", "da Figueira", "Três Irmãos", "Boa Terra", "do Riacho"], NA_ROCA = new Set(["agropecuaria", "haras", "mel", "queijo"]);
const FINAIS: Record<string, string[]> = { loja: LUGAR, comida: LUGAR, pet: LUGAR, time: LUGAR, ong: LUGAR, beleza: CALMO, saude: CALMO, escola: [...CALMO, "da Vila"], igreja: ["Farol", "Esperança", "Boa Nova", "Luz do Vale", "Caminho"] };

const linha = (x: string) => { const [antes, depois, prontos] = x.split("|"); return { antes, depois, prontos: prontos.split(";") }; };
const POR_RAMO = new Map(RAMOS.trim().split("\n").map((l) => { const i = l.indexOf("|"); return [l.slice(0, i), linha(l.slice(i + 1))] as const; }));
export const RAMOS_COM_NOME = [...POR_RAMO.keys()];
export const POR_VEZ = 6;

/** "ana souza" vira "Ana Souza"; quem escreveu com maiúscula sabe como quer. */
const nomeProprio = (s: string) => (/[A-ZÀ-Ú]/.test(s) ? s : s.replace(/(^|[\s-])(?!(?:d[aeo]s?|e|no|na)\s)([a-zà-ú])/g, (_, a, l) => a + l.toLocaleUpperCase("pt-BR")));
const COM_CIA = new Set(["loja", "comida", "beleza", "pet"]);
/** Encaixes da palavra da pessoa. Com "da", "do" ou "de" no começo ela só vai depois. */
function comPalavra(w: string, purpose: string, antes: string, depois: string): string[] {
  if (/^(?:d[aeo]s?|no|na|nos|nas)\s/i.test(w)) return [antes && `${antes} ${w}`, `Cantinho ${w}`, `Casa ${w}`].filter(Boolean);
  if (purpose === "casal") { const dois = w.replace(/\s+(?:e|&|\+)\s+/i, " & "); return [dois, `${dois}: o Sim`, `Festa ${dois}`]; }
  if (purpose === "pessoal" && antes === "Família") return [`Família ${w}`, `Casa ${w}`, `Os ${w}`];
  if (purpose === "profissional") return [w, `${w} ${depois}`, `${antes} ${w}`];
  return [`${antes} ${w}`, antes === depois ? "" : `${w} ${depois}`, COM_CIA.has(purpose) ? `${w} & Cia` : ""].filter(Boolean);
}
/** Seis ideias por vez, sem repetir até a lista acabar. `texto` é o que a pessoa contou; `palavra`, algo que ela quer no nome. */
export function nameIdeas(purpose: string, texto = "", palavra = "", vez = 0): string[] {
  const n = nicheOf(texto, purpose), chave = n?.purpose === purpose ? n.words[0].replace("*", "") : "", geral = linha(GERAIS[purpose] ?? GERAIS.loja), ramo = POR_RAMO.get(chave) ?? geral;
  const w = limpa(palavra) ? nomeProprio(palavra.trim().replace(/\s+/g, " ")).slice(0, 24) : "";
  const fins = NA_ROCA.has(chave) ? CAMPO : (FINAIS[purpose] ?? []), pulo = ramo.antes.length % Math.max(1, fins.length);
  const dela = w ? comPalavra(w, purpose, ramo.antes, ramo.depois) : [], juntos = fins.map((_, i) => `${ramo.antes} ${fins[(i + pulo) % fins.length]}`);
  const prontos = [...ramo.prontos, ...(ramo === geral ? [] : geral.prontos)];
  // Primeiro o que leva a palavra da pessoa; depois, um pronto e um montado, alternados.
  const resto = prontos.flatMap((x, i) => [x, juntos[i]]).concat(juntos.slice(prontos.length)).filter(Boolean);
  const todos = [...new Map([...dela, ...resto].filter((x) => x.length <= 40).map((x) => [x.toLocaleLowerCase("pt-BR"), x])).values()];
  const voltas = Math.ceil(todos.length / POR_VEZ), i = (vez % voltas) * POR_VEZ;
  // A última volta completa com as primeiras, para nunca mostrar uma ideia sozinha.
  return [...new Set([...todos.slice(i, i + POR_VEZ), ...todos])].slice(0, POR_VEZ);
}
