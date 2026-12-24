// Um contra um: dinheiro em lâmpadas, estatística em barra lisa.
import { milhoes, numero, resumoDoDuelo, POSICOES } from "./calculos.js";
import { $, acender, ajustarNome, elemento, fileira } from "./comum.js";
import { criarBusca } from "./busca.js";

const LINHAS = [
  ["Recebe (US$ mi)", "salario", "ambar"], ["O jogo sugere", "sugerido", "branca"], ["Minutos por jogo", "minutos"], ["Pontos", "pontos"],
  ["Rebotes", "rebotes"], ["Assistências", "assistencias"],
];
const DUELOS = [["Tyrese Maxey", "Anfernee Simons"], ["Brook Lopez", "Rudy Gobert"], ["LeBron James", "Stephen Curry"], ["Ja Morant", "Trae Young"]];

export function criarDuelo(dados) {
  const achar = (nome) => dados.jogadores.find((j) => j.nome === nome);
  const dupla = DUELOS[0].map(achar);
  const nomes = [0, 1].map((k) => criarBusca($(`duelo-${k}`), $(`duelo-${k}-lista`), dados, (j) => {
    dupla[k] = j;
    atualizar();
  }));

  const linhas = LINHAS.map(([rotulo, coluna, luz]) => {
    const maior = Math.max(...dados.jogadores.map((j) => j[coluna]));
    const lados = [0, 1].map((k) => {
      const lado = elemento("div", undefined, `lado lado-${k}`);
      const valor = elemento("b");
      const barra = luz ? fileira(luz) : elemento("span", undefined, "barra-lisa");
      if (!luz) barra.append(elemento("i"));
      lado.append(valor, barra);
      return { lado, valor, barra: barra.firstChild };
    });
    const linha = elemento("div", undefined, `linha${luz ? " dinheiro" : ""}`);
    linha.append(lados[0].lado, elemento("span", rotulo, "rotulo"), lados[1].lado);
    return { coluna, luz, maior, lados, linha };
  });
  $("duelo-linhas").append(...linhas.map((l) => l.linha));

  const botoes = DUELOS.map((par) => {
    const b = elemento("button", par.map((n) => n.split(" ").at(-1)).join(" × "));
    b.type = "button";
    b.addEventListener("click", () => {
      par.forEach((n, k) => { dupla[k] = achar(n); });
      atualizar();
    });
    return b;
  });
  $("duelo-casos").append(...botoes);

  function atualizar() {
    dupla.forEach((j, k) => {
      nomes[k](j);
      $(`duelo-${k}-quem`).textContent = `${j.time}. ${POSICOES[j.posicao]}, ${j.idade} anos`;
    });
    for (const { coluna, luz, maior, lados } of linhas) {
      const valores = dupla.map((j) => j[coluna]);
      lados.forEach(({ lado, valor, barra }, k) => {
        valor.textContent = luz ? milhoes(valores[k]) : numero(valores[k]);
        lado.classList.toggle("vence", valores[k] > valores[1 - k]);
        if (luz) acender(barra, 0, valores[k]);
        else barra.style.transform = `scaleX(${valores[k] / maior})`;
      });
    }
    $("duelo-resumo").textContent = resumoDoDuelo(...dupla);
    botoes.forEach((b, i) => b.setAttribute("aria-pressed", DUELOS[i].every((n, k) => dupla[k].nome === n)));
  }

  const campos = [$("duelo-0"), $("duelo-1")];
  const ajustar = () => campos.forEach((c) => ajustarNome(c, 38));
  campos.forEach((c) => c.addEventListener("nome", ajustar));
  new ResizeObserver(ajustar).observe($("duelo"));
  atualizar();
}
