"""Confere os números escritos na página e as contas feitas no navegador (docs/js/calculos.js)."""

import json
import re
import shutil
import subprocess

import pandas as pd
import pytest

from analise import RAIZ, RESULTADOS
from preparar_dados import MERCADO, NOVATO

DOCS = RAIZ / "docs"
PAGINA = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", (DOCS / "index.html").read_text(encoding="utf-8").split("<body>")[1]))
R = json.loads((RESULTADOS / "resumo.json").read_text(encoding="utf-8"))
DADOS = json.loads((DOCS / "dados.json").read_text(encoding="utf-8"))
JOGADORES = [dict(zip(DADOS["colunas"], j, strict=True)) for j in DADOS["jogadores"]]


def virgula(v):
    return f"{v:.2f}".replace(".", ",")


def test_numeros_escritos_na_pagina():
    m, n = R["mercado"], R["novatos"]
    novatos = [j for j in JOGADORES if j["fase"] == NOVATO]
    assert round(10 * sum(j["salario"] < j["sugerido"] for j in novatos) / len(novatos)) == 8
    esperado = [
        "oito em cada dez recebem menos",
        f"{100 * n['r2_draft']:.0f}%do salário dos {n['jogadores']} novatos",
        f"{100 * m['r2']:.0f}%do salário dos {R['por_fase'][MERCADO]} que já negociaram",
        f"{m['erro_mediano_pct']:.0f}%é o erro típico"]
    assert not [e for e in esperado if e not in PAGINA]
    assert f"um dos {len(JOGADORES)} jogadores" in (DOCS / "index.html").read_text(encoding="utf-8")


def test_abertura_diz_a_verdade_sobre_haliburton():
    todos = pd.read_csv(RAIZ / "dados" / "jogadores.csv")
    ele = todos.set_index("jogador").loc["Tyrese Haliburton"]
    assert (todos["AST"] > ele["AST"]).sum() == 1 and ele["idade"] == 22


@pytest.fixture(scope="module")
def navegador():
    """O que calculos.js responde para cada jogador."""
    node = shutil.which("node")
    if not node:
        pytest.skip("precisa do Node.js")
    codigo = f"""
      import {{ readFileSync }} from "node:fs";
      const fonte = readFileSync({str(DOCS / "js" / "calculos.js")!r}, "utf8");
      const c = await import("data:text/javascript," + encodeURIComponent(fonte));
      const jogadores = c.lerJogadores(JSON.parse(readFileSync({str(DOCS / "dados.json")!r}, "utf8")));
      const achar = (n) => jogadores.find((j) => j.nome === n);
      console.log(JSON.stringify({{
        jogadores: jogadores.map((j) => [j.nome, c.lugar(j), c.veredito(j), c.explicacao(j)]),
        filtro: c.filtrar(jogadores, {{ time: "13", posicao: "PG", fase: "" }}).map((j) => j.nome),
        duelo: c.resumoDoDuelo(achar("Tyrese Maxey"), achar("Anfernee Simons")),
        duelos: jogadores.flatMap((a, i) => jogadores.slice(i + 1, i + 6).map((b) => c.resumoDoDuelo(a, b)))
          .concat(jogadores.map((j) => c.resumoDoDuelo(j, c.adversario(j, jogadores)))),
        xaras: c.resumoDoDuelo(achar("Jamal Murray"), achar("Dejounte Murray")),
        fila: c.turmaDe2020(jogadores).map((j) => j.nome),
        depois: c.contarDepois(c.turmaDe2020(jogadores)),
        chutes: [1, 4, 5, 6, 20, 48].map((v) => c.chute(v, achar("Tyrese Haliburton"))),
        mesmo: c.resumoDoDuelo(achar("Tyrese Maxey"), achar("Tyrese Maxey")),
      }}));"""
    saida = subprocess.run([node, "--input-type=module", "-e", codigo], capture_output=True, text=True, check=True)
    return json.loads(saida.stdout)


def test_veredito_segue_a_faixa_e_o_contrato(navegador):
    for j, (nome, lugar, veredito, explicacao) in zip(JOGADORES, navegador["jogadores"], strict=True):
        assert nome == j["nome"]
        assert lugar == ("mais" if j["salario"] > j["maior"] else "menos" if j["salario"] < j["menor"] else "dentro")
        assert ("liga tabela" in veredito) == (j["fase"] == NOVATO)
        perto = max(j["salario"], j["sugerido"]) < 1.5 * min(j["salario"], j["sugerido"])
        if j["fase"] == MERCADO:
            meio = "Justo. Recebe perto de quem joga igual" if perto else "Talvez justo. A margem é larga"
            assert veredito == {"mais": "Caro. Recebe mais que quem joga igual",
                                "menos": "Barato. Recebe menos que quem joga igual",
                                "dentro": meio}[lugar]
        assert ("rescisão" in explicacao) == bool(j["rescisao"])
        assert not re.search(r"undefined|NaN|null| 0ª", explicacao), nome


def test_filtro_e_duelo(navegador):
    lakers = DADOS["times"].index("Los Angeles Lakers")
    assert lakers == 13
    assert navegador["filtro"] == [j["nome"] for j in JOGADORES if lakers in j["times"] and j["posicao"] == "PG"]
    maxey, simons = (next(j for j in JOGADORES if j["nome"] == n) for n in ("Tyrese Maxey", "Anfernee Simons"))
    vezes = f"{simons['salario'] / maxey['salario']:.1f}".replace(".", ",")
    assert f"Simons recebe {vezes} vezes o salário de Maxey" in navegador["duelo"]
    assert "O jogo dos dois vale quase o mesmo" in navegador["duelo"]
    assert not [d for d in navegador["duelos"] if re.search(r"undefined|NaN|Infinity|\.\.", d)]
    assert navegador["xaras"].startswith("O jogo de Dejounte Murray vale mais, mas Jamal Murray recebe 85% a mais")
    assert navegador["mesmo"] == "Escolha dois jogadores diferentes."


def test_fila_e_contrato_seguinte(navegador):
    fila = [j for j in JOGADORES if j["fase"] == NOVATO and j["draft"] == j["contrato"] == 2020]
    fila.sort(key=lambda j: j["escolha"])
    assert set(range(1, 31)) - {j["escolha"] for j in fila} == {23, 24}
    assert navegador["fila"] == [j["nome"] for j in fila] and len(fila) == 28
    assert [j["salario"] for j in fila] == sorted((j["salario"] for j in fila), reverse=True)
    seguiram = [j for j in fila if j["seguinte"]]
    assert [j["nome"] for j in seguiram if j["seguinte"] < j["salario"]] == ["James Wiseman"]
    assert navegador["depois"] == ("A fila agora vai de quem joga melhor a quem joga pior. "
                                   "Haliburton foi de 4,2 para 37,1, e só Wiseman, o antigo 2º, passou a ganhar menos.")


def test_resposta_ao_palpite(navegador):
    assert navegador["chutes"] == ["Você chutou 1. É um pouco mais.", "Na mosca. Pouca gente acerta.",
                                   "Na mosca. Pouca gente acerta.", "Você chutou 6. São só 4,2.",
                                   "Você chutou 20. São só 4,2.", "Você chutou 48. São só 4,2."]


def test_pagina_nao_pede_nada_de_fora():
    for arquivo in [DOCS / "index.html", DOCS / "estilo.css", *(DOCS / "js").glob("*.js")]:
        texto = arquivo.read_text(encoding="utf-8")
        assert not re.search(r"(src|url\()=?[\"']?https?://|fetch\([\"']http|@import", texto), arquivo.name
