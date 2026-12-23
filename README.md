# O que explica o salário de um jogador da NBA?

Análise dos salários de 429 jogadores na temporada 2022-23, com modelos lineares, Random Forest e gradient boosting.

![Tempo em quadra e idade pesam mais que os pontos](figuras/importancia.png)

**Resultado principal.** Tempo em quadra e idade pesam muito mais do que pontos, assistências ou defesa. Com o mesmo desempenho, o modelo prevê US$ 6,8 milhões para um jogador de 30 anos e US$ 4,0 milhões para um de 24.

**Um modelo simples basta.** O Ridge explica 65% da variação do salário (em log) e o gradient boosting, 66%. A diferença some dentro da variação entre as divisões da validação.

**Por que a idade pesa tanto.** Uma explicação provável é a regra da liga: o contrato de novato tem valor limitado, e o salário máximo permitido sobe com os anos de experiência. O jovem que joga muito ainda recebe pelo primeiro contrato.

![Salário previsto por idade](figuras/idade.png)

## Comparação dos modelos

| Modelo | R² (log do salário) | Erro mediano |
|---|---:|---:|
| Média (referência) | -0,01 | 76% |
| Regressão linear | 0,64 | 44% |
| Ridge | 0,65 | 43% |
| Lasso | 0,65 | 43% |
| Random Forest | 0,66 | 40% |
| Gradient boosting | 0,66 | 42% |

Média de 10 divisões (validação cruzada de 5 partes, repetida com 2 sorteios), as mesmas para todos os modelos. O desvio do R² entre divisões fica entre 0,07 e 0,09. Os hiperparâmetros são escolhidos só com o treino de cada divisão.

## Como foi feito

- **População.** Ficam de fora os 38 jogadores com salário abaixo de US$ 500 mil, que têm contratos de poucos dias ou divididos com a liga de desenvolvimento.
- **Importância por grupo.** Variáveis parecidas, como pontos e uso ofensivo, são embaralhadas juntas. Separadas, uma cobriria a outra e as duas pareceriam pouco importantes.
- **Medida fora do treino.** A importância é a queda do R² em jogadores que o modelo não viu.

## Limites

- O salário foi assinado antes da temporada, e as estatísticas são da própria temporada. São associações, não o efeito de jogar mais sobre o contrato.
- Faltam informações de mercado, como posição no draft, prêmios e histórico de lesões.
- O erro típico, de 40% ou mais, é alto demais para estimar o salário de um jogador específico.

## Rodar

```bash
pip install -r requirements.txt
python analise.py   # alguns minutos
```

As tabelas vão para `resultados/` e as figuras para `figuras/`. Os dados vêm do conjunto [NBA Player Salaries (2022-23 Season)](https://www.kaggle.com/datasets/jamiewelsh2/nba-player-salaries-2022-23-season), do Kaggle, que junta estatísticas do Basketball Reference e salários do HoopsHype.

Projeto da disciplina de Mineração de Dados, UFSCar, 2026.

<details>
<summary>English summary</summary>

What explains an NBA player's salary? 429 players, 2022-23 season. Playing time and age matter far more than points, assists or defense. For the same performance, the model predicts US$ 6.8 million at age 30 and US$ 4.0 million at age 24. A simple Ridge regression explains 65% of the variation in log salary, versus 66% for gradient boosting, under repeated 5-fold cross-validation. Importance is measured by permuting groups of related variables on held-out players.

</details>
