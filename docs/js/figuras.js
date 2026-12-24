// Desenhos que viram textura: os números do chão e a camisa de cada jogador, sem logotipo.
const novaTela = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

export function numerosDoChao() {
  const c = novaTela(6 * 256, 128);
  const g = c.getContext("2d");
  Object.assign(g, { font: "112px Camisa", textAlign: "center", textBaseline: "middle", fillStyle: "#fbf4e1" });
  for (let i = 0; i <= 5; i++) g.fillText(String(i * 10), i * 256 + 128, 68);
  return c;
}

// Contorno de uma regata em uma caixa de 610 por 750.
const CORPO = "M158 28C186 40 196 62 204 96C222 168 262 204 305 204C348 204 388 168 406 96C414 62 424 40 452 28L512 46C506 128 526 214 584 262C574 420 578 580 588 716C420 744 190 744 22 716C32 580 36 420 26 262C84 214 104 128 98 46Z";
const GOLA = "M158 28C186 40 196 62 204 96C222 168 262 204 305 204C348 204 388 168 406 96C414 62 424 40 452 28";
const CAVAS = ["M98 46C104 128 84 214 26 262", "M512 46C506 128 526 214 584 262"];
const FUNDO = "M158 28C200 6 410 6 452 28C424 40 414 62 406 90C360 112 250 112 204 90C196 62 186 40 158 28Z";

export function desenharCamisa(g, { nome, numero, cor, faixa, texto }) {
  const corpo = new Path2D(CORPO);
  g.save();
  g.lineJoin = g.lineCap = "round";
  g.fillStyle = cor;
  g.fill(new Path2D(FUNDO));
  g.fillStyle = "rgba(0,0,0,.34)";
  g.fill(new Path2D(FUNDO));
  g.fillStyle = cor;
  g.fill(corpo);
  g.save();
  g.clip(corpo);
  const luz = g.createLinearGradient(0, 0, 610, 0);
  [[0, "rgba(0,0,0,.24)"], [0.16, "rgba(255,255,255,.05)"], [0.36, "rgba(255,255,255,.13)"], [0.7, "rgba(0,0,0,.02)"], [1, "rgba(0,0,0,.30)"]].forEach(([p, c]) => luz.addColorStop(p, c));
  g.fillStyle = luz;
  g.fillRect(0, 0, 610, 750);
  g.fillStyle = faixa;
  g.fillRect(0, 690, 610, 16);
  g.restore();
  g.strokeStyle = faixa;
  g.lineWidth = 17;
  g.stroke(new Path2D(GOLA));
  CAVAS.forEach((c) => g.stroke(new Path2D(c)));
  g.fillStyle = texto;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const escrever = (t, y, maximo, largura) => {
    g.font = `${maximo}px Camisa`;
    const w = g.measureText(t).width;
    g.font = `${Math.min(maximo, (maximo * largura) / w)}px Camisa`;
    g.fillText(t, 305, y);
  };
  if (numero === undefined) escrever(nome.toUpperCase(), 420, 150, 470);
  else {
    escrever(nome.toUpperCase(), 306, 84, 400);
    escrever(String(numero), 610, 330, 380);
  }
  g.restore();
}

export function camisa(dados) {
  const c = novaTela(610, 750);
  desenharCamisa(c.getContext("2d"), dados);
  return c;
}
