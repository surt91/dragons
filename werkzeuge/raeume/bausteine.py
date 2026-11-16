"""Feste Prompt-Bausteine und gemeinsame Hilfen der Raum-Pipeline.

Die Kamera-Bausteine und Vorlagen stammen aus dem Spike `prototypen/spikes/raumansicht/` und sind dort erprobt (siehe
dessen README, Abschnitte „Prompts“ und „Nachauftrag“). Der Stil kommt seit ADR 0015 aus `werkzeuge/stile/stile.py`
(gewählter Stil `GEWAEHLT`, Papiertheater in kolorierter Federzeichnung):

- Neu-Prompts bekommen einen Stil-Satz vorangestellt, je nach Kamera: Innenräume `Stil.szene` (Papierbühne),
  Übersicht und Straße `Stil.aussen` (nur das Druckbild, ohne Bühne), freigestellte Dinge und Figuren `Stil.objekt`.
- Bearbeitungen bekommen keinen Stil-Satz davor (er verlangt eine „Szene“ und zieht sonst Inhalte ins Bild), sondern
  den Verweis `Stil.verweis` am Schluss der Vorlage.
- Vorhandene Bilder der App werden nicht hier, sondern mit `umzeichnen.py` in den Stil übertragen.
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass, field
from pathlib import Path

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "stile"))
from stile import GEWAEHLT, STILE  # noqa: E402

# Rohbilder: Die Rohbilder des alten Malstils liegen als Referenzen versioniert in roh/ (nur lesen). Alles, was die
# Pipeline seit ADR 0015 erzeugt, landet in roh/papier/ (nicht versioniert, .gitignore); die Stems tragen dort das
# Präfix „papier/“ (z. B. „papier/kontor-innen-1-s3“), damit sie nie mit alten Stems gleichen Namens verwechselt
# werden. Die Herkunft eines gelieferten Bildes steht als <schlüssel>.herkunft.json neben ihm in der App.
ROH = HIER / "roh"
PAPIER = ROH / "papier"
PAPIER_PRAEFIX = "papier/"
VERWORFEN = ROH / "verworfen"
EXPORT = HIER / "export"
PROBEBILDER = HIER / "probebilder"
SPIKE = WURZEL / "prototypen" / "spikes" / "raumansicht"
SPIKE_ROH = SPIKE / "roh"
AUSWAHL_DATEI = HIER / "auswahl.json"
BUEHNE = (1600, 900)

# ---------------------------------------------------------------- Stil und Kamera

STIL_GEWAEHLT = STILE[GEWAEHLT]
SATZ = {
    "szene": STIL_GEWAEHLT.szene,              # Innenräume (Papierbühne)
    "aussen": STIL_GEWAEHLT.satz_aussen(),     # Übersicht, Straße, Außenräume (nur Druckbild, Farben benannt)
    "objekt": STIL_GEWAEHLT.objekt,            # freigestellte Gebäude, Gegenstände, Figuren
    "schaustueck": STIL_GEWAEHLT.schaustueck or STIL_GEWAEHLT.objekt,   # Einzelbild in hoher Auflösung (schaustuecke.py)
}
VERWEIS = STIL_GEWAEHLT.verweis                # Schlusssatz der Bearbeitungen
# Stil-Satz je Kamera (Neu-Prompts); ohne Kamera: „szene“, transparent ohne Kamera: „objekt“
SATZ_JE_KAMERA = {"hof": "aussen", "strasse": "aussen", "innen": "szene", "gebaeude": "objekt",
                  "hof-objekt": "objekt", "objekt": "objekt", "wand": "objekt", "figur": "objekt",
                  "schaustueck": "schaustueck", "fundstueck": "schaustueck", "wandstueck": "schaustueck"}

# Kamera: nur Blickwinkel und Bildausschnitt. Die früheren Vergleiche („like the painted overview map of a 1990s
# building strategy game“) gehörten zum alten Malstil und sind entfallen. Die Darstellungen des Stils
# (`Stil.darstellung`) werden bewusst nicht übernommen: „uebersicht“ verlangt aufgestellte Kulissen (die App setzt
# Gebäude als Sprites), „innen“ beschreibt die Papierbühne, die das Modell bei Neu-Prompts als Papiermodell auf weißem
# Grund malt, „gebaeude“ zeigt die Fassade ohne Vogelschau und passte nicht mehr zur Übersicht.
KAMERA = {
    # Gestütsübersicht: erhöhte Dreiviertel-Vogelperspektive, Bauplätze als Rauten
    "hof": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, looking straight "
            "ahead across the land."),
    # Gebäude für die Übersicht: derselbe Blick, Fassade zum Betrachter, freigestellt
    "gebaeude": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, with the front "
                 "facade facing the viewer, so that the roof and the front wall are both clearly visible. Only this "
                 "single building with its base, isolated, nothing else: no ground, no landscape, no trees, no "
                 "people. Centered with margin."),
    # Objekte für die Übersicht (Tor, Wiese, Schild) – ohne das Wort „building“, sonst malt das Modell ein Haus
    "hof-objekt": ("Seen from an elevated three-quarter view, about 45 degrees from above. Only these objects, "
                   "isolated, nothing else around them, centered with margin."),
    # Innenraum als Bühne
    "innen": ("Frontal view like a theatre stage: the back wall runs parallel to the image plane, the floor is "
              "visible in the lower third of the image, the camera is slightly elevated and looks a little "
              "downwards. Orderly, nearly symmetric composition, no people, no animals."),
    # Straße/Platz als Bühne (Stadt)
    "strasse": ("Frontal view like a theatre stage: the house fronts run parallel to the image plane along the back "
                "of the square, the cobbled ground is visible in the lower third of the image, the camera is "
                "slightly elevated and looks a little downwards. Orderly composition, no people, no animals."),
    # Objekt (Verfahren B, „v3“ im Spike): gerade von vorn, Kamera ~25° von oben
    "objekt": ("Seen straight from the front, not rotated: the front side of the object is parallel to the image "
               "plane, exactly like a frontal stage view. The camera is elevated and looks down at about 25 "
               "degrees, like a standing person looking at a workbench, so the top surfaces are visible and the "
               "base is seen from above in perspective. Only this single object, isolated, nothing else: no "
               "table, no floor, no shadow. Centered with margin."),
    # Gegenstände an der Wand (Thermometer, Rosetten): flach von vorn
    "wand": ("Seen straight from the front, flat, not rotated, like an object hanging on a wall in a frontal stage "
             "view. Only this single object, isolated, nothing else: no wall, no shadow. Centered with margin."),
    # Figur (v3): ganze Figur, leicht von oben
    "figur": ("Full body from head to feet, standing, facing the viewer, the camera elevated and looking down at "
              "about 20 degrees, like a tall person a few steps away, so the tops of the shoulders and the feet on "
              "the ground are seen from slightly above. Only this single person, isolated, nothing else, no floor, "
              "no shadow. Centered with margin."),
    # Schaustücke (schaustuecke.py, Versuch 2026-11-17): Pokal und stehendes Stück wie auf einem Regalbrett knapp unter
    # Augenhöhe, Licht von links oben (wie im Kontor und im Trophäenzimmer); steht auf flachem, waagrechtem Fuß
    "schaustueck": ("Seen from the front and a little from above, not rotated, like a trophy on a shelf just below eye "
                    "level: the top of the base is seen slightly from above. Lit softly from the upper left. It stands "
                    "upright on its flat, level base; the bottom edge of the base is straight and horizontal. Only "
                    "this single object, isolated on plain cream paper, nothing else: no shelf, no table, no floor, no "
                    "background, no shadow. Centered, filling most of the image with a small margin."),
    # Fundstücke in der Vitrine: liegen oder stehen auf der leicht geneigten Samtablage, ohne eigenen Sockel (mit der
    # Pokal-Kamera bekam der Helm in 3 von 3 Seeds einen Sockel)
    "fundstueck": ("Seen from the front and a little from above, like a precious find resting on a gently slanted "
                   "board in a display case just below eye level. Lit softly from the upper left. It rests directly "
                   "on its own underside on that invisible surface: no stand, no pedestal, no base, no cushion. Only "
                   "this single object, isolated on plain cream paper, nothing else: no board, no velvet, no "
                   "background, no shadow. Centered, filling most of the image with a small margin."),
    # Flaches Stück an der Wand (gerahmte Urkunde): gerade von vorn
    "wandstueck": ("Seen straight from the front, flat, not rotated, like a picture hanging on a wall. Lit softly "
                   "from the upper left. Only this single object, isolated on plain cream paper, nothing else: no "
                   "wall, no nail, no shadow. Centered, filling most of the image with a small margin."),
    # Textur: kein Stil-Satz, keine Kamera
    "textur": "",
}

# ---------------------------------------------------------------- Vorlagen für Bearbeitungen (ohne Stil-Satz)
# Am Schluss steht der Verweis des Stils (früher fest „Same painting style.“). Die Referenz einer Bearbeitung muss
# selbst schon im Stil sein (umgezeichnet oder neu im Stil erzeugt), sonst hält das Modell den alten Malstil.

AUSBAU_GEBAEUDE = ("Upgrade this building to the next level: the same {was} from the same viewpoint, but {wie} "
                   + VERWEIS)
RUECKBAU_GEBAEUDE = ("Turn this building into a much smaller and simpler earlier version: the same {was} from the "
                     "same viewpoint, but {wie} " + VERWEIS)
WINTER_GEBAEUDE = "Winter version of this {was}: {wie} Keep the {was} and the viewpoint exactly the same. " + VERWEIS
JAHRESZEIT_HOF = ("Turn this scene into {zeit}: the same landscape with exactly the same composition, viewpoint, "
                  "paths and empty building plots, but {wie} " + VERWEIS)
AUSBAU_INNEN = ("Upgrade this room to {ziel}: exactly the same composition, viewpoint and room layout; {leer} "
                "{wie} " + VERWEIS)
INHALT = "Replace the contents: the same {was} from the same viewpoint, {wie} " + VERWEIS
VARIANTE = "{wie} Keep the {was}, its shape and viewpoint exactly the same. " + VERWEIS
PORTRAET = ("Head-and-shoulders portrait of exactly the same person as in the image: the same face, hair, age and "
            "clothes. Framed from the middle of the chest upwards, facing the viewer and turned very slightly to the "
            "right, a friendly, characterful expression, eyes looking at the viewer. Only this person, isolated, "
            "nothing else. " + VERWEIS)

BREIT = dict(breite=1664, hoehe=928)       # 16:9 → Bühne 1600 × 900
PANORAMA = dict(breite=2688, hoehe=928)    # → 2607 × 900, scrollt
FIGUR = dict(breite=768, hoehe=1152)


@dataclass
class Bild:
    """Ein Prompt-Eintrag. Mit `referenzen` ist es eine Bearbeitung (Image Edit)."""
    ziel: str                      # Export-Kennung, z. B. "bruthaus/nest" (mehrere Fassungen können dasselbe Ziel haben)
    prompt: str
    kamera: str = ""               # Schlüssel in KAMERA; wird zwischen Stil-Satz und Prompt gesetzt
    breite: int = 1024
    hoehe: int = 1024
    transparent: bool = False
    seeds: list[int] = field(default_factory=lambda: [1, 2])
    # Referenzen: "spike:<stem>" (Rohbild des Spikes), "@<ziel>" (aktuelle Auswahl), "umzeichnen:<schlüssel>:<stem>"
    # (Ergebnis von umzeichnen.py), "app:<schlüssel>" (Bild der App), "papier/<stem>" (neues Rohbild), "skizze-…",
    # sonst Rohbild-Stem in roh/
    referenzen: list[str] = field(default_factory=list)
    stil: bool = True              # Stil-Satz voranstellen (nur bei Neu-Prompts)
    satz: str = ""                 # Schlüssel in SATZ; leer = aus der Kamera (SATZ_JE_KAMERA)
    # Nieten-Filter für Bearbeitungen: Anteil deutlich geänderter Pixel (> 60 Grauwerte; bei Sprites nur innerhalb
    # der Silhouetten) unter `geaendert_min` = fast das Original → Niete. Unter 0,07: Hinweis „kaum verändert?“.
    geaendert_min: float = 0.015
    diff_max: float = 32.0         # Hintergründe: mittlere Differenz darüber → vermutlich neu gemalt (nur Hinweis)
    form_halten: bool = False      # Silhouette soll gleich bleiben (Jahreszeit, Inhalt): Alpha-Überdeckung prüfen

    @property
    def bearbeitung(self) -> bool:
        return bool(self.referenzen)

    def stil_satz(self) -> str:
        """Stil-Satz für einen Neu-Prompt: ausdrücklich (`satz`) oder nach der Kamera."""
        if self.satz:
            return SATZ[self.satz]
        return SATZ[SATZ_JE_KAMERA.get(self.kamera, "objekt" if self.transparent else "szene")]

    def voll(self) -> str:
        teile = []
        if self.stil and not self.bearbeitung:
            teile.append(self.stil_satz())
        if self.kamera and KAMERA.get(self.kamera):
            teile.append(KAMERA[self.kamera])
        teile.append(self.prompt)
        text = " ".join(teile)
        return transparent_huelle(text) if self.transparent else text


def transparent_huelle(prompt: str) -> str:
    """Prompt-Hülle für RGBA-Ausgabe laut Qwen-Vorlage (gleich wie werkzeuge/comfyui/qwen.transparent)."""
    return (f"This is an RGBA format image with transparency. {prompt} "
            "The image has an alpha channel and a transparent background.")


# ---------------------------------------------------------------- Auswahl und Rohbilder

def auswahl_laden() -> dict[str, str]:
    if not AUSWAHL_DATEI.exists():
        return {}
    daten = json.loads(AUSWAHL_DATEI.read_text())
    return {k: v for k, v in daten.items() if not k.startswith("_")}


def ausschnitt(stem: str) -> Path:
    """„ausschnitt:<ziel>:x0,y0,x1,y1“ – Ausschnitt eines exportierten Bilds (Bühnenkoordinaten), auf
    1664 × 928 vergrößert. Dient als Kompositions-Referenz, z. B. eine Box aus dem Stall für die Boxansicht."""
    from PIL import Image  # noqa: PLC0415
    _, ziel, box = stem.split(":")
    x0, y0, x1, y1 = (int(v) for v in box.split(","))
    bild = Image.open(EXPORT / f"{ziel}.webp").convert("RGB").crop((x0, y0, x1, y1)).resize((1664, 928), Image.LANCZOS)
    pfad = Path("/tmp") / f"raeume-ausschnitt-{ziel.replace('/', '-')}-{x0}-{y0}-{x1}-{y1}.png"
    bild.save(pfad)
    return pfad


def rohpfad(stem: str) -> Path:
    """Rohbild zu einem Stem finden: spike:<stem>, ausschnitt:…, roh/<stem>.png|.webp (mit „papier/…“ in roh/papier/),
    roh/verworfen/<stem>.png. Blockout-Skizzen (skizze-…) liegen seit ADR 0015 in roh/papier/ und werden auch ohne
    Präfix gefunden."""
    if stem.startswith("ausschnitt:"):
        return ausschnitt(stem)
    if stem.startswith("umzeichnen:"):         # umzeichnen:<schlüssel>:<stem> – Ergebnis von umzeichnen.py
        _, schluessel, name = stem.split(":")
        pfad = PAPIER / "umzeichnen" / schluessel / f"{name}.webp"
        if pfad.exists():
            return pfad
        raise FileNotFoundError(stem)
    if stem.startswith("app:"):                # app:<schlüssel> – Bild, wie es jetzt in der App liegt
        pfad = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder" / f"{stem[4:]}.webp"
        if pfad.exists():
            return pfad
        raise FileNotFoundError(stem)
    if stem.startswith("spike:"):
        name = stem.split(":", 1)[1]
        for p in (SPIKE_ROH / f"{name}.webp", SPIKE_ROH / f"{name}.png", SPIKE_ROH / "verworfen" / f"{name}.png"):
            if p.exists():
                return p
        raise FileNotFoundError(stem)
    orte = [ROH / f"{stem}.png", ROH / f"{stem}.webp", VERWORFEN / f"{stem}.png", VERWORFEN / f"{stem}.webp"]
    if stem.startswith("skizze-"):
        orte.insert(0, PAPIER / f"{stem}.png")     # neu gezeichnete Skizze vor der alten WebP in roh/
    for p in orte:
        if p.exists():
            return p
    raise FileNotFoundError(stem)


def papier_stem(name: str, seed: int) -> str:
    """Stem eines neu erzeugten Rohbilds (roh/papier/<name>-s<seed>.png)."""
    return f"{PAPIER_PRAEFIX}{name}-s{seed}"


def blob_sha1(pfad: Path) -> str:
    """Git-Blob-Kennung einer Datei (wie `git hash-object`): benennt eine Vorlage eindeutig, auch wenn sie später
    ersetzt wird (`git log --find-object=<kennung>`)."""
    import hashlib  # noqa: PLC0415
    daten = pfad.read_bytes()
    return hashlib.sha1(b"blob %d\0" % len(daten) + daten).hexdigest()


def herkunft_schreiben(bild: Path, daten: dict) -> Path:
    """Herkunft eines gelieferten Bildes als <bild ohne Endung>.herkunft.json daneben (Prompt, Seed, Vorlage,
    Modell …). Die Rohbilder selbst liegen nicht im Repo; mit Prompt, Seed und Vorlage lassen sie sich neu erzeugen."""
    ziel = bild.with_name(bild.stem + ".herkunft.json")
    # Messwerte können NaN sein (Korrelation einer unveränderten Fläche); gültiges JSON verlangt null – die App liest es
    ziel.write_text(json.dumps(_ohne_nan(daten), indent=2, ensure_ascii=False, allow_nan=False) + "\n")
    return ziel


def _ohne_nan(wert):
    if isinstance(wert, float) and wert != wert:
        return None
    if isinstance(wert, dict):
        return {k: _ohne_nan(v) for k, v in wert.items()}
    if isinstance(wert, list):
        return [_ohne_nan(v) for v in wert]
    return wert


def referenz_aufloesen(ref: str, auswahl: dict[str, str] | None = None) -> str:
    """„@ziel“ über die Auswahl auflösen; liefert einen Stem für rohpfad()."""
    if ref.startswith("@"):
        auswahl = auswahl if auswahl is not None else auswahl_laden()
        if ref[1:] not in auswahl:
            raise KeyError(f"Für {ref[1:]} ist noch nichts ausgewählt")
        return auswahl[ref[1:]]
    return ref
