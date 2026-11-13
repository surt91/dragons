"""Proben je Fensterart im Stil „Zuchtbuch“ bauen, aufnehmen und messen (Arbeitspaket 6, Schritt 1).

Je Probe ein Bildschirm (1280 × 720) mit Raumbild bis zum Rand, Leiste und einem offenen Fenster; der Inhalt kommt
aus `inhalte.json` (echter Spielstand, siehe `inhalte.ts`), Aufbau und Wortlaut aus den Svelte-Fenstern der App.
Das Aussehen steht allein in `fensterarten.css`.

Aufruf (aus dem Projektwurzelverzeichnis):
    node prototypen/stilproben/oberflaeche/inhalte.ts             # Inhalte aus dem Spielstand (nur bei Änderungen)
    python3 -I prototypen/stilproben/oberflaeche/fensterarten.py   # HTML, Bilder, Bildschirmfotos, Messwerte
    python3 -I prototypen/stilproben/oberflaeche/fensterarten.py --ohne-aufnahmen

URL-Schalter jeder Probe (auch im Browser): `?abdunkeln=aus`, `?schrift=gross` (Einstellung „große Schrift“),
`?schrift=alt` (heutige Leseschrift, nur zum Vergleich der Fenstermaße), `?fenster=zu`, `?scroll=ende`.

Messung (`aufnehmen.mjs`, Chromium über das DevTools-Protokoll mit fester Fenstergröße): Die Seite meldet Lage, Farbe
und Größe jeder sichtbaren Textzeile (`messen()`); ein zweites Bildschirmfoto mit `?ohne-text` zeigt den Grund ohne
Schrift. Der Kontrast je Zeile ist WCAG 2.x mit der berechneten Schriftfarbe (Deckkraft der Vorfahren eingerechnet)
gegen das 10. Perzentil der Helligkeit des Grundes unter der Zeile (bei heller Schrift das 90.), also gegen die
ungünstigsten Stellen des Papiers.
Ergebnis: `aufnahmen/fensterarten/messwerte.json`.
"""

from __future__ import annotations

import html
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
TEXTUREN = HIER / "texturen"
AUFNAHMEN = HIER / "aufnahmen" / "fensterarten"
APP_BILDER = "../../../packages/app/src/raeume/bilder"
UMGEZEICHNET = "../raeume-umzeichnen/bilder"
SPIKE = WURZEL / "prototypen" / "spikes" / "papierdrache" / "aufnahmen"
I = json.loads((HIER / "inhalte.json").read_text())
e = html.escape

# ---------------------------------------------------------------------------------------------------------- Bausteine

ZEICHEN = {  # Piktogramme der App (packages/app/src/lib/komponenten/Piktogramm.svelte), 24er-Raster
    "gestuet": '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M9.5 20v-5.5h5V20"/>',
    "stall": '<path d="M3 20V9l9-5 9 5v11"/><path d="M3 20h18M8 20v-6h8v6M8 14l8 6M16 14l-8 6"/>',
    "ei": '<path d="M12 3c-3.9 0-7 6-7 11a7 7 0 0 0 14 0c0-5-3.1-11-7-11Z"/><path d="M8 13.5l2 1.5 2-2 2 2 2-1.5"/>',
    "kolben": '<path d="M9.5 3h5M10.5 3v6L5.2 18.2A1.9 1.9 0 0 0 6.9 21h10.2a1.9 1.9 0 0 0 1.7-2.8L13.5 9V3"/><path d="M7.4 15h9.2"/>',
    "buch": '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M8 7h8M8 10.5h6"/>',
    "waage": '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7 2.5 13a2.6 2.6 0 0 0 5 0L5 7ZM19 7l-2.5 6a2.6 2.6 0 0 0 5 0L19 7Z"/><circle cx="12" cy="4" r="1"/>',
    "brief": '<rect x="3" y="6" width="18" height="13" rx="1.5"/><path d="m3.5 7 8.5 7 8.5-7"/>',
    "pfeilRechts": '<path d="M4 12h15M13 6l6 6-6 6"/>',
    "regler": '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "haken": '<path d="m5 12.5 4.5 4.5L19 7"/>',
    "kalender": '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="8.5" cy="14.5" r=".8" fill="currentColor"/><circle cx="12" cy="14.5" r=".8" fill="currentColor"/>',
    "pokal": '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.4M16 6h2.5a2.5 2.5 0 0 1-2.6 3.4"/><path d="M12 13v3.5M8.5 20h7M10 16.5h4l.5 3.5h-5l.5-3.5Z"/>',
    "wind": '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
    "stern": '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"/>',
}
NAVIGATION = [("gestuet", "Übersicht", "hof"), ("stall", "Stall", "stall"), ("ei", "Bruthaus", "bruthaus"),
              ("kolben", "Labor", "labor"), ("buch", "Kontor", "kontor"), ("waage", "Stadt", "stadt")]


def pikto(name: str) -> str:
    return ('<svg class="pikto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ZEICHEN[name]}</svg>')


def kap(text: str) -> str:
    """Kapitälchen aus IM Fell English SC nur ohne „ß“ (die SC-Schnitte setzen es als „SS“)."""
    return "kap" if "ß" not in text else "ohne-kap"


_ZAEHLER = [0]


def _neue_kennung() -> str:
    _ZAEHLER[0] += 1
    return f"k{_ZAEHLER[0]}"


def knopf(text: str, art: str = "", *, symbol: str = "", grund: str | None = None, zustand: str = "", kennung: str = "") -> str:
    """Etikett-Knopf wie `.knopf` der App; mit `grund` gesperrt und der Grund sichtbar daneben (Aktionsknopf)."""
    flaeche = "Etikett rot" if not art or "moos" not in art and "leise" not in art else ("Etikett grün" if "moos" in art else "Etikett")
    if grund is not None:
        flaeche = "Etikett gesperrt"
    attr = f' id="{kennung}"' if kennung else ""
    inhalt = f"{pikto(symbol)} " if symbol else ""
    gid = f"g-{kennung or _neue_kennung()}"
    gesperrt = f' disabled aria-describedby="{gid}"' if grund is not None else ""
    k = (f'<button type="button" class="knopf {kap(text)} {art} {zustand}"{attr}{gesperrt} data-flaeche="{flaeche}">'
         f'{inhalt}{e(text)}</button>')
    if grund is None:
        return k
    return (f'<span class="aktion">{k}<span class="grund" id="{gid}" '
            f'data-flaeche="Grund">{e(grund)}</span></span>')


def info(kennung: str, titel: str, offen: bool = False) -> str:
    return (f'<button type="button" class="info" id="{kennung}" aria-label="Erklärung: {e(titel)}" '
            f'aria-expanded="{"true" if offen else "false"}"><span aria-hidden="true">i</span></button>')


def zettel(fuer: str, schluessel: str, handbuch: bool = True) -> str:
    k = I["katalog"][schluessel]
    mehr = '<a class="mehr" href="#">Im Handbuch</a>' if handbuch else ""
    return (f'<aside class="zettel" role="status" data-fuer="{fuer}" data-flaeche="Zettel">'
            f'<span class="titel {kap(k["titel"])}">{e(k["titel"])}</span><span class="text">{e(k["text"])}</span><br>{mehr}</aside>')


def fenster(art: str, breite: str, titel: str, koerper: str, fuss: str = "", *, untertitel: str = "",
            reiter: str = "", koerper_klasse: str = "", flaeche: str | None = None, kopf_extra: str = "") -> str:
    flaeche = flaeche or art.split()[0].capitalize()
    unter = f'<p class="untertitel">{e(untertitel)}</p>' if untertitel else ""
    fuss_html = f'<footer class="fenster-fuss">{fuss}</footer>' if fuss else ""
    return f"""<section class="fenster {art} {breite}" role="dialog" aria-modal="true" aria-labelledby="titel" data-flaeche="{flaeche}">
      <header class="fenster-kopf">
        <h2 id="titel" class="{kap(titel) if art.startswith('blatt') else ''}">{e(titel)}</h2>{unter}{kopf_extra}
        <button type="button" class="schliessen" aria-label="Schließen (Esc)" title="Schließen (Esc)" data-flaeche="Schließen"><span>×</span></button>
      </header>
      {reiter}
      <div class="fenster-koerper {koerper_klasse}">{koerper}</div>
      {fuss_html}
    </section>"""


def leiste(raum: str, status: str, status_zu: str = "") -> str:
    zurueck = {"hof": None, "box": "Stall", "labor": "Übersicht", "stadt": "Übersicht", "haendlerhof": "Stadt"}[raum]
    aktuell = {"box": "stall", "haendlerhof": "stadt"}.get(raum, raum)
    zk = (f'<button type="button" class="leistenknopf {kap(zurueck)}" title="Zurück: {zurueck} (Esc)" data-flaeche="Leiste">'
          f'<span aria-hidden="true">◄</span>&nbsp;{zurueck}</button>' if zurueck else
          '<button type="button" class="leistenknopf kap" disabled title="Du bist auf der Übersicht" data-flaeche="Leiste gesperrt">'
          '<span aria-hidden="true">◄</span>&nbsp;Zurück</button>')
    nav = "".join(f'<button type="button" class="leistenknopf"{" aria-current=\"page\"" if r == aktuell else ""} '
                  f'title="{n} (Taste {i + 1})" aria-label="{n}">{pikto(z)}</button>' for i, (z, n, r) in enumerate(NAVIGATION))
    # Halt-Hinweis nur als Zeichen: Mit Fell English und EB Garamond ist die Leiste bei 1280 px sonst so voll, dass
    # für die Statuszeile kaum Platz bleibt. Der Text steht im Titel und (beim Zeigen) in der Statuszeile.
    halt = "".join(f'<button type="button" class="leistenknopf halt" title="Noch offen: {e(h)} – Taste A" '
                   f'aria-label="Noch offen: {e(h)}" data-flaeche="Leiste"><span aria-hidden="true">⚑</span></button>'
                   for h in I["halt"][:1])
    d = I["datum"]
    tage = "".join("<i></i>" for _ in range(I["tage"]["uebrig"]))
    return f"""<footer class="leiste" aria-label="Leiste">
    <div class="leiste-gruppe">{zk}</div>
    <nav class="leiste-gruppe" aria-label="Schnellnavigation">{nav}</nav>
    <div class="statuszeile" aria-hidden="true" data-flaeche="Leiste"><span data-zu="{e(status_zu or status)}">{e(status)}</span></div>
    <div class="leiste-gruppe">
      {halt}
      <span class="leiste-feld" title="Gold in der Truhe" data-flaeche="Leiste"><span class="muenze" aria-hidden="true"></span>&nbsp;{I['gold']}</span>
      <span class="leiste-feld zweizeilig" title="Datum und Jahreszeit" data-flaeche="Leiste"><span>❀ {d['jahreszeit']}</span><small>Woche {d['woche']} · Jahr {d['jahr']}</small></span>
      <button type="button" class="leiste-feld tage" title="Besondere Tage: noch {I['tage']['uebrig']}" data-flaeche="Leiste">{tage}<b>{I['tage']['uebrig']}</b></button>
      <button type="button" class="leistenknopf post" title="Post: {I['ungelesen']} ungelesen" aria-label="Post">{pikto('brief')}<span class="zahl" data-flaeche="Etikett rot">{I['ungelesen']}</span></button>
      <button type="button" class="leistenknopf weiter kap" data-flaeche="Etikett rot (Leiste)">{pikto('pfeilRechts')} Weiter</button>
      <button type="button" class="leistenknopf ohne-kap" title="Nur eine Woche" data-flaeche="Leiste">+1</button>
      <button type="button" class="leistenknopf" title="Menü" aria-label="Menü">{pikto('regler')}</button>
    </div>
  </footer>"""


RAUM = {  # umgezeichnete Räume aus prototypen/stilproben/raeume-umzeichnen/, die Box aus dem Spike Papierdrache
    "hof": (f"{UMGEZEICHNET}/uebersicht-c-s6-gerichtet.webp", "Übersicht: der Hof mit Bauplätzen, Weg und Wald"),
    "labor": (f"{UMGEZEICHNET}/labor-ah-s3-gerichtet.webp", "Labor mit zwei Tischen und Bücherschränken"),
    "stadt": (f"{UMGEZEICHNET}/stadt-c-s5-gerichtet.webp", "Stadt: Markt mit Drachenhändlerin, Läden, Anschlagbrett und Verbandshaus"),
    "haendlerhof": (f"{UMGEZEICHNET}/haendlerhof-ch-s3-gerichtet.webp", "Händlerhof mit Scheune und Koppel"),
    "box": ("texturen/buehne-box.webp", "Boxansicht: ein Funkendrache im Stroh"),
}
STALL_SPRITE = f"{UMGEZEICHNET}/sprite-stall-objekt-s3.webp"


def stall_auf_dem_hof() -> str:
    """Umgezeichneter Stall (Stufe 2) am Anker `stall-2` (x 1029, y 613, b 290; Fuß 0,4776/0,9935 aus dem Manifest),
    umgerechnet in die Bühne (Bild 1600 × 900 auf 1280 × 656 mit object-fit: cover → Maßstab 0,8, oben 32 px ab)."""
    m, oben = 0.8, 32
    b = 290 * m
    h = b * 460 / 430
    x = 1029 * m - 0.4776 * b
    y = 613 * m - oben - 0.9935 * h
    return (f'<img class="gebaeude" id="stall" src="{STALL_SPRITE}" alt="Fachwerkstall" '
            f'style="position:absolute;left:{x:.0f}px;top:{y:.0f}px;width:{b:.0f}px;'
            f'filter:drop-shadow(1.5px 2.5px 5px rgb(50 32 10 / 0.28))">')


SKRIPT = r"""<script>
const p = new URLSearchParams(location.search);
if (p.get('abdunkeln') === 'aus') document.body.dataset.abdunkeln = 'aus';
if (p.get('schrift')) document.documentElement.dataset.schrift = p.get('schrift');
if (p.has('ohne-text')) document.body.classList.add('ohne-text');
if (p.get('fenster') === 'zu') {
  document.body.classList.add('fenster-zu');
  for (const s of document.querySelectorAll('.statuszeile [data-zu]')) s.textContent = s.dataset.zu;
}
if (p.get('zeiger') === 'aus') document.body.classList.add('ohne-zeiger');

/* Zettel unter das Info-Zeichen legen (wie Info.svelte: darunter, sonst darüber; innerhalb der Bühne) */
function zettel() {
  for (const z of document.querySelectorAll('.zettel[data-fuer]')) {
    const k = document.getElementById(z.dataset.fuer);
    if (!k || !z.offsetParent) continue;
    const bezug = z.offsetParent.getBoundingClientRect();
    const r = k.getBoundingClientRect(), zr = z.getBoundingClientRect();
    const links = Math.max(8, Math.min(r.left - bezug.left - 14, bezug.width - zr.width - 8));
    let oben = r.bottom - bezug.top + 8;
    if (oben + zr.height > bezug.height - 8) oben = r.top - bezug.top - 8 - zr.height;
    z.style.left = links + 'px'; z.style.top = oben + 'px';
    z.style.setProperty('--pfeil', Math.max(10, r.left - bezug.left - links + r.width / 2 - 7) + 'px');
  }
}
/* Mauszeiger im Standbild auf sein Ziel setzen (Spitze = Hotspot des Bildes) */
function zeiger() {
  for (const z of document.querySelectorAll('.zeiger[data-auf]')) {
    const ziel = document.querySelector(z.dataset.auf);
    if (!ziel || !z.offsetParent) continue;
    const r = ziel.getBoundingClientRect(), s = z.offsetParent.getBoundingClientRect();
    const [fx, fy] = (z.dataset.stelle || '0.5,0.5').split(',').map(Number);
    const [hx, hy] = (z.dataset.hotspot || '4,2').split(',').map(Number);
    z.style.left = (r.left - s.left + fx * r.width - hx) + 'px';
    z.style.top = (r.top - s.top + fy * r.height - hy) + 'px';
  }
}
function messen() {
  const aus = { texte: [], fenster: [] };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (!n.data.trim()) continue;
    const el = n.parentElement;
    if (el.closest('script, style, .zeiger, .unsichtbar, [aria-hidden="true"]:not(.statuszeile)')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility !== 'visible') continue;
    let alpha = 1;
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a);
      alpha *= +s.opacity;
      const m = /opacity\(([\d.]+)\)/.exec(s.filter);
      if (m) alpha *= +m[1];
    }
    const r = document.createRange();
    r.selectNodeContents(n);
    // sichtbarer Ausschnitt: an allen scrollenden oder abschneidenden Vorfahren beschneiden
    let clip = { l: 0, t: 0, r: innerWidth, b: innerHeight };
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        const c = a.getBoundingClientRect();
        clip = { l: Math.max(clip.l, c.left), t: Math.max(clip.t, c.top), r: Math.min(clip.r, c.right), b: Math.min(clip.b, c.bottom) };
      }
    }
    for (const q0 of r.getClientRects()) {
      const l = Math.max(q0.left, clip.l), o = Math.max(q0.top, clip.t), re = Math.min(q0.right, clip.r), u = Math.min(q0.bottom, clip.b);
      if (re - l < 3 || u - o < 0.8 * q0.height || q0.height < 6) continue;   // nur Zeilen, die fast ganz zu sehen sind
      const q = { left: l, top: o, width: re - l, height: u - o };
      const cx = q.left + q.width / 2, cy = q.top + q.height / 2;
      if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue;
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) continue;
      aus.texte.push({ text: n.data.trim().slice(0, 48), x: q.left, y: q.top, b: q.width, h: q.height, farbe: cs.color, alpha,
        groesse: parseFloat(cs.fontSize), gewicht: +cs.fontWeight, kursiv: cs.fontStyle === 'italic',
        schrift: cs.fontFamily.split(',')[0].replace(/['"]/g, ''),
        flaeche: el.closest('[data-flaeche]')?.dataset.flaeche ?? 'Bühne', gesperrt: !!el.closest(':disabled') });
    }
  }
  for (const f of document.querySelectorAll('.fenster')) {
    const k = f.querySelector('.fenster-koerper'), r = f.getBoundingClientRect();
    if (!r.width) continue;
    aus.fenster.push({ flaeche: f.dataset.flaeche, klasse: f.className, breite: Math.round(r.width), hoehe: Math.round(r.height),
      koerper: k ? { breite: k.clientWidth, sichtbar: k.clientHeight, inhalt: k.scrollHeight } : null });
  }
  return aus;
}
document.fonts.ready.then(() => {
  if (p.get('scroll') === 'ende') {
    for (const k of document.querySelectorAll('.fenster-koerper')) k.scrollTop = k.scrollHeight;
    for (const z of document.querySelectorAll('.zettel')) z.remove();   // wie in der App: Scrollen schließt den Zettel
  }
  zettel(); zeiger();
  document.body.dataset.fertig = 'ja';
});
</script>"""


def seite(datei: str, titel: str, raum: str, fensterschicht: str, status: str, *, zeiger: str = "",
          buehne_extra: str = "", beschreibung: str = "", status_zu: str = "") -> None:
    bild, alt = RAUM[raum]
    text = f"""<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>Fensterart: {e(titel)}</title>
<meta name="viewport" content="width=1280">
<meta name="description" content="{e(beschreibung)}">
<link rel="stylesheet" href="fensterarten.css">
</head>
<body data-abdunkeln="an">
<main class="schirm">
  <div class="buehne"><img class="raum" src="{bild}" alt="{e(alt)}">{buehne_extra}</div>
  <div class="fensterschicht">
    {fensterschicht}
  </div>
  {leiste(raum, status, status_zu)}
  {zeiger}
</main>
{SKRIPT}
</body>
</html>
"""
    (HIER / datei).write_text(text, encoding="utf-8")


def zeiger_bild(art: str, auf: str, stelle: str = "0.5,0.5") -> str:
    """Mauszeiger im Standbild: `feder` (Grundzeiger) oder `hand` (über Klickbarem)."""
    if art == "feder":
        return f'<img class="zeiger" src="texturen/zeiger-feder-dunkel-klein.png" alt="" data-auf="{auf}" data-stelle="{stelle}" data-hotspot="1,1">'
    return f'<img class="zeiger" src="texturen/zeiger-hand-kontur-klein.png" alt="" data-auf="{auf}" data-stelle="{stelle}" data-hotspot="4,2">'


# ---------------------------------------------------------------------------------------------------------- Proben

def probe_post() -> None:
    eintraege = []
    for i, b in enumerate(I["post"]):
        neu = "" if b["gelesen"] else '<span class="stempel kap" data-flaeche="Blatt">neu</span>'
        zustand = " schwebt" if i == 1 else ""
        eintraege.append(
            f'<li><button type="button" class="eintrag{" ungelesen" if not b["gelesen"] else ""}{zustand}" id="brief-{i}">'
            f'<span class="siegelpunkt" aria-hidden="true"></span>'
            f'<span><strong>{e(b["betreff"])}</strong><br><span class="klein leise">{e(b["absender"])} · {e(b["datumKurz"])} · {e(b["artName"])}</span></span>'
            f'{neu}</button></li>')
    koerper = f'<ul class="liste">{"".join(eintraege)}</ul>'
    fuss = knopf("Alle gelesen", "leise") + knopf("Schließen")
    f = fenster("blatt", "mittel", "Post", koerper, fuss, untertitel=f"{I['ungelesen']} ungelesen")
    seite("fensterart-blatt-liste.html", "Blatt · Liste (Post)", "labor", f, "Klicke auf einen Brief, um ihn zu lesen.",
          zeiger=zeiger_bild("hand", "#brief-1", "0.3,0.55"),
          beschreibung="Fensterart Blatt, Liste: Post mit ungelesenen Briefen")


def probe_bauplaene() -> None:
    zeilen = []
    for g in I["gebaeude"]:
        n = g["naechste"]
        bild = f'{APP_BILDER}/hof/{g["id"]}-{g["stufe"] + 1}.webp' if n and g["id"] != "sonnenwiese" else ""
        bild_html = f'<img src="{bild}" alt="">' if bild else ""
        if n:
            text = (f'<p>{e(g["stufenName"])} {pikto("pfeilRechts")} <strong>{e(n["name"])}</strong></p>'
                    f'<p class="klein">{e(n["beschreibung"])}</p>')
            handlung = (f'<span class="preis ziffern">{e(n["preis"])}</span>' + knopf("Ansehen", "leise klein")
                        + knopf("Ausbauen", "klein", symbol="plus", grund=g["grund"], kennung=f"bau-{g['id']}"))
        else:
            text = f'<p>{e(g["stufenName"])}: voll ausgebaut.</p>'
            handlung = knopf("Ansehen", "leise klein")
        zeilen.append(f'<section class="plan"><div class="bild">{bild_html}</div><div class="text">'
                      f'<h3>{e(g["name"])} <span class="klein">Stufe {g["stufe"]} von {g["hoechsteStufe"]}</span></h3>{text}</div>'
                      f'<div class="handlung">{handlung}</div></section>')
    bereit = sum(1 for g in I["gebaeude"] if g["grund"] is None)
    koerper = ("".join(zeilen) + f'<h3>Freie Bauplätze{info("i-ausbau", "Ausbau")}</h3>'
               f'<p class="klein leise">{" und ".join(I["bauplaetze"])}: kommen später.</p>')
    f = fenster("blatt", "breit", "Baupläne", koerper, knopf("Schließen", "leise"),
                untertitel=f"{bereit} bezahlbar" if bereit else "Nichts bezahlbar")
    seite("fensterart-uebersicht.html", "Übersicht mit offenem Fenster (Baupläne)", "hof", f, I["gruss"]["hof"],
          buehne_extra=stall_auf_dem_hof(),
          zeiger=zeiger_bild("hand", "#bau-bruthaus", "0.55,0.5") + zeiger_bild("hand", "#stall", "0.42,0.62").replace('class="zeiger"', 'class="zeiger nur-zu"'),
          beschreibung="Die Übersicht: Raumbild bis zum Rand, Leiste mit Statuszeile, Baupläne als Blatt darüber",
          status_zu=I["stallHotspot"])


def probe_name() -> None:
    n = I["name"]
    vorschlaege = "".join(knopf(v, "leise klein") for v in n["vorschlaege"])
    koerper = f"""<div class="kopfzeile"><span class="bildchen" style="width:7rem"><img src="texturen/drache-funkendrache.webp" alt=""></span>
      <p>Heißt jetzt <strong>{e(n['voll'])}</strong>.</p></div>
      <form onsubmit="return false">
        <label class="feld"><span>Rufname</span><input type="text" maxlength="20" autocomplete="off" class="fokus" id="rufname"></label>
        <p class="reihe klein">Vorschläge: {vorschlaege}</p>
      </form>"""
    fuss = knopf("Namen geben", grund="Noch kein Name.", kennung="namen-geben") + knopf("Abbrechen", "leise")
    f = fenster("blatt karteikarte", "schmal", f"{n['rufname']} umbenennen", koerper, fuss)
    seite("fensterart-blatt-formular.html", "Blatt · Formular (Namen geben)", "box", f,
          "Sternchen, zufrieden – klicke auf Bürste, Ball oder Sattel.",
          zeiger=zeiger_bild("feder", "#rufname", "0.75,1.6"),
          beschreibung="Fensterart Blatt (Karteikarte), Formular mit Textfeld im Fokus und gesperrtem Knopf mit Grund")


def probe_rueckfrage() -> None:
    fragen = "".join(
        f'<li class="frage">{pikto("kalender" if f["art"] == "jahreszeit" else "pokal")}<span>{e(f["text"])}</span>'
        f'{knopf(f["knopf"], "klein")}</li>' for f in I["rueckfragen"])
    koerper = f'<ul class="liste">{fragen}</ul>'
    plan_offen = any(f["art"] == "jahreszeit" for f in I["rueckfragen"])
    fuss = (knopf("Bestätigen, weiter", "moos", symbol="haken", zustand="fokus") if plan_offen else "") + knopf("Trotzdem weiter", "leise", symbol="pfeilRechts", kennung="trotzdem")
    f = fenster("blatt karteikarte", "schmal", "Weiter?", koerper, fuss)
    seite("fensterart-blatt-rueckfrage.html", "Blatt · schmales Fenster (Rückfrage vor „Weiter“)", "stadt", f,
          I["gruss"].get("stadt", "Klicke auf einen Stand oder das Anschlagbrett."),
          zeiger=zeiger_bild("feder", "#titel", "1.6,0.4"),
          beschreibung="Fensterart Blatt (Karteikarte), schmal; Tastaturfokus auf der Hauptaktion")


def probe_einstellungen() -> None:
    reiter = ('<div class="reiter" role="tablist" aria-label="Menü">'
              + "".join(f'<button type="button" role="tab" class="{kap(r)}" aria-selected="{"true" if r == "Einstellungen" else "false"}" data-flaeche="Reiter">{r}</button>'
                        for r in ("Alle Funktionen", "Einstellungen", "Spielstand", "Tastatur")) + "</div>")
    def kreuz(text: str, an: bool, extra: str = "", zustand: str = "") -> str:
        return (f'<span class="einstellung"><label class="ankreuzen {zustand}"><input type="checkbox"{" checked" if an else ""}>'
                f'<strong>{text}</strong></label>{extra}</span>')
    koerper = f"""<div class="stapel">
      {kreuz("Assistenzmodus", False, info("i-assistenz", "Assistenzmodus", True))}
      {kreuz("Taktgeräusche im Minispiel", True)}
      {kreuz("Große Schrift", False, zustand="schwebt")}
      {kreuz("Bewegung reduzieren", False)}
    </div>"""
    d = I["datum"]
    f = fenster("blatt", "breit", "Menü", koerper, knopf("Weiterspielen"), untertitel=f"Gestüt {I['gestuet']} · {d['text']}",
                reiter=reiter)
    f += zettel("i-assistenz", "assistenzmodus", handbuch=True)
    seite("fensterart-blatt-einstellungen.html", "Blatt · Einstellungen (Menü)", "stadt", f,
          "Klicke auf einen Stand oder das Anschlagbrett.",
          zeiger=zeiger_bild("hand", ".ankreuzen.schwebt input", "0.6,0.6"),
          beschreibung="Fensterart Blatt mit Karteireitern und Ankreuzfeldern; Erklärzettel am Info-Zeichen")


def absaetze(liste: list, urkunde: bool = False) -> str:
    teile = []
    for i, a in enumerate(liste):
        if a["art"] == "absatz":
            gross = urkunde and i == 0 and len(" ".join(a["zeilen"])) <= 60
            teile.append(f'<p{" class=\"gross\"" if gross else ""}>{"<br>".join(e(z) for z in a["zeilen"])}</p>')
        else:
            kopf = f'<p>{e(a["kopf"])}</p>' if a["kopf"] else ""
            if urkunde:
                teile.append(kopf + "".join(f"<p>{e(p)}</p>" for p in a["punkte"]))
            else:
                teile.append(kopf + '<ul class="brief-liste">' + "".join(f"<li>{e(p)}</li>" for p in a["punkte"]) + "</ul>")
    return "".join(teile)


def probe_urkunde() -> None:
    b = I["urkunde"]
    koerper = f"""<div class="urkunde" role="group" aria-label="Urkunde" data-flaeche="Pergament">
        <p class="ueberschrift">Urkunde</p>
        <p class="aussteller">{e(b['absender'])} · {e(b['datum'])}</p>
        <div class="schmuck" aria-hidden="true">❦</div>
        <div class="inhalt">{absaetze(b['absaetze'], urkunde=True)}</div>
        <img class="siegelplatz" src="texturen/b-siegel.webp" alt="">
      </div>"""
    fuss = knopf(f"Nächster Brief ({I['ungelesen']})", "leise") + knopf("Weglegen", "leise", kennung="weglegen")
    f = fenster("pergament", "mittel", b["betreff"], koerper, fuss)
    seite("fensterart-pergament-urkunde.html", "Pergament · Urkunde (Farbschlag anerkannt)", "box", f,
          "Sternchen, zufrieden – klicke auf Bürste, Ball oder Sattel.",
          zeiger=zeiger_bild("hand", "#weglegen", "0.5,0.5"),
          beschreibung="Fensterart Pergament: Urkunde mit Doppelrahmen und Wachssiegel")


def probe_brief() -> None:
    b = I["einladung"]
    kopf = f'<p class="absender">{e(b["absender"])} · {e(b["datum"])}</p>'
    koerper = absaetze(b["absaetze"])
    fuss = (knopf("Zum Anschlagbrett", "leise") + knopf(f"Nächster Brief ({I['ungelesen']})", "leise")
            + knopf("Weglegen", "leise"))
    f = fenster("pergament", "mittel", b["betreff"], koerper, fuss, kopf_extra=kopf)
    f = f.replace('<footer class="fenster-fuss">', '<footer class="fenster-fuss mit-siegel">')
    seite("fensterart-pergament-brief.html", "Pergament · Brief (Einladung)", "stadt", f,
          "Klicke auf einen Stand oder das Anschlagbrett.",
          zeiger=zeiger_bild("feder", ".brief-liste li:nth-child(2)", "0.62,0.3"),
          beschreibung="Fensterart Pergament: Brief mit Absender, Aufzählung und Siegel am Fuß")


def probe_amtlich() -> None:
    """Amtlicher Brief (Ton `amtlich`, Bescheid des Verbands): förmliches Briefpapier mit gedrucktem Kopf."""
    b = I["verband"]
    folgen = "".join(f"<li>{e(x)}</li>" for x in b["folgen"])
    koerper = absaetze(b["absaetze"]) + (f'<ul class="folgen">{folgen}</ul>' if folgen else "")
    kopf = (f'<div class="briefkopf"><img class="wappen" src="texturen/b-siegel.webp" alt="">'
            f'<span class="absender-kopf {kap(b["absender"])}">{e(b["absender"])}</span></div>')
    f = f"""<section class="fenster pergament amtlich mittel" role="dialog" aria-modal="true" aria-labelledby="titel" data-flaeche="Briefpapier">
      <header class="fenster-kopf">{kopf}
        <h2 id="titel">{e(b['betreff'])}</h2><p class="untertitel">{e(b['datum'])}</p>
        <button type="button" class="schliessen" aria-label="Schließen (Esc)" data-flaeche="Schließen"><span>×</span></button>
      </header>
      <div class="fenster-koerper">{koerper}</div>
      <footer class="fenster-fuss">{knopf(f"Nächster Brief ({I['ungelesen']})", "leise")}{knopf("Weglegen", "leise", kennung="weglegen-a")}</footer>
    </section>"""
    seite("fensterart-pergament-amtlich.html", "Briefpapier · amtlicher Brief (Verband)", "labor", f,
          "Klicke auf einen Arbeitsplatz.", zeiger=zeiger_bild("hand", "#weglegen-a", "0.5,0.5"),
          beschreibung="Amtlicher Brief: förmliches Briefpapier mit gedrucktem Kopf, Siegel und Datum")


ART_BILD = {"Wyvern": "drache-wyvern", "Funkendrache": "drache-funkendrache", "Glutdrache": "drache-glutdrache"}


def probe_haendlerin() -> None:
    reiter = ('<div class="reiter" role="tablist" aria-label="Handel">'
              '<button type="button" role="tab" class="kap" aria-selected="true" data-flaeche="Reiter">Kaufen</button>'
              '<button type="button" role="tab" class="kap" aria-selected="false" data-flaeche="Reiter">Verkaufen</button></div>')
    angebote = "".join(
        f'<li class="angebot"><span class="bildchen"><img src="texturen/{ART_BILD.get(a["art"], "drache-glutdrache")}.webp" alt=""></span>'
        f'<span><strong>{e(a["art"])}</strong> · {e(a["geschlecht"])} · {e(a["phase"])}<br>'
        f'<span class="klein">{e(a["herkunft"])} · {e(a["zertifikate"])}</span></span>'
        f'<span class="preis-spalte"><strong class="ziffern">{e(a["preis"])}</strong>'
        f'{knopf("Kaufen", "klein", symbol="waage", grund=a["grund"], kennung=f"kauf-{i}")}</span></li>'
        for i, a in enumerate(I["angebote"]))
    wochen = I["auffrischenIn"]
    portraet = f"""<figure class="portraet">
        <div class="passepartout"><div class="bild"><img src="{APP_BILDER}/portraets/haendlerin.webp" alt=""></div>
          <span class="ecke ol"></span><span class="ecke or"></span><span class="ecke ul"></span><span class="ecke ur"></span></div>
        <figcaption><strong>Rieke</strong><br><span>Drachenhändlerin</span></figcaption>
      </figure>"""
    inhalt = (f'<p class="rede">„Wildfänge und Züchtertiere! Die Zertifikate{info("i-zertifikat", "Zertifikat", True)} lügen nicht.“</p>'
              f'{reiter}<p class="klein leise">Neues Angebot in {wochen} {"Woche" if wochen == 1 else "Wochen"}.</p>'
              f'<ul class="liste">{angebote}</ul>')
    koerper = f'<div class="mit-portraet">{portraet}<div class="fenster-inhalt">{inhalt}</div></div>'
    f = fenster("blatt", "breit", "Drachenhändlerin Rieke", koerper, knopf("Auf Wiedersehen", "leise"),
                untertitel=f"Boxen: {I['boxen']['belegt']} von {I['boxen']['von']} belegt")
    f += zettel("i-zertifikat", "zertifikat")
    seite("fensterart-dialog-portraet.html", "Dialog mit Porträt (Drachenhändlerin)", "haendlerhof", f, I["gruss"]["haendlerhof"],
          zeiger=zeiger_bild("feder", ".angebot:nth-child(3) .preis-spalte", "0.1,0.2"),
          beschreibung="Dialog mit Porträt: Händlerin mit Fotoecken-Rahmen, Reiter, Angebotsliste mit gesperrten Knöpfen")


def probe_jahreswertung() -> None:
    w = I["jahreswertung"]
    medaille = ["gold", "silber", "bronze"]

    def eigene(t):
        return next((r for r in t["rangliste"] if r["eigen"]), None)

    def dabei(t):
        ich = eigene(t)
        return bool(ich and (sum(ich["plaetze"]) > 0 or ich["punkte"] > 0))

    gewaehlt = sorted([t for t in w["tabellen"] if dabei(t)], key=lambda t: eigene(t)["rang"])[0]
    jahre = "".join(f'<button type="button" role="tab" class="kap" aria-selected="{"true" if j == w["jahr"] else "false"}" data-flaeche="Reiter">Jahr {j}</button>'
                    for j in range(1, w["jahre"] + 1))
    reiter = f'<div class="reiter" role="tablist" aria-label="Jahr">{jahre}</div>'
    karten = "".join(f'<span class="liga">{e(l)}</span>' for l in w["ligen"])
    for disz in ("schau", "rennen"):
        for t in [t for t in w["tabellen"] if t["disziplin"] == disz]:
            ich = eigene(t)
            sel = t is gewaehlt
            rang = (f'<span><span class="medaille {medaille[ich["rang"] - 1] if ich["rang"] <= 3 else ""}">{ich["rang"]}.</span> '
                    f'<span class="ziffern">{ich["punkte"]}</span> Punkte</span>') if dabei(t) else '<span class="leise">nicht gestartet</span>'
            zustand = " schwebt" if (t["liga"], disz) == ("regional", "schau") else ""
            karten += (f'<button type="button" role="tab" class="karte{" leer" if not dabei(t) else ""}{zustand}" aria-selected="{"true" if sel else "false"}" '
                       f'id="karte-{t["liga"]}-{disz}" data-flaeche="Karte">'
                       f'<span class="titel">{pikto("pokal" if disz == "schau" else "wind")} {e(t["disziplinName"])}</span>{rang}</button>')
    t = gewaehlt
    ich = eigene(t)
    andere = [r for r in t["rangliste"] if not r["eigen"]]
    if ich["rang"] == 1:
        v = ich["punkte"] - max(r["punkte"] for r in andere)
        abstand = f"{v} vor dem Zweiten." if v > 0 else "Punktgleich an der Spitze."
    else:
        davor = sorted([r for r in andere if r["rang"] < ich["rang"]], key=lambda r: -r["rang"])[0]
        abstand = f'{davor["punkte"] - ich["punkte"]} hinter Platz {davor["rang"]}.'
    hoechste = max(1, *(r["punkte"] for r in t["rangliste"]))
    zeilen = "".join(
        f'<tr class="{"eigen" if r["eigen"] else ""}"><td class="mitte"><span class="medaille {medaille[r["rang"] - 1] if r["punkte"] > 0 and r["rang"] <= 3 else ""}">{r["rang"]}.</span></td>'
        f'<th scope="row">{e(r["gestuet"])}{" (du)" if r["eigen"] else ""}</th>'
        f'<td class="zahl spalte">{r["punkte"]}</td><td class="balkenzelle" aria-hidden="true"><span class="balken" style="width:{r["punkte"] / hoechste * 100:.0f}%"></span></td>'
        + "".join(f'<td class="mitte{" null spalte" if n == 0 and k == 0 else " null" if n == 0 else " spalte" if k == 0 else ""}">{"–" if n == 0 else n}</td>' for k, n in enumerate(r["plaetze"]))
        + "</tr>" for r in t["rangliste"])
    kopf = ('<tr><th scope="col" class="mitte kap">Rang</th><th scope="col" class="ohne-kap">Gestüt</th>'
            '<th scope="col" class="zahl spalte kap" colspan="2" style="text-align:left">Punkte</th>'
            + "".join(f'<th scope="col" class="mitte{" spalte" if i == 0 else ""}" aria-label="Zahl der Plätze {i + 1}">{i + 1}.</th>' for i in range(4)) + "</tr>")
    ehrungen = "".join(f"<li>{e(x)}</li>" for x in w["ehrungen"])
    koerper = f"""<div class="karten" role="tablist" aria-label="Wertung">{karten}</div>
      <section class="rangliste">
        <h3>{pikto('pokal' if t['disziplin'] == 'schau' else 'wind')} {e(t['titel'])}{info('i-jahreswertung', 'Jahreswertung', True)}
          <span class="klein leise abstand" style="margin-left:auto;font-style:italic">{e(abstand)}</span></h3>
        <table class="tabelle" data-flaeche="Blatt"><caption class="unsichtbar">{e(t['titel'])}</caption>
          <thead>{kopf}</thead><tbody>{zeilen}</tbody></table>
      </section>
      <h3>{pikto('stern')} Ehrungen des Gestüts</h3>
      <ul class="liste klein ehrungen">{ehrungen}</ul>"""
    f = fenster("blatt", "breit", "Jahreswertung der Gestüte", koerper, knopf("Schließen"),
                untertitel=f"Jahr {w['jahr']} · {w['gewertet']} Festtage gewertet, {w['ausstehend']} ausstehend",
                reiter=reiter, koerper_klasse="ohne-lineatur")
    f += zettel("i-jahreswertung", "jahreswertung", handbuch=True)
    seite("fensterart-tabelle.html", "Lange Tabelle (Jahreswertung)", "labor", f, "Klicke auf einen Arbeitsplatz.",
          zeiger=zeiger_bild("hand", "#karte-regional-schau", "0.35,0.6"),
          beschreibung="Lange Tabelle als Kontobuch: Wertungskarten, Rangliste mit Spaltenlinien, Ehrungen; das Blatt scrollt")


# ---------------------------------------------------------------------------------------------------------- Zustandstafel

def zustandstafel() -> None:
    spalten = ["Ruhe", "Schweben (Maus)", "Fokus (Tastatur)", "Gedrückt", "Gesperrt"]
    zust = ["", "schwebt", "fokus", "gedrueckt", "gesperrt"]

    def zeile(name: str, erklaerung: str, bau, gesperrt: bool = True, grund: str = "") -> str:
        zellen = []
        for z in zust:
            if z == "gesperrt" and not gesperrt:
                zellen.append('<td class="leer">–</td>')
            else:
                zellen.append(f"<td>{bau(z)}</td>")
        return f'<tr><th scope="row"><strong>{name}</strong><br><span class="klein leise">{erklaerung}</span></th>{"".join(zellen)}</tr>'

    def k(text, art="", symbol=""):
        def bau(z):
            if z == "gesperrt":
                return knopf(text, art, symbol=symbol, grund="Dir fehlen 1251 Gold.", kennung="")
            return knopf(text, art, symbol=symbol, zustand=z)
        return bau

    def reiter(z):
        return ('<div class="reiter" style="margin:0;width:max-content"><button type="button" role="tab" class="kap" aria-selected="true">Kaufen</button>'
                f'<button type="button" role="tab" class="kap {z}" aria-selected="false">Verkaufen</button></div>')

    def griff(z):
        return f'<button type="button" class="griff kap {z}" role="tab" aria-selected="false" style="background:#d9dcb4">Lebensbuch</button>'

    def eintrag(z):
        b = I["post"][2]
        return (f'<button type="button" class="eintrag ungelesen {z}" style="width:12.5rem"><span class="siegelpunkt"></span>'
                f'<span><strong>Jahresbeitrag</strong><br><span class="klein leise">Verband · Woche 1</span></span></button>')

    def karte(z):
        return (f'<button type="button" class="karte {z}" style="width:12.5rem"><span class="titel">{pikto("pokal")} Schau</span>'
                '<span><span class="medaille bronze">3.</span> <span class="ziffern">18</span> Punkte</span></button>')

    def feld(z):
        dis = " disabled" if z == "gesperrt" else ""
        return f'<label class="feld" style="width:9.5rem"><span>Rufname</span><input type="text" value="{"Glimmer" if z in ("fokus", "gedrueckt") else ""}" class="{z}"{dis}></label>'

    def ankreuzen(z):
        dis = " disabled" if z == "gesperrt" else ""
        return f'<label class="ankreuzen {z if z != "fokus" else ""}"><input type="checkbox" checked class="{"fokus" if z == "fokus" else ""}"{dis}><strong>Große Schrift</strong></label>'

    def info_z(z):
        return f'<span style="font-size:1.2em">Werte <button type="button" class="info {z}" aria-label="Erklärung"><span aria-hidden="true">i</span></button></span>'

    def leisten(z):
        if z == "gesperrt":
            inhalt = '<button type="button" class="leistenknopf kap" disabled><span aria-hidden="true">◄</span>&nbsp;Zurück</button>'
        else:
            inhalt = f'<button type="button" class="leistenknopf kap {z}"><span aria-hidden="true">◄</span>&nbsp;Stall</button>'
        return f'<div class="marmor">{inhalt}</div>'

    def schliessen(z):
        return f'<button type="button" class="schliessen {z}" style="position:relative;right:auto;top:auto" aria-label="Schließen"><span>×</span></button>'

    def link(z):
        return f'<a href="#" class="{z}">Im Handbuch</a>'

    zeilen = [
        zeile("Hauptaktion", "rotes Etikett", k("Ausbauen", "", "plus")),
        zeile("Nebenaktion", "helles Etikett", k("Ansehen", "leise")),
        zeile("Bestätigen", "grünes Etikett (heute .moos)", k("Bestätigen", "moos", "haken")),
        zeile("Kleiner Knopf", "in Listen", k("Kaufen", "klein", "waage")),
        zeile("Karteireiter", "über dem Inhalt (Blatt)", reiter, gesperrt=False),
        zeile("Griffregister", "am Seitenrand (Buch)", griff, gesperrt=False),
        zeile("Listeneintrag", "Post, Spielstände", eintrag, gesperrt=False),
        zeile("Wahlkarte", "Jahreswertung", karte, gesperrt=False),
        zeile("Textfeld", "Formulare", feld),
        zeile("Ankreuzfeld", "Einstellungen", ankreuzen),
        zeile("Info-Zeichen", "öffnet den Zettel", info_z, gesperrt=False),
        zeile("Leistenknopf", "auf Marmorpapier", leisten),
        zeile("Schließen", "Fensterecke", schliessen, gesperrt=False),
        zeile("Verweis", "im Zettel, im Text", link, gesperrt=False),
    ]
    kopf = "".join(f'<th scope="col">{s}</th>' for s in spalten)
    zeiger = """
      <div class="zeigerreihe">
        <figure><div class="flaechen"><span class="auf-blatt"><img src="texturen/zeiger-feder-dunkel-klein.png" alt=""></span><span class="auf-raum"><img src="texturen/zeiger-feder-dunkel-klein.png" alt=""></span><span class="auf-marmor"><img src="texturen/zeiger-feder-dunkel-klein.png" alt=""></span></div>
          <figcaption><strong>Grundzeiger: dunkle Feder</strong> (40 px). Spitze oben links.</figcaption></figure>
        <figure><div class="flaechen"><span class="auf-blatt"><img src="texturen/zeiger-hand-klein.png" alt=""></span><span class="auf-raum"><img src="texturen/zeiger-hand-klein.png" alt=""></span><span class="auf-marmor"><img src="texturen/zeiger-hand-klein.png" alt=""></span></div>
          <figcaption><strong>Hand, wie gezeichnet:</strong> verschwimmt auf hellem Papier.</figcaption></figure>
        <figure><div class="flaechen"><span class="auf-blatt"><img src="texturen/zeiger-hand-kontur-klein.png" alt=""></span><span class="auf-raum"><img src="texturen/zeiger-hand-kontur-klein.png" alt=""></span><span class="auf-marmor"><img src="texturen/zeiger-hand-kontur-klein.png" alt=""></span></div>
          <figcaption><strong>Hand mit Tintenkontur</strong> (Vorschlag über Klickbarem).</figcaption></figure>
      </div>"""
    text = f"""<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>Zustände der Bedienelemente</title>
<meta name="viewport" content="width=1280">
<link rel="stylesheet" href="fensterarten.css">
<style>
  body {{ background: url('texturen/b-leinen.webp') 0 0 / 300px; }}
  .tafelseite {{ width: 100%; max-width: 1280px; padding: 18px 20px 24px; margin: 0 auto; }}
  .tafel {{ position: relative; border: 22px solid transparent; border-image: url('texturen/b-blatt.webp') 44 fill / 22px stretch;
           padding: 0.4rem 1rem 1rem 2.6rem; filter: var(--schatten-papier); }}
  .tafel::before {{ content: ''; position: absolute; top: -14px; bottom: -14px; left: 1.55rem; width: 4px;
                   border-left: 1px solid var(--rand-rot); border-right: 1px solid var(--rand-rot); }}
  .tafel h1 {{ font: 400 1.6em/1.2 var(--schrift-kap); margin: 0; padding-bottom: 0.3rem; border-bottom: 3px double var(--rote-tinte); }}
  .tafel .unter {{ font-style: italic; color: var(--tinte-leise); margin: 0.3rem 0 0.4rem; }}
  .zustand {{ width: 100%; border-collapse: collapse; }}
  .zustand th, .zustand td {{ padding: 6px 8px; border-bottom: 1px solid var(--linie); text-align: left; vertical-align: middle; }}
  .zustand thead th {{ font: 400 1em/1.2 var(--schrift-kap); color: var(--rote-tinte); border-bottom: 1.5px solid var(--tinte); }}
  .zustand tbody th {{ width: 10rem; line-height: 1.25; font-weight: 500; }}
  .zustand td.leer {{ color: var(--tinte-leise); }}
  .marmor {{ display: inline-flex; padding: 9px 12px; background: url('texturen/b-marmor.webp') 0 0 / 300px; }}
  .zeigerreihe {{ display: flex; gap: 22px; margin-top: 0.8rem; }}
  .zeigerreihe figure {{ width: 360px; }}
  .flaechen {{ display: flex; }}
  .flaechen span {{ width: 110px; height: 70px; display: grid; place-items: center; }}
  .auf-blatt {{ background: #f6efdc; box-shadow: inset 0 0 0 1px var(--linie); }}
  .auf-raum {{ background: url('texturen/buehne-box.webp') 62% 55% / 900px; }}
  .auf-marmor {{ background: url('texturen/b-marmor.webp') 0 0 / 300px; }}
  .zeigerreihe figcaption {{ line-height: 1.3; margin-top: 0.3rem; }}
  h2.abschnitt {{ font: italic 400 1.25em/1.3 var(--schrift-titel); color: var(--rote-tinte); margin: 0.9rem 0 0; }}
</style>
</head>
<body data-abdunkeln="aus">
<main class="tafelseite">
  <section class="tafel" data-flaeche="Blatt">
    <h1>Zustände der Bedienelemente</h1>
    <p class="unter">Gleiche Regeln wie :hover, :focus-visible, :active und :disabled; hier als Standbild. Fokus ist immer der blaue Tintenring (Tastatur).</p>
    <table class="zustand"><thead><tr><th scope="col">Element</th>{kopf}</tr></thead><tbody>{''.join(zeilen)}</tbody></table>
    <h2 class="abschnitt">Mauszeiger (noch nicht entschieden)</h2>
    {zeiger}
  </section>
</main>
{SKRIPT}
</body>
</html>
"""
    (HIER / "fensterart-zustaende.html").write_text(text, encoding="utf-8")


# ---------------------------------------------------------------------------------------------------------- Bilder

def herkunft(ziel: Path, **angaben) -> None:
    ziel.with_suffix(".json").write_text(json.dumps(angaben, ensure_ascii=False, indent=2) + "\n")


def baue_bilder() -> None:
    """Kleine abgeleitete Bilder: Drachen-Bildchen aus den Aufnahmen des Spikes, Hand-Zeiger mit Tintenkontur."""
    quellen = {
        "drache-funkendrache": (SPIKE / "einfaerbung.jpg", (950, 70, 1460, 375)),
        "drache-glutdrache": (SPIKE / "einfaerbung.jpg", (950, 520, 1460, 825)),
        "drache-wyvern": (SPIKE / "arten.jpg", (770, 28, 1150, 320)),
    }
    for name, (quelle, kasten) in quellen.items():
        bild = Image.open(quelle).convert("RGB").crop(kasten)
        bild.thumbnail((240, 160), Image.LANCZOS)
        ziel = TEXTUREN / f"{name}.webp"
        bild.save(ziel, quality=86, method=6)
        herkunft(ziel, zweck="Bildchen eines Drachen in Listen der Proben (Platzhalter für DrachenBild der App)",
                 quelle=str(quelle.relative_to(WURZEL)), ausschnitt=list(kasten), erzeugt="Ausschnitt, keine Generierung")
    # Hand mit Tintenkontur: Alpha um 1 px erweitern und mit Tinte füllen, die Hand darüber
    hand = Image.open(TEXTUREN / "zeiger-hand.png").convert("RGBA")
    hand.thumbnail((38, 38), Image.LANCZOS)
    flaeche = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
    flaeche.alpha_composite(hand, (1, 1))
    a = flaeche.getchannel("A").point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MaxFilter(3))
    kontur = Image.new("RGBA", flaeche.size, (42, 31, 22, 0))
    kontur.putalpha(a.point(lambda v: round(v * 0.92)))
    kontur.alpha_composite(flaeche)
    ziel = TEXTUREN / "zeiger-hand-kontur-klein.png"
    kontur.save(ziel, optimize=True)
    herkunft(ziel, zweck="Mauszeiger über Klickbarem: zeigende Hand mit 1 px Tintenkontur (Vorschlag)",
             abgeleitet_von="texturen/zeiger-hand.png", verfahren="auf 38 px verkleinert, Alpha um 1 px erweitert, Kontur #2a1f16")


# ---------------------------------------------------------------------------------------------------------- Aufnahmen und Messung

# (Datei, Schalter, Name der Aufnahme, Fensterhöhe)
AUFTRAEGE = [
    ("fensterart-blatt-liste", "", "blatt-liste", 720),
    ("fensterart-blatt-liste", "schrift=gross", "blatt-liste-grosse-schrift", 720),
    ("fensterart-blatt-formular", "", "blatt-formular", 720),
    ("fensterart-blatt-formular", "schrift=gross", "blatt-formular-grosse-schrift", 720),
    ("fensterart-blatt-rueckfrage", "", "blatt-rueckfrage", 720),
    ("fensterart-blatt-rueckfrage", "abdunkeln=aus", "blatt-rueckfrage-ohne-abdunkeln", 720),
    ("fensterart-blatt-einstellungen", "", "blatt-einstellungen", 720),
    ("fensterart-pergament-urkunde", "", "pergament-urkunde", 720),
    ("fensterart-pergament-brief", "", "pergament-brief", 720),
    ("fensterart-pergament-brief", "schrift=gross", "pergament-brief-grosse-schrift", 720),
    ("fensterart-pergament-amtlich", "", "pergament-amtlich", 720),
    ("fensterart-pergament-amtlich", "schrift=gross", "pergament-amtlich-grosse-schrift", 720),
    ("fensterart-dialog-portraet", "", "dialog-portraet", 720),
    ("fensterart-dialog-portraet", "abdunkeln=aus", "dialog-portraet-ohne-abdunkeln", 720),
    ("fensterart-dialog-portraet", "schrift=gross", "dialog-portraet-grosse-schrift", 720),
    ("fensterart-tabelle", "", "tabelle", 720),
    ("fensterart-tabelle", "scroll=ende", "tabelle-gescrollt", 720),
    ("fensterart-tabelle", "schrift=gross", "tabelle-grosse-schrift", 720),
    ("fensterart-uebersicht", "", "uebersicht", 720),
    ("fensterart-uebersicht", "abdunkeln=aus", "uebersicht-ohne-abdunkeln", 720),
    ("fensterart-uebersicht", "fenster=zu", "uebersicht-ohne-fenster", 720),
    ("fensterart-zustaende", "", "zustaende", "auto"),
]
# Vergleich der Fenstermaße: dieselben Proben mit der heutigen Leseschrift der App
VERGLEICH = ["fensterart-blatt-liste", "fensterart-blatt-formular", "fensterart-blatt-rueckfrage", "fensterart-blatt-einstellungen",
             "fensterart-pergament-urkunde", "fensterart-pergament-brief", "fensterart-dialog-portraet", "fensterart-tabelle",
             "fensterart-uebersicht"]


def url(datei: str, schalter: str) -> str:
    return f"file://{HIER / (datei + '.html')}" + (f"?{schalter}" if schalter else "")


def browser(auftraege: list[dict]) -> list[dict]:
    """Alle Läufe in einem Chromium über aufnehmen.mjs (feste Fenstergröße für Bild und Messung)."""
    liste, aus = AUFNAHMEN / "_auftraege.json", AUFNAHMEN / "_ergebnis.json"
    liste.write_text(json.dumps(auftraege))
    subprocess.run(["node", str(HIER / "aufnehmen.mjs"), str(liste), str(aus)], check=True, timeout=1800)
    ergebnis = json.loads(aus.read_text())
    liste.unlink()
    aus.unlink()
    for r in ergebnis:
        if r["fehler"]:
            print("Fehler in", r["url"], r["fehler"], flush=True)
    return ergebnis


def linear(c: np.ndarray) -> np.ndarray:
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def leuchtdichte(rgb: np.ndarray) -> np.ndarray:
    lin = linear(rgb.astype(np.float64))
    return lin[..., 0] * 0.2126 + lin[..., 1] * 0.7152 + lin[..., 2] * 0.0722


def farbe(css: str) -> tuple[np.ndarray, float]:
    zahlen = [float(x) for x in re.findall(r"[\d.]+", css)]
    return np.array(zahlen[:3]), (zahlen[3] if len(zahlen) > 3 else 1.0)


def kontraste(messung: dict, grund_png: Path) -> list[dict]:
    """Kontrast jeder sichtbaren Textzeile gegen den Grund ohne Schrift (siehe Kopf der Datei)."""
    grund = np.asarray(Image.open(grund_png).convert("RGB"))
    zeilen = []
    for t in messung["texte"]:
        x0, y0 = max(0, int(t["x"]) + 1), max(0, int(t["y"]) + 1)
        x1, y1 = min(grund.shape[1], int(t["x"] + t["b"]) - 1), min(grund.shape[0], int(t["y"] + t["h"]) - 1)
        if x1 - x0 < 2 or y1 - y0 < 3:
            continue
        flaeche = grund[y0:y1, x0:x1].reshape(-1, 3)
        l_grund = leuchtdichte(flaeche)
        rgb, a = farbe(t["farbe"])
        a *= t["alpha"]
        mitte = np.median(flaeche, axis=0)
        wirksam = rgb * a + mitte * (1 - a)
        l_text = float(leuchtdichte(wirksam[None, :])[0])
        dunkel = l_text < float(np.median(l_grund))
        l_g = float(np.percentile(l_grund, 10 if dunkel else 90))
        hell, dunkl = (l_g, l_text) if dunkel else (l_text, l_g)
        zeilen.append({**{k: t[k] for k in ("text", "flaeche", "groesse", "gewicht", "kursiv", "schrift", "gesperrt")},
                       "farbe": "#%02x%02x%02x" % tuple(int(round(v)) for v in rgb), "deckkraft": round(a, 2),
                       "grund": "#%02x%02x%02x" % tuple(int(v) for v in mitte),
                       "kontrast": round((hell + 0.05) / (dunkl + 0.05), 2)})
    return zeilen


def nimm_auf() -> None:
    AUFNAHMEN.mkdir(parents=True, exist_ok=True)
    auftraege = []
    for datei, schalter, name, hoehe in AUFTRAEGE:
        auftraege.append({"url": url(datei, schalter), "breite": 1280, "hoehe": hoehe, "bild": str(AUFNAHMEN / f"{name}.png"), "messen": True})
        ohne = "&".join(x for x in (schalter, "ohne-text") if x)
        auftraege.append({"url": url(datei, ohne), "breite": 1280, "hoehe": hoehe, "bild": str(AUFNAHMEN / f"{name}-grund.png"), "messen": False})
    for datei in VERGLEICH:
        auftraege.append({"url": url(datei, "schrift=alt"), "breite": 1280, "hoehe": 720, "bild": None, "messen": True})
    laeufe = browser(auftraege)
    ergebnis: dict = {"aufnahmen": {}, "vergleich_alt": {}}
    for i, (datei, schalter, name, _) in enumerate(AUFTRAEGE):
        messung = laeufe[2 * i]["messung"] or {"texte": [], "fenster": []}
        roh, grund = AUFNAHMEN / f"{name}.png", AUFNAHMEN / f"{name}-grund.png"
        zeilen = kontraste(messung, grund)
        Image.open(roh).convert("RGB").save(AUFNAHMEN / f"{name}.webp", quality=82, method=6)
        roh.unlink()
        grund.unlink()
        ergebnis["aufnahmen"][name] = {"datei": datei, "schalter": schalter, "zeilen": zeilen, "fenster": messung["fenster"]}
        print((AUFNAHMEN / f"{name}.webp").relative_to(WURZEL), flush=True)
    for j, datei in enumerate(VERGLEICH):
        m = laeufe[2 * len(AUFTRAEGE) + j]["messung"] or {"fenster": []}
        ergebnis["vergleich_alt"][datei] = m["fenster"]
    (AUFNAHMEN / "messwerte.json").write_text(json.dumps(ergebnis, ensure_ascii=False, separators=(",", ":")) + "\n")
    auswerten(ergebnis)


def auswerten(ergebnis: dict) -> None:
    """Kurzfassung: kleinster Kontrast je Fläche und Schriftfarbe (ohne gesperrte Knöpfe), Fenstermaße."""
    gruppen: dict[tuple, list] = {}
    for name, a in ergebnis["aufnahmen"].items():
        for z in a["zeilen"]:
            if z["gesperrt"]:
                continue
            gruppen.setdefault((z["flaeche"], z["farbe"]), []).append((z["kontrast"], z["groesse"], name, z["text"]))
    print("\nKontrast (kleinster Wert je Fläche und Schriftfarbe; Größe der kleinsten Schrift dort):")
    for (flaeche, f), werte in sorted(gruppen.items()):
        k, g, name, text = min(werte)
        print(f"  {flaeche:24} {f}  min {k:5.2f}  Median {float(np.median([w[0] for w in werte])):5.2f}  "
              f"kleinste Schrift {min(w[1] for w in werte):4.1f} px  n={len(werte):3}  ({name}: {text[:30]})")
    gesperrt = [z["kontrast"] for a in ergebnis["aufnahmen"].values() for z in a["zeilen"] if z["gesperrt"]]
    if gesperrt:
        print(f"  gesperrte Knöpfe: {min(gesperrt):.2f} bis {max(gesperrt):.2f} (WCAG nimmt gesperrte Bedienelemente aus)")
    print("\nFenstermaße (Körper: sichtbar / Inhalt in px; alt = Atkinson 15,3 px):")
    for name, a in ergebnis["aufnahmen"].items():
        for f in a["fenster"]:
            k = f["koerper"] or {}
            alt = next((x for x in ergebnis["vergleich_alt"].get(a["datei"], []) if x["flaeche"] == f["flaeche"]), None)
            alt_text = f"  alt: {alt['koerper']['inhalt']}" if alt and alt.get("koerper") and not a["schalter"] else ""
            print(f"  {name:34} {f['flaeche']:10} {f['breite']} × {f['hoehe']}  Körper {k.get('sichtbar')} / {k.get('inhalt')}{alt_text}")


def main() -> None:
    baue_bilder()
    probe_post()
    probe_bauplaene()
    probe_name()
    probe_rueckfrage()
    probe_einstellungen()
    probe_urkunde()
    probe_brief()
    probe_amtlich()
    probe_haendlerin()
    probe_jahreswertung()
    zustandstafel()
    if "--ohne-aufnahmen" not in sys.argv:
        nimm_auf()


if __name__ == "__main__":
    main()
