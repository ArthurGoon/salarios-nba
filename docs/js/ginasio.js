// Desenha o ginásio em WebGL 2, sem biblioteca. Recebe a câmera e o que está em cena e pinta um quadro.
import { matriz } from "./camera.js";
import { argola, ARO_ALTURA, cabide, cesta, cone, rede, vidro } from "./malha.js";

const BAIXA = 0.62; // altura do aro das cestas da turma

const COMUM = `#version 300 es
precision highp float;
uniform mat4 uPV; uniform vec3 uOlho; uniform float uEspelho;
const vec3 LUZ = normalize(vec3(-.42, 1., .38));
const vec3 PAREDE = vec3(.80, .89, .85);
float acaso(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float grao(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y); }
`;

const PROGRAMAS = {
  sala: [`in vec3 a; out vec3 p; void main() { p = a; gl_Position = uPV * vec4(a, 1.); }`,
    `in vec3 p; out vec4 cor; uniform float uFundo;
    float faixa(float v, float a, float b) { float w = fwidth(v); return smoothstep(a - w, a + w, v) - smoothstep(b - w, b + w, v); }
    void main() {
      float ao = abs(p.z - uFundo) < .01 ? p.x : p.z;
      vec3 c = mix(PAREDE, vec3(.90, .955, .92), smoothstep(1., 11., p.y));
      float j = fract(ao / 5.2);
      float janela = faixa(j, .12, .88) * faixa(p.y, 7.4, 12.);
      float trava = 1. - faixa(fract(j * 4.), .0, .05) ;
      c = mix(c, vec3(1., .985, .93), janela * trava * .9);
      float acol = 1. - smoothstep(1.98, 1.98 + fwidth(p.y) * 1.5, p.y);
      vec3 pano = vec3(.05, .40, .39) * (.86 + .14 * smoothstep(.0, .05, abs(fract(ao / 1.3) - .5)));
      pano *= .82 + .18 * smoothstep(0., 1.9, p.y);
      c = mix(c, pano, acol);
      c = mix(c, vec3(.98, .96, .9), faixa(p.y, 1.98, 2.06));
      cor = vec4(c, 1.);
    }`],

  chao: [`in vec3 a; out vec3 p; void main() { p = a; gl_Position = uPV * vec4(a, 1.); }`,
    `in vec3 p; out vec4 cor; uniform sampler2D uTabua; uniform float uAbre, uFim, uDez, uPinta, uHora, uSol;
    float traco(float v, float larg) { float w = fwidth(v); return 1. - smoothstep(larg - w * .5, larg + w * .8, abs(v)); }
    float dentro(float v, float a, float b) { float w = fwidth(v) + 1e-4; return smoothstep(a - w, a + w, v) * (1. - smoothstep(b - w, b + w, v)); }
    void main() {
      vec3 madeira = texture(uTabua, vec2(p.z / 3.3, p.x / 3.9)).rgb;
      madeira = pow(madeira, vec3(.86)) * vec3(1.04, .985, .90);
      float veio = dot(madeira, vec3(.33)) / .72;
      float dx = dentro(p.x, -.45, uFim + .45), dz = dentro(p.z, -uAbre, uAbre);
      vec3 tinta = vec3(.055, .435, .42) * mix(1., veio, .35);
      vec3 creme = vec3(.985, .965, .89);
      float larga = traco(p.x - round(p.x / uDez) * uDez, .035);
      float fina = traco(p.x - round(p.x / uDez * 2.) * uDez * .5, .014) * .45;
      float marca = max(larga, fina) * dentro(p.x, -.2, uFim + .2);
      vec3 c = mix(madeira, mix(tinta, creme, marca), dx * dz * uPinta);
      float moldura = max(traco(abs(p.z) - uAbre, .045) * dentro(p.x, -.5, uFim + .5), max(traco(p.x + .45, .045), traco(p.x - uFim - .45, .045)) * dentro(abs(p.z), -1., uAbre + .045));
      c = mix(c, creme, moldura * uPinta);
      // Sol das claraboias: losangos macios que correm com a hora.
      vec2 s = vec2(p.x * .94 + p.z * .34 - uHora, p.z * .94 - p.x * .34) / vec2(4.6, 7.2);
      vec2 q = abs(fract(s) - .5);
      float sol = smoothstep(.34, .27, q.x) * smoothstep(.43, .37, q.y) * (.4 + .6 * smoothstep(.012, .03, abs(q.x - .1)));
      c *= 1. + (sol * .17 - .10) * uSol;
      vec3 v = normalize(uOlho - p);
      float rasante = pow(1. - max(v.y, 0.), 3.);
      c += rasante * .10 * PAREDE;
      float longe = length(p.xz - vec2(uFim * .5, 0.));
      c *= 1. - .22 * smoothstep(9., 30., longe);
      cor = vec4(c, 1. - mix(.07, .34, rasante));
    }`],

  peca: [`in vec3 a, n; in vec3 c; out vec3 no, co, po; uniform vec3 uDesloc; uniform float uGiro, uSombra, uEscala;
    void main() {
      float s = sin(uGiro), k = cos(uGiro);
      vec3 p = vec3(a.x * k + a.z * s, a.y, a.z * k - a.x * s) * uEscala + uDesloc;
      no = vec3(n.x * k + n.z * s, n.y, n.z * k - n.x * s); co = c;
      if (uSombra > .5) p = vec3(p.x + p.y * .42, .012, p.z - p.y * .38);
      p.y *= uEspelho; po = p; gl_Position = uPV * vec4(p, 1.);
    }`,
    `in vec3 no, co, po; out vec4 cor; uniform float uAlfa, uSombra;
    void main() {
      if (uSombra > .5) { cor = vec4(.10, .14, .12, uAlfa); return; }
      vec3 n = normalize(no);
      float d = max(dot(n, LUZ), 0.), ceu = .5 + .5 * n.y;
      vec3 v = normalize(uOlho - po);
      float br = pow(max(dot(reflect(-LUZ, n), v), 0.), 24.) * .25;
      cor = vec4(co * (.44 + .22 * ceu + .5 * d) + br, uAlfa * (uEspelho < 0. ? exp(po.y * .75) : 1.));
    }`],

  bola: [`in vec2 a; in vec4 c; in vec4 k; in vec3 t; out vec2 q; out vec4 ki; out vec3 ti; out vec3 ce;
    uniform vec3 uDir, uCima;
    void main() {
      q = a * 1.06; ki = k; ti = t; ce = vec3(c.x, c.y * uEspelho, c.z);
      gl_Position = uPV * vec4(ce + (uDir * q.x + uCima * q.y) * c.w, 1.);
    }`,
    `in vec2 q; in vec4 ki; in vec3 ti; in vec3 ce; out vec4 cor; uniform vec3 uDir, uCima, uTras;
    void main() {
      float d = length(q), w = fwidth(d);
      float borda = 1. - smoothstep(1. - w * 1.2, 1., d);
      if (borda <= .003) discard;
      vec3 n = normalize(uDir * q.x + uCima * q.y + uTras * sqrt(max(0., 1. - d * d)));
      n.y *= uEspelho;
      float s = sin(ki.x), k = cos(ki.x), s2 = sin(ki.y), k2 = cos(ki.y);
      vec3 m = vec3(n.x * k + n.y * s, n.y * k - n.x * s, n.z);
      m = vec3(m.x, m.y * k2 + m.z * s2, m.z * k2 - m.y * s2);
      float g = .032, f = max(w * 1.1, .012);
      float gomo = min(min(abs(m.x), abs(m.y)), abs(abs(m.z) - (.46 + .38 * m.x * m.x)));
      gomo = 1. - smoothstep(g - f * .3, g + f, gomo);
      float pele = grao(vec2(atan(m.z, m.x) * 26., m.y * 34.));
      vec3 base = ti * (.93 + .12 * pele * smoothstep(.06, .01, w));
      base = mix(base, ti * .20 + vec3(.045, .02, .02), gomo * smoothstep(.34, .1, w));
      float dif = max(dot(n, LUZ), 0.), ceu = .5 + .5 * n.y;
      vec3 c = base * (.40 + .24 * ceu + .62 * dif);
      c += base * vec3(.25, .5, .42) * max(-n.y, 0.) * .30;
      vec3 v = normalize(uOlho - ce); v.y *= uEspelho;
      c += pow(max(dot(reflect(-LUZ, n), v), 0.), 18.) * .30;
      c += pow(1. - max(dot(n, v), 0.), 3.) * .10;
      if (uEspelho < 0.) c = mix(c, PAREDE, .25);
      cor = vec4(c, borda * ki.z);
    }`],

  marca: [`in vec2 a; in vec4 c; in vec4 k; out vec2 q; out vec4 ki;
    void main() { q = a; ki = k; gl_Position = uPV * vec4(c.x + a.x * c.z, .016 + k.w * .002, c.y + a.y * c.z * c.w, 1.); }`,
    `in vec2 q; in vec4 ki; out vec4 cor;
    void main() {
      float d = length(q), w = fwidth(d);
      if (ki.x < .5) { cor = vec4(.03, .10, .09, ki.z * smoothstep(1., ki.y, d)); return; }
      float luz = .5 + .5 * dot(normalize(q + 1e-5), normalize(vec2(-.6, -.6)));
      float aro = smoothstep(1., 1. - w * 1.5, d) * smoothstep(.70 - w, .70 + w, d);
      float fio = smoothstep(1., 1. - w * 1.5, d) * (1. - aro) * .20;
      vec3 c = mix(vec3(.98, .95, .88), vec3(.93, .27, .10) * (.86 + .22 * luz), step(.001, aro));
      cor = vec4(c, max(aro, fio) * ki.z);
    }`],

  fio: [`in vec2 a; in vec3 p, r; in vec4 t; in float g; out vec4 ti; out float u; uniform vec2 uTela;
    void main() {
      vec4 m = uPV * vec4(p.x, p.y * uEspelho, p.z, 1.), n = uPV * vec4(r.x, r.y * uEspelho, r.z, 1.);
      vec2 d = normalize((n.xy / n.w - m.xy / m.w) * uTela + 1e-5);
      vec4 o = mix(m, n, a.x * .5 + .5);
      o.xy += vec2(-d.y, d.x) * a.y * g / uTela * o.w; u = a.y;
      ti = t; gl_Position = o;
    }`, `in vec4 ti; in float u; out vec4 cor; void main() { cor = vec4(ti.rgb, ti.a * smoothstep(1., .45, abs(u))); }`],

  pano: [`in vec3 a; in vec2 u; out vec2 uv; out float br, al;
    uniform vec3 uDesloc; uniform float uGiro, uOnda, uDeita;
    void main() {
      float s = sin(uGiro), k = cos(uGiro);
      vec3 p = a; float o = 0.;
      if (uDeita < .5) { o = sin(a.x * 5. + a.y * 3. + uOnda) * .035 * (1. - u.y) + .10 * (1. - 4. * a.x * a.x / 1.4); p.z += o; }
      p = vec3(p.x * k + p.z * s, p.y, p.z * k - p.x * s) + uDesloc;
      al = uEspelho < 0. ? exp(-p.y * 1.1) : 1.; p.y *= uEspelho; uv = u; br = 1. + cos(a.x * 5. + a.y * 3. + uOnda) * .07 * (1. - u.y) - a.x * .10;
      gl_Position = uPV * vec4(p, 1.);
    }`, `in vec2 uv; in float br, al; out vec4 cor; uniform sampler2D uFigura; uniform float uAlfa, uDeita;
    void main() { vec4 t = texture(uFigura, uv); if (t.a < .02) discard; cor = vec4(t.rgb / max(t.a, .001) * mix(br, 1., uDeita), t.a * uAlfa * al); }`],
};

const QUADRADO = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);

export class Ginasio {
  constructor(tela, piso) {
    const gl = tela.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("sem WebGL 2");
    Object.assign(this, { tela, gl, prog: {}, malhas: {} });
    for (const [nome, [v, f]] of Object.entries(PROGRAMAS)) this.prog[nome] = this.compilar(v, f);
    this.quad = this.guardar(QUADRADO);
    for (const [nome, dados] of Object.entries({ cesta: cesta(), vidro: vidro(), cone: cone(), cabide: cabide(), argola: argola() })) {
      this.malhas[nome] = { b: this.guardar(dados), n: dados.length / 9 };
    }
    this.lotes = Object.fromEntries(["bola", "marca", "fio", "pano"].map((n) => [n, gl.createBuffer()]));
    this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    this.tabua = this.textura(piso, true);
    this.figuras = {};
    this.redinha = rede(0, null);
  }

  compilar(v, f) {
    const { gl } = this;
    const p = gl.createProgram();
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, COMUM + fonte);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u, a: (nome) => gl.getAttribLocation(p, nome) };
  }

  guardar(dados) {
    const { gl } = this;
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    return b;
  }

  textura(fonte, repete = false, velha = null) {
    const { gl } = this;
    const t = velha ?? gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }

  figura(nome, fonte) {
    this.figuras[nome] = this.textura(fonte, false, this.figuras[nome]);
  }

  medir(w, h, dpr) {
    [this.w, this.h] = [w, h];
    [this.tela.width, this.tela.height] = [Math.round(w * dpr), Math.round(h * dpr)];
  }

  usar(nome, valores = {}) {
    const { gl } = this;
    const { p, u } = this.prog[nome];
    gl.useProgram(p);
    const todos = { uPV: this.m.pv, uOlho: this.m.olho, uDir: this.m.dir, uCima: this.m.cima, uTras: this.m.tras, uEspelho: this.espelho, uTela: [this.tela.width / 2, this.tela.height / 2], ...valores };
    for (const [k, v] of Object.entries(todos)) {
      if (u[k] === undefined) continue;
      if (k === "uPV") gl.uniformMatrix4fv(u[k], false, v);
      else if (typeof v === "number") gl.uniform1f(u[k], v);
      else gl[`uniform${v.length}fv`](u[k], v);
    }
    return this.prog[nome];
  }

  // Liga colunas de um buffer aos atributos do programa.
  ligar(prog, colunas, passo = 0) {
    const { gl } = this;
    const total = colunas.reduce((s, [, n]) => s + n, 0) * 4;
    let de = 0;
    for (const [nome, n] of colunas) {
      const l = prog.a(nome);
      if (l >= 0) {
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, n, gl.FLOAT, false, total, de);
        gl.vertexAttribDivisor(l, passo);
        this.acesos.add(l);
      }
      de += n * 4;
    }
  }

  soltar() {
    for (const l of this.acesos) {
      this.gl.disableVertexAttribArray(l);
      this.gl.vertexAttribDivisor(l, 0);
    }
    this.acesos.clear();
  }

  plano(nome, pontos, valores) {
    const { gl } = this;
    const prog = this.usar(nome, valores);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lotes.pano);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pontos), gl.DYNAMIC_DRAW);
    this.ligar(prog, [["a", 3]]);
    gl.drawArrays(gl.TRIANGLES, 0, pontos.length / 3);
    this.soltar();
  }

  peca(nome, desloc, { alfa = 1, sombra = 0, giro = 0, escala = 1 } = {}) {
    const { gl } = this;
    const { b, n } = this.malhas[nome];
    const prog = this.usar("peca", { uDesloc: desloc, uAlfa: alfa, uSombra: sombra, uGiro: giro, uEscala: escala });
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    this.ligar(prog, [["a", 3], ["n", 3], ["c", 3]]);
    gl.drawArrays(gl.TRIANGLES, 0, n);
    this.soltar();
  }

  // Desenha muitas cópias do quadrado, uma por linha de "dados".
  lote(nome, dados, colunas) {
    if (!dados.length) return;
    const { gl } = this;
    const prog = this.usar(nome);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    this.ligar(prog, [["a", 2]]);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lotes[nome]);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dados), gl.DYNAMIC_DRAW);
    const por = colunas.reduce((s, [, n]) => s + n, 0);
    this.ligar(prog, colunas, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dados.length / por);
    this.soltar();
  }

  folha(figura, vertices, valores) {
    const { gl } = this;
    if (!this.figuras[figura]) return;
    const prog = this.usar("pano", valores);
    gl.bindTexture(gl.TEXTURE_2D, this.figuras[figura]);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lotes.pano);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    this.ligar(prog, [["a", 3], ["u", 2]]);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 5);
    this.soltar();
  }

  bolas(e) {
    const { olho } = this.m;
    const lista = e.bolas.filter((b) => b.alfa > 0.01).map((b) => [b, (b.x - olho[0]) ** 2 + (b.y - olho[1]) ** 2 + (b.z - olho[2]) ** 2]);
    lista.sort((a, b) => b[1] - a[1]);
    this.lote("bola", lista.flatMap(([b]) => [b.x, b.y, b.z, b.r, b.giro, b.tomba, b.alfa, 0, ...b.cor]), [["c", 4], ["k", 4], ["t", 3]]);
  }

  redes(e) {
    if (e.cesta.alfa < 0.02) return;
    const g = Math.max(1, this.tela.height / 900);
    this.lote("fio", rede(e.cesta.x, e.cesta.passagem).flatMap(([p, r]) => [...p, ...r, 0.99, 0.98, 0.94, 0.95 * e.cesta.alfa, g]), [["p", 3], ["r", 3], ["t", 4], ["g", 1]]);
  }

  pintar(camera, e) {
    const { gl, tela } = this;
    this.acesos ??= new Set();
    this.m = matriz(camera, this.w, this.h);
    this.espelho = 1;
    gl.viewport(0, 0, tela.width, tela.height);
    gl.clearColor(0.8, 0.89, 0.85, 1);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const [X0, X1, Z0, Z1, H] = [-90, e.fim + e.parede[0] + (e.abre - 1.45) * 5, -e.parede[1] - (e.abre - 1.45) * 3, 80, 16];
    const parede = (a, b) => [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], H, b[1]], [a[0], 0, a[1]], [b[0], H, b[1]], [a[0], H, a[1]]].flat();

    // O que o piso encerado reflete vem primeiro, de cabeça para baixo.
    this.espelho = -1;
    if (e.cesta.alfa > 0.02) this.peca("cesta", [e.cesta.x, 0, 0], { alfa: e.cesta.alfa });
    if (e.cone.alfa > 0.02) this.peca("cone", [e.cone.x, 0, e.cone.z], { alfa: e.cone.alfa });
    this.camisa(e);
    this.bolas(e);
    this.espelho = 1;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, this.tabua);
    this.plano("chao", [X0, 0, Z0, X1, 0, Z0, X1, 0, Z1, X0, 0, Z0, X1, 0, Z1, X0, 0, Z1], { uAbre: e.abre, uFim: e.fim, uDez: e.fim / 5, uPinta: 1, uHora: e.hora, uSol: e.sol });
    this.plano("sala", [...parede([X0, Z0], [X1, Z0]), ...parede([X1, Z0], [X1, Z1])], { uFundo: Z0 });

    // Pintura e sombras, coladas no chão.
    gl.depthMask(false);
    this.numeros(e);
    const marcas = [];
    for (const a of e.aros) if (a.alfa > 0.01) marcas.push(a.x + a.r * 0.22, a.z - a.r * 0.2, a.r * 1.12, 1, 0, 0.72, 0.28 * a.alfa, 0);
    for (const a of e.aros) if (a.alfa > 0.01) marcas.push(a.x, a.z, a.r, 1, 1, 0, a.alfa, 1);
    for (const b of e.bolas) {
      if (b.alfa < 0.01) continue;
      const alto = Math.max(0, b.y - b.r);
      marcas.push(b.x + b.y * 0.42 * 0.8, b.z - b.y * 0.38 * 0.8, b.r * (1.12 + alto * 0.22), 0.9, 0, 0.45 / (1 + alto * 0.5), (0.5 * b.alfa) / (1 + alto * 0.45), 2);
    }
    this.lote("marca", marcas, [["c", 4], ["k", 4]]);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    if (e.cesta.alfa > 0.02) this.peca("cesta", [e.cesta.x, 0, 0], { alfa: 0.26 * e.cesta.alfa, sombra: 1 });
    if (e.cone.alfa > 0.02) this.peca("cone", [e.cone.x, 0, e.cone.z], { alfa: 0.3 * e.cone.alfa, sombra: 1 });
    if (e.camisa.alfa > 0.02) this.peca("cabide", [e.camisa.x, 0, e.camisa.z], { alfa: 0.26 * e.camisa.alfa, sombra: 1 });
    for (const a of e.aros) if (a.pe > 0.02) this.peca("cesta", [a.x, 0, a.z], { alfa: 0.22 * a.pe * a.alfa, sombra: 1, escala: a.escala });
    gl.depthFunc(gl.LEQUAL);

    this.fios(e.fios);
    gl.depthMask(e.cesta.alfa > 0.9); // translúcida, não esconde a bola que caiu atrás
    if (e.cesta.alfa > 0.02) this.peca("cesta", [e.cesta.x, 0, 0], { alfa: e.cesta.alfa });
    gl.depthMask(true);
    if (e.cone.alfa > 0.02) this.peca("cone", [e.cone.x, 0, e.cone.z], { alfa: e.cone.alfa });
    this.cestinhas(e.aros.filter((a) => a.alfa * e.baixas > 0.02), e.baixas);
    this.camisa(e);
    this.redes(e);
    this.bolas(e);
    gl.depthMask(false);
    if (e.cesta.alfa > 0.02) this.peca("vidro", [e.cesta.x, 0, 0], { alfa: 0.3 * e.cesta.alfa });
    gl.depthMask(true);
  }

  fios(lista) {
    const g = this.tela.height / this.h;
    this.lote("fio", lista.flatMap(({ p, r, cor, alfa, g: larga }) => [...p, ...r, ...cor, alfa, larga * g]), [["p", 3], ["r", 3], ["t", 4], ["g", 1]]);
  }

  // A turma: cestas baixas, só aro e rede. A do jogador escolhido sobe e ganha tabela ("pe" vai de 0 a 1).
  cestinhas(lista, forca) {
    if (!lista.length) return;
    const g = Math.max(1, this.tela.height / 1000);
    const fios = [];
    for (const a of lista) {
      const em = BAIXA + (ARO_ALTURA * a.escala - BAIXA) * a.pe;
      const tam = 1 + (a.escala - 1) * a.pe;
      this.peca("argola", [a.x, em, a.z], { alfa: a.alfa * forca, escala: tam });
      if (a.pe > 0.02) this.peca("cesta", [a.x, em - ARO_ALTURA * a.escala, a.z], { alfa: a.pe * a.alfa, escala: a.escala });
      const no = (p) => [p[0] * tam + a.x, em + (p[1] - ARO_ALTURA) * tam, p[2] * tam + a.z];
      for (const [p, r] of this.redinha) fios.push(...no(p), ...no(r), 0.99, 0.98, 0.94, 0.9 * a.alfa * forca, g);
    }
    this.lote("fio", fios, [["p", 3], ["r", 3], ["t", 4], ["g", 1]]);
    this.gl.depthMask(false);
    for (const a of lista) if (a.pe > 0.02) this.peca("vidro", [a.x, 0, a.z], { alfa: 0.34 * a.pe * a.alfa, escala: a.escala });
    this.gl.depthMask(true);
  }

  camisa({ camisa: c }) {
    if (c.alfa < 0.02) return;
    this.peca("cabide", [c.x, 0, c.z], { alfa: c.alfa, giro: c.giro });
    const [N, L, A, y0] = [14, 1.46, 1.8, 0.72];
    const v = [];
    const p = (i, j) => v.push((i / N - 0.5) * L, y0 + (j / N) * A, 0.03, i / N, 1 - j / N);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([a, b]) => p(i + a, j + b));
    this.folha("camisa", v, { uDesloc: [c.x, 0, c.z], uGiro: c.giro, uOnda: c.onda, uDeita: 0, uAlfa: c.alfa });
  }

  // 0, 10, 20... pintados no chão, virados para quem olha.
  numeros({ fim, numeros: { z, tam, giro, alfa } }) {
    const v = [];
    const [s, k] = [Math.sin(giro), Math.cos(giro)];
    for (let i = 0; i <= 5; i++) {
      const p = (a, b) => v.push((i * fim) / 5 + (a * 2 * k + b * s) * tam, 0.014, z + (b * k - a * 2 * s) * tam, (i + a + 0.5) / 6, b + 0.5);
      [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].forEach(([a, b]) => p(a, b));
    }
    this.folha("numeros", v, { uDesloc: [0, 0, 0], uGiro: 0, uOnda: 0, uDeita: 1, uAlfa: alfa });
  }
}
