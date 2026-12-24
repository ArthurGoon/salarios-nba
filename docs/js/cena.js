// A cena do último momento: a luz baixa, o placar desce sobre a quadra e o salário de novato vira o seguinte.
import { sobrenome } from "./calculos.js";
import { $, semMovimento } from "./comum.js";
import { AMBAR, BRANCO, Letreiro } from "./letreiro.js";

export const VIRADA = 1250; // ms até o salário mudar, junto com o salto dos pontos
const [ANTES, DEPOIS] = ["recebia", "passou a receber"];

export function criarCena(jogadores) {
  const caixa = $("cena");
  const recebe = new Letreiro($("cena-recebe"), null, AMBAR);
  const sugere = new Letreiro($("cena-sugere"), null, BRANCO);
  const exemplo = jogadores.find((j) => j.nome === "Tyrese Haliburton");
  let [jogador, visivel, virada] = [exemplo, false, 0];
  new ResizeObserver(() => { recebe.medir(); sugere.medir(); }).observe(caixa);

  function virar() {
    $("cena-rotulo").textContent = DEPOIS;
    recebe.mostrar(jogador.seguinte);
  }

  function encenar() {
    clearTimeout(virada);
    $("cena-nome").textContent = sobrenome(jogador.nome);
    sugere.mostrar(jogador.sugerido, jogador.sugerido);
    if (semMovimento()) return virar();
    $("cena-rotulo").textContent = ANTES;
    recebe.mostrar(jogador.salario, jogador.salario);
    virada = setTimeout(virar, VIRADA);
  }

  return {
    // Quem não passou da escala de novato para outro contrato cede a vez ao exemplo.
    trocar(j) {
      const novo = j.seguinte === null ? exemplo : j;
      if (novo === jogador && $("cena-nome").textContent) return;
      jogador = novo;
      if (visivel) encenar();
    },
    mostrar(sim = false) {
      if (sim === visivel) return;
      visivel = sim;
      $("palco").classList.toggle("em-cena", visivel);
      if (visivel) encenar();
      else clearTimeout(virada);
    },
    // Retângulo que os rótulos da quadra precisam evitar.
    ocupa: (campo) => ({ x: campo.x, y: campo.y, w: caixa.offsetWidth + 20, h: caixa.offsetHeight + 20 }),
  };
}
