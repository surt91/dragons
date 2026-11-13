"""Kontaktbogen der Rohbilder zur Auswahl (Vorbild: Spike uebersicht.py).

Je Katalog-Eintrag eine Zeile mit allen Seeds. Beschriftung: Seed, Urteil des Nieten-Filters (rot bei Niete) und
Differenz zur Referenz; die aktuelle Auswahl (auswahl.json) ist grün umrandet. Transparente Bilder liegen auf einem
Karomuster. Bei Bearbeitungen steht die Referenz in der ersten Spalte (grau beschriftet).

Aufruf: python3 -I werkzeuge/raeume/kontaktbogen.py [ziel.jpg] [--nur=praefix,…] [--zelle=240] [--verworfen]
Ohne Ziel: werkzeuge/raeume/roh/kontaktbogen.jpg (nicht versioniert). Zeigt die alten Rohbilder (roh/) und die neuen
(roh/papier/, Beschriftung „P“) einer Zeile nebeneinander.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import PAPIER, PAPIER_PRAEFIX, ROH, VERWORFEN, auswahl_laden, rohpfad  # noqa: E402
from katalog import BILDER  # noqa: E402


def karo(groesse: tuple[int, int], feld: int = 12) -> Image.Image:
    bild = Image.new("RGBA", groesse, (236, 233, 228, 255))
    z = ImageDraw.Draw(bild)
    for y in range(0, groesse[1], feld):
        for x in range(0, groesse[0], feld):
            if (x // feld + y // feld) % 2:
                z.rectangle([x, y, x + feld - 1, y + feld - 1], fill=(214, 220, 236, 255))
    return bild


def schrift(groesse: int) -> ImageFont.ImageFont:
    for name in ("DejaVuSans.ttf", "/usr/share/fonts/TTF/DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, groesse)
        except OSError:
            continue
    return ImageFont.load_default()


def zelle(pfad: Path, groesse: int) -> Image.Image:
    bild = Image.open(pfad).convert("RGBA")
    bild.thumbnail((groesse, groesse))
    z = karo((groesse, groesse))
    z.alpha_composite(bild, ((groesse - bild.width) // 2, (groesse - bild.height) // 2))
    return z.convert("RGB")


def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    nur = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--nur=")), [])
    groesse = int(next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--zelle=")), 240))
    mit_verworfenen = "--verworfen" in sys.argv
    auswahl = set(auswahl_laden().values())
    zeilen: list[tuple[str, Path | None, list[tuple[Path, dict]]]] = []
    for name, b in BILDER.items():
        if nur and not any(name.startswith(p) or b.ziel.startswith(p) for p in nur):
            continue
        varianten = []
        orte = [ROH, PAPIER] + ([VERWORFEN] if mit_verworfenen else [])
        for ort in orte:
            for p in sorted(ort.glob(f"{name}-s*.*")):
                if p.suffix not in (".png", ".webp") or p.stem.rsplit("-s", 1)[0] != name:
                    continue
                js = p.with_suffix(".json")
                meta = json.loads(js.read_text()) if js.exists() else {}
                meta["_verworfen"] = ort == VERWORFEN
                meta["_stem"] = (PAPIER_PRAEFIX if ort == PAPIER else "") + p.stem
                varianten.append((p, meta))
        if not varianten:
            continue
        ref = None
        if b.referenzen and varianten[0][1].get("referenzen"):
            try:
                ref = rohpfad(varianten[0][1]["referenzen"][0])
            except FileNotFoundError:
                ref = None
        zeilen.append((name, ref, varianten))
    if not zeilen:
        print("keine Rohbilder gefunden")
        return
    spalten = max(len(v) + (1 if r else 0) for _, r, v in zeilen)
    links = 200
    hoehe_zeile = groesse + 8
    blatt = Image.new("RGB", (links + spalten * (groesse + 8), len(zeilen) * hoehe_zeile + 8), (250, 248, 244))
    z = ImageDraw.Draw(blatt)
    f_gross, f_klein = schrift(max(11, groesse // 15)), schrift(max(10, groesse // 19))
    for zeile, (name, ref, varianten) in enumerate(zeilen):
        y = 8 + zeile * hoehe_zeile
        z.text((8, y + groesse // 2 - 18), name, fill=(40, 30, 20), font=f_gross)
        z.text((8, y + groesse // 2 + 2), BILDER[name].ziel, fill=(110, 100, 90), font=f_klein)
        spalte = 0
        if ref:
            x = links
            blatt.paste(zelle(ref, groesse), (x, y))
            z.rectangle([x, y, x + groesse - 1, y + groesse // 12], fill=(250, 248, 244))
            z.text((x + 4, y + 1), "Referenz " + ref.stem[:24], fill=(120, 120, 120), font=f_klein)
            spalte = 1
        for pfad, meta in varianten:
            x = links + spalte * (groesse + 8)
            blatt.paste(zelle(pfad, groesse), (x, y))
            urteil = meta.get("urteil", "")
            text = ("P " if meta["_stem"].startswith(PAPIER_PRAEFIX) else "") + pfad.stem.rsplit("-", 1)[-1]
            if "differenz" in meta:
                text += f" Δ{meta['differenz']:.0f}"
            if "alpha_iou" in meta:
                text += f" IoU {meta['alpha_iou']:.2f}"
            if urteil and urteil != "ok":
                text += f" {urteil}"
            if meta.get("_verworfen"):
                text += " (verworfen)"
            schlecht = "niete" in urteil or meta.get("_verworfen")
            z.rectangle([x, y, x + groesse - 1, y + groesse // 12], fill=(250, 248, 244))
            z.text((x + 4, y + 1), text, fill=(170, 30, 20) if schlecht else (60, 50, 40), font=f_klein)
            if meta["_stem"] in auswahl:
                z.rectangle([x - 3, y - 3, x + groesse + 2, y + groesse + 2], outline=(40, 150, 40), width=4)
            spalte += 1
    ziel = Path(argumente[0]) if argumente else ROH / "kontaktbogen.jpg"
    ziel.parent.mkdir(parents=True, exist_ok=True)
    blatt.save(ziel, quality=82)
    print(ziel, blatt.size)


if __name__ == "__main__":
    main()
