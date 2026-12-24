// Peças usadas por mais de uma parte da página.
import { LAMPADAS, limitar } from "./calculos.js";

export const $ = (id) => document.getElementById(id);
export const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const suave = (t) => 1 - (1 - t) ** 3;

export function elemento(tag, texto, classe) {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
}

// Chama passo(0 a 1) a cada quadro. Devolve a função que interrompe.
export function animar(duracao, passo) {
  if (semMovimento()) {
    passo(1);
    return () => {};
  }
  let quadro;
  const inicio = performance.now();
  const andar = (agora) => {
    const t = limitar((agora - inicio) / duracao, 0, 1);
    passo(t);
    if (t < 1) quadro = requestAnimationFrame(andar);
  };
  quadro = requestAnimationFrame(andar);
  return () => cancelAnimationFrame(quadro);
}

// Fileira de 48 lâmpadas. Cada camada acende um trecho, em dólares.
export function fileira(...camadas) {
  const f = elemento("span", undefined, "fileira");
  f.setAttribute("aria-hidden", "true");
  f.append(...camadas.map((c) => elemento("i", undefined, c)));
  return f;
}
export function acender(camada, de, ate) {
  const parte = (v) => limitar((v / 1e6 / LAMPADAS) * 100, 0, 100);
  camada.style.clipPath = `inset(0 ${100 - parte(ate)}% 0 ${parte(de)}%)`;
}

// Deixa a letra de camisa do maior tamanho que cabe no campo.
const regua = document.createElement("canvas").getContext("2d");
export function ajustarNome(campo, maximo) {
  const estilo = getComputedStyle(campo);
  const cabe = campo.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight) - 4;
  regua.font = "100px Camisa";
  const largura = regua.measureText(campo.value.toUpperCase() || "NOME").width;
  campo.style.fontSize = `${Math.max(16, Math.min(maximo, (cabe / largura) * 100))}px`;
}
