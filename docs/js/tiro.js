// Um jogador, uma cesta e um arremesso. Serve à abertura e à busca da última quadra.
import { arremessar, SAIDA } from "./arremesso.js";
import { sobrenome } from "./calculos.js";
import { $, animar, chegar, elemento, levar, parar, parado, reto } from "./comum.js";
import { camisa } from "./figuras.js";
import { LARANJA, RAIO, estreita } from "./palco.js";
import { CORES } from "./times.js";

const RITMO = 1.12;

export function etiqueta(id, rotulo, valor) {
  const [n, unidade] = String(valor).split(" ");
  $(id).replaceChildren(elemento("span", rotulo), elemento("b", n), ...(unidade ? [elemento("span", unidade, "mi")] : []));
}

export const lentes = {
  tiro: (j) => (estreita()
    ? { az: -74, el: 21, fov: 52, pontos: [[-0.5, 1, -1.85], [-0.4, 0, 1.6], [12.1, 0, 1.3], [12.5, 0, -1.3], [7.5, 4.2, 0], [(j.sugerido / 1e6) * metroDoTiro(), 5.4, 0]] } // o último guarda lugar para a etiqueta da cesta dele
    : { az: -14, el: 17, fov: 30, pontos: [[-2.2, 0, 0], [17.4, 0, 0], [0, 0, 1.3], [0, 4.1, 0], [15, 4.1, 0], [-1.6, 0, 1.3], [15, 0, 1.3]] }),
};

export const metroDoTiro = () => (estreita() ? 0.25 : 0.3);

// Monta a cena com o jogador pronto para arremessar.
export function preparar(palco, j, numeroDaCamisa, dura = 900) {
  const [cor, faixa, texto] = CORES[j.times.at(-1)];
  parar("voo");
  palco.ginasio.figura("camisa", camisa({ nome: sobrenome(j.nome), numero: numeroDaCamisa, cor, faixa, texto }));
  palco.foco = null;
  palco.erguer(null);
  palco.rastro = [];
  palco.arrumar((o) => (o === j ? { v: SAIDA[0] / metroDoTiro(), y: SAIDA[1], z: 0, r: RAIO, cor: LARANJA } : null), { dura: Math.min(dura, 700) });
  palco.levar("cesta", { v: j.sugerido / 1e6, alfa: 1 }, dura);
  palco.levar("camisa", { alfa: 1, onda: palco.camisa.onda + 9 }, Math.max(dura, 1300), { curva: chegar });
  palco.linha.alfa && levar("linha", palco.linha, { alfa: 0 }, 400);
  palco.mudar("elos", 0, 300);
}

export function desmontar(palco) {
  parar("voo");
  palco.rastro = [];
  palco.cesta.passagem = null;
  palco.levar("cesta", { v: palco.cesta.v, alfa: 0 }, 450);
  palco.levar("camisa", { alfa: 0 }, 350);
  palco.levar("cone", { v: palco.cone.v, alfa: 0 }, 300);
}

export function lancar(palco, j, aoCair) {
  const m = metroDoTiro();
  const tiro = arremessar((j.sugerido / 1e6) * m, (j.salario / 1e6) * m, RAIO);
  const b = palco.bolas[j.i];
  const caminho = Array.from({ length: 91 }, (_, i) => tiro.em((i / 90) * tiro.cai)).map((p) => [p.x, p.y, p.z]);
  const giro = b.giro;
  let caiu = false;
  parar("bolas");
  Object.assign(b, { alfa: 1, z: 0, r: RAIO });
  if (!parado()) {
    // A câmera se aproxima um pouco enquanto a bola está no ar.
    const [c, longe] = [palco.camera, palco.camera.dist];
    animar("camera", (tiro.cai + 1.1) * 1000 * RITMO, (_, t) => { c.dist = longe * (1 - 0.02 * Math.sin(Math.PI * t) ** 2); }, { curva: reto });
  }
  animar("voo", tiro.dura * 1000 * RITMO, (_, t) => {
    const s = t * tiro.dura;
    const p = tiro.em(s);
    Object.assign(b, { v: p.x / m, y: p.y, z: p.z, giro: giro - Math.min(s, tiro.cai) * 9 });
    const naRede = Math.abs(p.x - (j.sugerido / 1e6) * m) < 0.1 && p.y < 3.4 && s < tiro.cai + 0.05;
    palco.cesta.passagem = naRede ? p.y : null;
    palco.rastro = caminho.slice(0, 1 + Math.floor((Math.min(s, tiro.cai) / tiro.cai) * 90));
    if (!caiu && s >= tiro.cai) {
      caiu = true;
      const atras = (j.salario - j.sugerido) / 1e6; // no celular a base ficaria na frente da bola
      if (estreita() && atras > 1 && atras < 20) palco.levar("cesta", { v: palco.cesta.v, alfa: 0.4 }, 500);
      aoCair();
    }
  }, { curva: reto });
}

export function rotularTiro(palco, j) {
  const [b, cesta, cone] = [palco.bolas[j.i], palco.x(palco.cesta.v), palco.x(palco.cone.v)];
  const pe = palco.tela([cone, 0.3, palco.cone.z]);
  $("alca").style.transform = `translate(${pe.x.toFixed(1)}px,${pe.y.toFixed(1)}px)`;
  if (!estreita()) {
    palco.colar($("e-cesta"), [cesta + 0.3, 4.05, 0], -0.5, -1.35);
    palco.colar($("e-bola"), [b.x, b.y + RAIO, b.z], -0.5, -1.4);
    palco.colar($("e-cone"), [cone, 0, palco.cone.z + 0.45], -0.5, 0.35 + (innerHeight < 800 ? 0 : 0.6) * Math.min(1, palco.cone.v / 9));
    return;
  }
  palco.colar($("e-cesta"), [cesta, 4.05, 0], -0.5, -1.25);
  const y = palco.colar($("e-bola"), [b.x, b.y - RAIO, b.z], -0.35, 0.4);
  const c = palco.colar($("e-cone"), [cone, 0, palco.cone.z], -0.5, 0.5);
  const junto = $("e-bola").classList.contains("aparece") && Math.abs(c - y) < 52;
  const noNome = c + $("e-cone").offsetHeight > innerHeight - 178; // perto do zero, embaixo está o nome do jogador
  if (junto || noNome) palco.colar($("e-cone"), [cone, 0.72, palco.cone.z], noNome ? -0.25 : -0.5, -1.2);
}
