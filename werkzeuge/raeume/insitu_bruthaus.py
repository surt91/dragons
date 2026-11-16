"""In-situ-Aufträge für Bruthaus und Stadt (Arbeitspaket 5): ergänzt `insitu.AUFTRAEGE` und ruft dessen Befehle.

Die Aufträge stehen hier statt in insitu.py, damit zwei Sitzungen gleichzeitig Aufträge pflegen können, ohne sich in
derselben Tabelle zu überschreiben. Verfahren, Ordner und Befehle wie in insitu.py (Abschnitt „In situ auf den
Bildern der App“):

    python3 -I werkzeuge/raeume/insitu_bruthaus.py app-liste
    python3 -I werkzeuge/raeume/insitu_bruthaus.py app-erzeugen <auftrag|muster*> … [--seeds=3,4,5] [--neu]
    python3 -I werkzeuge/raeume/insitu_bruthaus.py app-ausschneiden <auftrag|muster*> …
    python3 -I werkzeuge/raeume/insitu_bruthaus.py app-liefern <schlüssel>=<auftrag>:<stem> … [--licht=papier]
    python3 -I werkzeuge/raeume/insitu_bruthaus.py app-teilen <auftrag>:<stem> --ab=<zeile>

Maße (Drachenmaß des Bruthauses, layout.BRUTHAUS_PANORAMA; Bühnenpixel je Meter ≈ 98 an der Rückwand, ≈ 136 bei den
Nestern): Nest 150 × 138 px (≈ 1,1 m breit), Thermometer 200 px hoch (≈ 1,8 m, an der Wand lesbar), Schierlampe 80 px
(≈ 0,7 m), Flammen bis 240 px über der Glut.
"""

from __future__ import annotations

import sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))

_BRUT = {
    1: "a simple wooden hatching shed with rough vertical plank walls and a floor covered with pale straw",
    2: "a hatching house with pale brick walls between oak posts and a floor covered with pale straw",
    3: "a hatching vault of pale dressed stone with arched niches and a floor covered with pale straw",
}
_NEST = ("a large, low, round dragon nest seen from slightly above, lying on the straw floor: a thick woven ring of "
         "twigs, straw and dry grass with a deep, soft hollow in the middle lined with fine straw. The hollow is "
         "empty: no egg, nothing inside.")
_KEIN_TEXT = " It carries no letters, numbers, symbols or writing of any kind."


def _nest(stufe: int, x: int, y: int) -> dict:
    return {"hg": f"bruthaus/bruthaus-{stufe}", "rahmen": (x - 75, y - 138, x + 75, y), "zoom": 2,
            "raum": _BRUT[stufe], "was": "an empty dragon nest", "kurz": "nest", "desc": _NEST}


AUFTRAEGE_BRUTHAUS: dict[str, dict] = {
    # Nester: je Stufe eins an einem Anker der hinteren Reihe (die App setzt es an alle Anker der Stufe)
    "bruthaus-nest-1": _nest(1, 760, 800),
    "bruthaus-nest-2": _nest(2, 720, 790),
    "bruthaus-nest-3": _nest(3, 640, 790),
    # Thermometer an der Ziegelwand (Stufe 2, Anker x 1160, Fuß y 505, h 200); gefüllt als Bearbeitung
    "bruthaus-thermometer-leer": {
        "hg": "bruthaus/bruthaus-2", "rahmen": (1136, 305, 1184, 505), "zoom": 3, "raum": _BRUT[2],
        "was": "a tall wall thermometer", "kurz": "thermometer",
        "desc": ("a tall, slim wall thermometer hanging on the wall: a narrow dark oak board with a rounded top and a "
                 "brass frame, on it a long thin glass tube with a round red bulb at the bottom. The tube above the "
                 "bulb is empty and clear, a fine ladder of short tick marks beside it." + _KEIN_TEXT)},
    "bruthaus-thermometer-voll": {"basis": "bruthaus-thermometer-leer", "was": "wall thermometer",
                                  "wie": "the thin glass tube is now completely filled with red liquid from the bulb up "
                                         "to the very top of the tube."},
    # Flammen im runden, gemauerten Feuerbecken (Stufe 1, Anker feuer x 807, Fuß y 537)
    **{f"bruthaus-flammen-{s}": {
        "hg": "bruthaus/bruthaus-1", "rahmen": (712, 537 - h, 902, 537), "zoom": 2, "raum": _BRUT[1],
        "was": f"{w} fire", "kurz": "flames", **({"massstab_min": 0.5} if s == "schwach" else {}),
        "desc": (f"{w} fire burning on the glowing coals in the round stone fire basin: {d} The flames rise from the "
                 "coals and stand freely in the air; no smoke, no sparks flying far.")}
       for s, h, w, d in (
           ("schwach", 110, "a small, low", "a few small, calm tongues of orange and yellow flame."),
           ("mittel", 170, "a lively", "a bunch of flickering orange and yellow flames of medium height."),
           ("stark", 240, "a big, roaring", "tall, bright flames in yellow, orange and red, licking upwards."))},
    # Schierlampe auf dem Wandbord (Stufe 1, Anker x 330, Fuß y 416, h 80)
    "bruthaus-schierlampe": {
        "hg": "bruthaus/bruthaus-1", "rahmen": (302, 336, 358, 416), "zoom": 4, "raum": _BRUT[1],
        "was": "an egg candling lamp", "kurz": "candling lamp",
        "desc": ("an egg candling lamp standing on the wooden wall shelf: a small brass oil lamp with a glass chimney "
                 "inside a short brass cylinder with a round opening on top, on a small wooden base; its warm light "
                 "glows softly." + _KEIN_TEXT)},
}


# Stadt: Aushänge am Anschlagbrett (Anker plakat-1: x 1614, Fuß y 604, h 104; plakat-2: x 1685, Fuß y 598). Die Schrift
# setzt die App auf die leere Fläche (stadt.ts, AUSHANG.flaeche – nach dem Liefern nachmessen).
_STADT = ("a market square of a small medieval town: an empty wooden notice board on two posts standing on the "
          "cobblestones, half-timbered houses and trees behind it")
_AUSHANG = ("a sheet of slightly yellowed paper pinned flat to the wooden notice board with an iron nail at each top "
            "corner. At the top a small woodcut-like picture in brown ink: {bild}. Below it a large, completely blank "
            "area of paper, and at the bottom a small round red wax seal." + _KEIN_TEXT)
AUFTRAEGE_BRUTHAUS.update({
    "stadt-aushang-schau": {"hg": "stadt/stadt", "rahmen": (1580, 500, 1648, 604), "zoom": 4, "raum": _STADT,
                            "was": "a show poster", "kurz": "paper poster",
                            "desc": _AUSHANG.format(bild="a proud dragon standing in profile")},
    "stadt-aushang-rennen": {"hg": "stadt/stadt", "rahmen": (1651, 494, 1719, 598), "zoom": 4, "raum": _STADT,
                             "was": "a race poster", "kurz": "paper poster",
                             "desc": _AUSHANG.format(bild="a dragon flying over rolling hills")},
    # Zielschießen (2026-11-16) am dritten Platz (Anker plakat-3: x 1756, Fuß y 606)
    "stadt-aushang-zielschiessen": {"hg": "stadt/stadt", "rahmen": (1722, 502, 1790, 606), "zoom": 4, "raum": _STADT,
                                    "was": "a target-shooting poster", "kurz": "paper poster",
                                    "desc": _AUSHANG.format(bild="a dragon breathing a jet of fire at a round target "
                                                                 "on a post")},
    # Kampf (ADR 0028, 2026-11-16) am ersten Platz gemalt (Anker plakat-1); die App hängt ihn an jeden Platz
    "stadt-aushang-kampf": {"hg": "stadt/stadt", "rahmen": (1580, 500, 1648, 604), "zoom": 4, "raum": _STADT,
                            "was": "a sparring bout poster", "kurz": "paper poster",
                            "desc": _AUSHANG.format(bild="two dragons rearing up face to face on a strip of ground, "
                                                         "a ribbon tied around each one's neck; the picture is wide "
                                                         "and low and fills only the upper third of the sheet")},
    # (Seeds 3–6 mit „inside a round ring“: das Bild in einem Kreis reichte bis zur Mitte des Blatts, wenig Platz für
    # die Schrift; s4–s6 malten das Brett zu einem Schrank um)
})


def main() -> None:
    import insitu as I  # noqa: PLC0415
    doppelt = set(I.AUFTRAEGE) & set(AUFTRAEGE_BRUTHAUS)
    if doppelt:
        raise SystemExit(f"Aufträge doppelt: {sorted(doppelt)}")
    I.AUFTRAEGE.update(AUFTRAEGE_BRUTHAUS)   # die Funktionen in insitu.py lesen das Modul-Dict
    befehl = sys.argv[1] if len(sys.argv) > 1 else ""
    rest = [a for a in sys.argv[2:] if not a.startswith("--")]
    if befehl == "app-liste":
        for n in AUFTRAEGE_BRUTHAUS:
            a = I._wurzel_auftrag(n)
            print(f"{n:28s} {a['hg']:22s} Rahmen {a['rahmen']} zoom {a.get('zoom', 1)}")
    elif befehl == "app-erzeugen":
        I.app_erzeugen(I.app_auftraege(rest), tuple(int(s) for s in (I._opt("seeds") or "3,4,5").split(",")),
                       "--neu" in sys.argv)
    elif befehl == "app-ausschneiden":
        # Aufträge mit `massstab_min` (kleiner gezeichnet als der Rahmen, z. B. schwache Flammen): Größenprüfung lockern
        streng = I.bewerten
        for name in I.app_auftraege(rest):
            unten = I.AUFTRAEGE[name].get("massstab_min")

            def locker(info: dict, anker: dict, soll_h: int, drift_max: float = 8, _u=unten) -> tuple[bool, str]:
                ok, urteil = streng(info, anker, soll_h, drift_max)
                if not ok and urteil.startswith("Maßstab") and info.get("massstab_ist", 0) >= _u:
                    return True, f"ok (kleiner als der Rahmen: {info['massstab_ist']})"
                return ok, urteil
            I.bewerten = locker if unten else streng
            I.app_ausschneiden([name])
        I.bewerten = streng
    elif befehl == "app-liefern":
        I.app_liefern(rest, I._opt("licht") or "papier", "--trotzdem" in sys.argv)
    elif befehl == "app-teilen":
        I.app_teilen(rest[0], int(I._opt("ab") or 0))
    elif befehl == "schatten":
        I.schatten_liefern(rest, I._opt("licht") or "papier-boden")
    else:
        raise SystemExit(__doc__)



def fuss_mitte(rgba, zeilen: int = 8):
    """Unten `zeilen` leere Zeilen anfügen und in die beiden unteren Ecken je einen halb deckenden Pixel setzen: Der
    Fußpunkt (raumbilder.standflaeche: unterste deckende Zeilen) liegt dann unten in der Mitte des Bildes, nicht unter
    dem zufällig tiefsten Punkt des Gegenstands. Für Gegenstände, die in der App mittig auf dem Anker stehen sollen
    (Nest mit Ei in der Mulde) und für Einzelbilder, die deckungsgleich flackern."""
    import numpy as np  # noqa: PLC0415
    h, w = rgba.shape[:2]
    aus = np.zeros((h + zeilen, w, 4), np.uint8)
    aus[:h] = rgba
    for x in (0, w - 1):
        aus[h + zeilen - 1, x] = (90, 60, 40, 130)
    return aus


def nest_teilen(auftrag: str, stem: str) -> None:
    """In-situ-Nest in hintere Hälfte (Rückwand der Mulde) und vordere (vorderer Rand) teilen, wie app_liefern.nest_teilen:
    oberhalb des unteren Muldenbogens hinten, darunter vorn. Mulde der flachen Nester (≈ 2 : 1): Mitte (0,5 b, 0,4 h),
    Halbachsen 0,33 b und 0,27 h. Ergebnis <stem>-hinten / <stem>-vorn (+ JSON) im Auftragsordner."""
    import json  # noqa: PLC0415

    import numpy as np  # noqa: PLC0415
    from insitu import APP_ORDNER  # noqa: PLC0415
    from PIL import Image  # noqa: PLC0415
    o = APP_ORDNER / auftrag
    a = np.asarray(Image.open(o / f"{stem}.webp").convert("RGBA")).copy()
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    cx, cy, rx, ry = 0.5 * w, 0.4 * h, 0.33 * w, 0.27 * h
    innen = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    vorn = (yy > cy) & ~innen
    meta = json.loads((o / f"{stem}.json").read_text())
    for teil, maske in (("hinten", np.ones_like(vorn)), ("vorn", vorn)):
        b = a.copy()
        b[..., 3] = (b[..., 3] * maske).astype(np.uint8)
        b = fuss_mitte(b)
        Image.fromarray(b).save(o / f"{stem}-{teil}.webp", quality=92, alpha_quality=95, method=6)
        (o / f"{stem}-{teil}.json").write_text(json.dumps(
            {**meta, "teil": {"art": teil, "von": f"{auftrag}:{stem}", "mulde": [0.5, 0.4, 0.33, 0.27]}},
            ensure_ascii=False, indent=2) + "\n")
    print(f"{auftrag}:{stem}-hinten / -vorn")



def gemeinsamer_rahmen(auftrag: str, stems: list[str]) -> dict:
    """Einzelbilder eines Flackerns (Seeds einer Flammenstärke) auf einen gemeinsamen Rahmen legen: Vereinigung der
    Bühnen-Rahmen; jedes Bild an seiner gezeichneten Stelle. So zeigt die App alle Einzelbilder in derselben Lage und
    Größe (die Glut im Becken pulsiert nicht). Ergebnis <stem>-r.webp (+ JSON); Rückgabe: Rahmen in Bühnenpixeln."""
    import json  # noqa: PLC0415

    from insitu import APP_ORDNER  # noqa: PLC0415
    from PIL import Image  # noqa: PLC0415
    o = APP_ORDNER / auftrag
    metas = {s: json.loads((o / f"{s}.json").read_text()) for s in stems}
    z = metas[stems[0]]["zoom"]
    bx = [m["bbox_buehne"] for m in metas.values()]
    x0, y0 = min(b[0] for b in bx), min(b[1] for b in bx)
    x1, y1 = max(b[2] for b in bx), max(b[3] for b in bx)
    groesse = (round((x1 - x0) * z), round((y1 - y0) * z))
    for s, m in metas.items():
        bild = Image.open(o / f"{s}.webp").convert("RGBA")
        leinwand = Image.new("RGBA", groesse, (0, 0, 0, 0))
        leinwand.alpha_composite(bild, (round((m["bbox_buehne"][0] - x0) * z), round((m["bbox_buehne"][1] - y0) * z)))
        leinwand.save(o / f"{s}-r.webp", quality=92, alpha_quality=95, method=6)
        (o / f"{s}-r.json").write_text(json.dumps({**m, "bbox_buehne": [x0, y0, x1, y1],
                                                    "gemeinsamer_rahmen": {"stems": stems}},
                                                   ensure_ascii=False, indent=2) + "\n")
    rahmen = {"x0": x0, "y0": y0, "x1": x1, "y1": y1, "mitte": round((x0 + x1) / 2, 1), "h": round(y1 - y0, 1)}
    print(f"{auftrag}: {stems} → {rahmen}")
    return rahmen



def nur_flammen(auftrag: str, stems: list[str]) -> None:
    """Aus den Einzelbildern im gemeinsamen Rahmen (<stem>-r) nur die Flammen behalten: Das Freistellen per Grün nahm
    das Becken und die Glut mit; die stehen schon im Hintergrund. Flamme = gesättigt und hell (Gelb bis Rot), dazu
    ein Saum von 3 px für die Tintenkontur. In die beiden unteren Ecken kommt je ein halb deckender Pixel, damit der
    Fußpunkt (raumbilder.py) bei allen Einzelbildern einer Stärke unten in der Mitte des Rahmens liegt (8 leere
    Zeilen angefügt, also 4 Bühnenpixel tiefer als der Rahmen).
    Ergebnis <stem>-f.webp (+ JSON)."""
    import json  # noqa: PLC0415

    import numpy as np  # noqa: PLC0415
    from insitu import APP_ORDNER  # noqa: PLC0415
    from PIL import Image  # noqa: PLC0415
    from scipy import ndimage  # noqa: PLC0415
    o = APP_ORDNER / auftrag
    for s in stems:
        rgba = np.asarray(Image.open(o / f"{s}-r.webp").convert("RGBA")).copy()
        hsv = np.asarray(Image.fromarray(rgba[..., :3]).convert("HSV")).astype(np.float32) / 255
        farbton, saett, hell = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]
        flamme = ((farbton < 65) | (farbton > 345)) & (saett > 0.32) & (hell > 0.55)
        flamme = ndimage.binary_opening(flamme, iterations=1)
        lab, n = ndimage.label(flamme)
        if n:
            fl = ndimage.sum(flamme, lab, range(1, n + 1))
            flamme = np.isin(lab, [i + 1 for i, f in enumerate(fl) if f >= 0.01 * fl.max()])
        saum = ndimage.binary_dilation(flamme, iterations=3)
        weich = ndimage.gaussian_filter(saum.astype(np.float32), 1.0)
        rgba[..., 3] = (rgba[..., 3].astype(np.float32) * np.clip(weich * 1.4, 0, 1)).astype(np.uint8)
        rgba = fuss_mitte(rgba)
        Image.fromarray(rgba).save(o / f"{s}-f.webp", quality=92, alpha_quality=95, method=6)
        meta = json.loads((o / f"{s}-r.json").read_text())
        meta["nur_flammen"] = {"farbton": "<65° oder >345°", "saettigung": 0.32, "helligkeit": 0.55, "saum_px": 3}
        (o / f"{s}-f.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"{auftrag}: nur Flammen {stems}")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "nur-flammen":    # nur-flammen <auftrag> <stem> …
        nur_flammen(sys.argv[2], sys.argv[3:])
        raise SystemExit
    if len(sys.argv) > 1 and sys.argv[1] == "rahmen":    # rahmen <auftrag> <stem> <stem> …
        gemeinsamer_rahmen(sys.argv[2], sys.argv[3:])
        raise SystemExit
    if len(sys.argv) > 1 and sys.argv[1] == "nest-teilen":    # nest-teilen <auftrag>:<stem> …
        for _a in sys.argv[2:]:
            nest_teilen(*_a.split(":"))
    else:
        main()
