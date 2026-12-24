// O ginásio como a história o usa: uma bola e uma cesta por jogador, medidas em milhões de dólares.
import { enquadrar, entre, matriz, noChao, projetar } from "./camera.js";
import { limitar } from "./calculos.js";
import { animar, levar, suave } from "./comum.js";

export const [LARANJA, CREME, AMEIXA] = [[0.93, 0.43, 0.11], [0.97, 0.92, 0.80], [0.52, 0.10, 0.22]];
export const RAIO = 0.2;
// Janela deitada, mesmo estreita, usa o desenho largo. É o caso de um notebook com zoom de 200%.
export const estreita = () => innerWidth < 640 || (innerWidth < 760 && innerWidth < 1.3 * innerHeight);
const VERMELHO = [0.93, 0.27, 0.1];
const GIZ = [0.99, 0.97, 0.9];

export class Palco {
  constructor(jogadores, ginasio) {
    this.ginasio = ginasio;
    this.jogadores = jogadores;
    this.bolas = jogadores.map((j) => ({ j, v: 0, x: 0, y: RAIO, z: 0, r: RAIO, giro: j.i, tomba: (j.i * 1.7) % 3, alfa: 0, cor: [...LARANJA] }));
    this.alvos = jogadores.map((j) => ({ j, v: j.sugerido / 1e6, x: 0, z: 0, r: 0.37, alfa: 0, pe: 0, escala: 0.85 }));
    this.metro = 0.3; // metros de quadra por milhão de dólares
    this.abre = 1.45;
    this.sol = 1;
    this.hora = 0;
    this.linha = { alfa: 0, pontos: [] };
    this.elos = 0; // fio entre a bola e a cesta de cada um
    this.foco = null;
    this.rastro = [];
    this.cesta = { v: 70, alfa: 0, passagem: null };
    this.cone = { v: 3, z: 0.55, alfa: 0 };
    this.camisa = { alfa: 0, onda: 0 };
    this.camera = null;
  }

  medir() {
    [this.w, this.h] = [innerWidth, innerHeight];
    for (const a of this.alvos) a.escala = 0.85;
    this.ginasio.medir(this.w, this.h, Math.min(devicePixelRatio, 2));
  }

  x(v) { return v * this.metro; }

  // Leva câmera, escala e abertura da quadra para o que a cena pede.
  filmar({ lente, retangulo, metro, abre, sol }, dura) {
    const guarda = this.metro;
    this.metro = metro;
    const alvo = enquadrar(lente(this), retangulo, this.w, this.h);
    this.metro = guarda;
    const de = { ...(this.camera ?? alvo) };
    const antes = { metro: this.camera ? this.metro : metro, abre: this.camera ? this.abre : abre, sol: this.camera ? this.sol : sol };
    animar("camera", this.camera ? dura : 0, (t) => {
      this.camera = entre(de, alvo, t);
      Object.assign(this, entre(antes, { metro, abre, sol }, t));
    });
  }

  // Põe cada bola e cada cesta no lugar. "lugar" devolve o destino de um jogador ou null para tirá-lo de cena.
  arrumar(lugar, { dura = 900, atraso = () => 0, alto = () => 0, nasce = null } = {}) {
    const passos = [];
    let total = dura;
    for (const [i, j] of this.jogadores.entries()) {
      const [b, a, vai] = [this.bolas[i], this.alvos[i], lugar(j)];
      if (!vai && b.alfa < 0.01 && a.alfa < 0.01) continue;
      if (vai && b.alfa < 0.01) {
        Object.assign(b, { v: vai.v, y: vai.r, z: vai.z, r: vai.r }, nasce?.(j, vai));
        Object.assign(a, { z: vai.z });
      }
      const fim = vai ? { alfa: 1, y: vai.r, ...vai } : { v: b.v, z: b.z, y: b.y, r: b.r, alfa: 0, aro: 0 };
      const espera = atraso(j);
      total = Math.max(total, dura + espera);
      passos.push({ b, a, fim, espera, alto: b.alfa < 0.01 || !vai ? alto(j) : 0, de: { ...b, cor: [...b.cor], az: a.z, aa: a.alfa, ar: a.r } });
    }
    animar("bolas", total, (_, t) => {
      for (const { b, a, fim, espera, alto: h, de } of passos) {
        const k0 = limitar((t * total - espera) / dura, 0, 1);
        const k = h ? k0 : suave(k0);
        const v = de.v + (fim.v - de.v) * k;
        b.giro -= ((v - b.v) * this.metro) / b.r;
        b.v = v;
        b.z = de.z + (fim.z - de.z) * k;
        b.y = de.y + (fim.y - de.y) * k + h * 4 * k * (1 - k);
        b.r = de.r + (fim.r - de.r) * k;
        b.alfa = h ? limitar(k0 * 8, 0, 1) * fim.alfa : de.alfa + (fim.alfa - de.alfa) * k;
        if (fim.cor) b.cor = de.cor.map((c, n) => c + (fim.cor[n] - c) * k);
        a.z = de.az + (fim.z - de.az) * k;
        a.alfa = de.aa + ((fim.aro ?? 1) - de.aa) * suave(limitar((t * total) / 700, 0, 1));
        a.r = de.ar + ((fim.raioAro ?? 0.37) - de.ar) * k;
      }
    });
  }

  // Só a cesta do jogador escolhido fica de pé. As outras são baixas e não tapam ninguém.
  erguer(j) {
    const de = this.alvos.map((a) => a.pe);
    animar("erguer", 450, (t) => this.alvos.forEach((a, i) => { a.pe = de[i] + ((a.j === j ? 1 : 0) - de[i]) * t; }));
  }

  pintar() {
    if (!this.camera) return;
    const { cesta, cone, camisa, foco } = this;
    this.m = matriz(this.camera, this.w, this.h);
    for (const o of [...this.bolas, ...this.alvos]) o.x = this.x(o.v);
    const fios = [];
    const fio = (p, r, cor, alfa, g) => fios.push({ p, r, cor, alfa, g });
    if (this.linha.alfa > 0.01) {
      const p = this.linha.pontos;
      for (let i = 1; i < p.length; i++) fio([this.x(p[i - 1][0]), 0.02, p[i - 1][1]], [this.x(p[i][0]), 0.02, p[i][1]], VERMELHO, this.linha.alfa, 3.4);
    }
    if (this.elos > 0.01 || foco) for (const [i, b] of this.bolas.entries()) {
      const a = this.alvos[i];
      const forte = b.j === foco;
      const alfa = forte ? 0.95 : this.elos * 0.3 * a.alfa;
      if (this.elos > 0.01 && a.alfa > 0.3) fio([0, 0.02, b.z], [b.x, 0.02, b.z], GIZ, this.elos * 0.3 * a.alfa, 1.3);
      if (b.alfa < 0.3 || alfa < 0.01 || Math.abs(a.x - b.x) < 0.05) continue;
      fio([b.x, 0.02, b.z], [a.x - Math.sign(a.x - b.x) * (forte && !this.elos ? 0 : a.r), 0.02, a.z], GIZ, alfa, forte ? 2.6 : 1.3);
    }
    if (cesta.alfa > 0.01) fio([this.x(cesta.v), 0.02, 0], [this.x(cesta.v), 2.42, 0], GIZ, 0.55 * cesta.alfa, 1.4);
    for (let i = 1; i < this.rastro.length; i++) fio(this.rastro[i - 1], this.rastro[i], [0.85, 0.33, 0.1], 0.75, 2.2);
    const pe = estreita();
    this.ginasio.pintar(this.camera, {
      fim: this.x(50), abre: this.abre, hora: this.hora, sol: this.sol, fios, aros: this.alvos, baixas: this.elos, bolas: this.bolas,
      parede: pe ? [4.6, 8.6] : [9, 13],
      cesta: { x: this.x(cesta.v), alfa: cesta.alfa, passagem: cesta.passagem },
      cone: { x: this.x(cone.v), z: cone.z, alfa: cone.alfa },
      camisa: { x: pe ? -0.5 : -1.3, z: pe ? -1.05 : -0.15, giro: pe ? -1.29 : -0.2, ...camisa },
      numeros: { z: this.abre - (pe ? 0.6 : 0.47) * (1 + (this.abre - 1.45) * 0.08), tam: 0.75 + (this.abre - 1.45) * (pe ? 0.09 : 0.03), giro: pe ? -1.29 - (this.abre - 1.45) * 0.043 : 0, alfa: 1 },
    });
    this.rotular?.();
  }

  tela(p) { return projetar(this.m, this.w, this.h, p); }

  chao(px, py) {
    const p = noChao(this.m, this.camera, this.w, this.h, px, py);
    return p && { v: p[0] / this.metro, z: p[1] };
  }

  // Prende uma etiqueta a um ponto do ginásio, sem deixar sair da tela.
  colar(el, p, dx, dy, mais = 0) {
    const q = this.tela(p);
    const [lw, lh] = [el.offsetWidth, el.offsetHeight];
    const y = limitar(q.y + dy * lh + mais, 8, this.h - lh - 8);
    el.style.setProperty("--fio", "0px");
    el.style.transform = `translate(${limitar(q.x + dx * lw, 10, this.w - lw - 10).toFixed(1)}px,${y.toFixed(1)}px)`;
    return y;
  }

  // Etiqueta fora da quadra, na altura "y" da tela, com um fio até o ponto.
  pendurar(el, p, y, minimo = 10) {
    const q = this.tela(p);
    const [lw, lh] = [el.offsetWidth, el.offsetHeight];
    const x = limitar(q.x - lw / 2, minimo, this.w - lw - 10);
    const acima = y < q.y;
    const topo = limitar(acima ? y - lh : y, 8, this.h - lh - 8);
    el.style.transform = `translate(${x.toFixed(1)}px,${topo.toFixed(1)}px)`;
    el.style.setProperty("--x", `${(q.x - x).toFixed(1)}px`);
    el.style.setProperty("--y", acima ? "100%" : "auto");
    el.style.setProperty("--fio", `${Math.max(0, acima ? q.y - topo - lh : topo - q.y).toFixed(1)}px`);
    return x + lw + 8;
  }

  perto(px, py, raio) {
    let [melhor, menor] = [null, raio];
    for (const [i, b] of this.bolas.entries()) {
      if (b.alfa < 0.5) continue;
      const a = this.alvos[i];
      for (const p of a.alfa > 0.5 ? [[b.x, b.y, b.z], [a.x, 0, a.z]] : [[b.x, b.y, b.z]]) {
        const q = this.tela(p);
        const d = Math.hypot(q.x - px, q.y - py);
        if (d < menor) [melhor, menor] = [b.j, d];
      }
    }
    return melhor;
  }

  levar(nome, alvo, dura, opcoes) { levar(nome, this[nome], alvo, dura, opcoes); }
  mudar(campo, valor, dura) { levar(campo, this, { [campo]: valor }, dura); }
}
