// Página dos salários da NBA. Lê dados.json, gerado por gerar_painel.py, e liga as partes ao jogador escolhido.
import { lerJogadores } from "./calculos.js";
import { criarDuelo } from "./duelo.js";
import { criarElenco } from "./elenco.js";
import { criarPlacar } from "./placar.js";
import { criarQuadra } from "./quadra.js";

const [dados] = await Promise.all([
  fetch("dados.json").then((r) => r.json()),
  document.fonts.load("40px Camisa"), document.fonts.load("16px Lato"), document.fonts.load("bold 16px Lato"),
]);
const jogadores = lerJogadores(dados);
const partes = [];
const escolher = (j) => partes.forEach((mostrar) => mostrar(j));
partes.push(criarPlacar({ jogadores, fora: dados.fora }, escolher));
partes.push(criarQuadra(jogadores, escolher));
partes.push(criarElenco({ jogadores, times: dados.times }, escolher));
partes.push(criarDuelo({ jogadores, fora: dados.fora }));
escolher(jogadores.find((j) => j.nome === "Tyrese Haliburton"));
document.documentElement.classList.add("pronta");
