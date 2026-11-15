"""Kiefergelenk: gemalte Köpfe entlang der Maullinie in Oberkopf, Unterkiefer und Kehle teilen.

Aus dem Projektwurzelverzeichnis:
    python3 -I werkzeuge/teile/kiefer_teilen.py [kopf ...] [--zeigen]

Aufträge (Wegpunkte, Drehpunkt) stehen in werkzeuge/teile/kiefer.json. Zwischen zwei Wegpunkten sucht das Skript den
dunkelsten Weg durch die Zeichnung (Dijkstra, Kosten = Helligkeit²): Der Schnitt läuft mitten durch den Tuschestrich,
Ober- und Unterlippe behalten je eine halbe Linie. Verfahren und Fallen: werkzeuge/teile/README.md.

Ergebnis je Kopf in packages/darstellung/assets/teile/:
- `<kopf>-teilung.png`: drei binäre Masken als Farbkanäle (R Oberkopf, G Unterkiefer, B Kehle), gleiche Maße wie der
  Kopf. Der Renderer schneidet damit die Stücke aus dem Kopfbild (und aus dem Kopf mit geschlossenem Auge) –
  so bleibt die Malerei eine Datei und die Stücke sind in Ruhe genau das Original.
- `<kopf>-kiefer.png` (nur bei `striche`): der Unterkiefer, in dem die Striche wegretuschiert sind (Haut um `ersatz`
  versetzt kopiert); der Renderer schneidet den Unterkiefer dann aus diesem Bild.
- `<kopf>-teilung.json`: Herkunft, Prüfung in Ruhe, Kieferdaten und die Kennung des Keils (`keil`), für den das
  Maulinnere gelten muss; weicht sie von der in `<kopf>-maul-*.json` ab, meldet das Skript es.
Drehpunkt, Maullinie, Hinterkante und Umriss des Unterkiefers (normierte Bildkoordinaten) sowie der größte
Öffnungswinkel stehen danach für alle Köpfe in packages/darstellung/src/teile/kiefer.generiert.ts.
`--zeigen` legt eine Überlagerung der Linien nach werkzeuge/teile/roh/kiefer/ (nicht im Repo).
"""

from __future__ import annotations

import hashlib
import heapq
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parent.parent
sys.path.insert(0, str(HIER))
from teile_aufbereiten import kontur  # noqa: E402

TEILE = WURZEL / "packages" / "darstellung" / "assets" / "teile"
TS_ZIEL = WURZEL / "packages" / "darstellung" / "src" / "teile" / "kiefer.generiert.ts"
AUFTRAEGE = HIER / "kiefer.json"
ROH = HIER / "roh" / "kiefer"
# Überlapp der hinteren Stücke unter die vorderen (Pixel): an Hinterkante und Kehle, an der Maullinie nur wenig (mehr
# zeigt sich beim Öffnen als Streifen Oberlippe auf der Unterlippe)
UEBERLAPP = 6
UEBERLAPP_MAUL = 2
# Überlapp nur unter (fast) deckenden Pixeln: Die Teile im Papierstil haben innen meist Alpha 254, nicht 255
VOLL = 250

Punkt = tuple[int, int]


def auftraege() -> dict[str, dict]:
    return {k: v for k, v in json.loads(AUFTRAEGE.read_text()).items() if not k.startswith("_")}


def dunkelweg(grau: np.ndarray, alpha: np.ndarray, a: Punkt, b: Punkt, rand: int = 12) -> list[Punkt]:
    """Dunkelster 8-verbundener Weg von a nach b im Rechteck um beide (plus Rand)."""
    h, w = grau.shape
    x0, x1 = max(0, min(a[0], b[0]) - rand), min(w - 1, max(a[0], b[0]) + rand)
    y0, y1 = max(0, min(a[1], b[1]) - rand), min(h - 1, max(a[1], b[1]) + rand)
    hell = grau[y0:y1 + 1, x0:x1 + 1] / 255.0
    # Durchsichtiges kostet wie Papier: am Umriss darf der Weg hinaus, sucht aber die Tinte
    kosten = np.where(alpha[y0:y1 + 1, x0:x1 + 1] > 0.5, hell, 1.0) ** 2 + 0.01
    H, W = kosten.shape
    dist = np.full((H, W), np.inf)
    vor = np.full((H, W, 2), -1, np.int32)
    s, z = (a[1] - y0, a[0] - x0), (b[1] - y0, b[0] - x0)
    dist[s] = 0.0
    offen = [(0.0, s)]
    schritte = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    while offen:
        d, (y, x) = heapq.heappop(offen)
        if (y, x) == z:
            break
        if d > dist[y, x]:
            continue
        for dy, dx in schritte:
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W:
                nd = d + kosten[ny, nx] * (1.4142 if dy and dx else 1.0)
                if nd < dist[ny, nx]:
                    dist[ny, nx] = nd
                    vor[ny, nx] = (y, x)
                    heapq.heappush(offen, (nd, (ny, nx)))
    weg = [z]
    while weg[-1] != s:
        y, x = vor[weg[-1]]
        if y < 0:
            raise RuntimeError(f"kein Weg von {a} nach {b}")
        weg.append((int(y), int(x)))
    return [(x + x0, y + y0) for y, x in reversed(weg)]


def linie(grau: np.ndarray, alpha: np.ndarray, punkte: list) -> list[Punkt]:
    weg: list[Punkt] = []
    for a, b in zip(punkte, punkte[1:]):
        stueck = dunkelweg(grau, alpha, tuple(a), tuple(b))
        weg.extend(stueck if not weg else stueck[1:])
    return weg


def gerade(punkte: list) -> list[Punkt]:
    """Gerade Strecken zwischen den Wegpunkten, Pixel für Pixel."""
    weg: list[Punkt] = []
    for a, b in zip(punkte, punkte[1:]):
        n = max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1)
        stueck = [(round(a[0] + (b[0] - a[0]) * i / n), round(a[1] + (b[1] - a[1]) * i / n)) for i in range(n + 1)]
        weg.extend(stueck if not weg else stueck[1:])
    return weg


def maske(groesse: tuple[int, int], vieleck: list, breite: int = 0) -> np.ndarray:
    m = Image.new("L", groesse, 0)
    d = ImageDraw.Draw(m)
    d.polygon([tuple(p) for p in vieleck], fill=255, outline=255)
    if breite:
        d.line([tuple(p) for p in vieleck] + [tuple(vieleck[0])], fill=255, width=2 * breite, joint="curve")
    return np.asarray(m) > 0


def wachsen(m: np.ndarray, n: int) -> np.ndarray:
    if n <= 0:
        return m
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * n + 1))) > 0


def ueber(oben: np.ndarray, unten: np.ndarray) -> np.ndarray:
    """Quelle-über-Ziel für Grau + Alpha (float, 0 … 1), nicht vormultipliziert."""
    go, ao = oben[..., 0], oben[..., 1]
    gu, au = unten[..., 0], unten[..., 1]
    a = ao + au * (1 - ao)
    g = np.where(a > 0, (go * ao + gu * au * (1 - ao)) / np.maximum(a, 1e-9), 0)
    return np.stack([g, a], -1)


def kopf_laden(name: str, zu: bool = False) -> tuple[np.ndarray, np.ndarray]:
    """Grau und Alpha (float, 0 … 255) des gemalten Kopfes bzw. des Kopfes mit geschlossenem Auge."""
    bild = Image.open(TEILE / f"{name}{'-zu' if zu else ''}.png").convert("LA")
    return np.asarray(bild.getchannel("L"), np.float64), np.asarray(bild.getchannel("A"), np.float64)


class Teilung:
    """Linien und Masken eines Kopfes (Pixel, y nach unten)."""

    def __init__(self, name: str, d: dict):
        self.name, self.d = name, d
        self.grau, self.alpha = kopf_laden(name)
        h, w = self.grau.shape
        self.groesse = (w, h)
        a01 = self.alpha / 255
        # Linien folgen dem Tuschestrich; mit `<linie>_gerade` laufen sie gerade von Wegpunkt zu Wegpunkt (etwa unter
        # dem Umriss durch den durchsichtigen Grund, damit die Umrisslinie ganz beim Kiefer bleibt)
        weg = lambda k: gerade(d[k]) if d.get(f"{k}_gerade") else linie(self.grau, a01, d[k])  # noqa: E731
        self.maul, self.kiefer, self.hinten = weg("maullinie"), weg("kieferlinie"), weg("hinterkante")
        self.drehpunkt = tuple(d["drehpunkt"])

        # Unterkiefer: Maullinie vor bis über den Bildrand, am Umriss hinab, Kieferunterkante zurück, Hinterkante hinauf
        spitze, ende = self.maul[-1], self.kiefer[-1]
        unten = max(ende[1] + 30, spitze[1] + 60)
        ecken = self.maul + [(w + 2, spitze[1]), (w + 2, unten), (ende[0] + 20, unten)] + self.kiefer[::-1] + self.hinten[::-1]
        m_kiefer = maske(self.groesse, ecken)
        # Kehle: unter der Kieferunterkante, vor der Senkrechten unter dem Hinterende des Kiefers
        kehle_ecken = self.kiefer + [(ende[0] + 20, unten), (w + 2, unten), (w + 2, h + 2), (self.kiefer[0][0], h + 2)]
        m_kehle = maske(self.groesse, kehle_ecken) & ~m_kiefer
        # Striche, die über den Kiefer hängen (Barthaare): gehören ganz zum Oberkopf und bleiben beim Öffnen stehen.
        # Der Unterkiefer bekommt ein eigenes Bild, in dem sie wegretuschiert sind (Haut aus `ersatz` Pixeln daneben):
        # Sonst zeigte er beim Öffnen eine zweite Kopie des Strichs.
        m_strich = np.zeros_like(m_kiefer)
        self.flicken: list[tuple[np.ndarray, tuple[int, int]]] = []
        for s in d.get("striche", []):
            m = wachsen(self._weg(s), s.get("breite", 3)) & (self.alpha > 0)
            m_strich |= m
            self.flicken.append((m & m_kiefer, tuple(s["ersatz"])))
        # unter dem Strich: die Teile, aus denen er beim Öffnen herausgenommen ist (Vorlage des Maulinneren ohne ihn)
        self.m_strich_unten = m_strich & (m_kiefer | m_kehle)
        # Am halbdurchsichtigen Rand des Kiefers gehören die Striche nur zum Oberkopf: Zwei halbdurchsichtige Schichten
        # übereinander ergäben in Ruhe nicht das Original
        self.m_kiefer, self.m_kehle = m_kiefer & ~(m_strich & (self.alpha < VOLL)), m_kehle & ~m_strich
        self.m_ober = ~(self.m_kiefer | self.m_kehle) | m_strich
        self.kiefer_grau, self.kiefer_alpha = self._kiefer_retusche()

        # Hintere Stücke reichen unter die vorderen (nur unter fast deckenden Pixeln: in Ruhe ändert das kaum etwas)
        voll = self.alpha >= VOLL
        unter_gelenk = np.arange(h)[:, None] > self.drehpunkt[1]
        rand = np.where(unter_gelenk, wachsen(self.m_kiefer, UEBERLAPP), wachsen(self.m_kiefer, UEBERLAPP_MAUL))
        # (nicht unter Striche: Sonst nähme der Kiefer deckende Stücke des Barthaars unter seinem Rand mit)
        self.kanal_kiefer = self.m_kiefer | (rand & self.m_ober & voll & ~m_strich)
        # Die Kehle reicht nur dort unter den Kiefer, wo sie selbst deckt: Liegt unter dem Kiefer nur Grund, bliebe der
        # Überlapp beim Öffnen als Streifen in der Luft stehen
        self.kanal_kehle = self.m_kehle | (wachsen(self.m_kehle & voll, UEBERLAPP) & ~self.m_kehle & voll)
        self.kanal_ober = self.m_ober

    def _weg(self, s: dict) -> np.ndarray:
        m = Image.new("L", self.groesse, 0)
        weg = gerade(s["wegpunkte"]) if s.get("gerade") else linie(self.grau, self.alpha / 255, s["wegpunkte"])
        ImageDraw.Draw(m).line(weg, fill=255, width=1)
        return np.asarray(m) > 0

    def _kiefer_retusche(self) -> tuple[np.ndarray, np.ndarray]:
        """Grau und Alpha des Unterkiefers; unter den Strichen Haut, um `ersatz` (dx, dy) Pixel versetzt kopiert."""
        grau, alpha = self.grau.copy(), self.alpha.copy()
        h, w = grau.shape
        for m, (dx, dy) in self.flicken:
            ys, xs = np.nonzero(m)
            # in Versatzrichtung von hinten nach vorn: Liegt die Quelle selbst unter dem Strich (wo er flach verläuft),
            # ist sie dann schon gefüllt
            reihe = np.argsort(-(xs * dx + ys * dy), kind="stable")
            ys, xs = ys[reihe], xs[reihe]
            qy, qx = np.clip(ys + dy, 0, h - 1), np.clip(xs + dx, 0, w - 1)
            schritt = max(1, abs(dx) + abs(dy))
            schluessel = -(xs * dx + ys * dy) // schritt
            for k in np.unique(schluessel):
                i = schluessel == k
                grau[ys[i], xs[i]], alpha[ys[i], xs[i]] = grau[qy[i], qx[i]], alpha[qy[i], qx[i]]
        return grau, alpha

    def kiefer_bild(self) -> Image.Image | None:
        """Eigenes Bild des Unterkiefers ohne die Striche (nur, wenn Striche über ihm liegen); Grund nur knapp um ihn."""
        if not self.flicken:
            return None
        nah = wachsen(self.kanal_kiefer, 4)
        return Image.merge("LA", [Image.fromarray(np.where(nah, self.kiefer_grau, 0).astype(np.uint8)),
                                  Image.fromarray(np.where(nah, self.kiefer_alpha, 0).astype(np.uint8))])

    def teilung_bild(self) -> Image.Image:
        k = np.stack([self.kanal_ober, self.kanal_kiefer, self.kanal_kehle], -1).astype(np.uint8) * 255
        return Image.fromarray(k, "RGB")

    def stueck(self, kanal: np.ndarray, zu: bool = False) -> np.ndarray:
        """Stück (Grau, Alpha 0 … 1) wie der Renderer es aus Kopf (Unterkiefer: aus seinem eigenen Bild) und Maske schneidet."""
        if kanal is self.kanal_kiefer:
            grau, alpha = self.kiefer_grau, self.kiefer_alpha
        else:
            grau, alpha = kopf_laden(self.name, zu) if zu else (self.grau, self.alpha)
        return np.stack([grau / 255, np.where(kanal, alpha, 0) / 255], -1)

    def pruefen(self, zu: bool = False) -> dict:
        """Stücke in Zeichenfolge (Kehle, Unterkiefer, Oberkopf) übereinander gegen das Original (8-Bit-Stufen)."""
        zusammen = ueber(self.stueck(self.kanal_ober, zu), ueber(self.stueck(self.kanal_kiefer), self.stueck(self.kanal_kehle, zu)))
        grau, alpha = kopf_laden(self.name, zu) if zu else (self.grau, self.alpha)
        dg = np.abs(zusammen[..., 0] * zusammen[..., 1] - grau / 255 * alpha / 255) * 255
        da = np.abs(zusammen[..., 1] - alpha / 255) * 255
        return {"grau_max": round(float(dg.max()), 3), "alpha_max": round(float(da.max()), 3),
                "pixel_abweichend": int(((dg > 0.5) | (da > 0.5)).sum())}

    def uv(self, p) -> list[float]:
        return [round(p[0] / self.groesse[0], 4), round(p[1] / self.groesse[1], 4)]

    def duenn(self, weg: list, schritt: int = 6) -> list[list[float]]:
        return [self.uv(p) for p in weg[::schritt]] + ([self.uv(weg[-1])] if (len(weg) - 1) % schritt else [])

    def kiefer_kontur(self) -> list[list[float]]:
        rgba = np.zeros((self.groesse[1], self.groesse[0], 4), np.float32)
        rgba[..., 3] = np.where(self.m_kiefer, self.alpha, 0)
        return kontur(rgba, 24)

    def zeigen(self) -> None:
        ROH.mkdir(parents=True, exist_ok=True)
        bild = Image.open(TEILE / f"{self.name}.png").convert("LA")
        w, h = self.groesse
        grund = Image.new("RGB", (w, h), (235, 240, 235))
        grund.paste(bild.convert("RGBA"), mask=bild.getchannel("A"))
        farbe = np.zeros((h, w, 3), np.uint8)
        farbe[self.m_kiefer] = (230, 120, 60)
        farbe[self.m_kehle] = (60, 140, 230)
        bunt = Image.blend(grund, Image.fromarray(farbe), 0.25)
        bunt = Image.fromarray(np.where(self.m_ober[..., None], np.asarray(grund), np.asarray(bunt)))
        zd = ImageDraw.Draw(bunt)
        for weg, f in ((self.maul, (220, 0, 0)), (self.kiefer, (0, 90, 220)), (self.hinten, (0, 160, 0))):
            zd.line(weg, fill=f, width=2)
        for p in self.d["maullinie"] + self.d["kieferlinie"] + self.d["hinterkante"]:
            zd.ellipse([p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3], outline=(0, 0, 0))
        px, py = self.drehpunkt
        zd.ellipse([px - 6, py - 6, px + 6, py + 6], outline=(200, 0, 200), width=3)
        bunt.save(ROH / f"{self.name}-linien.png")


def ts_ausgabe(daten: dict) -> str:
    def fmt(x) -> str:
        if isinstance(x, dict):
            return "{ " + ", ".join(f"{json.dumps(k)}: {fmt(v)}" for k, v in x.items()) + " }"
        if isinstance(x, list):
            return "[" + ", ".join(fmt(v) for v in x) + "]"
        return json.dumps(x)

    zeilen = [f"  {json.dumps(k)}: {fmt(v)}," for k, v in daten.items()]
    return ("// Erzeugt von werkzeuge/teile/kiefer_teilen.py aus werkzeuge/teile/kiefer.json – nicht von Hand bearbeiten.\n"
            "// Kiefergelenk je Kopfform (normierte Bildkoordinaten des Kopfes, v nach unten), größter Öffnungswinkel in Grad,\n"
            "// Falte an der Hinterkante beim Öffnen (wo kein gemalter Wangenpanzer die Naht deckt), eigenes Bild des\n"
            "// Unterkiefers (`<kopf>-kiefer.png`, ohne Barthaar).\n\n"
            "export const KIEFER_DATEN = {\n" + "\n".join(zeilen) + "\n} as const;\n")


def json_text(daten: dict) -> str:
    """JSON mit Einrückung, Punktlisten aber je in einer Zeile."""
    text = json.dumps(daten, ensure_ascii=False, indent=1)
    text = re.sub(r"\[\s*(-?[\d.]+),\s*(-?[\d.]+)\s*\]", r"[\1, \2]", text)
    return re.sub(r"\[\s*((?:\[-?[\d.]+, -?[\d.]+\],?\s*)+)\]", lambda m: "[" + re.sub(r"\s+", " ", m.group(1)).strip() + "]", text) + "\n"


def pruefsumme(kiefer: dict) -> str:
    """Kennung von Maullinie, Drehpunkt und Winkel: Das Maulinnere gilt nur für genau diesen Keil."""
    roh = json.dumps([kiefer["maullinie"], kiefer["drehpunkt"], kiefer["winkel"]])
    return hashlib.sha256(roh.encode()).hexdigest()[:12]


def maul_veraltet(name: str, kiefer: dict) -> list[str]:
    """Bilder des Maulinneren, die für einen anderen Keil gezeichnet wurden (nach geänderten Wegpunkten)."""
    alt = []
    for datei in sorted(TEILE.glob(f"{name}-maul-*.json")):
        if json.loads(datei.read_text()).get("keil") != pruefsumme(kiefer):
            alt.append(datei.name)
    return alt


def main() -> None:
    alle = auftraege()
    namen = [a for a in sys.argv[1:] if not a.startswith("--")] or list(alle)
    zeigen = "--zeigen" in sys.argv
    for name in namen:
        d = alle[name]
        t = Teilung(name, d)
        t.teilung_bild().save(TEILE / f"{name}-teilung.png", optimize=True)
        pruefung = {"offen": t.pruefen(), "zu": t.pruefen(zu=True)}
        a = t.alpha > 0
        kiefer = {
            "drehpunkt": t.uv(t.drehpunkt), "maullinie": t.duenn(t.maul), "hinterkante": t.duenn(t.hinten, 4),
            "kiefer": t.kiefer_kontur(), "winkel": d["maul"]["winkel"], "falte": d.get("falte", True),
            "eigenesBild": bool(t.flicken),
        }
        bild = t.kiefer_bild()
        if bild:
            bild.save(TEILE / f"{name}-kiefer.png", optimize=True)
            (TEILE / f"{name}-kiefer.json").write_text(json_text({
                "teil": f"{name}-kiefer", "vorlage": f"packages/darstellung/assets/teile/{name}.png",
                "werkzeug": "werkzeuge/teile/kiefer_teilen.py", "auftrag": "werkzeuge/teile/kiefer.json",
                "zweck": "Unterkiefer ohne die Striche über ihm (Barthaar), Haut aus `ersatz` daneben kopiert; nur um den Kiefer",
                "striche": [{"ersatz": s["ersatz"]} for s in d["striche"]],
            }))
        meta = {
            "teil": f"{name}-teilung", "vorlage": f"packages/darstellung/assets/teile/{name}.png",
            "werkzeug": "werkzeuge/teile/kiefer_teilen.py", "auftrag": "werkzeuge/teile/kiefer.json",
            "kanaele": {"R": "Oberkopf", "G": "Unterkiefer", "B": "Kehle"},
            "ueberlapp": UEBERLAPP, "ueberlapp_maul": UEBERLAPP_MAUL, "pruefung_ruhe": pruefung,
            "anteile": {k: round(float((m & a).sum() / a.sum()), 3) for k, m in (("oberkopf", t.m_ober), ("unterkiefer", t.m_kiefer), ("kehle", t.m_kehle))},
            "keil": pruefsumme(kiefer), "kiefer": kiefer,
        }
        (TEILE / f"{name}-teilung.json").write_text(json_text(meta))
        if zeigen:
            t.zeigen()
        print(name, json.dumps(pruefung), meta["anteile"])
        if alt := maul_veraltet(name, kiefer):
            print(f"  ACHTUNG: Maulinneres für einen anderen Keil gezeichnet, neu erzeugen (maulinneres.py): {', '.join(alt)}")
    # Kieferdaten aller Köpfe aus ihren Teilungen, Reihenfolge wie in den Aufträgen
    daten = {k: json.loads((TEILE / f"{k}-teilung.json").read_text())["kiefer"] for k in alle if (TEILE / f"{k}-teilung.json").exists()}
    TS_ZIEL.write_text(ts_ausgabe(daten))
    print(f"→ {TS_ZIEL.relative_to(WURZEL)}")


if __name__ == "__main__":
    main()
