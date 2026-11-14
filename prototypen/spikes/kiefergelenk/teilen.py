"""Spike „Kiefergelenk“: einen gemalten Kopf entlang der Maullinie in Oberkopf, Unterkiefer und Kehle teilen.

Aus dem Projektwurzelverzeichnis:
    python3 -I prototypen/spikes/kiefergelenk/teilen.py [--zeigen]

Halbautomatisch: Je Kopfform stehen unten in KOEPFE ein paar Wegpunkte von Hand (Mundwinkel, einige Punkte auf dem
Maulstrich, Maulspitze; dazu die Kieferunterkante und die Hinterkante des Kiefers unter den Wangenstacheln). Zwischen
zwei Wegpunkten sucht das Skript den dunkelsten Weg durch die Zeichnung (Dijkstra, Kosten = Helligkeit hoch 2): So
läuft der Schnitt mitten durch den gezeichneten Tuschestrich, Ober- und Unterlippe behalten je eine halbe Linie.

Masken (alle binär, damit die Teile in Ruhe genau das Original ergeben):
- Unterkiefer: unter der Maullinie, über der Kieferunterkante, vor der Hinterkante.
- Kehle: unter der Kieferunterkante (der Kiefer schiebt sich beim Öffnen davor).
- Oberkopf: alles andere (Schädel, Auge, Hörner, Wangenstacheln, Hals).
Hintere Teile reichen unter die vorderen (nur unter voll deckende Pixel, dann ändert das in Ruhe nichts): der
Unterkiefer an der Maullinie um UEBERLAPP_MAUL Pixel unter den Oberkopf (mehr zeigte sich beim Öffnen als Streifen
Oberlippe auf der Unterlippe), an der Hinterkante um UEBERLAPP Pixel; die Kehle um UEBERLAPP unter Kiefer und
Oberkopf. Sonst bleibt nach dem Filtern im Renderer (Mipmaps beim Verkleinern) eine helle Fuge. Zeichenfolge: Maulinneres, Kehle, Unterkiefer, Oberkopf.

Ergebnis in teile/: <kopf>-oberkopf.png, <kopf>-oberkopf-zu.png, <kopf>-unterkiefer.png, <kopf>-kehle.png (Graustufe +
Alpha wie die Teile des Pakets, gleiche Maße) und <kopf>-kiefer.json (Linien, Drehpunkt, Prüfwerte). `--zeigen` legt
eine Überlagerung der Linien nach aufnahmen/ (nicht im Repo).
"""

from __future__ import annotations

import heapq
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
TEILE = WURZEL / "packages/darstellung/assets/teile"
ZIEL = HIER / "teile"
AUFNAHMEN = HIER / "aufnahmen"
UEBERLAPP = 6
UEBERLAPP_MAUL = 2
RAND_GRAU = 12

Punkt = tuple[int, int]

# Wegpunkte in Bildpixeln (x nach rechts, y nach unten), von Hand am Bild abgelesen.
KOEPFE: dict[str, dict] = {
    "kopf-kraeftig": {
        # Mundwinkel → Maulspitze, entlang des dunklen Strichs unter der Oberlippe; die zwei gemalten Fangzähne
        # bleiben am Oberkopf (je drei Wegpunkte unter dem Zahn, sonst schneidet der Weg ihn an)
        "maullinie": [(250, 272), (310, 257), (414, 284), (425, 302), (438, 292), (500, 300), (524, 306), (534, 316), (542, 311), (560, 323), (600, 343), (650, 347), (712, 346)],
        # Kieferunterkante vom Hinterende (unter den Wangenstacheln) bis zum Umriss. Die gemalte Linie läuft weiter
        # bis zum Kinn, doch die Haut darunter gehört zum Kiefer: Bliebe sie stehen, hinge sie im offenen Maul.
        # Deshalb biegt der Schnitt bei x ≈ 430 senkrecht zum Umriss ab.
        "kieferlinie": [(268, 392), (330, 394), (420, 387), (432, 412), (436, 432)],
        # Hinterkante des Kiefers: vom Mundwinkel abwärts zur Kieferunterkante, dicht vor den Wangenstacheln (die
        # bleiben am Oberkopf und decken beim Öffnen die Naht)
        "hinterkante": [(250, 272), (260, 300), (266, 328), (271, 352), (273, 372), (268, 392)],
        # Kiefergelenk: knapp hinter und unter dem Mundwinkel, unter dem Wangenpanzer
        "drehpunkt": (262, 285),
    },
}


def dunkelweg(grau: np.ndarray, alpha: np.ndarray, a: Punkt, b: Punkt, rand: int = 12) -> list[Punkt]:
    """Dunkelster 8-verbundener Weg von a nach b im Rechteck um beide (plus Rand)."""
    h, w = grau.shape
    x0, x1 = max(0, min(a[0], b[0]) - rand), min(w - 1, max(a[0], b[0]) + rand)
    y0, y1 = max(0, min(a[1], b[1]) - rand), min(h - 1, max(a[1], b[1]) + rand)
    hell = grau[y0:y1 + 1, x0:x1 + 1] / 255.0
    # Durchsichtiges kostet wie Papier: am Umriss darf der Weg hinaus, sucht aber die Tinte
    kosten = np.where(alpha[y0:y1 + 1, x0:x1 + 1] > 0.5, hell, 1.0) ** 2 + 0.01
    H, W = kosten.shape
    dist = np.full((H, W), np.inf)
    vor = np.full((H, W, 2), -1, np.int32)
    s, z = (a[1] - y0, a[0] - x0), (b[1] - y0, b[0] - x0)
    dist[s] = 0.0
    offen = [(0.0, s)]
    schritte = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    while offen:
        d, (y, x) = heapq.heappop(offen)
        if (y, x) == z:
            break
        if d > dist[y, x]:
            continue
        for dy, dx in schritte:
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W:
                nd = d + kosten[ny, nx] * (1.4142 if dy and dx else 1.0)
                if nd < dist[ny, nx]:
                    dist[ny, nx] = nd
                    vor[ny, nx] = (y, x)
                    heapq.heappush(offen, (nd, (ny, nx)))
    weg = [z]
    while weg[-1] != s:
        y, x = vor[weg[-1]]
        if y < 0:
            raise RuntimeError(f"kein Weg von {a} nach {b}")
        weg.append((int(y), int(x)))
    return [(x + x0, y + y0) for y, x in reversed(weg)]


def linie(grau: np.ndarray, alpha: np.ndarray, punkte: list[Punkt]) -> list[Punkt]:
    weg: list[Punkt] = []
    for a, b in zip(punkte, punkte[1:]):
        stueck = dunkelweg(grau, alpha, a, b)
        weg.extend(stueck if not weg else stueck[1:])
    return weg


def maske(groesse: tuple[int, int], vieleck: list[Punkt]) -> np.ndarray:
    m = Image.new("L", groesse, 0)
    ImageDraw.Draw(m).polygon(vieleck, fill=255, outline=255)
    return np.asarray(m) > 0


def wachsen(m: np.ndarray, n: int) -> np.ndarray:
    if n <= 0:
        return m
    bild = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * n + 1))
    return np.asarray(bild) > 0


def teil_speichern(grau: np.ndarray, alpha: np.ndarray, m: np.ndarray, ziel: Path) -> None:
    a = np.where(m, alpha, 0).astype(np.uint8)
    # Grauwert um das Teil herum (RAND_GRAU Pixel) wie im Original lassen: Der Renderer filtert die Textur ohne
    # vormultipliziertes Alpha, ein schwarzer Grund unter Alpha 0 zöge an jeder Schnittkante einen dunklen Strich ins
    # Bild. Weiter draußen ist der Grauwert gleichgültig (0 hält die Datei klein).
    g = np.where(wachsen(m & (alpha > 0), RAND_GRAU), grau, 0).astype(np.uint8)
    Image.merge("LA", [Image.fromarray(g), Image.fromarray(a)]).save(ziel, optimize=True)


def ueber(oben: np.ndarray, unten: np.ndarray) -> np.ndarray:
    """Quelle-über-Ziel für Grau + Alpha (float, 0 … 1), nicht vormultipliziert."""
    go, ao = oben[..., 0], oben[..., 1]
    gu, au = unten[..., 0], unten[..., 1]
    a = ao + au * (1 - ao)
    g = np.where(a > 0, (go * ao + gu * au * (1 - ao)) / np.maximum(a, 1e-9), 0)
    return np.stack([g, a], -1)


def teilen(name: str, d: dict, zeigen: bool) -> dict:
    bild = Image.open(TEILE / f"{name}.png").convert("LA")
    zu = Image.open(TEILE / f"{name}-zu.png").convert("LA")
    w, h = bild.size
    grau = np.asarray(bild.getchannel("L"), np.float64)
    alpha = np.asarray(bild.getchannel("A"), np.float64)
    a01 = alpha / 255

    maul = linie(grau, a01, d["maullinie"])
    kiefer = linie(grau, a01, d["kieferlinie"])
    hinten = linie(grau, a01, d["hinterkante"])

    # Kiefer: Maullinie vor bis über den Bildrand, am Umriss hinab, Kieferunterkante zurück, Hinterkante hinauf
    spitze, ende = maul[-1], kiefer[-1]
    unten = max(ende[1] + 30, spitze[1] + 60)
    kiefer_eck = maul + [(w + 2, spitze[1]), (w + 2, unten), (ende[0] + 20, unten)] + list(reversed(kiefer)) + list(reversed(hinten))
    m_kiefer = maske((w, h), kiefer_eck)
    # Kehle: unter der Kieferunterkante, vor der Senkrechten unter dem Hinterende des Kiefers
    start = kiefer[0]
    kehle_eck = kiefer + [(ende[0] + 20, unten), (w + 2, unten), (w + 2, h + 2), (start[0], h + 2)]
    m_kehle = maske((w, h), kehle_eck) & ~m_kiefer
    m_ober = ~(m_kiefer | m_kehle)

    ZIEL.mkdir(parents=True, exist_ok=True)
    grau_zu = np.asarray(zu.getchannel("L"), np.float64)
    alpha_zu = np.asarray(zu.getchannel("A"), np.float64)
    # Kiefer und Kehle sind in beiden Fassungen gleich (nur die Augengegend ist neu gezeichnet) – das wird geprüft
    unterschied_zu = float(np.abs(grau_zu - grau)[(m_kiefer | m_kehle) & (alpha > 0)].max(initial=0))
    # Überlapp nur unter (fast) voll deckenden Pixeln des vorderen Teils: dort ändert er in Ruhe (fast) nichts. Die
    # Teile im Papierstil haben innen meist Alpha 254, nicht 255 – mit 255 gäbe es dort keinen Überlapp und eine Fuge.
    # Kosten: Alpha steigt unter dem Überlapp um höchstens ein paar Stufen (gemessen in pruefung_ruhe).
    voll = alpha >= 250
    unter_gelenk = np.arange(h)[:, None] > d["drehpunkt"][1]
    kiefer_rand = np.where(unter_gelenk, wachsen(m_kiefer, UEBERLAPP), wachsen(m_kiefer, UEBERLAPP_MAUL))
    m_kiefer_teil = m_kiefer | (kiefer_rand & m_ober & voll)
    m_kehle_teil = m_kehle | (wachsen(m_kehle, UEBERLAPP) & ~m_kehle & voll)
    teil_speichern(grau, alpha, m_ober, ZIEL / f"{name}-oberkopf.png")
    teil_speichern(grau_zu, alpha_zu, m_ober, ZIEL / f"{name}-oberkopf-zu.png")
    teil_speichern(grau, alpha, m_kiefer_teil, ZIEL / f"{name}-unterkiefer.png")
    teil_speichern(grau, alpha, m_kehle_teil, ZIEL / f"{name}-kehle.png")

    # Prüfung in Ruhe: die gespeicherten Teile in Zeichenfolge übereinander gegen das Original
    def laden(datei: str) -> np.ndarray:
        x = np.asarray(Image.open(ZIEL / datei).convert("LA"), np.float64) / 255
        return x

    def pruefen(original: np.ndarray, ober: str) -> dict:
        zusammen = ueber(laden(ober), ueber(laden(f"{name}-unterkiefer.png"), laden(f"{name}-kehle.png")))
        # Abweichung als 8-Bit-Stufen; Farbe nur dort vergleichen, wo etwas deckt (vormultipliziert)
        orig = original / 255
        dg = np.abs(zusammen[..., 0] * zusammen[..., 1] - orig[..., 0] * orig[..., 1]) * 255
        da = np.abs(zusammen[..., 1] - orig[..., 1]) * 255
        return {"grau_max": round(float(dg.max()), 3), "alpha_max": round(float(da.max()), 3),
                "pixel_abweichend": int(((dg > 0.5) | (da > 0.5)).sum())}

    pruefung = {
        "offen": pruefen(np.asarray(bild, np.float64), f"{name}-oberkopf.png"),
        "zu": pruefen(np.asarray(zu, np.float64), f"{name}-oberkopf-zu.png"),
    }
    uv = lambda p: [round(p[0] / w, 4), round(p[1] / h, 4)]  # noqa: E731
    # Maullinie ausgedünnt (jeder 6. Punkt) – genügt für die Bühne, die daraus das Maulinnere begrenzt
    duenn = lambda weg: [uv(p) for p in weg[::6]] + ([uv(weg[-1])] if (len(weg) - 1) % 6 else [])  # noqa: E731
    meta = {
        "kopf": name, "breite": w, "hoehe": h, "werkzeug": "prototypen/spikes/kiefergelenk/teilen.py",
        "wegpunkte": {k: d[k] for k in ("maullinie", "kieferlinie", "hinterkante")},
        "drehpunkt": uv(d["drehpunkt"]),
        "maullinie": duenn(maul), "kieferlinie": duenn(kiefer),
        "ueberlapp": UEBERLAPP, "ueberlapp_maul": UEBERLAPP_MAUL, "pruefung_ruhe": pruefung,
        "kiefer_zu_gleich": unterschied_zu == 0.0,
        "anteile": {"oberkopf": round(float((m_ober & (alpha > 0)).sum() / (alpha > 0).sum()), 3),
                    "unterkiefer": round(float((m_kiefer & (alpha > 0)).sum() / (alpha > 0).sum()), 3),
                    "kehle": round(float((m_kehle & (alpha > 0)).sum() / (alpha > 0).sum()), 3)},
    }
    (ZIEL / f"{name}-kiefer.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n")

    if zeigen:
        AUFNAHMEN.mkdir(exist_ok=True)
        grund = Image.new("RGB", (w, h), (235, 240, 235))
        grund.paste(bild.convert("RGBA"), mask=bild.getchannel("A"))
        farbe = np.zeros((h, w, 3), np.uint8)
        farbe[m_kiefer] = (230, 120, 60)
        farbe[m_kehle] = (60, 140, 230)
        bunt = Image.blend(grund, Image.fromarray(farbe), 0.25)
        bunt = Image.fromarray(np.where((m_ober)[..., None], np.asarray(grund), np.asarray(bunt)))
        zd = ImageDraw.Draw(bunt)
        for weg, f in ((maul, (220, 0, 0)), (kiefer, (0, 90, 220)), (hinten, (0, 160, 0))):
            zd.line(weg, fill=f, width=2)
        for p in d["maullinie"] + d["kieferlinie"] + d["hinterkante"]:
            zd.ellipse([p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3], outline=(0, 0, 0))
        px, py = d["drehpunkt"]
        zd.ellipse([px - 6, py - 6, px + 6, py + 6], outline=(200, 0, 200), width=3)
        bunt.save(AUFNAHMEN / f"{name}-linien.png")
    return meta


def main() -> None:
    for name, d in KOEPFE.items():
        meta = teilen(name, d, "--zeigen" in sys.argv)
        print(name, json.dumps(meta["pruefung_ruhe"]), "Kiefer in -zu gleich:", meta["kiefer_zu_gleich"], meta["anteile"])


if __name__ == "__main__":
    main()
