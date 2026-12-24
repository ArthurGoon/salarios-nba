"""Gera docs/dados.json, lido pelo painel. Roda em poucos segundos.

    python gerar_painel.py
"""

import json

import numpy as np
import pandas as pd

from analise import RAIZ, carregar, contrato_seguinte, previsoes, tetos
from preparar_dados import MERCADO, MINIMO

TIMES = {
    "ATL": "Atlanta Hawks", "BOS": "Boston Celtics", "BRK": "Brooklyn Nets", "CHI": "Chicago Bulls",
    "CHO": "Charlotte Hornets", "CLE": "Cleveland Cavaliers", "DAL": "Dallas Mavericks", "DEN": "Denver Nuggets",
    "DET": "Detroit Pistons", "GSW": "Golden State Warriors", "HOU": "Houston Rockets", "IND": "Indiana Pacers",
    "LAC": "Los Angeles Clippers", "LAL": "Los Angeles Lakers", "MEM": "Memphis Grizzlies", "MIA": "Miami Heat",
    "MIL": "Milwaukee Bucks", "MIN": "Minnesota Timberwolves", "NOP": "New Orleans Pelicans", "NYK": "New York Knicks",
    "OKC": "Oklahoma City Thunder", "ORL": "Orlando Magic", "PHI": "Philadelphia 76ers", "PHO": "Phoenix Suns",
    "POR": "Portland Trail Blazers", "SAC": "Sacramento Kings", "SAS": "San Antonio Spurs", "TOR": "Toronto Raptors",
    "UTA": "Utah Jazz", "WAS": "Washington Wizards",
}
COLUNAS = ["nome", "times", "posicao", "idade", "fase", "salario", "sugerido", "menor", "maior", "log", "teto", "rescisao",
           "draft", "contrato", "escolha", "jogos", "minutos", "pontos", "rebotes", "assistencias", "seguinte"]


def curva(final, d):
    """Efeito da idade no modelo final, em log, relativo aos 28 anos. É o mesmo para todos os jogadores."""
    um = d.iloc[[0]]
    log = {i: float(final.predict(um.assign(idade=i))[0]) for i in range(19, 43)}
    return {i: round(v - log[28], 4) for i, v in log.items()}


def montar():
    d = carregar()
    prev, final = previsoes(d)
    seguinte = contrato_seguinte(d, prev)["seguinte"]
    codigos, teto = list(TIMES), tetos(d)
    jogadores = []
    for i, j in d.iterrows():
        novo = j["fase"] != MERCADO
        jogadores.append([
            j["jogador"], [codigos.index(t) for t in j["times"].split("/")], j["posicao"], j["idade"], j["fase"],
            int(j["salario"]), *(int(round(prev.loc[i, c])) for c in ("sugerido", "menor", "maior")),
            round(prev.loc[i, "log_sugerido"], 4), int(teto[i]), int(j["rescisao"]),
            int(j["ano_draft"]) if j["ano_draft"] > 0 else None,
            int(j["ano_contrato"]) if j["ano_contrato"] > 0 else None, int(j["escolha"]) if novo else None,
            j["GP"], j["MP"], j["PTS"], j["TRB"], j["AST"],
            int(round(seguinte[i])) if i in seguinte.index and np.isfinite(seguinte[i]) else None])
    todos = pd.read_csv(RAIZ / "dados" / "jogadores.csv")
    fora = todos.loc[~todos["contrato_inteiro"], "jogador"].tolist()
    return {"minimo": MINIMO, "times": list(TIMES.values()), "idade": curva(final, d),
            "colunas": COLUNAS, "jogadores": jogadores, "fora": fora}


if __name__ == "__main__":
    saida = RAIZ / "docs" / "dados.json"
    saida.parent.mkdir(exist_ok=True)
    saida.write_text(json.dumps(montar(), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(saida.stat().st_size // 1024, "KB em", saida.relative_to(RAIZ))
