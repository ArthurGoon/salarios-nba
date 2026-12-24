// Primeira tela: a pergunta, o placar e o veredito. Também cuida da barra que acompanha a rolagem.
import { LAMPADAS, dolares, explicacao, limitar, milhoes, numero, veredito, POSICOES } from "./calculos.js";
import { $, acender, ajustarNome, elemento, fileira, semMovimento } from "./comum.js";
import { VIRADA } from "./cena.js";
import { criarBusca } from "./busca.js";
import { AMBAR, BRANCO, Letreiro } from "./letreiro.js";

const CASOS = [
  ["Quase empate", "CJ McCollum"], ["Muito acima", "Duncan Robinson"], ["Muito abaixo", "Dennis Schröder"], ["Novato", "Desmond Bane"],
];

export function criarPlacar(dados, aoEscolher) {
  const campo = $("busca");
  const mostrarNome = criarBusca(campo, $("busca-lista"), dados, aoEscolher);
  const recebe = new Letreiro($("n-recebe"), $("r-recebe"), AMBAR);
  const sugere = new Letreiro($("n-sugere"), $("r-sugere"), BRANCO);
  const mostrarNaBarra = criarBusca($("barra-busca"), $("barra-busca-lista"), dados, aoEscolher);
  let atual;
  const [fr, fs] = [fileira("ambar"), fileira("branca")];
  $("f-recebe").append(fr);
  $("f-sugere").append(fs);

  const ajustar = () => {
    ajustarNome(campo, parseFloat(getComputedStyle($("pergunta")).fontSize));
    ajustarNome($("barra-busca"), 24);
  };
  $("barra-busca").addEventListener("nome", ajustar);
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

  new IntersectionObserver(([e]) => {
    $("barra").classList.toggle("fora", e.isIntersecting || e.boundingClientRect.top > 0);
  }).observe($("placar"));

  // Na cena final da quadra, a barra conta o salário que veio depois da tabela.
  let [depois, virada] = [false, 0];
  function preencherBarra(noFim = false) {
    clearTimeout(virada);
    if (depois && !noFim) virada = setTimeout(() => preencherBarra(true), semMovimento() ? 0 : VIRADA); // junto com o placar da cena
    const mudou = noFim && atual.seguinte !== null;
    $("barra-recebe").textContent = milhoes(mudou ? atual.seguinte : atual.salario);
    $("barra-recebe").previousSibling.replaceChildren(...(mudou ? [elemento("span", "passou a receber ", "largo"), elemento("span", "depois ", "curto")] : ["recebe "]));
    $("barra-sugere").textContent = milhoes(atual.sugerido);
    $("barra-veredito").textContent = mudou ? "Saiu da fila do draft" : veredito(atual);
  }
  document.addEventListener("momento", (e) => {
    if (depois === e.detail) return;
    depois = e.detail;
    preencherBarra();
  });

  // A resposta sai de cena e só volta quando os números param de rolar.
  let espera;
  function responder(j) {
    clearTimeout(espera);
    const escrever = () => {
      $("veredito").textContent = veredito(j);
      $("explicacao").textContent = explicacao(j);
      $("quem").textContent = `${j.time}, ${POSICOES[j.posicao].toLowerCase()}, ${j.idade} anos. `
        + `${numero(j.pontos)} pontos, ${numero(j.rebotes)} rebotes e ${numero(j.assistencias)} assistências por jogo.`;
      $("resposta").classList.remove("espera");
    };
    if (!atual || semMovimento()) return escrever();
    $("resposta").classList.add("espera");
    espera = setTimeout(escrever, 700);
  }

  return (j) => {
    responder(j);
    atual = j;
    mostrarNome(j);
    mostrarNaBarra(j);
    preencherBarra();
    recebe.mostrar(j.salario);
    sugere.mostrar(j.sugerido);
    acender(fr.children[0], 0, j.salario);
    acender(fs.children[0], 0, j.sugerido);
    const [de, ate] = [j.menor, j.maior].map((v) => limitar(v / 1e6 / LAMPADAS, 0, 1) * 100);
    $("margem").style.left = `${de}%`;
    $("margem").style.width = `${ate - de}%`;
    $("faixa-texto").textContent = `Margem da estimativa: de ${milhoes(j.menor)} a ${milhoes(j.maior)}. Vale para 8 em cada 10 contratos negociados.`;
    $("placar-lido").textContent = `${j.nome} recebe ${dolares(j.salario)} e o jogo sugere ${dolares(j.sugerido)}. ${veredito(j)}.`;
    botoes.forEach(([b, p]) => b.setAttribute("aria-pressed", p === j));
    $("barra").classList.remove("pisca");
    void $("barra").offsetWidth;
    $("barra").classList.add("pisca");
  };
}
