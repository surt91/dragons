"""Pflichtprüfung: Überlappungen der Anker und Worst-Case-Probebilder je Raum und Stufe.

1. Für jede Worst-Case-Szene (probeszenen.VOLL: alle Geräte, alle Nester, alle Pokale …) werden alle Objekte wie in
   der App aufgebaut (Objekt-Ebene + Schatten-Ebene aus dem Export) und ihre Begrenzungen paarweise geschnitten.
   Je Paar: Überdeckung der Objekt-Ebenen (Pixel mit Alpha > 0,5 in beiden), Schatten des einen über dem anderen
   Objekt, Reihenfolge (z). Bei In-situ-Ausschnitten zusätzlich der Hintergrundanteil der Objekt-Ebene (sollte ≈ 0
   sein – sonst übermalt der Ausschnitt mit leerem Tisch, was hinter ihm steht).
2. Urteil je Paar: „frei“ (nur Begrenzungsrahmen), „Schatten“ (ein Schatten dunkelt das andere Objekt ab –
   plausibel), „Verdeckung“ (vorn steht vor hinten, Objektpixel ohne Hintergrund) oder „prüfen“ (Verdeckung durch
   einen Ausschnitt mit Hintergrundanteil > 3 % oder Verdeckung von mehr als 35 % des hinteren Objekts).
3. Ausgabe: probebilder/ueberlappungen.json (Bericht), probebilder/ueberlappung-<szene>.jpg (je Paar beide Objekte
   allein auf dem Hintergrund, Ausschnitt um die Überlappung – zur Sichtprüfung) und das Worst-Case-Probebild
   probebilder/<szene>.jpg.
4. Nachweis zum Spike-Fehler (Messstand-Ausschnitt übermalt das Ei der Schierlampe): beide Spike-Erzeugungen mit
   dem alten und dem neuen Ausschneiden → probebilder/nachweis-labor-messstand-schierlampe.jpg.

5. Farbigkeit der Innenräume (`--farbigkeit`, Abnahmekriterium „Räume“ 8): mittlere Sättigung (HSV) jedes
   Hintergrunds von Stall, Labor, Kontor, Bruthaus und Boxansicht, auf 160 × 90 verkleinert; sie liegt in der
   gemeinsamen Spanne FARBIGKEIT. Ausnahmen mit Begründung in FARBIGKEIT_AUSNAHMEN. Endet mit Fehler, wenn ein Raum
   ohne Ausnahme herausfällt.

6. Nähte der Räume aus Abschnitten (`--naehte`): je Stufe die gelieferten Abschnitte des Trophäenzimmers in ihrer
   Reihenfolge, an jeder Grenze `abschnitte.naht_sprung` (harte Kante im Verhältnis zur Körnung, Helligkeit der
   Randzonen). Endet mit Fehler, wenn eine Naht auffällt; Skizzen (Platzhalter) zählen nicht. Den Anschluss eines
   Anbaus misst `abschnitte.py naehte` mit der Anbau-Probe.

Aufruf: python3 -I werkzeuge/raeume/pruefen.py [szene …] [--nachweis]
        python3 -I werkzeuge/raeume/pruefen.py --farbigkeit
        python3 -I werkzeuge/raeume/pruefen.py --naehte
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bausteine import EXPORT, PROBEBILDER, SPIKE  # noqa: E402
from probebild import Export, schrift, zusammensetzen  # noqa: E402
from probeszenen import VOLL  # noqa: E402
from layout import tz_abschnitte, tz_bilder  # noqa: E402

GRENZE_HINTERGRUND = 0.03
# Gemeinsame Spanne der Farbigkeit (2026-11-15, nach der Rückmeldung „Das Labor scheint viel weniger Farbe zu haben“):
# gemessen an den Hintergründen von Kontor 1–3 (0,35–0,36) und Stall 1–3 (0,32–0,38), die der Auftraggeber als farbig
# freigegeben hat; das blasse Labor lag vorher bei 0,23–0,26.
FARBIGKEIT = (0.30, 0.42)
FARBIGKEIT_RAEUME = ("stall/stall-", "labor/labor-", "kontor/kontor-", "bruthaus/bruthaus-", "box/box-",
                     *(f"trophaeenzimmer/{a}-" for a in tz_abschnitte()))
# Ausnahmen: Präfix → (eigene Spanne, Grund). Trophäenzimmer (ADR 0026): Rot ist gewollt und gefällt dem Auftraggeber
# (2026-11-17); die alten Bilder lagen bei 0,65, auf 0,4 entsättigt wurde die Tapete staubig rosa. Die Abschnitte von
# 2026-11-17 liegen bei 0,61–0,72 (Stufe 1 Weinrot 0,61–0,64, Stufe 2 Karmin mit Gold 0,68–0,72, Stufe 3 0,63–0,68);
# die Spanne der Ausnahme hält sie dort fest, statt jede Sättigung zu erlauben.
FARBIGKEIT_AUSNAHMEN: dict[str, tuple[tuple[float, float], str]] = {
    f"trophaeenzimmer/{a}-{s}": ((0.55, 0.75), "rote Damasttapete, feierlicher Raum (Auftraggeber 2026-11-17)")
    for a, s in tz_bilder()}
GRENZE_VERDECKUNG = 0.35


def _ebenen(o: dict, groesse) -> tuple[np.ndarray, np.ndarray]:
    """Alpha der Objekt-Ebene und Abdunklung (1 − Faktor) der Schatten-Ebene in Bühnengröße."""
    a = Image.new("L", groesse, 0)
    a.paste(o["bild"].getchannel("A"), (round(o["x0"]), round(o["y0"])))
    s = Image.new("L", groesse, 255)
    if o.get("schatten"):
        sb, sx, sy = o["schatten"]
        s.paste(sb.convert("L"), (round(sx), round(sy)))
    return np.asarray(a, np.float32) / 255, 1 - np.asarray(s, np.float32) / 255


def _rahmen(maske: np.ndarray, schwelle: float) -> tuple[int, int, int, int] | None:
    ys, xs = np.where(maske > schwelle)
    if len(xs) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def _schnitt(a, b) -> bool:
    return a is not None and b is not None and a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


def _vereinigung(*rs):
    rs = [r for r in rs if r]
    return min(r[0] for r in rs), min(r[1] for r in rs), max(r[2] for r in rs), max(r[3] for r in rs)


def pruefen(ex: Export, name: str, sz: dict) -> list[dict]:
    objekte: list[dict] = []
    bild = zusammensetzen(ex, sz["raum"], sz["hg"], sz["belegung"], sz.get("jahreszeit"), False, sz.get("titel", ""),
                          sz.get("licht"), objekte_aus=objekte)
    bild_out = bild if bild.width <= 1600 else bild.resize((1600, round(bild.height * 1600 / bild.width)))
    bild_out.save(PROBEBILDER / f"{name}.jpg", quality=74, optimize=True)
    groesse = bild.size
    daten = []
    for o in objekte:
        alpha, dunkel = _ebenen(o, groesse)
        daten.append({"o": o, "alpha": alpha, "dunkel": dunkel, "r_obj": _rahmen(alpha, 0.1),
                      "r_sch": _rahmen(dunkel, 0.03)})
    paare = []
    for i in range(len(daten)):
        for j in range(i + 1, len(daten)):
            a, b = daten[i], daten[j]   # a liegt hinten (kleineres z), b vorn
            ra, rb = _vereinigung(a["r_obj"], a["r_sch"]), _vereinigung(b["r_obj"], b["r_sch"])
            if not _schnitt(ra, rb):
                continue
            obj_obj = int(((a["alpha"] > 0.5) & (b["alpha"] > 0.5)).sum())
            hinten_flaeche = max(1, int((a["alpha"] > 0.5).sum()))
            sch_b_auf_a = int(((b["dunkel"] > 0.08) & (a["alpha"] > 0.5)).sum())
            sch_a_auf_b = int(((a["dunkel"] > 0.08) & (b["alpha"] > 0.5)).sum())
            ins = b["o"]["anker"].get("insitu") if b["o"].get("fest") else None
            hg_anteil = ins.get("hintergrund_anteil", 0) if ins else 0
            if obj_obj:
                anteil = obj_obj / hinten_flaeche
                urteil = "prüfen" if hg_anteil > GRENZE_HINTERGRUND or anteil > GRENZE_VERDECKUNG else "Verdeckung"
            elif sch_b_auf_a or sch_a_auf_b:
                urteil = "Schatten"
            else:
                urteil = "frei"
            paare.append({"hinten": a["o"]["id"], "vorn": b["o"]["id"], "urteil": urteil,
                          "objekt_ueberdeckung_px": obj_obj, "anteil_hinten_verdeckt": round(obj_obj / hinten_flaeche, 3),
                          "schatten_vorn_auf_hinten_px": sch_b_auf_a, "schatten_hinten_auf_vorn_px": sch_a_auf_b,
                          "insitu_vorn": bool(ins), "hintergrund_anteil_vorn": hg_anteil,
                          "_rahmen": _vereinigung(ra, rb)})
    # Sichtprüfung: je Paar (ohne „frei“) beide Objekte allein auf dem Hintergrund
    zu_zeigen = [p for p in paare if p["urteil"] != "frei"]
    if zu_zeigen:
        kacheln = []
        for p in zu_zeigen[:40]:
            bel = {k: sz["belegung"][k] for k in (p["hinten"], p["vorn"])}
            paar = zusammensetzen(ex, sz["raum"], sz["hg"], bel, sz.get("jahreszeit"), False, "", sz.get("licht"))
            x0, y0, x1, y1 = p["_rahmen"]
            x0, y0 = max(0, x0 - 30), max(0, y0 - 30)
            x1, y1 = min(paar.width, x1 + 30), min(paar.height, y1 + 30)
            k = paar.crop((x0, y0, x1, y1))
            k.thumbnail((360, 300))
            blatt = Image.new("RGB", (370, 340), (250, 248, 244))
            blatt.paste(k, (5, 34))
            z = ImageDraw.Draw(blatt)
            farbe = (170, 30, 20) if p["urteil"] == "prüfen" else (40, 90, 40)
            z.text((5, 3), f"{p['vorn']} vor {p['hinten']}", fill=(40, 30, 20), font=schrift(12))
            z.text((5, 18), f"{p['urteil']} · verdeckt {p['anteil_hinten_verdeckt']:.0%}"
                   + (f" · in situ, Hintergrund {p['hintergrund_anteil_vorn']:.0%}" if p["insitu_vorn"] else ""),
                   fill=farbe, font=schrift(11))
            kacheln.append(blatt)
        spalten = min(5, len(kacheln))
        zeilen = (len(kacheln) + spalten - 1) // spalten
        bogen = Image.new("RGB", (spalten * 370, zeilen * 340), (250, 248, 244))
        for n, k in enumerate(kacheln):
            bogen.paste(k, ((n % spalten) * 370, (n // spalten) * 340))
        bogen.save(PROBEBILDER / f"ueberlappung-{name}.jpg", quality=72, optimize=True)
    for p in paare:
        p.pop("_rahmen")
    return paare


def nachweis(ex: Export) -> None:
    """Spike-Fall Stufe 2: Messstand (vorn, Boden) vor der Schierlampe (hinten, Tisch) – alt gegen neu."""
    from insitu import ausschneiden_eins, buehne, _beide_ebenen  # noqa: PLC0415
    roh = SPIKE / "roh" / "insitu"
    grund_pfad = SPIKE / "roh" / "labor-innen-2-s1.webp"
    quellen = {"schierlampe": ("2-schierlampe-ref-s4.png", {"x": 252, "y": 510, "flaeche": "tisch"}, (-140, -260, 190, 45),
                               175),
               "messstand": ("2-messstand-ref-s3.png", {"x": 220, "y": 808, "flaeche": "boden"}, (-210, -470, 280, 160),
                             330)}
    if not all((roh / q[0]).exists() for q in quellen.values()):
        print("Nachweis übersprungen: Spike-Rohbilder (roh/insitu/*.png, nicht versioniert) fehlen")
        return
    o = buehne(Image.open(grund_pfad))
    grund = Image.fromarray(o.astype(np.uint8))
    # alt: Spike-Ausschnitte (mit mitgenommenem Hintergrund) übereinander
    alt = grund.convert("RGBA")
    for gid in ("schierlampe", "messstand"):
        meta = json.loads((SPIKE / "assets" / "labor" / "insitu.js").read_text().split("=", 1)[1].rstrip(";\n"))
        m = meta[f"2-{gid}"]
        alt.alpha_composite(Image.open(SPIKE / m["datei"]).convert("RGBA"), (m["x"], m["y"]))
    # neu: dieselben Erzeugungen, zwei Ebenen (Schatten multiplikativ, Objekt ohne Hintergrund)
    neu = grund
    for gid in ("schierlampe", "messstand"):
        datei, anker, rel, soll = quellen[gid]
        breite = {"schierlampe": 85, "messstand": 215}[gid]
        info = ausschneiden_eins(o, buehne(Image.open(roh / datei)), anker, rel, 0.4 * soll * soll, (breite, soll))
        neu = _beide_ebenen(neu, {**info, "bbox": info["bbox"]}, 0, 0)
    ausschnitt = (90, 270, 470, 840)
    teile = [alt.convert("RGB").crop(ausschnitt), neu.crop(ausschnitt)]
    blatt = Image.new("RGB", (2 * 380 + 30, 570 + 50), (250, 248, 244))
    z = ImageDraw.Draw(blatt)
    for n, (t, text) in enumerate(zip(teile, ("Spike: Ausschnitt mit Hintergrund",
                                              "Pipeline: Objekt- + Schatten-Ebene"))):
        blatt.paste(t, (10 + n * 390, 45))
        z.text((10 + n * 390, 8), text, fill=(40, 30, 20), font=schrift(13))
    ziel = PROBEBILDER / "nachweis-labor-messstand-schierlampe.jpg"
    blatt.save(ziel, quality=85)
    print(ziel)


def saettigung(pfad: Path) -> float:
    """Mittlere Sättigung (HSV, 0–1) des auf 160 × 90 verkleinerten Bilds – dieselbe Kennzahl wie an den Abschlussfotos."""
    klein = Image.open(pfad).convert("RGB").resize((160, 90), Image.LANCZOS)
    return float((np.asarray(klein.convert("HSV"), np.float32)[..., 1] / 255).mean())


def farbigkeit() -> bool:
    bilder = Path(__file__).resolve().parents[2] / "packages" / "app" / "src" / "raeume" / "bilder"
    manifest = json.loads((bilder / "manifest.json").read_text())
    ok = True
    for k, e in sorted(manifest.items()):
        if e.get("art") != "hintergrund" or e.get("platzhalter") or not k.startswith(FARBIGKEIT_RAEUME):
            continue
        s = saettigung(bilder / e["datei"])
        drin = FARBIGKEIT[0] <= s <= FARBIGKEIT[1]
        ausnahme = next((g for pr, g in FARBIGKEIT_AUSNAHMEN.items() if k.startswith(pr)), None)
        in_ausnahme = ausnahme is not None and ausnahme[0][0] <= s <= ausnahme[0][1]
        urteil = ("ok" if drin else f"Ausnahme {ausnahme[0][0]:.2f}–{ausnahme[0][1]:.2f}: {ausnahme[1]}" if in_ausnahme
                  else "AUSSERHALB")
        ok &= drin or in_ausnahme
        print(f"{k:28s} Sättigung {s:.3f}  {urteil}")
    print(f"Spanne {FARBIGKEIT[0]:.2f}–{FARBIGKEIT[1]:.2f}: {'alle Räume darin' if ok else 'Räume außerhalb'}")
    return ok


def naehte() -> bool:
    from abschnitte import naht_sprung  # noqa: PLC0415
    from layout import TROPHAEENZIMMER  # noqa: PLC0415
    bilder = Path(__file__).resolve().parents[2] / "packages" / "app" / "src" / "raeume" / "bilder"
    manifest = json.loads((bilder / "manifest.json").read_text())
    rand = TROPHAEENZIMMER["anschluss"]["rand"]
    ok = True
    for stufe in TROPHAEENZIMMER["stufen"]:
        schluessel = [f"trophaeenzimmer/{a}-{stufe}" for a in tz_abschnitte()]
        if any(k not in manifest or manifest[k].get("platzhalter") for k in schluessel):
            print(f"Trophäenzimmer Stufe {stufe}: noch Skizzen")
            continue
        teile = [(k.split("/")[1], Image.open(bilder / manifest[k]["datei"])) for k in schluessel]
        for (na, a), (nb, b) in zip(teile, teile[1:]):
            w = naht_sprung(a, b, rand)
            ok &= w["ok"]
            print(f"Naht {na} | {nb}: Kante {w['kante']} (Körnung {w['koernung']}), hell {w['hell']}, Spalte {w['spalte']} (innen {w['spalte_innen']})"
                  f"  {'ok' if w['ok'] else 'AUFFÄLLIG'}")
    return ok


def main() -> None:
    if "--farbigkeit" in sys.argv:
        sys.exit(0 if farbigkeit() else 1)
    if "--naehte" in sys.argv:
        sys.exit(0 if naehte() else 1)
    namen = [a for a in sys.argv[1:] if not a.startswith("--")] or list(VOLL)
    ex = Export()
    PROBEBILDER.mkdir(parents=True, exist_ok=True)
    bericht_pfad = PROBEBILDER / "ueberlappungen.json"
    bericht = json.loads(bericht_pfad.read_text()) if bericht_pfad.exists() else {}
    for name in namen:
        paare = pruefen(ex, name, VOLL[name])
        zaehlung: dict[str, int] = {}
        for p in paare:
            zaehlung[p["urteil"]] = zaehlung.get(p["urteil"], 0) + 1
        bericht[name] = {"zusammenfassung": zaehlung, "paare": [p for p in paare if p["urteil"] != "frei"]}
        kritisch = [f"{p['vorn']}/{p['hinten']}" for p in paare if p["urteil"] == "prüfen"]
        print(f"{name}: {zaehlung}" + (f"  PRÜFEN: {', '.join(kritisch)}" if kritisch else ""))
    bericht_pfad.write_text(json.dumps(dict(sorted(bericht.items())), indent=1, ensure_ascii=False))
    if "--nachweis" in sys.argv:
        nachweis(ex)


if __name__ == "__main__":
    main()
