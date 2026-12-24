"""Desenha a letra de camisa usada nos títulos da página: traço único e cantos cortados.

    python arte/fonte_camisa.py   # precisa de fonttools e brotli; grava docs/fontes/camisa.woff2

Cada letra é uma lista de traços (linhas engrossadas) e de polígonos prontos, em uma caixa de 700 de altura.
"""

from math import hypot
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ALTURA, TRACO, FOLGA = 700, 136, 26
E, B, T, C = TRACO / 2, TRACO / 2, ALTURA - TRACO / 2, 74  # esquerda, base, topo e corte do canto
M = ALTURA / 2


def engrossar(pontos, fechado=False):
    """Contorno de uma linha com espessura TRACO e quinas vivas. Linha fechada devolve borda de fora e de dentro."""
    n = len(pontos)

    def lado(sinal):
        saida = []
        for i, (x, y) in enumerate(pontos):
            normais = []
            for a, b in ((i - 1, i), (i, i + 1)):
                if fechado or (a >= 0 and b < n):
                    (x0, y0), (x1, y1) = pontos[a % n], pontos[b % n]
                    d = hypot(x1 - x0, y1 - y0)
                    normais.append(((y1 - y0) / d, -(x1 - x0) / d))
            nx, ny = sum(v[0] for v in normais), sum(v[1] for v in normais)
            escala = sinal * E * len(normais) / (nx * nx + ny * ny)
            if len(normais) == 1:
                escala = sinal * E
            saida.append((x + nx * escala, y + ny * escala))
        return saida

    fora, dentro = lado(1), lado(-1)[::-1]
    return [fora, dentro] if fechado else [fora + dentro]


def area(p):
    return sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(p, p[1:] + p[:1], strict=True)) / 2


def horario(p):
    return p if area(p) < 0 else p[::-1]


def letras():
    """Devolve {caractere: (largura, traços abertos, traços fechados, polígonos)}."""
    w = 430
    d = w - E
    meio = w / 2
    oito = [(E + C, B), (d - C, B), (d, B + C), (d, T - C), (d - C, T), (E + C, T), (E, T - C), (E, B + C)]
    gomo = 62

    def linha(*p):
        return list(p)

    def arco(y0, y1, esquerda=0):
        """Barriga do B, do P e do R: sai da haste em y0 e volta em y1."""
        return linha((esquerda, y0), (d - C, y0), (d, y0 + C), (d, y1 - C), (d - C, y1), (esquerda, y1))

    ponto = [(0, 0), (TRACO, 0), (TRACO, TRACO), (0, TRACO)]
    x = TRACO * 1.12  # diagonais parecem mais finas; o corte na horizontal compensa
    a = {
        "A": (w, [linha((E, 0), (E, T - C), (E + C, T), (d - C, T), (d, T - C), (d, 0)), linha((E, 270), (d, 270))], [], []),
        "B": (w, [linha((E, 0), (E, ALTURA)), arco(B, M + 4, 0), arco(M - 4, T, 0)], [], []),
        "C": (w, [linha((d, 440), (d, T - C), (d - C, T), (E + C, T), (E, T - C), (E, B + C), (E + C, B), (d - C, B), (d, B + C),
                        (d, 260))], [], []),
        "D": (w, [], [linha((E, B), (d - C, B), (d, B + C), (d, T - C), (d - C, T), (E, T))], []),
        "E": (390, [linha((390, T), (E, T), (E, B), (390, B)), linha((E, M), (350, M))], [], []),
        "F": (380, [linha((380, T), (E, T), (E, 0)), linha((E, M - 10), (340, M - 10))], [], []),
        "G": (w, [linha((d, 470), (d, T - C), (d - C, T), (E + C, T), (E, T - C), (E, B + C), (E + C, B), (d - C, B), (d, B + C),
                        (d, 320), (meio, 320))], [], []),
        "H": (w, [linha((E, 0), (E, ALTURA)), linha((d, 0), (d, ALTURA)), linha((E, M), (d, M))], [], []),
        "I": (TRACO, [linha((E, 0), (E, ALTURA))], [], []),
        "J": (400, [linha((400 - E, ALTURA), (400 - E, B + C), (400 - E - C, B), (E + C, B), (E, B + C), (E, 230))], [], []),
        "K": (450, [linha((E, 0), (E, ALTURA))], [], [
            [(TRACO, 268), (TRACO, 452), (450 - x * 1.12, ALTURA), (450, ALTURA)],
            [(188, 372), (280, 462), (450, 0), (450 - x * 1.04, 0)]]),
        "L": (370, [linha((E, ALTURA), (E, B), (370, B))], [], []),
        "M": (560, [linha((E, 0), (E, ALTURA)), linha((560 - E, 0), (560 - E, ALTURA))], [], [
            [(0, ALTURA), (x, ALTURA), (280, 420), (560 - x, ALTURA), (560, ALTURA), (560, 560), (280, 170), (0, 560)]]),
        "N": (460, [linha((E, 0), (E, ALTURA)), linha((460 - E, 0), (460 - E, ALTURA))], [], [
            [(0, ALTURA), (x, ALTURA), (460, 0), (460 - x, 0)]]),
        "O": (w, [], [oito], []),
        "P": (w, [linha((E, 0), (E, ALTURA)), arco(250, T, 0)], [], []),
        "Q": (w, [], [oito], [[(210, 215), (305, 215), (w + 20, -40), (w - 105, -40)]]),
        "R": (w, [linha((E, 0), (E, ALTURA)), arco(272, T, 0)], [], [[(150, 300), (292, 300), (w + 6, 0), (w + 6 - x, 0)]]),
        "S": (w, [linha((d, 468), (d, T - C), (d - C, T), (E + C, T), (E, T - C), (E, M + gomo), (E + gomo, M), (d - gomo, M),
                        (d, M - gomo), (d, B + C), (d - C, B), (E + C, B), (E, B + C), (E, 232))], [], []),
        "T": (400, [linha((0, T), (400, T)), linha((200, 0), (200, ALTURA))], [], []),
        "U": (w, [linha((E, ALTURA), (E, B + C), (E + C, B), (d - C, B), (d, B + C), (d, ALTURA))], [], []),
        "V": (450, [], [], [[(0, ALTURA), (x * .98, ALTURA), (225, 210), (450 - x * .98, ALTURA), (450, ALTURA), (298, 0), (152, 0)]]),
        "W": (640, [], [], [[(0, ALTURA), (x * .94, ALTURA), (185, 230), (255, 600), (385, 600), (455, 230), (640 - x * .94, ALTURA),
                             (640, ALTURA), (532, 0), (398, 0), (320, 380), (242, 0), (108, 0)]]),
        "X": (460, [], [], [[(0, ALTURA), (x * 1.06, ALTURA), (460, 0), (460 - x * 1.06, 0)],
                            [(0, 0), (x * 1.06, 0), (460, ALTURA), (460 - x * 1.06, ALTURA)]]),
        "Y": (450, [linha((225, 0), (225, 330))], [], [
            [(0, ALTURA), (x * 1.0, ALTURA), (225, 440), (450 - x, ALTURA), (450, ALTURA), (293, 262), (157, 262)]]),
        "Z": (410, [linha((0, T), (410, T)), linha((0, B), (410, B))], [], [
            [(0, 60), (242, ALTURA - 100), (410, ALTURA - 60), (168, 100)]]),
        "0": (w, [], [oito], []),
        "1": (260, [linha((260 - E, 0), (260 - E, ALTURA))], [], [[(0, 560), (0, 430), (190, 520), (190, ALTURA), (150, ALTURA)]]),
        "2": (w, [linha((E, 480), (E, T - C), (E + C, T), (d - C, T), (d, T - C), (d, 420), (E, 190), (E, B), (w, B))], [], []),
        "3": (w, [linha((E, 480), (E, T - C), (E + C, T), (d - C, T), (d, T - C), (d, M + gomo), (d - gomo, M), (150, M)),
                  linha((d - gomo, M), (d, M - gomo), (d, B + C), (d - C, B), (E + C, B), (E, B + C), (E, 220))], [], [
            [(d - gomo - 40, M - E), (d - gomo - 40, M + E), (d, M + E), (d, M - E)]]),
        "4": (450, [linha((320, 0), (320, ALTURA)), linha((0, 195), (450, 195))], [], [
            [(0, 150), (0, 262), (225, ALTURA), (320, ALTURA), (320, 560), (150, 240), (150, 150)]]),
        "5": (w, [linha((w - 20, T), (E, T), (E, 410), (d - C, 410), (d, 410 - C), (d, B + C), (d - C, B), (E + C, B), (E, B + C),
                        (E, 210))], [], []),
        "6": (w, [linha((d, 500), (d, T - C), (d - C, T), (E + C, T), (E, T - C), (E, B + C)), linha((E, 250), (E, 200))],
              [linha((E + C, B), (d - C, B), (d, B + C), (d, 400 - C), (d - C, 400), (E, 400), (E, B + C))], []),
        "7": (410, [linha((0, T), (410 - E, T), (410 - E, 520), (190, 200), (190, 0))], [], []),
        "8": (w, [], [linha((E + C, B), (d - C, B), (d, B + C), (d, M - 50), (d - 50, M), (E + 50, M), (E, M - 50), (E, B + C)),
                      linha((E + 50, M), (d - 50, M), (d, M + 50), (d, T - C), (d - C, T), (E + C, T), (E, T - C), (E, M + 50))], []),
        "9": (w, [linha((E, 200), (E, B + C), (E + C, B), (d - C, B), (d, B + C), (d, T - C))],
              [linha((d - C, T), (E + C, T), (E, T - C), (E, 300 + C), (E + C, 300), (d, 300), (d, T - C))], []),
        ".": (TRACO, [], [], [ponto]),
        ",": (TRACO, [], [], [[(0, TRACO), (TRACO, TRACO), (TRACO, 0), (60, -110), (0, -110), (30, 0), (0, 0)]]),
        ":": (TRACO, [], [], [[(px, py + 80) for px, py in ponto], [(px, py + 400) for px, py in ponto]]),
        "!": (TRACO, [linha((E, 200), (E, ALTURA))], [], [ponto]),
        "?": (w, [linha((E, 480), (E, T - C), (E + C, T), (d - C, T), (d, T - C), (d, 410), (meio, 300), (meio, 196))], [],
              [[(px + meio - E, py) for px, py in ponto]]),
        "-": (230, [], [], [[(0, 290), (230, 290), (230, 410), (0, 410)]]),
        "'": (120, [], [], [[(0, ALTURA), (120, ALTURA), (95, 460), (25, 460)]]),
        "×": (360, [], [], [[(0, 480), (80, 560), (360, 280), (280, 200)], [(80, 200), (0, 280), (280, 560), (360, 480)]]),
        "%": (640, [], [], [[(110, 0), (420, ALTURA), (530, ALTURA), (220, 0)],
                            *[[(ox + px, oy + py) for px, py in q] for ox, oy in ((0, 390), (390, 0)) for q in (
                                [(60, 0), (190, 0), (250, 60), (250, 250), (190, 310), (60, 310), (0, 250), (0, 60)],
                                [(100, 80), (90, 90), (90, 220), (100, 230), (150, 230), (160, 220), (160, 90), (150, 80)])]]),
    }
    a["’"] = a["'"]
    return a


def acentos(centro):
    """Sinais acima da letra (ou abaixo, na cedilha), centrados em x = centro."""
    def mover(p):
        return [(centro + px, py) for px, py in p]

    return {
        "agudo": [mover([(-60, 748), (10, 748), (110, 880), (-10, 880)])],
        "grave": [mover([(60, 748), (-10, 748), (-110, 880), (10, 880)])],
        "circunflexo": [mover([(-140, 748), (-50, 748), (0, 805), (50, 748), (140, 748), (55, 880), (-55, 880)])],
        "caron": [mover([(-140, 880), (-50, 880), (0, 823), (50, 880), (140, 880), (55, 748), (-55, 748)])],
        "til": [mover([(-140, 755), (-140, 830), (-90, 878), (-30, 878), (50, 838), (75, 878), (140, 878), (140, 803), (90, 755),
                       (30, 755), (-50, 795), (-75, 755)])],
        "trema": [mover([(-130, 755), (-25, 755), (-25, 865), (-130, 865)]), mover([(25, 755), (130, 755), (130, 865), (25, 865)])],
        "macron": [mover([(-140, 765), (140, 765), (140, 855), (-140, 855)])],
        "cedilha": [mover([(-40, 10), (40, 10), (40, -50), (90, -90), (90, -150), (50, -190), (-70, -190), (-70, -120), (0, -120),
                           (10, -105), (-40, -60)])],
        "virgula": [mover([(-50, -50), (55, -50), (55, -110), (0, -190), (-60, -190), (-30, -110), (-50, -110)])],
    }


COMPOSTAS = {
    "agudo": {"A": "Á", "E": "É", "I": "Í", "O": "Ó", "U": "Ú", "C": "Ć", "Y": "Ý"}, "grave": {"A": "À"},
    "circunflexo": {"A": "Â", "E": "Ê", "O": "Ô"}, "caron": {"C": "Č", "S": "Š", "Z": "Ž"},
    "til": {"A": "Ã", "O": "Õ", "N": "Ñ"}, "trema": {"O": "Ö", "U": "Ü"}, "macron": {"A": "Ā", "U": "Ū", "E": "Ē", "I": "Ī"},
    "cedilha": {"C": "Ç", "S": "Ş"}, "virgula": {"G": "Ģ", "N": "Ņ", "K": "Ķ", "L": "Ļ"},
}
AJUSTE = {("L", "T"): -70, ("L", "Y"): -60, ("L", "V"): -50, ("T", "A"): -20, ("T", "J"): -40, ("F", "A"): -20, ("P", "A"): -20,
          ("Y", "A"): -20, ("A", "Y"): -20, ("R", "T"): -10, ("O", "Y"): -15, ("K", "O"): -15}


def desenhar(contornos):
    caneta = TTGlyphPen(None)
    for p in contornos:
        caneta.moveTo(tuple(map(round, p[0])))
        for q in p[1:]:
            caneta.lineTo(tuple(map(round, q)))
        caneta.closePath()
    return caneta.glyph()


def montar(saida):
    glifos, larguras, mapa = {".notdef": desenhar([]), "space": desenhar([])}, {".notdef": 300, "space": 210}, {32: "space", 160: "space"}
    for letra, (largura, abertos, fechados, prontos) in letras().items():
        contornos = [horario(c) for t in abertos for c in engrossar(t)]
        for t in fechados:
            fora, dentro = sorted(engrossar(t, True), key=lambda c: -abs(area(c)))
            contornos += [horario(fora), horario(dentro)[::-1]]
        miolo = letra == "%"
        contornos += [horario(p)[::-1] if miolo and i in (2, 4) else horario(p) for i, p in enumerate(prontos)]
        versoes = {letra: []}
        for sinal, trocas in COMPOSTAS.items():
            if letra in trocas:
                versoes[trocas[letra]] = [horario(p) for p in acentos(largura / 2)[sinal]]
        for caractere, extra in versoes.items():
            nome = f"uni{ord(caractere):04X}"
            glifos[nome] = desenhar([[(x + FOLGA, y) for x, y in c] for c in contornos + extra])
            larguras[nome] = round(largura + 2 * FOLGA)
            mapa[ord(caractere)] = nome
            if caractere.isalpha():
                mapa[ord(caractere.lower())] = nome
    f = FontBuilder(1000, isTTF=True)
    f.setupGlyphOrder(list(glifos))
    f.setupCharacterMap(mapa)
    f.setupGlyf(glifos)
    f.setupHorizontalMetrics({n: (larguras[n], getattr(g, "xMin", 0) or 0) for n, g in glifos.items()})
    f.setupHorizontalHeader(ascent=900, descent=-200)
    f.setupNameTable({"familyName": "Camisa", "styleName": "Bold", "copyright": "Desenhada para o projeto salarios-nba, 2026"})
    f.setupOS2(sTypoAscender=900, sTypoDescender=-200, usWinAscent=900, usWinDescent=200, sCapHeight=ALTURA, usWeightClass=800)
    f.setupPost()
    pares = "\n".join(f"pos uni{ord(p):04X} uni{ord(q):04X} {v};" for (p, q), v in AJUSTE.items())
    f.addOpenTypeFeatures(f"feature kern {{\n{pares}\n}} kern;")
    f.font.flavor = "woff2"
    f.save(saida)


if __name__ == "__main__":
    destino = Path(__file__).resolve().parents[1] / "docs" / "fontes" / "camisa.woff2"
    montar(destino)
    print(destino.stat().st_size, "bytes")
