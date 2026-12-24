# Desenhos da casa

Símbolos que o Phosphor não tem e que negócios brasileiros pedem. Cada um é escrito uma vez, em camadas, e o `montador.mjs` calcula as três versões: cheio, contorno e duas cores.

## Escrever um desenho
Malha de 256 × 256, centro em 128. Em um arquivo de assunto (`bichos.mjs`, `beleza.mjs`...):

```js
{ id: "urso", tags: "urso ursinho pelúcia", camadas: [
  peca(elipse(62, 72, 34), { esp: 1 }),      // duas orelhas (espelhadas), atrás
  peca(elipse(128, 138, 92)),                // cabeça, na frente
  ponto(elipse(88, 122, 11), { esp: 1 }),    // olhos
  linha("M128 174V186"),                     // risco
] }
```
A ordem é de trás para a frente. `id` sem acento, com hífen. A primeira palavra de `tags` é o nome do desenho.

| Camada | Cheio | Contorno e duas cores |
|---|---|---|
| `peca` (forma fechada) | massa preta, com um vão em volta quando passa na frente de outra | linha na borda, cobre o que está atrás |
| `linha` (caminho aberto ou fechado) | risco branco (14) | risco preto (24 e 16) |
| `ponto` (forma fechada pequena) | buraco branco | pingo preto |
| `furo` (forma fechada) | buraco branco | buraco com borda |
| `cheio` (forma fechada) | massa preta, sem vão | massa preta |

Opções: `esp: 1` repete espelhado; `so: "fill"`, `so: "line duo"` limita a versão; `w: 12` muda a grossura; `junto: 1` numa `peca` some com a linha entre ela e a de trás. Ajudantes em `formas.mjs`: `elipse`, `ret`, `poli` (cantos arredondados), `ondulado`, `gira`, `move`, `escala`. Curvas livres em caminho SVG.

## Regras
- Uma ideia só, de frente ou de lado, de 2 a 9 camadas. Tem que ser reconhecido em 32 px, só na silhueta cheia.
- A tinta ocupa de 12 a 244 no lado maior (a borda engorda o desenho em até 12 para fora). Centro visual em 128.
- Traço do contorno tem 24: deixe pelo menos 40 entre os centros de duas linhas, senão embola.
- Cantos arredondados, formas geométricas, simetria quando couber. Nada de sombra, brilho solto nem detalhe que só se vê grande.
- Desenho próprio. Não copie escudo, mascote nem marca de ninguém.

## Conferir
`node scripts/casa/ver.mjs bichos leao lobo` grava `qa/out/casa/...png` e mede fio fino, fresta fina, borda e tamanho. `node scripts/casa/ver.mjs acervo cat dog` mostra os vizinhos do Phosphor. Depois de mudar qualquer desenho, `npm run assets` refaz `public/kit/icons.json`.
