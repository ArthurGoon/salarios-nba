# O que explica o salário de um jogador da NBA?

Previsão e interpretação dos salários de 467 jogadores na temporada 2022-23, com regressão linear, Ridge, Lasso, Random Forest e gradient boosting.

![Importância das variáveis para prever o salário](docs/o_que_explica_o_salario.png)

**Resultado principal.** Tempo em quadra e idade pesam muito mais do que pontos por jogo. Os modelos simples empatam com os complexos: no teste, o Ridge explica 59% da variação do salário (em log), contra 56% do gradient boosting e 55% do Random Forest.

**Métodos:** validação cruzada, regularização, permutation importance, dependência parcial e SHAP. **Ferramentas:** Python (pandas, scikit-learn, SHAP).

Trabalho da disciplina de Mineração de Dados, UFSCar, 2026.

<details>
<summary>English summary</summary>

What explains an NBA player's salary? 467 players, 2022-23 season. Minutes played and age matter far more than points per game, and simple models match complex ones: on the test set, Ridge explains 59% of the variation in log salary, versus 56% for gradient boosting and 55% for Random Forest. Interpretation with permutation importance, partial dependence and SHAP.

</details>

### Estrutura do repositório

```
├── Regressão/             # Dataset, script único e resultados
└── README.md
```

---

## Regressão: como reproduzir

```bash
cd Regressão
pip install -r requirements.txt
python3 run_regressao_nba_completo.py
```

**Entrada:** `dataset/nba_2022-23_all_stats_with_salary.csv` (467 jogadores)

**Saídas geradas:**

| Pasta | Conteúdo |
|-------|----------|
| `1_EDA/` | Gráficos exploratórios + estatísticas descritivas |
| `2_PREPROCESSAMENTO/` | Treino/teste + preprocessador |
| `3_MODELAGEM/` | Modelos `.pkl`, métricas, gráficos comparativos |
| `4_INTERPRETABILIDADE/` | Coeficientes, permutation, PDP, SHAP |

**Documentação completa:** [`Regressão/REGRESSAO_NBA.md`](Regressão/REGRESSAO_NBA.md)

**Dependências:** `Regressão/requirements.txt`
