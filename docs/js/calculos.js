// Contas e frases da página, sem tocar na tela. O teste em tests/test_pagina.py roda este arquivo.
export const [NOVATO, INICIO, MERCADO] = ["Escala de novato", "Início de carreira", "Já negociou"];
export const POSICOES = { PG: "Armador", SG: "Ala-armador", SF: "Ala", PF: "Ala-pivô", C: "Pivô" };
export const NUMERO_DA_POSICAO = { PG: 1, SG: 2, SF: 3, PF: 4, C: 5 };
export const LAMPADAS = 48; // cada uma vale US$ 1 milhão; o maior salário da temporada foi de 48,07

export const numero = (v, casas = 1) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const milhoes = (v) => numero(v / 1e6);
export const dolares = (v) => `US$\u00a0${milhoes(v)}\u00a0mi`;
export const simples = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.'’]/g, "").replace(/-/g, " ").toLowerCase();
export const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
export const sobrenome = (nome) => nome.split(" ").slice(1).join(" ") || nome;

export function lerJogadores({ colunas, jogadores, times }) {
  return jogadores.map((linha, i) => {
    const j = Object.fromEntries(colunas.map((c, k) => [c, linha[k]]));
    return { ...j, i, diferenca: j.salario - j.sugerido, busca: simples(j.nome), time: j.times.map((t) => times[t]).join(" e ") };
  });
}

// "mais" e "menos" só quando o salário sai da faixa em que caem 8 de cada 10.
export function lugar(j) {
  if (j.salario > j.maior) return "mais";
  return j.salario < j.menor ? "menos" : "dentro";
}

export function veredito(j) {
  if (j.fase === NOVATO) return "Quem decide é a fila do draft";
  if (j.fase === INICIO) return "Ainda está nos primeiros anos";
  return { mais: "Ganha mais que o esperado", menos: "Ganha menos que o esperado", dentro: "Dentro do esperado" }[lugar(j)];
}

export function explicacao(j) {
  const frases = [];
  if (j.fase === NOVATO) {
    frases.push(`Foi a ${j.escolha}ª escolha do draft de ${j.draft}, e a liga tabela o salário de cada lugar da fila.`);
    if (j.seguinte !== null) frases.push(`Fora da tabela, passou a receber o equivalente a ${dolares(j.seguinte)}.`);
  } else if (j.fase === INICIO) {
    const entrada = j.escolha ? `como ${j.escolha}ª escolha do draft` : "sem ser escolhido no draft";
    frases.push(`Entrou em ${j.draft}, ${entrada}. O sugerido é o que recebe quem joga parecido e já negociou contrato.`);
  } else {
    frases.push({
      mais: "O salário passa da faixa em que ficam 8 de cada 10 jogadores com o mesmo valor sugerido.",
      menos: "O salário não chega à faixa em que ficam 8 de cada 10 jogadores com o mesmo valor sugerido.",
      dentro: "Ele já negociou contrato, e o salário cai na faixa em que ficam 8 de cada 10 com o mesmo valor sugerido.",
    }[lugar(j)]);
  }
  if (j.rescisao) frases.push("Parte do que recebe é rescisão paga por um time anterior.");
  if (j.sugerido >= j.teto) frases.push("O sugerido parou no maior salário permitido.");
  if (j.jogos < 20) frases.push(`Jogou só ${j.jogos} partidas, então a estimativa vale menos.`);
  return frases.join(" ");
}

export function filtrar(lista, { time = "", posicao = "", fase = "" }) {
  return lista.filter((j) => (time === "" || j.times.includes(Number(time))) && (posicao === "" || j.posicao === posicao)
    && (fase === "" || j.fase === fase));
}

const regra = { [NOVATO]: "está na tabela do draft", [INICIO]: "está nos primeiros anos de liga", [MERCADO]: "já negociou contrato" };

// Compara dois jogadores em uma frase. "Quase igual" quer dizer até 10% de distância.
export function resumoDoDuelo(a, b) {
  const [na, nb] = [a, b].map((j) => sobrenome(j.nome));
  if (a === b) return "Escolha dois jogadores diferentes.";
  const compara = (x, y) => {
    const [maior, vezes] = x >= y ? [na, x / y] : [nb, y / x];
    return vezes < 1.1 ? null : { maior, vezes };
  };
  const [jogo, dinheiro] = [compara(a.sugerido, b.sugerido), compara(a.salario, b.salario)];
  const doJogo = jogo ? `O jogo sugere mais para ${jogo.maior}` : "Para o modelo, os dois valem quase o mesmo";
  let doDinheiro = "os salários são quase iguais";
  if (dinheiro) {
    const { maior, vezes } = dinheiro;
    const menor = maior === na ? nb : na;
    doDinheiro = `${maior} recebe ${vezes >= 1.95 ? `${numero(vezes)} vezes o salário de ${menor}` : `${Math.round(100 * (vezes - 1))}% a mais que ${menor}`}`;
  }
  const liga = jogo && dinheiro && jogo.maior === dinheiro.maior ? "e" : "mas";
  const contratos = a.fase === b.fase ? "" : ` ${na} ${regra[a.fase]}; ${nb} ${regra[b.fase]}.`;
  return `${doJogo}, ${!jogo && !dinheiro ? "e" : liga} ${doDinheiro}.${contratos}`;
}
