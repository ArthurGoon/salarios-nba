// Peças do ginásio em triângulos: posição, normal e cor em cada vértice.
const [PETROLEO, CLARO, ARO, CINZA] = [[0.03, 0.29, 0.29], [0.99, 0.98, 0.94], [0.9, 0.24, 0.09], [0.36, 0.42, 0.42]];

function criar() {
  const v = [];
  const face = (a, b, c, d, n, cor) => [a, b, c, a, c, d].forEach((p) => v.push(...p, ...n, ...cor));
  return {
    v,
    caixa([x0, y0, z0], [x1, y1, z1], cor) {
      face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], cor);
      face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], cor);
      face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], cor);
      face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], cor);
      face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], cor);
    },
    // Barra redonda de a até b, com raio que pode mudar.
    barra(a, b, r0, r1, cor, lados = 14) {
      const d = a.map((x, i) => b[i] - x);
      const t = Math.hypot(...d);
      const e = d.map((x) => x / t);
      const u = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cruz = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      let p = cruz(e, u);
      p = p.map((x) => x / Math.hypot(...p));
      const s = cruz(e, p);
      const raio = (i) => p.map((x, k) => x * Math.cos((i / lados) * 2 * Math.PI) + s[k] * Math.sin((i / lados) * 2 * Math.PI));
      for (let i = 0; i < lados; i++) {
        const [m, n] = [raio(i), raio(i + 1)];
        const q = [a.map((x, k) => x + m[k] * r0), a.map((x, k) => x + n[k] * r0), b.map((x, k) => x + n[k] * r1), b.map((x, k) => x + m[k] * r1)];
        [[0, m], [1, n], [2, n], [0, m], [2, n], [3, m]].forEach(([k, no]) => v.push(...q[k], ...no, ...cor));
      }
    },
    rosca(R, r, y, cor) {
      const [A, B] = [40, 10];
      const p = (i, j) => {
        const [a, b] = [(i / A) * 2 * Math.PI, (j / B) * 2 * Math.PI];
        const n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
        return [Math.cos(a) * R + n[0] * r, y + n[1] * r, Math.sin(a) * R + n[2] * r, ...n, ...cor];
      };
      for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([a, b]) => v.push(...p(i + a, j + b)));
    },
  };
}

export const ARO_RAIO = 0.37;
export const ARO_ALTURA = 3.05;
export const TABELA = ARO_RAIO + 0.2; // distância do centro do aro até a tabela

// Cesta móvel, com o centro do aro em x = 0 e a tabela voltada para quem arremessa.
export function cesta() {
  const m = criar();
  const T = TABELA;
  m.caixa([T + 0.95, 0.06, -0.62], [T + 2.35, 0.5, 0.62], PETROLEO);
  m.caixa([T + 0.93, 0.5, -0.64], [T + 2.37, 0.56, 0.64], CLARO);
  for (const x of [T + 1.1, T + 2.2]) for (const z of [-0.5, 0.5]) m.barra([x, 0.08, z - 0.05], [x, 0.08, z + 0.05], 0.08, 0.08, CINZA);
  m.barra([T + 1.75, 0.5, 0], [T + 1.0, 2.9, 0], 0.13, 0.1, PETROLEO);
  m.barra([T + 2.15, 0.5, 0], [T + 1.2, 2.5, 0], 0.05, 0.05, PETROLEO);
  m.barra([T + 1.0, 2.9, 0], [T + 0.05, 3.55, 0], 0.09, 0.07, PETROLEO);
  m.barra([T + 1.05, 2.72, 0], [T + 0.05, 3.1, 0], 0.07, 0.06, PETROLEO);
  m.caixa([T + 0.02, 2.82, -0.98], [T + 0.08, 2.92, 0.98], PETROLEO); // almofada de baixo
  for (const z of [-0.98, 0.92]) m.caixa([T, 2.88, z], [T + 0.06, 4.02, z + 0.06], CLARO);
  for (const y of [2.88, 3.96]) m.caixa([T, y, -0.98], [T + 0.06, y + 0.06, 0.98], CLARO);
  for (const z of [-0.34, 0.29]) m.caixa([T - 0.012, 3.12, z], [T, 3.62, z + 0.05], ARO);
  for (const y of [3.12, 3.57]) m.caixa([T - 0.012, y, -0.34], [T, y + 0.05, 0.34], ARO);
  m.caixa([ARO_RAIO, ARO_ALTURA - 0.05, -0.11], [T, ARO_ALTURA + 0.02, 0.11], ARO);
  m.rosca(ARO_RAIO, 0.03, ARO_ALTURA, ARO);
  return new Float32Array(m.v);
}

export function vidro() {
  const m = criar();
  m.caixa([TABELA + 0.02, 2.92, -0.93], [TABELA + 0.04, 3.98, 0.93], [0.93, 0.98, 0.97]);
  return new Float32Array(m.v);
}

export function cone() {
  const m = criar();
  const [A, B] = [[0.98, 0.73, 0.05], CLARO];
  m.caixa([-0.27, 0, -0.27], [0.27, 0.05, 0.27], A);
  m.barra([0, 0.05, 0], [0, 0.3, 0], 0.2, 0.14, A, 24);
  m.barra([0, 0.3, 0], [0, 0.45, 0], 0.14, 0.1, B, 24);
  m.barra([0, 0.45, 0], [0, 0.68, 0], 0.1, 0.045, A, 24);
  m.barra([0, 0.68, 0], [0, 0.69, 0], 0.045, 0.001, A, 24);
  return new Float32Array(m.v);
}

// Cabideiro da camisa.
export function cabide() {
  const m = criar();
  m.barra([0, 0, 0], [0, 0.05, 0], 0.34, 0.3, CINZA, 24);
  m.barra([0, 0.05, 0], [0, 2.42, 0], 0.028, 0.028, CINZA);
  m.barra([-0.36, 2.3, 0], [0, 2.42, 0], 0.022, 0.022, CINZA);
  m.barra([0.36, 2.3, 0], [0, 2.42, 0], 0.022, 0.022, CINZA);
  return new Float32Array(m.v);
}

// Só o aro, para as cestas baixas da turma. O centro fica na altura zero.
export function argola() {
  const m = criar();
  m.rosca(ARO_RAIO, 0.045, 0, ARO);
  return new Float32Array(m.v);
}

// Fios da rede, do aro para baixo. "abre" infla a rede quando a bola passa na altura y.
export function rede(x, passagem) {
  const [N, L, H] = [12, 5, 0.62];
  const fios = [];
  const no = (i, l) => {
    const f = l / L;
    const y = ARO_ALTURA - 0.02 - f * H;
    const infla = passagem === null ? 0 : 0.13 * Math.exp(-(((y - passagem) / 0.16) ** 2)) * Math.min(1, f * 3);
    const r = ARO_RAIO * (1 - 0.46 * Math.sin((f * Math.PI) / 2)) + infla;
    const a = ((i + (l % 2) / 2) / N) * 2 * Math.PI;
    return [x + Math.cos(a) * r, y, Math.sin(a) * r];
  };
  for (let l = 0; l < L; l++) for (let i = 0; i < N; i++) {
    fios.push([no(i, l), no(i, l + 1)], [no(i + (l % 2), l), no(i + (l % 2 ? 0 : -1), l + 1)]);
  }
  return fios;
}
