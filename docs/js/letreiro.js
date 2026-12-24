// Número do placar feito de lâmpadas: três algarismos de 5 por 7 e a vírgula.
import { animar, suave } from "./comum.js";
import { limitar, numero } from "./calculos.js";

// Miolo, borda e halo da lâmpada acesa.
export const AMBAR = ["#fff0b8", "#ffab14", "rgba(255,160,20,.30)"];
export const BRANCO = ["#ffffff", "#dfe4ff", "rgba(214,222,255,.26)"];

const DESENHO = {
  0: "01110 10001 10001 10001 10001 10001 01110", 1: "00100 01100 00100 00100 00100 00100 01110",
  2: "01110 10001 00001 00110 01000 10000 11111", 3: "01110 10001 00001 00110 00001 10001 01110",
  4: "00010 00110 01010 10010 11111 00010 00010", 5: "11111 10000 11110 00001 00001 10001 01110",
  6: "01110 10000 10000 11110 10001 10001 01110", 7: "11111 00001 00010 00100 00100 01000 01000",
  8: "01110 10001 10001 01110 10001 10001 01110", 9: "01110 10001 10001 01111 00001 00001 01110", " ": "",
};
const [COLUNAS, LINHAS] = [19, 8]; // a última linha é só da ponta da vírgula
const INICIO = [0, 6, 14]; // coluna em que começa cada algarismo; a vírgula fica na 12

function acesas(valor, semDecimal) {
  const [inteiro, decimal] = numero(valor).split(",");
  const mapa = new Uint8Array(COLUNAS * LINHAS);
  if (semDecimal) {
    const algarismos = [...String(Math.round(valor)).padStart(2, " ")];
    const inicio = valor < 9.5 ? 1 : 4; // um algarismo só também fica no meio
    algarismos.forEach((a, k) => DESENHO[a].split(" ").forEach((linha, y) => {
      [...linha].forEach((bit, x) => { if (bit === "1") mapa[y * COLUNAS + inicio + k * 6 + x] = 1; });
    }));
    return mapa;
  }
  const recuo = inteiro.length === 1 ? 3 : 0;
  [...inteiro.padStart(2, " "), decimal].forEach((a, k) => DESENHO[a].split(" ").forEach((linha, y) => {
    [...linha].forEach((bit, x) => { if (bit === "1") mapa[y * COLUNAS + INICIO[k] - recuo + x] = 1; });
  }));
  mapa[(LINHAS - 2) * COLUNAS + 12 - recuo] = mapa[(LINHAS - 1) * COLUNAS + 11 - recuo] = 1;
  return mapa;
}

function lampada(raio, centro, borda, halo) {
  const c = document.createElement("canvas");
  c.width = c.height = Math.ceil(raio * 4);
  const [g, m] = [c.getContext("2d"), raio * 2];
  if (halo) {
    const h = g.createRadialGradient(m, m, raio * 0.8, m, m, m);
    h.addColorStop(0, halo);
    h.addColorStop(1, "transparent");
    g.fillStyle = h;
    g.fillRect(0, 0, c.width, c.height);
  }
  const d = g.createRadialGradient(m - raio * 0.2, m - raio * 0.25, raio * 0.1, m, m, raio);
  d.addColorStop(0, centro);
  d.addColorStop(1, borda);
  g.fillStyle = d;
  g.beginPath();
  g.arc(m, m, raio, 0, 7);
  g.fill();
  return c;
}

export class Letreiro {
  // reflexo: segundo canvas, que repete o desenho no piso encerado
  constructor(tela, reflexo, [centro, borda, halo], inteiro = false) {
    Object.assign(this, { tela, reflexo, tons: [centro, borda, halo], inteiro, valor: 0, brilho: new Float32Array(COLUNAS * LINHAS) });
    this.medir();
  }

  medir() {
    if (!this.tela.clientWidth) return; // escondido nesta largura
    const escala = Math.min(2, devicePixelRatio || 1);
    this.passo = (this.tela.clientWidth * escala) / COLUNAS;
    this.tela.width = Math.round(this.passo * COLUNAS);
    this.tela.height = Math.round(this.passo * LINHAS);
    if (this.reflexo) [this.reflexo.width, this.reflexo.height] = [this.tela.width / 3, this.tela.height / 3].map(Math.round);
    const raio = this.passo * 0.41;
    this.acesa = lampada(raio, ...this.tons);
    this.apagada = lampada(raio, "#4a3040", "#33202e");
    this.pintar();
  }

  // "de" força o valor inicial; sem ele, a contagem parte do que está aceso
  mostrar(valor, de = this.valor * 1e6) {
    this.parar?.();
    de /= 1e6;
    const alvo = valor / 1e6;
    this.parar = animar(850, (t) => {
      this.valor = de + (alvo - de) * suave(limitar(t * 1.15, 0, 1));
      const mapa = acesas(this.valor, this.inteiro);
      // lâmpada acende rápido e apaga devagar
      for (let i = 0; i < mapa.length; i++) this.brilho[i] += (mapa[i] - this.brilho[i]) * (t === 1 ? 1 : mapa[i] ? 0.6 : 0.28);
      this.pintar();
    });
  }

  // sem contagem, para acompanhar o dedo
  fixar(valor) {
    this.parar?.();
    this.valor = valor;
    this.brilho.set(acesas(valor, this.inteiro));
    this.pintar();
  }

  pintar() {
    if (!this.acesa) return;
    const g = this.tela.getContext("2d");
    g.clearRect(0, 0, this.tela.width, this.tela.height);
    const canto = this.acesa.width / 2;
    for (let i = 0; i < this.brilho.length; i++) {
      const [x, y] = [((i % COLUNAS) + 0.5) * this.passo - canto, (Math.floor(i / COLUNAS) + 0.5) * this.passo - canto];
      g.globalAlpha = 1;
      g.drawImage(this.apagada, x, y);
      g.globalAlpha = this.brilho[i];
      if (this.brilho[i] > 0.02) g.drawImage(this.acesa, x, y);
    }
    if (!this.reflexo) return;
    const r = this.reflexo.getContext("2d");
    r.clearRect(0, 0, this.reflexo.width, this.reflexo.height);
    r.fillStyle = this.tons[1];
    const p = this.reflexo.width / (COLUNAS + 4);
    for (let i = 0; i < this.brilho.length; i++) {
      r.globalAlpha = this.brilho[i];
      r.fillRect(((i % COLUNAS) + 2) * p, (LINHAS - 1 - Math.floor(i / COLUNAS)) * p, p, p);
    }
  }
}
