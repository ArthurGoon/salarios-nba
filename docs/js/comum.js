// Peças usadas por mais de uma parte da página.
import { limitar } from "./calculos.js";

export const $ = (id) => document.getElementById(id);
export const parado = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const suave = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
export const chegar = (t) => 1 - (1 - t) ** 3;
export const reto = (t) => t;

export function elemento(tag, texto, classe) {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
}

// Um relógio só para a página toda. Sem nada em movimento, ele para e não gasta quadros.
const andando = new Map();
let [pintar, quadro] = [() => {}, 0];

function bater(agora) {
  quadro = 0;
  for (const [chave, a] of [...andando]) {
    a.inicio ??= agora;
    const t = limitar((agora - a.inicio - a.atraso) / a.dura, 0, 1);
    if (agora - a.inicio >= a.atraso) a.passo(a.curva(t), t);
    if (t >= 1 && andando.get(chave) === a) {
      andando.delete(chave);
      a.fim?.();
    }
  }
  pintar(agora);
  if (andando.size) redesenhar();
}

export const aoPintar = (f) => { pintar = f; };
export const redesenhar = () => { quadro ||= requestAnimationFrame(bater); };
export const parar = (chave) => andando.delete(chave);

// Chama passo(0 a 1) a cada quadro. A mesma chave interrompe a animação anterior.
export function animar(chave, dura, passo, { atraso = 0, curva = suave, fim } = {}) {
  andando.delete(chave);
  if (parado() || dura <= 0) {
    passo(1, 1);
    fim?.();
  } else andando.set(chave, { dura, passo, atraso, curva, fim });
  redesenhar();
}

// Leva os campos de um objeto até os valores pedidos.
export function levar(chave, objeto, alvo, dura, opcoes) {
  const de = Object.fromEntries(Object.keys(alvo).map((k) => [k, objeto[k]]));
  animar(chave, dura, (t) => {
    for (const k in alvo) objeto[k] = de[k] + (alvo[k] - de[k]) * t;
  }, opcoes);
}
