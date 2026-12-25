// Carrega os dados, liga o ginásio e começa.
import { lerJogadores } from "./calculos.js";
import { $ } from "./comum.js";
import { Ginasio } from "./ginasio.js";
import { Ginasio2D } from "./ginasio2d.js";
import { iniciar } from "./historia.js";
import { baixar } from "./baixar.js";

// Celular deitado: a cena inteira encolhe para caber, em vez de cortar.
const [janela, deitado] = [document.querySelector("meta[name=viewport]"), matchMedia("(orientation: landscape)")];
function ajustarJanela() {
  const [menor, maior] = [screen.width, screen.height].sort((a, b) => a - b);
  if (!matchMedia("(pointer: coarse)").matches || menor > 559) return;
  janela.content = deitado.matches ? `width=${Math.round((maior / menor) * 660)}` : "width=device-width, initial-scale=1";
}
ajustarJanela();
deitado.addEventListener("change", ajustarJanela);

const imagem = async (caminho) => createImageBitmap(await baixar(caminho, "blob"));
const [dados, piso] = await Promise.all([baixar("dados.json"), imagem("piso.webp"), document.fonts.load("40px Camisa", "A0ç").catch(() => {})]);

function abrir() {
  const tela = $("quadra");
  if (new URLSearchParams(location.search).has("simples")) return new Ginasio2D(tela);
  try {
    return new Ginasio(tela, piso);
  } catch {
    const outra = tela.cloneNode(); // um canvas só aceita um tipo de desenho
    tela.replaceWith(outra);
    return new Ginasio2D(outra);
  }
}
iniciar(dados, lerJogadores(dados), abrir());
