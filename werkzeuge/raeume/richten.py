"""Richten und Nieten-Kennzahlen für umgezeichnete Bilder (Schritt zwischen Erzeugen und Liefern).

Übernommen aus der Probe prototypen/stilproben/raeume-umzeichnen/umzeichnen.py (dort erprobt an Übersicht, Stadt,
Händlerhof, Labor und zwei Sprites; Verfahren und Messwerte im README der Probe). Alle Maße in Pixeln der Vorlage:
das umgezeichnete Bild wird auf die Größe der Vorlage gestreckt, nicht zugeschnitten.

- **Kanten:** Graubild mit σ = 3 geglättet (unterdrückt Schraffur), die stärksten 10 % der Gradienten.
- **Versatzfeld:** Raster alle 100 px; je Ausschnitt (120 × 90 px) die beste Lage im Ergebnis per normierter
  Kreuzkorrelation der Kantenstärke. Das strukturärmste Viertel (Himmel, Wiese) zählt nicht; Güte ≥ 0,4 gilt als
  wiedergefunden.
- **Richten:** affine Abbildung aus den wiedergefundenen Ausschnitten (kleinste Quadrate, Ausreißer zweimal
  aussortiert); das Ergebnis wird damit auf die Vorlage gelegt, fehlende Ränder gespiegelt ergänzt. Danach dasselbe
  Versatzfeld mit Suche ±15 px („Rest“).
- **Nieten:** Anteil dunkler Pixel (V < 80) ab 20 % = Original mit Flecken (deckungsgleich, fällt sonst nicht auf);
  Maßstab des Ausgleichs mehr als 3 % von 1 = Bühne verkleinert oder verzogen; Sprites: Deckung (IoU) der Silhouette
  mit dem Alpha der Vorlage unter 0,96. Abnahme (design/grafik/papiertheater-umsetzung.md, Abschnitt 4): nach dem
  Richten Median höchstens 2 px und mindestens 70 % der Ausschnitte höchstens 3 px.
- **Hinweise** (kein Urteil, aber ansehen): Farbdrift (Abstand in Cb/Cr, Median über 25: andere Jahreszeit oder andere
  Farben – so fiel die zur Sommerwiese gewordene Winter-Übersicht auf); bei Sprites Unterlage im Randband über 5 %
  (heller Saum? – helle Wände zählen fälschlich mit).

Grenzen: An langen waagrechten Kanten ist der Versatz längs der Kante unbestimmt; sich wiederholende Muster (Bücher,
Dielen) geben Fehltreffer. Das Bild ansehen bleibt Pflicht.

Aufruf (Einzelbild, ohne umzeichnen.py):
    python3 -I werkzeuge/raeume/richten.py <vorlage> <ergebnis> [<ziel.webp>]   # misst; mit Ziel auch gerichtet ablegen
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage, signal

HIER = Path(__file__).resolve().parent
APP_RAEUME = HIER.parents[1] / "packages" / "app" / "src" / "raeume"

# Grenzen (entschieden, Abschnitt 5.2 und 4 des Umsetzungsdokuments)
DUNKEL_NIETE = 0.20         # Anteil dunkler Pixel ab dem ein Hintergrund das Original mit Flecken ist
# Vorlagen mit gewollt dunklen Flächen (Türöffnungen im Stall von vorn: 20–24 % des Bildes) zeichnet auch ein gutes
# Ergebnis dort dunkel. Liegt das Dunkle nur in den dunklen Flächen der Vorlage (außerhalb < 4 %), ist es keine Niete.
# Gemessen 2026-11-13: Stall 1 Seed 1 (Original mit Flecken) außerhalb 10 %, Labor 3 Seed 3 (fleckig nachgeschärft)
# 5 %, gelieferte Ställe 0,6–2,5 %; Flecken-Nieten der Raumprobe 16–24 %; gute Bilder der Probe ≤ 4,9 %, aber alle
# unter 20 % dunkel (also unberührt).
DUNKEL_VORLAGE = 0.10       # Vorlage mindestens so dunkel, damit die Ausnahme gilt
DUNKEL_AUSSERHALB_NIETE = 0.04
MASSSTAB_NIETE = 0.03       # |Maßstab des Ausgleichs − 1| darüber: verkleinert/verzogen
IOU_NIETE = 0.96            # Sprites: Deckung der Silhouette darunter
RANDBAND_HINWEIS = 0.05     # Sprites: Unterlage im 6-px-Randband darüber → heller Saum? (ansehen)
# Winter-Sprites: Das Modell malt die Unterlage papierweiß, der Schnee am Rand verschmilzt mit ihr und die Silhouette
# (IoU 0,54–0,62) taugt nicht. Dann zählen die Kanten im Sprite (Wiederkehr ≤ 3 px; Übersicht 2026-11-13: brauchbare
# Sommer- und Winterbilder 0,81–0,91, Nieten mit verschobener Silhouette 0,67–0,72).
SCHNEE_RANDBAND = 0.30
KANTEN_SPRITE_MIN = 0.80
REST_MEDIAN_MAX = 2.0       # nach dem Richten: Median des Restversatzes höchstens
REST_ANTEIL_3PX_MIN = 0.70  # nach dem Richten: Anteil der Ausschnitte ≤ 3 px mindestens
FARBDRIFT_HINWEIS = 25.0    # Median der Farbabweichung darüber → andere Jahreszeit/andere Farben? (ansehen)


# ================================================================ Grundlagen

def grau(bild: Image.Image) -> np.ndarray:
    return np.asarray(bild.convert("L"), np.float32)


def kantenstaerke(g: np.ndarray, sigma: float) -> np.ndarray:
    w = ndimage.gaussian_filter(g, sigma)
    return np.hypot(ndimage.sobel(w, 0), ndimage.sobel(w, 1))


def kanten(g: np.ndarray, sigma: float = 3.0, anteil: float = 0.10) -> np.ndarray:
    """Strukturkanten: die stärksten `anteil` der Gradienten nach kräftiger Glättung (unterdrückt Schraffur)."""
    s = kantenstaerke(g, sigma)
    return s >= np.quantile(s, 1 - anteil)


def wiederkehr(a: np.ndarray, b: np.ndarray, radius: int) -> float:
    """Anteil der Kantenpixel aus a, die in b innerhalb von `radius` Pixeln eine Kante finden."""
    abstand = ndimage.distance_transform_edt(~b)
    return float((abstand[a] <= radius).mean())


def kantenmasse(orig: np.ndarray, erg: np.ndarray) -> dict:
    ko, ke = kanten(orig), kanten(erg)
    zufall = np.roll(ke, ke.shape[1] // 3, axis=1)[::-1]       # dasselbe Kantenbild, verschoben und gestürzt
    return {"wiederkehr_3px": round(wiederkehr(ko, ke, 3), 3), "zufall_3px": round(wiederkehr(ko, zufall, 3), 3)}


def verschiebung(so: np.ndarray, se: np.ndarray, x: int, y: int, halb=(60, 45), suche: int = 30
                 ) -> tuple[int, int, float, float]:
    """Lage eines Ausschnitts der Vorlage im Ergebnis: normierte Kreuzkorrelation der Kantenstärke.
    Rückgabe dx, dy, Güte (0–1) und Struktur des Ausschnitts (Streuung der Kantenstärke)."""
    h, w = so.shape
    x0, x1, y0, y1 = max(0, x - halb[0]), min(w, x + halb[0]), max(0, y - halb[1]), min(h, y + halb[1])
    t = so[y0:y1, x0:x1]
    struktur = float(t.std())
    t = t - t.mean()
    fx0, fx1, fy0, fy1 = max(0, x0 - suche), min(w, x1 + suche), max(0, y0 - suche), min(h, y1 + suche)
    f = se[fy0:fy1, fx0:fx1]
    eins = np.ones_like(t)
    zaehler = signal.fftconvolve(f, t[::-1, ::-1], "valid")
    s1 = signal.fftconvolve(f, eins, "valid")
    s2 = signal.fftconvolve(f * f, eins, "valid")
    nenner = np.sqrt(np.maximum(s2 - s1 * s1 / t.size, 1e-6)) * (np.sqrt((t * t).sum()) + 1e-6)
    g = zaehler / nenner
    iy, ix = np.unravel_index(np.argmax(g), g.shape)
    return int(fx0 + ix - x0), int(fy0 + iy - y0), float(g[iy, ix]), struktur


def _feld(orig: np.ndarray, erg: np.ndarray, schritt: int = 100, suche: int = 60) -> tuple[np.ndarray, np.ndarray]:
    """Versatz auf einem Raster: je Ausschnitt 120 × 90 px die beste Lage im Umkreis von ±`suche` px.
    Rückgabe: Punkte (n, 2) und Werte (n, 4: dx, dy, Güte, Struktur)."""
    so, se = kantenstaerke(orig, 2.0), kantenstaerke(erg, 2.0)
    h, w = orig.shape
    punkte, werte = [], []
    for y in range(schritt // 2 + 20, h - 40, schritt):
        for x in range(schritt // 2 + 20, w - 50, schritt):
            punkte.append((x, y))
            werte.append(verschiebung(so, se, x, y, suche=suche))
    return np.array(punkte, float), np.array(werte, float)


def ausgleich(punkte: np.ndarray, werte: np.ndarray) -> tuple[np.ndarray, np.ndarray] | None:
    """Affine Abbildung Vorlage → Ergebnis (q = M·[x, y, 1]) aus den sicher wiedergefundenen Ausschnitten,
    mit zweimaligem Aussortieren von Ausreißern. Rückgabe: M (2 × 3) und die Maske der benutzten Ausschnitte."""
    brauchbar = (werte[:, 3] >= np.quantile(werte[:, 3], 0.25)) & (werte[:, 2] >= 0.4)
    if brauchbar.sum() < 12:
        return None
    a = np.column_stack([punkte, np.ones(len(punkte))])
    ziel = punkte + werte[:, :2]
    maske = brauchbar.copy()
    m = None
    for _ in range(3):
        m = np.linalg.lstsq(a[maske], ziel[maske], rcond=None)[0].T
        rest = np.hypot(*(a @ m.T - ziel).T)
        maske = brauchbar & (rest <= max(4.0, 2.5 * np.median(rest[maske])))
        if maske.sum() < 12:
            return None
    return m, maske


def restfeld(orig: np.ndarray, erg: np.ndarray) -> dict:
    """Versatz nach dem Richten: Suche nur noch ±15 px (verhindert Fehltreffer an sich wiederholenden Mustern)."""
    punkte, werte = _feld(orig, erg, suche=15)
    brauchbar = werte[:, 3] >= np.quantile(werte[:, 3], 0.25)
    sicher = brauchbar & (werte[:, 2] >= 0.4)
    betrag = np.hypot(werte[:, 0], werte[:, 1])[sicher]
    if not len(betrag):
        return {}
    return {"wiedergefunden": round(float(sicher.sum() / brauchbar.sum()), 3),
            "versatz_median_px": round(float(np.median(betrag)), 1),
            "versatz_p90_px": round(float(np.quantile(betrag, 0.9)), 1),
            "anteil_bis_3px": round(float((betrag <= 3).sum() / brauchbar.sum()), 3)}


def stilmasse(bild: Image.Image) -> dict:
    """Grobe Kennzahlen zum Druckbild: hell, zart getönt, kaum dunkle Flächen?"""
    hsv = np.asarray(bild.convert("RGB").convert("HSV"), np.float32)
    return {"helligkeit": round(float(hsv[..., 2].mean()), 1), "saettigung": round(float(hsv[..., 1].mean()), 1),
            "dunkel_anteil": round(float((hsv[..., 2] < 80).mean()), 3)}


def farbdrift(vorlage: Image.Image, bild: Image.Image) -> dict:
    """Farbabweichung (Abstand in Cb/Cr, Helligkeit zählt nicht) auf 32-fach verkleinerten Bildern: Der Stil hellt auf,
    behält aber die Farben. Probe 2026-11-13: brauchbare Umzeichnungen Median 9–17, die zur Sommerwiese gewordene
    Winter-Übersicht 36–44."""
    k = (max(1, vorlage.width // 32), max(1, vorlage.height // 32))
    a = np.asarray(vorlage.convert("RGB").resize(k, Image.BOX).convert("YCbCr"), np.float32)
    b = np.asarray(bild.convert("RGB").resize(vorlage.size).resize(k, Image.BOX).convert("YCbCr"), np.float32)
    d = np.hypot(a[..., 1] - b[..., 1], a[..., 2] - b[..., 2])
    return {"median": round(float(np.median(d)), 1), "p90": round(float(np.quantile(d, 0.9)), 1)}


# ================================================================ Hintergründe

def richten(vorlage: Image.Image, ergebnis: Image.Image) -> tuple[Image.Image, dict]:
    """Ergebnis auf die Größe der Vorlage strecken, messen, per affinem Ausgleich auf die Vorlage legen und den Rest
    messen. Rückgabe: gerichtetes Bild (bzw. das nur gestreckte, wenn kein Ausgleich möglich ist) und Messwerte mit
    Urteil (`nieten`: Liste der Gründe; leer = deckungsgleich, Bild ansehen)."""
    erg = ergebnis.convert("RGB").resize(vorlage.size, Image.LANCZOS)
    o, e = grau(vorlage), grau(erg)
    werte: dict = {"stil": stilmasse(erg), "kanten_roh": kantenmasse(o, e), "farbdrift": farbdrift(vorlage, erg)}
    fit = ausgleich(*_feld(o, e))
    nieten: list[str] = []
    werte["hinweise"] = ([f"Farbdrift {werte['farbdrift']['median']} (Jahreszeit, Farben, Inhalt prüfen)"]
                         if werte["farbdrift"]["median"] > FARBDRIFT_HINWEIS else [])
    v_hell = np.asarray(vorlage.convert("RGB").convert("HSV"), np.float32)[..., 2] >= 80
    e_v = np.asarray(erg.convert("HSV"), np.float32)[..., 2]
    werte["stil"]["dunkel_ausserhalb"] = round(float((e_v[v_hell] < 80).mean()), 3)
    nur_in_dunklen_flaechen = ((~v_hell).mean() >= DUNKEL_VORLAGE
                               and werte["stil"]["dunkel_ausserhalb"] < DUNKEL_AUSSERHALB_NIETE)
    if werte["stil"]["dunkel_anteil"] >= DUNKEL_NIETE and not nur_in_dunklen_flaechen:
        nieten.append(f"dunkel {werte['stil']['dunkel_anteil']:.0%}, außerhalb der dunklen Flächen der Vorlage "
                      f"{werte['stil']['dunkel_ausserhalb']:.0%} (Original mit Flecken)")
    if not fit:
        nieten.append("kein Ausgleich (zu wenig wiedergefunden: neu komponiert?)")
        werte["nieten"] = nieten
        return erg, werte
    m = fit[0]
    werte["ausgleich"] = {"massstab_x": round(float(m[0, 0]), 4), "massstab_y": round(float(m[1, 1]), 4),
                          "matrix": [[round(float(v), 5) for v in zeile] for zeile in m]}
    abweichung = max(abs(m[0, 0] - 1), abs(m[1, 1] - 1))
    if abweichung > MASSSTAB_NIETE:
        nieten.append(f"verzogen (Maßstab {m[0, 0]:.3f} × {m[1, 1]:.3f})")
    rand = 80
    gross = Image.fromarray(np.pad(np.asarray(erg), ((rand, rand), (rand, rand), (0, 0)), mode="reflect"))
    koeff = (m[0, 0], m[0, 1], m[0, 2] + rand, m[1, 0], m[1, 1], m[1, 2] + rand)
    ger = gross.transform(vorlage.size, Image.AFFINE, koeff, resample=Image.BICUBIC)
    eg = grau(ger)
    werte["gerichtet"] = {"kanten": kantenmasse(o, eg), "rest": restfeld(o, eg)}
    rest = werte["gerichtet"]["rest"]
    if not rest or rest["versatz_median_px"] > REST_MEDIAN_MAX or rest["anteil_bis_3px"] < REST_ANTEIL_3PX_MIN:
        nieten.append(f"nicht deckungsgleich (Rest Median {rest.get('versatz_median_px')} px, "
                      f"{rest.get('anteil_bis_3px', 0):.0%} ≤ 3 px)")
    werte["nieten"] = nieten
    return ger, werte


# ================================================================ Sprites

GRUND = (150, 150, 150)     # Unterlage der Sprites (neutrales Grau wie in der Probe)


def sprite_lage(groesse: tuple[int, int], arbeit: tuple[int, int]) -> tuple[int, int, int, int]:
    """Lage des Sprites auf der Arbeitsfläche: (x, y, breite, hoehe), mittig, auf 86 % der Fläche vergrößert."""
    b, h = groesse
    f = min(arbeit[0] * 0.86 / b, arbeit[1] * 0.86 / h)
    nb, nh = round(b * f), round(h * f)
    return (arbeit[0] - nb) // 2, (arbeit[1] - nh) // 2, nb, nh


def sprite_blatt(vorlage: Image.Image, arbeit: tuple[int, int]) -> Image.Image:
    """Vorlage des Umzeichnens: Sprite vergrößert und mittig auf einfarbiger Unterlage."""
    x, y, nb, nh = sprite_lage(vorlage.size, arbeit)
    flaeche = Image.new("RGBA", arbeit, (*GRUND, 255))
    flaeche.alpha_composite(vorlage.convert("RGBA").resize((nb, nh), Image.LANCZOS), (x, y))
    return flaeche.convert("RGB")


def sprite_freistellen(vorlage: Image.Image, blatt: Image.Image) -> tuple[Image.Image, dict]:
    """Umgezeichnetes Blatt zurück auf die Größe der Vorlage bringen und das Alpha der Vorlage übernehmen; die
    Silhouette des Blatts (Abweichung von der Unterlage) gegen das Alpha messen."""
    arbeit = blatt.size
    x, y, nb, nh = sprite_lage(vorlage.size, arbeit)
    vorlage = vorlage.convert("RGBA")
    teil = blatt.convert("RGB").crop((x, y, x + nb, y + nh)).resize(vorlage.size, Image.LANCZOS).convert("RGBA")
    teil.putalpha(vorlage.getchannel("A"))
    alpha = np.zeros(arbeit[::-1], bool)
    alpha[y:y + nh, x:x + nb] = np.asarray(vorlage.getchannel("A").resize((nb, nh), Image.LANCZOS)) > 128
    rgb = np.asarray(blatt.convert("RGB"), np.float32)
    rand = np.concatenate([rgb[:12].reshape(-1, 3), rgb[-12:].reshape(-1, 3)])
    grund = np.median(rand, axis=0)                              # Unterlage, wie das Modell sie wiedergibt
    figur = np.abs(rgb - grund).max(axis=2) > 22
    figur = ndimage.binary_fill_holes(ndimage.binary_opening(figur, iterations=2))
    schnitt, vereinigung = (alpha & figur).sum(), (alpha | figur).sum()
    aussen = ~ndimage.binary_dilation(alpha, iterations=4)
    band = alpha & ~ndimage.binary_erosion(alpha, iterations=6)
    # Kanten im Sprite (Vorlage auf der Unterlage gegen das Blatt, beide in Vorlagengröße): unabhängig davon, ob das
    # Modell die Unterlage behalten hat. Bei Schnee malt es sie oft papierweiß, dann versagt die Silhouette.
    v_rgb = Image.new("RGBA", vorlage.size, (*GRUND, 255))
    v_rgb.alpha_composite(vorlage)
    t_rgb = blatt.convert("RGB").crop((x, y, x + nb, y + nh)).resize(vorlage.size, Image.LANCZOS)
    werte = {
        "kanten": kantenmasse(grau(v_rgb), grau(t_rgb)),
        "stil": stilmasse(Image.fromarray(np.asarray(teil)[..., :3][np.asarray(teil)[..., 3] > 128][None])),
        "silhouette": {
            "unterlage_rgb": [int(v) for v in grund],
            "iou": round(float(schnitt / max(1, vereinigung)), 3),
            "figur_ausserhalb": round(float((aussen & figur).sum() / max(1, alpha.sum())), 4),
            "unterlage_im_randband": round(float((band & ~figur).sum() / max(1, band.sum())), 4),
        },
    }
    s = werte["silhouette"]
    nieten = []
    k3 = werte["kanten"]["wiederkehr_3px"]
    hell_am_rand = s["unterlage_im_randband"] > SCHNEE_RANDBAND
    if s["iou"] < IOU_NIETE and not (hell_am_rand and k3 >= KANTEN_SPRITE_MIN):
        nieten.append(f"Silhouette verändert (IoU {s['iou']:.3f}, Kanten {k3:.2f})")
    elif s["iou"] < IOU_NIETE:
        werte["hinweise_silhouette"] = (f"Silhouette nicht messbar (helle Ränder, Schnee?), Kanten {k3:.2f} ≥ "
                                        f"{KANTEN_SPRITE_MIN} – ansehen")
    werte["nieten"] = nieten
    werte["hinweise"] = ([f"heller Saum? (Unterlage im Randband {s['unterlage_im_randband']:.0%})"]
                         if s["unterlage_im_randband"] > RANDBAND_HINWEIS else [])
    if "hinweise_silhouette" in werte:
        werte["hinweise"].append(werte.pop("hinweise_silhouette"))
    return teil, werte


# ================================================================ Anker der App (nur lesen)

def raumdaten(schluessel: str) -> dict:
    """Anker und Flächen der Variante, deren Daten den Bildschlüssel nennen (packages/app/src/raeume/daten/*.ts,
    einfaches Auslesen per Muster). Errechnete Anker (z. B. im Kontor) findet das Muster nicht."""
    ordner = schluessel.split("/")[0]
    dateien = sorted((APP_RAEUME / "daten").glob("*.ts"), key=lambda d: (d.stem != ordner, d.name))
    for datei in dateien:                      # zuerst die Datei des Raums (hof/… → hof.ts)
        text = datei.read_text()
        bloecke = re.split(r"(?=^export const )", text, flags=re.M)
        for block in bloecke:
            if f"'{schluessel}'" not in block or "anker" not in block:
                continue
            anker = {}
            for t in re.finditer(r"['\"]?([\w-]+)['\"]?:\s*\{\s*x:\s*(\d+),\s*y:\s*(\d+)([^}]*)\}", block):
                rest = dict(re.findall(r"(\w+):\s*([\d.]+)", t.group(4)))
                anker[t.group(1)] = {"x": int(t.group(2)), "y": int(t.group(3)),
                                     **{k: float(v) for k, v in rest.items()}}
            flaechen = {}
            for t in re.finditer(r"([\w-]+):\s*(\[\[[\d,\s\[\]]+\]\])", block):
                flaechen[t.group(1)] = json.loads(t.group(2))
            return {"datei": datei.name, "anker": anker, "flaechen": flaechen}
    return {"datei": None, "anker": {}, "flaechen": {}}


def ankermasse(schluessel: str, vorlage: Image.Image, bild: Image.Image, suche: int = 15) -> dict:
    """Je Anker: Wohin ist der Ausschnitt (120 × 90 px) um den Anker gewandert? Güte unter ~0,4: unsicher."""
    so, se = kantenstaerke(grau(vorlage), 2.0), kantenstaerke(grau(bild), 2.0)
    aus = {}
    for name, a in raumdaten(schluessel)["anker"].items():
        if not (0 <= a["x"] < vorlage.width and 0 <= a["y"] < vorlage.height):
            continue
        dx, dy, g, _ = verschiebung(so, se, a["x"], a["y"], suche=suche)
        aus[name] = {"dx": dx, "dy": dy, "guete": round(g, 2)}
    return aus


def schrift(groesse: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for pfad in ("/usr/share/fonts/TTF/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                 "/usr/share/fonts/noto/NotoSans-Regular.ttf"):
        if Path(pfad).exists():
            return ImageFont.truetype(pfad, groesse)
    return ImageFont.load_default()


def ankerbild(schluessel: str, bild: Image.Image, masse: dict | None) -> Image.Image:
    """Anker (rot, mit gemessenem Versatz und Güte) und Flächen (gelb) der App auf dem Bild."""
    bild = bild.convert("RGB").copy()
    z = ImageDraw.Draw(bild, "RGBA")
    f = schrift(15)
    daten = raumdaten(schluessel)
    for name, punkte in daten["flaechen"].items():
        z.polygon([tuple(p) for p in punkte], outline=(255, 200, 0, 255), fill=(255, 200, 0, 28), width=3)
        z.text((punkte[0][0] + 6, punkte[0][1] + 4), name, fill=(120, 70, 0), font=f, stroke_width=2,
               stroke_fill=(255, 255, 255))
    for name, a in daten["anker"].items():
        x, y = a["x"], a["y"]
        if "h" in a:
            b = a.get("b", a["h"] * 0.5)
            z.rectangle([x - b / 2, y - a["h"], x + b / 2, y], outline=(0, 120, 255, 255), width=2)
        elif "b" in a:
            z.line([x - a["b"] / 2, y, x + a["b"] / 2, y], fill=(0, 120, 255, 255), width=3)
        z.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(255, 40, 40, 255), outline=(255, 255, 255, 255))
        text = name
        if masse and name in masse:
            w = masse[name]
            text += f" ({w['dx']:+d},{w['dy']:+d}; {w['guete']:.2f})"
        z.text((x + 9, y - 9), text, fill=(150, 0, 0), font=f, stroke_width=2, stroke_fill=(255, 255, 255))
    return bild


def main() -> None:
    argumente = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(argumente) < 2:
        raise SystemExit(__doc__)
    vorlage, ergebnis = Image.open(argumente[0]), Image.open(argumente[1])
    if vorlage.mode == "RGBA" and np.asarray(vorlage.getchannel("A")).min() < 255:
        bild, werte = sprite_freistellen(vorlage, ergebnis)
    else:
        bild, werte = richten(vorlage, ergebnis)
    if len(argumente) > 2:
        bild.save(argumente[2], quality=90, method=6)
    print(json.dumps(werte, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
