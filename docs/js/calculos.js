// Contas e frases da página, sem tocar na tela. O teste em tests/test_pagina.py roda este arquivo.
export const [NOVATO, INICIO, MERCADO] = ["Escala de novato", "Início de carreira", "Já negociou"];
export const POSICOES = { PG: "Armador", SG: "Ala-armador", SF: "Ala", PF: "Ala-pivô", C: "Pivô" };
export const NUMERO_DA_POSICAO = { PG: 1, SG: 2, SF: 3, PF: 4, C: 5 };
export const LAMPADAS = 48; // cada uma vale US$ 1 milhão; o maior salário da temporada foi de 48,07

export const numero = (v, casas = 1) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const milhoes = (v) => numero(v / 1e6);
export const dolares = (v) => `US$\u00a0${milhoes(v)}\u00a0mi`;
export const simples = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.'’]/g, "").replace(/[-\s]+/g, " ").toLowerCase();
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

const vezesEntre = ({ salario, sugerido }) => Math.max(salario, sugerido) / Math.min(salario, sugerido);

export function veredito(j) {
  if (j.fase === NOVATO) return j.salario < j.sugerido ? "Barato. A liga tabela o salário dele" : "Caro. A liga tabela o salário dele";
  if (j.fase === INICIO) return "Cedo para dizer. Está nos primeiros anos";
  if (lugar(j) === "dentro") return vezesEntre(j) < 1.5 ? "Justo. Recebe perto de quem joga igual" : "Talvez justo. A margem é larga";
  return lugar(j) === "mais" ? "Caro. Recebe mais que quem joga igual" : "Barato. Recebe menos que quem joga igual";
}

const emVezes = (v) => numero(v, Math.round(v * 10) % 10 ? 1 : 0);

// Distância entre os dois valores do placar, em palavras.
export function distancia(j) {
  const [vezes, acima] = [vezesEntre(j), j.salario > j.sugerido];
  if (vezes < 1.1) return "Quem joga como ele ganha quase o mesmo.";
  const quanto = vezes < 1.95 ? `${Math.round(100 * (vezes - 1))}% a mais` : `${emVezes(vezes)} vezes`;
  if (vezes < 1.95) return acima ? `Recebe ${quanto} do que quem joga como ele.` : `Quem joga como ele ganha ${quanto}.`;
  return acima ? `Recebe ${quanto} o que ganha quem joga como ele.` : `Quem joga como ele ganha ${quanto} esse valor.`;
}

export function explicacao(j) {
  const frases = [distancia(j)];
  if (j.fase === NOVATO) frases.push(`Foi o ${j.escolha}º da fila de ${j.draft}.`);
  else if (j.fase === INICIO) frases.push("Entrou na liga a partir de 2019, fora da 1ª rodada.");
  else if (lugar(j) === "dentro") frases.push("A diferença cabe na margem da estimativa.");
  if (j.rescisao) frases.push("Parte do que recebe é rescisão paga por um time anterior.");
  if (j.sugerido >= j.teto) frases.push("A estimativa parou no maior valor usado na conta.");
  if (j.jogos < 20) frases.push(`Jogou só ${j.jogos} partidas, então a estimativa vale menos.`);
  return frases.join(" ");
}

// Resposta ao palpite da primeira tela, em milhões inteiros.
export function chute(palpite, j) {
  const real = j.salario / 1e6;
  if (Math.abs(palpite - real) < 1) return "Na mosca. Pouca gente acerta.";
  return `Você chutou ${palpite}. ${palpite < real ? "É um pouco mais" : `São só ${numero(real)}`}.`;
}

// Os escolhidos na 1ª rodada de 2020 que assinaram naquele ano, na ordem da fila.
export const turmaDe2020 = (jogadores) => jogadores.filter((j) => j.fase === NOVATO && j.draft === 2020 && j.contrato === 2020)
  .sort((a, b) => a.escolha - b.escolha);

export function contarDepois(turma) {
  const seguiram = turma.filter((j) => j.seguinte !== null);
  const caiu = seguiram.filter((j) => j.seguinte < j.salario);
  const heroi = turma.find((j) => j.nome === "Tyrese Haliburton");
  return "A fila agora vai de quem joga melhor a quem joga pior. "
    + `Haliburton foi de ${milhoes(heroi.salario)} para ${milhoes(heroi.seguinte)}, e só ${sobrenome(caiu[0].nome)}, o antigo ${caiu[0].escolha}º, passou a ganhar menos.`;
}

export function filtrar(lista, { time = "", posicao = "", fase = "" }) {
  return lista.filter((j) => (time === "" || j.times.includes(Number(time))) && (posicao === "" || j.posicao === posicao)
    && (fase === "" || j.fase === fase));
}

// Alguém da mesma posição, com sugerido próximo e salário bem diferente. Para novato, alguém que já negociou.
export function adversario(j, jogadores) {
  const longe = (a, b) => Math.abs(Math.log(a / b));
  const outros = jogadores.filter((o) => o !== j && o.posicao === j.posicao && !o.rescisao && o.jogos >= 20);
  const bons = outros.filter((o) => longe(o.salario, j.salario) > Math.log(1.5) && (j.fase === MERCADO || o.fase === MERCADO));
  return (bons.length ? bons : outros).reduce((a, b) => (longe(b.sugerido, j.sugerido) < longe(a.sugerido, j.sugerido) ? b : a));
}

const regra = { [NOVATO]: "está no contrato tabelado", [INICIO]: "está nos primeiros anos de liga", [MERCADO]: "já negociou contrato" };

// Só o sobrenome, a não ser que os dois tenham o mesmo.
export function nomesCurtos(a, b) {
  const curtos = [sobrenome(a.nome), sobrenome(b.nome)];
  return curtos[0] === curtos[1] ? [a.nome, b.nome] : curtos;
}

// Compara dois jogadores em uma frase. "Quase igual" quer dizer até 10% de distância.
export function resumoDoDuelo(a, b) {
  const [na, nb] = nomesCurtos(a, b);
  if (a === b) return "Escolha dois jogadores diferentes.";
  const compara = (x, y) => {
    const [maior, vezes] = x >= y ? [na, x / y] : [nb, y / x];
    return vezes < 1.1 ? null : { maior, vezes };
  };
  const [jogo, dinheiro] = [compara(a.sugerido, b.sugerido), compara(a.salario, b.salario)];
  const quanto = ({ maior, vezes }) => {
    const menor = maior === na ? nb : na;
    return vezes >= 1.95 ? `${emVezes(vezes)} vezes o salário de ${menor}` : `${Math.round(100 * (vezes - 1))}% a mais que ${menor}`;
  };
  let frase = jogo ? `O jogo de ${jogo.maior} vale ${jogo.vezes < 1.25 ? "um pouco " : ""}mais` : "O jogo dos dois vale quase o mesmo";
  if (!dinheiro) frase += `, ${jogo ? "mas" : "e"} os salários são quase iguais`;
  else if (jogo?.maior === dinheiro.maior) frase += ` e recebe ${quanto(dinheiro)}`;
  else frase += `, mas ${dinheiro.maior} recebe ${quanto(dinheiro)}`;
  const contratos = a.fase === b.fase ? "" : ` ${na} ${regra[a.fase]}; ${nb} ${regra[b.fase]}.`;
  return `${frase}.${contratos}`.replaceAll("r..", "r.");
}
