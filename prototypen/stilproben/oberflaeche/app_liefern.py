"""Texturen und Mauszeiger der Oberfläche für die App liefern (Arbeitspaket 6).

Schneidet die Rohbilder aus `prototypen/stilproben/roh/oberflaeche/` (erzeugt von `texturen_erzeugen.py`, nicht
versioniert) in der vollen Arbeitsgröße zu, also in höherer Auflösung als die Proben, und legt sie mit Herkunft als
JSON ab:

- `packages/app/src/stil/papier/*.webp`: Papier, Pergament, Buch, Marmor, Leinen, Etiketten, Stempel, Siegel
- `packages/app/src/stil/zeiger/*.png`: Mauszeiger in 32 × 32 px mit Tintenkontur und hellem Saum (auf hellem und
  dunklem Grund zu sehen); dazu je ein Bild in 64 px (`*@2x.png`) zum Ansehen

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I prototypen/stilproben/oberflaeche/app_liefern.py [--bogen]
Mit `--bogen` entsteht zusätzlich `aufnahmen/zeiger-bogen.png`: alle Zeiger in 32 px auf Papier, Raum und Marmor.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
sys.path.insert(0, str(HIER))
import texturen_erzeugen as te  # noqa: E402

PAPIER = WURZEL / "packages" / "app" / "src" / "stil" / "papier"
ZEIGER = WURZEL / "packages" / "app" / "src" / "stil" / "zeiger"
TINTE = (42, 31, 22)
SAUM = (255, 246, 220)

# Ziel → (Stück in texturen_erzeugen.py, Breite der fertigen Datei)
TEXTUREN = {
    "blatt": ("b-blatt", 0),          # 0 = volle Breite des zugeschnittenen Rohbilds
    "pergament": ("b-pergament", 0),
    "buch": ("b-buch", 0),
    "marmor": ("b-marmor", 1024),
    "leinen": ("b-leinen", 768),
    "etikett": ("b-etikett", 960),
    "etikett-rot": ("b-etikett-rot", 960),
    "etikett-gruen": ("b-etikett-gruen", 960),
    "stempel": ("b-stempel", 440),
    "siegel-rot": ("b-siegel", 480),
    "siegel-gold": ("b-siegel-gold", 480),
    "fuellung-einband": ("f-einband", 1664),
}
# Füllung „Ornament“: Rand des Rohbilds abschneiden und gespiegelt zu einer nahtlosen Kachel legen
KACHELN = {"fuellung-ornament": ("f-ornament", 0.04, 1024)}


def zuschnitt(kennung: str) -> Image.Image | None:
    """Rohbild des gewählten Seeds wie in `texturen_erzeugen.zuschneiden`, ohne Verkleinern."""
    s = te.STUECKE[kennung]
    herkunft = te.STUECKE[s.quelle] if s.quelle else s
    quelle = te.roh_pfad(herkunft, herkunft.seed)
    if not quelle.exists():
        print(f"fehlt: {quelle}")
        return None
    bild = Image.open(quelle)
    if herkunft.transparent:
        bild = bild.convert("RGBA")
        if herkunft.beschneiden:
            kasten = bild.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
            if kasten:
                bild = bild.crop(kasten)
    else:
        bild = bild.convert("RGB")
    if s.lasur:
        r, g, b, *rest = bild.split()
        kanaele = [k.point(lambda v, f=f: round(v * f)) for k, f in zip((r, g, b), s.lasur)]
        bild = Image.merge(bild.mode, kanaele + rest)
    return bild


def herkunft(ziel: Path, **angaben) -> None:
    ziel.with_suffix(".json").write_text(json.dumps(angaben, ensure_ascii=False, indent=2) + "\n")


def liefere_kacheln() -> None:
    for name, (kennung, rand, breite) in KACHELN.items():
        bild = zuschnitt(kennung)
        if bild is None:
            continue
        w, h = bild.size
        bild = bild.crop((round(w * rand), round(h * rand), round(w * (1 - rand)), round(h * (1 - rand))))
        w, h = bild.size
        kachel = Image.new("RGB", (2 * w, 2 * h))
        kachel.paste(bild, (0, 0))
        kachel.paste(bild.transpose(Image.FLIP_LEFT_RIGHT), (w, 0))
        kachel.paste(bild.transpose(Image.FLIP_TOP_BOTTOM), (0, h))
        kachel.paste(bild.transpose(Image.ROTATE_180), (w, h))
        kachel = kachel.resize((breite, round(breite * kachel.height / kachel.width)), Image.LANCZOS)
        ziel = PAPIER / f"{name}.webp"
        kachel.save(ziel, quality=86, method=6)
        s = te.STUECKE[kennung]
        herkunft(ziel, zweck=s.zweck, stueck=kennung, seed=s.seed, arbeitsgroesse=[s.breite, s.hoehe], groesse=list(kachel.size),
                 modell=te.qwen.MODELL_TURBO, prompt=te.prompt(s), verfahren=f"Rand {rand:.0%} ab, 2 × 2 gespiegelt zur nahtlosen Kachel",
                 werkzeug="prototypen/stilproben/oberflaeche/texturen_erzeugen.py, app_liefern.py")
        print(ziel.relative_to(WURZEL), kachel.size)


def liefere_texturen() -> None:
    PAPIER.mkdir(parents=True, exist_ok=True)
    for name, (kennung, breite) in TEXTUREN.items():
        bild = zuschnitt(kennung)
        if bild is None:
            continue
        if breite and bild.width > breite:
            bild = bild.resize((breite, round(bild.height * breite / bild.width)), Image.LANCZOS)
        ziel = PAPIER / f"{name}.webp"
        bild.save(ziel, quality=88, method=6)
        s = te.STUECKE[kennung]
        h = te.STUECKE[s.quelle] if s.quelle else s
        angaben = {"zweck": s.zweck, "stueck": kennung, "seed": h.seed, "arbeitsgroesse": [h.breite, h.hoehe],
                   "groesse": list(bild.size), "modell": te.qwen.MODELL_TURBO, "prompt": te.prompt(h),
                   "werkzeug": "prototypen/stilproben/oberflaeche/texturen_erzeugen.py, app_liefern.py"}
        if s.quelle:
            angaben |= {"abgeleitet_von": s.quelle, "lasur": list(s.lasur or ())}
        herkunft(ziel, **angaben)
        print(ziel.relative_to(WURZEL), bild.size)


# ------------------------------------------------------------------------------------------------ Mauszeiger

def einpassen(bild: Image.Image, groesse: int, rand: int = 2, anker: str = "mitte") -> Image.Image:
    """Freigestelltes Bild in ein Quadrat einpassen (`anker`: „oben-links“ für Zeiger mit Spitze oben links)."""
    bild = bild.crop(bild.getchannel("A").point(lambda a: 255 if a > 50 else 0).getbbox())
    platz = groesse - 2 * rand
    f = platz / max(bild.width, bild.height)
    klein = bild.resize((max(1, round(bild.width * f)), max(1, round(bild.height * f))), Image.LANCZOS)
    flaeche = Image.new("RGBA", (groesse, groesse), (0, 0, 0, 0))
    if anker == "oben-links":
        x, y = rand, rand
    else:
        x, y = (groesse - klein.width) // 2, (groesse - klein.height) // 2
    flaeche.alpha_composite(klein, (x, y))
    return flaeche


def kontur(bild: Image.Image, staerke: int = 1, saum: bool = True) -> Image.Image:
    """Tintenkontur (1 px) und außen ein heller Saum (1 px, halbdeckend): sichtbar auf Papier und auf dunklen Räumen."""
    a = bild.getchannel("A").point(lambda v: 255 if v > 70 else 0)
    innen = a.filter(ImageFilter.MaxFilter(1 + 2 * staerke))
    aussen = innen.filter(ImageFilter.MaxFilter(3))
    ergebnis = Image.new("RGBA", bild.size, (0, 0, 0, 0))
    if saum:
        s = Image.new("RGBA", bild.size, (*SAUM, 0))
        s.putalpha(aussen.point(lambda v: round(v * 0.75)))
        ergebnis.alpha_composite(s)
    t = Image.new("RGBA", bild.size, (*TINTE, 0))
    t.putalpha(innen.point(lambda v: round(v * 0.95)))
    ergebnis.alpha_composite(t)
    ergebnis.alpha_composite(bild)
    return ergebnis


def gezeichnet(groesse: int, zeichnen) -> Image.Image:
    """Kleine Zeichnung in Tinte (4-fach überabgetastet), z. B. die Schreibmarke."""
    gross = Image.new("RGBA", (groesse * 4, groesse * 4), (0, 0, 0, 0))
    zeichnen(ImageDraw.Draw(gross), 4)
    return gross.resize((groesse, groesse), Image.LANCZOS)


def text_marke(d: ImageDraw.ImageDraw, k: int) -> None:
    """Schreibmarke: senkrechter Federstrich mit kleinen Querstrichen oben und unten."""
    def linie(p, q, w):
        d.line([(p[0] * k, p[1] * k), (q[0] * k, q[1] * k)], fill=(*TINTE, 255), width=round(w * k))
    linie((16, 6), (16, 26), 1.8)
    linie((12.5, 5.5), (19.5, 5.5), 1.6)
    linie((12.5, 26.5), (19.5, 26.5), 1.6)


def hoehe_marke(d: ImageDraw.ImageDraw, k: int) -> None:
    """Höhe ändern (Flugrennen): senkrechter Federstrich mit zwei Pfeilspitzen."""
    w = round(1.9 * k)
    d.line([(16 * k, 5 * k), (16 * k, 27 * k)], fill=(*TINTE, 255), width=w)
    for y, r in ((5, 1), (27, -1)):
        d.polygon([(16 * k, y * k), (11 * k, (y + 6 * r) * k), (21 * k, (y + 6 * r) * k)], fill=(*TINTE, 255))


def ziel_marke(d: ImageDraw.ImageDraw, k: int) -> None:
    """Fadenkreuz (Editor der Bühne): Kreis und vier Striche in Tinte."""
    d.ellipse([(9 * k, 9 * k), (23 * k, 23 * k)], outline=(*TINTE, 255), width=round(1.6 * k))
    for p, q in (((16, 2), (16, 11)), ((16, 21), (16, 30)), ((2, 16), (11, 16)), ((21, 16), (30, 16))):
        d.line([(p[0] * k, p[1] * k), (q[0] * k, q[1] * k)], fill=(*TINTE, 255), width=round(1.6 * k))


def verbot(groesse: int) -> Image.Image:
    """Roter Tintenkreis mit Schrägstrich (für „gesperrt“), unten rechts im Zeiger."""
    def zeichne(d, k):
        rot = (163, 48, 31, 255)
        d.ellipse([(17 * k, 17 * k), (30 * k, 30 * k)], fill=(255, 246, 220, 235), outline=rot, width=round(2.2 * k))
        d.line([(19.5 * k, 27.5 * k), (27.5 * k, 19.5 * k)], fill=rot, width=round(2.2 * k))
    return gezeichnet(groesse, zeichne)


def spitze(bild: Image.Image) -> tuple[int, int]:
    """Hotspot eines Zeigers mit Spitze oben links: der deckende Punkt mit der kleinsten Summe x + y."""
    a = bild.getchannel("A")
    beste = None
    for y in range(bild.height):
        for x in range(bild.width):
            if a.getpixel((x, y)) > 128 and (beste is None or x + y < beste[0] + beste[1]):
                beste = (x, y)
    return beste or (0, 0)


def liefere_zeiger() -> dict[str, tuple[int, int]]:
    ZEIGER.mkdir(parents=True, exist_ok=True)
    roh = te.ROH
    hotspots: dict[str, tuple[int, int]] = {}

    def lade(kennung: str) -> Image.Image | None:
        p = roh / f"{kennung}-s{te.STUECKE[kennung].seed}.png"
        return Image.open(p).convert("RGBA") if p.exists() else None

    def speichere(name: str, bild: Image.Image, hotspot: tuple[int, int], quelle: str, zweck: str) -> None:
        ziel = ZEIGER / f"{name}.png"
        bild.save(ziel, optimize=True)
        hotspots[name] = hotspot
        herkunft(ziel, zweck=zweck, quelle=quelle, groesse=list(bild.size), hotspot=list(hotspot),
                 verfahren="eingepasst auf 32 px, 1 px Tintenkontur, 1 px heller Saum (app_liefern.py)")

    for groesse, endung in ((32, ""), (64, "@2x")):
        f = groesse / 32
        quellen = {
            "feder": ("zeiger-feder-dunkel", "oben-links", "Grundzeiger: dunkle Schreibfeder"),
            "hand": ("zeiger-hand", "oben-links", "über Klickbarem: zeigende Hand"),
            "lupe": ("zeiger-lupe", "mitte", "Ansehen: Lupe"),
            "warten": ("zeiger-sanduhr", "mitte", "Warten: Sanduhr"),
            "ziehen": ("zeiger-hand-offen", "mitte", "Ziehen: offene Hand"),
            "greifen": ("zeiger-hand-greift", "mitte", "Ziehen, gedrückt: greifende Hand"),
            "gehen": ("zeiger-wegweiser", "mitte", "Gehen: Wegweiser"),
            "sprechen": ("zeiger-sprechen", "mitte", "Sprechen: Sprechblase"),
        }
        for name, (kennung, anker, zweck) in quellen.items():
            bild = lade(kennung)
            if bild is None:
                print(f"fehlt: {kennung}")
                continue
            roh_b = einpassen(bild, groesse, rand=round(2 * f), anker=anker)
            b = kontur(roh_b, staerke=max(1, round(f)))
            hs = spitze(roh_b) if anker == "oben-links" else (groesse // 2, groesse // 2)
            if name == "lupe":   # Mitte des Glases: oberer linker Teil des Bildes
                hs = (round(11 * f), round(11 * f))
            if name == "sprechen":
                hs = (round(6 * f), round(4 * f))
            if endung:
                b.save(ZEIGER / f"{name}{endung}.png", optimize=True)
            else:
                speichere(name, b, hs, f"prototypen/stilproben/roh/oberflaeche/{kennung}-s{te.STUECKE[kennung].seed}.png "
                          f"(texturen_erzeugen.py, Stück {kennung})", zweck)
        # gesperrt: Feder mit rotem Verbotskreis
        feder = lade("zeiger-feder-dunkel")
        if feder is not None:
            roh_b = einpassen(feder, groesse, rand=round(2 * f), anker="oben-links")
            b = kontur(roh_b, staerke=max(1, round(f)))
            b.alpha_composite(verbot(groesse))
            if endung:
                b.save(ZEIGER / f"gesperrt{endung}.png", optimize=True)
            else:
                speichere("gesperrt", b, spitze(roh_b), "zeiger-feder-dunkel + gezeichneter Verbotskreis",
                          "Gesperrt: Feder mit rotem Tintenkreis")
        for name, zeichnung, zweck in (("text", text_marke, "Text: Schreibmarke als Federstrich"),
                                       ("hoehe", hoehe_marke, "Höhe ändern (Flugrennen)"),
                                       ("ziel", ziel_marke, "Fadenkreuz (Editor der Bühne)")):
            b = kontur(gezeichnet(groesse, lambda d, k, z=zeichnung, g=groesse: z(d, k * g / 32)), staerke=max(1, round(f)))
            if endung:
                b.save(ZEIGER / f"{name}{endung}.png", optimize=True)
            else:
                speichere(name, b, (16, 16), "gezeichnet in app_liefern.py", zweck)
    (ZEIGER / "hotspots.json").write_text(json.dumps(hotspots, indent=2) + "\n")
    return hotspots


def bogen() -> None:
    """Alle Zeiger in 32 px auf Papier, Raum und Marmor (Prüfbild)."""
    namen = ["feder", "hand", "gesperrt", "text", "lupe", "gehen", "sprechen", "warten", "ziehen", "greifen", "hoehe", "ziel"]
    raum = Image.open(HIER / "texturen" / "buehne-box.webp").convert("RGB")
    dunkel = Image.open(WURZEL / "prototypen" / "stilproben" / "raeume-umzeichnen" / "bilder" / "labor-ah-s3-gerichtet.webp").convert("RGB")
    marmor = Image.open(PAPIER / "marmor.webp").convert("RGB")
    feld = 56
    grunde = [Image.new("RGB", (feld, feld), (243, 236, 211)), raum.crop((760, 420, 760 + feld, 420 + feld)),
              dunkel.crop((40, 600, 40 + feld, 600 + feld)).point(lambda v: v // 3), marmor.crop((0, 0, feld, feld))]
    blatt = Image.new("RGB", (len(namen) * (feld + 6) + 6, len(grunde) * (feld + 6) + 6), (90, 80, 70))
    for i, n in enumerate(namen):
        z = Image.open(ZEIGER / f"{n}.png").convert("RGBA")
        for j, g in enumerate(grunde):
            f = g.copy().convert("RGBA")
            f.alpha_composite(z, ((feld - 32) // 2, (feld - 32) // 2))
            blatt.paste(f.convert("RGB"), (6 + i * (feld + 6), 6 + j * (feld + 6)))
    ziel = HIER / "aufnahmen" / "zeiger-bogen.png"
    blatt.save(ziel)
    print(ziel.relative_to(WURZEL))


def main() -> None:
    liefere_texturen()
    liefere_kacheln()
    print(liefere_zeiger())
    if "--bogen" in sys.argv:
        bogen()


if __name__ == "__main__":
    main()
