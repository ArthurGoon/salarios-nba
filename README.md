# O que explica o salário de um jogador da NBA?

Predição e interpretação dos salários da temporada 2022-23 (467 jogadores), comparando regressão linear, Ridge, Lasso, Random Forest e gradient boosting, com permutation importance e SHAP. Trabalho da disciplina de Mineração de Dados, UFSCar, 2026.

**Resultado.** Os modelos simples empatam com os complexos: no teste, o Ridge tem R² de 0,59 (em log), contra 0,55 do Random Forest e 0,56 do gradient boosting.

### Estrutura do repositório

```
├── Regressão/             # Dataset, script único e resultados
└── README.md
```

---

## Regressão — como reproduzir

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
