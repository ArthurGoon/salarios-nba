// Primeira tela: a pergunta, o placar e o veredito. Também cuida da barra que acompanha a rolagem.
import { dolares, explicacao, milhoes, numero, veredito, POSICOES } from "./calculos.js";
import { $, acender, ajustarNome, elemento, fileira } from "./comum.js";
import { criarBusca } from "./busca.js";
import { Letreiro } from "./letreiro.js";

const AMBAR = ["#fff0b8", "#ffab14", "rgba(255,160,20,.30)"];
const BRANCO = ["#ffffff", "#dfe4ff", "rgba(214,222,255,.26)"];
const CASOS = [
  ["Quase empate", "CJ McCollum"], ["Muito acima", "Duncan Robinson"], ["Muito abaixo", "Dennis Schröder"], ["Último da fila", "Desmond Bane"],
];

export function criarPlacar(dados, aoEscolher) {
  const campo = $("busca");
  const mostrarNome = criarBusca(campo, $("busca-lista"), dados, aoEscolher);
  const recebe = new Letreiro($("n-recebe"), $("r-recebe"), AMBAR);
  const sugere = new Letreiro($("n-sugere"), $("r-sugere"), BRANCO);
  const [fr, fs] = [fileira("ambar"), fileira("faixa", "branca")];
  $("f-recebe").append(fr);
  $("f-sugere").append(fs);

  const ajustar = () => ajustarNome(campo, parseFloat(getComputedStyle($("pergunta")).fontSize));
  campo.addEventListener("nome", ajustar);
  new ResizeObserver(() => {
    ajustar();
    recebe.medir();
    sugere.medir();
  }).observe($("placar"));

  const botoes = CASOS.map(([rotulo, nome]) => {
    const j = dados.jogadores.find((p) => p.nome === nome);
    const b = elemento("button");
    b.type = "button";
    b.append(elemento("span", rotulo), elemento("b", j.nome));
    b.addEventListener("click", () => aoEscolher(j));
    return [b, j];
  });
  $("casos").append(...botoes.map(([b]) => b));

  $("barra-trocar").addEventListener("click", () => {
    scrollTo({ top: 0, behavior: "smooth" });
    campo.focus({ preventScroll: true });
  });
  new IntersectionObserver(([e]) => {
    $("barra").classList.toggle("fora", e.isIntersecting || e.boundingClientRect.top > 0);
  }).observe($("placar"));

  return (j) => {
    mostrarNome(j);
    recebe.mostrar(j.salario);
    sugere.mostrar(j.sugerido);
    acender(fr.children[0], 0, j.salario);
    acender(fs.children[0], j.menor, j.maior);
    acender(fs.children[1], 0, j.sugerido);
    $("faixa-texto").textContent = `8 de cada 10 com esse sugerido recebem entre ${milhoes(j.menor)} e ${milhoes(j.maior)}`;
    $("faixa-texto").style.setProperty("--de", j.menor / 48e6);
    $("quem").textContent = `${j.time}, ${POSICOES[j.posicao].toLowerCase()}, ${j.idade} anos. `
      + `${numero(j.pontos)} pontos, ${numero(j.rebotes)} rebotes e ${numero(j.assistencias)} assistências por jogo.`;
    $("veredito").textContent = veredito(j);
    $("explicacao").textContent = explicacao(j);
    $("placar-lido").textContent = `${j.nome} recebe ${dolares(j.salario)} e o jogo sugere ${dolares(j.sugerido)}. ${veredito(j)}.`;
    botoes.forEach(([b, p]) => b.setAttribute("aria-pressed", p === j));
    $("barra-nome").textContent = j.nome;
    $("barra-recebe").textContent = milhoes(j.salario);
    $("barra-sugere").textContent = milhoes(j.sugerido);
    $("barra-veredito").textContent = veredito(j);
    $("barra").classList.remove("pisca");
    void $("barra").offsetWidth;
    $("barra").classList.add("pisca");
  };
}
