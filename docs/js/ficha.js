// Placar de qualquer jogador: busca, os dois números e uma frase.
import { dolares, explicacao, veredito } from "./calculos.js";
import { $, acender, ajustarNome, elemento, fileira } from "./comum.js";
import { criarBusca } from "./busca.js";
import { AMBAR, BRANCO, Letreiro } from "./letreiro.js";

const CASOS = [["Novato barato", "Desmond Bane"], ["Veterano barato", "Dennis Schröder"], ["Justo", "CJ McCollum"], ["Caro", "Duncan Robinson"]];

export function criarFicha(dados, aoEscolher) {
  const campo = $("busca");
  const mostrarNome = criarBusca(campo, $("busca-lista"), dados, aoEscolher);
  const [recebe, sugere] = [new Letreiro($("n-recebe"), null, AMBAR), new Letreiro($("n-sugere"), null, BRANCO)];
  const [fr, fs] = [fileira("ambar"), fileira("branca")];
  $("f-recebe").append(fr);
  $("f-sugere").append(fs);
  new ResizeObserver(() => {
    ajustarNome(campo, innerWidth < 900 ? 34 : 56);
    recebe.medir();
    sugere.medir();
  }).observe($("ficha"));
  campo.addEventListener("nome", () => ajustarNome(campo, innerWidth < 900 ? 34 : 56));

  const botoes = CASOS.map(([rotulo, nome]) => {
    const j = dados.jogadores.find((p) => p.nome === nome);
    const b = elemento("button");
    b.type = "button";
    b.append(elemento("span", rotulo), elemento("b", nome));
    b.addEventListener("click", () => aoEscolher(j));
    return [b, j];
  });
  $("casos").append(...botoes.map(([b]) => b));

  return (j, de) => {
    mostrarNome(j);
    recebe.mostrar(j.salario, de);
    sugere.mostrar(j.sugerido, de);
    acender(fr.firstChild, 0, j.salario);
    acender(fs.firstChild, 0, j.sugerido);
    $("ficha-veredito").textContent = veredito(j);
    $("explicacao").textContent = explicacao(j);
    $("ficha-lida").textContent = `${j.nome} recebe ${dolares(j.salario)}; quem joga igual recebe ${dolares(j.sugerido)}. ${veredito(j)}.`;
    botoes.forEach(([b, p]) => b.setAttribute("aria-pressed", p === j));
  };
}
