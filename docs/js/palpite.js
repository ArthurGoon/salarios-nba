// Primeira tela: a pessoa arrasta as lâmpadas, dá um palpite e o placar responde.
import { LAMPADAS, chute, dolares, limitar } from "./calculos.js";
import { $, acender, animar, fileira, semMovimento, suave } from "./comum.js";
import { AMBAR, BRANCO, Letreiro } from "./letreiro.js";

export function criarPalpite(j) {
  const [cursor, ginasio] = [$("cursor"), $("ginasio")];
  const numero = new Letreiro($("n-palpite"), null, AMBAR, true);
  const surpresa = new Letreiro($("n-surpresa"), null, BRANCO);
  const luzes = fileira("ambar");
  $("f-palpite").append(luzes);
  let [revelado, parar] = [false, () => {}];

  // Quanto mais alto o valor, mais claro fica o ginásio.
  const clarear = (v) => ginasio.style.setProperty("--luz", limitar(0.16 + (v / LAMPADAS) * 0.95, 0, 1).toFixed(3));
  // A etiqueta fica centrada na marca e, perto das pontas da régua, desliza para dentro do placar.
  function situar(marca, v) {
    const p = (limitar(v, 0, LAMPADAS) / LAMPADAS) * 100;
    marca.style.left = `${p}%`;
    marca.style.setProperty("--recuo", 50 - Math.max(0, 16 - p) * 2.4 + Math.max(0, p - 84) * 2.4);
  }

  function mostrar(v) {
    numero.fixar(v);
    acender(luzes.firstChild, 0, Math.round(v) * 1e6);
    situar($("puxador"), Math.round(v) - 0.5);
    clarear(v);
  }
  cursor.addEventListener("input", () => {
    parar();
    ginasio.classList.add("mexeu");
    mostrar(cursor.valueAsNumber);
  });
  cursor.addEventListener("pointerdown", () => parar());
  cursor.addEventListener("keydown", (e) => {
    if (e.key === "Enter") revelar();
  });

  function revelar() {
    if (revelado) return;
    revelado = true;
    parar();
    const palpite = cursor.valueAsNumber;
    cursor.disabled = true;
    ginasio.classList.add("revelado");
    $("palpite-rotulo").textContent = "Ele ganha";
    situar($("chute"), palpite - 0.5);
    $("chute").firstChild.textContent = "Você";
    $("chute").hidden = false;
    $("revelar").hidden = true;
    numero.inteiro = false;
    numero.mostrar(j.salario, palpite * 1e6);
    acender(luzes.firstChild, 0, j.salario);
    clarear(0);
    $("veredito").hidden = false;
    $("veredito").textContent = chute(palpite, j);
    setTimeout(() => {
      ginasio.classList.add("surpreso");
      surpresa.medir();
      surpresa.mostrar(j.sugerido, 0);
      clarear(j.sugerido / 1e6);
      $("lido").textContent = `Quem joga igual recebe ${dolares(j.sugerido)}.`;
    }, semMovimento() ? 0 : 1900);
  }
  $("revelar").addEventListener("click", revelar);
  new ResizeObserver(() => [numero, surpresa].forEach((l) => l.medir())).observe(ginasio);

  // Demonstração muda: o puxador vai e volta uma vez e para no primeiro toque.
  const inicio = cursor.valueAsNumber;
  mostrar(inicio);
  if (!semMovimento()) {
    const comecar = setTimeout(() => {
      const interromper = animar(2600, (t) => mostrar(inicio + 14 * Math.sin(suave(t) * 2 * Math.PI)));
      parar = () => {
        interromper();
        mostrar(cursor.valueAsNumber);
        parar = () => {};
      };
    }, 900);
    parar = () => clearTimeout(comecar);
  }
}
