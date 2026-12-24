// Carrega os dados, liga o ginásio e começa.
import { lerJogadores } from "./calculos.js";
import { $ } from "./comum.js";
import { Ginasio } from "./ginasio.js";
import { Ginasio2D } from "./ginasio2d.js";
import { iniciar } from "./historia.js";

const imagem = async (caminho) => createImageBitmap(await (await fetch(caminho)).blob());
const [dados, piso] = await Promise.all([fetch("dados.json").then((r) => r.json()), imagem("piso.webp"), document.fonts.load("40px Camisa", "A0ç")]);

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
