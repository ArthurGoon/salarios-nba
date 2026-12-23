import json

import numpy as np
import pytest

import gerar_painel
from analise import GRUPOS, RAIZ, carregar, prever_fora, previsoes, ridge
from preparar_dados import MERCADO, MINIMO

PAINEL = json.loads((RAIZ / "docs" / "dados.json").read_text(encoding="utf-8"))
JOGADORES = [dict(zip(PAINEL["colunas"], j, strict=True)) for j in PAINEL["jogadores"]]


@pytest.fixture(scope="module")
def modelo():
    d = carregar()
    return d, *previsoes(d)


def test_painel_mostra_o_que_o_modelo_calcula(modelo):
    d, prev, _ = modelo
    assert [j["nome"] for j in JOGADORES] == d["jogador"].tolist()
    assert [j["salario"] for j in JOGADORES] == d["salario"].astype(int).tolist()
    for coluna in ("sugerido", "menor", "maior"):
        np.testing.assert_allclose([j[coluna] for j in JOGADORES], prev[coluna], rtol=0.005)


def test_curva_da_idade_repete_o_modelo(modelo):
    """O painel soma o efeito da idade na escala log. Tem que dar o mesmo que mudar a idade no modelo."""
    d, _, final = modelo
    efeito = {int(k): v for k, v in PAINEL["idade"].items()}
    jovens = d[d["fase"] != MERCADO]
    logs = np.array([j["log"] for j in JOGADORES])[jovens.index]
    for anos in (19, 25, 31, 42):
        painel = logs + efeito[anos] - np.array([efeito[i] for i in jovens["idade"]])
        np.testing.assert_allclose(painel, final.predict(jovens.assign(idade=anos)), atol=0.005)


def test_nenhum_valor_impossivel():
    for j in JOGADORES:
        assert MINIMO - 1 <= j["menor"] <= j["sugerido"] <= j["maior"] <= j["teto"] + 1, j["nome"]
        assert j["seguinte"] is None or j["seguinte"] >= MINIMO
        assert all(0 <= t < 30 for t in j["times"])


def test_a_faixa_cobre_oito_em_cada_dez():
    mercado = [j for j in JOGADORES if j["fase"] == MERCADO]
    assert 0.77 <= np.mean([j["menor"] <= j["salario"] <= j["maior"] for j in mercado]) <= 0.85


def test_o_salario_do_proprio_jogador_nao_entra_na_previsao_dele():
    m = carregar().query("fase == @MERCADO").reset_index(drop=True)
    y = np.log(m["salario"])
    trocado = y.copy()
    trocado[10] += 3
    antes, depois = prever_fora(ridge(), m, y), prever_fora(ridge(), m, trocado)
    assert abs(antes[10] - depois[10]) < 1e-9 and not np.allclose(antes, depois)
    assert "salario" not in {c for colunas in GRUPOS.values() for c in colunas}


def test_painel_atualizado():
    novo = gerar_painel.montar()
    assert novo["times"] == PAINEL["times"] and novo["fora"] == PAINEL["fora"] and novo["colunas"] == PAINEL["colunas"]
