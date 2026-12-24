import numpy as np
import pandas as pd

import preparar_dados as prep
from analise import RAIZ, carregar

BASE = pd.read_csv(RAIZ / "dados" / "jogadores.csv")


def test_base_sai_das_fontes():
    nova = prep.preparar().reset_index(drop=True)
    pd.testing.assert_frame_equal(nova[["jogador", "salario", "fase"]].astype({"salario": float}),
                                  BASE[["jogador", "salario", "fase"]], check_dtype=False)


def test_um_jogador_por_linha_com_acento():
    assert len(BASE) == 539 and BASE["jogador"].is_unique
    for nome in ("Nikola Jokić", "Luka Dončić", "Kristaps Porziņģis", "Jaren Jackson Jr.", "Alperen Şengün"):
        assert BASE.loc[BASE["jogador"] == nome, "salario"].notna().all(), nome


def test_nome_escrito_de_outro_jeito_casa():
    assert prep.chave("P.J. Washington") == prep.chave("P. J. Washington")
    assert prep.chave("Luka Dončić") == prep.chave("Luka Doncic")
    assert prep.chave("Jaren Jackson Jr.") == prep.chave("Jaren Jackson")


def test_unidades_por_jogo():
    d = pd.read_csv(RAIZ / "dados" / "fontes" / "estatisticas_2022_23.csv")
    assert (d["PTS"] - (2 * d["2P"] + 3 * d["3P"] + d["FT"])).abs().max() < 0.4
    assert ((d["Total Minutes"] / d["GP"]) - d["MP"]).abs().max() < 0.06
    assert d["MP"].max() < 48 and d["GP"].max() <= 82 + 1  # quem troca de time pode passar de 82 jogos


def test_populacao():
    d = carregar()
    assert (d["salario"] >= prep.MINIMO).all()
    assert (d.loc[d["ano_draft"] >= 2016, "salario"] <= prep.MAXIMO_JOVEM).all()
    novatos = d[d["fase"] == prep.NOVATO]
    assert novatos["ano_draft"].between(2019, 2022).all() and (novatos["rodada"] == 1).all()
    assert not np.isin(d.loc[d["fase"] == prep.MERCADO, "ano_draft"].dropna(), range(2019, 2023)).any()


def test_escala_de_novato_segue_a_ordem_do_draft():
    """Sem rescisão, quem é escolhido depois recebe menos em cada turma, contada pelo ano da assinatura."""
    d = carregar()
    n = d[d["fase"] == prep.NOVATO].set_index("jogador")
    assert n.index[n["rescisao"]].tolist() == ["Goga Bitadze", "Ty Jerome"]
    assert n.loc["Chuma Okeke", "ano_contrato"] == 2020 and n.loc["Leandro Bolmaro", "ano_contrato"] == 2021
    # Bolmaro abriu mão de parte do salário para sair do Utah em fevereiro.
    regulares = n[~n["rescisao"]].drop("Leandro Bolmaro").sort_values("escolha")
    for ano, turma in regulares.groupby("ano_contrato"):
        # Okeke e Isaiah Stewart são a 16ª escolha de drafts seguidos e recebem o mesmo.
        turma = turma.drop_duplicates(["escolha", "salario"])
        assert (turma["salario"].diff().dropna() < 0).all(), ano
