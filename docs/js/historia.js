// A história: um ginásio só, do começo ao fim. Cada cena muda a câmera e quem está na quadra.
import { contar, filtrar, limitar, lugar, MERCADO, milhoes, NOVATO, numero, resultado, sobrenome, turmaDe2020 } from "./calculos.js";
import { criarBusca } from "./busca.js";
import { $, animar, aoPintar, chegar, elemento, levar, parado, parar, redesenhar } from "./comum.js";
import { desenharCamisa, numerosDoChao } from "./figuras.js";
import { AMEIXA, CREME, estreita, LARANJA, Palco } from "./palco.js";
import { desmontar, etiqueta, lancar, lentes, metroDoTiro, preparar, rotularTiro } from "./tiro.js";
import { ABERTURA, CORES } from "./times.js";

const bolaDaTurma = () => (estreita() ? 0.44 : 0.33);
const [QUADRA, LIGA] = [9.6, 11]; // metade da largura quando a quadra se abre
const pergunta = (j) => [`${sobrenome(j.nome)} ganha pelo que joga?`, "A cesta marca quanto ganha por ano quem tem números e idade parecidos. Onde cai o salário dele?"];
const COR = { menos: CREME, dentro: LARANJA, mais: AMEIXA };

export function iniciar(dados, jogadores, ginasio) {
  const palco = new Palco(jogadores, ginasio);
  const cenas = [...document.querySelectorAll(".cena")];
  const numeros = new Map(ABERTURA.map(([nome, n]) => [jogadores.find((j) => j.nome === nome), n]));
  const elenco = [...numeros.keys()];
  const turma = turmaDe2020(jogadores).filter((j) => j.escolha <= 12);
  const heroi = elenco[0];
  let cena = -1;

  const dizer = (id, [titulo, texto]) => {
    $(`${id}-titulo`).textContent = titulo;
    $(`${id}-texto`).textContent = texto;
  };
  const mostrar = (...ids) => ["e-cesta", "e-bola", "e-cone"].forEach((id) => $(id).classList.toggle("aparece", ids.includes(id)));

  // Enquadramentos. A quadra ocupa o que o texto deixa livre.
  function filmarTiro(dura, j = jogo.j) {
    const topo = document.querySelector(".ativa .fala").getBoundingClientRect().bottom;
    palco.cone.z = estreita() ? 0.45 : 0.55;
    palco.filmar({ lente: () => lentes.tiro(j), metro: metroDoTiro(), abre: 1.45, sol: 1,
      retangulo: estreita() ? [22, Math.max(190, topo + 20), innerWidth - 14, innerHeight - 176] : [64, Math.min(250, innerHeight * 0.39), innerWidth - 30, innerHeight - 128] }, dura);
  }
  function filmarQuadra(dura) {
    const [w, h] = [innerWidth, innerHeight];
    const quadro = cenas[cena].querySelector(".quadro");
    const [topo, base] = [quadro.querySelector(".fala"), quadro.querySelector(".painel")].map((x) => x.getBoundingClientRect());
    const pe = estreita();
    const liga = cena === 3;
    const metro = pe ? 0.56 : 0.36;
    const larga = liga ? LIGA : QUADRA;
    const canto = (v, z, y = 0) => [v * metro, y, z];
    const lente = {
      turma: { az: -5, el: 33, fov: 30, pontos: [canto(-1, larga), canto(43, larga), canto(43, -larga), canto(30, -larga, 3)] },
      liga: { az: -10, el: 42, fov: 30, pontos: [canto(-1, larga), canto(51, larga), canto(51, -larga), canto(-1, -larga)] },
      turmaEmPe: { az: -90, el: 54, fov: 28, pontos: [canto(-1.5, -larga), canto(-1.5, larga), canto(51.5, -larga), canto(51.5, larga)] },
      ligaEmPe: { az: -90, el: 52, fov: 28, pontos: [canto(-2, -larga), canto(-2, larga), canto(51, -larga), canto(51, larga)] },
    }[(liga ? "liga" : "turma") + (pe ? "EmPe" : "")];
    const retangulo = pe ? [4, topo.bottom + (liga ? 50 : 46), w - 4, base.top - (liga ? 66 : 136)]
      : liga ? [Math.max(topo.right, w * 0.3) + 100, 84, w - 16, h - 14] : [Math.max(topo.right, w * 0.3) + 86, h * 0.06, w - 6, h - 22];
    palco.filmar({ metro, abre: larga, sol: 0.65, lente: () => lente, retangulo }, dura);
  }
  function filmarFim(dura) {
    const [w, h] = [innerWidth, innerHeight];
    const pe = estreita();
    const metro = pe ? 0.42 : 0.3;
    palco.filmar({ metro, abre: LIGA, sol: 1,
      lente: () => ({ az: pe ? -62 : -34, el: 12, fov: 40, pontos: [[0, 0, 4], [30 * metro, 0, -4], [25 * metro, 4.2, 0], [30 * metro, 0, 5]] }),
      retangulo: pe ? [-90, h * 0.46, w + 60, h - 40] : [w * 0.2, h * 0.36, w + 60, h - 30] }, dura);
  }

  // Cena 1: o palpite e o arremesso.
  const jogo = { j: heroi, palpite: 15, mexeu: false, fase: "mira", erros: new Map() };

  function mirar(v, mexeu = true) {
    if (jogo.fase !== "mira") return;
    jogo.mexeu ||= mexeu;
    jogo.palpite = limitar(Math.round(v), 1, 50);
    $("palpite").value = jogo.palpite;
    $("palpite").setAttribute("aria-valuetext", `${jogo.palpite} milhões`);
    etiqueta("e-cone", jogo.mexeu ? "Seu palpite" : estreita() ? "Arraste" : "Arraste seu palpite", `${jogo.palpite} mi`);
    $("e-cone").classList.toggle("dica", !jogo.mexeu);
    $("e-cone").classList.remove("quieta");
    palco.levar("cone", { v: jogo.palpite, alfa: 1 }, 110, { curva: chegar });
  }

  function escolher(j, dura = 700) {
    Object.assign(jogo, { j, fase: "mira" });
    dizer("arremesso", pergunta(j));
    $("nome").textContent = j.nome;
    $("feito").textContent = `${numero(j.pontos)} pontos, ${numero(j.assistencias)} assistências por jogo, ${j.idade} anos`;
    etiqueta("e-cesta", "Quem joga igual", `${milhoes(j.sugerido)} mi`);
    mostrar("e-cesta", "e-cone");
    $("arremessar").textContent = "Arremessar";
    $("arremessar").disabled = false;
    $("porque").hidden = true;
    $("alca").classList.remove("fora");
    for (const b of $("banco").children) b.setAttribute("aria-pressed", b.jogador === j);
    preparar(palco, j, numeros.get(j), dura);
    mirar(jogo.palpite, false);
    embalar();
  }

  // A bola gira devagar enquanto espera o palpite.
  function embalar() {
    if (parado()) return;
    const b = palco.bolas[jogo.j.i];
    let antes = 0;
    animar("espera", 6e5, (_, t) => {
      const s = t * 600;
      b.giro -= (s - antes) * 1.1;
      antes = s;
    });
  }

  function arremessarDaAbertura() {
    if (jogo.fase !== "mira") return;
    jogo.fase = "voo";
    $("arremessar").disabled = true;
    $("alca").classList.add("fora");
    parar("espera");
    lancar(palco, jogo.j, () => {
      const { j, palpite } = jogo;
      const erro = Math.abs(palpite - j.salario / 1e6);
      jogo.fase = "caiu";
      jogo.erros.set(j, erro);
      dizer("arremesso", resultado(j));
      etiqueta("e-bola", "Ele recebe", `${milhoes(j.salario)} mi`);
      $("e-cone").classList.remove("dica");
      $("e-cone").classList.add("quieta");
      etiqueta("e-cone", "Seu palpite", `${palpite} mi`);
      mostrar("e-cesta", "e-cone", "e-bola");
      const b = [...$("banco").children].find((x) => x.jogador === j);
      b.lastElementChild.textContent = erro < 1 ? "na mosca" : `errou ${numero(erro, 0)}`;
      $("arremessar").textContent = "Próximo jogador";
      $("arremessar").disabled = false;
      $("porque").hidden = !(j.sugerido - j.salario > 5e6 && j.fase === NOVATO);
    });
  }

  // Cenas 2 e 3: a turma de 2020, uma raia por ordem de escolha.
  const naRaia = (escolha) => -8.3 + ((escolha - 1) / 11) * 16;
  const raia = (j) => naRaia(j.escolha);
  const naTurma = new Set(turma);
  let depois = false;

  function focar(j) {
    if (palco.foco === j || !j) return;
    palco.foco = j;
    palco.erguer((cena === 1 || cena === 2) && !estreita() && !ginasio.simples ? j : null);
    const v = cena === 2 && depois ? j.seguinte : j.salario;
    etiqueta("e-bola", sobrenome(j.nome), v === null ? "fora" : `${milhoes(v)} mi`);
    etiqueta("e-cesta", "Quem joga igual", `${milhoes(j.sugerido)} mi`);
    if (cena === 3) $("ver").textContent = `Ver o arremesso de ${sobrenome(j.nome)}`;
    if (cena === 1) {
      $("escolhido").value = turma.indexOf(j);
      $("escolhido").setAttribute("aria-valuetext", `${j.escolha}º, ${j.nome}: recebe ${milhoes(j.salario)}, quem joga igual ${milhoes(j.sugerido)}`);
    }
    mostrar("e-cesta", "e-bola");
    redesenhar();
  }

  // O que cada ponta das raias quer dizer, escrito na beira da quadra.
  function legendar(tipo) {
    const pontas = tipo === "draft" ? turma.map((j) => [raia(j), `${j.escolha}º ${sobrenome(j.nome)}`])
      : tipo === "jogo" ? [[-9.8, "Joga mais"], [9.2, "Joga menos"]] : [];
    $("ordens").classList.toggle("aparece", pontas.length > 0);
    if (pontas.length) $("ordens").classList.toggle("em-pe", tipo === "draft");
    if (pontas.length) $("ordens").replaceChildren(...pontas.map(([z, t]) => Object.assign(elemento("span", t), { z })));
  }

  function formarFila(dura) {
    palco.mudar("elos", 1, dura);
    palco.arrumar((j) => (naTurma.has(j) ? { v: j.salario / 1e6, z: raia(j), r: bolaDaTurma(), cor: LARANJA, raioAro: 0.37 } : null), {
      dura: 1000,
      atraso: (j) => (naTurma.has(j) && j !== jogo.j ? 700 + j.escolha * 45 : 0),
      alto: () => 2.2,
      nasce: () => ({ v: -5, y: 1.8 }),
    });
  }

  function negociar(sim) {
    depois = sim;
    $("antes").setAttribute("aria-pressed", !sim);
    $("depois").setAttribute("aria-pressed", sim);
    legendar("draft");
    dizer("contrato", sim
      ? ["Depois, o salário vai atrás do jogo", "Os mesmos doze, já com salário negociado. Os quatro com a cesta mais longe são os quatro que mais ganham depois."]
      : ["E quando esse contrato acaba?", "Cada um negocia o próprio salário. As cestas ficam onde estão, e as bolas rolam."]);
    palco.arrumar((j) => {
      if (!naTurma.has(j)) return null;
      const saiu = sim && j.seguinte === null;
      return { v: saiu ? -3 : (sim ? j.seguinte : j.salario) / 1e6, z: raia(j), r: bolaDaTurma(), cor: LARANJA, alfa: saiu ? 0 : 1, aro: saiu ? 0 : 1, raioAro: 0.37 };
    }, { dura: 1500, atraso: (j) => (naTurma.has(j) ? j.escolha * 22 : 0) });
    palco.foco = null;
    focar(heroi);
  }

  // Cena 4: a liga inteira. As cestas, em ordem, viram uma linha.
  const fila = [...jogadores].sort((a, b) => b.sugerido - a.sugerido);
  const posto = new Map(fila.map((j, i) => [j, -9.8 + (i / (fila.length - 1)) * 19]));
  palco.linha.pontos = fila.map((j) => [j.sugerido / 1e6, posto.get(j)]);
  const filtro = { fase: "", time: "" };
  const regua = $("liga-nota").textContent;
  const semFase = jogadores.filter((j) => j.fase !== NOVATO && j.fase !== MERCADO).length;
  const foraDosFiltros = `Outros ${semFase} entraram na liga desde 2019 fora da 1ª rodada do draft e só aparecem em Todos.`;
  let [vistos, solo, realce] = [new Set(jogadores), null, ""];

  function resumir() {
    const lista = filtrar(jogadores, filtro);
    vistos = new Set(lista);
    const n = contar(lista);
    for (const k in n) {
      $(`n-${k}`).textContent = n[k];
      $(`n-${k}`).parentElement.disabled = !n[k]; // não há o que destacar
    }
    $("liga-nota").textContent = filtro.fase ? foraDosFiltros : regua;
    const time = filtro.time === "" ? "" : dados.times[filtro.time];
    const [antes, passando] = estreita() ? ["Abaixo", "Acima"] : ["Antes", "Depois"];
    const legenda = `Cada bola é um salário e a linha vermelha são as cestas. ${antes} dela, ganha menos que quem joga igual. ${passando}, ganha mais.`;
    dizer("liga", time ? [`${time}: ${lista.length} ${lista.length === 1 ? "salário" : "salários"}`, legenda] : {
      "": [`${n.menos} ganham bem menos do que jogam. ${n.mais} ganham bem mais`, legenda],
      [NOVATO]: [`Nenhum dos ${lista.length} novatos ganha bem mais do que joga`, `São os da 1ª rodada do draft, com salário de tabela. ${n.menos} ganham bem menos do que quem joga igual.`],
      [MERCADO]: [`Quem já negociou aparece dos dois lados`, `${n.menos} ganham bem menos e ${n.mais} ganham bem mais. Os outros ${n.dentro} ficam perto de quem joga igual.`],
    }[filtro.fase]);
  }

  function espalhar(dura = 900) {
    resumir();
    levar("linha", palco.linha, { alfa: 0.95 }, 900);
    palco.mudar("elos", 0, 300);
    palco.arrumar((j) => {
      const some = !vistos.has(j) || (realce && lugar(j) !== realce);
      return some && palco.bolas[j.i].alfa < 0.01 ? null : { v: j.salario / 1e6, z: posto.get(j), r: estreita() ? 0.3 : 0.2, cor: COR[lugar(j)], alfa: some ? 0 : 1, aro: 0, raioAro: 0.2 };
    }, { dura, atraso: (j) => (palco.bolas[j.i].alfa < 0.01 ? (j.i * 37) % 700 : 0), nasce: () => ({ y: 5 }) });
    const escolhas = fila.filter((j) => vistos.has(j) && (!realce || lugar(j) === realce));
    palco.foco = null;
    palco.erguer(null);
    if (escolhas.length) focar(escolhas.includes(heroi) ? heroi : escolhas.reduce((a, b) => (Math.abs(b.diferenca) > Math.abs(a.diferenca) ? b : a)));
    else mostrar();
  }

  function verArremesso(j) {
    solo = j;
    legendar();
    $("e-linha").classList.remove("aparece");
    cenas[3].classList.add("so-um");
    dizer("liga", [j.nome, `${numero(j.pontos)} pontos e ${numero(j.assistencias)} assistências por jogo, ${j.idade} anos.`]);
    etiqueta("e-cesta", "Quem joga igual", `${milhoes(j.sugerido)} mi`);
    mostrar("e-cesta");
    preparar(palco, j, numeros.get(j), 1100);
    filmarTiro(1300, j);
    animar("solta", parado() ? 0 : 1500, () => {}, { fim: () => solo === j && lancar(palco, j, () => {
      const [titulo, texto] = resultado(j);
      dizer("liga", [titulo, texto + (lugar(j) === "dentro" && titulo !== "Na cesta" ? " A diferença cabe na margem." : "") + (j.rescisao ? " Parte é rescisão paga por outro time." : "")]);
      etiqueta("e-bola", "Ele recebe", `${milhoes(j.salario)} mi`);
      mostrar("e-cesta", "e-bola");
    }) });
  }

  function voltarAQuadra() {
    if (!solo) return;
    solo = null;
    legendar("jogo");
    $("e-linha").classList.add("aparece");
    parar("solta");
    cenas[3].classList.remove("so-um");
    limparBusca();
    desmontar(palco);
    filmarQuadra(1200);
    espalhar();
  }

  // O que muda ao entrar em cada cena.
  function entrar(n) {
    const antes = cena;
    if (n === antes) return;
    cena = n;
    cenas.forEach((c, i) => c.classList.toggle("ativa", i === n));
    const calma = antes < 0 ? 0 : 1500;
    parar("espera");
    parar("solta");
    if (solo) {
      solo = null;
      cenas[3].classList.remove("so-um");
    }
    legendar(["", "draft", "draft", "jogo", ""][n]);
    $("e-linha").classList.toggle("aparece", n === 3);
    if (n === 0) {
      escolher(jogo.j, antes < 0 ? 1200 : 900);
      return filmarTiro(calma);
    }
    desmontar(palco);
    if (n !== 3 && n !== 4) levar("linha", palco.linha, { alfa: 0 }, 500);
    if (n === 4) {
      mostrar();
      palco.foco = null;
      Object.assign(filtro, { fase: "", time: "" });
      realce = "";
      espalhar();
      mostrar();
      palco.foco = null;
      palco.cesta.v = 25;
      palco.levar("cesta", { v: 25, alfa: 1 }, 1200);
      return filmarFim(1900);
    }
    filmarQuadra(calma);
    if (n === 1) {
      if (antes === 2) negociarSemTexto();
      else formarFila(1400);
      palco.foco = null;
      focar(heroi);
    }
    if (n === 2) {
      palco.mudar("elos", 1, 600);
      if (antes === 1) {
        negociar(false);
        animar("solta", parado() ? 0 : 1100, () => {}, { fim: () => cena === 2 && negociar(true) });
      } else negociar(true);
    }
    if (n === 3) {
      marcarFiltros();
      espalhar();
      filmarQuadra(calma);
    }
  }
  function negociarSemTexto() {
    depois = false;
    palco.arrumar((j) => (naTurma.has(j) ? { v: j.salario / 1e6, z: raia(j), r: bolaDaTurma(), cor: LARANJA, raioAro: 0.37 } : null), { dura: 1100 });
  }

  function rolar() {
    const meio = innerHeight * 0.5;
    let n = 0;
    cenas.forEach((c, i) => { if (c.getBoundingClientRect().top <= meio) n = i; });
    entrar(n);
  }
  const irPara = (n) => scrollTo({ top: cenas[n].offsetTop + (n ? innerHeight * 0.2 : 0), behavior: parado() ? "instant" : "smooth" });

  // Etiquetas presas ao que elas dizem.
  palco.rotular = () => {
    if (cena === 0 || solo) return rotularTiro(palco, solo ?? jogo.j);
    const pe = estreita();
    const f = palco.foco;
    const porBaixo = f && palco.bolas[f.i].x <= palco.alvos[f.i].x; // a etiqueta da bola está entre a quadra e os nomes
    const desce = cena === 3 ? 38 : porBaixo ? 34 : 14;
    if (cena < 4) for (const o of $("ordens").children) {
      palco.colar(o, pe ? [-0.6, 0, o.z] : [-0.7, 0, o.z], pe ? -0.5 : -1, pe ? 0 : -0.5, pe ? desce : 0);
    }
    if (cena === 3) palco.colar($("e-linha"), [palco.x(pe ? 48.5 : 52), 0, -9.8], pe ? 0.2 : 0.03, pe ? -0.2 : 0.25);
    const j = f;
    if (!j) return undefined;
    const [b, a] = [palco.bolas[j.i], palco.alvos[j.i]];
    const passou = b.x > a.x;
    if (cena === 3) {
      // As duas etiquetas ficam fora da quadra: uma puxa para cada lado, sem se cobrir.
      const [bola, cesta] = [[b.x, b.y, b.z], [a.x, 0, a.z]];
      if (pe) {
        const [cima, baixo] = [palco.tela([palco.x(51), 0, b.z]).y - 8, palco.tela([-0.5, 0, b.z]).y + 8];
        palco.pendurar($("e-bola"), bola, passou ? cima : baixo);
        return palco.pendurar($("e-cesta"), cesta, passou ? baixo : cima);
      }
      const cima = palco.tela([palco.x(20), 0, -LIGA]).y - 14;
      const duas = [["e-bola", bola], ["e-cesta", cesta]];
      if (passou) duas.reverse();
      const canto = palco.tela([0, 0, -LIGA]).x - 12;
      return palco.pendurar($(duas[1][0]), duas[1][1], cima, palco.pendurar($(duas[0][0]), duas[0][1], cima, canto));
    }
    if (pe) {
      // A da bola sai pela beira mais perto. A da cesta fica junto dela, do lado em que a bola não está.
      palco.pendurar($("e-bola"), [b.x, b.y, b.z], passou ? palco.tela([palco.x(51), 0, b.z]).y - 6 : palco.tela([-0.5, 0, b.z]).y + 5);
      const colada = passou && b.x - a.x < palco.x(8);
      return colada ? palco.colar($("e-cesta"), [a.x - 0.4, 0, a.z], -0.5, 0.15) : palco.colar($("e-cesta"), [a.x + 0.3, 0.62, a.z], -0.5, -1.2);
    }
    palco.colar($("e-cesta"), [a.x, 0.62 + (4.05 * a.escala - 0.62) * a.pe, a.z], -0.5, -1.2);
    return passou ? palco.colar($("e-bola"), [b.x, b.y + b.r, b.z], -0.5, -1.25) : palco.colar($("e-bola"), [b.x, 0, b.z + b.r], -0.5, 0.3);
  };

  // Peças da tela.
  for (const j of elenco) {
    const b = elemento("button");
    const c = Object.assign(document.createElement("canvas"), { width: 92, height: 114 });
    const [cor, faixa, texto] = CORES[j.times.at(-1)];
    const g = c.getContext("2d");
    g.scale(92 / 610, 114 / 750);
    desenharCamisa(g, { nome: "", numero: numeros.get(j), cor, faixa, texto });
    Object.assign(b, { type: "button", jogador: j });
    b.setAttribute("aria-label", j.nome);
    b.append(c, elemento("span", "\u00a0"));
    b.addEventListener("click", () => (escolher(j), estreita() && filmarTiro(700)));
    $("banco").append(b);
  }
  ginasio.figura("numeros", numerosDoChao());
  $("time").append(...dados.times.map((t, i) => new Option(t, i)));

  $("arremessar").addEventListener("click", () => {
    if (jogo.fase === "mira") arremessarDaAbertura();
    else if (jogo.fase === "caiu") {
      escolher(elenco[(elenco.indexOf(jogo.j) + 1) % elenco.length]);
      if (estreita()) filmarTiro(700);
    }
  });
  $("palpite").addEventListener("input", (ev) => mirar(Number(ev.target.value)));
  $("porque").addEventListener("click", () => irPara(1));
  $("seguir").addEventListener("click", () => irPara(2));
  $("todos").addEventListener("click", () => irPara(3));
  $("escolhido").addEventListener("input", (ev) => focar(turma[ev.target.value]));
  $("antes").addEventListener("click", () => negociar(false));
  $("depois").addEventListener("click", () => negociar(true));

  function marcarFiltros() {
    for (const b of $("fases").children) b.setAttribute("aria-pressed", b.value === filtro.fase);
    for (const b of $("contagem").children) b.setAttribute("aria-pressed", b.value === realce);
    $("time").value = filtro.time;
  }
  $("fases").addEventListener("click", ({ target }) => {
    if (target.value === undefined) return;
    Object.assign(filtro, { fase: target.value, time: "" });
    limparBusca();
    realce = "";
    marcarFiltros();
    espalhar(600);
    if (estreita()) filmarQuadra(500);
  });
  $("time").addEventListener("change", (ev) => {
    Object.assign(filtro, { time: ev.target.value, fase: "" });
    limparBusca();
    realce = "";
    marcarFiltros();
    espalhar(600);
    if (estreita()) filmarQuadra(500);
  });
  $("contagem").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    realce = realce === b.value ? "" : b.value;
    marcarFiltros();
    espalhar(500);
    if (estreita()) filmarQuadra(500);
  });
  $("ver").addEventListener("click", () => palco.foco && verArremesso(palco.foco));
  $("voltar").addEventListener("click", voltarAQuadra);
  const limparBusca = criarBusca($("busca"), $("achados"), { jogadores, fora: dados.fora }, verArremesso);

  // Mouse e toque na quadra.
  let segurando = false;
  const livre = (ev) => !ev.target.closest?.("a,button,input,select,ul");
  addEventListener("pointerdown", (ev) => {
    if (!livre(ev)) return;
    if (cena === 0 && jogo.fase === "mira") {
      const p = palco.chao(ev.clientX, ev.clientY);
      if (p && Math.abs(p.z) < 2.2 && p.v > -2 && p.v < 54) {
        segurando = true;
        document.body.classList.add("segurando");
        mirar(p.v);
      }
    } else if (cena > 0 && cena < 4 && !solo) focar(palco.perto(ev.clientX, ev.clientY, 34));
  });
  addEventListener("pointermove", (ev) => {
    if (segurando) return mirar(palco.chao(ev.clientX, ev.clientY)?.v ?? jogo.palpite);
    if (ev.pointerType === "touch" || !palco.m) return undefined;
    let cursor = "";
    if (cena === 0 && jogo.fase === "mira" && livre(ev)) {
      const p = palco.chao(ev.clientX, ev.clientY);
      if (p && Math.abs(p.z) < 1.6 && p.v > 0 && p.v < 51) cursor = "grab";
    } else if (cena > 0 && cena < 4 && !solo && livre(ev)) {
      const j = palco.perto(ev.clientX, ev.clientY, 22);
      if (j) focar(j);
      if (j && cena === 3) cursor = "pointer";
    }
    document.body.style.cursor = cursor;
    return undefined;
  });
  addEventListener("click", (ev) => {
    if (cena !== 3 || solo || !livre(ev) || ev.pointerType === "touch") return;
    const j = palco.perto(ev.clientX, ev.clientY, 22);
    if (j) verArremesso(j);
  });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => {
    segurando = false;
    document.body.classList.remove("segurando");
  });

  aoPintar(() => palco.pintar());
  let largura = 0;
  addEventListener("resize", () => {
    if (innerWidth === largura && Math.abs(innerHeight - palco.h) < 90) return; // barra do navegador no celular
    largura = innerWidth;
    palco.medir();
    palco.camera = null;
    if (cena === 0 || solo) filmarTiro(0, solo ?? jogo.j);
    else if (cena === 4) filmarFim(0);
    else filmarQuadra(0);
  });
  addEventListener("scroll", rolar, { passive: true });
  palco.medir();
  rolar();
  document.body.classList.add("pronta");
}
