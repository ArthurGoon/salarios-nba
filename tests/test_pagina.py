"""Confere os números escritos na página e as contas feitas no navegador (docs/js/calculos.js)."""

import json
import re
import shutil
import subprocess

import pytest

from analise import RAIZ, RESULTADOS
from preparar_dados import NOVATO

DOCS = RAIZ / "docs"
PAGINA = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", (DOCS / "index.html").read_text(encoding="utf-8").split("<body>")[1]))
R = json.loads((RESULTADOS / "resumo.json").read_text(encoding="utf-8"))
DADOS = json.loads((DOCS / "dados.json").read_text(encoding="utf-8"))
JOGADORES = [dict(zip(DADOS["colunas"], j, strict=True)) for j in DADOS["jogadores"]]


def test_numeros_escritos_na_pagina():
    m, n = R["mercado"], R["novatos"]
    esperado = [
        f"a ordem explica {100 * n['r2_draft']:.0f}% do salário",
        f"A ordem do draft explica {100 * n['r2_draft']:.0f}% do salário do novato",
        f"estatísticas e idade explicam {100 * m['r2']:.0f}%",
        f"costuma errar {m['erro_mediano_pct']:.0f}% do salário"]
    assert not [e for e in esperado if e not in PAGINA]
    assert f"um dos {len(JOGADORES)} jogadores" in (DOCS / "index.html").read_text(encoding="utf-8")
    ele = next(j for j in JOGADORES if j["nome"] == "Tyrese Haliburton")
    feito = f"{ele['pontos']} pontos, {ele['assistencias']} assistências por jogo, {ele['idade']} anos".replace(".", ",")
    assert feito in PAGINA


@pytest.fixture(scope="module")
def navegador():
    """O que calculos.js e arremesso.js respondem para cada jogador."""
    node = shutil.which("node")
    if not node:
        pytest.skip("precisa do Node.js")
    codigo = f"""
      import {{ readFileSync, mkdtempSync, copyFileSync, writeFileSync }} from "node:fs";
      const pasta = mkdtempSync("/tmp/nba-");
      writeFileSync(pasta + "/package.json", '{{"type":"module"}}');
      const js = {str(DOCS / "js")!r};
      for (const a of ["calculos", "arremesso", "malha"]) copyFileSync(`${{js}}/${{a}}.js`, `${{pasta}}/${{a}}.js`);
      const c = await import(pasta + "/calculos.js");
      const {{ arremessar }} = await import(pasta + "/arremesso.js");
      const jogadores = c.lerJogadores(JSON.parse(readFileSync({str(DOCS / "dados.json")!r}, "utf8")));
      const tiro = (j) => {{
        const t = arremessar((j.sugerido / 1e6) * 0.3, (j.salario / 1e6) * 0.3, 0.2);
        const [queda, fim] = [t.em(t.cai + 1e-6), t.em(t.dura)];
        const altos = Array.from({{ length: 300 }}, (_, i) => t.em((i / 299) * t.dura));
        const naTabela = (p) => Math.abs(p.x - (j.sugerido / 1e6) * 0.3 - 0.6) < 0.1 && p.y > 2.8 && p.z < 1.1;
        const tabela = altos.filter(naTabela).map((p) => p.y);
        const baixo = Math.min(...altos.map((p) => p.y));
        return [queda.x / 0.3, queda.y, fim.x / 0.3, fim.y, baixo, Math.min(99, ...tabela), t.dura];
      }};
      const turma = c.turmaDe2020(jogadores);
      console.log(JSON.stringify({{
        jogadores: jogadores.map((j) => [j.nome, c.lugar(j), ...c.resultado(j)]),
        contagem: ["", c.NOVATO, c.MERCADO].map((fase) => c.contar(c.filtrar(jogadores, {{ fase }}))),
        lakers: c.filtrar(jogadores, {{ time: "13" }}).map((j) => j.nome),
        turma: turma.map((j) => j.nome),
        tiros: jogadores.map(tiro),
      }}));"""
    saida = subprocess.run([node, "--input-type=module", "-e", codigo], capture_output=True, text=True, check=True)
    return json.loads(saida.stdout)


def test_resultado_diz_o_que_os_dados_dizem(navegador):
    for j, (nome, lugar, titulo, texto) in zip(JOGADORES, navegador["jogadores"], strict=True):
        assert nome == j["nome"]
        assert lugar == ("mais" if j["salario"] > j["maior"] else "menos" if j["salario"] < j["menor"] else "dentro")
        falta = (j["sugerido"] - j["salario"]) / 1e6
        assert titulo.startswith("Na cesta" if abs(falta) < 1 else "Faltaram" if falta > 0 else "Passou")
        assert not re.search(r"undefined|NaN|null|-", titulo + texto.replace(nome.split(" ", 1)[-1], "")), nome
    achar = {n: (t, x) for n, _, t, x in navegador["jogadores"]}
    assert achar["Tyrese Haliburton"] == (
        "Faltaram 21,2 milhões", "Haliburton recebe 4,2 milhões. Quem joga igual recebe 25,4.")
    assert achar["John Wall"][0] == "Passou 29,7 milhões" and achar["Stephen Curry"][0] == "Na cesta"


def test_a_distancia_bate_com_os_numeros_da_frase(navegador):
    """Quem fizer a conta com os dois salários escritos chega à distância do título."""
    for nome, _, titulo, texto in navegador["jogadores"]:
        if titulo == "Na cesta":
            continue
        recebe, igual = (float(v.replace(",", ".")) for v in re.findall(r"recebe ([\d,]+)", texto))
        distancia = float(re.search(r"[\d,]+", titulo)[0].replace(",", "."))
        assert abs(abs(igual - recebe) - distancia) < 0.01, nome


def test_a_bola_cai_no_salario(navegador):
    """O desenho é o dado: a bola toca o chão no salário, para ali e nunca atravessa o piso nem a tabela."""
    for j, (cai, altura, fim, fim_y, baixo, na_tabela, dura) in zip(JOGADORES, navegador["tiros"], strict=True):
        assert abs(cai - j["salario"] / 1e6) < 0.02 and abs(fim - j["salario"] / 1e6) < 0.02, j["nome"]
        assert abs(altura - 0.2) < 0.01 and abs(fim_y - 0.2) < 0.01 and baixo > 0.19, j["nome"]
        assert na_tabela > 4.1, j["nome"]
        assert 1.5 < dura < 8, j["nome"]


def test_contagem_e_titulos_da_liga(navegador):
    todos, novatos, mercado = navegador["contagem"]
    assert sum(todos.values()) == len(JOGADORES)
    pagina = [f"{todos[k]} {nome}" for k, nome in (("menos", "abaixo"), ("dentro", "perto"), ("mais", "acima"))]
    pagina.append(f"{todos['menos']} ganham bem menos do que jogam. {todos['mais']} ganham bem mais")
    assert not [p for p in pagina if p not in PAGINA]
    assert todos["mais"] == mercado["mais"]
    assert novatos["mais"] == 0, "Nenhum dos novatos ganha bem mais do que joga"
    assert mercado["mais"] == mercado["menos"], "Quem já negociou aparece dos dois lados"
    vezes = {k: [] for k in todos}
    for j, (_, lugar, *_) in zip(JOGADORES, navegador["jogadores"], strict=True):
        vezes[lugar].append(j["salario"] / j["sugerido"])
    assert "Bem menos é, em geral, menos da metade de quem joga igual. Bem mais, mais que o dobro." in PAGINA
    assert sum(v < 0.5 for v in vezes["menos"]) > 0.8 * todos["menos"]
    assert sum(v > 2 for v in vezes["mais"]) > 0.8 * todos["mais"]
    assert DADOS["times"][13] == "Los Angeles Lakers"
    assert navegador["lakers"] == [j["nome"] for j in JOGADORES if 13 in j["times"]]


def test_turma_de_2020(navegador):
    fila = [j for j in JOGADORES if j["fase"] == NOVATO and j["draft"] == j["contrato"] == 2020]
    fila.sort(key=lambda j: j["escolha"])
    assert navegador["turma"] == [j["nome"] for j in fila] and len(fila) == 28
    salarios = [j["salario"] for j in fila]
    assert salarios == sorted(salarios, reverse=True)
    assert sum(j["seguinte"] is not None for j in fila) == R["contrato_seguinte"]["so_turma_2020"]["jogadores"]
    # A página mostra os doze primeiros. Os quatro de cesta mais longe são os que mais ganham depois.
    doze = [j for j in fila if j["escolha"] <= 12]
    assert [j["escolha"] for j in doze] == list(range(1, 13)) and doze[-1]["nome"] == "Tyrese Haliburton"
    assert [j["nome"] for j in doze if j["seguinte"] is None] == ["Killian Hayes"]
    assert "Hayes ficou fora: não teve contrato" in PAGINA
    seguiram = [j for j in doze if j["seguinte"]]
    passaram = [j["nome"] for j in seguiram if j["seguinte"] > j["sugerido"]]
    assert (len(passaram), len(seguiram)) == (9, 11) and "Tyrese Haliburton" in passaram
    assert "Nove das onze bolas passaram da cesta" in PAGINA
    quatro = [{j["nome"] for j in sorted(seguiram, key=lambda j: -j[campo])[:4]} for campo in ("sugerido", "seguinte")]
    assert quatro[0] == quatro[1] and "Os quatro com a cesta mais longe são os quatro que mais ganham depois" in PAGINA


def test_pagina_nao_pede_nada_de_fora():
    for arquivo in [DOCS / "index.html", DOCS / "estilo.css", *(DOCS / "js").glob("*.js")]:
        texto = arquivo.read_text(encoding="utf-8")
        assert not re.search(r"(src|url\()=?[\"']?https?://|fetch\([\"']http|@import", texto), arquivo.name


def test_lista_de_programas_do_inicio_da_pagina_esta_em_dia():
    """O modulepreload baixa todos os programas de uma vez: a lista precisa ser a dos import."""
    pedidos = {"js/pagina.js"}
    for arquivo in (DOCS / "js").glob("*.js"):
        pedidos |= {f"js/{m}" for m in re.findall(r'^import .*?"\./([^"]+)"', arquivo.read_text(encoding="utf-8"), re.M)}
    pagina = (DOCS / "index.html").read_text(encoding="utf-8")
    assert set(re.findall(r'rel="modulepreload" href="([^"]+)"', pagina)) == pedidos
