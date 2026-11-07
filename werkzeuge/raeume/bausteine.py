"""Feste Prompt-Bausteine und gemeinsame Hilfen der Raum-Pipeline.

Alle Bausteine stammen aus dem Spike `prototypen/spikes/raumansicht/` und sind dort erprobt (siehe dessen README,
Abschnitte „Prompts“ und „Nachauftrag“). Neu-Prompts bekommen den Stil-Satz vorangestellt, Bearbeitungen und
Texturen nicht: Der Stil-Satz verlangt eine „Szene“ und zieht sonst Inhalte ins Bild.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
ROH = HIER / "roh"
VERWORFEN = ROH / "verworfen"
EXPORT = HIER / "export"
PROBEBILDER = HIER / "probebilder"
SPIKE = WURZEL / "prototypen" / "spikes" / "raumansicht"
SPIKE_ROH = SPIKE / "roh"
AUSWAHL_DATEI = HIER / "auswahl.json"
BUEHNE = (1600, 900)

# ---------------------------------------------------------------- Stil und Kamera

STIL = ("Hand-painted 2D game art in a warm storybook illustration style with soft painterly shading and crisp "
        "detail, lit from the top-left by warm afternoon sunlight, rich but gentle colours, like a painted scene "
        "from a 1990s fantasy management game.")

KAMERA = {
    # Gestütsübersicht: erhöhte Dreiviertel-Vogelperspektive, Bauplätze als Rauten
    "hof": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, looking straight "
            "ahead across the land, like the painted overview map of a 1990s building strategy game."),
    # Gebäude für die Übersicht: derselbe Blick, Fassade zum Betrachter, freigestellt
    "gebaeude": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, with the front "
                 "facade facing the viewer, so that the roof and the front wall are both clearly visible, like a "
                 "building sprite of a 1990s building strategy game. Only this single building with its base, "
                 "isolated, nothing else: no ground, no landscape, no trees, no people. Centered with margin."),
    # Objekte für die Übersicht (Tor, Wiese, Schild) – ohne das Wort „building“, sonst malt das Modell ein Haus
    "hof-objekt": ("Seen from an elevated three-quarter view, about 45 degrees from above, like an object on the "
                   "painted overview map of a 1990s building strategy game. Only these objects, isolated, nothing "
                   "else around them, centered with margin."),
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
    # Textur: kein Stil-Satz, keine Kamera
    "textur": "",
}

# ---------------------------------------------------------------- Vorlagen für Bearbeitungen (ohne Stil-Satz)

AUSBAU_GEBAEUDE = ("Upgrade this building to the next level: the same {was} from the same viewpoint, with the same "
                   "lighting and painting style, but {wie}")
RUECKBAU_GEBAEUDE = ("Turn this building into a much smaller and simpler earlier version: the same {was} from the "
                     "same viewpoint, with the same lighting and painting style, but {wie}")
WINTER_GEBAEUDE = ("Winter version of this {was}: {wie} Keep the {was}, viewpoint and painting style exactly the "
                   "same.")
JAHRESZEIT_HOF = ("Turn this scene into {zeit}: the same landscape with exactly the same composition, viewpoint, "
                  "paths and empty building plots, but {wie} Same painting style.")
AUSBAU_INNEN = ("Upgrade this room to {ziel}: exactly the same composition, viewpoint and room layout; {leer} "
                "{wie} Same painting style and warm lighting.")
INHALT = ("Replace the contents: the same {was} from the same viewpoint, {wie} Same painting style and lighting.")
VARIANTE = "{wie} Keep the {was}, its shape, viewpoint and painting style exactly the same."
PORTRAET = ("Head-and-shoulders portrait of exactly the same person as in the image: the same face, hair, age, "
            "clothes and painting style. Framed from the middle of the chest upwards, facing the viewer and turned "
            "very slightly to the right, a friendly, characterful expression, eyes looking at the viewer. Only this "
            "person, isolated, nothing else.")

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
    # Referenzen: "spike:<stem>" (Rohbild des Spikes), "@<ziel>" (aktuelle Auswahl), sonst Rohbild-Stem in roh/
    referenzen: list[str] = field(default_factory=list)
    stil: bool = True              # Stil-Satz voranstellen (nur bei Neu-Prompts)
    # Nieten-Filter für Bearbeitungen: Anteil deutlich geänderter Pixel (> 60 Grauwerte; bei Sprites nur innerhalb
    # der Silhouetten) unter `geaendert_min` = fast das Original → Niete. Unter 0,07: Hinweis „kaum verändert?“.
    geaendert_min: float = 0.015
    diff_max: float = 32.0         # Hintergründe: mittlere Differenz darüber → vermutlich neu gemalt (nur Hinweis)
    form_halten: bool = False      # Silhouette soll gleich bleiben (Jahreszeit, Inhalt): Alpha-Überdeckung prüfen

    @property
    def bearbeitung(self) -> bool:
        return bool(self.referenzen)

    def voll(self) -> str:
        teile = []
        if self.stil and not self.bearbeitung:
            teile.append(STIL)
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
    """Rohbild zu einem Stem finden: spike:<stem>, ausschnitt:…, roh/<stem>.png|.webp, roh/verworfen/<stem>.png."""
    if stem.startswith("ausschnitt:"):
        return ausschnitt(stem)
    if stem.startswith("spike:"):
        name = stem.split(":", 1)[1]
        for p in (SPIKE_ROH / f"{name}.webp", SPIKE_ROH / f"{name}.png", SPIKE_ROH / "verworfen" / f"{name}.png"):
            if p.exists():
                return p
        raise FileNotFoundError(stem)
    for p in (ROH / f"{stem}.png", ROH / f"{stem}.webp", VERWORFEN / f"{stem}.png", VERWORFEN / f"{stem}.webp"):
        if p.exists():
            return p
    raise FileNotFoundError(stem)


def referenz_aufloesen(ref: str, auswahl: dict[str, str] | None = None) -> str:
    """„@ziel“ über die Auswahl auflösen; liefert einen Stem für rohpfad()."""
    if ref.startswith("@"):
        auswahl = auswahl if auswahl is not None else auswahl_laden()
        if ref[1:] not in auswahl:
            raise KeyError(f"Für {ref[1:]} ist noch nichts ausgewählt")
        return auswahl[ref[1:]]
    return ref
