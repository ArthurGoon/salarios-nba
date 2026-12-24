// Lista de quem mais recebe acima e abaixo do sugerido, com filtro de time, posição e contrato.
import { INICIO, MERCADO, NOVATO, POSICOES, filtrar, milhoes, dolares } from "./calculos.js";
import { $, acender, elemento, fileira, semMovimento } from "./comum.js";

const CONTRATOS = [[MERCADO, "Já negociou"], [NOVATO, "Novato da 1ª rodada"], [INICIO, "Primeiros anos"], ["", "Todos"]];
const AVISOS = {
  [NOVATO]: "A liga fixa o salário deles pela fila do draft. Receber menos aqui é regra, não injustiça.",
  [INICIO]: "São das turmas do draft de 2019 a 2022, fora da 1ª rodada. O sugerido é o que recebe quem já negociou contrato.",
  "": "Aqui entram novatos, com salário fixado pela liga.",
  [MERCADO]: "São das turmas do draft até 2018 e já puderam negociar contrato.",
};

export function criarElenco({ jogadores, times }, aoEscolher) {
  const filtro = { time: "", posicao: "", fase: MERCADO };
  let [tudo, escolhido] = [false, null];
  const linhas = new Map();

  function linha(j) {
    if (linhas.has(j)) return linhas.get(j);
    const b = elemento("button", undefined, "jogador");
    b.type = "button";
    const f = fileira("falta", "ambar", "marca");
    const [menor, maior] = [j.salario, j.sugerido].sort((x, y) => x - y);
    acender(f.children[0], menor, maior);
    acender(f.children[1], 0, j.salario);
    f.children[2].style.left = `${(j.sugerido / 48e6) * 100}%`;
    b.append(elemento("b", j.nome + (j.rescisao ? "*" : "")), elemento("span", milhoes(j.salario), "recebe"), elemento("span", milhoes(j.sugerido), "sugere"), f);
    b.setAttribute("aria-label", `${j.nome}: recebe ${dolares(j.salario)}, o jogo sugere ${dolares(j.sugerido)}`);
    b.addEventListener("click", () => aoEscolher(j));
    const li = elemento("li");
    li.append(b);
    linhas.set(j, li);
    return li;
  }

  // Quem continua na lista desliza do lugar antigo para o novo; quem chega acende.
  function trocar(alvo, lista) {
    const antes = new Map([...alvo.children].map((li) => [li, li.getBoundingClientRect().top]));
    const novos = lista.map(linha);
    alvo.replaceChildren(...(novos.length ? novos : [elemento("li", "Ninguém neste filtro.", "vazio")]));
    if (semMovimento()) return;
    novos.forEach((li, i) => {
      const de = antes.get(li);
      const quadros = de === undefined ? [{ opacity: 0.15 }, { opacity: 1 }]
        : [{ transform: `translateY(${de - li.getBoundingClientRect().top}px)` }, { transform: "none" }];
      if (i < 24) li.animate(quadros, { duration: 280, delay: de === undefined ? i * 14 : 0, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
    });
  }

  function atualizar() {
    const lista = filtrar(jogadores, filtro);
    const mais = lista.filter((j) => j.diferenca > 0).sort((a, b) => b.diferenca - a.diferenca);
    const menos = lista.filter((j) => j.diferenca < 0).sort((a, b) => a.diferenca - b.diferenca);
    const iguais = lista.length - mais.length - menos.length;
    const cabe = tudo ? Infinity : innerWidth < 900 ? 5 : 8;
    trocar($("lista-mais"), mais.slice(0, cabe));
    trocar($("lista-menos"), menos.slice(0, cabe));
    for (const [id, { length }] of [["conta-mais", mais], ["conta-menos", menos]]) {
      $(id).textContent = `${length} ${length === 1 ? "recebe" : "recebem"}`;
    }
    const total = `${lista.length} ${lista.length === 1 ? "jogador" : "jogadores"}`;
    $("elenco-aviso").textContent = `${total}${iguais ? `, ${iguais} com salário igual ao sugerido` : ""}. ${AVISOS[filtro.fase]}`;
    $("elenco-rescisao").hidden = ![...mais.slice(0, cabe), ...menos.slice(0, cabe)].some((j) => j.rescisao);
    const sobra = Math.max(mais.length, menos.length) > (innerWidth < 900 ? 5 : 8);
    $("ver-todos").hidden = !sobra;
    $("ver-todos").textContent = tudo ? "Mostrar só os maiores" : `Mostrar os ${lista.length}`;
    marcar(escolhido);
  }

  function marcar(j) {
    linhas.get(escolhido)?.firstChild.removeAttribute("aria-current");
    escolhido = j;
    linhas.get(j)?.firstChild.setAttribute("aria-current", "true");
  }

  function grupo(id, chave, itens) {
    const botoes = itens.map(([valor, nome, curto]) => {
      const b = elemento("button", curto ?? nome);
      b.type = "button";
      if (curto) {
        b.title = nome;
        b.setAttribute("aria-label", nome);
      }
      b.setAttribute("aria-pressed", filtro[chave] === valor);
      b.addEventListener("click", () => {
        filtro[chave] = valor;
        botoes.forEach((o) => o.setAttribute("aria-pressed", o === b));
        atualizar();
      });
      return b;
    });
    $(id).append(...botoes);
  }
  grupo("f-fase", "fase", CONTRATOS);
  grupo("f-posicao", "posicao", [["", "Todas"], ...Object.entries(POSICOES)]);
  $("f-time").append(new Option("Todos os times", ""), ...times.map((t, i) => new Option(t, i)));
  $("f-time").addEventListener("change", (e) => {
    filtro.time = e.target.value;
    atualizar();
  });
  $("ver-todos").addEventListener("click", () => {
    tudo = !tudo;
    atualizar();
    if (!tudo) $("elenco").scrollIntoView({ block: "start" });
  });
  matchMedia("(min-width: 900px)").addEventListener("change", atualizar);
  atualizar();
  return marcar;
}
