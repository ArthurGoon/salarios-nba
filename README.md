# O que explica o salário de um jogador da NBA?

[![CI](https://github.com/ArthurGoon/salarios-nba/actions/workflows/ci.yml/badge.svg)](https://github.com/ArthurGoon/salarios-nba/actions/workflows/ci.yml)

[![Quadra marcada em milhões de dólares: o palpite é 15, a bola de Haliburton cai em 4,2 e a cesta está em 25,4. Depois, os doze primeiros do draft de 2020 e os 446 salários da liga](docs/painel.gif)](https://arthurgoon.github.io/salarios-nba/)

**[Abrir a página, dar um palpite e arremessar](https://arthurgoon.github.io/salarios-nba/)**

Quem jogava como Tyrese Haliburton recebia perto de US$ 25 milhões por ano. Ele recebia 4,2. O motivo é a regra da liga: o primeiro contrato tem salário fixado pela ordem em que o jogador foi escolhido no draft, a seleção de estreantes. Quando pôde negociar, passou a receber o equivalente a 37,1.

**No primeiro contrato, a ordem do draft explica 97% do salário. Depois da negociação, estatísticas e idade explicam 68%. O salário de novato diz pouco sobre o contrato seguinte, e o desempenho diz muito.**

## O que os dados mostram

**1. No primeiro contrato, vale a ordem do draft.** Entre os 114 novatos da 1ª rodada, a ordem de escolha e o ano do contrato explicam 97% da variação do salário. O desempenho em quadra explica 25%. A liga tabela esse valor por até quatro temporadas.

**2. Depois, vale o jogo, com ajuda da idade.** Entre os 255 jogadores que já negociaram contrato, estatísticas e idade explicam 68% da variação. Com os mesmos números em quadra, o salário típico previsto vai de US$ 7,4 milhões aos 26 anos para US$ 13,0 milhões aos 34.

![Salário por ordem do draft entre novatos e por pontos entre os demais](figuras/duas_regras.png)

**3. Minutos, pontos e rebotes contam quase a mesma história.** O tempo em quadra explica sozinho 61% e os pontos com aproveitamento, 56%. Quem joga muito também pontua muito, então retirar qualquer um deles custa no máximo 2,3 pontos percentuais. A idade é o oposto: sozinha não explica nada, e é a que mais faz falta quando sai.

![Quanto cada grupo de informações explica sozinho e quanto faz falta](figuras/grupos.png)

**4. O salário de novato diz pouco sobre o contrato seguinte. O desempenho diz muito.** Entre os novatos de 2019 e 2020 que seguiram na liga, comparei a ordem dos salários antes e depois do novo contrato. A correlação seria 1 se a ordem fosse a mesma e 0 se não houvesse relação. Ela é de 0,15 para o salário de novato e de 0,87 para o salário sugerido pelo modelo. Só os pontos por jogo já chegam a 0,88. O que o modelo acrescenta é um valor em dólares, que costuma ficar baixo: na mediana, o contrato seguinte foi 1,4 vez o sugerido.

![Contrato seguinte comparado com o salário de novato e com o sugerido](figuras/contrato_seguinte.png)

## Como foi feito

- **Dados.** 539 jogadores entraram em quadra. A análise usa os 446 com contrato de temporada inteira, isto é, salário de pelo menos US$ 1.017.781, o mínimo da liga para um estreante. As estatísticas vêm do Basketball Reference, os salários do HoopsHype e da ESPN, e o draft da Wikipédia. [Fontes, licenças e decisões](dados/README.md).
- **Modelo.** Regressão Ridge, uma regressão linear que evita dar peso demais a informações parecidas. Ela prevê o logaritmo do salário, porque ir de 2 para 4 milhões pesa tanto quanto ir de 20 para 40. Aprende só com quem já negociou contrato.
- **Teste.** Validação cruzada de 5 partes, repetida 10 vezes: cada jogador é previsto por modelos que não o viram. Os percentuais acima são o R² dessa previsão, a parte da variação do salário (em log) que o modelo acerta. As margens saem de novos sorteios de jogadores.
- **Limites da conta.** Nenhum salário sugerido fica abaixo do mínimo da liga nem acima de US$ 37,1 milhões, o máximo de quem entrou em 2016 ou depois. Para os mais antigos, o limite é US$ 48,1 milhões, o maior salário da temporada.

| Modelo | R² fora do treino | Diferença para o Ridge (margem de 95%) | Erro mediano |
|---|---:|---:|---:|
| Média (referência) | −0,01 | −0,69 (−0,75 a −0,62) | 68% |
| Regressão linear | 0,67 | 0,00 (−0,02 a 0,01) | 33% |
| Ridge | 0,68 | referência | 34% |
| Lasso | 0,68 | 0,00 (0,00 a 0,01) | 34% |
| Random Forest | 0,66 | −0,02 (−0,05 a 0,01) | 37% |
| Gradient boosting | 0,65 | −0,03 (−0,06 a 0,00) | 34% |

Modelos mais complexos não melhoram o resultado, então ficou o mais simples de explicar.

## Como ler os números

- **O sugerido compara, não define proposta.** O erro mediano é de 34%, e lesões, prêmios e marketing não entram na conta.
- **É associação, não causa.** O salário foi combinado antes da temporada, e quem ganha mais também pode receber mais minutos por isso.
- **Contrato seguinte.** Dos 54 novatos de 2019 e 2020, 11 não tinham salário de temporada inteira na fonte. Se eles entram como os últimos da fila, a correlação do modelo vai a 0,73 e a do salário de novato, a 0,30. Só com os novatos de 2020, o resultado se repete: 0,04 para o salário de novato e 0,87 para o modelo.
- **Rescisões.** Em 22 jogadores, parte do salário é paga por um time anterior. A página avisa quem são.

## Rodar

```bash
pip install -r requirements.txt pytest
python preparar_dados.py   # junta as fontes
python analise.py          # tabelas em resultados/, cerca de 4 minutos
python figuras.py          # figuras/
python gerar_painel.py     # docs/dados.json
python -m pytest tests     # confere dados, modelo e página
```

Para ver a página no computador: `python -m http.server -d docs` e abra `http://localhost:8000`.

Na página, cada salário é um arremesso: a cesta fica no valor sugerido pelo modelo e a bola cai no salário. O ginásio em 3D é desenhado em WebGL 2, sem biblioteca externa. Em navegador sem WebGL, a mesma quadra aparece em um desenho mais simples. A fonte das camisas, a madeira do piso e a capa saem dos arquivos de `arte/`.

<details>
<summary>English summary</summary>

Are NBA players paid for how they play or for the contract rule they are under? Salaries and stats for 446 players on full-season contracts, 2022-23.

- **Rookie deals follow draft order.** For 114 first-round picks, draft position and year explain 97% of the variation in log salary. On-court performance explains 25%.
- **After that, performance and age matter.** For the 255 players who have already negotiated a contract, stats and age explain 68% (repeated 5-fold cross-validation).
- **Minutes, points and rebounds are largely interchangeable.** Dropping any one of these groups costs at most 2.3 percentage points. Age explains nothing alone, but costs the most when removed.
- **Rookie salary says little about the next contract; performance says a lot.** Rank correlation with the next salary is 0.15 for rookie pay, 0.87 for the model and 0.88 for points per game alone.

These are associations, not causal effects. The [interactive page](https://arthurgoon.github.io/salarios-nba/) (in Portuguese) turns each salary into a shot: the hoop marks what the model suggests, the ball lands on the actual salary.

</details>
