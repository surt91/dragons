"""Platzhalter-Skizzen (Blockouts) für Räume ohne gemaltes Bild – als SVG, 1600 × 900.

Die Skizzen sind bewusst schlicht und klar als Platzhalter beschriftet. Sie zeigen aber schon den Aufbau des Raums:
Wand, Bodenlinie, Möbel mit Hotspot (gestrichelt beschriftet) und die freien Flächen, auf denen das Spiel Requisiten
an Ankern einblendet. Der Asset-Agent kann sie als Referenzbild für die Bearbeitung benutzen („Blockout-Skizze“,
siehe design/oberflaeche/raumansichten.md, Befunde aus dem Spike); die Anker in src/raeume/daten/ passen dann.

Aufruf (im Wurzelverzeichnis):  python3 -I packages/app/werkzeuge/platzhalter.py
Danach das Manifest neu schreiben:  python3 -I packages/app/werkzeuge/raumbilder.py
"""

from __future__ import annotations

import math
from pathlib import Path

ZIEL = Path(__file__).resolve().parent.parent / "src" / "raeume" / "bilder" / "platzhalter"
B, H = 1600, 900


def svg(inhalt: str, titel: str, breite: int = B, hoehe: int = H) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{breite}" height="{hoehe}" viewBox="0 0 {breite} {hoehe}">\n'
        f"<title>Platzhalter: {titel}</title>\n"
        "<defs>\n"
        '<filter id="koernung" x="0" y="0" width="100%" height="100%">'
        '<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/>'
        '<feColorMatrix values="0 0 0 0 .25 0 0 0 0 .16 0 0 0 0 .06 0 0 0 .22 0"/>'
        '<feComposite in2="SourceGraphic" operator="in"/></filter>\n'
        '<radialGradient id="vignette" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/>'
        '<stop offset="1" stop-color="#1a0c02" stop-opacity=".55"/></radialGradient>\n'
        '<linearGradient id="licht" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2cc" stop-opacity=".22"/>'
        '<stop offset=".6" stop-color="#fff2cc" stop-opacity="0"/></linearGradient>\n'
        '<pattern id="planken" width="64" height="40" patternUnits="userSpaceOnUse">'
        '<rect width="64" height="40" fill="#7a5532"/><path d="M0 0v40M32 0v40" stroke="#5a3a1e" stroke-width="3"/>'
        '<path d="M8 12h14M40 28h12" stroke="#8d6640" stroke-width="2"/></pattern>\n'
        '<pattern id="ziegel" width="80" height="40" patternUnits="userSpaceOnUse">'
        '<rect width="80" height="40" fill="#9a5a3c"/><path d="M0 20h80M0 40h80M40 0v20M0 20v20M80 20v20" stroke="#d8c2a0" stroke-width="3"/></pattern>\n'
        '<pattern id="stein" width="120" height="70" patternUnits="userSpaceOnUse">'
        '<rect width="120" height="70" fill="#8a8172"/><path d="M0 35h120M0 70h120M60 0v35M20 35v35M100 35v35" stroke="#5d564b" stroke-width="3"/>'
        '<path d="M10 12h30M70 50h24" stroke="#a39a89" stroke-width="2"/></pattern>\n'
        '<pattern id="dielen" width="200" height="60" patternUnits="userSpaceOnUse">'
        '<rect width="200" height="60" fill="#8b6238"/><path d="M0 0h200M0 30h200M70 0v30M160 30v30" stroke="#6a4624" stroke-width="2.5"/></pattern>\n'
        '<pattern id="pflaster" width="70" height="44" patternUnits="userSpaceOnUse">'
        '<rect width="70" height="44" fill="#a89a82"/><ellipse cx="17" cy="11" rx="15" ry="9" fill="#bcae94"/>'
        '<ellipse cx="52" cy="11" rx="15" ry="9" fill="#b3a58b"/><ellipse cx="35" cy="33" rx="15" ry="9" fill="#b9ab91"/>'
        '<ellipse cx="0" cy="33" rx="15" ry="9" fill="#b0a288"/><ellipse cx="70" cy="33" rx="15" ry="9" fill="#b0a288"/></pattern>\n'
        '<pattern id="stroh" width="60" height="30" patternUnits="userSpaceOnUse">'
        '<rect width="60" height="30" fill="#c9a24e"/><path d="M2 20l18-8M24 26l20-10M40 10l16 6M8 6l12 4" stroke="#e5c36e" stroke-width="2"/>'
        '<path d="M14 28l16-12M44 24l12-14" stroke="#a8822e" stroke-width="1.5"/></pattern>\n'
        "</defs>\n"
        f"{inhalt}\n"
        f'<rect width="{breite}" height="{hoehe}" filter="url(#koernung)"/>\n'
        f'<rect width="{breite}" height="{hoehe}" fill="url(#licht)"/>\n'
        f'<rect width="{breite}" height="{hoehe}" fill="url(#vignette)"/>\n'
        f"{schild(titel, breite)}\n"
        "</svg>\n"
    )


def schild(titel: str, breite: int = B) -> str:
    """Deutliche Beschriftung oben links: Platzhalter-Skizze."""
    w = max(270, 30 + 13 * len(titel))
    return (
        f'<g font-family="Georgia, serif"><rect x="60" y="54" width="{w}" height="62" rx="6" fill="#2a1a0c" fill-opacity=".72" '
        'stroke="#e8c060" stroke-width="2" stroke-dasharray="10 6"/>'
        '<text x="78" y="80" font-size="17" fill="#e8c060" letter-spacing="2">PLATZHALTER-SKIZZE</text>'
        f'<text x="78" y="104" font-size="21" fill="#fff1c8">{titel}</text></g>'
    )


def moebel(x: float, y: float, w: float, h: float, text: str, farbe: str = "#6b4a2b", rund: float = 6) -> str:
    """Möbel bzw. Bauteil mit gestrichelter Beschriftung (Hotspot im Bild)."""
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rund}" fill="{farbe}" stroke="#2a1606" stroke-width="3"/>'
        f'<rect x="{x + 6}" y="{y + 6}" width="{w - 12}" height="{h - 12}" rx="{max(0, rund - 3)}" fill="none" '
        'stroke="#f0d890" stroke-opacity=".55" stroke-width="2" stroke-dasharray="8 6"/>'
        + beschriftung(x + w / 2, y + h / 2, text)
    )


def beschriftung(x: float, y: float, text: str) -> str:
    return (
        f'<text x="{x}" y="{y}" text-anchor="middle" dominant-baseline="middle" font-family="Georgia, serif" font-size="20" '
        f'fill="#fff4d0" stroke="#2a1606" stroke-width="4" paint-order="stroke" font-style="italic">{text}</text>'
    )


def bodenmarke(x: float, y: float, text: str, w: float = 180) -> str:
    """Freie Stellfläche (Anker) als flache Ellipse auf dem Boden."""
    return (
        f'<ellipse cx="{x}" cy="{y}" rx="{w / 2}" ry="{w / 9}" fill="#000" fill-opacity=".14" stroke="#fff1c8" stroke-opacity=".35" '
        'stroke-width="2" stroke-dasharray="6 6"/>'
        + f'<text x="{x}" y="{y + w / 9 + 20}" text-anchor="middle" font-family="Georgia, serif" font-size="15" fill="#fff1c8" '
        f'fill-opacity=".7">{text}</text>'
    )


# ------------------------------------------------------------------ Bruthaus


def bruthaus(stufe: int) -> str:
    wand = {1: "url(#planken)", 2: "url(#ziegel)", 3: "url(#stein)"}[stufe]
    name = {1: "Brutschuppen", 2: "Bruthaus", 3: "Brutgewölbe"}[stufe]
    nester = {1: [(640, 760), (960, 760)], 2: [(560, 720), (880, 720), (660, 850), (980, 850)],
              3: [(500, 715), (800, 715), (1100, 715), (560, 845), (860, 845), (1160, 845)]}[stufe]
    teile = [f'<rect width="{B}" height="600" fill="{wand}"/>',
             '<rect y="590" width="1600" height="310" fill="url(#stroh)"/>',
             '<rect y="586" width="1600" height="12" fill="#3a2410"/>']
    if stufe == 3:
        for x in (0, 533, 1066):
            teile.append(f'<path d="M{x + 20} 600V230a246 200 0 0 1 492 0V600" fill="#000" fill-opacity=".18" stroke="#5d564b" stroke-width="10"/>')
    else:
        teile.append('<rect y="0" width="1600" height="60" fill="#3a2410"/><rect x="0" y="0" width="1600" height="16" fill="#2a1606"/>')
        for x in (0, 520, 1060, 1560):
            teile.append(f'<rect x="{x}" y="0" width="40" height="600" fill="#4a2e18"/>')
    # Feuerbecken an der Rückwand (Flammen blendet das Spiel als Requisite ein)
    teile.append('<path d="M650 640h300l-30-80H680Z" fill="#6d6458" stroke="#2a1606" stroke-width="4"/>'
                 '<rect x="664" y="548" width="272" height="20" rx="6" fill="#4a443b"/>' + beschriftung(800, 612, "Feuerbecken"))
    teile.append('<path d="M700 548c20-90 60-160 100-250 40 90 80 160 100 250Z" fill="#000" fill-opacity=".08" stroke="#fff1c8" '
                 'stroke-opacity=".35" stroke-dasharray="6 6" stroke-width="2"/>')
    # Thermometer-Platz an der Wand
    teile.append('<rect x="990" y="240" width="56" height="290" rx="20" fill="#000" fill-opacity=".12" stroke="#fff1c8" '
                 'stroke-opacity=".4" stroke-dasharray="6 6" stroke-width="2"/>' + beschriftung(1018, 560, "Thermometer"))
    # Wandbord für die Schierlampe
    teile.append('<rect x="140" y="432" width="300" height="22" fill="#5a3a1e" stroke="#2a1606" stroke-width="3"/>'
                 '<path d="M170 454l30 40M410 454l-30 40" stroke="#4a2e18" stroke-width="10"/>' + bodenmarke(290, 432, "Bord: Schierlampe", 220))
    # Eierkiste vorn links (gelagerte Eier liegen obenauf)
    teile.append('<path d="M110 740h330l-20 130H130Z" fill="#7a5532" stroke="#2a1606" stroke-width="4"/>'
                 '<path d="M122 760h306M128 800h296M134 840h284" stroke="#5a3a1e" stroke-width="4"/>'
                 '<rect x="104" y="722" width="342" height="26" rx="4" fill="url(#stroh)" stroke="#2a1606" stroke-width="3"/>'
                 + beschriftung(275, 820, "Eierkiste (ungebrütete Eier)"))
    # Pult mit dem Paarungsbuch vorn rechts
    teile.append(moebel(1300, 640, 200, 220, "Pult", "#6b4a2b") +
                 '<path d="M1280 650l120-60 120 60-120 26Z" fill="#8a2c1c" stroke="#2a1606" stroke-width="4"/>'
                 + beschriftung(1400, 600, "Paarungsbuch"))
    for i, (x, y) in enumerate(nester, 1):
        teile.append(bodenmarke(x, y, f"Nest {i}", 220))
    return svg("\n".join(teile), f"Bruthaus · Stufe {stufe} ({name})")


# ------------------------------------------------------------------ Kontor


def kontor(stufe: int) -> str:
    name = {1: "Stube", 2: "Arbeitszimmer", 3: "Bibliothek"}[stufe]
    wand = {1: '<rect width="1600" height="620" fill="#d9c7a3"/><rect y="470" width="1600" height="150" fill="#b49a70"/>',
            2: '<rect width="1600" height="620" fill="url(#planken)"/><rect y="0" width="1600" height="620" fill="#3a2410" fill-opacity=".25"/>',
            3: '<rect width="1600" height="620" fill="#5a3a24"/>'}[stufe]
    teile = [wand, '<rect y="610" width="1600" height="290" fill="url(#dielen)"/>', '<rect y="604" width="1600" height="14" fill="#3a2410"/>']
    if stufe == 3:
        for x in (360, 1180):
            teile.append(moebel(x, 60, 60, 550, "", "#4a2e18", 2))
    # Fenster mit Ausblick (Jahreszeit)
    teile.append('<rect x="560" y="110" width="250" height="320" rx="10" fill="#9cc4d8" stroke="#3a2410" stroke-width="14"/>'
                 '<path d="M560 330c60-40 140-50 250-20V430H560Z" fill="#7aa05a"/><path d="M685 110v320M560 270h250" stroke="#3a2410" stroke-width="10"/>'
                 + beschriftung(685, 460, "Fenster (Jahreszeit)"))
    teile.append(moebel(860, 130, 290, 230, "Wandkarte", "#cdb58a", 4))
    teile.append(moebel(400, 170, 120, 180, "Kalender", "#efe2c2", 4))
    # Bücherregal links
    regal = moebel(30, 70, 330, 560, "Bücherregal", "#5a3a1e", 4)
    for y in (180, 300, 420, 540):
        regal += f'<rect x="44" y="{y}" width="302" height="10" fill="#2a1606"/>'
        for k in range(9):
            farbe = ["#8a2c1c", "#2c5a3a", "#3a4a8a", "#7a5a1c", "#5a2c5a"][k % 5]
            regal += f'<rect x="{50 + k * 32}" y="{y - 70 + (k % 3) * 6}" width="26" height="{70 - (k % 3) * 6}" fill="{farbe}" fill-opacity=".85"/>'
    teile.append(regal)
    # Pokalschrank rechts (Pokale blendet das Spiel an den Ankern ein)
    schrank = moebel(1220, 110, 320, 560, "", "#6b4a2b", 4)
    schrank += '<rect x="1240" y="130" width="280" height="510" fill="#c8dce0" fill-opacity=".25" stroke="#2a1606" stroke-width="3"/>'
    for y in (300, 450, 600):
        schrank += f'<rect x="1240" y="{y}" width="280" height="12" fill="#3a2410"/>'
    schrank += beschriftung(1380, 150, "Pokalschrank")
    teile.append(schrank)
    # Schreibtisch vorn in der Mitte
    teile.append('<path d="M500 640h560l20 26H480Z" fill="#7a5532" stroke="#2a1606" stroke-width="4"/>'
                 '<rect x="500" y="666" width="560" height="160" fill="#6b4a2b" stroke="#2a1606" stroke-width="4"/>'
                 '<rect x="530" y="690" width="200" height="110" fill="none" stroke="#2a1606" stroke-width="3"/>'
                 '<rect x="830" y="690" width="200" height="110" fill="none" stroke="#2a1606" stroke-width="3"/>'
                 + beschriftung(780, 745, "Schreibtisch (Post)") + bodenmarke(640, 642, "Poststapel", 160))
    # Truhe vorn rechts
    teile.append('<path d="M1170 720h270v130h-270Z" fill="#7a4a22" stroke="#2a1606" stroke-width="4"/>'
                 '<path d="M1164 720c0-50 282-50 282 0Z" fill="#8a5a2a" stroke="#2a1606" stroke-width="4"/>'
                 '<rect x="1290" y="740" width="30" height="34" fill="#e8c060" stroke="#2a1606" stroke-width="3"/>'
                 + beschriftung(1305, 820, "Truhe (Finanzen)"))
    return svg("\n".join(teile), f"Kontor · Stufe {stufe} ({name})")


# ------------------------------------------------------------------ Stadt


def stadt() -> str:
    teile = ['<rect width="1600" height="900" fill="#9ec2d6"/>',
             '<path d="M0 300c200-60 400-40 600-10s500 20 1000-30V460H0Z" fill="#7e9a6a"/>']
    # Häuserzeile im Hintergrund
    for i, (x, w, h, farbe) in enumerate([(0, 220, 260, "#c9b089"), (210, 180, 300, "#b98e6a"), (380, 240, 240, "#d4bf98"),
                                          (1180, 220, 280, "#c2a07a"), (1390, 210, 250, "#b48a64")]):
        y = 460 - h
        teile.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{farbe}" stroke="#3a2410" stroke-width="4"/>'
                     f'<path d="M{x - 10} {y}l{w / 2 + 10} -{80 + i * 6} {w / 2 + 10} {80 + i * 6}Z" fill="#7a3a24" stroke="#3a2410" stroke-width="4"/>')
    teile.append('<rect y="440" width="1600" height="460" fill="url(#pflaster)"/>')
    # Drachenhändler: Zelt und Gehege links
    teile.append('<path d="M40 470l250-150 250 150Z" fill="#a83a28" stroke="#3a1a0c" stroke-width="4"/>'
                 '<path d="M90 470h400v90H90Z" fill="#7a5532" stroke="#3a1a0c" stroke-width="4"/>' + beschriftung(290, 420, "Drachenhändler"))
    # Gehege: hintere Latten dünn und dunkel, vordere Latten mit Pfosten (liegen vor den Drachen: Prioritätsmaske)
    teile.append('<path d="M60 610h520M60 650h520M60 600v80M580 600v80" stroke="#4a2e18" stroke-width="5" stroke-opacity=".8"/>'
                 '<path d="M40 720h560M40 760h560" stroke="#6b4a2b" stroke-width="9"/>'
                 '<path d="M40 700v90M600 700v90M320 712v76" stroke="#5a3a1e" stroke-width="12"/>')
    for x in (150, 330, 500):
        teile.append(bodenmarke(x, 745, "Gehege", 150))
    # Feinmechaniker mit Schaufenster
    teile.append(moebel(620, 230, 300, 360, "", "#d8c4a0", 4)
                 + '<rect x="650" y="380" width="240" height="150" fill="#2a3a44" stroke="#3a2410" stroke-width="8"/>'
                 '<rect x="650" y="514" width="240" height="16" fill="#5a3a1e"/>' + beschriftung(770, 280, "Feinmechaniker")
                 + beschriftung(770, 560, "Schaufenster"))
    # Gesindebörse: Haus mit Bank
    teile.append(moebel(940, 250, 250, 340, "", "#c9b089", 4) + beschriftung(1065, 300, "Gesindebörse")
                 + '<rect x="930" y="650" width="280" height="22" fill="#6b4a2b" stroke="#2a1606" stroke-width="3"/>'
                 '<path d="M950 672v40M1190 672v40" stroke="#4a2e18" stroke-width="10"/>')
    # Anschlagbrett rechts
    teile.append('<path d="M1300 380v330M1500 380v330" stroke="#4a2e18" stroke-width="14"/>'
                 + moebel(1270, 330, 260, 230, "", "#a07a4a", 3) + beschriftung(1400, 600, "Anschlagbrett"))
    # Weg zurück zum Gestüt
    teile.append('<path d="M640 900l60-140h200l60 140Z" fill="#c8b48a" stroke="#6a5030" stroke-width="3" stroke-dasharray="10 8"/>'
                 + beschriftung(800, 850, "Weg zum Gestüt"))
    return svg("\n".join(teile), "Stadt · Markt")


# ------------------------------------------------------------------ Trainingsplatz (ADR 0022)

# Lage muss zu src/raeume/daten/trainingsplatz.ts passen: Panorama-Breite, Fußlinie und Mitten der vier Stellplätze.
TP_BREITE = 2800
TP_FUSS = 760
TP_MITTEN = (470, 1110, 1750, 2390)  # test/trainingsplatz.test.ts gleicht sie mit den Ankern ab
TP_STELLPLATZ = ("Präsentationsring", "Flugparcours", "Schießstand", "frei für den Kampfring")
# Größe der eingesetzten Anlagen (Bildteile) in Bühnenpixeln
ANLAGE_B, ANLAGE_H = 560, 400


def trainingsplatz() -> str:
    """Panorama im Freien: Himmel, Hügel, Wiese mit Zaun; vier abgesteckte Stellplätze (der vierte bleibt frei)."""
    b = TP_BREITE
    teile = [f'<rect width="{b}" height="900" fill="#b9d4e0"/>',
             f'<path d="M0 330c300-70 600-40 900-10s700 30 1100-20 600-10 800 20V460H0Z" fill="#94ae7a"/>',
             f'<rect y="400" width="{b}" height="500" fill="#a9c27e"/>',
             f'<path d="M0 400h{b}" stroke="#7d9660" stroke-width="6"/>']
    # Zaun hinten
    for x in range(20, b, 120):
        teile.append(f'<rect x="{x}" y="372" width="10" height="56" fill="#6b4a2b"/>')
    teile.append(f'<path d="M0 388h{b}M0 410h{b}" stroke="#7a5532" stroke-width="6"/>')
    # Weg vorn, Ausgang zur Übersicht
    teile.append(f'<path d="M0 860c600-30 1600-30 {b} -10V900H0Z" fill="#cbb98e" stroke="#8a7650" stroke-width="3" stroke-dasharray="10 8"/>'
                 + beschriftung(200, 880, "Weg zur Übersicht"))
    for i, (x, name) in enumerate(zip(TP_MITTEN, TP_STELLPLATZ), 1):
        teile.append(bodenmarke(x, TP_FUSS - 30, f"Stellplatz {i}: {name}", ANLAGE_B))
    return svg("\n".join(teile), "Trainingsplatz (leer, Anlagen werden eingesetzt)", b, 900)


def bildteil(inhalt: str, titel: str, b: int = ANLAGE_B, h: int = ANLAGE_H) -> str:
    """Eingesetzter Bildteil mit transparentem Grund, gestricheltem Rahmen und Beschriftung „Platzhalter“."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{b}" height="{h}" viewBox="0 0 {b} {h}">\n'
        f"<title>Platzhalter: {titel}</title>\n{inhalt}\n"
        f'<rect x="3" y="3" width="{b - 6}" height="{h - 6}" rx="8" fill="none" stroke="#e8c060" stroke-width="3" stroke-dasharray="12 8"/>'
        f'<g font-family="Georgia, serif"><rect x="14" y="14" width="{max(220, 24 + 11 * len(titel))}" height="50" rx="5" fill="#2a1a0c" fill-opacity=".75"/>'
        '<text x="26" y="34" font-size="13" fill="#e8c060" letter-spacing="2">PLATZHALTER</text>'
        f'<text x="26" y="54" font-size="17" fill="#fff1c8">{titel}</text></g>\n</svg>\n'
    )


def praesentationsring(stufe: int) -> str:
    teile = []
    if stufe == 2:
        # Tribüne und Richterpult hinten
        teile.append('<path d="M70 200h420l-30-70H100Z" fill="#8a6a44" stroke="#3a2410" stroke-width="3"/>'
                     '<path d="M85 175h390M95 152h370" stroke="#5a3a1e" stroke-width="4"/>'
                     '<rect x="250" y="95" width="60" height="40" fill="#6b4a2b" stroke="#3a2410" stroke-width="3"/>')
    teile.append('<ellipse cx="280" cy="300" rx="250" ry="88" fill="#e2cc96" stroke="#3a2410" stroke-width="3"/>'
                 '<ellipse cx="280" cy="300" rx="235" ry="78" fill="none" stroke="#7a5532" stroke-width="10"/>')
    for i in range(14):
        w = math.pi * 2 * i / 14
        x, y = 280 + 238 * math.cos(w), 300 + 80 * math.sin(w)
        teile.append(f'<rect x="{x - 4:.0f}" y="{y - 26:.0f}" width="8" height="28" fill="#5a3a1e"/>')
    name = "Präsentationsring" if stufe == 1 else "Schauring mit Tribüne"
    return bildteil("".join(teile), f"{name} (Stufe {stufe})")


def flugparcours(stufe: int) -> str:
    teile = ['<path d="M20 390c120-40 240-60 520-70v70Z" fill="#9b8e78" stroke="#5d564b" stroke-width="3"/>']
    masten = [(110, 330), (250, 310), (400, 300)] if stufe == 1 else [(80, 330), (190, 300), (300, 290), (410, 270), (510, 250)]
    hoehe = 170 if stufe == 1 else 250
    if stufe == 2:
        teile.append('<path d="M300 330l240-140v200H260Z" fill="#8a7f6a" stroke="#5d564b" stroke-width="3"/>')
    for i, (x, y) in enumerate(masten):
        farbe = ["#b03a2a", "#2a5a8a", "#c8a030"][i % 3]
        teile.append(f'<path d="M{x} {y}V{y - hoehe}" stroke="#4a2e18" stroke-width="8"/>'
                     f'<path d="M{x + 4} {y - hoehe}l60 18-60 18Z" fill="{farbe}" stroke="#3a2410" stroke-width="2"/>')
    name = "Flugparcours" if stufe == 1 else "Großer Flugparcours"
    return bildteil("".join(teile), f"{name} (Stufe {stufe})")


def schiessstand(stufe: int) -> str:
    teile = ['<path d="M30 390l120-140h300l90 140Z" fill="#c9b47e" stroke="#7a6a40" stroke-width="3"/>']
    scheiben = [(200, 250), (290, 245), (380, 250)] if stufe == 1 else [(170, 250), (250, 240), (330, 235), (410, 240)]
    for x, y in scheiben:
        teile.append(f'<path d="M{x} {y}v-20" stroke="#4a2e18" stroke-width="5"/>'
                     f'<circle cx="{x}" cy="{y - 50}" r="32" fill="#e8d8a0" stroke="#3a2410" stroke-width="3"/>'
                     f'<circle cx="{x}" cy="{y - 50}" r="18" fill="none" stroke="#b03a2a" stroke-width="5"/>'
                     f'<circle cx="{x}" cy="{y - 50}" r="5" fill="#b03a2a"/>')
    # Bank mit Tonkrügen vorn
    teile.append('<rect x="70" y="330" width="170" height="14" fill="#6b4a2b" stroke="#3a2410" stroke-width="2"/>')
    for x in (95, 135, 175, 215):
        teile.append(f'<path d="M{x - 12} 330c-6-30 6-38 12-38s18 8 12 38Z" fill="#b0643a" stroke="#3a2410" stroke-width="2"/>')
    if stufe == 2:
        for x in (470, 520):
            teile.append(f'<path d="M{x} 330V180" stroke="#4a2e18" stroke-width="6"/><path d="M{x} 182l38 10-38 10Z" fill="#e8e0d0" stroke="#3a2410" stroke-width="2"/>')
    name = "Schießstand" if stufe == 1 else "Großer Schießstand"
    return bildteil("".join(teile), f"{name} (Stufe {stufe})")


def hof_trainingsplatz() -> str:
    """Trainingsplatz auf der Übersicht: kleines umzäuntes Feld mit Ring, Mast und Scheibe (Kartenmaßstab)."""
    inhalt = ('<path d="M10 140l40-90h160l40 90Z" fill="#c8c08a" stroke="#5a4a2a" stroke-width="3"/>'
              '<ellipse cx="95" cy="110" rx="45" ry="16" fill="#e2cc96" stroke="#5a3a1e" stroke-width="3"/>'
              '<path d="M170 120V60" stroke="#4a2e18" stroke-width="4"/><path d="M172 60l24 7-24 7Z" fill="#b03a2a"/>'
              '<circle cx="215" cy="95" r="12" fill="#e8d8a0" stroke="#b03a2a" stroke-width="3"/>')
    return bildteil(inhalt, "Trainingsplatz", 260, 150)


# ------------------------------------------------------------------ Trophäenzimmer (ADR 0023)

# Lage muss zu src/raeume/daten/trophaeenzimmer.ts passen (test/trophaeenzimmer.test.ts gleicht Raster und Rahmen ab).
TZ_BREITE = 2600
TZ_BODEN = 790
# Maße je Kontor-Stufe wie im Kern (TROPHAEENZIMMER_STUFEN): Pokalschrank (Spalten, Zeilen), Vitrine (Spalten, Zeilen), Rahmen
TZ_STUFEN = {1: ((4, 2), (4, 2), 4), 2: ((4, 3), (5, 3), 6), 3: ((5, 4), (6, 4), 9)}
TZ_ZELLE = {"pokalschrank": (100, 150), "vitrine": (80, 80)}
TZ_RASTER = {"pokalschrank": (560, 740), "vitrine": (1240, 700)}  # Mitte, Unterkante
TZ_WAND = dict(mitte=2000, rahmen_b=120, rahmen_h=148, abstand=150, unten=430, reihe_h=170)
TZ_SCHUBLADENSCHRANK = (1680, 600, 2320, 800)
TZ_TRUHE = (2330, 700, 2550, 860)
TZ_TUER = (60, 230, 240, 800)
TZ_WANDSTUECKE = {"meisterurkunde": (905, 400, 140)}  # Unterkante, Höhe


def tz_raster(moebel: str, spalten: int, zeilen: int) -> tuple[float, float, float, float]:
    zb, zh = TZ_ZELLE[moebel]
    mitte, unten = TZ_RASTER[moebel]
    b, h = spalten * zb, zeilen * zh
    return mitte - b / 2, unten - h, b, h


def tz_rahmen(zahl: int) -> list[tuple[float, float]]:
    w = TZ_WAND
    oben = (zahl + 1) // 2

    def reihe(n: int, y: float) -> list[tuple[float, float]]:
        return [(w["mitte"] + (i - (n - 1) / 2) * w["abstand"], y) for i in range(n)]

    return reihe(oben, w["unten"] - w["reihe_h"]) + reihe(zahl - oben, w["unten"])


def helle_stelle(x: float, y_unten: float, b: float, h: float, attr: str = "") -> str:
    """Helle Stelle an der Wand mit Haken: Hier hängt etwas oder wird etwas hängen (leere Plätze verraten nicht, was)."""
    return (f'<rect {attr}x="{x - b / 2:g}" y="{y_unten - h:g}" width="{b:g}" height="{h:g}" fill="#f0d8b0" fill-opacity=".22" '
            'stroke="#f0d8b0" stroke-opacity=".35" stroke-width="2" stroke-dasharray="6 6"/>'
            f'<circle cx="{x:g}" cy="{y_unten - h - 10:g}" r="5" fill="#c8a050" stroke="#2a1606" stroke-width="2"/>')


def trophaeenzimmer(stufe: int) -> str:
    """Feierlicher Raum: dunkelrote Wand über dunkler Täfelung, Dielen; Möbel in der Größe der Stufe."""
    (ps, pz), (vs, vz), rahmen = TZ_STUFEN[stufe]
    b = TZ_BREITE
    name = {1: "Stube", 2: "Arbeitszimmer", 3: "Bibliothek"}[stufe]
    teile = [f'<rect width="{b}" height="{TZ_BODEN}" fill="#6a2a24"/>',
             f'<rect y="520" width="{b}" height="{TZ_BODEN - 520}" fill="#4a2e18"/>',
             f'<path d="M0 520h{b}" stroke="#c8a050" stroke-width="6"/>',
             f'<rect y="{TZ_BODEN}" width="{b}" height="{900 - TZ_BODEN}" fill="url(#dielen)"/>',
             f'<rect y="{TZ_BODEN - 8}" width="{b}" height="14" fill="#2a1606"/>',
             f'<rect width="{b}" height="46" fill="#2a1606"/>']
    for x in range(260, b, 520):
        teile.append(f'<rect x="{x}" y="46" width="34" height="{TZ_BODEN - 46}" fill="#3a2010" fill-opacity=".6"/>')
    # Tür zurück ins Kontor
    x0, y0, x1, y1 = TZ_TUER
    teile.append(moebel(x0, y0, x1 - x0, y1 - y0, "Tür zum Kontor", "#5a3a1e", 4)
                 + f'<circle cx="{x1 - 30}" cy="{(y0 + y1) / 2}" r="9" fill="#c8a050" stroke="#2a1606" stroke-width="2"/>')
    # Pokalschrank: Fächer übereinander, jedes so hoch wie eine Zelle; die Unterkante bleibt stehen
    x, y, w, h = tz_raster("pokalschrank", ps, pz)
    zb, zh = TZ_ZELLE["pokalschrank"]
    teile.append(f'<path d="M{x - 30:g} {y - 20:g}h{w + 60:g}l-10 -24h{-(w + 40):g}Z" fill="#5a3a1e" stroke="#2a1606" stroke-width="3"/>'
                 f'<rect x="{x - 20:g}" y="{y - 20:g}" width="{w + 40:g}" height="{TZ_BODEN + 10 - (y - 20):g}" rx="4" fill="#5a3a1e" stroke="#2a1606" stroke-width="3"/>'
                 f'<rect data-raster="pokalschrank" x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="#2a1a10"/>'
                 f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="#c8dce0" fill-opacity=".12"/>')
    for z in range(pz):
        teile.append(f'<rect x="{x:g}" y="{y + (z + 1) * zh:g}" width="{w:g}" height="10" fill="#7a5532" stroke="#2a1606" stroke-width="2"/>')
    teile.append(beschriftung(x + w / 2, y - 34, "Pokalschrank") + beschriftung(x + w / 2, TZ_BODEN - 20, f"{ps} × {pz} Plätze, oben große Stücke"))
    # Wandstücke: helle Stelle mit Haken an ihrem festen Platz
    for wid, (wx, wy, wh) in TZ_WANDSTUECKE.items():
        teile.append(helle_stelle(wx, wy, wh * 0.8, wh, f'data-wandstueck="{wid}" ') + beschriftung(wx, wy + 24, "Wandstück"))
    # Vitrine: Glaskasten mit Samtrückwand, Felder als feines Raster, auf Beinen
    x, y, w, h = tz_raster("vitrine", vs, vz)
    zb, zh = TZ_ZELLE["vitrine"]
    unten = y + h
    teile.append(f'<rect x="{x - 20:g}" y="{y - 20:g}" width="{w + 40:g}" height="{h + 40:g}" rx="4" fill="#5a3a1e" stroke="#2a1606" stroke-width="3"/>'
                 f'<rect data-raster="vitrine" x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="#2e2440"/>')
    for i in range(1, vs):
        teile.append(f'<path d="M{x + i * zb:g} {y:g}v{h:g}" stroke="#fff1c8" stroke-opacity=".12" stroke-width="1.5" stroke-dasharray="4 6"/>')
    for i in range(1, vz):
        teile.append(f'<path d="M{x:g} {y + i * zh:g}h{w:g}" stroke="#fff1c8" stroke-opacity=".12" stroke-width="1.5" stroke-dasharray="4 6"/>')
    teile.append(f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="#c8dce0" fill-opacity=".1" stroke="#e8f0f0" stroke-opacity=".4" stroke-width="2"/>')
    for lx in (x - 10, x + w + 2):
        teile.append(f'<rect x="{lx:g}" y="{unten + 20:g}" width="8" height="{TZ_BODEN + 4 - unten - 20:g}" fill="#4a2e18"/>')
    teile.append(beschriftung(x + w / 2, y - 34, "Vitrine") + beschriftung(x + w / 2, TZ_BODEN - 20, f"{vs} × {vz} Felder"))
    # Erinnerungswand: helle Stellen mit Haken, darunter der Schubladenschrank mit dem Ehrenplatz
    w_ = TZ_WAND
    for i, (rx, ry) in enumerate(tz_rahmen(rahmen), 1):
        teile.append(helle_stelle(rx, ry, w_["rahmen_b"], w_["rahmen_h"], f'data-rahmen="{i}" '))
    teile.append(beschriftung(w_["mitte"] - 230, 478, f"Erinnerungswand ({rahmen} Rahmen)"))
    sx0, sy0, sx1, sy1 = TZ_SCHUBLADENSCHRANK
    teile.append(moebel(sx0, sy0, sx1 - sx0, sy1 - sy0, "", "#3a2010", 3))
    for i in range(3):
        dy = sy0 + 40 + i * 52
        teile.append(f'<rect x="{sx0 + 24}" y="{dy}" width="{sx1 - sx0 - 48}" height="40" fill="none" stroke="#c8a050" stroke-opacity=".5" stroke-width="2"/>'
                     f'<circle cx="{(sx0 + sx1) / 2}" cy="{dy + 20}" r="5" fill="#c8a050"/>')
    teile.append(beschriftung((sx0 + sx1) / 2, sy1 - 18, "Schubladenschrank") + bodenmarke(w_["mitte"], sy0, "Ehrenplatz", 150))
    # Truhe vorn rechts
    tx0, ty0, tx1, ty1 = TZ_TRUHE
    teile.append(f'<path d="M{tx0} {ty0 + 40}h{tx1 - tx0}v{ty1 - ty0 - 40}h{-(tx1 - tx0)}Z" fill="#7a4a22" stroke="#2a1606" stroke-width="4"/>'
                 f'<path d="M{tx0 - 6} {ty0 + 40}c0-56 {tx1 - tx0 + 12}-56 {tx1 - tx0 + 12} 0Z" fill="#8a5a2a" stroke="#2a1606" stroke-width="4"/>'
                 f'<rect x="{(tx0 + tx1) / 2 - 15}" y="{ty0 + 56}" width="30" height="34" fill="#e8c060" stroke="#2a1606" stroke-width="3"/>'
                 + beschriftung((tx0 + tx1) / 2, ty1 - 30, "Truhe"))
    return svg("\n".join(teile), f"Trophäenzimmer · Stufe {stufe} (Kontor: {name})", b, 900)


# Tür ins Trophäenzimmer an der rechten Seitenwand des Kontors (Weltkoordinaten x 2190 … 2410, y 195 … 840; Anker `tuer`
# in src/raeume/daten/kontor.ts: Mitte der Unterkante 2300, 840, Höhe 645). Ecken in der Flucht von Boden und Täfelung.
KT_LINKS, KT_OBEN, KT_B, KT_H = 2190, 195, 220, 645
KT_ECKEN = ((2200, 203), (2400, 217), (2400, 832), (2200, 734))


def kontor_tuer() -> str:
    pkt = [(x - KT_LINKS, y - KT_OBEN) for x, y in KT_ECKEN]
    pfad = "M" + " L".join(f"{x} {y}" for x, y in pkt) + "Z"
    (ax, ay), (bx, by), (cx, cy), (dx, dy) = pkt
    innen = [(ax + 20, ay + 26), (bx - 20, by + 26), (cx - 20, cy - 6), (dx + 20, dy - 4)]
    pfad_innen = "M" + " L".join(f"{x:g} {y:g}" for x, y in innen) + "Z"
    teile = (f'<path d="{pfad}" fill="#5a3a1e" stroke="#2a1606" stroke-width="5"/>'
             f'<path d="{pfad_innen}" fill="#7a4a22" stroke="#2a1606" stroke-width="3"/>'
             f'<circle cx="{ax + 40}" cy="{(ay + dy) / 2 + 30}" r="9" fill="#c8a050" stroke="#2a1606" stroke-width="2"/>'
             f'<path d="{pfad}" fill="none" stroke="#e8c060" stroke-width="3" stroke-dasharray="12 8"/>'
             '<g font-family="Georgia, serif"><rect x="24" y="250" width="172" height="62" rx="5" fill="#2a1a0c" fill-opacity=".8"/>'
             '<text x="110" y="273" text-anchor="middle" font-size="13" fill="#e8c060" letter-spacing="2">PLATZHALTER</text>'
             '<text x="110" y="297" text-anchor="middle" font-size="15" fill="#fff1c8">Tür: Trophäenzimmer</text></g>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{KT_B}" height="{KT_H}" viewBox="0 0 {KT_B} {KT_H}">\n'
            f"<title>Platzhalter: Tür ins Trophäenzimmer</title>\n{teile}\n</svg>\n")


# ------------------------------------------------------------------ Wandkarte im Kontor (Fenster `karte`)

# Lage der Ausflugsziele, des Gestüts und der Stadt als Anteil des Bildes; dieselben Werte in src/lib/karte.ts
# (`ZIEL_LAGE`, `GESTUET_LAGE`, `STADT_LAGE`), dort gelten sie. Die Skizze zeigt nur Umrisse und Geländeformen, keine
# Namen der Ziele: Bekannte Ziele setzt die App darüber, unbekannte bleiben weiß.
KA_B, KA_H = 1200, 900
KA_ZIELE = {"wald": (0.33, 0.42), "kueste": (0.17, 0.7), "bergsee": (0.63, 0.27), "ruinen": (0.74, 0.56),
            "wolkenkamm": (0.86, 0.16), "nebelinseln": (0.08, 0.2)}
KA_GESTUET, KA_STADT = (0.48, 0.6), (0.58, 0.78)


def kontor_karte() -> str:
    def p(u: float, v: float) -> tuple[float, float]:
        return u * KA_B, v * KA_H

    tinte, land, see = "#4a3420", "#efe2bf", "#bcd0c8"
    teile = [f'<rect width="{KA_B}" height="{KA_H}" fill="{see}"/>']
    # Küstenlinie: das Land im Osten, im Westen das Meer mit Inseln
    kueste = "M260 0 C230 120 300 210 250 330 C200 450 120 520 190 640 C240 730 170 820 210 900 L1200 900 L1200 0 Z"
    teile.append(f'<path d="{kueste}" fill="{land}" stroke="{tinte}" stroke-width="3"/>')
    teile.append(f'<path d="{kueste}" fill="none" stroke="{tinte}" stroke-opacity=".25" stroke-width="14" transform="translate(-8 0)"/>')
    for (u, v), r in ((KA_ZIELE["nebelinseln"], 46), ((0.13, 0.31), 26), ((0.05, 0.33), 18)):
        x, y = p(u, v)
        teile.append(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{r * 1.4:.0f}" ry="{r:.0f}" fill="{land}" stroke="{tinte}" stroke-width="2.5"/>')
    # Wald: Bäumchen
    wx, wy = p(*KA_ZIELE["wald"])
    for dx, dy in ((-50, -20), (-15, -40), (25, -18), (-40, 20), (5, 10), (45, 25), (-10, 45)):
        x, y = wx + dx, wy + dy
        teile.append(f'<path d="M{x} {y - 18} l-11 22 h22 Z M{x} {y + 4} v8" fill="#9fb17a" stroke="{tinte}" stroke-width="2"/>')
    # Bergsee zwischen Bergen, Wolkenkamm als Gebirgskette im Nordosten
    bx, by = p(*KA_ZIELE["bergsee"])
    teile.append(f'<ellipse cx="{bx}" cy="{by}" rx="48" ry="26" fill="{see}" stroke="{tinte}" stroke-width="2.5"/>')
    for (u, v) in ((0.56, 0.2), (0.71, 0.21), (0.78, 0.12), (0.86, 0.09), (0.93, 0.14), (0.9, 0.24)):
        x, y = p(u, v)
        teile.append(f'<path d="M{x - 34:.0f} {y + 22:.0f} L{x:.0f} {y - 26:.0f} L{x + 34:.0f} {y + 22:.0f}" fill="#d9ccb0" stroke="{tinte}" stroke-width="2.5"/>')
    # Ruinen: Hügel
    rx, ry = p(*KA_ZIELE["ruinen"])
    teile.append(f'<path d="M{rx - 70} {ry + 25} Q{rx} {ry - 45} {rx + 70} {ry + 25}" fill="#e3d3a8" stroke="{tinte}" stroke-width="2.5"/>')
    # Wege vom Gestüt
    gx, gy = p(*KA_GESTUET)
    sx, sy = p(*KA_STADT)
    teile.append(f'<path d="M{gx} {gy} Q{gx + 40} {gy + 60} {sx} {sy}" fill="none" stroke="{tinte}" stroke-width="2.5" stroke-dasharray="10 7"/>')
    for u, v in (KA_ZIELE["wald"], KA_ZIELE["kueste"], KA_ZIELE["bergsee"], KA_ZIELE["ruinen"]):
        x, y = p(u, v)
        teile.append(f'<path d="M{gx} {gy} L{x:.0f} {y:.0f}" fill="none" stroke="{tinte}" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 8"/>')
    # Gestüt und Stadt (die Namen setzt die App)
    teile.append(f'<rect x="{gx - 22}" y="{gy - 16}" width="44" height="32" fill="#c9a36a" stroke="{tinte}" stroke-width="2.5"/>')
    teile.append(f'<path d="M{sx - 30} {sy + 14} v-24 h14 v-10 h10 v10 h12 v-16 h10 v16 h14 v24 Z" fill="#c9a36a" stroke="{tinte}" stroke-width="2.5"/>')
    # Windrose
    teile.append(f'<g transform="translate(1110 800)" stroke="{tinte}" stroke-width="2.5" fill="none"><circle r="38"/>'
                 '<path d="M0 -52 L8 0 L0 52 L-8 0 Z M-52 0 L0 -8 L52 0 L0 8 Z" fill="#efe2bf"/></g>'
                 f'<text x="1110" y="738" text-anchor="middle" font-family="Georgia, serif" font-size="26" fill="{tinte}">N</text>')
    # Rahmenlinie
    teile.append(f'<rect x="10" y="10" width="{KA_B - 20}" height="{KA_H - 20}" fill="none" stroke="{tinte}" stroke-width="3"/>')
    return svg("\n".join(teile), "Wandkarte im Kontor (Grundkarte)", KA_B, KA_H)


# ------------------------------------------------------------------ Labor: Werkecke mit Werkbank und Esse (Teil 3)

# Das Labor ist ein Panorama: links das gemalte Laborbild (Welt-x 0 … 1600, links mit Seitenreserve), rechts die
# Werkecke (Welt-x 1600 … 2300). Lage muss zu src/raeume/daten/labor.ts passen (`LABOR_BREITE`, `WERKECKE`, Anker
# `werkbank`); test/raeume.test.ts gleicht Breite und Anker ab. Bodenlinie der Rückwand je Stufe nach dem Laborbild.
WE_B, WE_H = 700, 900
WE_RUECKWAND = {1: 560, 2: 570, 3: 690}
WE_WERKBANK = {1: (350, 800), 2: (350, 805), 3: (350, 850)}  # Fuß der Werkbank in der Werkecke (x relativ zu 1600)
WB_B, WB_H = 560, 420


def werkecke(stufe: int) -> str:
    """Rechte Fortsetzung des Labors: Wand mit Abzug für die Esse, Dielenboden, freie Stellfläche für die Werkbank."""
    boden = WE_RUECKWAND[stufe]
    x, y = WE_WERKBANK[stufe]
    teile = [
        f'<rect width="{WE_B}" height="{boden}" fill="url(#stein)"/>',
        f'<rect y="{boden}" width="{WE_B}" height="{WE_H - boden}" fill="url(#dielen)"/>',
        f'<path d="M0 {boden}h{WE_B}" stroke="#3a2410" stroke-width="5"/>',
        # Rauchabzug über der Esse und ein Fenster
        f'<path d="M{x + 60} 0v{boden - 330}l60 -40h80l60 40v-{boden - 330}" fill="#6b5a4a" stroke="#2a1606" stroke-width="3"/>',
        f'<rect x="60" y="{boden - 360}" width="140" height="190" rx="70" fill="#cfe0e8" stroke="#3a2410" stroke-width="5"/>',
        bodenmarke(x, y - 20, "Stellfläche: Werkbank mit Esse", 420),
    ]
    return svg("\n".join(teile), f"Labor · Werkecke (Stufe {stufe})", WE_B, WE_H)


def werkbank() -> str:
    """Werkbank mit Schraubstock und Werkzeug, rechts die Esse mit Blasebalg; transparenter Grund."""
    teile = (
        # Werkbank links
        '<rect x="20" y="230" width="300" height="40" fill="#7a5532" stroke="#2a1606" stroke-width="3"/>'
        '<path d="M40 270v130M300 270v130M40 360h260" stroke="#5a3a1e" stroke-width="12"/>'
        '<rect x="60" y="196" width="50" height="34" fill="#6a6a6a" stroke="#2a1606" stroke-width="3"/>'
        '<path d="M150 228l40-60M200 228l10-70M240 228l30-50" stroke="#4a4a4a" stroke-width="7"/>'
        # Esse rechts: gemauert, mit Glut und Blasebalg
        '<path d="M340 400V210h200v190Z" fill="#8a8172" stroke="#2a1606" stroke-width="3"/>'
        '<rect x="360" y="190" width="160" height="30" fill="#6b5a4a" stroke="#2a1606" stroke-width="3"/>'
        '<ellipse cx="440" cy="190" rx="60" ry="12" fill="#e8742a" stroke="#2a1606" stroke-width="2"/>'
        '<path d="M380 120l60 -100l60 100Z" fill="#6b5a4a" stroke="#2a1606" stroke-width="3"/>'
        '<path d="M520 300l30 -20v50Z" fill="#a0784a" stroke="#2a1606" stroke-width="2"/>'
    )
    return bildteil(teile, "Werkbank mit Esse", WB_B, WB_H)


def main() -> None:
    ZIEL.mkdir(parents=True, exist_ok=True)
    dateien = {
        "bruthaus/bruthaus-1.svg": bruthaus(1), "bruthaus/bruthaus-2.svg": bruthaus(2), "bruthaus/bruthaus-3.svg": bruthaus(3),
        "kontor/kontor-1.svg": kontor(1), "kontor/kontor-2.svg": kontor(2), "kontor/kontor-3.svg": kontor(3),
        "stadt/stadt.svg": stadt(),
        "trainingsplatz/trainingsplatz.svg": trainingsplatz(),
        **{f"trainingsplatz/{name}-{s}.svg": f(s) for name, f in (("praesentationsring", praesentationsring), ("flugparcours", flugparcours),
                                                                  ("schiessstand", schiessstand)) for s in (1, 2)},
        "hof/trainingsplatz.svg": hof_trainingsplatz(),
        **{f"trophaeenzimmer/trophaeenzimmer-{s}.svg": trophaeenzimmer(s) for s in TZ_STUFEN},
        "kontor/tuer-trophaeenzimmer.svg": kontor_tuer(),
        "kontor/karte.svg": kontor_karte(),
        **{f"labor/werkecke-{s}.svg": werkecke(s) for s in (1, 2, 3)},
        "labor/werkbank.svg": werkbank(),
    }
    for name, text in dateien.items():
        pfad = ZIEL / name
        pfad.parent.mkdir(parents=True, exist_ok=True)
        pfad.write_text(text, encoding="utf-8")
        print(f"{pfad.relative_to(ZIEL.parent)}: {len(text) // 1024} KB")


if __name__ == "__main__":
    main()
