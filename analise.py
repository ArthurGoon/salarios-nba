"""O que explica o salário de um jogador da NBA? Temporada 2022-23.

    python analise.py

Lê dados/nba_2022_23.csv e grava as tabelas em resultados/ e as figuras em figuras/.
"""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LassoCV, LinearRegression, RidgeCV
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import GridSearchCV, RepeatedKFold
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import OneHotEncoder, PolynomialFeatures, StandardScaler

RAIZ = Path(__file__).resolve().parent
RESULTADOS, FIGURAS = RAIZ / "resultados", RAIZ / "figuras"
SEMENTE = 42
PISO = 500_000  # abaixo disso são contratos de 10 dias ou divididos com a liga de desenvolvimento

# Na base, pontos, rebotes, assistências e minutos já vêm em média por jogo.
GRUPOS = {
    "Tempo em quadra": ["MP", "GP"],
    "Idade": ["Age"],
    "Ataque (pontos, uso e aproveitamento)": ["PTS", "USG%", "FG%", "3P%", "FT%"],
    "Assistências e perdas de bola": ["AST", "TOV"],
    "Defesa e rebotes": ["TRB", "STL", "BLK"],
    "Impacto no placar (BPM e VORP)": ["BPM", "VORP"],
    "Posição": ["posicao"],
}
NUMERICAS = [v for vs in GRUPOS.values() for v in vs if v not in ("Age", "posicao")]


def carregar():
    d = pd.read_csv(RAIZ / "dados" / "nba_2022_23.csv")
    d["posicao"] = d["Position"].str.split("-").str[0]
    d = d[d["Salary"] >= PISO].reset_index(drop=True)
    return d, d[[v for vs in GRUPOS.values() for v in vs]], np.log(d["Salary"])


def preparo():
    """Imputação e escala são ajustadas só no treino de cada divisão. A idade entra com termo quadrático."""
    return ColumnTransformer([
        ("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), NUMERICAS),
        ("idade", make_pipeline(StandardScaler(), PolynomialFeatures(2, include_bias=False)), ["Age"]),
        ("pos", OneHotEncoder(drop="first", sparse_output=False), ["posicao"]),
    ])


def modelos():
    arvores = {"min_samples_leaf": [2, 5, 10]}
    boosting = {"max_leaf_nodes": [3, 6, 12]}
    finais = {
        "Média (referência)": DummyRegressor(),
        "Regressão linear": LinearRegression(),
        "Ridge": RidgeCV(alphas=np.logspace(-2, 3, 20)),
        "Lasso": LassoCV(cv=5, random_state=SEMENTE, max_iter=20_000),
        "Random Forest": GridSearchCV(
            RandomForestRegressor(200, max_features=0.4, random_state=SEMENTE), arvores, cv=3, scoring="r2"),
        "Gradient boosting": GridSearchCV(
            HistGradientBoostingRegressor(learning_rate=0.05, max_iter=120, random_state=SEMENTE),
            boosting, cv=3, scoring="r2"),
    }
    return {nome: Pipeline([("preparo", preparo()), ("modelo", m)]) for nome, m in finais.items()}


def permutar(modelo, X, y, colunas, sorteio, vezes=10):
    """Queda do R² quando as colunas do grupo são embaralhadas juntas, em dados fora do treino."""
    base = r2_score(y, modelo.predict(X))
    quedas = []
    for _ in range(vezes):
        E = X.copy()
        E[colunas] = X[colunas].to_numpy()[sorteio.permutation(len(X))]
        quedas.append(base - r2_score(y, modelo.predict(E)))
    return np.mean(quedas)


def avaliar(X, y, salario):
    """Validação cruzada de 5 partes, repetida com 2 sorteios. Todos os modelos veem as mesmas divisões."""
    linhas, quedas = [], []
    sorteio = np.random.default_rng(SEMENTE)
    divisoes = RepeatedKFold(n_splits=5, n_repeats=2, random_state=SEMENTE)
    for i, (tr, te) in enumerate(divisoes.split(X)):
        for nome, m in modelos().items():
            m.fit(X.iloc[tr], y.iloc[tr])
            p = m.predict(X.iloc[te])
            linhas.append({
                "modelo": nome, "divisao": i, "r2": r2_score(y.iloc[te], p),
                "erro_mediano_pct": 100 * np.median(np.abs(np.exp(p) / salario.iloc[te] - 1)),
                "mae_usd": mean_absolute_error(salario.iloc[te], np.exp(p)),
            })
            if nome in ("Ridge", "Gradient boosting"):
                for grupo, cols in GRUPOS.items():
                    quedas.append({"modelo": nome, "divisao": i, "grupo": grupo,
                                   "queda_r2": permutar(m, X.iloc[te], y.iloc[te], cols, sorteio)})
        print(f"divisão {i + 1} de 10", flush=True)
    return pd.DataFrame(linhas), pd.DataFrame(quedas)


def curva_idade(X, y):
    """Salário previsto pelo Ridge para cada idade, com o restante do jogador mantido como está."""
    m = modelos()["Ridge"].fit(X, y)
    idades = np.arange(20, 36)
    return pd.DataFrame({"idade": idades, "salario": [
        float(np.exp(m.predict(X.assign(Age=i)).mean())) for i in idades]})


def estilo(ax):
    ax.spines[["top", "right", "left"]].set_visible(False)
    ax.tick_params(length=0, labelsize=12)
    ax.set_axisbelow(True)


def figuras(importancia, idade, d):
    verde, cinza, tinta = "#0f766e", "#b8b5ad", "#262522"
    plt.rcParams.update({"font.size": 12, "text.color": tinta, "axes.labelcolor": tinta,
                         "xtick.color": tinta, "ytick.color": tinta})

    q = importancia["Gradient boosting"].sort_values()
    fig, ax = plt.subplots(figsize=(10, 4.6))
    ax.barh(q.index, q.clip(lower=0), color=[verde if v >= q.iloc[-2] else cinza for v in q], height=0.62)
    for i, v in enumerate(q):
        ax.text(max(v, 0) + 0.006, i, f"{max(v, 0):.2f}".replace(".", ","), va="center")
    ax.set_xticks([])
    fig.text(0.01, 1.03, "Tempo em quadra e idade pesam mais que os pontos", fontsize=16, fontweight="bold")
    fig.text(0.01, 0.965, "Perda de R² quando cada informação é embaralhada, em jogadores fora do treino "
             "(gradient boosting)", fontsize=11.5, color="#5f5d57")
    estilo(ax)
    ax.spines["bottom"].set_visible(False)
    fig.tight_layout(rect=[0, 0, 1, 0.96])
    fig.savefig(FIGURAS / "importancia.png", dpi=170, bbox_inches="tight", facecolor="white")
    plt.close(fig)

    fig, ax = plt.subplots(figsize=(10, 4.8))
    ax.scatter(d["Age"] + np.random.default_rng(1).uniform(-.25, .25, len(d)), d["Salary"] / 1e6,
               s=22, color=cinza, alpha=.8, linewidths=0)
    ax.plot(idade["idade"], idade["salario"] / 1e6, color=verde, lw=3)
    for ano in (24, 30):
        valor = float(idade.loc[idade["idade"] == ano, "salario"].iloc[0]) / 1e6
        ax.plot(ano, valor, "o", color=verde, ms=9, mec="white", mew=2)
        ax.annotate(f"{ano} anos: US$ {valor:.1f} mi".replace(".", ","), (ano, valor), xytext=(-8, 12),
                    textcoords="offset points", ha="right", fontweight="bold",
                    bbox={"facecolor": "white", "edgecolor": "none", "alpha": .85, "pad": 2})
    ax.set_yscale("log")
    ax.set_yticks([1, 2, 5, 10, 20, 50], ["1", "2", "5", "10", "20", "50"])
    ax.minorticks_off()
    ax.set_ylabel("Salário (US$ milhões, escala log)")
    ax.set_xlabel("Idade")
    ax.grid(axis="y", color="#e8e6e0")
    fig.text(0.01, 1.03, "Com o mesmo desempenho, o mais velho ganha mais", fontsize=16, fontweight="bold")
    fig.text(0.01, 0.965, "Linha: salário previsto mudando só a idade (Ridge). Pontos: os 429 jogadores",
             fontsize=11.5, color="#5f5d57")
    estilo(ax)
    fig.tight_layout(rect=[0, 0, 1, 0.96])
    fig.savefig(FIGURAS / "idade.png", dpi=170, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def main():
    RESULTADOS.mkdir(exist_ok=True)
    FIGURAS.mkdir(exist_ok=True)
    d, X, y = carregar()
    print(len(d), "jogadores")
    metricas, quedas = avaliar(X, y, d["Salary"])
    ordem = list(modelos())
    tabela = metricas.groupby("modelo").agg(
        r2=("r2", "mean"), r2_desvio=("r2", "std"),
        erro_mediano_pct=("erro_mediano_pct", "mean"), mae_usd=("mae_usd", "mean")).loc[ordem]
    par = metricas.pivot(index="divisao", columns="modelo", values="r2")
    tabela["divisoes_em_que_o_ridge_vence"] = [int((par["Ridge"] > par[m]).sum()) for m in ordem]
    importancia = quedas.groupby(["grupo", "modelo"])["queda_r2"].mean().unstack()
    idade = curva_idade(X, y)
    tabela.round(4).to_csv(RESULTADOS / "modelos.csv")
    importancia.sort_values("Gradient boosting", ascending=False).round(4).to_csv(RESULTADOS / "importancia.csv")
    idade.round(0).to_csv(RESULTADOS / "idade.csv", index=False)
    figuras(importancia, idade, d)
    print(tabela.round(3).to_string())
    print(importancia.sort_values("Gradient boosting", ascending=False).round(3).to_string())
    print(idade.round(0).to_string(index=False))


if __name__ == "__main__":
    main()
