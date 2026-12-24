"""O que explica o salário de um jogador da NBA? Temporada 2022-23.

    python preparar_dados.py   # junta as fontes em dados/jogadores.csv
    python analise.py          # grava resultados/ (cerca de 4 minutos)
    python figuras.py          # grava figuras/
    python gerar_painel.py     # grava docs/dados.json

O salário segue duas regras. Quem está no primeiro contrato da 1ª rodada recebe pela ordem do draft. Quem já
negociou recebe pelo que joga e pela idade. O modelo aprende só com o segundo grupo.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LassoCV, LinearRegression, RidgeCV
from sklearn.metrics import r2_score
from sklearn.model_selection import GridSearchCV, KFold, cross_val_predict
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, SplineTransformer, StandardScaler

from preparar_dados import ESTATISTICAS, MAXIMO_JOVEM, MERCADO, MINIMO, NOVATO, chave, ler, salarios_espn

RAIZ = Path(__file__).resolve().parent
RESULTADOS, FIGURAS = RAIZ / "resultados", RAIZ / "figuras"
SEMENTE = 42
REPETICOES = 10
# Teto salarial de cada time, em milhões. Serve para comparar salários de temporadas diferentes.
TETO_DO_TIME = {"2022-23": 123.655, "2023-24": 136.021, "2024-25": 140.588}

# Pontos, rebotes, assistências, roubos, tocos, perdas de bola e minutos são médias por jogo.
# USG% e BPM são taxas. Jogos (GP) e VORP são acumulados da temporada.
GRUPOS = {
    "Tempo em quadra": ["MP", "GP"],
    "Pontos e aproveitamento": ["PTS", "USG%", "FG%", "3P%", "FT%"],
    "Assistências e perdas de bola": ["AST", "TOV"],
    "Rebotes e defesa": ["TRB", "STL", "BLK"],
    "Impacto no placar (BPM e VORP)": ["BPM", "VORP"],
    "Idade": ["idade"],
    "Posição": ["posicao"],
}
TODOS = tuple(GRUPOS)


def carregar():
    d = pd.read_csv(RAIZ / "dados" / "jogadores.csv")
    return d[d["contrato_inteiro"]].reset_index(drop=True)


def preparo(grupos=TODOS):
    """Imputação, escala e curva da idade são ajustadas só no treino de cada divisão."""
    numericas = [c for g in grupos if g not in ("Idade", "Posição") for c in GRUPOS[g]]
    partes = []
    if numericas:
        partes.append(("desempenho", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), numericas))
    if "Idade" in grupos:
        # Fora das idades vistas no treino, a curva fica constante.
        partes.append(("idade", SplineTransformer(n_knots=4, knots="quantile"), ["idade"]))
    if "Posição" in grupos:
        partes.append(("posicao", OneHotEncoder(drop="first", sparse_output=False), ["posicao"]))
    return ColumnTransformer(partes)


def ridge(grupos=TODOS):
    return make_pipeline(preparo(grupos), RidgeCV(alphas=np.logspace(-2, 3, 20)))


def modelos():
    """Os hiperparâmetros são escolhidos dentro do treino de cada divisão."""
    finais = {
        "Média (referência)": DummyRegressor(),
        "Regressão linear": LinearRegression(),
        "Lasso": LassoCV(cv=5, random_state=SEMENTE, max_iter=20_000),
        "Random Forest": GridSearchCV(
            RandomForestRegressor(150, max_features=0.4, random_state=SEMENTE),
            {"min_samples_leaf": [2, 5]}, cv=3, scoring="r2"),
        "Gradient boosting": GridSearchCV(
            HistGradientBoostingRegressor(learning_rate=0.05, max_iter=120, random_state=SEMENTE),
            {"max_leaf_nodes": [3, 8]}, cv=3, scoring="r2"),
    }
    return {"Ridge": ridge(), **{n: make_pipeline(preparo(), m) for n, m in finais.items()}}


def divisoes():
    return [KFold(5, shuffle=True, random_state=SEMENTE + r) for r in range(REPETICOES)]


def prever_fora(modelo, X, y):
    """Previsão de cada jogador por modelos que não o viram: média das repetições da validação cruzada."""
    return np.mean([cross_val_predict(modelo, X, y, cv=cv, n_jobs=2) for cv in divisoes()], axis=0)


def intervalo_r2(y, p, outra=None, vezes=2000):
    """Intervalo de 95% do R², ou da diferença entre dois R², sorteando jogadores com reposição."""
    y, p = np.asarray(y), np.asarray(p)
    sorteio, valores = np.random.default_rng(SEMENTE), []
    for _ in range(vezes):
        i = sorteio.integers(0, len(y), len(y))
        valores.append(r2_score(y[i], p[i]) - (0 if outra is None else r2_score(y[i], outra[i])))
    return [round(float(v), 3) for v in np.quantile(valores, [0.025, 0.975])]


def comparar_modelos(X, y):
    referencia, linhas = None, []
    for nome, m in modelos().items():
        p = prever_fora(m, X, y)
        referencia = p if nome == "Ridge" else referencia
        menor, maior = intervalo_r2(y, p, referencia)
        linhas.append({"modelo": nome, "r2": r2_score(y, p), "erro_mediano_pct": 100 * np.median(np.abs(np.exp(p - y) - 1)),
                       "diferenca_para_ridge": r2_score(y, p) - r2_score(y, referencia),
                       "diferenca_min": menor, "diferenca_max": maior})
    return pd.DataFrame(linhas).round(3)


def comparar_grupos(X, y, completo):
    """Quanto cada grupo explica sozinho e quanto se perde ao treinar de novo sem ele."""
    linhas = []
    for g in TODOS:
        sem = prever_fora(ridge([o for o in TODOS if o != g]), X, y)
        menor, maior = intervalo_r2(y, completo, sem)
        linhas.append({"grupo": g, "r2_sozinho": r2_score(y, prever_fora(ridge([g]), X, y)),
                       "perda_sem_ele": r2_score(y, completo) - r2_score(y, sem), "perda_min": menor, "perda_max": maior})
    return pd.DataFrame(linhas).round(3)


def curva_idade(X, y, vezes=200):
    """Salário típico previsto em cada idade, com o restante do jogador mantido como está."""
    idades = np.arange(23, 39)

    def prever(A, b):
        m = ridge().fit(A, b)
        return [np.exp(m.predict(A.assign(idade=i)).mean()) for i in idades]

    sorteio, curvas = np.random.default_rng(SEMENTE), []
    for _ in range(vezes):
        i = sorteio.integers(0, len(X), len(X))
        curvas.append(prever(X.iloc[i], y.iloc[i]))
    menor, maior = np.quantile(curvas, [0.025, 0.975], axis=0)
    return pd.DataFrame({"idade": idades, "salario": prever(X, y), "menor": menor, "maior": maior}).round(0)


def faixas(y, p):
    """Faixa em que ficam 8 de cada 10 salários reais, separada por tamanho da previsão (três terços)."""
    cortes = np.quantile(p, [1 / 3, 2 / 3])
    terco = np.digitize(p, cortes)
    return cortes, [np.quantile((y - p)[terco == t], [0.1, 0.9]) for t in range(3)]


def tetos(d):
    """Maior salário possível: o limite da liga para quem tem até 6 temporadas, ou o maior da temporada."""
    return np.where(d["ano_draft"] >= 2016, MAXIMO_JOVEM, d["salario"].max())


def previsoes(d):
    """Salário sugerido para todos. Quem já negociou é previsto por modelos que não o viram.

    Quem ainda está no começo da carreira ficou fora do treino, então o modelo final já não o viu.
    Nenhum valor sai do que a liga permite.
    """
    mercado = (d["fase"] == MERCADO).to_numpy()
    y = np.log(d["salario"])
    p = np.empty(len(d))
    p[mercado] = prever_fora(ridge(), d[mercado], y[mercado])
    final = ridge().fit(d[mercado], y[mercado])
    p[~mercado] = final.predict(d[~mercado])
    piso, teto = np.log(MINIMO), np.log(tetos(d))
    limitado = np.clip(p, piso, teto)
    cortes, bandas = faixas(y[mercado].to_numpy(), limitado[mercado])
    banda = np.array(bandas)[np.digitize(limitado, cortes)]
    colunas = {"sugerido": limitado, "menor": np.clip(limitado + banda[:, 0], piso, teto),
               "maior": np.clip(limitado + banda[:, 1], piso, teto)}
    return pd.DataFrame({"jogador": d["jogador"], "log_sugerido": p, **{c: np.exp(v) for c, v in colunas.items()}}), final


def dentro_da_faixa(d, prev):
    real = d["salario"].to_numpy()
    return float(np.mean((real >= prev["menor"].to_numpy()) & (real <= prev["maior"].to_numpy())))


def regra_do_novato(d):
    """Na 1ª rodada, o valor sai de uma tabela da liga: ordem do draft e ano do contrato."""
    n = d[d["fase"] == NOVATO].reset_index(drop=True)
    y = np.log(n["salario"])
    regra = make_pipeline(ColumnTransformer([
        ("escolha", SplineTransformer(n_knots=4), ["escolha"]),
        ("ano", OneHotEncoder(), ["ano_contrato"])]), RidgeCV(alphas=np.logspace(-3, 2, 12)))
    pela_regra, pelo_jogo = prever_fora(regra, n, y), prever_fora(ridge(), n, y)
    return {"jogadores": len(n), "r2_draft": r2_score(y, pela_regra), "r2_desempenho": r2_score(y, pelo_jogo)}


def temporada_anterior(X, y):
    """Mesmo modelo com as estatísticas de 2021-22, anteriores ao pagamento do salário."""
    antes = ler("estatisticas_2021_22.csv", "Player Name").drop_duplicates("chave").set_index("chave")
    chaves = X["jogador"].map(chave)
    tem = chaves.isin(antes.index).to_numpy()
    mesma, anterior = X[tem].reset_index(drop=True), X[tem].reset_index(drop=True).copy()
    anterior[ESTATISTICAS] = antes.loc[chaves[tem], ESTATISTICAS].to_numpy()
    y = y[tem].reset_index(drop=True)
    a, b = prever_fora(ridge(), anterior, y), prever_fora(ridge(), mesma, y)
    return {"jogadores": int(tem.sum()), "r2_mesma_temporada": r2_score(y, b), "r2_temporada_anterior": r2_score(y, a),
            "diferenca_ic95": intervalo_r2(y, a, b)}


def contrato_seguinte(d, prev):
    """Para quem assinou em 2019 e 2020, o salário do primeiro ano depois da escala, em valores de 2022-23.

    Fica vazio para quem não tinha contrato de temporada inteira, pela mesma regra do mínimo da liga.
    """
    partes = []
    for ano, temporada in ((2019, "2023-24"), (2020, "2024-25")):
        n = d[(d["fase"] == NOVATO) & (d["ano_contrato"] == ano)]
        n = n.assign(sugerido=prev.loc[n.index, "sugerido"], temporada=temporada)
        depois = n["jogador"].map(chave).map(salarios_espn(temporada))
        depois = depois * TETO_DO_TIME["2022-23"] / TETO_DO_TIME[temporada]
        partes.append(n.assign(seguinte=depois.where(depois >= MINIMO)))
    t = pd.concat(partes)
    return t[["jogador", "ano_contrato", "escolha", "temporada", "salario", "PTS", "MP", "sugerido", "seguinte"]]


def ordem(a, b, vezes=2000):
    """Correlação de Spearman (1 = mesma ordem, 0 = nenhuma relação) com intervalo de 95%."""
    a, b = pd.Series(np.asarray(a, float)), pd.Series(np.asarray(b, float))
    sorteio = np.random.default_rng(SEMENTE)
    amostras = [a.iloc[i].corr(b.iloc[i], method="spearman") for i in sorteio.integers(0, len(a), (vezes, len(a)))]
    return [round(float(v), 2) for v in (a.corr(b, method="spearman"), *np.quantile(amostras, [0.025, 0.975]))]


def correlacoes(t):
    """O que ordena melhor os novatos pelo salário que receberam depois da escala."""
    colunas = {"modelo": t["sugerido"], "pontos": t["PTS"], "minutos": t["MP"], "salario_de_novato": t["salario"],
               "ordem_do_draft": -t["escolha"]}
    return {"jogadores": len(t), **{nome: ordem(c, t["seguinte"]) for nome, c in colunas.items()},
            "mediana_seguinte_sobre_sugerido": (t["seguinte"] / t["sugerido"]).median()}


def arredondar(v):
    if isinstance(v, dict):
        return {k: arredondar(x) for k, x in v.items()}
    if isinstance(v, list):
        return [arredondar(x) for x in v]
    return round(float(v), 3) if isinstance(v, (float, np.floating)) else v


def main():
    RESULTADOS.mkdir(exist_ok=True)
    d = carregar()
    m = d[d["fase"] == MERCADO].reset_index(drop=True)
    y = np.log(m["salario"])
    completo = prever_fora(ridge(), m, y)
    prev, _ = previsoes(d)
    seguinte = contrato_seguinte(d, prev)
    s = seguinte.dropna(subset=["seguinte"])
    erro = np.abs(completo - y)

    def r2_em(filtro):
        return r2_score(y[filtro], prever_fora(ridge(), m[filtro].reset_index(drop=True), y[filtro].reset_index(drop=True)))

    resumo = {
        "jogadores_na_temporada": len(pd.read_csv(RAIZ / "dados" / "jogadores.csv")),
        "jogadores_analisados": len(d),
        "por_fase": d["fase"].value_counts().to_dict(),
        "novatos": regra_do_novato(d),
        "mercado": {"r2": r2_score(y, completo), "r2_ic95": intervalo_r2(y, completo),
                    "erro_mediano_pct": 100 * np.median(np.abs(np.exp(completo - y) - 1)),
                    "dentro_do_dobro_ou_metade_pct": 100 * np.mean(erro < np.log(2)),
                    "dentro_da_faixa_pct": 100 * dentro_da_faixa(m, prev[(d["fase"] == MERCADO).to_numpy()]),
                    "r2_tempo_e_idade": r2_score(y, prever_fora(ridge(["Tempo em quadra", "Idade"]), m, y)),
                    "r2_pontos_e_idade": r2_score(y, prever_fora(ridge(["Pontos e aproveitamento", "Idade"]), m, y)),
                    "r2_sem_rescisao": r2_em(~m["rescisao"]), "r2_so_hoopshype": r2_em(m["fonte_salario"] == "HoopsHype")},
        "temporada_anterior": temporada_anterior(m, y),
        "contrato_seguinte": {"novatos": len(seguinte), "com_salario_depois": len(s), "turmas_2019_e_2020": correlacoes(s),
                              "so_turma_2020": correlacoes(s[s["ano_contrato"] == 2020]),
                              "quem_saiu_conta_como_ultimo": correlacoes(seguinte.fillna({"seguinte": 0}))},
    }
    tabelas = {"modelos": comparar_modelos(m, y), "grupos": comparar_grupos(m, y, completo), "idade": curva_idade(m, y)}
    for nome, t in tabelas.items():
        t.to_csv(RESULTADOS / f"{nome}.csv", index=False)
        print(t.to_string(index=False), "\n")
    prev.round({"log_sugerido": 4, "sugerido": 0, "menor": 0, "maior": 0}).to_csv(RESULTADOS / "previsoes.csv", index=False)
    seguinte.astype({"ano_contrato": int, "escolha": int}).round({"sugerido": 0, "seguinte": 0}).to_csv(
        RESULTADOS / "contrato_seguinte.csv", index=False)
    texto = json.dumps(arredondar(resumo), ensure_ascii=False, indent=2)
    (RESULTADOS / "resumo.json").write_text(texto + "\n", encoding="utf-8")
    print(texto)


if __name__ == "__main__":
    main()
