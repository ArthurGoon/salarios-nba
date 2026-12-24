"""Gera o piso de bordo da quadra, uma textura que se repete sem emenda.

    python arte/piso.py   # precisa de numpy e pillow; grava docs/piso.webp
"""

from pathlib import Path

import numpy as np
from PIL import Image

LARGURA, ALTURA, TABUA = 1008, 1200, 36


def ondas(sorteio, tamanho, passos):
    """Ruído suave que termina onde começa, para a textura repetir."""
    x = np.arange(tamanho) / tamanho * 2 * np.pi
    return sum(sorteio.normal() / k**0.7 * np.cos(k * x + sorteio.uniform(0, 7)) for k in passos)


def piso():
    sorteio = np.random.default_rng(7)
    claro, escuro = np.array([238, 205, 152.0]), np.array([205, 158, 98.0])
    imagem = np.zeros((ALTURA, LARGURA, 3))
    for coluna in range(LARGURA // TABUA):
        inicio = sorteio.integers(0, ALTURA)
        cortes = inicio + np.cumsum([0, *sorteio.dirichlet([6, 6, 6]) * ALTURA]).astype(int)
        for de, ate in zip([*cortes[:-1]], [*cortes[1:-1], inicio + ALTURA], strict=True):
            linhas = np.arange(de, ate) % ALTURA
            n = len(linhas)
            tom = np.clip(sorteio.normal(0.28, 0.13), 0.02, 0.62)
            veio = np.repeat(sorteio.normal(0, 1, TABUA // 2), 2)[:, None]
            deriva = ondas(sorteio, ALTURA, range(1, 5))[linhas][None, :] * 0.6
            fibra = np.sin((np.arange(TABUA)[:, None] * 0.55 + deriva * 1.7 + sorteio.uniform(0, 6))) * 0.035
            ruido = sorteio.normal(0, 0.012, (TABUA, n)) + veio * 0.018
            mistura = np.clip(tom + fibra + ruido, 0, 1)
            cor = claro + (escuro - claro) * mistura[..., None]
            cor[0] *= 0.80
            cor[1] *= 0.94
            cor[:, 0] *= 0.80
            x = coluna * TABUA
            imagem[linhas[:, None], np.arange(x, x + TABUA)[None, :]] = cor.transpose(1, 0, 2)
    return Image.fromarray(np.clip(imagem, 0, 255).astype("uint8"))


if __name__ == "__main__":
    destino = Path(__file__).resolve().parents[1] / "docs" / "piso.webp"
    piso().save(destino, quality=62, method=6)
    print(destino.stat().st_size // 1024, "KB")
