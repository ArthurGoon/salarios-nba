"""Confere os números escritos na página e as contas feitas no navegador (docs/js/calculos.js)."""

import json
import re
import shutil
import subprocess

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
    m, n, c = R["mercado"], R["novatos"], R["contrato_seguinte"]
    turma, todos = c["turmas_2019_e_2020"], c["quem_saiu_conta_como_ultimo"]
    novatos = [j for j in JOGADORES if j["fase"] == NOVATO]
    assert round(10 * sum(j["salario"] < j["sugerido"] for j in novatos) / len(novatos)) == 8
    esperado = [
        f"São {n['jogadores']} novatos da 1ª rodada",
        f"{100 * n['r2_draft']:.0f}% das diferenças de salário se explicam pela ordem",
        f"{100 * n['r2_desempenho']:.0f}% das diferenças de salário se explicam por estatísticas",
        f"{100 * m['r2']:.0f}% das diferenças de salário se explicam por estatísticas",
        f"Estes {R['por_fase'][MERCADO]} são das turmas", f"os {R['por_fase'][MERCADO]} jogadores que já negociaram",
        f"Dos {c['com_salario_depois']} que seguiram na liga",
        f"{virgula(turma['modelo'][0])} o que o jogo sugere",
        f"{sum(j['seguinte'] > j['sugerido'] for j in JOGADORES if j['seguinte'])} passaram a receber mais",
        f"{virgula(turma['salario_de_novato'][0])} o salário de novato",
        f"outros {c['novatos'] - c['com_salario_depois']} novatos não têm salário",
        f"os números {virgula(turma['salario_de_novato'][0])} e {virgula(turma['modelo'][0])} "
        f"vão a {virgula(todos['salario_de_novato'][0])} e {virgula(todos['modelo'][0])}",
        f"erro mediano é de {m['erro_mediano_pct']:.0f}%",
        f"Dos {R['jogadores_na_temporada']} que entraram em quadra, {len(DADOS['fora'])} não tinham"]
    assert not [e for e in esperado if e not in PAGINA]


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
        mesmo: c.resumoDoDuelo(achar("Tyrese Maxey"), achar("Tyrese Maxey")),
      }}));"""
    saida = subprocess.run([node, "--input-type=module", "-e", codigo], capture_output=True, text=True, check=True)
    return json.loads(saida.stdout)


def test_veredito_segue_a_faixa_e_o_contrato(navegador):
    for j, (nome, lugar, veredito, explicacao) in zip(JOGADORES, navegador["jogadores"], strict=True):
        assert nome == j["nome"]
        assert lugar == ("mais" if j["salario"] > j["maior"] else "menos" if j["salario"] < j["menor"] else "dentro")
        assert ("fila do draft" in veredito) == (j["fase"] == NOVATO)
        perto = max(j["salario"], j["sugerido"]) < 1.5 * min(j["salario"], j["sugerido"])
        if j["fase"] == MERCADO:
            assert veredito == {"mais": "Não. Ganha mais que o esperado", "menos": "Não. Ganha menos que o esperado",
                                "dentro": "Sim, dentro da margem" if perto else "Talvez. A margem é larga"}[lugar]
        assert ("rescisão" in explicacao) == bool(j["rescisao"])
        assert not re.search(r"undefined|NaN|null| 0ª", explicacao), nome


def test_filtro_e_duelo(navegador):
    lakers = DADOS["times"].index("Los Angeles Lakers")
    assert lakers == 13
    assert navegador["filtro"] == [j["nome"] for j in JOGADORES if lakers in j["times"] and j["posicao"] == "PG"]
    maxey, simons = (next(j for j in JOGADORES if j["nome"] == n) for n in ("Tyrese Maxey", "Anfernee Simons"))
    vezes = f"{simons['salario'] / maxey['salario']:.1f}".replace(".", ",")
    assert f"Simons recebe {vezes} vezes o salário de Maxey" in navegador["duelo"]
    assert "valem quase o mesmo" in navegador["duelo"]
    assert not [d for d in navegador["duelos"] if re.search(r"undefined|NaN|Infinity|\.\.", d)]
    assert navegador["xaras"].startswith("O jogo sugere mais para Dejounte Murray, mas Jamal Murray recebe 85% a mais")
    assert navegador["mesmo"] == "Escolha dois jogadores diferentes."


def test_pagina_nao_pede_nada_de_fora():
    for arquivo in [DOCS / "index.html", DOCS / "estilo.css", *(DOCS / "js").glob("*.js")]:
        texto = arquivo.read_text(encoding="utf-8")
        assert not re.search(r"(src|url\()=?[\"']?https?://|fetch\([\"']http|@import", texto), arquivo.name
