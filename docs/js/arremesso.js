// O arremesso: do ombro da camisa até o ponto do chão que marca o salário. Metros e segundos.
import { ARO_ALTURA, ARO_RAIO, TABELA } from "./malha.js";

const G = 9.8;
export const SAIDA = [-0.6, 2.55]; // ao lado do ombro da camisa, pouco abaixo do aro
const LADO = 1.22; // folga para passar ao lado da tabela
const NA_CESTA = 0.33; // menos que um aro de distância entra

const arco = (a, b, alto) => {
  const h = Math.max(alto, a[1] + 0.1, b[1] + 0.1);
  const [sobe, desce] = [Math.sqrt((2 * (h - a[1])) / G), Math.sqrt((2 * (h - b[1])) / G)];
  return { a, b, dura: sobe + desce, em: (t) => [a[0] + ((b[0] - a[0]) * t) / (sobe + desce), h - (G / 2) * (t - sobe) ** 2] };
};

export function arremessar(cesta, alvo, r) {
  const d = alvo - cesta;
  const partes = [];
  const chao = [alvo, r];
  if (Math.abs(d) <= NA_CESTA) {
    const boca = [cesta, ARO_ALTURA];
    partes.push({ ...arco(SAIDA, boca, ARO_ALTURA + 1 + cesta * 0.09), tipo: "voo" });
    const [y0, y1, v] = [ARO_ALTURA, ARO_ALTURA - 0.75, 2.2]; // a rede segura a bola
    partes.push({ dura: (y0 - y1) / v, em: (t) => [cesta, y0 - v * t], tipo: "rede" });
    partes.push({ ...arco([cesta, y1], chao, y1), tipo: "voo" });
  } else if (d > 0 && d < 1.7) {
    // Um pouco longa: bate no lado do aro e contorna a tabela.
    const lado = [cesta, ARO_ALTURA + r + 0.02];
    const [z0, z1, ate] = [ARO_RAIO, LADO, Math.min(1, (TABELA - r - 0.05) / d)];
    const volta = arco(lado, chao, ARO_ALTURA + 1);
    partes.push({ ...arco(SAIDA, lado, ARO_ALTURA + 1.1 + cesta * 0.09), z: (k) => z0 * k, tipo: "voo" });
    partes.push({ ...volta, z: (k) => z0 + (z1 - z0) * Math.sin((Math.min(1, k / ate) * Math.PI) / 2), tipo: "aro" });
  } else if (d < 0 && d > -1.7) {
    const bico = [cesta - ARO_RAIO, ARO_ALTURA + r + 0.02];
    partes.push({ ...arco(SAIDA, bico, ARO_ALTURA + 1.1 + cesta * 0.09), tipo: "voo" });
    partes.push({ ...arco(bico, chao, ARO_ALTURA + 0.9), tipo: "aro" });
  } else {
    let alto = 3.7 + alvo * 0.1;
    let voo = arco(SAIDA, chao, alto);
    // Bola longa passa por cima da tabela.
    const alturaNaTabela = () => voo.em(((cesta + TABELA + 0.1 - SAIDA[0]) / (alvo - SAIDA[0])) * voo.dura)[1];
    while (d > 0 && alturaNaTabela() < 4.45 && alto < 14) voo = arco(SAIDA, chao, (alto += 0.15));
    partes.push({ ...voo, tipo: "voo" });
  }
  const cai = partes.reduce((s, p) => s + p.dura, 0);
  const zFim = partes.at(-1).z?.(1) ?? 0;
  let queda = partes.at(-1).tipo === "voo" ? 1.15 : 0.9;
  for (let i = 0; i < 4; i++) {
    partes.push({ ...arco(chao, chao, r + queda), z: () => zFim, tipo: "quique" });
    queda *= 0.36;
  }
  const dura = partes.reduce((s, p) => s + p.dura, 0);
  return {
    cai, dura,
    em(t) {
      let k = 0;
      while (k < partes.length - 1 && t > partes[k].dura) t -= partes[k++].dura;
      const p = partes[k];
      const s = Math.min(t, p.dura);
      const [x, y] = p.em(s);
      return { x, y, z: p.z?.(s / p.dura) ?? 0, tipo: p.tipo };
    },
  };
}
