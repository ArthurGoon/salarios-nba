// A história: um ginásio só, do começo ao fim. Cada cena muda a câmera e quem está na quadra.
import { contar, filtrar, limitar, lugar, MERCADO, milhoes, NOVATO, numero, resultado, sobrenome, turmaDe2020 } from "./calculos.js";
import { criarBusca } from "./busca.js";
import { $, animar, aoPintar, chegar, elemento, levar, parado, parar, redesenhar } from "./comum.js";
import { desenharCamisa, numerosDoChao } from "./figuras.js";
import { AMEIXA, CREME, estreita, LARANJA, Palco } from "./palco.js";
import { desmontar, etiqueta, lancar, lentes, metroDoTiro, preparar, rotularTiro } from "./tiro.js";
import { ABERTURA, CORES } from "./times.js";

const BOLA_DA_TURMA = 0.25;
const QUADRA = 8; // metade da largura quando a quadra se abre
const PERGUNTA = ["Ele ganha pelo que joga?", "A cesta marca quanto recebe quem joga igual. Onde cai o salário dele, em milhões de dólares?"];
const COR = { menos: CREME, dentro: LARANJA, mais: AMEIXA };

export function iniciar(dados, jogadores, ginasio) {
  const palco = new Palco(jogadores, ginasio);
  const cenas = [...document.querySelectorAll(".cena")];
  const numeros = new Map(ABERTURA.map(([nome, n]) => [jogadores.find((j) => j.nome === nome), n]));
  const elenco = [...numeros.keys()];
  const turma = turmaDe2020(jogadores);
  const heroi = elenco[0];
  let cena = -1;

  const dizer = (id, [titulo, texto]) => {
    $(`${id}-titulo`).textContent = titulo;
    $(`${id}-texto`).textContent = texto;
  };
  const mostrar = (...ids) => ["e-cesta", "e-bola", "e-cone"].forEach((id) => $(id).classList.toggle("aparece", ids.includes(id)));

  // Enquadramentos. A quadra ocupa o que o texto deixa livre.
  function filmarTiro(dura) {
    const topo = document.querySelector(".ativa .fala").getBoundingClientRect().bottom;
    palco.cone.z = estreita() ? 0.45 : 0.55;
    palco.filmar({ lente: lentes.tiro, metro: metroDoTiro(), abre: 1.45, sol: 1,
      retangulo: estreita() ? [14, Math.max(190, topo + 20), innerWidth - 14, innerHeight - 176] : [24, 250, innerWidth - 30, innerHeight - 128] }, dura);
  }
  function filmarQuadra(dura) {
    const [w, h] = [innerWidth, innerHeight];
    const quadro = cenas[cena].querySelector(".quadro");
    const [topo, base] = [quadro.querySelector(".fala"), quadro.querySelector(".painel")].map((x) => x.getBoundingClientRect());
    const pe = estreita();
    const metro = pe ? 0.42 : 0.3;
    palco.filmar({ metro, abre: QUADRA, sol: 0.3,
      lente: () => (pe ? { az: -90, el: 64, fov: 30, pontos: [[-1.6, 0, -QUADRA], [-1.6, 0, QUADRA], [51.5 * metro, 0, -QUADRA], [51.5 * metro, 0, QUADRA]] }
        : { az: 0, el: 60, fov: 26, pontos: [[-1.7, 0, -QUADRA], [-1.7, 0, QUADRA], [51.5 * metro, 0, -QUADRA], [51.5 * metro, 0, QUADRA]] }),
      retangulo: pe ? [6, topo.bottom + 12, w - 6, base.top - 10] : [Math.max(topo.right, w * 0.36) + 62, 46, w - 34, h - 34] }, dura);
  }
  function filmarFim(dura) {
    const [w, h] = [innerWidth, innerHeight];
    const pe = estreita();
    const metro = pe ? 0.42 : 0.3;
    palco.filmar({ metro, abre: QUADRA, sol: 1,
      lente: () => ({ az: pe ? -62 : -34, el: 12, fov: 40, pontos: [[0, 0, 4], [30 * metro, 0, -4], [25 * metro, 4.2, 0], [30 * metro, 0, 5]] }),
      retangulo: pe ? [-90, h * 0.46, w + 60, h - 40] : [w * 0.2, h * 0.36, w + 60, h - 30] }, dura);
  }

  // Cena 1: o palpite e o arremesso.
  const jogo = { j: heroi, palpite: 15, fase: "mira", erros: new Map() };

  function mirar(v) {
    if (jogo.fase !== "mira") return;
    jogo.palpite = limitar(Math.round(v), 1, 50);
    $("palpite").value = jogo.palpite;
    $("palpite").setAttribute("aria-valuetext", `${jogo.palpite} milhões`);
    etiqueta("e-cone", "Seu palpite", jogo.palpite);
    palco.levar("cone", { v: jogo.palpite, alfa: 1 }, 110, { curva: chegar });
  }

  function escolher(j, dura = 700) {
    Object.assign(jogo, { j, fase: "mira" });
    dizer("arremesso", PERGUNTA);
    $("nome").textContent = j.nome;
    $("feito").textContent = `${numero(j.pontos)} pontos, ${numero(j.assistencias)} assistências por jogo, ${j.idade} anos`;
    etiqueta("e-cesta", "Quem joga igual", milhoes(j.sugerido));
    mostrar("e-cesta", "e-cone");
    $("arremessar").textContent = "Arremessar";
    $("arremessar").disabled = false;
    $("porque").hidden = true;
    $("alca").classList.remove("fora");
    for (const b of $("banco").children) b.setAttribute("aria-pressed", b.jogador === j);
    preparar(palco, j, numeros.get(j), dura);
    mirar(jogo.palpite);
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
      etiqueta("e-bola", "Ele recebe", milhoes(j.salario));
      etiqueta("e-cone", "Seu palpite", palpite, erro < 1 ? "na mosca" : `errou por ${numero(erro, 0)}`);
      mostrar("e-cesta", "e-cone", "e-bola");
      const b = [...$("banco").children].find((x) => x.jogador === j);
      b.lastElementChild.textContent = erro < 1 ? "na mosca" : `errou ${numero(erro, 0)}`;
      $("arremessar").textContent = "Próximo jogador";
      $("arremessar").disabled = false;
      $("porque").hidden = !(j.sugerido - j.salario > 5e6 && j.fase === NOVATO);
    });
  }

  // Cenas 2 e 3: a turma de 2020, uma raia por ordem de escolha.
  const raia = (j) => -6.7 + ((j.escolha - 1) / 29) * 12.9;
  const naTurma = new Set(turma);
  const peloJogo = new Map([...turma].sort((a, b) => b.sugerido - a.sugerido).map((j, i) => [j, -6.7 + (i / (turma.length - 1)) * 12.9]));
  let depois = false;

  function focar(j) {
    if (palco.foco === j || !j) return;
    palco.foco = j;
    const v = cena === 2 && depois ? j.seguinte : j.salario;
    etiqueta("e-bola", cena === 3 ? j.nome : `${j.escolha}º ${sobrenome(j.nome)}`, v === null ? "saiu" : milhoes(v));
    etiqueta("e-cesta", "Quem joga igual", milhoes(j.sugerido));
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
    const pontas = { draft: [[1, "1º do draft"], [10, "10º"], [20, "20º"], [30, "30º"]], jogo: [[1, "Joga mais"], [30, "Joga menos"]] }[tipo] ?? [];
    $("ordens").classList.toggle("aparece", pontas.length > 0);
    if (pontas.length) $("ordens").replaceChildren(...pontas.map(([ordem, t]) => Object.assign(elemento("span", t), { ordem })));
  }

  function formarFila(dura) {
    palco.mudar("elos", 1, dura);
    palco.arrumar((j) => (naTurma.has(j) ? { v: j.salario / 1e6, z: raia(j), r: BOLA_DA_TURMA, cor: LARANJA } : null), {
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
    legendar(sim ? "jogo" : "draft");
    dizer("contrato", sim
      ? ["Depois, ele ganha pelo que joga", "As raias agora vão de quem joga mais a quem joga menos: cesta longe, bola longe. De 0 a 1, a ligação entre jogo e salário foi de 0,04 para 0,87."]
      : ["E quando esse contrato acaba?", "Aí o jogador negocia o próprio salário. Veja para onde rolam as bolas da mesma turma."]);
    palco.arrumar((j) => {
      if (!naTurma.has(j)) return null;
      const saiu = sim && j.seguinte === null;
      return { v: saiu ? -3 : (sim ? j.seguinte : j.salario) / 1e6, z: sim ? peloJogo.get(j) : raia(j), r: BOLA_DA_TURMA, cor: LARANJA, alfa: saiu ? 0 : 1, aro: saiu ? 0.25 : 1 };
    }, { dura: 1500, atraso: (j) => (naTurma.has(j) ? j.escolha * 22 : 0) });
    palco.foco = null;
    focar(heroi);
  }

  // Cena 4: a liga inteira. As cestas, em ordem, viram uma linha.
  const fila = [...jogadores].sort((a, b) => b.sugerido - a.sugerido);
  const posto = new Map(fila.map((j, i) => [j, -6.9 + (i / (fila.length - 1)) * 13.3]));
  palco.linha.pontos = fila.map((j) => [j.sugerido / 1e6, posto.get(j)]);
  const filtro = { fase: "", time: "" };
  let [vistos, solo, realce] = [new Set(jogadores), null, ""];

  function resumir() {
    const lista = filtrar(jogadores, filtro);
    vistos = new Set(lista);
    const n = contar(lista);
    for (const k in n) $(`n-${k}`).textContent = n[k];
    const time = filtro.time === "" ? "" : dados.times[filtro.time];
    const titulo = time ? `${time}: ${lista.length} ${lista.length === 1 ? "bola" : "bolas"}`
      : { "": "Só passa da cesta quem já negociou", [NOVATO]: "Nenhum novato passou da cesta", [MERCADO]: "Quem negociou erra para os dois lados" }[filtro.fase];
    dizer("liga", [titulo, "São 446 salários. A linha vermelha são as cestas em fila: bola antes dela ganha menos que quem joga igual, depois dela ganha mais."]);
  }

  function espalhar(dura = 900) {
    resumir();
    levar("linha", palco.linha, { alfa: 0.95 }, 900);
    palco.mudar("elos", 0, 300);
    palco.arrumar((j) => {
      const some = !vistos.has(j) || (realce && lugar(j) !== realce);
      return some && palco.bolas[j.i].alfa < 0.01 ? null : { v: j.salario / 1e6, z: posto.get(j), r: 0.15, cor: COR[lugar(j)], alfa: some ? 0 : 1, aro: 0, raioAro: 0.2 };
    }, { dura, atraso: (j) => (palco.bolas[j.i].alfa < 0.01 ? (j.i * 37) % 700 : 0), nasce: () => ({ y: 5 }) });
    const escolhas = fila.filter((j) => vistos.has(j) && (!realce || lugar(j) === realce));
    palco.foco = null;
    if (escolhas.length) focar(escolhas.includes(heroi) ? heroi : escolhas.reduce((a, b) => (Math.abs(b.diferenca) > Math.abs(a.diferenca) ? b : a)));
    else mostrar();
  }

  function verArremesso(j) {
    solo = j;
    legendar();
    $("e-linha").classList.remove("aparece");
    cenas[3].classList.add("so-um");
    dizer("liga", [j.nome, `${numero(j.pontos)} pontos e ${numero(j.assistencias)} assistências por jogo, ${j.idade} anos.`]);
    etiqueta("e-cesta", "Quem joga igual", milhoes(j.sugerido));
    mostrar("e-cesta");
    preparar(palco, j, numeros.get(j), 1100);
    filmarTiro(1300);
    animar("solta", parado() ? 0 : 1500, () => {}, { fim: () => solo === j && lancar(palco, j, () => {
      const [titulo, texto] = resultado(j);
      dizer("liga", [titulo, texto + (j.rescisao ? " Parte é rescisão paga por outro time." : "")]);
      etiqueta("e-bola", "Ele recebe", milhoes(j.salario));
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
    }
  }
  function negociarSemTexto() {
    depois = false;
    palco.arrumar((j) => (naTurma.has(j) ? { v: j.salario / 1e6, z: raia(j), r: BOLA_DA_TURMA, cor: LARANJA } : null), { dura: 1100 });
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
    if (cena < 4) for (const o of $("ordens").children) {
      const z = -6.7 + ((o.ordem - 1) / 29) * 12.9;
      palco.colar(o, estreita() ? [-0.2, 0, z] : [-0.7, 0, z], estreita() ? -0.5 : -1, estreita() ? 0.25 : -0.5);
    }
    if (cena === 3) palco.colar($("e-linha"), [palco.x(46), 0, -6.9], estreita() ? 0.12 : -0.5, estreita() ? -0.5 : 0.45);
    const j = palco.foco;
    if (!j) return undefined;
    const [b, a] = [palco.bolas[j.i], palco.alvos[j.i]];
    if (estreita() && b.x > a.x) {
      palco.colar($("e-bola"), [b.x + b.r, b.y, b.z], -0.5, -1.4);
      return palco.colar($("e-cesta"), [a.x - a.r, 0, a.z], -0.5, 0.3);
    }
    if (estreita()) {
      palco.colar($("e-cesta"), [a.x + a.r, 0, a.z], -0.5, -1.3);
      return palco.colar($("e-bola"), [b.x - b.r, b.y, b.z], -0.5, 0.4);
    }
    palco.colar($("e-bola"), [b.x, b.y + b.r, b.z], -0.5, -1.4);
    return palco.colar($("e-cesta"), [a.x, 0, a.z + a.r], -0.5, 0.3);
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
    b.addEventListener("click", () => escolher(j));
    $("banco").append(b);
  }
  ginasio.figura("numeros", numerosDoChao());
  $("time").append(...dados.times.map((t, i) => new Option(t, i)));

  $("arremessar").addEventListener("click", () => {
    if (jogo.fase === "mira") arremessarDaAbertura();
    else if (jogo.fase === "caiu") escolher(elenco[(elenco.indexOf(jogo.j) + 1) % elenco.length]);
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
    realce = "";
    marcarFiltros();
    espalhar(600);
  });
  $("time").addEventListener("change", (ev) => {
    Object.assign(filtro, { time: ev.target.value, fase: "" });
    realce = "";
    marcarFiltros();
    espalhar(600);
  });
  $("contagem").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    realce = realce === b.value ? "" : b.value;
    marcarFiltros();
    espalhar(500);
  });
  $("ver").addEventListener("click", () => palco.foco && verArremesso(palco.foco));
  $("voltar").addEventListener("click", voltarAQuadra);
  criarBusca($("busca"), $("achados"), { jogadores, fora: dados.fora }, verArremesso);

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
    if (cena === 0 || solo) filmarTiro(0);
    else if (cena === 4) filmarFim(0);
    else filmarQuadra(0);
  });
  addEventListener("scroll", rolar, { passive: true });
  palco.medir();
  rolar();
  document.body.classList.add("pronta");
}
