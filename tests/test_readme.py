import json

import pandas as pd

from analise import RAIZ, RESULTADOS

TEXTO = (RAIZ / "README.md").read_text(encoding="utf-8")
R = json.loads((RESULTADOS / "resumo.json").read_text(encoding="utf-8"))


def numero(v, casas=2):
    return f"{v:.{casas}f}".replace(".", ",").replace("-", "−")


def test_numeros_principais():
    m, c = R["mercado"], R["contrato_seguinte"]
    todos = c["quem_saiu_conta_como_ultimo"]
    esperado = [
        f"Entre os {R['novatos']['jogadores']} novatos", f"{100 * R['novatos']['r2_draft']:.0f}% da variação do salário",
        f"em quadra explica {100 * R['novatos']['r2_desempenho']:.0f}%", f"explicam {100 * m['r2']:.0f}% da variação",
        f"{R['jogadores_na_temporada']} jogadores", f"os {R['jogadores_analisados']} com contrato",
        f"erro mediano é de {m['erro_mediano_pct']:.0f}%",
        f"{numero(c['turmas_2019_e_2020']['salario_de_novato'][0])} para o salário de novato",
        f"{numero(c['turmas_2019_e_2020']['modelo'][0])} para o salário sugerido",
        f"chegam a {numero(c['turmas_2019_e_2020']['pontos'][0])}",
        f"{numero(c['so_turma_2020']['modelo'][0])} para o modelo",
        f"correlação do modelo vai a {numero(todos['modelo'][0])}",
        "e recebia 4,2", "o equivalente a 37,1",
        f"Dos {c['novatos']} novatos de 2019 e 2020, {c['novatos'] - c['com_salario_depois']} não tinham"]
    idade = pd.read_csv(RESULTADOS / "idade.csv").set_index("idade")["salario"] / 1e6
    esperado.append(f"US$ {numero(idade[26], 1)} milhões aos 26 anos para US$ {numero(idade[34], 1)} milhões aos 34")
    assert not [e for e in esperado if e not in TEXTO]


def test_tabela_de_modelos():
    for _, m in pd.read_csv(RESULTADOS / "modelos.csv").iterrows():
        assert f"| {m['modelo']} | {numero(m['r2'])} |" in TEXTO, m["modelo"]
