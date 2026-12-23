// Painel de salários da NBA. Lê dados.json, gerado por gerar_painel.py.
const POSICOES = { PG: "Armador", SG: "Ala-armador", SF: "Ala", PF: "Ala-pivô", C: "Pivô" };
const [NOVATO, INICIO, MERCADO] = ["Escala de novato", "Início de carreira", "Já negociou"];
const FASES = [[MERCADO, "Já negociou contrato"], [NOVATO, "Novato da 1ª rodada"], [INICIO, "Outros em início de carreira"]];
const NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);
const cor = (nome) => getComputedStyle(document.documentElement).getPropertyValue(`--${nome}`).trim();

const numero = (v, casas = 1) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const milhoes = (v) => `US$\u00a0${numero(v / 1e6)}\u00a0mi`;
const sinal = (v) => `${v > 0 ? "+" : "−"}${numero(Math.abs(v) / 1e6)}\u00a0mi`;
const simples = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.'’]/g, "").replace(/-/g, " ").toLowerCase();
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const mediana = (lista) => {
  if (!lista.length) return NaN;
  const o = [...lista].sort((a, b) => a - b);
  const m = o.length >> 1;
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};

function elemento(tag, texto, classe) {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
}

function svg(pai, tag, atributos = {}, texto) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  if (texto !== undefined) e.textContent = texto;
  pai.append(e);
  return e;
}

// O desenho usa pixels reais da tela, para a letra ter 14 px também no celular.
function tela(id, altura) {
  const s = $(id);
  const largura = Math.max(260, s.clientWidth);
  s.replaceChildren();
  s.setAttribute("viewBox", `0 0 ${largura} ${altura}`);
  s.style.height = `${altura}px`;
  return [s, largura];
}

function opcoes(select, itens) {
  select.replaceChildren(...itens.map(([valor, nome]) => new Option(nome, valor)));
}

function mostrarDica(evento, titulo, linhas) {
  const d = $("dica");
  d.replaceChildren(elemento("b", titulo), ...linhas.flatMap((l) => [document.createTextNode(l), document.createElement("br")]));
  d.style.opacity = 1;
  const { width, height } = d.getBoundingClientRect();
  d.style.left = `${Math.max(8, Math.min(evento.clientX + 16, innerWidth - width - 8))}px`;
  d.style.top = `${evento.clientY - height - 14 < 8 ? evento.clientY + 18 : evento.clientY - height - 14}px`;
}
const esconderDica = () => { $("dica").style.opacity = 0; };

// Ponto mais próximo do ponteiro, até 24 px.
function vizinho(s, evento, lista, x, y) {
  const p = new DOMPoint(evento.clientX, evento.clientY).matrixTransform(s.getScreenCTM().inverse());
  let perto = null;
  let menor = 24 ** 2;
  for (const j of lista) {
    const d = (x(j) - p.x) ** 2 + (y(j) - p.y) ** 2;
    if (d < menor) [menor, perto] = [d, j];
  }
  return perto;
}

const escalaLog = (min, max, a, b) => (v) => a + (Math.log(v / min) / Math.log(max / min)) * (b - a);

fetch("dados.json").then((r) => r.json()).then(iniciar);

function iniciar({ minimo, times, idade, colunas, jogadores, fora }) {
  const dados = jogadores.map((linha) => {
    const j = Object.fromEntries(colunas.map((c, i) => [c, linha[i]]));
    j.diferenca = j.salario - j.sugerido;
    j.busca = simples(j.nome);
    return j;
  });
  const maximo = Math.max(...dados.map((j) => j.salario));
  let escolhido = dados.find((j) => j.nome === "Tyrese Haliburton") ?? dados[0];
  let ordem = 1;

  opcoes($("time"), [["", "Todos"], ...times.map((t, i) => [i, t])]);
  opcoes($("posicao"), [["", "Todas"], ...Object.entries(POSICOES)]);
  opcoes($("fase"), [["", "Todos"], ...FASES]);

  const filtrados = () => {
    const [t, p, f] = ["time", "posicao", "fase"].map((id) => $(id).value);
    return dados.filter((j) => (t === "" || j.times.includes(Number(t))) && (p === "" || j.posicao === p) && (f === "" || j.fase === f));
  };

  function atualizar() {
    const lista = filtrados();
    const ou = (v) => (Number.isFinite(v) ? milhoes(v) : "sem dados");
    $("n1").textContent = lista.length.toLocaleString("pt-BR");
    $("n2").textContent = ou(mediana(lista.map((j) => j.salario)));
    $("n3").textContent = ou(mediana(lista.map((j) => j.sugerido)));
    $("n4").textContent = lista.length ? `${Math.round(100 * lista.filter((j) => j.diferenca < 0).length / lista.length)}%` : "sem dados";
    desenharPontos(lista);
    desenharDepois(lista);
    preencherTabela(lista);
    preencherFicha(escolhido);
  }

  function escolher(j) {
    escolhido = j;
    if (!filtrados().includes(j)) limparFiltros();
    atualizar();
  }

  // No celular a ficha fica abaixo do gráfico.
  function mostrarFicha() {
    if (innerWidth <= 820) document.querySelector(".ficha").scrollIntoView({ behavior: "smooth" });
  }

  function limparFiltros() {
    ["time", "posicao", "fase"].forEach((id) => { $(id).value = ""; });
  }

  ["time", "posicao", "fase"].forEach((id) => $(id).addEventListener("change", () => {
    const lista = filtrados();
    if (lista.length && !lista.includes(escolhido)) [escolhido] = lista;
    atualizar();
  }));
  $("limpar").addEventListener("click", () => { limparFiltros(); $("busca").value = ""; atualizar(); });
  document.querySelectorAll("[data-ordem]").forEach((b) => b.addEventListener("click", () => {
    ordem = Number(b.dataset.ordem);
    document.querySelectorAll("[data-ordem]").forEach((o) => o.setAttribute("aria-pressed", o === b));
    preencherTabela(filtrados());
  }));

  function resumoDica(j) {
    return [`${milhoes(j.salario)}, sugerido ${milhoes(j.sugerido)}`, j.times.map((t) => times[t]).join(" e "), `${POSICOES[j.posicao]}, ${j.idade} anos`];
  }

  function dispersao(id, altura, eixos, fundo, frente, vx, vy, texto) {
    const [s, W] = tela(id, altura);
    const [x0, x1, y0, y1] = [34, W - 10, altura - 50, 28];
    const ex = escalaLog(eixos.min, eixos.max, x0, x1);
    const ey = escalaLog(eixos.min, eixos.max, y0, y1);
    const [x, y] = [(j) => ex(vx(j)), (j) => ey(vy(j))];
    for (const t of eixos.marcas) {
      svg(s, "line", { x1: x0, x2: x1, y1: ey(t), y2: ey(t), stroke: cor("linha") });
      svg(s, "text", { x: x0 - 8, y: ey(t) + 5, "text-anchor": "end", class: "eixo" }, t / 1e6);
      svg(s, "text", { x: ex(t), y: y0 + 20, "text-anchor": "middle", class: "eixo" }, t / 1e6);
    }
    svg(s, "text", { x: 0, y: 14, class: "eixo" }, texto.y);
    svg(s, "text", { x: x1, y: y0 + 42, "text-anchor": "end", class: "eixo" }, texto.x);
    svg(s, "line", { x1: ex(eixos.min), y1: ey(eixos.min), x2: ex(eixos.max), y2: ey(eixos.max), stroke: cor("leve") });
    const dentro = new Set(frente);
    for (const j of fundo) if (!dentro.has(j)) svg(s, "circle", { cx: x(j), cy: y(j), r: 3.2, fill: cor("contexto"), opacity: 0.55 });
    for (const j of frente) texto.ponto(s, j, x(j), y(j));
    const foco = svg(s, "circle", { r: 9, fill: "none", stroke: cor("tinta"), "stroke-width": 2, opacity: 0 });
    if (fundo.includes(escolhido)) {
      const [px, py] = [x(escolhido), y(escolhido)];
      svg(s, "circle", { cx: px, cy: py, r: 8, fill: "none", stroke: cor("tinta"), "stroke-width": 2.5 });
      const direita = px < W / 2;
      svg(s, "text", { x: px + (direita ? 13 : -13), y: py + 5, "text-anchor": direita ? "start" : "end", "font-weight": 700, stroke: "#fff", "stroke-width": 5, "stroke-linejoin": "round", "paint-order": "stroke" }, escolhido.nome);
    }
    s.onpointermove = (e) => {
      const j = vizinho(s, e, frente, x, y);
      if (!j) { foco.setAttribute("opacity", 0); return esconderDica(); }
      foco.setAttribute("cx", x(j));
      foco.setAttribute("cy", y(j));
      foco.setAttribute("opacity", 1);
      mostrarDica(e, j.nome, texto.dica(j));
    };
    s.onpointerleave = () => { foco.setAttribute("opacity", 0); esconderDica(); };
    s.onclick = (e) => {
      const j = vizinho(s, e, frente, x, y);
      if (j) escolher(j);
    };
  }

  function desenharPontos(frente) {
    dispersao("pontos", $("pontos").clientWidth > 520 ? 580 : 440, { min: 0.93e6, max: 53e6, marcas: [1e6, 2e6, 5e6, 10e6, 20e6, 50e6] }, dados, frente, (j) => j.sugerido, (j) => j.salario, {
      y: "Recebe (US$ milhões)",
      x: "Sugerido (US$ milhões)",
      dica: resumoDica,
      ponto: (s, j, cx, cy) => {
        const c = cor(j.diferenca >= 0 ? "acima" : "abaixo");
        svg(s, "circle", j.fase === MERCADO
          ? { cx, cy, r: 4.6, fill: c, "fill-opacity": 0.8, stroke: "#fff", "stroke-width": 0.8 }
          : { cx, cy, r: 4, fill: "#fff", "fill-opacity": 0.6, stroke: c, "stroke-width": 1.8 });
      },
    });
  }

  function desenharDepois(lista) {
    const todos = dados.filter((j) => j.seguinte !== null);
    dispersao("depois", 400, { min: 1.2e6, max: 45e6, marcas: [2e6, 5e6, 10e6, 20e6, 40e6] }, todos, lista.filter((j) => j.seguinte !== null), (j) => j.sugerido, (j) => j.seguinte, {
      y: "Recebeu depois (US$ mi de 2022-23)",
      x: "Sugerido em 2022-23 (US$ milhões)",
      dica: (j) => [`${milhoes(j.salario)} como novato`, `${milhoes(j.sugerido)} sugeridos em 2022-23`, `${milhoes(j.seguinte)} depois da escala`],
      ponto: (s, j, cx, cy) => svg(s, "circle", { cx, cy, r: 5, fill: cor("abaixo"), "fill-opacity": 0.8, stroke: "#fff", "stroke-width": 0.8 }),
    });
  }

  function preencherTabela(lista) {
    const linhas = lista.filter((j) => ordem * j.diferenca < 0).sort((a, b) => ordem * (a.diferenca - b.diferenca)).slice(0, 8);
    $("t-nota").textContent = linhas.some((j) => j.rescisao) ? "* Parte do valor é rescisão paga por um time anterior." : "";
    if (!linhas.length) {
      const td = elemento("td", "Nenhum jogador neste filtro.");
      td.colSpan = 4;
      const tr = elemento("tr");
      tr.append(td);
      return $("tabela").replaceChildren(tr);
    }
    $("tabela").replaceChildren(...linhas.map((j) => {
      const tr = elemento("tr");
      const botao = elemento("button", j.nome + (j.rescisao ? "*" : ""));
      botao.type = "button";
      botao.addEventListener("click", () => {
        escolher(j);
        mostrarFicha();
      });
      const nome = elemento("td");
      nome.append(botao);
      tr.append(nome, ...[numero(j.salario / 1e6), numero(j.sugerido / 1e6), sinal(j.diferenca)].map((t) => elemento("td", t, "n")));
      return tr;
    }));
  }

  function sobreContrato(j) {
    const notas = j.fase === MERCADO ? ["Passou pelo draft até 2018 e já pôde negociar contrato."] : [];
    const draft = j.escolha ? `${j.escolha}ª escolha do draft de ${j.draft}` : `entrou pelo draft de ${j.draft}, sem ser escolhido`;
    if (j.fase === NOVATO) notas.push(`Novato da 1ª rodada, ${draft}. O salário vem de uma tabela da liga.`);
    if (j.fase === INICIO) notas.push(`Início de carreira: ${draft}. O sugerido é o que recebe quem já negociou.`);
    if (j.rescisao) notas.push("Parte do salário é rescisão paga por um time anterior.");
    if (j.sugerido >= j.teto) {
      notas.push(j.teto < maximo ? `O sugerido bate no limite da liga para quem tem até seis temporadas, ${milhoes(j.teto)}.`
        : `O sugerido bate no maior salário da temporada, ${milhoes(j.teto)}, e para nele.`);
    }
    if (j.seguinte !== null) notas.push(`Depois da escala de novato, recebeu o equivalente a ${milhoes(j.seguinte)} de 2022-23.`);
    if (j.jogos < 20) notas.push(`Jogou só ${j.jogos} ${j.jogos === 1 ? "partida" : "partidas"}. A estimativa vale menos.`);
    return notas;
  }

  function preencherFicha(j) {
    $("f-nome").textContent = j.nome;
    $("f-dados").textContent = `${j.times.map((t) => times[t]).join(" e ")}. ${POSICOES[j.posicao]}, ${j.idade} anos, ${j.jogos} ${j.jogos === 1 ? "jogo" : "jogos"}.`;
    $("f-jogo").replaceChildren(...[["pontos", "pontos"], ["rebotes", "rebotes"], ["assistencias", "assist."], ["minutos", "minutos"]].map(([c, nome]) => {
      const d = elemento("div");
      d.append(elemento("b", numero(j[c])), elemento("span", nome));
      return d;
    }));
    $("f-notas").replaceChildren(...sobreContrato(j).map((t) => elemento("li", t)));
    desenharBarras(j);
    desenharIdade(j);
  }

  function desenharBarras(j) {
    const [s, W] = tela("f-barras", 128);
    s.setAttribute("aria-label", `Recebe ${milhoes(j.salario)}. Sugerido ${milhoes(j.sugerido)}, faixa de ${milhoes(j.menor)} a ${milhoes(j.maior)}.`);
    const x = (v) => (v / maximo) * (W - 4);
    const linhas = [["Recebe", j.salario, cor("tinta"), 0], ["Sugerido", j.sugerido, cor(j.diferenca >= 0 ? "acima" : "abaixo"), 52]];
    for (const [nome, valor, c, y] of linhas) {
      svg(s, "text", { x: 0, y: y + 15 }, `${nome} `);
      svg(s, "text", { x: 72, y: y + 15, "font-weight": 700 }, milhoes(valor));
      svg(s, "rect", { x: 0, y: y + 23, width: Math.max(3, x(valor)), height: 14, rx: 3, fill: c });
    }
    svg(s, "line", { x1: x(j.menor), x2: x(j.maior), y1: 97, y2: 97, stroke: cor("leve"), "stroke-width": 2 });
    for (const v of [j.menor, j.maior]) svg(s, "line", { x1: x(v), x2: x(v), y1: 93, y2: 101, stroke: cor("leve"), "stroke-width": 2 });
    svg(s, "text", { x: 0, y: 120, class: "eixo" }, `8 de cada 10 ficam entre ${numero(j.menor / 1e6)} e ${numero(j.maior / 1e6)} mi`);
  }

  // Mesmo cálculo do modelo: a idade soma um efeito na escala log. O limite da liga muda depois de seis temporadas.
  function sugeridoNaIdade(j, anos) {
    const temporadas = j.draft === null ? 99 : 2022 - j.draft + anos - j.idade;
    const teto = temporadas <= 6 ? j.teto : maximo;
    return limitar(Math.exp(j.log + idade[anos] - idade[j.idade]), minimo, teto);
  }

  function desenharIdade(j) {
    const altura = 190;
    const [s, W] = tela("f-idade", altura);
    const [de, ate] = [Math.min(22, j.idade), Math.max(38, j.idade)];
    const serie = Array.from({ length: ate - de + 1 }, (_, i) => ({ anos: de + i, valor: sugeridoNaIdade(j, de + i) }));
    const topo = Math.max(...serie.map((p) => p.valor)) * 1.1;
    const passo = [1, 2, 5, 10, 20].find((p) => topo / 1e6 / p <= 4) * 1e6;
    const [x0, x1, y0, y1] = [26, W - 8, altura - 28, 14];
    const x = (a) => x0 + ((a - de) / (ate - de)) * (x1 - x0);
    const y = (v) => y0 - (v / topo) * (y0 - y1);
    for (let t = 0; t < topo; t += passo) {
      svg(s, "line", { x1: x0, x2: x1, y1: y(t), y2: y(t), stroke: cor("linha") });
      svg(s, "text", { x: x0 - 7, y: y(t) + 5, "text-anchor": "end", class: "eixo" }, t / 1e6);
    }
    for (const a of [22, 26, 30, 34, 38]) svg(s, "text", { x: x(a), y: altura - 6, "text-anchor": "middle", class: "eixo" }, a);
    svg(s, "path", { d: serie.map((p, i) => `${i ? "L" : "M"}${x(p.anos)} ${y(p.valor)}`).join(""), fill: "none", stroke: cor("abaixo"), "stroke-width": 2.5, "stroke-linejoin": "round" });
    svg(s, "circle", { cx: x(j.idade), cy: y(j.sugerido), r: 6, fill: cor("tinta"), stroke: "#fff", "stroke-width": 2 });
    const guia = svg(s, "line", { y1: y1, y2: y0, stroke: cor("leve"), opacity: 0 });
    s.onpointermove = (e) => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse());
      const ponto = serie[limitar(Math.round(((p.x - x0) / (x1 - x0)) * (ate - de)), 0, serie.length - 1)];
      guia.setAttribute("x1", x(ponto.anos));
      guia.setAttribute("x2", x(ponto.anos));
      guia.setAttribute("opacity", 1);
      mostrarDica(e, milhoes(ponto.valor), [`sugeridos aos ${ponto.anos} anos${ponto.anos === j.idade ? ", a idade na temporada" : ""}`]);
    };
    s.onpointerleave = () => { guia.setAttribute("opacity", 0); esconderDica(); };
  }

  // Busca por nome, sem depender de acento.
  const [busca, caixa] = [$("busca"), $("lista")];
  const foraSimples = fora.map((nome) => [nome, simples(nome)]);
  let achados = [];
  let atual = 0;
  const fechar = () => { caixa.hidden = true; busca.setAttribute("aria-expanded", "false"); busca.removeAttribute("aria-activedescendant"); };
  const marcar = (i) => {
    atual = i;
    [...caixa.children].forEach((li, k) => li.setAttribute("aria-selected", k === i));
    busca.setAttribute("aria-activedescendant", `op-${i}`);
  };
  const confirmar = (j) => { busca.value = j.nome; fechar(); escolher(j); mostrarFicha(); };
  function procurar() {
    const t = simples(busca.value.trim());
    if (!t) return fechar();
    const combina = (nome) => nome.startsWith(t) || nome.includes(` ${t}`);
    achados = dados.filter((j) => combina(j.busca)).slice(0, 8);
    caixa.replaceChildren(...achados.map((j, i) => {
      const li = elemento("li", `${j.nome} (${j.times.map((k) => times[k]).join(" e ")})`);
      li.id = `op-${i}`;
      li.setAttribute("role", "option");
      li.addEventListener("pointerdown", (e) => { e.preventDefault(); confirmar(j); });
      return li;
    }));
    if (!achados.length) {
      const f = foraSimples.find(([, nome]) => combina(nome));
      caixa.append(elemento("li", f ? `${f[0]} ficou fora: sem contrato de temporada inteira ou salário confirmado.` : "Nenhum jogador com esse nome em 2022-23.", "vazio"));
    }
    caixa.hidden = false;
    busca.setAttribute("aria-expanded", "true");
    if (achados.length) marcar(0);
  }
  busca.addEventListener("input", procurar);
  busca.addEventListener("focus", () => busca.select());
  busca.addEventListener("blur", fechar);
  busca.addEventListener("keydown", (e) => {
    if (caixa.hidden || !achados.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      marcar((atual + (e.key === "ArrowDown" ? 1 : achados.length - 1)) % achados.length);
    } else if (e.key === "Enter") { e.preventDefault(); confirmar(achados[atual]); } else if (e.key === "Escape") fechar();
  });

  let largura = document.querySelector("main").clientWidth;
  new ResizeObserver(([{ target }]) => {
    if (target.clientWidth === largura) return;
    largura = target.clientWidth;
    atualizar();
  }).observe(document.querySelector("main"));
  atualizar();
}
