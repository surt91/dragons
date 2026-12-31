"""Manifest der Raumbilder schreiben: src/raeume/bilder/manifest.json.

Durchsucht src/raeume/bilder/ nach Bildern (WebP, PNG, JPEG, SVG) und schreibt je Bild einen Eintrag unter seinem
Schlüssel (Pfad ohne Endung, z. B. „stall/stall-1“). Format und Arbeitsablauf: src/raeume/README.md.

- Hintergründe (ohne Alphakanal bzw. SVG-Skizzen ab 1600 px Breite): Größe.
- Sprites (mit Alphakanal): Größe, Fußpunkt `fuss` (unterster Punkt der Silhouette, u/v normiert), Standfläche `stand`
  (u0/u1 der untersten 12 % der Silhouette) und Schwerpunkt – genau wie im Spike (bilder_aufbereiten.py).
- Platzhalter (Ordner platzhalter/): Schlüssel ohne den Ordner, `platzhalter: true`. Liegt unter demselben Schlüssel ein
  echtes Bild, gewinnt das echte Bild – der Asset-Agent muss also nur die Datei ablegen und dieses Skript laufen lassen.
- Schatten-Ebenen (Ebenenpaar): `<name>-schatten.webp` neben `<name>.webp` ist der Abdunklungsfaktor (weiß = unverändert,
  dunkler = dunkler; multiplikativ aufgetragen). Das Objekt bekommt `schatten: "<schlüssel>-schatten"`; gleicher
  Bildausschnitt wie das Objekt, sonst `schattenVersatz: [dx, dy]` (Pixel des Objektbilds) von Hand eintragen.
- Handgepflegte Felder bestehender Einträge (`quelle`, `hinweis`, `schattenVersatz`, `vorladen`) sowie `fuss`, `stand`
  und `schwerpunkt` unveränderter Bilder bleiben erhalten (`--neu-messen` erzwingt Neuberechnung).
- `--nur=praefix,…` aktualisiert nur passende Schlüssel (und ihre `-schatten`-Ebenen) und lässt alle übrigen Einträge
  unberührt.

Aufruf (im Wurzelverzeichnis):  python3 -I packages/app/werkzeuge/raumbilder.py [--nur=praefix,…] [--neu-messen]
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ORDNER = Path(__file__).resolve().parent.parent / "src" / "raeume" / "bilder"
MANIFEST = ORDNER / "manifest.json"
ENDUNGEN = {".webp", ".png", ".jpg", ".jpeg", ".svg"}
BEHALTEN = ("quelle", "hinweis", "schattenVersatz", "vorladen")
GEPFLEGT_MASS = ("fuss", "stand", "schwerpunkt")
FELD_FOLGE = (
    "datei",
    "art",
    "breite",
    "hoehe",
    "fuss",
    "stand",
    "schwerpunkt",
    "platzhalter",
    "quelle",
    "hinweis",
    "vorladen",
    "zweiX",
    "schatten",
    "schattenVersatz",
)


def ordne_eintrag(e: dict) -> dict:
    """Ordnet die Felder eines Manifest-Eintrags einheitlich, damit verschiedene Skripte kein Diff-Rauschen erzeugen."""
    geordnet = {k: e[k] for k in FELD_FOLGE if k in e}
    for k, v in e.items():
        if k not in geordnet:
            geordnet[k] = v
    return geordnet


def standflaeche(alpha: np.ndarray) -> dict:
    """Fußpunkt (u, v), Breite der Standfläche (u0, u1) und Schwerpunkt aus dem Alphakanal, normiert."""
    h, w = alpha.shape
    deckend = alpha > 128
    zeilen = np.where(deckend.any(axis=1))[0]
    if len(zeilen) == 0:
        return {"fuss": [0.5, 1.0], "stand": [0.0, 1.0], "schwerpunkt": [0.5, 0.5]}
    unten = zeilen.max()
    band = deckend[max(0, unten - int(h * 0.12)):unten + 1]
    spalten = np.where(band.any(axis=0))[0]
    unterste = np.where(deckend[max(0, unten - 3):unten + 1].any(axis=0))[0]
    gewicht = alpha.astype(float)
    summe = max(1e-9, gewicht.sum())
    schwerpunkt = [round(float((gewicht.sum(axis=0) * np.arange(w)).sum() / summe) / w, 4),
                   round(float((gewicht.sum(axis=1) * np.arange(h)).sum() / summe) / h, 4)]
    return {"fuss": [round(float(unterste.mean()) / w, 4), round((unten + 1) / h, 4)],
            "stand": [round(spalten.min() / w, 4), round((spalten.max() + 1) / w, 4)], "schwerpunkt": schwerpunkt}


def svg_groesse(pfad: Path) -> tuple[int, int]:
    kopf = pfad.read_text(encoding="utf-8")[:600]
    b = re.search(r'width="(\d+(?:\.\d+)?)"', kopf)
    h = re.search(r'height="(\d+(?:\.\d+)?)"', kopf)
    if not b or not h:
        raise ValueError(f"{pfad}: width/height fehlen im <svg>")
    return round(float(b.group(1))), round(float(h.group(1)))


def eintrag(pfad: Path) -> dict:
    datei = pfad.relative_to(ORDNER).as_posix()
    if pfad.stem.endswith("-schatten"):
        if pfad.suffix == ".svg":
            b, h = svg_groesse(pfad)
        else:
            b, h = Image.open(pfad).size
        return {"datei": datei, "art": "schatten", "breite": b, "hoehe": h}
    if pfad.suffix == ".svg":
        b, h = svg_groesse(pfad)
        art = "hintergrund" if b >= 1600 or h >= 900 else "sprite"
        info = {"datei": datei, "art": art, "breite": b, "hoehe": h}
        if art == "sprite":
            info.update({"fuss": [0.5, 1.0], "stand": [0.1, 0.9], "schwerpunkt": [0.5, 0.5]})
        return info
    bild = Image.open(pfad)
    alpha = bild.mode in ("RGBA", "LA") or (bild.mode == "P" and "transparency" in bild.info)
    info = {"datei": datei, "art": "sprite" if alpha else "hintergrund", "breite": bild.width, "hoehe": bild.height}
    if alpha and not datei.startswith("ui/"):
        info.update(standflaeche(np.array(bild.convert("RGBA"))[..., 3]))
    if datei.startswith("ui/"):
        info["art"] = "ui"
    if datei.startswith(("ausfluege/", "feste/", "reisen/", "szenarien/")):
        info["vorladen"] = "bedarf"
    return info


def _passt_nur(schluessel: str, nur: list[str]) -> bool:
    basis = schluessel[:-9] if schluessel.endswith("-schatten") else schluessel
    return any(basis.startswith(p) or schluessel.startswith(p) for p in nur)


def main() -> None:
    nur = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--nur=")), [])
    neu_messen = "--neu-messen" in sys.argv
    alt = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    echte: dict[str, dict] = {}
    platzhalter: dict[str, dict] = {}
    zweix: dict[str, str] = {}
    for pfad in sorted(ORDNER.rglob("*")):
        if pfad.suffix.lower() not in ENDUNGEN or not pfad.is_file():
            continue
        if pfad.stem.endswith("@2x"):
            basis_stem = pfad.stem[:-3]
            rel_ordner = pfad.relative_to(ORDNER).parent.as_posix()
            basis_schluessel = f"{rel_ordner}/{basis_stem}" if rel_ordner != "." else basis_stem
            if not nur or _passt_nur(basis_schluessel, nur):
                zweix[basis_schluessel] = pfad.relative_to(ORDNER).as_posix()
            continue
        teile = pfad.relative_to(ORDNER).with_suffix("").parts
        if teile[0] == "platzhalter":
            schluessel = "/".join(teile[1:])
            if nur and not _passt_nur(schluessel, nur):
                continue
            platzhalter[schluessel] = {**eintrag(pfad), "platzhalter": True}
        else:
            schluessel = "/".join(teile)
            if nur and not _passt_nur(schluessel, nur):
                continue
            echte[schluessel] = eintrag(pfad)
    manifest: dict[str, dict] = {}
    if nur:
        for k, v in alt.items():
            if not _passt_nur(k, nur):
                manifest[k] = v
    alle_neu = sorted({*echte, *platzhalter})
    for schluessel in alle_neu:
        neu = echte.get(schluessel) or platzhalter[schluessel]
        vorher = alt.get(schluessel, {})
        for feld in BEHALTEN:
            if feld in vorher and feld not in neu:
                neu[feld] = vorher[feld]
        if vorher.get("art") == "vollbild" and neu.get("art") == "hintergrund":
            neu["art"] = "vollbild"
        if (
            not neu_messen
            and vorher.get("art") == neu.get("art")
            and vorher.get("breite") == neu.get("breite")
            and vorher.get("hoehe") == neu.get("hoehe")
        ):
            for feld in GEPFLEGT_MASS:
                if feld in vorher and feld in neu:
                    neu[feld] = vorher[feld]
        if schluessel in zweix:
            neu["zweiX"] = zweix[schluessel]
        manifest[schluessel] = neu
    # Ebenenpaare: Objekt ↔ Schatten
    for schluessel in sorted(manifest):
        if nur and not _passt_nur(schluessel, nur):
            continue
        e = manifest[schluessel]
        schatten = f"{schluessel}-schatten"
        if schatten in manifest and e["art"] != "schatten":
            e["schatten"] = schatten
            s = manifest[schatten]
            if (s["breite"], s["hoehe"]) != (e["breite"], e["hoehe"]) and "schattenVersatz" not in e:
                print(f"  Hinweis: {schatten} hat eine andere Größe als {schluessel} – schattenVersatz eintragen")
        manifest[schluessel] = ordne_eintrag(e)
    manifest = dict(sorted(manifest.items()))
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    ersetzt = sorted(set(echte) & set(platzhalter))
    print(f"{MANIFEST.relative_to(ORDNER.parent.parent.parent)}: {len(manifest)} Bilder, davon "
          f"{sum(1 for e in manifest.values() if e.get('platzhalter'))} Platzhalter")
    for s in ersetzt:
        print(f"  Platzhalter ersetzt: {s}")


if __name__ == "__main__":
    main()
