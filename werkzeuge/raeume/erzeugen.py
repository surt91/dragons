"""Rohbilder der Raum-Pipeline mit Qwen-Image 2.1 (lokal über ComfyUI) erzeugen.

Jeder Eintrag aus katalog.BILDER erzeugt je Seed `roh/papier/<name>-s<seed>.png` mit `….json` daneben (Prompt, Seed,
Größe, aufgelöste Referenzen, Stil, Modell, Dauer). roh/papier/ ist nicht versioniert; der Stem eines solchen Bilds
lautet „papier/<name>-s<seed>“ (so in auswahl.json und als Referenz). Die alten Rohbilder in roh/ bleiben als
Referenzen lesbar. Bei Bearbeitungen kommt der **Nieten-Filter** dazu:
Anteil deutlich geänderter Pixel und mittlere Differenz zur Referenz (auf Hellgrau geflacht, 256 px; bei Sprites
nur innerhalb der Silhouetten) sowie bei Sprites die Alpha-Überdeckung (IoU). Das Urteil
(`ok`, `niete`, `neu gemalt?`, `form verändert?`, `dunkel?`) steht im JSON und im Kontaktbogen; Nieten wählt man
nicht aus. `dunkel?`: Hintergrund mit mindestens 20 % dunklen Pixeln – im neuen Stil (helles Papier) ein Zeichen, dass
das Modell die Vorlage zurückgegeben hat (Niete „Original mit Flecken“, siehe umzeichnen.py).

Referenzen „@ziel“ werden über auswahl.json aufgelöst – Einträge, deren Basis noch nicht ausgewählt ist, werden
übersprungen. So lässt sich die gestufte Kette (Stufe 1 → 2 → 3, Sommer → Winter) in mehreren Läufen abarbeiten.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/raeume/erzeugen.py [name|praefix* ...] [--seeds=1,2] [--liste] [--prompts] [--neu-bewerten]
Ohne Namen: alle Einträge. Vorhandene Dateien in roh/papier/ werden übersprungen.
"""

from __future__ import annotations

import fnmatch
import json
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "comfyui"))
import qwen  # noqa: E402
from bausteine import GEWAEHLT, PAPIER, Bild, auswahl_laden, papier_stem, referenz_aufloesen, rohpfad  # noqa: E402
from katalog import BILDER  # noqa: E402

GRAU = (235, 235, 235)


def flach(pfad: Path, ziel_name: str) -> Path:
    """RGB-Kopie (Alpha auf Hellgrau), weil LoadImage den Alphakanal verwirft; WebP → PNG für den Upload."""
    bild = Image.open(pfad).convert("RGBA")
    grund = Image.new("RGBA", bild.size, (*GRAU, 255))
    grund.alpha_composite(bild)
    ziel = Path(tempfile.gettempdir()) / f"raeume-ref-{ziel_name}.png"
    grund.convert("RGB").save(ziel)
    return ziel


def _vergleichsbild(pfad: Path, groesse: tuple[int, int]) -> tuple[np.ndarray, np.ndarray]:
    bild = Image.open(pfad).convert("RGBA").resize(groesse, Image.BILINEAR)
    a = np.asarray(bild)[..., 3].astype(np.float32) / 255
    grund = Image.new("RGBA", groesse, (*GRAU, 255))
    grund.alpha_composite(bild)
    return np.asarray(grund.convert("RGB"), np.float32), a


def nieten_pruefung(ergebnis: Path, referenz: Path, bild: Bild) -> dict:
    """Vergleich mit der Referenz: mittlere Differenz (0–255) und Alpha-Überdeckung (IoU) bei Sprites."""
    ref = Image.open(referenz)
    seite = 256
    groesse = (seite, max(1, round(seite * ref.height / ref.width)))
    r_rgb, r_a = _vergleichsbild(referenz, groesse)
    e_rgb, e_a = _vergleichsbild(ergebnis, groesse)
    d = np.abs(r_rgb - e_rgb).max(axis=2)
    # Sprites: nur innerhalb der Silhouetten vergleichen, sonst verwässert der leere Rand kleine Objekte
    flaeche = ((r_a > 0.1) | (e_a > 0.1)) if bild.transparent else np.ones(d.shape, bool)
    if not flaeche.any():
        flaeche = np.ones(d.shape, bool)
    diff = float(np.abs(r_rgb - e_rgb)[flaeche].mean())
    # Anteil deutlich geänderter Pixel: erkennt auch kleine, lokale Bearbeitungen (Feuer hinter der Ofentür),
    # bei denen die mittlere Differenz klein bleibt
    geaendert = float((d[flaeche] > 60).mean())
    info: dict = {"differenz": round(diff, 2), "geaendert": round(geaendert, 4)}
    urteile = []
    if bild.transparent:
        ra, ea = r_a > 0.5, e_a > 0.5
        iou = float((ra & ea).sum() / max(1, (ra | ea).sum()))
        info["alpha_iou"] = round(iou, 3)
        if bild.form_halten and iou < 0.82:
            urteile.append("form verändert?")
    if geaendert < bild.geaendert_min:
        urteile.insert(0, "niete")
    elif geaendert < 0.07:
        urteile.append("kaum verändert?")
    if not bild.transparent and diff > bild.diff_max:
        urteile.append("neu gemalt?")
    info["urteil"] = ", ".join(urteile) if urteile else "ok"
    return info


DUNKEL_GRENZE = 0.20     # Anteil dunkler Pixel (V < 80), ab dem ein Hintergrund im neuen Stil verdächtig ist


def dunkel_anteil(pfad: Path) -> float:
    """Anteil dunkler Pixel (HSV-Hellwert < 80) – Kennzahl „Original mit Flecken“ (Probe raeume-umzeichnen)."""
    hsv = np.asarray(Image.open(pfad).convert("RGB").convert("HSV"))
    return round(float((hsv[..., 2] < 80).mean()), 3)


def stil_pruefung(ergebnis: Path, bild: Bild, info: dict) -> None:
    """Hintergründe: Anteil dunkler Pixel ergänzen und ab DUNKEL_GRENZE „dunkel?“ ins Urteil schreiben."""
    if bild.transparent:
        return
    info["dunkel_anteil"] = dunkel_anteil(ergebnis)
    if info["dunkel_anteil"] >= DUNKEL_GRENZE:
        alt = info.get("urteil", "ok")
        info["urteil"] = "dunkel?" if alt == "ok" else f"{alt}, dunkel?"


def auswaehlen(argumente: list[str]) -> list[str]:
    if not argumente:
        return list(BILDER)
    namen = []
    for a in argumente:
        treffer = [n for n in BILDER if fnmatch.fnmatch(n, a)] if any(c in a for c in "*?[") else [a]
        for n in treffer:
            if n not in BILDER:
                raise SystemExit(f"Unbekannter Eintrag: {n}")
            if n not in namen:
                namen.append(n)
    return namen


def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    seeds_arg = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--seeds=")), None)
    if "--prompts" in sys.argv:          # vollständige Prompts der gewählten Einträge, ohne zu erzeugen
        for name in auswaehlen(argumente):
            print(f"--- {name}\n{BILDER[name].voll()}\n")
        return
    if "--liste" in sys.argv:
        for name, b in BILDER.items():
            art = "Bearbeitung von " + ", ".join(b.referenzen) if b.bearbeitung else "neu"
            print(f"{name:28s} → {b.ziel:32s} {b.breite}×{b.hoehe} Seeds {b.seeds}  ({art})")
        return
    PAPIER.mkdir(parents=True, exist_ok=True)
    auswahl = auswahl_laden()
    if "--neu-bewerten" in sys.argv:
        neu_bewerten(auswaehlen(argumente), auswahl)
        return
    basis = "--basis" in sys.argv
    for name in auswaehlen(argumente):
        b = BILDER[name]
        try:
            stems = [referenz_aufloesen(r, auswahl) for r in b.referenzen]
            ref_pfade = [rohpfad(s) for s in stems]
        except (KeyError, FileNotFoundError) as fehler:
            print(f"{name}: übersprungen – {fehler}", flush=True)
            continue
        refs = [flach(p, f"{name}-{i}") for i, p in enumerate(ref_pfade)]
        seeds = [int(s) for s in seeds_arg.split(",")] if seeds_arg else b.seeds
        for seed in seeds:
            praefix = "b" if basis else "s"
            ziel = PAPIER / f"{name}-{praefix}{seed}.png"
            if ziel.exists():
                continue
            try:
                dauer = qwen.erzeugen(b.voll(), ziel, breite=b.breite, hoehe=b.hoehe, seed=seed, turbo=not basis,
                                      referenzen=refs or None)
            except Exception as fehler:  # noqa: BLE001 – weiter mit dem nächsten Bild
                print(f"{ziel.name}: FEHLER {fehler}", flush=True)
                continue
            meta = {"bild": name, "stem": f"papier/{name}-{praefix}{seed}", "ziel": b.ziel, "seed": seed, "breite": b.breite,
                    "hoehe": b.hoehe, "transparent": b.transparent, "referenzen": stems, "stil": GEWAEHLT,
                    "modell": qwen.MODELL_BASIS if basis else qwen.MODELL_TURBO, "prompt": b.voll(), "dauer": round(dauer, 1)}
            if ref_pfade:
                meta.update(nieten_pruefung(ziel, ref_pfade[0], b))
            stil_pruefung(ziel, b, meta)
            ziel.with_suffix(".json").write_text(json.dumps(meta, indent=2, ensure_ascii=False))
            print(f"{ziel.name}: {dauer:.0f} s  {meta.get('urteil', '')} {meta.get('differenz', '')}", flush=True)


def neu_bewerten(namen: list[str], auswahl: dict[str, str]) -> None:
    """Nieten-Filter für vorhandene Bearbeitungen erneut ausführen (z. B. nach geänderten Schwellen)."""
    for name in namen:
        b = BILDER[name]
        if not b.bearbeitung:
            continue
        for js in sorted(PAPIER.glob(f"{name}-s*.json")):
            meta = json.loads(js.read_text())
            if meta.get("bild") != name:
                continue
            bildpfad = js.with_suffix(".png") if js.with_suffix(".png").exists() else js.with_suffix(".webp")
            meta.update(nieten_pruefung(bildpfad, rohpfad(meta["referenzen"][0]), b))
            stil_pruefung(bildpfad, b, meta)
            js.write_text(json.dumps(meta, indent=2, ensure_ascii=False))
            print(f"{js.stem}: {meta['urteil']} ({meta['differenz']})")


if __name__ == "__main__":
    t0 = time.time()
    main()
    print(f"fertig in {time.time() - t0:.0f} s", flush=True)
