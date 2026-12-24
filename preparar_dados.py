"""Junta as fontes públicas em uma linha por jogador: dados/jogadores.csv.

    python preparar_dados.py

A junção é feita pelo nome sem acento, pontuação ou sufixo (Jr., III), porque cada fonte escreve de um jeito.
"""

import re
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd

DADOS = Path(__file__).resolve().parent / "dados"
FONTES = DADOS / "fontes"

# Mínimo da liga em 2022-23 para um estreante com contrato de temporada inteira. O contrato de duas vias,
# dividido com a liga de desenvolvimento, paga metade disso (US$ 508.891).
MINIMO = 1_017_781
# Até 6 temporadas de liga, o contrato máximo começa em 25% do teto do time, ou 30% para quem ganha prêmios.
# Com o teto de US$ 123,655 milhões, 30% são US$ 37.096.500, o que Luka Dončić e Trae Young recebem.
MAXIMO_JOVEM = 37_096_500
ESTATISTICAS = ["GP", "MP", "PTS", "USG%", "FG%", "3P%", "FT%", "AST", "TOV", "TRB", "STL", "BLK", "BPM", "VORP"]
APELIDOS = {"kj martin": "kenyon martin", "sviatoslav mykhailiuk": "svi mykhailiuk", "nate williams": "jeenathan williams"}
# A ESPN repete para ele o valor de um contrato antigo; em 2022-23 ele só assinou com o Utah no fim de março.
SEM_SALARIO_CONFIAVEL = ["luka samanic"]
# A escala de quatro temporadas começa quando o novato assina. Estes foram escolhidos em um ano e assinaram em outro:
# Okeke se recuperava de uma lesão e Bolmaro seguiu na Espanha.
ASSINOU_DEPOIS = {"chuma okeke": 2020, "leandro bolmaro": 2021}
NOVATO, INICIO, MERCADO = "Escala de novato", "Início de carreira", "Já negociou"


def chave(nome):
    n = unicodedata.normalize("NFKD", nome).encode("ascii", "ignore").decode().lower()
    n = n.replace(".", "").replace("'", "").replace("-", " ")
    n = re.sub(r"\s+(jr|sr|ii|iii|iv)$", "", n.strip())
    n = re.sub(r"^(\w) (\w) ", r"\1\2 ", n)
    return APELIDOS.get(n, n)


def ler(nome, coluna):
    d = pd.read_csv(FONTES / nome)
    d["chave"] = d[coluna].map(chave)
    return d


def salarios_espn(temporada):
    d = ler("espn_salarios.csv", "jogador")
    return d[d["temporada"] == temporada].drop_duplicates("chave").set_index("chave")["salario"]


def acima_da_escala(d):
    """Novatos que recebem mais do que dois ou mais novatos do mesmo ano escolhidos antes deles.

    Na escala, quem é escolhido depois recebe menos. Quem foge disso soma outro pagamento, em geral uma rescisão.
    """
    n = d[(d["fase"] == NOVATO) & (d["salario"] >= MINIMO)]
    passou = [((n["ano_contrato"] == ano) & (n["escolha"] < escolha) & (n["salario"] < salario)).sum()
              for ano, escolha, salario in zip(n["ano_contrato"], n["escolha"], n["salario"], strict=True)]
    return d.index.isin(n.index[np.array(passou) >= 2])


def preparar():
    d = ler("estatisticas_2022_23.csv", "Player Name")
    d["hoopshype"] = d["chave"].map(ler("hoopshype_2022_23.csv", "Player Name").set_index("chave")["Salary"])
    d["espn"] = d["chave"].map(salarios_espn("2022-23"))
    d.loc[d["chave"].isin(SEM_SALARIO_CONFIAVEL), "espn"] = np.nan
    d["salario"] = d["hoopshype"].fillna(d["espn"])
    d["fonte_salario"] = np.where(d["hoopshype"].notna(), "HoopsHype", np.where(d["espn"].notna(), "ESPN", ""))

    # O HoopsHype soma o que um time anterior ainda paga (rescisão). A ESPN traz só o contrato atual.
    # Uma diferença grande entre as duas marca esses casos. Tyus Jones é erro de digitação na ESPN.
    d["rescisao"] = ((d["hoopshype"] - d["espn"] > 1.1e6) & (d["hoopshype"] > 1.5 * d["espn"])
                     & (d["chave"] != "tyus jones"))

    # Rodada 0 é quem se inscreveu no draft e não foi escolhido. O contrato de novato dura até 4 temporadas,
    # então em 2022-23 ele só vale para os drafts de 2019 em diante.
    draft = ler("draft_2016_2022.csv", "jogador").set_index("chave")
    for coluna in ("ano", "rodada", "escolha"):
        d[coluna] = d["chave"].map(draft[coluna])
    recente = d["ano"] >= 2019
    d["fase"] = np.select([recente & (d["rodada"] == 1), recente], [NOVATO, INICIO], MERCADO)
    d["ano_contrato"] = d["chave"].map(ASSINOU_DEPOIS).fillna(d["ano"]).where(d["fase"] == NOVATO)
    # A comparação entre as fontes não alcança quem falta na ESPN. Entre os novatos, a própria escala mostra a diferença.
    d["rescisao"] |= acima_da_escala(d)
    d["posicao"] = d["Position"].str.split("-").str[0]
    d["contrato_inteiro"] = d["salario"] >= MINIMO

    d = d.rename(columns={"Player Name": "jogador", "Team": "times", "Age": "idade", "ano": "ano_draft"})
    colunas = ["jogador", "times", "posicao", "idade", "fase", "ano_draft", "ano_contrato", "rodada", "escolha", "salario",
               "fonte_salario", "rescisao", "contrato_inteiro", *ESTATISTICAS]
    inteiros = {c: "Int64" for c in ("ano_draft", "ano_contrato", "rodada", "escolha", "salario")}
    return d.sort_values(["salario", "jogador"], ascending=[False, True])[colunas].astype(inteiros)


if __name__ == "__main__":
    base = preparar()
    base.to_csv(DADOS / "jogadores.csv", index=False)
    print(len(base), "jogadores,", int(base["contrato_inteiro"].sum()), "com contrato de temporada inteira")
    print(base[base["contrato_inteiro"]].groupby(["fase", "fonte_salario"]).size().to_string())
