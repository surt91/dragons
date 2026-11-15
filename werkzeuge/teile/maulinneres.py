"""Kiefergelenk: das Maulinnere je Kopfform vom lokalen Bildserver zeichnen lassen und als zwei Teile ablegen.

Aus dem Projektwurzelverzeichnis (nach kiefer_teilen.py):
    python3 -I werkzeuge/teile/maulinneres.py <kopf> [--seeds 3,4,5] [--frisch]     Kandidaten nach roh/kiefer/
    python3 -I werkzeuge/teile/maulinneres.py <kopf> --liefern                       gewählten Seed (kiefer.json) liefern
    … --zahnlos                                                                   Fassung ohne Zähne (Seed `seed_zahnlos`)

Verfahren (README in diesem Ordner):
1. Den Kopf aus den Stücken (Maske `<kopf>-teilung.png`) mit dem größten Öffnungswinkel zusammensetzen: Kehle,
   um den Drehpunkt gedrehter Unterkiefer, Oberkopf. Den Spalt – den Keil zwischen Maullinie P und ihrer Drehung R(P)
   – dunkel füllen.
2. Nur den Spalt (plus Rand) vom Bildserver neu zeichnen lassen (Qwen-Image 2.1 Turbo, Bearbeitung mit
   `SetLatentNoiseMask`). Ohne Maske verschiebt das Modell den Unterkiefer.
3. Aus dem Ergebnis den Keil schneiden und teilen: `maul-oben` (Rachen, Gaumen, obere Zähne; hängt am Oberkopf) und
   `maul-unten` (Zunge, untere Zähne; hängt am Unterkiefer, dafür in dessen Ruhelage zurückgedreht). Flaches Grau, das
   mit dem Hintergrund zusammenhängt (Luft vor dem Maul), wird durchsichtig.
Zwei Fassungen: mit Zähnen und zahnlos (Zahnfleisch statt Zähnen) für Tiere ohne Zähne.
Ergebnis: packages/darstellung/assets/teile/<kopf>-maul-oben[-zahnlos].png / -maul-unten[-zahnlos].png (Graustufe + Alpha, Maße des Kopfes)
mit Herkunft daneben (.json). Rohbilder und Kandidatenbögen liegen in werkzeuge/teile/roh/kiefer/ (nicht im Repo).
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parent.parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(WURZEL / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402
from kiefer_teilen import ROH, TEILE, Teilung, auftraege  # noqa: E402

GRAU = 205              # Grund der Vorlage wie in teile_umzeichnen.py
SPALT = 40              # Füllung des Spalts in der Vorlage
ERWEITERN = 6           # Pixel, um die die Teile des Maulinneren unter die Lippen reichen
# maul-oben reicht vom geschlossenen Maul bis zu diesem Anteil des Öffnungswinkels, maul-unten ab dem zweiten
# (Überlappung gegen eine Fuge)
TEILUNG = (0.56, 0.44)
PROMPT = ("This is a pen-and-ink drawing of a dragon head in strict side view with its lower jaw hanging wide open. "
          "Draw the inside of the open mouth in exactly the same pen-and-ink technique with the same fine lines: the dark "
          "throat at the back, the ribbed roof of the mouth, a tongue lying along the lower jaw, a row of sharp teeth "
          "standing up along the edge of the lower jaw and a row of teeth hanging down from the upper jaw. "
          "Neutral grayscale only, no colour.")
PROMPT_ZAHNLOS = ("This is a pen-and-ink drawing of a dragon head in strict side view with its lower jaw hanging wide open. "
                  "This dragon has no teeth at all. Draw the inside of the open mouth in exactly the same pen-and-ink "
                  "technique with the same fine lines: the dark throat at the back, the ribbed roof of the mouth, a tongue "
                  "lying along the lower jaw and smooth toothless gums along the edges of both jaws, no teeth anywhere. "
                  "Neutral grayscale only, no colour.")


def drehe(p, m, grad: float) -> tuple[float, float]:
    """Um m drehen; positiver Winkel = im Bild im Uhrzeigersinn (Kiefer öffnet nach unten)."""
    w = math.radians(grad)
    dx, dy = p[0] - m[0], p[1] - m[1]
    return (m[0] + dx * math.cos(w) - dy * math.sin(w), m[1] + dx * math.sin(w) + dy * math.cos(w))


def keil(maul: list, m, von: float, bis: float) -> list[tuple[float, float]]:
    return [drehe(p, m, von) for p in maul] + [drehe(p, m, bis) for p in reversed(maul)]


def maske(groesse: tuple[int, int], vieleck: list, erweitern: int = 0) -> Image.Image:
    m = Image.new("L", groesse, 0)
    d = ImageDraw.Draw(m)
    d.polygon(vieleck, fill=255)
    if erweitern:
        d.line(vieleck + [vieleck[0]], fill=255, width=2 * erweitern, joint="curve")
    return m


def als_bild(stueck: np.ndarray, hoehe: int) -> Image.Image:
    """Stück (Grau, Alpha 0 … 1) als RGBA, unten auf `hoehe` erweitert."""
    g = (stueck[..., 0] * 255).astype(np.uint8)
    a = (stueck[..., 1] * 255).astype(np.uint8)
    b = Image.new("RGBA", (g.shape[1], hoehe), (0, 0, 0, 0))
    b.paste(Image.merge("RGBA", [Image.fromarray(g)] * 3 + [Image.fromarray(a)]), (0, 0))
    return b


def offen(t: Teilung, winkel: float, rand_unten: int) -> Image.Image:
    """Kopf aus den Stücken mit geöffnetem Kiefer (RGBA, unten um `rand_unten` erweitert)."""
    w, h = t.groesse
    bild = Image.new("RGBA", (w, h + rand_unten), (0, 0, 0, 0))
    bild.alpha_composite(als_bild(t.stueck(t.kanal_kehle), h + rand_unten))
    bild.alpha_composite(als_bild(t.stueck(t.kanal_kiefer), h + rand_unten).rotate(-winkel, resample=Image.BICUBIC, center=t.drehpunkt))
    # ohne die Striche unter der Maullinie (Barthaar): sonst zeichnet das Bildmodell sie ins Maul, und der Renderer
    # legt sie ohnehin darüber
    bild.alpha_composite(als_bild(t.stueck(t.kanal_ober & ~t.m_strich_unten), h + rand_unten))
    return bild


def format_fuer(breite: int, hoehe: int, lang: int = 1344) -> tuple[int, int, int, int]:
    """Arbeitsgröße wie in teile_umzeichnen.py: längere Seite `lang`, Vielfache von 16."""
    f = lang / max(breite, hoehe)
    b, h = round(breite * f), round(hoehe * f)
    return -(-b // 16) * 16, -(-h // 16) * 16, b, h


def vorlage(name: str, bild: Image.Image, spalt: list, fuellung: int = SPALT, rand: int = 3 * ERWEITERN) -> tuple[Path, tuple, Path]:
    ab, ah, b, h = format_fuer(*bild.size)
    flach = Image.new("RGB", bild.size, (GRAU,) * 3)
    flach.paste(bild, (0, 0), bild)
    hinten = maske(bild.size, spalt)
    flach.paste((fuellung,) * 3, (0, 0), Image.composite(hinten, Image.new("L", bild.size, 0), Image.eval(bild.getchannel("A"), lambda a: 255 - a)))
    x0, y0 = (ab - b) // 2, (ah - h) // 2
    arbeit = Image.new("RGB", (ab, ah), (GRAU,) * 3)
    arbeit.paste(flach.resize((b, h), Image.LANCZOS), (x0, y0))
    datei = Path(tempfile.gettempdir()) / f"maulinneres-{name}-vorlage.png"
    arbeit.save(datei)
    mk = Image.new("L", (ab, ah), 0)
    mk.paste(maske(bild.size, spalt, rand).resize((b, h), Image.LANCZOS), (x0, y0))
    maske_datei = Path(tempfile.gettempdir()) / f"maulinneres-{name}-maske.png"
    mk.convert("RGB").save(maske_datei)
    return datei, (ab, ah, b, h, x0, y0), maske_datei


def erzeugen(prompt: str, ziel: Path, referenz: Path, maske_datei: Path, ab: int, ah: int, seed: int) -> float:
    """Bearbeitung wie qwen.erzeugen, aber nur unter der Maske neu gerauscht (Inpainting über SetLatentNoiseMask)."""
    namen = [qwen.comfy.bild_hochladen(referenz), qwen.comfy.bild_hochladen(maske_datei)]
    wf = qwen.workflow(prompt, ab, ah, seed, True, namen[:1])
    wf["maske_bild"] = {"class_type": "LoadImage", "inputs": {"image": namen[1]}}
    wf["maske"] = {"class_type": "ImageToMask", "inputs": {"image": ["maske_bild", 0], "channel": "red"}}
    wf["kodiert"] = {"class_type": "VAEEncode", "inputs": {"pixels": ["ref1", 0], "vae": ["vae", 0]}}
    wf["rauschmaske"] = {"class_type": "SetLatentNoiseMask", "inputs": {"samples": ["kodiert", 0], "mask": ["maske", 0]}}
    wf["sampler"]["inputs"]["latent_image"] = ["rauschmaske", 0]
    start = time.time()
    for versuch in range(4):                       # der Bildserver ist geteilt: Zeitüberschreitungen wiederholen
        try:
            bilder = qwen.comfy.ausfuehren(wf)
            if not bilder:
                raise RuntimeError("Kein Bild zurückbekommen")
            ziel.parent.mkdir(parents=True, exist_ok=True)
            ziel.write_bytes(bilder[0])
            return time.time() - start
        except Exception as fehler:  # noqa: BLE001
            print(f"  Versuch {versuch + 1} fehlgeschlagen: {fehler}")
            if versuch == 3:
                raise
            time.sleep(15)
    return 0.0


def zurueck(roh: Path, fmt: tuple, groesse: tuple[int, int]) -> Image.Image:
    ab, ah, b, h, x0, y0 = fmt
    return Image.open(roh).convert("L").resize((ab, ah), Image.LANCZOS).crop((x0, y0, x0 + b, y0 + h)).resize(groesse, Image.LANCZOS)


def argument(name: str, standard: str | None = None) -> str | None:
    return next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == name and i + 1 < len(sys.argv)), standard)


class Auftrag:
    def __init__(self, name: str):
        self.name = name
        self.d = auftraege()[name]
        self.maul_d = self.d["maul"]
        self.winkel = float(self.maul_d["winkel"])
        self.zahnlos = "--zahnlos" in sys.argv
        self.endung = "-zahnlos" if self.zahnlos else ""
        # je Kopf: Zusatz zum Prompt und hellere Füllung des Spalts (lesbareres Maulinneres), siehe kiefer.json
        self.zusatz = self.maul_d.get("prompt_zusatz", "")
        self.fuellung = int(self.maul_d.get("spalt", SPALT))
        # Rand der Inpainting-Maske über den Spalt hinaus: Bei einem breiten Rand malt das Modell Zunge und Zähne auch
        # auf die Lippen, wo der Kiefer sie später verdeckt
        self.rand_maske = int(self.maul_d.get("rand", 3 * ERWEITERN))
        self.prompt = (PROMPT_ZAHNLOS if self.zahnlos else PROMPT) + (f" {self.zusatz}" if self.zusatz else "")
        self.t = Teilung(name, self.d)
        self.rand = 200
        self.bild = offen(self.t, self.winkel, self.rand)
        self.spalt = keil(self.t.maul, self.t.drehpunkt, 0, self.winkel)
        self.referenz, self.fmt, self.maske_datei = vorlage(name, self.bild, self.spalt, self.fuellung, self.rand_maske)

    def roh(self, seed: int) -> Path:
        # Rohbilder mit Zusatz, anderer Füllung oder anderem Rand tragen deren Kennung samt Keil im Namen (sonst gälte
        # ein altes Rohbild); ohne solche Angaben bleibt der alte Name, dann nach geändertem Keil mit --frisch erzeugen
        art = f"{self.zusatz}|{self.fuellung}|{self.rand_maske}"
        keil_ = json.loads((TEILE / f"{self.name}-teilung.json").read_text())["keil"]
        kennung = f"-{hashlib.sha256(f'{art}|{keil_}'.encode()).hexdigest()[:6]}" if art != f"|{SPALT}|{3 * ERWEITERN}" else ""
        return ROH / f"{self.name}-maul{self.endung}-s{seed}{kennung}.png"

    def kandidaten(self, seeds: list[int]) -> None:
        bilder = [("Vorlage", zurueck(self.referenz, self.fmt, self.bild.size))]
        for seed in seeds:
            ziel = self.roh(seed)
            if not ziel.exists() or "--frisch" in sys.argv:
                dauer = erzeugen(self.prompt, ziel, self.referenz, self.maske_datei, self.fmt[0], self.fmt[1], seed)
                print(f"{self.name} Seed {seed}: {dauer:.1f} s")
            bilder.append((f"Seed {seed}", zurueck(ziel, self.fmt, self.bild.size)))
        # Bogen: Ausschnitt um das Maul
        xs, ys = [p[0] for p in self.spalt], [p[1] for p in self.spalt]
        box = (max(0, int(min(xs)) - 60), max(0, int(min(ys)) - 60), min(self.bild.width, int(max(xs)) + 60), min(self.bild.height, int(max(ys)) + 60))
        w, h = box[2] - box[0], box[3] - box[1]
        bogen = Image.new("RGB", (w * len(bilder), h + 24), (240, 236, 228))
        d = ImageDraw.Draw(bogen)
        for i, (titel, b) in enumerate(bilder):
            bogen.paste(b.crop(box).convert("RGB"), (i * w, 24))
            d.text((i * w + 8, 6), titel, fill=(40, 30, 20))
        bogen.save(ROH / f"{self.name}-maul{self.endung}-kandidaten.png")
        print(f"Kandidaten: {(ROH / f'{self.name}-maul{self.endung}-kandidaten.png').relative_to(WURZEL)}")

    def liefern(self) -> None:
        seed = int(self.maul_d["seed_zahnlos" if self.zahnlos else "seed"])
        grau = zurueck(self.roh(seed), self.fmt, self.bild.size)
        g = np.asarray(grau, np.float64)
        im_keil = np.asarray(maske(self.bild.size, self.spalt)) > 0
        # Luft: flaches Grau, das mit dem Hintergrund des ganzen Bildes zusammenhängt, wird durchsichtig
        # (glatt: ohne Schraffur – helle Lichter auf der Zunge liegen oft nahe am Grundgrau)
        streuung = np.sqrt(np.maximum(ndimage.uniform_filter(g * g, 7) - ndimage.uniform_filter(g, 7) ** 2, 0))
        flach = (np.abs(ndimage.median_filter(g, 5) - GRAU) < 9) & (streuung < 6)
        teile_, _ = ndimage.label(flach)
        luft = ndimage.binary_opening(teile_ == teile_[-1, -1], iterations=2)
        luft_weich = np.asarray(Image.fromarray((luft * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0)), np.float64) / 255
        # Helligkeit wie die Teile: Papier → 245, Tinte → 10 (Perzentile im Keil, ohne Luft)
        lo, hi = np.percentile(g[im_keil & ~luft], [1, 99.5])
        grau = Image.fromarray((np.clip((g - lo) / max(1.0, hi - lo), 0, 1) * 235 + 10).astype(np.uint8))
        w, h = self.t.groesse
        m = self.t.drehpunkt
        herkunft = {
            "kopf": self.name, "winkel": self.winkel, "werkzeug": "werkzeuge/teile/maulinneres.py", "auftrag": "werkzeuge/teile/kiefer.json",
            "aufruf": f"python3 -I werkzeuge/teile/maulinneres.py {self.name}{' --zahnlos' if self.zahnlos else ''} --seeds {seed} && … --liefern",
            "modell": qwen.MODELL_TURBO, "seed": seed, "prompt": self.prompt, "arbeitsgroesse": list(self.fmt[:2]),
            "vorlage": f"Kopf aus <kopf>-teilung.png mit {self.winkel:g}° geöffnetem Kiefer, Spalt mit Grau {self.fuellung} gefüllt, Grund {GRAU}; "
                       "Inpainting nur im Spalt (SetLatentNoiseMask)",
            "erweitert": ERWEITERN, "rand_maske": self.rand_maske,
            # Kennung des Keils (wie in <kopf>-teilung.json); kiefer_teilen.py meldet veraltete Bilder
            "keil": json.loads((TEILE / f"{self.name}-teilung.json").read_text())["keil"],
        }
        oben_bis, unten_ab = TEILUNG[0] * self.winkel, TEILUNG[1] * self.winkel
        for teil, (von, bis), zurueckdrehen in (("maul-oben", (0, oben_bis), 0.0), ("maul-unten", (unten_ab, self.winkel), self.winkel)):
            mk = np.asarray(maske(self.bild.size, keil(self.t.maul, m, von, bis), ERWEITERN)) & np.asarray(maske(self.bild.size, self.spalt, ERWEITERN))
            mk = Image.fromarray((mk * (1 - luft_weich)).astype(np.uint8))
            # Grau nur um das Teil herum behalten (12 Pixel, gegen dunkle Säume beim Filtern), sonst wird die Datei groß
            nah = np.asarray(mk.filter(ImageFilter.MaxFilter(2 * 12 + 1))) > 0
            stueck = Image.merge("LA", [Image.fromarray(np.where(nah, np.asarray(grau), 0).astype(np.uint8)), mk])
            if zurueckdrehen:
                stueck = stueck.convert("RGBA").rotate(zurueckdrehen, resample=Image.BICUBIC, center=m).convert("LA")
            stueck = stueck.crop((0, 0, w, h))   # gleiche Maße wie der Kopf, Ruhelage
            stueck.save(TEILE / f"{self.name}-{teil}{self.endung}.png", optimize=True)
            (TEILE / f"{self.name}-{teil}{self.endung}.json").write_text(json.dumps(
                {"teil": f"{self.name}-{teil}{self.endung}", **herkunft, "keil_grad": [round(von, 2), round(bis, 2)],
                 "haengt_an": "unterkiefer" if zurueckdrehen else "oberkopf"}, ensure_ascii=False, indent=1) + "\n")
        print(f"geliefert: {self.name}-maul-oben{self.endung}.png, {self.name}-maul-unten{self.endung}.png (Seed {seed})")


def main() -> None:
    namen = [a for a in sys.argv[1:] if not a.startswith("--") and a in auftraege()]
    if not namen:
        sys.exit(__doc__)
    for name in namen:
        a = Auftrag(name)
        if "--liefern" in sys.argv:
            a.liefern()
        else:
            a.kandidaten([int(s) for s in (argument("--seeds", "3,4,5") or "").split(",")])


if __name__ == "__main__":
    main()
