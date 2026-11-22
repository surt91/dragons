"""Drachen-Teile in ein anderes Druckbild umzeichnen (übernommen aus dem Spike Papierdrache).

Nimmt die gemalten Teile der Darstellung (packages/darstellung/assets/teile-gemalt/*.png, Graustufe + Alpha, nur
gelesen; seit Arbeitspaket 2 liegt unter assets/teile/ der umgezeichnete Satz) und lässt jedes Teil von Qwen-Image 2.1
als Bearbeitung in den Stil eines Kandidaten übertragen. Form und Lage bleiben, deshalb gelten Maße und Metadaten der
Teilebibliothek (Auge, Hornansatz, Schuppenreihen) unverändert weiter. Der Alphakanal kommt vom Original; die Helligkeit
wird wie in der Teile-Pipeline auf 10 … 245 gestreckt, Streifentexturen werden an der Naht wieder kachelbar gemacht.

Für die Papier-Einfärbung des Renderers (Lasur über der Zeichnung) muss ein Teil eine Zeichnung sein: helles Papier,
dunkle Linien. Das Bildmodell behält bei Körper und Kopf aber oft die weiche Schattierung der Vorlage. `--flach`
rechnet sie heraus: Jeder Bildpunkt wird auf die mittlere Helligkeit seiner Umgebung bezogen (Radius als Anteil der
längeren Bildseite). Flächen werden so zu Papier, Linien und Schraffuren bleiben. Bei den Papier-Stilen ist das mit
0,02 voreingestellt, sonst aus.

Der Stil `federzeichnung` (eigener Prompt dieses Skripts, siehe `EIGENE`) geht anders vor: Das Modell zeichnet eine
reine Tuschezeichnung mit kräftiger Kontur und grober Schraffur; die Nachbearbeitung (`daempfen`, `tinte`,
`ueberblenden`) lichtet zugelaufene Schraffur, bezieht die Dunkelheit auf das Papierweiß, zieht die Kontur bis zur
Alphakante und schließt die Kachelnaht. Das Ei wird hier mit umgezeichnet.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/teile/teile_umzeichnen.py <stil> <ordner> [teil ...] [--seed=2] [--flach=0.02] [--neu] [--frisch] [--liefern]
`--neu` überschreibt vorhandene Teile, `--frisch` lässt das Modell auch dann neu zeichnen, wenn sein Rohbild noch im
Temp-Ordner liegt, `--liefern` kopiert die erzeugten Teile (+ Herkunft) nach `packages/darstellung/assets/teile/`
(danach `python3 -I werkzeuge/teile/teile_webp.py`). `--seeds=kopf-wurm:3,horn:4` gibt einzelnen Teilen einen anderen
Seed. Nur für `federzeichnung`: `--dichte=0.5` (Obergrenze der mittleren Dunkelheit, 1 = aus), `--papier=0.03`,
`--schwelle=0.06`, `--gamma=1`, `--breite=0` (Linien verbreitern), `--rand=0.008`, `--lang=1344` (längere Seite des
Arbeitsbilds), `--ohne-tinte` (Rohbild nur strecken).
Beispiele:
    python3 -I werkzeuge/teile/teile_umzeichnen.py papier-federaquarell federaquarell
    python3 -I werkzeuge/teile/teile_umzeichnen.py federzeichnung federzeichnung ei
Ergebnis: werkzeuge/teile/roh/papier/<ordner>/<teil>.png (+ .json mit Prompt und Seed, nicht versioniert)
"""

from __future__ import annotations

import json
import shutil
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "stile"))
import qwen  # noqa: E402
from stile import STILE  # noqa: E402

QUELLE = WURZEL / "packages" / "darstellung" / "assets" / "teile-gemalt"
LIEFERZIEL = WURZEL / "packages" / "darstellung" / "assets" / "teile"
ROH_PAPIER = HIER / "roh" / "papier"      # nicht versioniert (.gitignore)
GRAU = 205
# Texturen, die der Renderer waagrecht bzw. in beiden Richtungen kachelt
KACHEL_U = {"koerper", "koerper-gepanzert", "glied"}
KACHEL_V = {"glied"}

# Eigene Prompts dieses Skripts (ganzer Satz statt Stil-Baustein aus stile.py). `federzeichnung` verlangt eine reine
# Tuschezeichnung: kräftige Kontur, Schraffur statt Grauton, Lichter als blankes Papier.
EIGENE = {
    "federzeichnung": (
        "Redraw this grayscale picture as a bold pen-and-ink drawing on white paper, drawn with a thick reed pen. "
        "Heavy, thick dark ink outlines around every form. Shadows only as a few coarse, widely spaced parallel "
        "hatching strokes, each stroke clearly separate; most of the surface is left as blank white paper. No grey "
        "tones, no soft shading, no gradients, no pencil, no wash, no fine detail lines: only thick dark ink lines "
        "on white paper, completely flat like a part of a jointed paper puppet, without any white border. Keep "
        "exactly the same shape, silhouette, position, size and proportions as in the picture, every scale, plate "
        "and detail stays where it is; only the technique changes. The background stays plain light grey."),
}

# Zusatz je Teil für die Tuschezeichnung. Das Ei trägt später Schalenfarbe, Zeichnung (Sprenkel, Streifen, Marmor) und
# ein Glanzlicht oben links: Es braucht viel blankes Papier und nur leichte Schraffur am Schattenrand.
ZUSATZ = {
    "ei": (" The egg is smooth: draw only its outline and a narrow band of light, open hatching along the lower "
           "right edge; at least three quarters of the egg, including the whole upper left, stay blank white paper."),
    "membran": (" This is a piece of wing skin stretched between the wing fingers: shade the skin with long, light "
                "parallel hatching strokes running alongside each finger, fading out towards the middle of each "
                "panel."),
}

# Grundton je Teil (Dunkelheit des blanken Papiers, 0 = Papierweiß). Auf blankem Papier trägt die Lasur nur dünn auf;
# das Ei ist fast nur Papier und würde blass. Mit leichtem Grundton liegt seine Schalenfarbe als volle Lasur auf.
GRUNDTON = {"ei": 0.12}

VORLAGE = ("Redraw this grayscale picture in a completely different technique. {stil} Keep exactly the same shape, "
           "silhouette, position, size and proportions as in the picture; only the technique changes. The "
           "background stays plain light grey.")


def format_fuer(breite: int, hoehe: int, lang: int = 1344) -> tuple[int, int, int, int]:
    """Arbeitsgröße (Vielfache von 16, kurze Seite mindestens 384) und Größe des Teils darin.

    `lang` ist die längere Seite des Teils im Arbeitsbild. Das Modell zeichnet Striche in einer festen Breite in
    Bildpunkten: Ein kleineres Arbeitsbild gibt deshalb gröbere, im fertigen Teil breitere Linien und Schraffuren.
    """
    faktor = min(lang / max(breite, hoehe), 3.0)
    faktor = max(faktor, min(640, lang) / max(breite, hoehe))
    b, h = round(breite * faktor), round(hoehe * faktor)
    ab, ah = max(384, -(-b // 16) * 16), max(384, -(-h // 16) * 16)
    return ab, ah, b, h


def naht(a: np.ndarray, achse: int, breite: int = 56) -> np.ndarray:
    """Letzte `breite` Spalten (Achse 1) bzw. Zeilen (Achse 0) weich in den gespiegelten Anfang überblenden."""
    a = a.copy()
    n = a.shape[achse]
    for i in range(breite):
        w = (i + 1) / breite
        if achse == 1:
            a[:, n - breite + i] = (1 - w) * a[:, n - breite + i] + w * a[:, breite - 1 - i]
        else:
            a[n - breite + i, :] = (1 - w) * a[n - breite + i, :] + w * a[breite - 1 - i, :]
    return a


def zeichnung(grau: np.ndarray, alpha: np.ndarray, anteil: float, kachel_u: bool, kachel_v: bool) -> np.ndarray:
    """Schattierung herausrechnen: Helligkeit (0 … 255) relativ zum Mittel der deckenden Umgebung; Flächen → Papier."""
    h, b = grau.shape
    r = max(2, round(max(b, h) * anteil))
    rand = 3 * r
    # an gekachelten Rändern setzt sich das Bild fort, sonst wird der Rand wiederholt
    falten = ((rand, rand), (rand, rand))
    arten = [("wrap" if kachel_v else "edge"), ("wrap" if kachel_u else "edge")]

    def weich(a: np.ndarray) -> np.ndarray:
        a = np.pad(a, ((rand, rand), (0, 0)), mode=arten[0])
        a = np.pad(a, ((0, 0), (rand, rand)), mode=arten[1])
        bild = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
        return np.asarray(bild, np.float32)[falten[0][0]:falten[0][0] + h, falten[1][0]:falten[1][0] + b] / 255

    g = grau / 255
    mittel = weich(g * alpha) / np.maximum(1 / 255, weich(alpha))
    relativ = g / np.maximum(0.08, mittel)          # 1 = so hell wie die Umgebung
    return np.clip(0.9 * relativ ** 1.6, 0, 1) * 255


def _weich(a: np.ndarray, r: float, kachel_u: bool, kachel_v: bool, filter_davor: ImageFilter.Filter | None = None) -> np.ndarray:
    """Gauß-Unschärfe eines Felds 0 … 1; an gekachelten Rändern setzt sich das Bild fort, sonst wird der Rand wiederholt."""
    h, b = a.shape
    rand = int(3 * r) + 4
    a = np.pad(a, ((rand, rand), (0, 0)), mode="wrap" if kachel_v else "edge")
    a = np.pad(a, ((0, 0), (rand, rand)), mode="wrap" if kachel_u else "edge")
    bild = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    if filter_davor is not None:
        bild = bild.filter(filter_davor)
    if r > 0:
        bild = bild.filter(ImageFilter.GaussianBlur(r))
    return np.asarray(bild, np.float32)[rand:rand + h, rand:rand + b] / 255


def tinte(grau: np.ndarray, alpha: np.ndarray, *, papier: float = 0.03, schwelle: float = 0.06, gamma: float = 1.0,
          breite: float = 0.0, rand: float = 0.008, grundton: float = 0.0) -> np.ndarray:
    """Tuschezeichnung säubern und kräftigen (Helligkeit 0 … 255 → 10 … 245, ohne Perzentil-Streckung).

    1. Papierweiß je Stelle = hellster Wert der Umgebung (Radius `papier` · längere Seite). Darauf bezogen wird die
       Dunkelheit jedes Bildpunkts: Grauschleier und Reste weicher Schattierung fallen weg, Schraffur bleibt Schraffur
       (anders als beim Bezug auf das Mittel, der dichte Schraffur aufhellt).
    2. Dunkelheit unter `schwelle` gilt als Papier; `gamma` < 1 hebt graue Striche an.
    3. Linien um `breite` Bildpunkte verbreitern (Ausdehnung der dunklen Stellen).
    4. Rand: Das Modell zeichnet die Kontur oft ein paar Bildpunkte innerhalb der Silhouette; davor bliebe ein weißer
       Saum. In einem Streifen an der Alphakante (`rand` · längere Seite, höchstens 6 Bildpunkte) wandert die
       Dunkelheit deshalb Schritt für Schritt nach außen: Die Kontur reicht bis zur Kante. Nach innen wird nichts
       verbreitert, und wo das Modell keine Kontur gezeichnet hat, entsteht auch keine.
    5. `grundton` legt einen gleichmäßigen Ton unter die Zeichnung (0 = Papierweiß).
    """
    h, b = grau.shape
    g = grau / 255
    innen = alpha > 0.3                              # ab hier zeichnet die Papier-Einfärbung das Teil
    r = max(3, round(max(b, h) * papier))
    hell = _weich(np.where(innen, g, 0), r / 2, False, False, ImageFilter.MaxFilter(2 * (r // 2) + 1))
    hell = np.maximum(hell, 0.72)                    # schwarze Flächen bleiben schwarz
    d = np.clip(1 - g / hell, 0, 1)
    d = np.clip((d - schwelle) / (1 - schwelle), 0, 1) ** gamma
    if breite > 0:
        n = 2 * int(np.ceil(breite)) + 1
        dick = _weich(_weich(d, 0, False, False, ImageFilter.MaxFilter(n)), 0.6, False, False)
        anteil = breite / np.ceil(breite)
        d = np.maximum(d, anteil * dick + (1 - anteil) * d)
    k = min(6, round(max(b, h) * rand))
    if k > 0:
        # Abstand zur Alphakante in Stufen 0 … k (k = tiefer als der Streifen)
        maske = innen.astype(np.float32)
        tiefe = np.zeros((h, b), np.int32)
        rest = maske
        for _ in range(k):
            rest = _weich(rest, 0, False, False, ImageFilter.MinFilter(3))
            tiefe += (rest > 0.5)
        # von innen nach außen: jede Stufe übernimmt die Dunkelheit ihrer tieferen Nachbarn
        for stufe in range(k - 1, -1, -1):
            tiefer = _weich(np.where(tiefe > stufe, d, 0), 0, False, False, ImageFilter.MaxFilter(3))
            d = np.where(innen & (tiefe == stufe), np.maximum(d, tiefer), d)
        # außerhalb der Silhouette die Randwerte fortsetzen (kein heller Saum beim Verkleinern der Textur)
        gewicht = _weich(maske, 2.0, False, False)
        aussen = _weich(np.where(innen, d, 0), 2.0, False, False) / np.maximum(gewicht, 1 / 255)
        d = np.where(innen, d, np.where(gewicht > 0.02, aussen, 0.8))
    d = grundton + (1 - grundton) * np.clip(d, 0, 1)
    return 245 - 235 * np.clip(d, 0, 1)


def daempfen(roh: Image.Image, dichte: float, radius: float = 36, strich: int = 5, fleck: int = 15) -> Image.Image:
    """Zugelaufene Schraffur im Rohbild des Modells (Graustufe, Arbeitsgröße) lichten, Konturen lassen.

    Verkleinert gezeichnet (ein Kopf ist im Spiel rund ein Fünftel so groß wie sein Teil) laufen dichte Schraffuren
    und Schwarzflächen zu braunen Flecken zusammen. Wo die mittlere Dunkelheit der Umgebung (Gauß, `radius`
    Bildpunkte) über `dichte` liegt, werden die Striche so weit aufgehellt, dass das Mittel `dichte` erreicht.
    Ausgenommen sind die Konturen: Das Modell zeichnet sie 5 bis 8 Bildpunkte breit, Schraffurstriche 1 bis 3. Was
    eine morphologische Öffnung mit `strich` Bildpunkten übersteht, eine mit `fleck` aber nicht, gilt als Kontur.
    `dichte` = 1 schaltet das Lichten ab.
    """
    if dichte >= 1:
        return roh
    dunkel = Image.eval(roh, lambda v: 255 - v)
    d = np.asarray(dunkel, np.float32) / 255

    def oeffnung(n: int) -> np.ndarray:
        offen = dunkel.filter(ImageFilter.MinFilter(n)).filter(ImageFilter.MaxFilter(n)).filter(ImageFilter.GaussianBlur(0.8))
        return np.minimum(np.asarray(offen, np.float32) / 255, d)

    kontur = oeffnung(strich) - oeffnung(fleck)
    mittel = np.asarray(dunkel.filter(ImageFilter.GaussianBlur(radius)), np.float32) / 255
    faktor = np.clip(dichte / np.maximum(mittel, 1e-3), 0, 1)
    aus = kontur + (d - kontur) * faktor
    return Image.fromarray(np.clip(255 - 255 * aus, 0, 255).astype(np.uint8))


def ueberblenden(x: np.ndarray, m: int, achse: int, halb: int = 16) -> np.ndarray:
    """Kachelnaht schließen: `x` ist entlang `achse` um `m` Bildpunkte je Seite periodisch erweitert gezeichnet.

    Die Umgebung der Naht liegt damit zweimal vor (links: Ende | Anfang, rechts: Ende | Anfang), beide Male vom Modell
    aus derselben Vorlage gezeichnet. Über ±`halb` Bildpunkte um die Naht wird von der einen in die andere Fassung
    überblendet; das Ergebnis hat wieder die Länge der Kachel und setzt sich an der Naht stetig fort.
    """
    x = np.moveaxis(x, achse, 1)
    n = x.shape[1] - 2 * m
    aus = x[:, m:m + n].copy()
    for t in range(-m, m):
        w = min(1.0, max(0.0, (t + halb) / (2 * halb)))
        w = w * w * (3 - 2 * w)
        aus[:, t % n] = (1 - w) * x[:, m + n + t] + w * x[:, m + t]
    return np.moveaxis(aus, 1, achse)


RAND_KACHEL = 64     # periodische Erweiterung der Kacheltexturen in Bildpunkten des Teils


def umzeichnen(name: str, stil: str, ziel: Path, seed: int, ebnen: float = 0.0, feder: dict | None = None,
               lang: int = 1344, dichte: float = 1.0) -> dict:
    teil = Image.open(QUELLE / f"{name}.png").convert("RGBA")
    vorlage = teil
    # Tuschezeichnung: Kacheltexturen waagrecht periodisch erweitert zeichnen lassen, die Naht wird danach überblendet.
    # Senkrecht kachelt kein Teil als Ganzes: Der Renderer wiederholt nur die Schuppenscheibe [v0, v1) mit Versatz
    # und blendet sie selbst in ihre Fortsetzung über – dafür genügt, dass die Schuppen an ihrem Platz bleiben.
    mu = RAND_KACHEL if feder is not None and name in KACHEL_U else 0
    if mu:
        vorlage = Image.fromarray(np.pad(np.asarray(teil), ((0, 0), (mu, mu), (0, 0)), mode="wrap"), "RGBA")
    ab, ah, b, h = format_fuer(*vorlage.size, lang)
    flach = Image.new("RGB", (ab, ah), (GRAU, GRAU, GRAU))
    gross = vorlage.resize((b, h), Image.LANCZOS)
    x0, y0 = (ab - b) // 2, (ah - h) // 2
    flach.paste(gross.convert("RGB"), (x0, y0), gross.getchannel("A"))
    groesse = ("" if lang == 1344 else f"-{lang}") + ("-kachel" if mu else "")
    referenz = Path(tempfile.gettempdir()) / f"teile-umzeichnen-{name}{groesse}.png"
    flach.save(referenz)
    prompt = EIGENE[stil] + ZUSATZ.get(name, "") if stil in EIGENE else VORLAGE.format(stil=STILE[stil].teile)
    roh = Path(tempfile.gettempdir()) / f"teile-umzeichnen-{name}-{stil}{groesse}-s{seed}.png"
    # Das Rohbild des Modells bleibt im Temp-Ordner liegen: Wer nur die Nachbearbeitung ändert, zeichnet nicht neu
    dauer = 0.0
    if not roh.exists() or "--frisch" in sys.argv:
        for versuch in range(3):                     # die Grafikkarte ist geteilt: Zeitüberschreitungen wiederholen
            try:
                dauer = qwen.erzeugen(prompt, roh, breite=ab, hoehe=ah, seed=seed, turbo=True, referenzen=[referenz])
                break
            except Exception:  # noqa: BLE001
                if versuch == 2:
                    raise
                time.sleep(10)
    ergebnis = Image.open(roh).convert("L").resize((ab, ah), Image.LANCZOS)
    if feder is not None:
        ergebnis = daempfen(ergebnis, dichte)
    ergebnis = ergebnis.crop((x0, y0, x0 + b, y0 + h))
    ergebnis = ergebnis.resize(vorlage.size, Image.LANCZOS)
    grau = np.asarray(ergebnis, np.float32)
    alpha = np.asarray(teil.getchannel("A"), np.float32) / 255
    original = np.asarray(teil.convert("L"), np.float32)
    deckend = alpha > 0.5
    if feder is not None:
        # Tuschezeichnung: feste Abbildung Papier → 245, Tinte → 10 (blankes Papier bleibt in jedem Teil gleich hell)
        grau = tinte(grau, np.asarray(vorlage.getchannel("A"), np.float32) / 255, **feder,
                     grundton=GRUNDTON.get(name, 0.0))
        if mu:
            grau = ueberblenden(grau, mu, 1)
    else:
        if ebnen > 0:
            grau = zeichnung(grau, alpha, ebnen, name in KACHEL_U, name in KACHEL_V)
        # Helligkeit wie in der Teile-Pipeline strecken (Perzentile der deckenden Pixel → 10 … 245)
        lo, hi = np.percentile(grau[deckend], [1, 99]) if deckend.any() else (0, 255)
        grau = np.clip((grau - lo) / max(1.0, hi - lo), 0, 1) * 235 + 10
        if name in KACHEL_U:
            grau = naht(grau, 1)
        if name in KACHEL_V:
            grau = naht(grau, 0)
        # Unter durchsichtigen Pixeln das Original lassen (keine hellen Säume aus dem grauen Grund)
        grau = np.where(alpha > 0.02, grau, original)
    unterschied = float(np.abs(grau - original)[deckend].mean()) if deckend.any() else 0.0
    aus = Image.merge("RGBA", [Image.fromarray(grau.astype(np.uint8))] * 3 + [teil.getchannel("A")])
    ziel.parent.mkdir(parents=True, exist_ok=True)
    aus.save(ziel)
    meta = {"teil": name, "vorlage": f"packages/darstellung/assets/teile-gemalt/{name}.png",
            "werkzeug": "werkzeuge/teile/teile_umzeichnen.py", "stil": stil, "seed": seed, "modell": qwen.MODELL_TURBO,
            "prompt": prompt, "arbeitsgroesse": [ab, ah], "lang": lang, "flach": ebnen, "tinte": feder,
            "dichte": dichte if feder is not None else None, "unterschied": round(unterschied, 1),
            "dauer": round(dauer, 1)}
    ziel.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return meta


def _wert(name: str, standard: str) -> str:
    return next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{name}=")), standard)


def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(argumente) < 2:
        raise SystemExit(__doc__)
    stil, ordner, *namen = argumente
    seed = int(_wert("seed", "2"))
    # einzelne Teile mit anderem Seed: --seeds=kopf-wurm:3,horn:4
    seeds = {k: int(v) for k, v in (e.split(":") for e in _wert("seeds", "").split(",") if e)}
    flach = float(_wert("flach", "0.02" if stil.startswith("papier-") else "0"))
    lang = int(_wert("lang", "1344"))
    dichte = float(_wert("dichte", "0.5"))
    feder = None
    if stil in EIGENE and "--ohne-tinte" not in sys.argv:
        feder = {"papier": float(_wert("papier", "0.03")), "schwelle": float(_wert("schwelle", "0.06")),
                 "gamma": float(_wert("gamma", "1")), "breite": float(_wert("breite", "0")),
                 "rand": float(_wert("rand", "0.008"))}
    # Das Ei wird nur als Tuschezeichnung mit umgezeichnet (die übrigen Stile kennen es nicht)
    namen = namen or sorted(p.stem for p in QUELLE.glob("*.png") if p.stem != "ei" or stil in EIGENE)
    for name in namen:
        ziel = ROH_PAPIER / ordner / f"{name}.png"
        if not ziel.exists() or "--neu" in sys.argv:
            try:
                meta = umzeichnen(name, stil, ziel, seeds.get(name, seed), flach, feder, lang, dichte)
            except Exception as fehler:  # noqa: BLE001 – weiter mit dem nächsten Teil
                print(f"{name}: FEHLER {fehler}", flush=True)
                continue
            print(f"{ordner}/{name}.png: Seed {meta['seed']}, Unterschied {meta['unterschied']}, {meta['dauer']} s",
                  flush=True)
        if "--liefern" in sys.argv and ziel.exists():
            for endung in (".png", ".json"):
                shutil.copy(ziel.with_suffix(endung), LIEFERZIEL / f"{name}{endung}")
            print(f"geliefert: assets/teile/{name}.png (danach: python3 -I werkzeuge/teile/teile_webp.py)", flush=True)


if __name__ == "__main__":
    main()
