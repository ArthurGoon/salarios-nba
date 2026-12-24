// A fila de novatos em colunas de lâmpadas: âmbar é o que recebe, branco é o que o jogo vale.
import { limitar, milhoes, sobrenome } from "./calculos.js";
import { animar, elemento, semMovimento, suave } from "./comum.js";

const ALTURA = 38; // lâmpadas por coluna, uma por milhão
const [AMBAR, BRANCO, APAGADA, FALTA, CAL, TINTA] = ["#ffb01f", "#f1f3ff", "#24121f", "#4a3a58", "#fffaf0", "#2b1131"];
const trecho = (t, a, b) => limitar((t - a) / (b - a), 0, 1);
const vaivem = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

export function criarFila(caixa, turma, { dica, legenda }) {
  const topo = elemento("div", undefined, "quem");
  const [lugar, nome, recebe, sugere] = ["b", "strong", "span", "span"].map((t, i) => elemento(t, "", ["lugar", "", "recebe", "sugere"][i]));
  topo.append(lugar, nome, recebe, sugere);
  const area = elemento("div", undefined, "area");
  const tela = elemento("canvas");
  tela.setAttribute("aria-hidden", "true");
  const cursor = elemento("input", undefined, "so-leitor");
  Object.assign(cursor, { type: "range", min: 0, max: turma.length - 1, value: 0 });
  cursor.setAttribute("aria-label", dica);
  const etiqueta = elemento("span", "Arraste", "dica");
  const chave = elemento("p", undefined, "chave");
  chave.setAttribute("aria-hidden", "true");
  for (const [cor, texto] of [["ambar", "recebe"], ["branca", "quem joga igual recebe"]]) {
    const parte = elemento("span", texto);
    parte.prepend(elemento("i", undefined, cor));
    chave.append(parte);
  }
  area.append(tela, chave, cursor, etiqueta);
  caixa.append(topo, area);

  const colunas = turma.map((j, i) => ({ j, de: i, para: i, x: i, lugar: j.escolha, acesa: 0, valor: j.salario, antes: j.salario, depois: j.salario }));
  let [ordem, atual, medida, rotulos] = [[...colunas], colunas[0], null, legenda];
  const g = tela.getContext("2d");

  function medir() {
    const [l, a] = [area.clientWidth, area.clientHeight];
    if (!l || !a) return;
    const escala = Math.min(2, devicePixelRatio || 1);
    [tela.width, tela.height] = [l * escala, a * escala];
    g.setTransform(escala, 0, 0, escala, 0, 0);
    const estreita = l < 700;
    const esquerda = estreita ? 26 : 58;
    const pe = estreita ? 44 : 68;
    medida = { l, a, estreita, esquerda, base: a - pe, passo: (l - esquerda) / turma.length, degrau: (a - pe - (estreita ? 30 : 54)) / ALTURA };
    pintar();
  }
  const centro = (c) => medida.esquerda + (c.x + 0.5) * medida.passo;

  // Senha da fila: papel com a borda picotada e o lugar de quem está na coluna. Depois da tabela, a borda é reta.
  function senha(x, y, largura, lugar, viva) {
    if (!lugar) return; // quem saiu da fila não tem senha
    const [l, h] = [largura / 2, viva ? 17 : 13];
    g.fillStyle = viva ? CAL : rotulos.antes ? "#2b1a30" : "#45264d";
    g.beginPath();
    g.moveTo(x - l, y - h);
    g.lineTo(x + l, y - h);
    g.lineTo(x + l, y + h);
    for (let k = 1; k <= 6; k++) g.lineTo(x + l - (k * largura) / 6, y + h - (k % 2 && !rotulos.antes ? 5 : 0));
    g.closePath();
    g.fill();
    g.fillStyle = viva ? TINTA : CAL;
    g.font = `bold ${viva ? 18 : 15}px Lato`;
    g.textAlign = "center";
    g.fillText(`${lugar}º`, x, y + (rotulos.antes ? 6 : 4));
  }

  function valorEmCima(texto, x, y, cor) {
    g.font = `bold ${medida.estreita ? 17 : 20}px Lato`;
    const largura = g.measureText(texto).width + 8;
    const x0 = limitar(x - largura / 2, medida.esquerda - 6, medida.l - largura);
    g.fillStyle = "#120815";
    g.fillRect(x0, y - 20, largura, 24);
    g.fillStyle = cor;
    g.textAlign = "left";
    g.fillText(texto, x0 + 4, y - 1);
  }

  function pintar() {
    if (!medida) return;
    const { l, a, estreita, esquerda, base, passo, degrau } = medida;
    g.clearRect(0, 0, l, a);
    g.font = "15px Lato";
    for (const v of [10, 20, 30]) {
      const y = base - v * degrau;
      g.fillStyle = "#45264d";
      g.fillRect(esquerda, y - 0.5, l - esquerda, 1);
      g.fillStyle = "#cdb9cb";
      g.textAlign = "left";
      g.fillText(v, estreita ? 0 : 8, y + 5);
    }
    const largura = passo * (estreita ? 0.74 : 0.6);
    const traco = Math.max(2, degrau * 0.72);
    if (!estreita) {
      g.fillStyle = "#cdb9cb";
      g.fillText("milhões", 0, base - 34 * degrau);
    }
    for (const c of [...colunas.filter((k) => k !== atual), atual]) {
      const x = centro(c) - largura / 2;
      if (c === atual) {
        g.fillStyle = "rgba(255,250,240,.1)";
        g.fillRect(centro(c) - passo / 2, base - ALTURA * degrau, passo, ALTURA * degrau + 4);
      }
      const forca = estreita && c !== atual ? 0.72 : 1; // no celular as colunas quase se tocam: a escolhida se destaca
      const [pago, vale] = [(c.valor / 1e6) * c.acesa, (c.j.sugerido / 1e6)];
      for (let k = 0; k < ALTURA; k++) {
        const y = base - (k + 1) * degrau + (degrau - traco) / 2;
        const parte = limitar(pago - k, 0, 1);
        g.fillStyle = k < vale && c.branca && !c.fora ? (c === atual ? FALTA : "#33243f") : APAGADA;
        g.fillRect(x, y, largura, traco);
        if (parte > 0.05) {
          g.globalAlpha = (0.25 + parte * 0.75) * forca;
          g.fillStyle = AMBAR;
          g.fillRect(x, y, largura, traco);
          g.globalAlpha = 1;
        }
      }
      if (c.branca) {
        const y = base - Math.max(1, Math.round(vale)) * degrau + (degrau - traco) / 2;
        g.globalAlpha = c.branca * (c.fora ? 0.3 : c === atual ? 1 : 0.6);
        g.fillStyle = "rgba(230,233,255,.25)";
        g.fillRect(x - 3, y - 3, largura + 6, traco + 6);
        g.fillStyle = BRANCO;
        g.fillRect(x - 1, y - 1, largura + 2, traco + 2);
        g.globalAlpha = 1;
      }
      if (!estreita) senha(centro(c), base + 28, c === atual ? 46 : Math.min(38, passo - 5), c.lugar, c === atual);
    }
    const fora = colunas.filter((c) => c.fora);
    if (fora.length) {
      g.globalAlpha = Math.min(...fora.map((c) => c.acesa));
      g.fillStyle = "#cdb9cb";
      g.font = `${estreita ? 14 : 16}px Lato`;
      g.textAlign = estreita ? "right" : "center";
      const meio = estreita ? l : esquerda + (Math.min(...fora.map((c) => c.x)) + fora.length / 2) * passo;
      g.fillText(`${fora.length} sem registro`, meio, base - 17 * degrau);
      g.fillText(estreita ? "depois" : "de salário depois", meio, base - 17 * degrau + 20);
      g.globalAlpha = 1;
    }
    if (rotulos.antes) {
      g.globalAlpha = colunas[0].acesa;
      g.fillStyle = "#cdb9cb";
      g.font = `${estreita ? 14 : 16}px Lato`;
      g.textAlign = "left";
      if (!estreita) g.fillText("joga melhor", esquerda, base + 60);
      const ultimo = esquerda + (turma.length - fora.length) * passo;
      g.textAlign = "right";
      if (!estreita) g.fillText("joga pior", ultimo, base + 60);
      g.globalAlpha = 1;
    }
    if (estreita) senha(limitar(centro(atual), 24, l - 24), base + 24, 46, atual.lugar, true);
    if (atual.branca && !estreita) { // no celular os dois valores já estão no alto do painel
      // cada número fica logo acima da sua marca; se as marcas se encostam, o mais alto sobe
      let [ya, yb] = [atual.valor, atual.j.sugerido].map((v) => base - Math.max(1, v / 1e6) * degrau - 7);
      if (!atual.fora && Math.abs(ya - yb) < 26) [ya, yb] = atual.valor >= atual.j.sugerido ? [ya - 26, ya] : [yb, yb - 26];
      if (!atual.fora) valorEmCima(milhoes(atual.valor), centro(atual), ya, AMBAR);
      valorEmCima(milhoes(atual.j.sugerido), centro(atual), yb, BRANCO);
    }
  }

  function escolher(c) {
    atual = c;
    cursor.value = ordem.indexOf(c);
    const { j } = c;
    lugar.textContent = !rotulos.antes ? `${j.escolha}º da fila` : c.fora ? `${j.escolha}º na fila` : `${j.escolha}º na fila, ${c.lugar ?? c.para + 1}º em quadra`;
    nome.textContent = innerWidth < 900 ? sobrenome(j.nome) : j.nome;
    recebe.replaceChildren(rotulos.recebe, elemento("b", c.fora ? "sem registro" : milhoes(c.valor)));
    sugere.replaceChildren("quem joga igual recebe ", elemento("b", milhoes(j.sugerido)));
    if (rotulos.antes) sugere.replaceChildren(rotulos.antes, elemento("b", milhoes(j.salario)));
    caixa.classList.toggle("trocada", Boolean(rotulos.antes));
    cursor.setAttribute("aria-valuetext", `${j.escolha}º da fila, ${j.nome}: ${c.fora ? "sem registro de salário depois" : `${rotulos.recebe}${milhoes(c.valor)}`}, quem joga igual recebe ${milhoes(j.sugerido)} milhões`);
    pintar();
  }

  const noPonto = (e) => {
    const x = e.clientX - tela.getBoundingClientRect().left;
    escolher(ordem[limitar(Math.floor((x - medida.esquerda) / medida.passo), 0, ordem.length - 1)]);
  };
  let parar = () => {};
  const mexeu = () => {
    parar();
    caixa.classList.add("mexeu");
  };
  tela.addEventListener("pointerdown", (e) => {
    mexeu();
    noPonto(e);
  });
  tela.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" && !e.pressure) return;
    mexeu();
    noPonto(e);
  });
  cursor.addEventListener("input", () => {
    mexeu();
    escolher(ordem[cursor.valueAsNumber]);
  });
  new ResizeObserver(medir).observe(area);
  const achar = (n) => colunas.find((c) => c.j.nome === n);

  return {
    // As colunas acendem da primeira à última, os valores brancos aparecem e o cursor anda até o jogador.
    acender(ate) {
      const fim = ordem.indexOf(achar(ate));
      parar = animar(3000, (t) => {
        colunas.forEach((c, i) => {
          c.acesa = suave(trecho(t, (i / turma.length) * 0.35, (i / turma.length) * 0.35 + 0.12));
          c.branca = trecho(t, 0.5 + (i / turma.length) * 0.1, 0.58 + (i / turma.length) * 0.1);
        });
        escolher(ordem[Math.round(fim * vaivem(trecho(t, 0.7, 1)))]);
      });
      const interromper = parar;
      parar = () => {
        interromper();
        colunas.forEach((c) => Object.assign(c, { acesa: 1, branca: 1 }));
      };
    },
    pronta(ate) {
      colunas.forEach((c) => Object.assign(c, { acesa: 1, branca: 1 }));
      escolher(achar(ate));
    },
    // A tabela acaba: as lâmpadas apagam, a fila se reorganiza e o salário novo acende.
    trocar({ valor, ordenar, novos }, aoFim) {
      parar();
      const nova = [...colunas].sort(ordenar);
      colunas.forEach((c) => Object.assign(c, { antes: c.valor, depois: valor(c.j), de: c.x, para: nova.indexOf(c) }));
      const lugarDe = (c) => (c.fora ? null : novos.antes ? c.para + 1 : c.j.escolha);
      const eraFora = new Set(colunas.filter((c) => c.fora));
      let virou = false;
      parar = animar(semMovimento() ? 1 : 3000, (t) => {
        const ida = trecho(t, 0, 0.18);
        if (t >= 0.2 && !virou) {
          virou = true;
          rotulos = novos;
          ordem = nova;
          colunas.forEach((c) => Object.assign(c, { valor: c.depois ?? 0, fora: c.depois === null, lugar: null }));
        }
        colunas.forEach((c) => {
          c.x = c.de + (c.para - c.de) * vaivem(trecho(t, 0.16, 0.62));
          c.acesa = virou ? suave(trecho(t, 0.6 + (c.para / turma.length) * 0.22, 0.78 + (c.para / turma.length) * 0.22)) : 1 - ida;
          if (!virou && eraFora.has(c)) c.acesa = 0;
          if (virou && c.acesa > 0) c.lugar = lugarDe(c);
        });
        escolher(atual);
        if (t === 1) aoFim?.();
      });
      const interromper = parar;
      parar = () => {
        if (!virou) return; // antes da virada não dá para parar no meio
        interromper();
        colunas.forEach((c) => Object.assign(c, { x: c.para, acesa: 1, lugar: lugarDe(c) }));
        aoFim?.();
        parar = () => {};
      };
    },
    escolher: (n) => escolher(achar(n)),
  };
}
