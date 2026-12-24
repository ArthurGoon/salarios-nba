// Contas da página, sem tocar na tela. O teste em tests/test_pagina.py roda este arquivo.
export const [NOVATO, MERCADO] = ["Escala de novato", "Já negociou"];

export const numero = (v, casas = 1) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const milhoes = (v) => numero(v / 1e6);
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

export function contar(lista) {
  const n = { menos: 0, dentro: 0, mais: 0 };
  lista.forEach((j) => { n[lugar(j)] += 1; });
  return n;
}

// Título e frase depois do arremesso. Menos de US$ 1 milhão de distância é cesta.
export function resultado(j) {
  const falta = (j.sugerido - j.salario) / 1e6;
  const nome = sobrenome(j.nome);
  const mostrado = (v) => Math.round(v / 1e5) / 10; // a distância bate com os dois números escritos na frase
  const distancia = numero(Math.abs(mostrado(j.sugerido) - mostrado(j.salario))).replace(",0", "");
  if (Math.abs(falta) < 1) return ["Na cesta", `${nome} recebe ${milhoes(j.salario)} milhões, quase o mesmo que quem joga igual.`];
  return [falta > 0 ? `Faltaram ${distancia} milhões` : `Passou ${distancia} milhões`,
    `${nome} recebe ${milhoes(j.salario)} milhões. Quem joga igual recebe ${milhoes(j.sugerido)}.`];
}

// Os escolhidos na 1ª rodada de 2020 que assinaram naquele ano, na ordem da fila.
export const turmaDe2020 = (jogadores) => jogadores.filter((j) => j.fase === NOVATO && j.draft === 2020 && j.contrato === 2020)
  .sort((a, b) => a.escolha - b.escolha);

export function filtrar(lista, { time = "", fase = "" }) {
  return lista.filter((j) => (time === "" || j.times.includes(Number(time))) && (fase === "" || j.fase === fase));
}
