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


# ------------------------------------------------------------------ Trophäenzimmer


def _tz_layout():
    """layout.TROPHAEENZIMMER aus werkzeuge/raeume (eine Wahrheit für Raumdaten, Skizzen der Erzeugung und Platzhalter)."""
    import sys  # noqa: PLC0415
    sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "werkzeuge" / "raeume"))
    import layout  # noqa: PLC0415
    return layout


moebel_ = moebel   # die Möbel eines Abschnitts heißen unten `moebel`

# Tapete je Stufe (ADR 0025): Rot als Ausgangston, mit dem Ausbau tiefer und reicher; Gold wird mehr
_TZ_TAPETE = {1: "#963e3a", 2: "#842c30", 3: "#741e2a"}
_TZ_STUFE = {1: "Grundzimmer", 2: "mit Pilastern und Fries", 3: "mit Kassettendecke"}


def trophaeenzimmer(abschnitt: str, stufe: int) -> str:
    """Ein Abschnitt des Trophäenzimmers je Kontor-Stufe (ADR 0025), nach layout.TROPHAEENZIMMER: Wand, Täfelung,
    Dielen, die Möbel des Abschnitts leer und beschriftet, die neutralen Ränder an den Abschnittsgrenzen gestrichelt.
    Keine Plätze: keine Rahmen, Haken oder hellen Stellen (die App zeigt freie Plätze nur beim Zeigen)."""
    L = _tz_layout()
    TZ = L.TROPHAEENZIMMER
    _, B, moebel = L.tz_abschnitt(abschnitt)
    an = TZ["anschluss"]
    d, t, b, rand = an["decke"], an["taefelung"], an["fussleiste"], an["rand"]
    gold, nuss, dunkel, holz = "#c8a050", "#644028", "#4a2e1a", "#8e5c34"
    teile = [f'<rect width="{B}" height="{t}" fill="{_TZ_TAPETE[stufe]}"/>',
             f'<rect y="{t}" width="{B}" height="{b - t}" fill="{nuss}"/>',
             f'<rect y="{b}" width="{B}" height="{900 - b}" fill="url(#dielen)"/>',
             f'<rect width="{B}" height="{d}" fill="{dunkel}"/><rect y="{d}" width="{B}" height="10" fill="{gold}"/>',
             f'<rect y="{t - 4}" width="{B}" height="12" fill="{gold}"/><rect y="{b - 6}" width="{B}" height="12" fill="{dunkel}"/>']
    for x in range(rand, B - rand, 220):
        teile.append(f'<rect x="{x + 20}" y="{t + 40}" width="180" height="{b - t - 80}" fill="none" stroke="{dunkel}" stroke-width="4"/>')
    if stufe >= 2:
        teile.append(f'<rect y="{d + 30}" width="{B}" height="6" fill="{gold}"/>')
        for px in (rand + 10, B - rand - 30):
            teile.append(f'<rect x="{px}" y="{d + 36}" width="20" height="{t - d - 40}" fill="{gold}" fill-opacity=".8"/>')
    if stufe >= 3:
        for x in range(rand, B - rand, 120):
            teile.append(f'<rect x="{x + 10}" y="8" width="90" height="30" fill="none" stroke="{gold}" stroke-width="4"/>')
    if "tuer" in moebel:
        x0, y0, x1, y1 = moebel["tuer"]
        teile.append(moebel_(x0, y0, x1 - x0, y1 - y0, "Tür ins Kontor", holz))
    if "pokalschrank" in moebel:
        x0, y0, x1, y1 = L.tz_raster("pokalschrank", stufe, abschnitt)
        teile.append(f'<rect x="{x0 - 22}" y="{y0 - 50}" width="{x1 - x0 + 44}" height="{b + 4 - y0 + 50}" fill="{holz}" stroke="#2a1606" stroke-width="3"/>'
                     f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" fill="{dunkel}"/>')
        y = y0
        for h in L.tz_zeilen("pokalschrank", TZ["stufen"][stufe]["pokalschrank"][1]):
            y += h
            teile.append(f'<rect x="{x0}" y="{y - 8}" width="{x1 - x0}" height="14" fill="{holz}"/>')
        teile.append(beschriftung((x0 + x1) / 2, y0 - 26, "Pokalschrank (oberstes Fach hoch)"))
    if "vitrine" in moebel:
        x0, y0, x1, y1 = L.tz_raster("vitrine", stufe, abschnitt)
        teile.append(f'<rect x="{x0 - 20}" y="{y0 - 40}" width="{x1 - x0 + 40}" height="{y1 - y0 + 80}" fill="{holz}" stroke="#2a1606" stroke-width="3"/>'
                     f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" fill="#34406e"/>'
                     f'<path d="M{x0 - 14} {y1 + 40}v{b + 20 - y1 - 40}M{x1 + 14} {y1 + 40}v{b + 20 - y1 - 40}" stroke="{dunkel}" stroke-width="16"/>'
                     + beschriftung((x0 + x1) / 2, y0 - 20, "Vitrine (Samt)"))
    if "podeste" in moebel:
        mitten, boden = moebel["podeste"]
        pb, ph = TZ["podest"]
        for i, mx in enumerate(mitten[stufe - 1]):
            teile.append(f'<rect x="{mx - pb / 2}" y="{boden - ph}" width="{pb}" height="20" fill="{dunkel}"/>'
                         f'<rect x="{mx - pb / 2 + 14}" y="{boden - ph + 20}" width="{pb - 28}" height="{ph - 44}" fill="{holz}" stroke="#2a1606" stroke-width="3"/>'
                         f'<rect x="{mx - pb / 2}" y="{boden - 24}" width="{pb}" height="24" fill="{dunkel}"/>'
                         + beschriftung(mx, boden - ph / 2, f"Podest {i + 1}"))
    if "schubladenschrank" in moebel:
        x0, y0, x1, y1 = moebel["schubladenschrank"]
        teile.append(moebel_(x0, y0, x1 - x0, y1 - y0, "Schubladenschrank", "#5a3820"))
    if "truhe" in moebel:
        x0, y0, x1, y1 = moebel["truhe"]
        teile.append(f'<path d="M{x0} {y0 + 50}h{x1 - x0}v{y1 - y0 - 50}h{x0 - x1}Z" fill="{holz}" stroke="#2a1606" stroke-width="4"/>'
                     f'<path d="M{x0 - 4} {y0 + 50}c0-64 {x1 - x0 + 8}-64 {x1 - x0 + 8} 0Z" fill="#9a6a3a" stroke="#2a1606" stroke-width="4"/>'
                     + beschriftung((x0 + x1) / 2, y1 - 30, "Truhe (an der Wand)"))
    if "erinnerungswand" in moebel:
        mx, unten = moebel["erinnerungswand"]
        oben = unten - TZ["rahmen"]["reihe_h"] - TZ["rahmen"]["h"]
        teile.append(beschriftung(mx, (oben + unten) / 2, "Erinnerungswand (leer – keine Rahmen gemalt)"))
    for x in (0, B - rand):                                                    # neutrale Ränder an den Grenzen
        teile.append(f'<rect x="{x}" y="0" width="{rand}" height="900" fill="#fff1c8" fill-opacity=".08" '
                     'stroke="#fff1c8" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 8"/>')
    return svg("\n".join(teile), f"Trophäenzimmer · {abschnitt} · Stufe {stufe} ({_TZ_STUFE[stufe]})", B, 900)


# ------------------------------------------------------------------ Labor: Werkecke mit Werkbank und Esse (Teil 3)


def bildteil(inhalt: str, titel: str, b: int, h: int) -> str:
    """Eingesetzter Bildteil mit transparentem Grund, gestricheltem Rahmen und Beschriftung „Platzhalter“."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{b}" height="{h}" viewBox="0 0 {b} {h}">\n'
        f"<title>Platzhalter: {titel}</title>\n{inhalt}\n"
        f'<rect x="3" y="3" width="{b - 6}" height="{h - 6}" rx="8" fill="none" stroke="#e8c060" stroke-width="3" stroke-dasharray="12 8"/>'
        f'<g font-family="Georgia, serif"><rect x="14" y="14" width="{max(220, 24 + 11 * len(titel))}" height="50" rx="5" fill="#2a1a0c" fill-opacity=".75"/>'
        '<text x="26" y="34" font-size="13" fill="#e8c060" letter-spacing="2">PLATZHALTER</text>'
        f'<text x="26" y="54" font-size="17" fill="#fff1c8">{titel}</text></g>\n</svg>\n'
    )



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
        **{f"trophaeenzimmer/{a}-{st}.svg": trophaeenzimmer(a, st) for a, st in _tz_layout().tz_bilder()},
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
