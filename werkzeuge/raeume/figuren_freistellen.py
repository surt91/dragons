"""Figuren und Porträts im Papierstil: umgezeichnet (umzeichnen.py, Fassung objekt) und neu freigestellt.

Beim Umzeichnen zeichnet das Modell die Figur etwas kleiner und versetzt; das Alpha der Vorlage (Nieten-Filter von
umzeichnen.py: Deckung der Silhouette ≥ 0,96) passt dann nicht. Figuren müssen aber nicht deckungsgleich sein: Die
App setzt sie über Fußpunkt und Höhe (Anker `h`), Porträts über ihren Rahmen. Deshalb hier: das Rohbild der
Umzeichnung (roh/papier/umzeichnen/<schlüssel>/<stem>.png) mit derselben Grün-Bearbeitung wie bei den In-situ-Teilen
(insitu.KEY_APP) freistellen, auf den Umriss zuschneiden und liefern. Kein gemalter Schatten (der Bodenschatten der
Umzeichnung liegt im Grün); die Schatten-Ebene rechnet ebenen.py (`papier-boden` für Figuren, keine für Porträts).

    python3 -I werkzeuge/raeume/figuren_freistellen.py freistellen <schlüssel>=<stem> …   # Grün, Alpha, Bogen
    python3 -I werkzeuge/raeume/figuren_freistellen.py liefern <schlüssel>=<stem> … [--ohne-schatten] # in die App (Sperre!)

Ergebnis je Schlüssel in roh/papier/figuren/<schlüssel>/<stem>.webp (+ JSON); Bogen /tmp/figuren-<name>.jpg.

Neue Figuren ohne Vorlage (katalog.py, Einträge `neu-…`, erzeugt mit erzeugen.py) nennen statt des Stems der Umzeichnung
das Rohbild „papier/<name>-s<seed>“ (roh/papier/<name>-s<seed>.png); gespeichert und geliefert wird unter
„<name>-s<seed>“:

    python3 -I werkzeuge/raeume/figuren_freistellen.py freistellen figuren/richter=papier/neu-richter-s4
    python3 -I werkzeuge/raeume/figuren_freistellen.py liefern figuren/richter=neu-richter-s4
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, herkunft_schreiben  # noqa: E402

UMGEZEICHNET = PAPIER / "umzeichnen"
ORDNER = PAPIER / "figuren"
WERKZEUG = "werkzeuge/raeume/figuren_freistellen.py"
KEY = ("Keep the {was} exactly as {wer}, with all its parts, colours and lines. Paint everything else in the picture "
       "– the background, the paper, the ground and any shadow on the ground – in one flat, uniform pure green colour "
       "(#00FF00) without any texture, lines or shading. Nothing else changes.")


def _was(schluessel: str) -> tuple[str, str]:
    return ("portrait of the person", "it is") if schluessel.startswith("portraets/") else ("standing person", "they are")


def _rohbild(schluessel: str, stem: str) -> tuple[Path, str]:
    """Rohbild (PNG, JSON daneben) und Name der Ergebnisse: Umzeichnung oder neues Rohbild „papier/<name>“."""
    if stem.startswith("papier/"):
        return PAPIER / f"{stem.removeprefix('papier/')}.png", stem.removeprefix("papier/")
    return UMGEZEICHNET / schluessel / f"{stem}.png", stem


def freistellen(schluessel: str, rohstem: str) -> Path:
    import qwen  # noqa: PLC0415
    quelle, stem = _rohbild(schluessel, rohstem)
    o = ORDNER / schluessel
    o.mkdir(parents=True, exist_ok=True)
    key = o / f"{stem}-key.png"
    was, wer = _was(schluessel)
    prompt = KEY.format(was=was, wer=wer)
    # Das Grün-Bild im Seitenverhältnis des Rohbilds: Ein quadratisches Grün-Bild zu einem hohen Rohbild (neue Figuren,
    # 768 × 1152) wurde beim Zurückskalieren gestaucht, das Alpha schnitt dann die Arme ab
    breite, hoehe = Image.open(quelle).size
    if not key.exists():
        for versuch in range(4):
            try:
                qwen.erzeugen(prompt, key, breite=breite, hoehe=hoehe, seed=3, turbo=True, referenzen=[quelle])
                break
            except Exception as fehler:  # noqa: BLE001 – GPU geteilt: Zeitüberschreitungen wiederholen
                print(f"  {schluessel} {stem}: Versuch {versuch + 1}: {fehler}", flush=True)
                time.sleep(15)
    roh = np.asarray(Image.open(quelle).convert("RGB"), np.float32)
    k = np.asarray(Image.open(key).convert("RGB").resize((roh.shape[1], roh.shape[0]), Image.LANCZOS), np.float32)
    gruen = k[..., 1] - np.maximum(k[..., 0], k[..., 2])
    alpha = np.clip((90 - gruen) / 60, 0, 1)
    fest = alpha > 0.5
    lab, n = ndimage.label(fest)
    if n:
        fl = ndimage.sum(fest, lab, range(1, n + 1))
        fest = np.isin(lab, [i + 1 for i, f in enumerate(fl) if f >= 0.05 * fl.max()])
    fest = ndimage.binary_fill_holes(fest)
    alpha = np.where(ndimage.binary_dilation(fest, iterations=1), alpha, 0)
    # Farben aus der Umzeichnung (nicht aus dem Grün-Bild); Saum leicht nach innen, damit kein Grün und kein Papier bleibt
    alpha = np.minimum(alpha, ndimage.grey_erosion(alpha, size=(3, 3)) * 0.5 + alpha * 0.5)
    rgba = np.dstack([roh, alpha * 255]).clip(0, 255).astype(np.uint8)
    bild = Image.fromarray(rgba)
    bb = Image.fromarray((alpha > 0.05).astype(np.uint8) * 255).getbbox()
    bild = bild.crop(bb)
    ziel = o / f"{stem}.webp"
    bild.save(ziel, quality=92, alpha_quality=95, method=6)
    meta_quelle = json.loads(quelle.with_suffix(".json").read_text())
    meta = {**{k_: v for k_, v in meta_quelle.items() if k_ not in ("messung", "urteil")},
            **({"umgezeichnet": {"stem": stem, "urteil_silhouette": meta_quelle.get("urteil", "")}}
               if quelle.is_relative_to(UMGEZEICHNET) else {"rohbild": rohstem}),
            "freistellen": {"prompt": prompt, "seed": 3, "werkzeug": WERKZEUG}, "urteil": "ok (freigestellt)"}
    (o / f"{stem}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"{schluessel} {stem}: {bild.size}", flush=True)
    return ziel


def liefern(paare: list[str], ohne_schatten: bool = False) -> None:
    """`ohne_schatten`: keine Schatten-Ebene, auch für Figuren (Richter hinter dem Pult der Ringvorführung)."""
    import insitu  # noqa: PLC0415
    versaetze: dict[str, list[int]] = {}
    quellen: dict[str, str] = {}
    for paar in paare:
        k, _, stem = paar.partition("=")
        quelle = ORDNER / k / f"{stem}.webp"
        meta = json.loads((ORDNER / k / f"{stem}.json").read_text())
        ziel = insitu.APP_BILDER / f"{k}.webp"
        bild = Image.open(quelle)
        hoechstens = 600 if k.startswith("portraets/") else 700   # Anzeige ≤ 380 px (Figuren) bzw. Porträtrahmen
        if bild.height > hoechstens:
            bild = bild.resize((round(bild.width * hoechstens / bild.height), hoechstens), Image.LANCZOS)
        bild.save(ziel, quality=88, alpha_quality=92, method=6)
        herkunft_schreiben(ziel, {**meta, "stem": f"{k}:{stem}", "werkzeug": WERKZEUG,
                                  "geliefert": time.strftime("%Y-%m-%d %H:%M")})
        if ohne_schatten or k.startswith("portraets/"):
            insitu.schatten_ebene(k, "-", 1)
        else:
            # Anzeigehöhe der Figuren ≈ 180–380 px bei 700 px Bildhöhe: Weichzeichnung für Bildpixel × 2
            v = insitu.schatten_ebene(k, "papier-boden", 2)
            if v is not None:
                versaetze[k] = v
        quellen[k] = f"{WERKZEUG}: {k} {stem}"
        print(f"{k} ← {stem}")
    insitu._manifest_eintraege([p.partition("=")[0] for p in paare], versaetze, quellen)


def bogen(paare: list[str], datei: Path) -> None:
    bilder = []
    for paar in paare:
        k, _, stem = paar.partition("=")
        im = Image.open(ORDNER / k / f"{stem}.webp").convert("RGBA")
        im.thumbnail((300, 420))
        g = Image.new("RGBA", (310, 430), (60, 140, 60, 255))
        g.alpha_composite(im, ((310 - im.width) // 2, 430 - im.height))
        bilder.append(g.convert("RGB"))
    blatt = Image.new("RGB", (310 * min(6, len(bilder)), 430 * ((len(bilder) + 5) // 6)), "white")
    for i, b in enumerate(bilder):
        blatt.paste(b, ((i % 6) * 310, (i // 6) * 430))
    blatt.save(datei, quality=85)


if __name__ == "__main__":
    befehl, paare = sys.argv[1], [a for a in sys.argv[2:] if not a.startswith("--")]
    if befehl == "freistellen":
        for p in paare:
            freistellen(*p.split("="))
        paare = [p.replace("=papier/", "=") for p in paare]
        bogen(paare, Path(next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--bogen=")),
                               "/tmp/figuren-bogen.jpg")))
    elif befehl == "liefern":
        liefern(paare, "--ohne-schatten" in sys.argv)
    else:
        raise SystemExit(__doc__)
