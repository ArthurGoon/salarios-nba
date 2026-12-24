// A quadra: cada ponto é um jogador, que corre do banco para o lugar dele em cada momento da história.
import { MERCADO, NOVATO, NUMERO_DA_POSICAO, dolares, limitar, sobrenome } from "./calculos.js";
import { $, animar, elemento, semMovimento, suave } from "./comum.js";

const TINTA = "#2b1131";
const CAL = "#fffaf0";
const [PISO, TOPO] = [1e6, 53e6];
const MARCAS = [1e6, 2e6, 5e6, 10e6, 20e6, 50e6];
const daFila = (j) => (30.6 - j.escolha) / 30.2; // a 1ª escolha fica à direita
const doJogo = (j) => Math.log(j.sugerido / PISO) / Math.log(TOPO / PISO);
const emDolar = (v) => Math.log(v / PISO) / Math.log(TOPO / PISO);

// Cada momento diz quem joga, o eixo x e o y de cada um. "nomes" são os casos rotulados na quadra.
const MOMENTOS = [
  { joga: (j) => j.fase === NOVATO, x: daFila, y: (j) => j.salario, eixo: "fila", turmas: true, nomes: [] },
  { joga: (j) => j.fase === NOVATO, x: doJogo, y: (j) => j.salario, eixo: "jogo", nomes: ["LaMelo Ball", "Desmond Bane", "James Wiseman"] },
  { joga: (j) => j.fase === MERCADO, x: doJogo, y: (j) => j.salario, eixo: "jogo", nomes: ["Stephen Curry", "Duncan Robinson", "Dennis Schröder"] },
  { joga: (j) => j.seguinte !== null, x: doJogo, y: (j) => j.seguinte, eixo: "jogo", salto: true, nomes: ["Desmond Bane", "James Wiseman"] },
];

export function criarQuadra(jogadores, aoEscolher) {
  const tela = $("quadra");
  const g = tela.getContext("2d");
  const dica = $("dica");
  const pontos = jogadores.map((j) => ({ j, x: 0, y: 0, r: 0, joga: false }));
  let [L, A, campo, banco] = [0, 0, null, null];
  let [momento, escolhido, sobre, fase, parar] = [0, null, null, 1, () => {}];

  const naQuadra = (u, valor) => [campo.x + u * campo.l, campo.y + (1 - emDolar(valor)) * campo.a];

  function medir() {
    const escala = Math.min(2, devicePixelRatio || 1);
    if (tela.clientHeight < 200) return; // ainda sem estilo ou em janela minúscula
    [L, A] = [tela.clientWidth, tela.clientHeight];
    tela.width = L * escala;
    tela.height = A * escala;
    g.setTransform(escala, 0, 0, escala, 0, 0);
    const estreito = L < 600;
    const fundo = estreito ? 104 : 112;
    campo = { x: 34, y: 30, l: L - 48, a: A - 30 - fundo };
    banco = { x: 34, y: A - (estreito ? 32 : 44), l: L - 48, passo: estreito ? 6.4 : 9, r: estreito ? 1.9 : 2.7 };
    alvos();
    for (const p of pontos) [p.x, p.y, p.r] = [p.fx, p.fy, p.fr];
    fase = 1;
    pintar();
  }

  function alvos() {
    const m = MOMENTOS[momento];
    const porFila = Math.floor(banco.l / banco.passo);
    let sentados = 0;
    for (const p of pontos) {
      p.joga = m.joga(p.j);
      if (p.joga) {
        [p.fx, p.fy] = naQuadra(m.x(p.j), m.y(p.j));
        p.fr = L < 600 ? 4.4 : 6.2;
        if (m.salto) p.meio = naQuadra(m.x(p.j), p.j.salario)[1];
      } else {
        const k = sentados++;
        p.fx = banco.x + ((k % porFila) + 0.5) * banco.passo;
        p.fy = banco.y + Math.floor(k / porFila) * banco.passo;
        p.fr = banco.r;
      }
    }
    return sentados;
  }

  function mudar(novo) {
    if (novo === momento) return;
    parar();
    momento = novo;
    if (!campo) return;
    sobre = null;
    for (const p of pontos) [p.dx, p.dy, p.dr] = [p.x, p.y, p.r];
    alvos();
    const salto = MOMENTOS[momento].salto;
    parar = animar(salto ? 1700 : 1000, (t) => {
      fase = t;
      for (const p of pontos) {
        const espera = ((p.j.i * 37) % 100) / 100;
        const ida = salto ? limitar(t / 0.5 - espera * 0.25, 0, 1) : limitar(t * 1.4 - espera * 0.4, 0, 1);
        const e = suave(limitar(ida / (salto ? 0.75 : 1), 0, 1));
        const y = p.joga && salto ? p.meio : p.fy;
        p.x = p.dx + (p.fx - p.dx) * e;
        p.y = p.dy + (y - p.dy) * e;
        p.r = p.dr + (p.fr - p.dr) * e;
        if (p.joga && salto) p.y += (p.fy - p.meio) * suave(limitar((t - 0.5) / 0.4 - espera * 0.25, 0, 1));
      }
      if (t === 1) for (const p of pontos) [p.x, p.y, p.r] = [p.fx, p.fy, p.fr];
      pintar();
    });
  }

  function texto(t, x, y, { fonte = "15px Lato", lado = "left", cor = TINTA, contorno = false } = {}) {
    g.font = fonte;
    g.textAlign = lado;
    if (contorno) {
      g.lineWidth = 5;
      g.lineJoin = "round";
      g.strokeStyle = "#ecd0a0";
      g.strokeText(t, x, y);
    }
    g.fillStyle = cor;
    g.fillText(t, x, y);
  }

  // Marcação de uma quadra de verdade, como tinta gasta sob os dados.
  function pintarPiso({ x, y, l, a }) {
    g.save();
    g.beginPath();
    g.rect(x, y, l, a);
    g.clip();
    g.fillStyle = "rgba(150,52,28,.13)";
    g.strokeStyle = "rgba(150,52,28,.26)";
    g.lineWidth = 2;
    const deitada = l > a;
    const [longo, curto] = deitada ? [l, a] : [a, l];
    g.translate(x, y);
    if (!deitada) g.transform(0, 1, 1, 0, 0, 0);
    const meio = curto / 2;
    for (const sentido of [1, -1]) {
      g.save();
      if (sentido < 0) {
        g.translate(longo, 0);
        g.scale(-1, 1);
      }
      g.fillRect(0, meio - curto * 0.16, longo * 0.2, curto * 0.32);
      g.beginPath();
      g.arc(longo * 0.2, meio, curto * 0.12, -Math.PI / 2, Math.PI / 2);
      g.moveTo(0, curto * 0.06);
      g.lineTo(longo * 0.1, curto * 0.06);
      g.ellipse(longo * 0.1, meio, longo * 0.2, curto * 0.44, 0, -Math.PI / 2, Math.PI / 2);
      g.lineTo(0, curto * 0.94);
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.arc(longo / 2, meio, curto * 0.12, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(longo / 2, 0);
    g.lineTo(longo / 2, curto);
    g.stroke();
    g.restore();
  }

  function pintarEixos(m) {
    const { x, y, l, a } = campo;
    pintarPiso(campo);
    g.strokeStyle = CAL;
    g.lineWidth = 4;
    g.strokeRect(x, y, l, a);
    texto("Recebe (US$ milhões)", x - 2, y - 12);
    for (const v of MARCAS) {
      const [, py] = naQuadra(0, v);
      g.fillStyle = "rgba(255,250,240,.55)";
      if (v > PISO) g.fillRect(x, py - 0.5, l, 1);
      texto(v / 1e6, x - 9, Math.min(py + 5, y + a), { lado: "right" });
    }
    const base = y + a + 20;
    if (m.eixo === "fila") {
      for (const e of L < 600 ? [30, 20, 10, 1] : [30, 25, 20, 15, 10, 5, 1]) texto(`${e}ª`, x + daFila({ escolha: e }) * l, base, { lado: "center" });
      texto("Lugar na fila do draft", x + l, base + 20, { lado: "right" });
      return;
    }
    for (const v of MARCAS) texto(v / 1e6, x + emDolar(v) * l, base, { lado: "center" });
    texto(L < 600 ? "O jogo sugere (US$ milhões)" : "O jogo sugere (US$ milhões), por estatística e idade", x + l, base + 20, { lado: "right" });
    const [[x0, y0], [x1, y1]] = [naQuadra(0, PISO), naQuadra(1, TOPO)];
    g.strokeStyle = CAL;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    const fonte = `${limitar(l * 0.05, 19, 44)}px Camisa`;
    const cor = "rgba(150,52,28,.62)";
    const recuo = limitar(l * 0.02, 8, 20);
    texto("RECEBE MAIS", x + recuo, y + recuo + limitar(l * 0.04, 15, 34), { fonte, cor });
    texto("RECEBE MENOS", x + l - recuo, y + a - recuo, { fonte, cor, lado: "right" });
  }

  function pintarTurmas() {
    for (const ano of [2019, 2020, 2021, 2022]) {
      const turma = pontos.filter((p) => p.joga && p.j.draft === ano).sort((a, b) => a.j.escolha - b.j.escolha);
      g.strokeStyle = "rgba(43,17,49,.55)";
      g.lineWidth = 1.5;
      g.beginPath();
      turma.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p.x, p.y));
      g.stroke();
    }
    const [x, y] = naQuadra(daFila({ escolha: 9.5 }), 6.6e6);
    texto(L < 600 ? "4º ano" : "Turma de 2019, no 4º ano de contrato", x - 6, y - (L < 600 ? 12 : 16), { lado: "right", fonte: "bold 15px Lato", contorno: true });
    const [x2, y2] = naQuadra(daFila({ escolha: 16 }), 3.4e6);
    texto(L < 600 ? "1º a 3º ano" : "Turmas de 2020, 2021 e 2022", x2 + 6, y2 + 30, { fonte: "bold 15px Lato", contorno: true });
  }

  function rotulo(p, forte) {
    const nome = L < 600 ? sobrenome(p.j.nome) : p.j.nome;
    const fonte = `bold ${forte ? 17 : 15}px Lato`;
    g.font = fonte;
    const largura = g.measureText(nome).width;
    const lado = p.x + largura + 24 > campo.x + campo.l ? "right" : "left";
    const dx = (forte ? 19 : 11) * (lado === "left" ? 1 : -1);
    if (!forte) return texto(nome, p.x + dx, p.y + 5, { fonte, lado, contorno: true });
    g.fillStyle = TINTA;
    g.fillRect(p.x + dx - (lado === "left" ? 7 : largura + 7), p.y - 13, largura + 14, 27);
    texto(nome, p.x + dx, p.y + 6, { fonte, lado, cor: CAL });
  }

  function ficha(p) {
    g.fillStyle = TINTA;
    g.strokeStyle = CAL;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(p.x, p.y, 13, 0, 7);
    g.fill();
    g.stroke();
    texto(NUMERO_DA_POSICAO[p.j.posicao], p.x + 0.5, p.y + 6, { fonte: "17px Camisa", lado: "center", cor: CAL });
  }

  function pintar() {
    if (!campo) return;
    const m = MOMENTOS[momento];
    g.clearRect(0, 0, L, A);
    pintarEixos(m);
    if (m.salto) {
      // a nuvem de quem já negociou fica ao fundo, e o rastro liga o salário de novato ao seguinte
      g.fillStyle = "rgba(43,17,49,.17)";
      for (const { j } of pontos) {
        if (j.fase !== MERCADO) continue;
        const [x, y] = naQuadra(doJogo(j), j.salario);
        g.beginPath();
        g.arc(x, y, 4.5, 0, 7);
        g.fill();
      }
      if (fase > 0.5) {
        g.strokeStyle = "rgba(43,17,49,.5)";
        g.lineWidth = 1.5;
        g.beginPath();
        for (const p of pontos) {
          if (!p.joga) continue;
          g.moveTo(p.x, p.meio);
          g.lineTo(p.x, p.y);
        }
        g.stroke();
      }
    }
    if (m.turmas && fase > 0.98) pintarTurmas();
    g.strokeStyle = CAL;
    g.lineWidth = 1.3;
    for (const p of pontos) {
      g.fillStyle = p.joga ? TINTA : "rgba(43,17,49,.5)";
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, 7);
      g.fill();
      if (p.joga) g.stroke();
    }
    const fora = pontos.filter((p) => !p.joga).length;
    const eleito = pontos.find((p) => p.j === escolhido);
    const sentado = eleito && !eleito.joga ? `, com ${eleito.j.nome}` : "";
    texto(`No banco: ${fora} jogadores${sentado}`, banco.x, banco.y - 9);
    if (sentado) {
      g.lineWidth = 2;
      g.fillStyle = TINTA;
      g.beginPath();
      g.arc(eleito.x, eleito.y, 6, 0, 7);
      g.fill();
      g.stroke();
    }
    if (fase > 0.98) {
      for (const p of pontos) if (p.joga && p !== eleito && p !== sobre && m.nomes.includes(p.j.nome)) rotulo(p);
    }
    if (sobre && sobre !== eleito) {
      g.lineWidth = 3;
      g.beginPath();
      g.arc(sobre.x, sobre.y, 10, 0, 7);
      g.stroke();
    }
    if (eleito?.joga) {
      ficha(eleito);
      rotulo(eleito, true);
    }
  }

  function perto(e) {
    const r = tela.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    let [melhor, menor] = [null, 26 ** 2];
    for (const p of pontos) {
      const d = p.joga ? (p.x - x) ** 2 + (p.y - y) ** 2 : Infinity;
      if (d < menor) [menor, melhor] = [d, p];
    }
    return melhor;
  }

  function mostrarDica(p) {
    const r = tela.getBoundingClientRect();
    const linhas = [`Recebe ${dolares(p.j.salario)}, o jogo sugere ${dolares(p.j.sugerido)}`];
    if (MOMENTOS[momento].eixo === "fila") linhas.push(`${p.j.escolha}ª escolha de ${p.j.draft}`);
    if (MOMENTOS[momento].salto) linhas.push(`Fora da tabela, ${dolares(p.j.seguinte)}`);
    dica.replaceChildren(elemento("b", p.j.nome), ...linhas.map((t) => elemento("span", t)));
    dica.hidden = false;
    const { width, height } = dica.getBoundingClientRect();
    dica.style.left = `${limitar(r.left + p.x - width / 2, 8, innerWidth - width - 8)}px`;
    const acima = r.top + p.y - height - 16;
    dica.style.top = `${acima < 60 ? r.top + p.y + 18 : acima}px`;
  }

  const largar = () => {
    dica.hidden = true;
    if (sobre) {
      sobre = null;
      if (fase === 1) pintar();
    }
  };
  tela.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const p = perto(e);
    tela.style.cursor = p ? "pointer" : "";
    if (p === sobre) return;
    if (!p) return largar();
    sobre = p;
    mostrarDica(p);
    if (fase === 1) pintar();
  });
  tela.addEventListener("pointerleave", largar);
  tela.addEventListener("click", (e) => {
    const p = perto(e);
    if (p) aoEscolher(p.j);
  });
  addEventListener("scroll", largar, { passive: true });

  // A rolagem escolhe o momento: vale o passo que cruza a linha de leitura.
  const passos = [...document.querySelectorAll(".passo")];
  const botoes = [...document.querySelectorAll("#momentos button")];
  function acompanhar() {
    const estreito = innerWidth < 900;
    const linha = innerHeight * (estreito ? 0.86 : 0.6);
    let atual = 0;
    passos.forEach((p, i) => { if (p.getBoundingClientRect().top < linha) atual = i; });
    passos.forEach((p, i) => p.classList.toggle("ativo", i === atual));
    botoes.forEach((b, i) => b.setAttribute("aria-pressed", i === atual));
    mudar(atual);
  }
  addEventListener("scroll", acompanhar, { passive: true });
  botoes.forEach((b, i) => b.addEventListener("click", () => {
    passos[i].scrollIntoView({ block: innerWidth < 900 ? "end" : "center", behavior: semMovimento() ? "auto" : "smooth" });
  }));

  new ResizeObserver(() => { parar(); medir(); }).observe(tela);
  acompanhar();
  return (j) => {
    escolhido = j;
    pintar();
  };
}
