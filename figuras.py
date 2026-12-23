"""Figuras do README, feitas com as tabelas de resultados/. Rodar depois de analise.py."""

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

from analise import FIGURAS, RESULTADOS, carregar
from preparar_dados import MERCADO, NOVATO

LARANJA, VERDE, CINZA, TINTA, LEVE = "#d9622b", "#0f8f84", "#c9ccc5", "#1f2421", "#5d645f"
plt.rcParams.update({"font.size": 13, "text.color": TINTA, "axes.labelcolor": TINTA, "xtick.color": TINTA,
                     "ytick.color": TINTA, "axes.spines.top": False, "axes.spines.right": False,
                     "axes.spines.left": False, "axes.axisbelow": True, "xtick.major.size": 0, "ytick.major.size": 0})


def numero(v, casas=2):
    return f"{v:.{casas}f}".replace(".", ",")


def eixo_dolar(eixo, marcas):
    eixo.set_ticks(marcas, [f"{m}" for m in marcas])


def salvar(fig, nome, titulo, legenda):
    fig.text(0.01, 1.06, titulo, fontsize=18, fontweight="bold", va="bottom")
    fig.text(0.01, 1.045, legenda, fontsize=13, color=LEVE, va="top")
    fig.savefig(FIGURAS / nome, dpi=150, bbox_inches="tight", facecolor="white", pad_inches=0.2)
    plt.close(fig)


def duas_regras(d):
    fig, (a, b) = plt.subplots(1, 2, figsize=(12, 5), sharey=True)
    n, m = d[d["fase"] == NOVATO], d[d["fase"] == MERCADO]
    for ax, x, cor in ((a, n["escolha"], LARANJA), (b, m["PTS"], VERDE)):
        q = n if ax is a else m
        ax.scatter(x, q["salario"] / 1e6, s=38, color=cor, alpha=0.75, linewidths=0.8, edgecolors="white")
        ax.set_yscale("log")
        ax.minorticks_off()
        ax.grid(axis="y", color="#e6e8e2")
    eixo_dolar(a.yaxis, [1, 2, 5, 10, 20, 50])
    a.set_xticks([1, 10, 20, 30])
    a.set_ylabel("Salário (US$ milhões, escala log)")
    a.set_xlabel("Ordem de escolha no draft")
    b.set_xlabel("Pontos por jogo")
    a.set_title(f"{len(n)} novatos da 1ª rodada", loc="left", fontsize=14)
    b.set_title(f"{len(m)} jogadores que já negociaram", loc="left", fontsize=14)
    fig.tight_layout(w_pad=3)
    salvar(fig, "duas_regras.png", "Novato recebe pela ordem do draft. Depois, o jogo passa a contar",
           "Cada ponto é um jogador na temporada 2022-23. A linha de cima dos novatos é a turma de 2019, no quarto ano")


def grupos():
    g = pd.read_csv(RESULTADOS / "grupos.csv").sort_values("r2_sozinho")
    fig, (a, b) = plt.subplots(1, 2, figsize=(12, 4.6), sharey=True)
    for ax, coluna, titulo in ((a, "r2_sozinho", "Quanto explica sozinho (R²)"),
                               (b, "perda_sem_ele", "Quanto se perde ao retirar (R²)")):
        valores = g[coluna].clip(lower=0)
        ax.barh(g["grupo"], valores, color=[LARANJA if x == "Idade" else VERDE for x in g["grupo"]], height=0.58)
        for i, v in enumerate(g[coluna]):
            ax.text(max(v, 0) + 0.012, i, numero(v) if v >= 0.005 else "0", va="center")
        ax.set_xlim(0, 0.72)
        ax.set_xticks([])
        ax.spines["bottom"].set_visible(False)
        ax.set_title(titulo, loc="left", fontsize=14)
    fig.tight_layout(w_pad=3)
    salvar(fig, "grupos.png", "Minutos, pontos e rebotes contam quase a mesma história",
           "Jogadores que já negociaram. R² vai de 0 (não explica nada) a 1 (explica tudo), medido fora do treino")


def seguinte():
    t = pd.read_csv(RESULTADOS / "contrato_seguinte.csv").dropna(subset=["seguinte"])
    fig, (a, b) = plt.subplots(1, 2, figsize=(12, 5.2), sharey=True)
    # Deslocamento de cada nome nos dois gráficos, para não cobrir pontos.
    nomes = {"Tyrese Haliburton": {"salario": (0, 11, "center"), "sugerido": (-11, -4, "right")},
             "James Wiseman": {"salario": (10, -4, "left"), "sugerido": (0, -21, "center")}}
    for ax, coluna, titulo, cor in ((a, "salario", "Salário de novato em 2022-23", CINZA),
                                    (b, "sugerido", "Salário que o modelo sugeriu em 2022-23", VERDE)):
        ax.plot([1, 50], [1, 50], color=LEVE, lw=1.2)
        ax.scatter(t[coluna] / 1e6, t["seguinte"] / 1e6, s=52, color=cor, linewidths=0.8, edgecolors="white")
        for nome, posicoes in nomes.items():
            j = t.set_index("jogador").loc[nome]
            dx, dy, lado = posicoes[coluna]
            ax.annotate(nome, (j[coluna] / 1e6, j["seguinte"] / 1e6), xytext=(dx, dy), textcoords="offset points", ha=lado)
        ax.set_xscale("log")
        ax.set_yscale("log")
        ax.minorticks_off()
        eixo_dolar(ax.xaxis, [1, 2, 5, 10, 20, 40])
        ax.set_xlim(1.4, 48)
        ax.set_ylim(1.2, 55)
        ax.grid(color="#e6e8e2")
        ax.set_xlabel("US$ milhões, escala log")
        ax.set_title(titulo, loc="left", fontsize=14)
    eixo_dolar(a.yaxis, [2, 5, 10, 20, 40])
    a.set_ylabel("Salário depois da escala (US$ mi de 2022-23)")
    fig.tight_layout(w_pad=3)
    salvar(fig, "contrato_seguinte.png", "O salário de novato diz pouco sobre o contrato seguinte. O desempenho diz muito",
           f"{len(t)} jogadores escolhidos na 1ª rodada de 2019 e 2020. Linha: valores iguais nos dois eixos")


if __name__ == "__main__":
    FIGURAS.mkdir(exist_ok=True)
    duas_regras(carregar())
    grupos()
    seguinte()
