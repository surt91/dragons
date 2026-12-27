#!/usr/bin/env python3
"""Macht aus fertigen Aufnahmen die Dateien des Spiels: gleich laut, Ogg Opus, wörtliche Rede von der Figur gesprochen.

    python3 werkzeuge/stimmen/ausliefern.py <auftrag.json> <ordner mit den Aufnahmen> [--aufraeumen]

Schreibt packages/app/src/stimmen/<id>.opus und trägt die Herkunft in herkunft.json daneben ein. Zu einer Aufnahme `<id>` mit
Schwester `<id>-rede` (auftrag.ts) nimmt es die Zitate aus dem Text des Erzählers und setzt die der Figur ein; geschnitten
wird in den Sprechpausen nach den Wortzeiten aus pruefung.json. --aufraeumen löscht Dateien, die kein Text mehr braucht
(dafür muss der Auftrag mit `auftrag.ts --alle` erzeugt sein).
"""
import concurrent.futures
import difflib
import json
import pathlib
import re
import sys

import numpy as np

from szene import RATE, lade, schreibe

ZIEL = pathlib.Path(__file__).parents[2] / "packages/app/src/stimmen"
VOR_REDE, NACH_REDE = 0.35, 0.3
FORMAT = ["-c:a", "libopus", "-b:a", "32k", "-application", "voip"]


def worte(text):
    return re.findall(r"\w+", text.lower())


def pause(ton, von, bis):
    """Mitte der längsten Stille zwischen zwei Wörtern; Wortzeiten liegen bis 0,2 s daneben.

    Spricht die Stimme ohne Pause weiter, die leiseste Stelle vor dem nächsten Wort. Stille unter 80 ms zählt nicht als
    Pause: So lange schließt der Mund auch in „sagt“.
    """
    schritt = RATE // 100
    erster = max(0, int((von - 0.2) * 100))
    laut = [float(np.sqrt(np.mean(ton[i * schritt : (i + 1) * schritt] ** 2))) for i in range(erster, min(int((bis + 0.2) * 100), len(ton) // schritt))]
    schwelle, beste, lauf = 0.008 * float(abs(ton).max()), (0, 0), 0
    for i, wert in enumerate([*laut, 1.0]):
        if wert < schwelle:
            lauf += 1
        else:
            beste, lauf = max(beste, (lauf, i - lauf / 2)), 0
    vor_dem_wort = laut[: max(1, int((bis - 0.1) * 100) - erster)]
    return (erster + (beste[1] if beste[0] >= 8 else int(np.argmin(vor_dem_wort)) + 0.5)) / 100


def grenze(ton, gesagt, gehoert, n):
    """Schnittstelle in Sekunden vor dem n-ten Wort von `gesagt`: in der Pause zwischen den gehörten Wörtern."""
    einzeln = [(w, von, bis) for von, bis, stueck in gehoert for w in worte(stueck)]
    passt = difflib.SequenceMatcher(None, gesagt, [w for w, _, _ in einzeln], autojunk=False)
    for a, b, laenge in passt.get_matching_blocks():
        if a <= n < a + laenge:
            i = b + n - a
            return pause(ton, einzeln[i - 1][2], einzeln[i][1]) if i else 0
        if a < n == a + laenge:  # das Wort danach verstand Whisper anders, das davor sicher
            i = b + laenge - 1
            return pause(ton, einzeln[i][2], einzeln[i + 1][1]) if i + 1 < len(einzeln) else None
    raise ValueError(f"Schnitt vor „{gesagt[n]}“ nicht gefunden")


def szene(a, rede, pruefung, ordner):
    """Teile für szene.py: Text außerhalb der Anführungszeichen vom Erzähler, die Zitate von der Figur."""
    stuecke = [(i % 2 == 1, len(worte(s))) for i, s in enumerate(re.split("[„“]", a["text"])) if worte(s)]
    e, f = worte(a["text"]), worte(rede["text"])
    ton = {False: lade(ordner / f"{a['name']}.wav"), True: lade(ordner / f"{rede['name']}.wav")}
    n = {False: 0, True: 0}
    teile, stelle = [], 0
    for i, (zitat, laenge) in enumerate(stuecke):
        quelle, gesagt, start = (rede, f, n[True]) if zitat else (a, e, stelle)
        ende, gehoert = start + laenge, pruefung[quelle["name"]]["worte"]
        t = {"datei": f"{quelle['name']}.wav", "von": grenze(ton[zitat], gesagt, gehoert, start) if start else 0}
        if ende < len(gesagt):
            t["bis"] = grenze(ton[zitat], gesagt, gehoert, ende)
        if i + 1 < len(stuecke):
            t["pause"] = NACH_REDE if zitat else VOR_REDE
        teile.append(t)
        n[zitat] += laenge
        stelle += laenge
    return teile


def main():
    auftrag, ordner = json.loads(pathlib.Path(sys.argv[1]).read_text())["aufnahmen"], pathlib.Path(sys.argv[2])
    pruefung = json.loads((ordner / "pruefung.json").read_text())
    ZIEL.mkdir(exist_ok=True)
    buch = ZIEL / "herkunft.json"
    herkunft = json.loads(buch.read_text()) if buch.exists() else {}
    nach_name = {a["name"]: a for a in auftrag}
    texte = [a for a in auftrag if not a["name"].endswith("-rede")]

    def liefere(a):
        if not (ordner / f"{a['name']}.wav").exists():
            return None
        rede = nach_name.get(f"{a['name']}-rede")
        try:
            teile = szene(a, rede, pruefung, ordner) if rede else [{"datei": f"{a['name']}.wav"}]
            dauer = schreibe(teile, ordner, ZIEL / f"{a['name']}.opus", *FORMAT)
        except ValueError as f:
            return a, None, str(f)
        eintrag = {"ort": a["ort"], "stimme": a["stimme"], "seed": pruefung[a["name"]]["seed"]}
        return a, eintrag | ({"rede": rede["stimme"], "seedRede": pruefung[rede["name"]]["seed"]} if rede else {}), dauer

    sekunden = 0
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        for ergebnis in filter(None, pool.map(liefere, texte)):
            a, eintrag, wert = ergebnis
            if eintrag is None:
                print(f"NICHT GELIEFERT {a['ort']}: {wert}")
                continue
            herkunft[a["name"]] = eintrag
            sekunden += wert
    if "--aufraeumen" in sys.argv:
        gebraucht = {a["name"] for a in texte}
        for datei in ZIEL.glob("*.opus"):
            if datei.stem not in gebraucht:
                datei.unlink()
    herkunft = {k: v for k, v in sorted(herkunft.items()) if (ZIEL / f"{k}.opus").exists()}
    buch.write_text("{\n" + ",\n".join(f" {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in herkunft.items()) + "\n}\n")
    dateien = list(ZIEL.glob("*.opus"))
    print(f"{sekunden / 60:.0f} Minuten geliefert; im Spiel jetzt {len(dateien)} Aufnahmen, {sum(d.stat().st_size for d in dateien) / 1e6:.1f} MB")


main()
