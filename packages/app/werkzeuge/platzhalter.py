"""Platzhalter-Skizzen (Blockouts) für Räume ohne gemaltes Bild – als SVG, 1600 × 900.

Die Skizzen sind bewusst schlicht und klar als Platzhalter beschriftet. Sie zeigen aber schon den Aufbau des Raums:
Wand, Bodenlinie, Möbel mit Hotspot (gestrichelt beschriftet) und die freien Flächen, auf denen das Spiel Requisiten
an Ankern einblendet. Der Asset-Agent kann sie als Referenzbild für die Bearbeitung benutzen („Blockout-Skizze“,
siehe design/oberflaeche/raumansichten.md, Befunde aus dem Spike); die Anker in src/raeume/daten/ passen dann.

Aufruf (im Wurzelverzeichnis):  python3 -I packages/app/werkzeuge/platzhalter.py
Danach das Manifest neu schreiben:  python3 -I packages/app/werkzeuge/raumbilder.py
"""

from __future__ import annotations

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
    # Arbeitswand rechts (ADR 0030): Pinnwand (Zettel setzt das Spiel) über dem Aktenschrank
    wand = moebel(1230, 110, 300, 250, "Pinnwand", "#c49a63", 4)
    wand += moebel(1250, 390, 260, 280, "Aktenschrank", "#6b4a2b", 4)
    teile.append(wand)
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


# ------------------------------------------------------------------ Arbeitswand im Kontor (ADR 0030)

# Größe der Abdeckung in Bühnenpixeln (Anker `arbeitswand` in src/raeume/daten/kontor.ts: Fuß unten Mitte, Breite b);
# Wandhöhen wie im gemalten Kontor (Täfelung ab y 465, Fußleiste 655–695, Boden darunter), oben bei Bühnen-y 92.
AW_B, AW_H, AW_OBEN = 280, 636, 92


def arbeitswand() -> str:
    """Skizze über dem gemalten Schrank, bis das Kontor neu gemalt ist: Wand, Pinnwand (leer) und Aktenschrank.

    Bleibt sichtbar als Platzhalter erkennbar (Schild, gestrichelter Rand), passt aber in Farbe und Wandhöhen zum
    gemalten Raum. Die Zettel setzt das Spiel an den Ankern `zettel-<n>` darüber."""
    y = lambda welt: welt - AW_OBEN  # noqa: E731 – Bühnen-y → Bild-y
    b = AW_B
    teile = [
        f'<rect width="{b}" height="{y(465)}" fill="#f3e7cb"/>',
        f'<rect y="{y(465)}" width="{b}" height="{y(655) - y(465)}" fill="#93724e"/>',
        *[f'<path d="M{x} {y(470)}V{y(652)}" stroke="#6e5130" stroke-width="2"/>' for x in range(20, b, 56)],
        f'<rect y="{y(462)}" width="{b}" height="8" fill="#7a5a34"/>',
        f'<rect y="{y(655)}" width="{b}" height="{y(695) - y(655)}" fill="#604827"/>',
        f'<rect y="{y(695)}" width="{b}" height="{AW_H - y(695)}" fill="#d8b47e"/>',
        # Pinnwand: Holzrahmen, Kork (ohne Zettel)
        f'<rect x="22" y="{y(112)}" width="236" height="{y(410) - y(112)}" rx="3" fill="#7a5532" stroke="#3a2410" stroke-width="3"/>',
        f'<rect x="34" y="{y(124)}" width="212" height="{y(398) - y(124)}" fill="#c49a63"/>',
        *[f'<circle cx="{40 + (k * 37) % 200}" cy="{y(130) + (k * 53) % 262}" r="1.6" fill="#8a6236" fill-opacity=".6"/>' for k in range(60)],
        # Aktenschrank: drei Schubladen mit Griff und Schildchen
        f'<rect x="46" y="{y(440)}" width="188" height="{y(722) - y(440)}" rx="3" fill="#6b4a2b" stroke="#2a1606" stroke-width="3"/>',
        f'<rect x="40" y="{y(432)}" width="200" height="12" rx="2" fill="#7a5532" stroke="#2a1606" stroke-width="2"/>',
    ]
    for i in range(3):
        oben = y(452) + i * 88
        teile.append(f'<rect x="58" y="{oben}" width="164" height="78" rx="2" fill="#7a5532" stroke="#2a1606" stroke-width="2"/>'
                     f'<rect x="122" y="{oben + 12}" width="36" height="16" fill="#efe2c2" stroke="#2a1606" stroke-width="1.5"/>'
                     f'<rect x="118" y="{oben + 40}" width="44" height="9" rx="4" fill="#c9a050" stroke="#2a1606" stroke-width="1.5"/>')
    teile.append(f'<rect x="2" y="2" width="{b - 4}" height="{AW_H - 4}" fill="none" stroke="#e8c060" stroke-width="3" stroke-dasharray="10 6"/>')
    teile.append(f'<g font-family="Georgia, serif"><rect x="8" y="{y(414)}" width="{b - 16}" height="20" rx="3" fill="#2a1a0c" fill-opacity=".72"/>'
                 f'<text x="{b / 2}" y="{y(414) + 14}" text-anchor="middle" font-size="12" fill="#e8c060" letter-spacing="1.5">'
                 'PLATZHALTER-SKIZZE</text></g>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{b}" height="{AW_H}" viewBox="0 0 {b} {AW_H}">\n'
            '<title>Platzhalter: Arbeitswand im Kontor (Pinnwand und Aktenschrank)</title>\n' + "\n".join(teile) + "\n</svg>\n")


# Zettel an der Pinnwand (Bühnenpixel b × h wie ZETTEL in src/raeume/daten/kontor.ts); doppelt so groß gezeichnet.
ZETTEL = {"zettel": (40, 52), "ausschnitt": (56, 38), "brief": (46, 60)}


def zettel(form: str) -> str:
    """Ein Zettel ohne lesbaren Text, mit Messingnadel oben in der Mitte."""
    b, h = (2 * v for v in ZETTEL[form])
    nadel = f'<circle cx="{b / 2}" cy="9" r="5" fill="#c9a050" stroke="#5a4010" stroke-width="1.5"/>'
    if form == "zettel":
        koerper = (f'<path d="M3 4H{b - 3}L{b - 5} {h - 3}H5Z" fill="#f4ecd2" stroke="#8a7a5a" stroke-width="1.5"/>'
                   + "".join(f'<path d="M12 {y}H{b - 14}" stroke="#5a5a7a" stroke-opacity=".45" stroke-width="2"/>' for y in range(26, h - 8, 11)))
    elif form == "ausschnitt":
        koerper = (f'<path d="M2 6L{b - 4} 2L{b - 2} {h - 6}L6 {h - 2}Z" fill="#e6dcc0" stroke="#7a7060" stroke-width="1.5"/>'
                   f'<rect x="10" y="12" width="{b - 22}" height="10" fill="#3a342a" fill-opacity=".7"/>'
                   + "".join(f'<path d="M10 {y}H{b - 12}" stroke="#3a342a" stroke-opacity=".35" stroke-width="2.5"/>' for y in range(32, h - 6, 7)))
    else:  # brief
        koerper = (f'<rect x="3" y="3" width="{b - 6}" height="{h - 6}" fill="#efe3c4" stroke="#8a7a5a" stroke-width="1.5"/>'
                   f'<path d="M3 {h * 0.45}H{b - 3}" stroke="#b8a882" stroke-width="1.5"/>'
                   + "".join(f'<path d="M10 {y}H{b - 12}" stroke="#4a3a2a" stroke-opacity=".4" stroke-width="2"/>' for y in range(22, int(h * 0.42), 9))
                   + f'<circle cx="{b / 2}" cy="{h * 0.72}" r="8" fill="#9a2a1c"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{b}" height="{h}" viewBox="0 0 {b} {h}">\n'
            f'<title>Platzhalter: {form} an der Pinnwand</title>\n{koerper}{nadel}\n</svg>\n')


def nadel_neu() -> str:
    """Rote Nadel über der Messingnadel eines neuen Zettels (NADEL_NEU_HOEHE = 10 Bühnenpixel, doppelt gezeichnet)."""
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24">\n'
            '<title>Platzhalter: Nadel eines neuen Zettels</title>\n'
            '<circle cx="12" cy="12" r="10" fill="#c0281c" stroke="#5a0a06" stroke-width="2"/><circle cx="9" cy="9" r="3" fill="#fff" fill-opacity=".6"/>\n'
            '</svg>\n')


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


def main() -> None:
    ZIEL.mkdir(parents=True, exist_ok=True)
    dateien = {
        "bruthaus/bruthaus-1.svg": bruthaus(1), "bruthaus/bruthaus-2.svg": bruthaus(2), "bruthaus/bruthaus-3.svg": bruthaus(3),
        "kontor/kontor-1.svg": kontor(1), "kontor/kontor-2.svg": kontor(2), "kontor/kontor-3.svg": kontor(3),
        "stadt/stadt.svg": stadt(),
        "kontor/arbeitswand.svg": arbeitswand(), "kontor/nadel-neu.svg": nadel_neu(),
        **{f"kontor/zettel-{f}.svg": zettel(f) for f in ZETTEL},
    }
    for name, text in dateien.items():
        pfad = ZIEL / name
        pfad.parent.mkdir(parents=True, exist_ok=True)
        pfad.write_text(text, encoding="utf-8")
        print(f"{pfad.relative_to(ZIEL.parent)}: {len(text) // 1024} KB")


if __name__ == "__main__":
    main()
