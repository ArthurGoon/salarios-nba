// O mesmo ginásio em canvas 2D, para navegador sem WebGL 2. Mais simples, com a mesma informação.
import { matriz, projetar } from "./camera.js";
import { ARO_ALTURA, ARO_RAIO, rede, TABELA } from "./malha.js";

const rgb = (c, a = 1) => `rgba(${c.map((v) => Math.round(v * 255)).join()},${a})`;
const [MADEIRA, PETROLEO, GIZ, VERMELHO] = ["#e9c083", "#1c7a72", "#fdf7e3", "#e6421c"];

export class Ginasio2D {
  constructor(tela) {
    Object.assign(this, { tela, g: tela.getContext("2d"), figuras: {}, simples: true });
  }

  medir(w, h, dpr) {
    Object.assign(this, { w, h, dpr });
    [this.tela.width, this.tela.height] = [Math.round(w * dpr), Math.round(h * dpr)];
  }

  figura(nome, fonte) { this.figuras[nome] = fonte; }

  caminho(pontos, fecha = true) {
    const { g } = this;
    g.beginPath();
    pontos.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...this.em(p)));
    if (fecha) g.closePath();
  }

  em(p) {
    const q = projetar(this.m, this.w, this.h, p);
    return [q.x, q.y];
  }

  area(pontos, cor) {
    this.caminho(pontos);
    this.g.fillStyle = cor;
    this.g.fill();
  }

  traco(pontos, cor, larga, fecha = false) {
    this.caminho(pontos, fecha);
    Object.assign(this.g, { strokeStyle: cor, lineWidth: larga });
    this.g.stroke();
  }

  roda(x, y, z, r) {
    return Array.from({ length: 28 }, (_, i) => [x + Math.cos((i / 14) * Math.PI) * r, y, z + Math.sin((i / 14) * Math.PI) * r]);
  }

  pintar(camera, e) {
    const { g, w, h } = this;
    this.m = matriz(camera, w, h);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.globalAlpha = 1;
    const ceu = camera.el < 25 ? this.em([e.fim / 2, 0, -13])[1] : -1; // vista de cima, a parede sai do quadro
    g.fillStyle = "#d3e6dd";
    g.fillRect(0, 0, w, h);
    g.fillStyle = PETROLEO;
    g.fillRect(0, ceu - 46, w, 46);
    g.fillStyle = MADEIRA;
    g.fillRect(0, ceu, w, h);
    const [x0, x1] = [-0.45, e.fim + 0.45];
    const faixa = [[x0, 0, -e.abre], [x1, 0, -e.abre], [x1, 0, e.abre], [x0, 0, e.abre]];
    this.area(faixa, PETROLEO);
    this.traco(faixa, GIZ, 3, true);
    g.fillStyle = GIZ;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 0; i <= 5; i++) {
      const x = (i * e.fim) / 5;
      this.traco([[x, 0, -e.abre], [x, 0, e.abre]], GIZ, 2);
      const q = projetar(this.m, w, h, [x, 0, e.numeros.z]);
      g.font = `${Math.max(14, e.numeros.tam * q.m * 0.8)}px Camisa`;
      g.fillText(String(i * 10), q.x, q.y);
    }
    for (const f of e.fios) this.traco([f.p, f.r], rgb(f.cor, f.alfa), f.g);
    for (const a of e.aros) if (a.alfa > 0.02) {
      g.globalAlpha = a.alfa;
      this.traco(this.roda(a.x, 0, a.z, a.r * 0.85), VERMELHO, 3, true);
    }
    g.globalAlpha = 1;
    if (e.cone.alfa > 0.02) this.area([[e.cone.x - 0.24, 0, e.cone.z], [e.cone.x + 0.24, 0, e.cone.z], [e.cone.x, 0.7, e.cone.z]], "#ffc21a");
    this.camisa(e.camisa);
    if (e.cesta.alfa > 0.02) this.cesta(e.cesta);
    const { olho } = this.m;
    const longe = (b) => Math.hypot(b.x - olho[0], b.y - olho[1], b.z - olho[2]);
    for (const b of e.bolas.filter((o) => o.alfa > 0.02).sort((a, c) => longe(c) - longe(a))) {
      const q = projetar(this.m, w, h, [b.x, b.y, b.z]);
      g.globalAlpha = b.alfa;
      g.beginPath();
      g.arc(q.x, q.y, b.r * q.m, 0, 7);
      g.fillStyle = rgb(b.cor);
      g.strokeStyle = "rgba(40,15,8,.7)";
      g.lineWidth = 1;
      g.fill();
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  camisa(c) {
    if (c.alfa < 0.02 || !this.figuras.camisa) return;
    const q = projetar(this.m, this.w, this.h, [c.x, 1.62, c.z]);
    const [lw, lh] = [1.46 * q.m, 1.8 * q.m];
    this.g.globalAlpha = c.alfa;
    this.traco([[c.x, 0, c.z], [c.x, 1.6, c.z]], "#4a5958", 3);
    this.g.drawImage(this.figuras.camisa, q.x - lw / 2, q.y - lh / 2, lw, lh);
    this.g.globalAlpha = 1;
  }

  cesta({ x, alfa, passagem }) {
    this.g.globalAlpha = alfa;
    const t = x + TABELA;
    this.traco([[t + 1.7, 0, 0], [t + 1, 2.9, 0], [t, 3.4, 0]], "#0a4a48", 9);
    const tabela = [[t, 2.88, -0.98], [t, 2.88, 0.98], [t, 4.02, 0.98], [t, 4.02, -0.98]];
    this.area(tabela, "rgba(245,252,250,.6)");
    this.traco(tabela, "#fdfaf0", 3, true);
    for (const [p, r] of rede(x, passagem)) this.traco([p, r], "rgba(255,253,245,.9)", 1);
    this.traco(this.roda(x, ARO_ALTURA, 0, ARO_RAIO), VERMELHO, 4, true);
    this.g.globalAlpha = 1;
  }
}
