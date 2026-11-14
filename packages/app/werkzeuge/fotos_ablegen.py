"""Bildschirmfotos ablegen und die Übersicht schreiben: packages/app/screenshots/index.html.

1. Wandelt die Aufnahmen (JPEG) in `screenshots/raeume/` (werkzeuge/aufnehmen.mjs) und `screenshots/fenster/`
   (werkzeuge/oberflaeche.mjs) in WebP um und löscht die JPEGs.
2. Schreibt `screenshots/index.html`: alle Räume (Übersicht und Kontor als Tafel Stufe × Jahreszeit), alle Fenster normal
   und mit großer Schrift samt Prüfergebnis (pruefung.json, kontrast.json), die Formate und Füllungen, die Demo der
   Darstellung und die Vergleichsbilder der Abnahme (`screenshots/abnahme/`).

Aufruf (im Wurzelverzeichnis; werkzeuge/aufnehmen.sh ruft es am Ende auf):
    python3 -I packages/app/werkzeuge/fotos_ablegen.py [--nur-index]
"""

from __future__ import annotations

import html
import json
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image

APP = Path(__file__).resolve().parents[1]
FOTOS = APP / "screenshots"
DEMO = APP.parent / "darstellung" / "demo" / "screenshots"
QUALITAET = 80

JAHRESZEITEN = [("fruehling", "Frühling"), ("sommer", "Sommer"), ("herbst", "Herbst"), ("winter", "Winter")]
RAUM_GRUPPEN = [
    ("stall", "Stall 1–3", "Jede Box belegt: alle Arten, ein Mischling, zwei Jungtiere; fressend am Trog und dösend."),
    ("box", "Boxansicht, Nest, Sonnenwiese", "Schlafender Drache je Art, Schlüpfling im Nest, Ruheständler auf der Wiese, Box im Winter."),
    ("labor", "Labor 1–3", "Alle acht Geräte und das Personal."),
    ("bruthaus", "Bruthaus 1–3", "Panorama: Brutbereich links, Kinderstube rechts."),
    ("haendlerhof", "Händlerhof", "Angebot des Vorführstands und eines mit Lindwurm, Himmelsdrache, Wyvern und Mischling."),
    ("stadt", "Stadt", "Panorama: links Drachenhändler, Mitte Anschlagbrett, rechts Verbandshaus."),
]


def ablegen(ordner: Path) -> int:
    n = 0
    for jpg in sorted(ordner.glob("*.jpg")):
        Image.open(jpg).convert("RGB").save(jpg.with_suffix(".webp"), "WEBP", quality=QUALITAET, method=6)
        jpg.unlink()
        n += 1
    return n


def bild(pfad: str, titel: str, klasse: str = "") -> str:
    p, t = html.escape(pfad), html.escape(titel)
    return f'<figure class="{klasse}"><a href="{p}"><img loading="lazy" src="{p}" alt="{t}"></a><figcaption>{t}</figcaption></figure>'


def raeume() -> list[str]:
    ordner = FOTOS / "raeume"
    namen = {p.stem for p in ordner.glob("*.webp")}
    aus: list[str] = ['<h2 id="raeume">Räume</h2>']
    # Tafeln Stufe × Jahreszeit
    for praefix, titel in (("hof", "Übersicht"), ("kontor", "Kontor 1–3 (Ausblick je Jahreszeit)")):
        aus.append(f"<h3>{titel}</h3><table class=\"tafel\"><tr><th></th>"
                   + "".join(f"<th>{j}</th>" for _, j in JAHRESZEITEN) + "</tr>")
        for stufe in (1, 2, 3):
            zellen = []
            for j, jn in JAHRESZEITEN:
                name = f"{praefix}-{stufe}-{j}"
                zellen.append(f"<td>{bild(f'raeume/{name}.webp', f'Stufe {stufe}, {jn}') if name in namen else '–'}</td>")
                namen.discard(name)
            aus.append(f"<tr><th>Stufe {stufe}</th>{''.join(zellen)}</tr>")
        aus.append("</table>")
    for praefix, titel, text in RAUM_GRUPPEN:
        gruppe = sorted(n for n in namen if n.startswith(praefix + "-"))
        if not gruppe:
            continue
        aus.append(f"<h3>{titel}</h3><p>{text}</p><div class=\"gitter\">")
        aus += [bild(f"raeume/{n}.webp", n) for n in gruppe]
        aus.append("</div>")
        namen -= set(gruppe)
    if namen:
        aus.append('<h3>Weitere</h3><div class="gitter">' + "".join(bild(f"raeume/{n}.webp", n) for n in sorted(namen)) + "</div>")
    return aus


def fenster() -> list[str]:
    ordner = FOTOS / "fenster"
    pruefung = json.loads((ordner / "pruefung.json").read_text()) if (ordner / "pruefung.json").exists() else {}
    kontrast: dict[str, float] = {}
    if (ordner / "kontrast.json").exists():
        for z in json.loads((ordner / "kontrast.json").read_text()):
            if not z.get("gesperrt") and z.get("kontrast") is not None:
                kontrast[z["fenster"]] = min(kontrast.get(z["fenster"], 99.0), z["kontrast"])
    namen = sorted({p.stem.removesuffix("-gross") for p in ordner.glob("*.webp")})
    befunde = ("durchSchrift", "systemzeiger", "verdeckt", "ueberdeckt", "falz", "abgeschnitten", "pfeilFehler", "einzug", "angeschnitten", "halbleer")

    def zeile(name: str) -> str:
        p = pruefung.get(name, {})
        titel = (p.get("normal") or {}).get("titel") or "(Raum)"
        offen = [f"{b} {len((p.get(g) or {}).get(b) or [])}" for g in ("normal", "gross") for b in befunde if (p.get(g) or {}).get(b)]
        k = kontrast.get(name)
        info = f"Kontrast ≥ {k:.1f}" if k else ""
        info += (" · Befunde: " + ", ".join(offen)) if offen else (" · Prüfung ohne Befund" if p else "")
        bilder = bild(f"fenster/{name}.webp", "normal")
        if (ordner / f"{name}-gross.webp").exists():
            bilder += bild(f"fenster/{name}-gross.webp", "große Schrift")
        return f'<section class="fenster"><h4>{html.escape(name)} · {html.escape(titel)}</h4><p class="klein">{html.escape(info)}</p><div class="paar">{bilder}</div></section>'

    haupt = [n for n in namen if not n.startswith(("7-", "8-", "6"))]
    formate = [n for n in namen if n.startswith(("7-", "8-", "6"))]
    aus = ['<h2 id="fenster">Fenster</h2>', "<p>Jedes Fenster normal und mit großer Schrift; Prüfung aus <code>werkzeuge/oberflaeche.mjs</code> "
           "(Lineatur durch Schrift, Systemzeiger, verdeckte und überdeckte Bedienelemente, Buchfalz, abgeschnittene Zeilen) und "
           "<code>werkzeuge/kontrast.py</code> (kleinster Kontrast einer Textzeile nach WCAG).</p>"]
    aus += [zeile(n) for n in haupt]
    raum_fenster = FOTOS / "raeume" / "fenster-brief-ehrung.webp"
    if raum_fenster.exists():
        aus.append('<section class="fenster"><h4>Brief der Ehrung (goldenes Siegel)</h4><p class="klein">Stand zur Laufzeit aus '
                   '<code>werkzeuge/staende.mts</code></p><div class="paar">' + bild("raeume/fenster-brief-ehrung.webp", "normal") + "</div></section>")
    aus.append('<h2 id="formate">Formate und Füllung</h2><p>Räume in 1280 × 720, 1600 × 900, 1920 × 1080, 1280 × 1024 und 2560 × 1080: '
               "das Raumbild in voller Höhe, breite Formate zeigen mehr vom Raum, daneben die Füllung „Ornament“.</p>")
    aus += [zeile(n) for n in formate]
    return aus


def demo() -> list[str]:
    bilder = sorted(DEMO.glob("*.png"))
    if not bilder:
        return []
    return ['<h2 id="demo">Demo der Darstellung</h2><p>Papier-Einfärbung wie im Spiel (<code>packages/darstellung/demo/</code>, '
            "mit <code>?einfaerbung=gemalt</code> die alte Fassung).</p><div class=\"gitter breit\">"] + [
        bild(f"../../darstellung/demo/screenshots/{p.name}", p.stem) for p in bilder] + ["</div>"]


def abnahme() -> list[str]:
    bilder = sorted((FOTOS / "abnahme").glob("*.webp"))
    if not bilder:
        return []
    return ['<h2 id="abnahme">Vergleiche der Abnahme</h2><p>Vorher und nachher aus den Arbeitspaketen 3–5 (Maßstab, Umzeichnen, '
            "Anker, Bodenkontakt).</p><div class=\"gitter\">"] + [bild(f"abnahme/{p.name}", p.stem) for p in bilder] + ["</div>"]


STIL = """
body { font: 15px/1.45 Georgia, serif; margin: 1.5rem 2rem; background: #f6f0e1; color: #2a1f16; }
h1 { margin-top: 0; } h2 { border-bottom: 2px solid #b5a37d; margin-top: 2.5rem; } h3 { margin: 1.8rem 0 .4rem; }
nav a { margin-right: 1rem; } code { font-size: 90%; }
.gitter { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: .8rem; }
.gitter.breit { grid-template-columns: repeat(auto-fill, minmax(520px, 1fr)); }
figure { margin: 0; } figure img { width: 100%; display: block; border: 1px solid #c9b88f; background: #fff; }
figcaption { font-size: 13px; color: #5a4a35; }
.tafel { border-collapse: collapse; width: 100%; } .tafel td, .tafel th { padding: .3rem; vertical-align: top; } .tafel td { width: 24%; }
.fenster { margin: 1.2rem 0; } .fenster h4 { margin: 0; } .klein { font-size: 13px; margin: .1rem 0 .4rem; color: #5a4a35; }
.paar { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem; max-width: 1700px; }
"""


def index() -> None:
    stand = os.environ.get("AUFNAHME_STAND", "")
    try:
        if not stand:
            stand = subprocess.run(["git", "-C", str(APP), "log", "-1", "--format=%h %cs"], capture_output=True, text=True, check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        stand = ""
    teile = [
        "<!doctype html><html lang=\"de\"><head><meta charset=\"utf-8\"><title>Drachengestüt: Bildschirmfotos</title>",
        f"<style>{STIL}</style></head><body>",
        "<h1>Drachengestüt: alle Räume und Fenster</h1>",
        f"<p>Papiertheater in kolorierter Federzeichnung (ADR 0015). Aufgenommen mit <code>packages/app/werkzeuge/aufnehmen.sh --fenster</code> "
        f"aus einer Arbeitskopie des Commits, auf der Grafikkarte, 1600 × 900. Commit der Aufnahmen: {html.escape(stand)}. Klick öffnet das Bild in voller Größe.</p>",
        '<nav><a href="#raeume">Räume</a><a href="#fenster">Fenster</a><a href="#formate">Formate</a><a href="#demo">Demo</a><a href="#abnahme">Abnahme</a></nav>',
        *raeume(), *fenster(), *demo(), *abnahme(), "</body></html>",
    ]
    (FOTOS / "index.html").write_text("\n".join(teile) + "\n")


def main() -> None:
    if "--nur-index" not in sys.argv:
        for ordner in (FOTOS / "raeume", FOTOS / "fenster"):
            if ordner.exists():
                print(f"{ordner.relative_to(APP)}: {ablegen(ordner)} Bilder als WebP")
    index()
    print(f"{(FOTOS / 'index.html').relative_to(APP)} geschrieben")


if __name__ == "__main__":
    main()
