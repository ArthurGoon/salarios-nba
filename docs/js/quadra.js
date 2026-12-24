// A quadra: cada ponto é um jogador, que corre do banco para o lugar dele em cada momento da história.
import { MERCADO, NOVATO, NUMERO_DA_POSICAO, dolares, limitar, sobrenome } from "./calculos.js";
import { $, animar, elemento, semMovimento, suave } from "./comum.js";
import { criarCena } from "./cena.js";

const [TINTA, FERRUGEM, CAL] = ["#2b1131", "#96341c", "#fffaf0"];
const [PISO, TOPO] = [1e6, 53e6];
const MARCAS = [1e6, 2e6, 5e6, 10e6, 20e6, 50e6];
const daFila = (j) => (30.6 - j.escolha) / 30.2; // a 1ª escolha fica à direita
const emDolar = (v) => Math.log(v / PISO) / Math.log(TOPO / PISO);
const doJogo = (j) => emDolar(j.sugerido);
const trecho = (t, de, ate) => limitar((t - de) / (ate - de), 0, 1);

// Cada momento diz quem joga, quem fica só como sombra e onde. "nomes" são os casos rotulados.
const MOMENTOS = [
  { joga: (j) => j.fase === NOVATO, x: daFila, y: (j) => j.salario, eixo: "fila", nomes: [] },
  { joga: (j) => j.fase === NOVATO, x: doJogo, y: (j) => j.salario, eixo: "jogo", nomes: ["LaMelo Ball", "Desmond Bane", "James Wiseman"] },
  { joga: (j) => j.fase === MERCADO, x: doJogo, y: (j) => j.salario, eixo: "jogo", nomes: ["Rudy Gobert", "Duncan Robinson", "Dennis Schröder"] },
  { joga: (j) => j.seguinte !== null, sombra: (j) => j.fase === MERCADO, x: doJogo, y: (j) => j.seguinte, eixo: "jogo", salto: true, nomes: ["Tyrese Haliburton", "James Wiseman"] },
];

export function criarQuadra(jogadores, aoEscolher) {
  const tela = $("quadra");
  const g = tela.getContext("2d");
  const dica = $("dica");
  const cena = criarCena(jogadores);
  const pontos = jogadores.map((j) => ({ j, x: 0, y: 0, r: 0, alfa: 1, joga: false }));
  let [L, A, campo, banco, rotulos] = [0, 0, null, null, []];
  let saida = null; // onde o nome do escolhido estava antes da troca de momento
  let [momento, anterior, escolhido, sobre, fase, parar] = [0, 0, null, null, 1, () => {}];
  const estreita = () => L < 600;

  const naQuadra = (u, valor) => [campo.x + u * campo.l, campo.y + (1 - emDolar(valor)) * campo.a];

  function medir() {
    if (tela.clientHeight < 200) return; // ainda sem estilo ou em janela minúscula
    const escala = Math.min(2, devicePixelRatio || 1);
    [L, A] = [tela.clientWidth, tela.clientHeight];
    tela.width = L * escala;
    tela.height = A * escala;
    g.setTransform(escala, 0, 0, escala, 0, 0);
    const topo = estreita() ? 34 : 50;
    campo = { x: 34, y: topo, l: L - 48, a: A - topo - (estreita() ? 104 : 116) };
    banco = { x: 34, y: A - (estreita() ? 32 : 44), l: L - 48, passo: estreita() ? 4.6 : 9, r: estreita() ? 1.6 : 2.7 };
    alvos();
    for (const p of pontos) [p.x, p.y, p.r, p.alfa] = [p.fx, p.fy, p.fr, p.fa];
    fase = 1;
    pintar();
  }

  function alvos() {
    const m = MOMENTOS[momento];
    const porFila = Math.floor(banco.l / banco.passo);
    let sentados = 0;
    for (const p of pontos) {
      p.joga = m.joga(p.j);
      p.sombra = !p.joga && Boolean(m.sombra?.(p.j));
      p.fa = p.sombra ? 0.2 : p.joga ? 1 : 0.5;
      if (p.joga || p.sombra) {
        [p.fx, p.fy] = naQuadra(m.x(p.j), p.sombra ? p.j.salario : m.y(p.j));
        p.fr = estreita() ? 4.2 : 6.2;
        p.meio = naQuadra(m.x(p.j), p.j.salario)[1];
        p.cor = m.eixo === "jogo" && (p.sombra ? p.j.salario : m.y(p.j)) > p.j.sugerido ? FERRUGEM : TINTA;
      } else {
        const k = sentados++;
        p.fx = banco.x + ((k % porFila) + 0.5) * banco.passo;
        p.fy = banco.y + Math.floor(k / porFila) * banco.passo;
        p.fr = banco.r;
        p.cor = TINTA;
      }
    }
    posicionarRotulos(m);
  }

  // "Recebe mais" e "Recebe menos", nos cantos da quadra
  function letreiroDoCanto() {
    const corpo = limitar(campo.l * 0.05, 19, 42);
    g.font = `${corpo}px Camisa`;
    return { corpo, recuo: limitar(campo.l * 0.022, 9, 20), largura: g.measureText("RECEBE MENOS").width };
  }

  // Cada nome vai para o lugar, em volta do ponto, em que cobre menos pontos.
  function posicionarRotulos(m) {
    const corpo = 15;
    const jogam = pontos.filter((p) => p.joga || p.sombra);
    const eleito = jogam.find((p) => p.j === escolhido);
    rotulos = [];
    const caixas = [];
    if (m.salto) {
      const placar = cena.ocupa(campo);
      caixas.push({ ...placar, h: placar.h + 34 });
    }
    if (m.eixo === "jogo") {
      const { corpo: alto, recuo, largura } = letreiroDoCanto();
      caixas.push({ x: campo.x + campo.l - recuo - largura, y: campo.y + campo.a - recuo - alto, w: largura, h: alto });
    }
    const comNome = [eleito, ...m.nomes.map((n) => jogam.find((q) => q.j.nome === n && q !== eleito))].filter(Boolean);
    for (const p of comNome) {
      const forte = p === eleito;
      const nome = estreita() ? sobrenome(p.j.nome) : p.j.nome;
      g.font = `bold ${forte ? 18 : corpo}px Lato`;
      const [w, h] = [g.measureText(nome).width + (forte ? 18 : 6), forte ? 29 : 20];
      let melhor = null;
      for (const raio of forte ? [17, 34, 54] : [22, 38, 56]) {
        for (let a = 0; a < 16; a++) {
          const [cx, cy] = [Math.cos((a * Math.PI) / 8), Math.sin((a * Math.PI) / 8)];
          const [px, py] = [p.fx + cx * raio, p.fy + cy * raio];
          const caixa = { x: cx > 0.3 ? px : cx < -0.3 ? px - w : px - w / 2, y: cy > 0.3 ? py : cy < -0.3 ? py - h : py - h / 2, w, h, px, py };
          const dentro = caixa.x > campo.x + 5 && caixa.x + w < campo.x + campo.l - 5 && caixa.y > campo.y + 5 && caixa.y + h < campo.y + campo.a - 5;
          const bate = (c) => caixa.x < c.x + c.w + 4 && c.x < caixa.x + w + 4 && caixa.y < c.y + c.h + 4 && c.y < caixa.y + h + 4;
          const cobertos = jogam.filter((q) => q !== p && bate({ x: q.fx - 5, y: q.fy - 5, w: 10, h: 10 }));
          const pesos = cobertos.reduce((s, q) => s + (comNome.includes(q) ? 40 : 6), 0);
          const custo = (dentro ? 0 : 9999) + caixas.filter(bate).length * 60 + pesos + raio / 8 + Math.abs(cy) * 2;
          if (!melhor || custo < melhor.custo) melhor = { ...caixa, custo };
        }
      }
      if (!forte && melhor.custo > (estreita() ? 24 : 60)) continue;
      caixas.push(melhor);
      rotulos.push({ p, nome, forte, ...melhor });
    }
  }

  function mudar(novo) {
    if (novo === momento) return;
    parar();
    [anterior, momento] = [momento, novo];
    sobre = null;
    const { salto } = MOMENTOS[momento];
    cena.mostrar(salto);
    if (!campo) return;
    saida = rotulos.find((r) => r.forte) ?? null;
    if (saida) saida = distanciaDoPonto(saida);
    for (const p of pontos) [p.dx, p.dy, p.dr, p.da] = [p.x, p.y, p.r, p.alfa];
    alvos();
    // No último momento, quem estava no banco entra primeiro com o salário de novato e só depois salta.
    parar = animar(salto ? 2300 : 1100, (t) => {
      fase = t;
      for (const p of pontos) {
        const espera = ((p.j.i * 37) % 100) / 100;
        const e = suave(salto ? trecho(t, espera * 0.12, 0.3 + espera * 0.12) : trecho(t, espera * 0.28, 0.66 + espera * 0.28));
        const y = p.joga && salto ? p.meio : p.fy;
        p.x = p.dx + (p.fx - p.dx) * e;
        p.y = p.dy + (y - p.dy) * e;
        p.r = p.dr + (p.fr - p.dr) * e;
        p.alfa = p.da + (p.fa - p.da) * e;
        if (p.joga && salto) p.y += (p.fy - p.meio) * suave(trecho(t, 0.52 + espera * 0.1, 0.86 + espera * 0.1));
      }
      if (t === 1) for (const p of pontos) [p.x, p.y, p.r, p.alfa] = [p.fx, p.fy, p.fr, p.fa];
      pintar();
    });
  }

  function texto(t, x, y, { fonte = "15px Lato", lado = "left", cor = TINTA, contorno = false } = {}) {
    g.font = fonte;
    g.textAlign = lado;
    if (contorno) {
      g.lineWidth = 6;
      g.lineJoin = "round";
      g.strokeStyle = "#ecd2a6";
      g.strokeText(t, x, y);
    }
    g.fillStyle = cor;
    g.fillText(t, x, y);
  }

  function risco(x0, y0, x1, y1, cor, largura) {
    g.strokeStyle = cor;
    g.lineWidth = largura;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }

  // Marcação de uma quadra de verdade, como tinta gasta sob os dados.
  function pintarPiso({ x, y, l, a }) {
    g.save();
    g.beginPath();
    g.rect(x, y, l, a);
    g.clip();
    g.fillStyle = "rgba(150,52,28,.09)";
    g.strokeStyle = "rgba(150,52,28,.16)";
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

  function pintarFila() {
    const { x, y, l, a } = campo;
    for (const e of estreita() ? [30, 20, 10, 1] : [30, 25, 20, 15, 10, 5, 1]) texto(`${e}ª`, x + daFila({ escolha: e }) * l, y + a + 21, { lado: "center" });
    texto(estreita() ? "Ordem de escolha no draft" : "Ordem de escolha no draft, da última à primeira", x + l, y + a + 42, { lado: "right" });
  }

  // traço: quanto da linha de igualdade já foi pintado
  function pintarJogo(traco) {
    const { x, y, l, a } = campo;
    for (const v of MARCAS) texto(v / 1e6, x + emDolar(v) * l, y + a + 21, { lado: "center" });
    texto(estreita() ? "O jogo sugere (US$ milhões)" : "O jogo sugere (US$ milhões), por estatísticas e idade", x + l, y + a + 42, { lado: "right" });
    const [x1, y1] = [x + l * traco, y + a - a * traco];
    risco(x, y + a, x1, y1, TINTA, 7);
    risco(x, y + a, x1, y1, CAL, 4);
    const { corpo, recuo } = letreiroDoCanto();
    const fonte = `${corpo}px Camisa`;
    if (MOMENTOS[momento].salto) {
      const { h } = cena.ocupa(campo);
      texto("RECEBE MAIS", x + recuo, y + h + (estreita() ? 14 : 26), { fonte: `${estreita() ? 16 : 26}px Camisa`, cor: FERRUGEM, contorno: true });
    } else texto("RECEBE MAIS", x + recuo, y + recuo + corpo * 0.72, { fonte, cor: FERRUGEM });
    texto("RECEBE MENOS", x + l - recuo, y + a - recuo, { fonte, lado: "right" });
  }

  function pintarIgualdade({ x, y, l, a }) {
    g.save();
    g.translate(x + l * 0.055, y + a * 0.945);
    g.rotate(-Math.atan2(a, l));
    texto("recebe = o jogo sugere", 0, 24, { fonte: "bold 15px Lato", contorno: true });
    g.restore();
  }

  function pintarEixos() {
    const { x, y, l, a } = campo;
    pintarPiso(campo);
    const titulo = !MOMENTOS[momento].salto ? estreita() ? "Recebe (US$ mi)" : "Recebe (US$ milhões)" : l < 580 ? "Passou a receber" : "Passou a receber (US$ milhões de 2022-23)";
    texto(titulo, x - 2, y - 12);
    for (const v of MARCAS) {
      const [, py] = naQuadra(0, v);
      if (v > PISO) risco(x, py, x + l, py, "rgba(255,250,240,.6)", 1);
      texto(v / 1e6, x - 9, Math.min(py + 5, y + a), { lado: "right" });
    }
    const eixos = { fila: pintarFila, jogo: pintarJogo };
    const [de, para] = [MOMENTOS[anterior].eixo, MOMENTOS[momento].eixo];
    if (de === para) eixos[para](1);
    else {
      g.globalAlpha = 1 - trecho(fase, 0, 0.18);
      if (fase < 0.18) eixos[de](1);
      g.globalAlpha = trecho(fase, 0.18, 0.4);
      eixos[para](suave(trecho(fase, 0.2, 0.75)));
      g.globalAlpha = 1;
    }
    g.strokeStyle = CAL;
    g.lineWidth = 4;
    g.strokeRect(x, y, l, a);
  }

  function pintarTurmas() {
    for (const ano of [2019, 2020, 2021, 2022]) {
      const turma = pontos.filter((p) => p.joga && p.j.contrato === ano).sort((a, b) => a.j.escolha - b.j.escolha);
      g.strokeStyle = "rgba(43,17,49,.55)";
      g.lineWidth = 1.5;
      g.beginPath();
      turma.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p.x, p.y));
      g.stroke();
    }
    const [x, y] = naQuadra(daFila({ escolha: 11 }), 6.6e6);
    texto(estreita() ? "4º ano" : "Quem está no 4º ano de contrato", x, y - 12, { lado: "right", fonte: "bold 15px Lato", contorno: true });
    const [x2, y2] = naQuadra(daFila({ escolha: 17 }), 2.4e6);
    texto(estreita() ? "1º a 3º ano" : "Do 1º ao 3º ano", x2, y2 + 6, { fonte: "bold 15px Lato", contorno: true });
  }

  function pintarNumero(p) {
    texto(NUMERO_DA_POSICAO[p.j.posicao], p.x + 0.5, p.y + 6, { fonte: "17px Camisa", lado: "center", cor: CAL });
  }

  // Durante o movimento, vale o lado da linha em que o ponto está naquele quadro.
  function corDe(p) {
    if (fase === 1) return p.cor;
    const { x, y, l, a } = campo;
    if (MOMENTOS[momento].eixo === "fila" || (MOMENTOS[anterior].eixo === "fila" && fase < 0.5)) return TINTA;
    return p.y < y + a - ((p.x - x) / l) * a ? FERRUGEM : TINTA;
  }

  const distanciaDoPonto = ({ p, x, y, px, py }) => [x - p.fx, y - p.fy, px - p.fx, py - p.fy];

  function pintarRotulo(r) {
    // o nome acompanha o ponto e desliza do lado antigo para o novo
    const { p, nome, forte, w, h } = r;
    const perto = distanciaDoPonto(r);
    const ate = forte && saida ? suave(fase) : 1;
    const [x, y, px, py] = perto.map((d, i) => (i % 2 ? p.y : p.x) + (ate < 1 ? saida[i] + (d - saida[i]) * ate : d));
    const soNumero = forte && p.joga && estreita() && MOMENTOS[momento].salto;
    if (!soNumero) risco(p.x, p.y, px, py, TINTA, forte ? 3 : 1.5);
    g.beginPath();
    g.arc(p.x, p.y, forte ? 13 : 8, 0, 7);
    g.fillStyle = corDe(p);
    g.fill();
    g.strokeStyle = CAL;
    g.lineWidth = 3;
    g.stroke();
    if (soNumero) return pintarNumero(p); // no celular, o nome já está no placar da cena
    if (!forte) return texto(nome, x + 3, y + 15, { fonte: "bold 15px Lato", contorno: true });
    pintarNumero(p);
    g.fillStyle = TINTA;
    g.fillRect(x, y, w, h);
    texto(nome, x + 9, y + 21, { fonte: "bold 18px Lato", cor: CAL });
  }

  function pintarPonto(p) {
    g.globalAlpha = p.alfa;
    g.fillStyle = corDe(p);
    g.beginPath();
    g.arc(p.x, p.y, p.r, 0, 7);
    g.fill();
    if (p.joga) g.stroke();
  }

  function pintar() {
    if (!campo) return;
    const m = MOMENTOS[momento];
    g.clearRect(0, 0, L, A);
    pintarEixos();
    if (m.eixo === "fila") {
      g.globalAlpha = trecho(fase, 0.85, 1);
      pintarTurmas();
      g.globalAlpha = 1;
    }
    if (m.salto && fase > 0.5) for (const p of pontos) if (p.joga) risco(p.x, p.meio, p.x, p.y, "rgba(43,17,49,.5)", 1.5);
    g.strokeStyle = CAL;
    g.lineWidth = 1.3;
    for (const p of pontos) if (!p.joga) pintarPonto(p);
    for (const p of pontos) if (p.joga) pintarPonto(p);
    g.globalAlpha = 1;
    const eleito = pontos.find((p) => p.j === escolhido);
    const fora = pontos.filter((p) => !p.joga && !p.sombra);
    const sentado = fora.includes(eleito) ? `, com ${estreita() ? sobrenome(eleito.j.nome) : eleito.j.nome}` : "";
    texto(`Fora deste gráfico: ${fora.length} jogadores${sentado}`, banco.x, banco.y - 9);
    if (!estreita()) texto("Clique em um ponto para trocar o jogador", campo.x, campo.y + campo.a + 42, { fonte: "bold 15px Lato" });
    if (sobre && sobre.j !== escolhido) {
      g.strokeStyle = CAL;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(sobre.x, sobre.y, 10, 0, 7);
      g.stroke();
    }
    g.globalAlpha = m.salto ? trecho(fase, 0.3, 0.45) : trecho(fase, 0.84, 1);
    if (m.eixo === "jogo" && !estreita()) pintarIgualdade(campo);
    for (const r of [...rotulos].reverse()) {
      if (r.forte && saida) g.globalAlpha = 1;
      if (r.forte || !m.salto || fase === 1) pintarRotulo(r);
    }
    g.globalAlpha = 1;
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
    if (MOMENTOS[momento].salto) linhas.push(`Contrato seguinte, em valores de 2022-23: ${dolares(p.j.seguinte)}`);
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
    const linha = innerHeight * (estreito ? 0.86 : 0.62);
    let atual = 0;
    passos.forEach((p, i) => { if (p.getBoundingClientRect().top < linha) atual = i; });
    passos.forEach((p, i) => p.classList.toggle("ativo", i === atual));
    botoes.forEach((b, i) => b.setAttribute("aria-pressed", i === atual));
    mudar(atual);
    const dentro = $("quadra").getBoundingClientRect().bottom > innerHeight * 0.4;
    document.dispatchEvent(new CustomEvent("momento", { detail: Boolean(MOMENTOS[atual].salto) && dentro }));
  }
  addEventListener("scroll", acompanhar, { passive: true });
  botoes.forEach((b, i) => b.addEventListener("click", () => {
    passos[i].scrollIntoView({ block: innerWidth < 900 ? "end" : "center", behavior: semMovimento() ? "auto" : "smooth" });
  }));

  new ResizeObserver(() => { parar(); medir(); }).observe(tela);
  acompanhar();
  return (j) => {
    escolhido = j;
    cena.trocar(j);
    saida = null;
    if (campo) posicionarRotulos(MOMENTOS[momento]);
    pintar();
  };
}
