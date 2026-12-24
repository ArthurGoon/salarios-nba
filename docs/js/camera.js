// Câmera: gira em volta de um alvo e se afasta até caber o que a cena pede.
const G = Math.PI / 180;
export const misturar = (a, b, t) => a + (b - a) * t;

export function matriz(c, w, h) {
  const [sa, ca, se, ce] = [Math.sin(c.az * G), Math.cos(c.az * G), Math.sin(c.el * G), Math.cos(c.el * G)];
  const olho = [c.x + c.dist * ce * sa, c.y + c.dist * se, c.z + c.dist * ce * ca];
  const dir = [ca, 0, -sa];
  const cima = [-se * sa, ce, -se * ca];
  const tras = [ce * sa, se, ce * ca];
  const f = 1 / Math.tan((c.fov * G) / 2);
  const [fx, fy, n, l] = [(f * h) / w, f, 0.2, 700];
  const ponto = (v) => -(v[0] * olho[0] + v[1] * olho[1] + v[2] * olho[2]);
  const linha = (v, k) => [v[0] * k, v[1] * k, v[2] * k, ponto(v) * k];
  const [X, Y, Z] = [linha(dir, fx), linha(cima, fy), linha(tras, 1)];
  const [p, q] = [-(l + n) / (l - n), (-2 * l * n) / (l - n)];
  const pv = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    pv[i * 4] = X[i] - c.sx * Z[i];
    pv[i * 4 + 1] = Y[i] - c.sy * Z[i];
    pv[i * 4 + 2] = p * Z[i] + (i === 3 ? q : 0);
    pv[i * 4 + 3] = -Z[i];
  }
  return { pv, olho, dir, cima, tras, fx, fy };
}

// Ponto do ginásio na tela, em pixels, e quantos pixels tem um metro ali.
export function projetar(m, w, h, [x, y, z]) {
  const v = m.pv;
  const k = v[3] * x + v[7] * y + v[11] * z + v[15];
  return { x: ((v[0] * x + v[4] * y + v[8] * z + v[12]) / k * 0.5 + 0.5) * w, y: (0.5 - (v[1] * x + v[5] * y + v[9] * z + v[13]) / k * 0.5) * h, m: (m.fy * h) / 2 / k };
}

// Onde a tela toca o chão.
export function noChao(m, c, w, h, px, py) {
  const [u, v] = [((px / w) * 2 - 1 - c.sx) / m.fx, (1 - (py / h) * 2 - c.sy) / m.fy];
  const raio = [0, 1, 2].map((i) => m.dir[i] * u + m.cima[i] * v - m.tras[i]);
  if (raio[1] >= -1e-4) return null;
  const t = -m.olho[1] / raio[1];
  return [m.olho[0] + raio[0] * t, m.olho[2] + raio[2] * t];
}

// Acha a distância e o deslocamento para os pontos caberem no retângulo [esquerda, topo, direita, base].
export function enquadrar({ az, el, fov, pontos }, [e, t, d, b], w, h) {
  const meio = [0, 1, 2].map((i) => (Math.min(...pontos.map((p) => p[i])) + Math.max(...pontos.map((p) => p[i]))) / 2);
  const c = { x: meio[0], y: meio[1], z: meio[2], az, el, fov, dist: 20, sx: 0, sy: 0 };
  const caixa = () => {
    const m = matriz(c, w, h);
    const q = pontos.map((p) => projetar(m, w, h, p));
    const [xs, ys] = [q.map((p) => p.x), q.map((p) => p.y)];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  let [perto, longe] = [3, 500];
  for (let i = 0; i < 30; i++) {
    c.dist = (perto + longe) / 2;
    const q = caixa();
    if (q[2] - q[0] > d - e || q[3] - q[1] > b - t || !Number.isFinite(q[0])) perto = c.dist;
    else longe = c.dist;
  }
  c.dist = longe;
  const q = caixa();
  c.sx = ((e + d) - (q[0] + q[2])) / w;
  c.sy = -((t + b) - (q[1] + q[3])) / h;
  return c;
}

export function entre(a, b, t) {
  return Object.fromEntries(Object.keys(a).map((k) => [k, misturar(a[k], b[k], t)]));
}
