// Página dos salários da NBA. Lê dados.json, gerado por gerar_painel.py, e liga as cenas.
import { contarDepois, lerJogadores, turmaDe2020 } from "./calculos.js";
import { $, semMovimento } from "./comum.js";
import { criarDuelo } from "./duelo.js";
import { criarElenco } from "./elenco.js";
import { criarFicha } from "./ficha.js";
import { criarFila } from "./fila.js";
import { criarPalpite } from "./palpite.js";

const [dados] = await Promise.all([
  fetch("dados.json").then((r) => r.json()),
  document.fonts.load("40px Camisa"), document.fonts.load("16px Lato"), document.fonts.load("bold 16px Lato"),
]);
const jogadores = lerJogadores(dados);
const achar = (nome) => jogadores.find((j) => j.nome === nome);
const HEROI = "Tyrese Haliburton";
const aoEntrar = (alvo, fazer) => {
  const olho = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    olho.disconnect();
    fazer();
  }, { threshold: 0.35 });
  olho.observe(alvo);
};

criarPalpite(achar(HEROI));

// Cena 2: percorrer a fila de 2020.
const turma = turmaDe2020(jogadores);
const legenda = { recebe: "recebe " };
const fila = criarFila($("painel-fila"), turma, { dica: "Percorrer a fila", legenda });
aoEntrar($("painel-fila"), () => (semMovimento() ? fila.pronta(HEROI) : fila.acender(HEROI)));

// Cena 3: o contrato tabelado acaba e a mesma fila se reorganiza pelo jogo.
const depois = criarFila($("painel-depois"), turma, { dica: "Percorrer a fila depois da tabela", legenda });
depois.pronta(HEROI);
$("painel-depois").classList.add("mexeu"); // o convite a arrastar só aparece depois do botão
let livre = false;
const textos = {
  false: { botao: $("acabar").textContent, titulo: $("depois-titulo").textContent, texto: $("depois-texto").textContent, nota: $("depois-nota").textContent },
  true: { botao: "Voltar à tabela", titulo: "Quando negociam, os melhores ganham mais", texto: contarDepois(turma),
    nota: "Salários de 2024-25 convertidos para valores de 2022-23. A marca branca continua a de 2022-23." },
};
$("acabar").addEventListener("click", () => {
  livre = !livre;
  const t = textos[livre];
  $("acabar").textContent = t.botao;
  $("depois-titulo").textContent = t.titulo;
  $("depois-nota").textContent = t.nota;
  if (!livre) $("depois-texto").textContent = t.texto;
  depois.escolher(HEROI);
  depois.trocar(livre
    ? { valor: (j) => j.seguinte, ordenar: (a, b) => (a.j.seguinte === null) - (b.j.seguinte === null) || b.j.sugerido - a.j.sugerido, novos: { recebe: "agora ", antes: "antes " } }
    : { valor: (j) => j.salario, ordenar: (a, b) => a.j.escolha - b.j.escolha, novos: legenda },
  () => {
    $("painel-depois").classList.toggle("mexeu", !livre);
    if (livre) $("depois-texto").textContent = t.texto;
  });
});

// Cena 4: qualquer jogador. Comparação e lista só são montadas quando abertas.
let [atual, mostrarDuelo, marcarNaLista] = [achar(HEROI), null, null];
const mostrarFicha = criarFicha({ jogadores, fora: dados.fora }, escolher);
function escolher(j) {
  atual = j;
  mostrarFicha(j);
  mostrarDuelo?.(j);
  marcarNaLista?.(j);
}
$("duelo").addEventListener("toggle", () => {
  if (mostrarDuelo) return;
  mostrarDuelo = criarDuelo({ jogadores, fora: dados.fora });
  mostrarDuelo(atual);
});
$("elenco").addEventListener("toggle", () => {
  if (marcarNaLista) return;
  marcarNaLista = criarElenco({ jogadores, times: dados.times }, (j) => {
    escolher(j);
    $("ficha").scrollIntoView({ block: "center", behavior: semMovimento() ? "auto" : "smooth" });
  });
  marcarNaLista(atual);
});
escolher(achar("Desmond Bane"));
aoEntrar($("ficha"), () => mostrarFicha(atual, 0)); // os números contam do zero quando a ficha aparece
document.documentElement.classList.add("pronta");
