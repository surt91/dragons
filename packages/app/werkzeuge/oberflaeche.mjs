/**
 * Prüfung der Oberfläche im Stil „Zuchtbuch“ (Arbeitspaket 6) im echten Browser: öffnet jedes Fenster der App in
 * einem Vorführstand, nimmt es normal und mit großer Schrift auf und prüft dabei
 *
 * - D, Lineatur: Keine Linie (waagrechter Rand bis 3 px, z. B. Zeilenlinien von Listen, Tabellen, Kopf und Fuß) läuft
 *   durch Schrift. Gemessen wird jede Linie gegen die Zeilenkästen aller Texte, die nicht im Element der Linie selbst
 *   stehen; dazu darf es keine wiederholte Lineatur als Hintergrundbild geben.
 * - E, Mauszeiger: Jedes sichtbare Element der Fensterschicht und der Leiste hat einen Zeiger im Stil (`cursor` mit
 *   `url(…)`), auch gesperrte Knöpfe und Textfelder. Kein Systemzeiger.
 * - Kontrast: schreibt Lage, Farbe und Deckkraft jeder sichtbaren Textzeile und ein Bild des Grundes ohne Schrift;
 *   `werkzeuge/kontrast.py` rechnet daraus den Kontrast nach WCAG.
 *
 * Optionen je Eintrag: `fokus` (Element zeigen und fokussieren), `zeige` (Element in den Blick rollen), `waehle`
 * ([Auswahlfeld, Wert] setzen), `aufklappen` (<details> öffnen), `warten` (ms, für Minispiele bis zum Halt), `gross: false`.
 *
 * Aufruf (im Wurzelverzeichnis):
 *   npx vite build packages/app --outDir /tmp/dg-ap6-dist   (oder ein anderer Ordner, siehe AUSGABE)
 *   node packages/app/werkzeuge/oberflaeche.mjs [--nur <name,…>] [--ohne-gross] [--ohne-kontrast]
 *   python3 -I packages/app/werkzeuge/kontrast.py
 * Bilder: packages/app/screenshots/fenster/<name>.jpg und <name>-gross.jpg (fotos_ablegen.py legt sie als WebP ab und
 * schreibt die Übersicht screenshots/index.html); Prüfbericht
 * pruefung.json daneben. Umgebung: AUSGABE (gebaute App, Standard /tmp/dg-ap6-dist), PORT (Vorschau, Standard 4241),
 * CDP_PORT (Browser, Standard 9341; cdp.mjs bricht ab, wenn er belegt ist), FENSTER_ZIEL
 * (anderer Ordner für Bilder und Prüfbericht), PRUEF_ROH (Zwischendateien für kontrast.py, Standard /tmp/dg-ap6-pruefung),
 * GRAFIK (siehe cdp.mjs; mit SwiftShader dauert der Lauf rund 50 Minuten).
 * Rückgabe 1, wenn eine Prüfung etwas findet (Befunde je Art am Ende) oder die Konsole Fehler meldet; gewollte
 * Abweichungen stehen in ERWARTET (zählen nicht, ein veralteter Eintrag gibt einen Hinweis).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { starteBrowser, starteVite } from './cdp.mjs';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const ziel = process.env.FENSTER_ZIEL ?? join(app, 'screenshots', 'fenster');
const roh = process.env.PRUEF_ROH ?? '/tmp/dg-ap6-pruefung';
mkdirSync(ziel, { recursive: true });
mkdirSync(roh, { recursive: true });
const ausgabe = process.env.AUSGABE ?? '/tmp/dg-ap6-dist';
const port = Number(process.env.PORT ?? 4241);
const argumente = process.argv.slice(2);
const nur = argumente.includes('--nur') ? argumente[argumente.indexOf('--nur') + 1].split(',') : null;
const mitGross = !argumente.includes('--ohne-gross');
const mitKontrast = !argumente.includes('--ohne-kontrast');

/** Name → Adresse (Vorführstand und Fenster wie in werkzeuge/aufnehmen.sh). */
const FENSTER = [
  ['01-einstieg', '?demo=start#/hof?fenster=einstieg'],
  ['02-steckbrief', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3'],
  ['03-steckbrief-lebensbuch', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:lebensbuch'],
  ['04-steckbrief-gene', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:gene'],
  // Daumenregister mit Tastaturfokus: Zettel mit dem Namen und Statuszeile
  ['04b-steckbrief-register-fokus', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:gene', [1600, 900], { fokus: '[data-daumenregister] [role="tab"]:nth-child(4)' }],
  ['05-steckbrief-abstammung', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:abstammung'],
  ['06-zuwendung', '?demo=ausgebaut#/box/D3?fenster=zuwendung:D3'],
  ['07-name', '?demo=ausgebaut#/box/D3?fenster=name:D3'],
  ['08-futterplan', '?demo=ausgebaut#/stall?fenster=futterplan:D3'],
  ['09-futterplaene', '?demo=ausgebaut#/stall?fenster=plaene'],
  ['10-plan-der-jahreszeit', '?demo=start#/hof?fenster=jahreszeit'],
  ['11-halt', '?demo=schlupf#/bruthaus?fenster=halt'],
  ['12-rueckfrage-weiter', '?demo=start#/hof?fenster=weiterFragen'],
  ['13-ausflug', '?demo=ausgebaut#/box/D3?fenster=ausflug:D3'],
  ['14-technik', '?demo=ausgebaut#/box/D3?fenster=technik:D3'],
  ['15-bindungsmoment', '?demo=ausgebaut#/kontor?fenster=bindungsmoment:erster'],
  ['16-kinderstube', '?demo=kinderstube#/bruthaus?fenster=kinderstube'],
  ['17-standardtafel', '?demo=ausgebaut#/kontor?fenster=standardtafel:funkendrache:D3'],
  ['18-jahreswertung', '?demo=ausgebaut#/kontor?fenster=jahreswertung'],
  ['19-freie-box', '?demo=ausgebaut#/stall?fenster=freieBox'],
  ['20-ei', '?demo=zucht#/bruthaus?fenster=ei:gelege'],
  ['21-eierkiste', '?demo=zucht#/bruthaus?fenster=eierkiste'],
  ['22-temperatur', '?demo=ausgebaut#/bruthaus?fenster=temperatur'],
  ['23-paarungsbuch', '?demo=zucht#/bruthaus?fenster=paarung'],
  ['24-geraet', '?demo=zucht#/labor?fenster=geraet:musterlinse'],
  ['25-labortafel', '?demo=zucht#/labor?fenster=geraete'],
  ['26-zuchtbuch', '?demo=zucht#/kontor?fenster=zuchtbuch:D3'],
  ['27-zuchtbuch-plaetze', '?demo=zucht#/kontor?fenster=zuchtbuch:eingetragen'],
  ['28-deckkatalog', '?demo=zucht#/stadt?fenster=deckkatalog'],
  ['29-farbschlaege', '?demo=zucht#/stadt?fenster=farbschlag'],
  ['30-verbandshaus', '?demo=zucht#/stadt?fenster=verbandshaus'],
  ['31-spielstaende', '?demo=zucht#/hof?fenster=spielstaende'],
  ['32-person', '?demo=ausgebaut#/stall?fenster=person:stallbursche'],
  ['33-gesindeboerse', '?demo=ausgebaut#/stadt?fenster=gesinde'],
  ['34-drachenhaendlerin', '?demo=ausgebaut#/haendlerhof?fenster=haendler'],
  ['35-feinmechaniker', '?demo=zucht#/stadt?fenster=geraetehaendler'],
  ['36-anschlagbrett', '?demo=ausgebaut#/stadt?fenster=anschlagbrett'],
  // Testmodus und Halt stehen hinter dem Hash (die Fensterschicht liest nur dort); vorn wirkten sie nicht
  ['37-minispiel', '?demo=ausgebaut#/stadt?fenster=minispiel:erster&test=gut&halt=4', [1600, 900], { warten: 7000 }],
  ['38-ergebnis', '?demo=ausgebaut#/kontor?fenster=ergebnis:letzter'],
  ['39-post', '?demo=ausgebaut#/kontor?fenster=post'],
  ['40-brief-bericht', '?demo=schlupf#/kontor?fenster=brief:zeitraum'],
  ['41-brief-schlupfbrief', '?demo=zucht#/kontor?fenster=brief:schlupfbrief'],
  ['42-brief-urkunde', '?demo=ausgebaut#/kontor?fenster=brief:urkunde'],
  ['43b-brief-amtlich', '?demo=ausgebaut#/kontor?fenster=brief:verband'],
  ['43c-brief-alltag-einladung', '?demo=ausgebaut#/kontor?fenster=brief:einladung'],
  ['44-kalender', '?demo=ausgebaut#/kontor?fenster=kalender'],
  ['45-pokalschrank', '?demo=ausgebaut&trophaeen=viele#/kontor?fenster=pokale'],
  ['46-truhe', '?demo=ausgebaut#/kontor?fenster=finanzen'],
  ['47-notizbuch', '?demo=zucht#/kontor?fenster=notizbuch'],
  ['48-ahnengalerie', '?demo=zucht#/kontor?fenster=notizbuch:ahnen'],
  ['49-sonnenwiese', '?demo=ausgebaut#/hof?fenster=sonnenwiese'],
  ['50-menue', '?demo=ausgebaut#/hof?fenster=menue'],
  ['51-handbuch', '?demo=ausgebaut#/kontor?fenster=handbuch:rueckdeckung'],
  ['52-ausbau', '?demo=ausgebaut#/hof?fenster=ausbau:stall'],
  ['53-bauplaene', '?demo=ausgebaut#/kontor?fenster=bauplaene'],
  // Lindwurm (ADR 0017, Vorführstand `lindwurm`): Händlerin, Deckkatalog, Standardtafel, Artklassen, verdeckte Flügel, Kriechwyvern
  ['54-lindwurm-haendlerin', '?demo=lindwurm#/haendlerhof?fenster=haendler'],
  ['54b-lindwurm-deckkatalog', '?demo=lindwurm#/stadt?fenster=deckkatalog:D114'],
  ['54c-lindwurm-standardtafel', '?demo=lindwurm#/kontor?fenster=standardtafel:lindwurm:D114'],
  ['54d-lindwurm-anschlagbrett', '?demo=lindwurm#/stadt?fenster=anschlagbrett', [1600, 900], { waehle: ['[data-plakat="dorf-schau"] select', 'D114'] }],
  ['54e-lindwurm-ei', '?demo=lindwurm#/bruthaus?fenster=ei:gelege', [1600, 900], { zeige: '[data-info="verdeckteAnlage"]' }],
  ['54f-lindwurm-steckbrief-gene', '?demo=lindwurm#/box/D114?fenster=steckbrief:D114:gene', [1600, 900], { zeige: '[data-info="verdeckteAnlage"]' }],
  ['54g-kriechwyvern-steckbrief-gene', '?demo=lindwurm#/bruthaus?fenster=steckbrief:D122:gene', [1600, 900], { zeige: '[data-info="stummelfluegel"]' }],
  ['54h-kriechwyvern-zuchtbuch', '?demo=lindwurm#/kontor?fenster=zuchtbuch:D123'],
  ['54i-kriechwyvern-paarungsbuch', '?demo=lindwurm#/bruthaus?fenster=paarung:D6:K3F6'],
  ['54j-lindwurm-handbuch', '?demo=lindwurm#/kontor?fenster=handbuch:lindwurm'],
  ['54k-lindwurm-haendlerhof', '?demo=lindwurm#/haendlerhof'],
  ['54l-lindwurm-box', '?demo=lindwurm#/box/D114'],
  ['54m-lindwurm-haendlerhof-rechts', '?demo=lindwurm#/haendlerhof?blick=1'],
  ['54n-lindwurm-haendlerhof-hotspots', '?demo=lindwurm#/haendlerhof?hotspots'],
  ['54o-lindwurm-stall', '?demo=lindwurm#/stall'],
  ['54p-kriechwyvern-kinderstube', '?demo=lindwurm#/bruthaus?fenster=kinderstube:D122'],
  ['54q-kriechwyvern-bruthaus', '?demo=lindwurm#/bruthaus'],
  // Bodenrennen (ADR 0017): Minispiel am Boden in drei Phasen, Techniken, Ergebnis mit Gastgestüten, Kriechwyvern
  ...[4, 12, 26].map((t) => [`55-bodenrennen-${t}s`, `?demo=lindwurm#/stadt?fenster=minispiel:erster&test=gut&halt=${t}`, [1600, 900], { gross: false, warten: (t + 3) * 1000 }]),
  ['55b-technik-lindwurm', '?demo=lindwurm#/box/D114?fenster=technik:D114'],
  ['55c-ergebnis-bodenrennen', '?demo=lindwurm#/kontor?fenster=ergebnis:letzter', [1600, 900], { aufklappen: 'details', zeige: '[data-info="gastgestuet"]' }],
  ['55d-kriechwyvern-steckbrief', '?demo=lindwurm#/bruthaus?fenster=steckbrief:D122'],
  // Zielschießen (ADR 0018, Vorführstand `zielschiessen`): drei Plakate, Minispiel in drei Phasen, Techniken, Ergebnis
  ['56-zielschiessen-anschlagbrett', '?demo=zielschiessen#/stadt?fenster=anschlagbrett'],
  ...[3, 8, 14].map((t) => [`56b-zielschiessen-${t}s`, `?demo=zielschiessen#/stadt?fenster=minispiel:erster&test=gut&halt=${t}`, [1600, 900], { gross: false, warten: (t + 4) * 1000 }]),
  ['56c-zielschiessen-technik', '?demo=zielschiessen#/box/D3?fenster=technik:D3'],
  ['56d-zielschiessen-ergebnis', '?demo=zielschiessen#/kontor?fenster=ergebnis:letzter'],
  ['56e-zielschiessen-jahreswertung', '?demo=zielschiessen#/kontor?fenster=jahreswertung'],
  ['56f-zielschiessen-schiessmeister', '?demo=zielschiessen#/stall?fenster=person:schiessmeister-konrad'],
  ['60-uebersicht', '?demo=ausgebaut#/hof'],
  ['61-uebersicht-hotspots', '?demo=ausgebaut#/hof?hotspots'],
  ['62-stall', '?demo=ausgebaut#/stall'],
  ['63-box', '?demo=ausgebaut#/box/D3'],
  // Formate: Bedienelemente auf der Bühne bleiben ganz sichtbar, nur das Raumbild wird beschnitten; die Leiste weicht
  ['64-uebersicht-1280', '?demo=ausgebaut#/hof', [1280, 720]],
  ['65-post-1280', '?demo=ausgebaut#/kontor?fenster=post', [1280, 720]],
  ...[['stall', 'stall'], ['stall-1', 'stall', '&stufen=stall:1'], ['stall-2', 'stall', '&stufen=stall:2'], ['stall-3', 'stall', '&stufen=stall:3'],
    ['stadt', 'stadt'], ['haendlerhof', 'haendlerhof'], ['kontor', 'kontor'], ['hof', 'hof'], ['labor', 'labor'], ['bruthaus', 'bruthaus'],
    ['bruthaus-kinderstube', 'bruthaus', '', 'demo=kinderstube'], ['box', 'box/D3']]
    .flatMap(([name, raum, zusatz = '', demo = 'demo=ausgebaut']) => [[1280, 720], [1600, 900], [1920, 1080], [1280, 1024]]
      .map(([b, h]) => [`7-${name}-${b}x${h}`, `?${demo}${zusatz}#/${raum}`, [b, h]])),
  // Füllung neben der Bühne: drei Vorschläge (Auflage 5c), je Kontor (ohne Panorama) und Stall (Panorama), drei Formate
  ...['kontor', 'box/D3', 'stall'].flatMap((raum) => [[1280, 1024], [1600, 900], [1920, 1080]]
    .map(([b, h]) => [`8-fuellung-ornament-${raum.replace('/D3', '')}-${b}x${h}`, `?demo=ausgebaut#/${raum}`, [b, h], { gross: false }])),
  // sehr breit: Räume ohne Panorama mittig, ohne Schiebepfeile, Seitenreserve und Füllung (das Kontor ist seit 2026-11-15 ein Panorama)
  ...['kontor', 'labor', 'hof', 'box/D3'].map((raum) => [`7-${raum.replace('/D3', '')}-2560x1080`, `?demo=ausgebaut#/${raum}`, [2560, 1080]]),
  // Panoramen ans rechte Ende geblickt
  ...['stall', 'stadt', 'haendlerhof', 'bruthaus', 'kontor'].map((raum) => [`7-${raum}-rechts-1600x900`, `?demo=ausgebaut#/${raum}?blick=1`, [1600, 900]]),
  // Kontor-Panorama (Bauwinkel rechts) in den Prüfformaten
  ...[[1280, 1024], [1920, 1080], [2560, 1080]].map(([b, h]) => [`7-kontor-rechts-${b}x${h}`, '?demo=ausgebaut#/kontor?blick=1', [b, h]]),
  ['7-haendlerin-1920x1080', '?demo=ausgebaut#/haendlerhof?fenster=haendler', [1920, 1080]],
];

/**
 * Erwartete Befunde: gewollte Abweichungen, die die Prüfung meldet, die aber nicht rot machen sollen – damit Rot
 * „etwas Neues“ heißt. Je Eintrag: Aufnahme (Dateiname ohne Endung, große Schrift mit „-gross“), Art (Schlüssel aus
 * ARTEN), wo (Element am Ende des Pfads: Tag, z. B. 'canvas'), Grund und Datum der Entscheidung. Tritt ein erwarteter
 * Befund nicht mehr auf, meldet die Prüfung einen Hinweis: dann den Eintrag löschen.
 */
const ERWARTET = [
  ...['56b-zielschiessen-3s', '56b-zielschiessen-8s', '56b-zielschiessen-14s'].map((aufnahme) => ({
    aufnahme, art: 'zeiger', wo: 'canvas', datum: '2026-11-15',
    grund: 'Über der Leinwand des Zielschießens ist das Fadenkreuz der Zeiger (--zeiger-verborgen); vom Auftraggeber im Spieltest bestätigt',
  })),
];

const server = await starteVite({ port, cwd: app, argumente: ['preview', '--outDir', ausgabe] });
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const b = await starteBrowser({ breite: 1600, hoehe: 900, port: Number(process.env.CDP_PORT ?? 9341) });

/** Im Fenster der Seite: Linien gegen Schrift, Zeiger, Textzeilen. */
const PRUEFEN = `(() => {
  const bereich = [document.querySelector('[data-fensterschicht]'), document.querySelector('[data-leiste]')].filter(Boolean);
  const sichtbar = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }); };
  // absolut gesetzt mit Bezug außerhalb des Scrollbereichs k (z. B. das Daumenregister am Seitenrand): wird von ihm
  // weder beschnitten noch gescrollt
  const ausserhalb = (el, k) => { for (let a = el; a && a !== k; a = a.parentElement) { const pos = getComputedStyle(a).position; if ((pos === 'absolute' || pos === 'fixed') && !(a.offsetParent && k.contains(a.offsetParent))) return true; } return false; };
  const pfad = (el) => { const t = []; for (let a = el; a && t.length < 4 && a !== document.body; a = a.parentElement) t.unshift(a.tagName.toLowerCase() + (a.classList.length ? '.' + [...a.classList].slice(0, 2).join('.') : '')); return t.join(' > '); };
  // Textzeilen
  const texte = [];
  for (const wurzel of bereich) {
    const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('.unsichtbar, script, style, svg') || !sichtbar(el)) continue;
      let clip = { l: 0, t: 0, r: innerWidth, b: innerHeight };
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const c = a.getBoundingClientRect(); clip = { l: Math.max(clip.l, c.left), t: Math.max(clip.t, c.top), r: Math.min(clip.r, c.right), b: Math.min(clip.b, c.bottom) }; }
      }
      let alpha = 1;
      for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); alpha *= +s.opacity; const m = /opacity\\(([\\d.]+)\\)/.exec(s.filter); if (m) alpha *= +m[1]; }
      const cs = getComputedStyle(el);
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) {
        const l = Math.max(q.left, clip.l), o = Math.max(q.top, clip.t), re = Math.min(q.right, clip.r), u = Math.min(q.bottom, clip.b);
        if (re - l < 3 || u - o < 0.8 * q.height || q.height < 6) continue;
        const hit = document.elementFromPoint((l + re) / 2, (o + u) / 2);
        const oben = !!hit && (hit === el || el.contains(hit) || hit.contains(el));
        texte.push({ text: n.data.trim().slice(0, 50), x: l, y: o, b: re - l, h: u - o, farbe: cs.color, alpha, groesse: parseFloat(cs.fontSize), gewicht: +cs.fontWeight, gesperrt: !!el.closest(':disabled, [aria-disabled="true"]'), oben, el: pfad(el), _el: el });
      }
    }
  }
  // Linien: waagrechte Ränder bis 3 px mit sichtbarer Farbe, ohne Rahmenbild
  const linien = [];
  const lineatur = [];
  for (const wurzel of bereich) for (const el of [wurzel, ...wurzel.querySelectorAll('*')]) {
    if (!sichtbar(el)) continue;
    const s = getComputedStyle(el);
    // waagrechte Lineatur als Hintergrund: wiederholter Verlauf von oben nach unten (Schraffuren laufen schräg)
    for (const m of s.backgroundImage.matchAll(/repeating-linear-gradient\\(([^,]+),/g)) {
      if (/^(rgb|#|to bottom|to top|180deg|0deg|transparent)/.test(m[1].trim())) lineatur.push(pfad(el));
    }
    if (s.borderImageSource !== 'none') continue;
    if (parseFloat(s.borderTopLeftRadius) > 4) continue;
    const r = el.getBoundingClientRect();
    // sichtbarer Ausschnitt (scrollende Vorfahren): verdeckte Linien zählen nicht
    let clip = { l: 0, t: 0, r: innerWidth, b: innerHeight };
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const sa = getComputedStyle(a);
      if (sa.overflowX !== 'visible' || sa.overflowY !== 'visible') { const c = a.getBoundingClientRect(); clip = { l: Math.max(clip.l, c.left), t: Math.max(clip.t, c.top), r: Math.min(clip.r, c.right), b: Math.min(clip.b, c.bottom) }; }
    }
    for (const seite of ['Top', 'Bottom']) {
      const breite = parseFloat(s['border' + seite + 'Width']);
      const farbe = s['border' + seite + 'Color'];
      if (!(breite > 0 && breite <= 3.5) || s['border' + seite + 'Style'] === 'none' || /, 0\\)$|transparent/.test(farbe)) continue;
      const y0 = seite === 'Top' ? r.top : r.bottom - breite;
      if (y0 + breite <= clip.t || y0 >= clip.b) continue;
      linien.push({ el, x0: Math.max(r.left, clip.l), x1: Math.min(r.right, clip.r), y0, y1: y0 + breite, pfad: pfad(el) });
    }
  }
  const verstoesse = [];
  for (const t of texte) {
    if (!t.oben) continue;
    for (const li of linien) {
      if (li.el.contains(t._el)) continue;
      const waag = Math.min(li.x1, t.x + t.b) - Math.max(li.x0, t.x);
      const senk = Math.min(li.y1, t.y + t.h - 2) - Math.max(li.y0, t.y + 2);
      if (waag > 2 && senk > 0) verstoesse.push({ text: t.text, textPfad: t.el, linie: li.pfad, y: Math.round(li.y0) });
    }
  }
  // Mauszeiger
  const zeiger = [];
  for (const wurzel of bereich) for (const el of [wurzel, ...wurzel.querySelectorAll('*')]) {
    if (!sichtbar(el) || el.closest('svg') && el.tagName !== 'svg') continue;
    const c = getComputedStyle(el).cursor;
    if (!c.includes('url(')) zeiger.push({ el: pfad(el), cursor: c });
  }
  // Bedienelemente auf der Bühne ganz im sichtbaren Bereich (der Beschnitt betrifft nur das Raumbild)
  const flaeche = document.querySelector('.buehnenflaeche')?.getBoundingClientRect();
  const verdeckt = [];
  if (flaeche) {
    for (const el of document.querySelectorAll('.raumtitel, .platzhalter-schild, .schild, .pfeil:not(.ende), .hotspot-liste button')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const waagrechtImBild = r.right > flaeche.left && r.left < flaeche.right;
      if (el.matches('.hotspot-liste button')) {
        // Hotspots: mindestens die Hälfte der Höhe sichtbar (waagrecht dürfen Panoramen scrollen)
        const h = Math.min(r.bottom, flaeche.bottom) - Math.max(r.top, flaeche.top);
        if (waagrechtImBild && h < 0.5 * r.height) verdeckt.push({ el: pfad(el), r: [r.left, r.top, r.right, r.bottom].map(Math.round) });
        continue;
      }
      const senkrecht = r.top >= flaeche.top - 1 && r.bottom <= flaeche.bottom + 1;
      const waagrecht = r.left >= flaeche.left - 1 && r.right <= flaeche.right + 1;
      // Namensschilder: senkrecht immer ganz; waagrecht dürfen sie in Panoramen aus dem Blick scrollen
      if (el.matches('.schild') ? waagrechtImBild && !senkrecht : !(senkrecht && waagrecht)) {
        verdeckt.push({ el: pfad(el) + (el.textContent?.trim() ? ' „' + el.textContent.trim().slice(0, 40) + '“' : ''), r: [r.left, r.top, r.right, r.bottom].map(Math.round) });
      }
    }
  }
  // Folgezeilen eines Eintrags beginnen nicht links der ersten Textzeile (hängender Einzug bei Datum-/Wert-Spalten):
  // Hat die erste Zeile eine Spaltenlücke (> 1,2 em), stehen alle weiteren Zeilen bündig mit dem Text danach.
  const einzug = [];
  // Nur echter Fließtext: Blockbehälter, deren Text über reine Inline-Elemente erreichbar ist. Flex- und Grid-Zeilen
  // (Name links, Wert rechts, Beschreibung darunter) sind getrennte Zellen und gehören nicht dazu.
  const FLUSS = new Set(['block', 'list-item', 'table-cell', 'flow-root']);
  const inline = (e) => { const d = getComputedStyle(e).display; return d.startsWith('inline') || d === 'contents'; };
  for (const el of document.querySelectorAll('[data-fensterschicht] *')) {
    if (!FLUSS.has(getComputedStyle(el).display) || !el.checkVisibility({ visibilityProperty: true })) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const rects = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim() || n.parentElement?.closest('.unsichtbar')) continue;
      let weg = n.parentElement, fliesst = true;
      while (weg && weg !== el) { if (!inline(weg)) { fliesst = false; break; } weg = weg.parentElement; }
      if (!fliesst) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 1) rects.push(q);
    }
    // ein gewollter Zeilenumbruch (<br>, Name oben, Beschreibung darunter) ist kein Umbruch des Fließtexts
    if ([...el.querySelectorAll('br')].some((br) => { let a = br.parentElement; while (a && a !== el && inline(a)) a = a.parentElement; return a === el; })) continue;
    // Bildchen und Knöpfe im Fluss (Piktogramme, Info-Zeichen) füllen ihre Lücke
    for (const e of el.querySelectorAll('svg, img, canvas, button, input, select')) {
      let a = e.parentElement; while (a && a !== el && inline(a)) a = a.parentElement;
      if (a === el) { const q = e.getBoundingClientRect(); if (q.width > 1) rects.push(q); }
    }
    if (rects.length < 3) continue;
    // Zeilen nach der senkrechten Mitte bilden (Bildchen sitzen höher oder tiefer als die Schrift)
    const mitte = (q) => (q.top + q.bottom) / 2;
    rects.sort((a, b) => mitte(a) - mitte(b) || a.left - b.left);
    const zeilen = [];
    for (const q of rects) {
      const z = zeilen.at(-1);
      if (z && Math.abs(mitte(q) - z.mitte) < fs * 0.6) z.teile.push(q);
      else zeilen.push({ mitte: mitte(q), teile: [q] });
    }
    if (zeilen.length < 2) continue;
    const erste = zeilen[0].teile.sort((a, b) => a.left - b.left);
    let rand = null;
    for (let i = 1; i < erste.length; i++) if (erste[i].left - erste[i - 1].right > fs * 1.2) rand = erste[i].left;
    if (rand === null) continue;
    for (const z of zeilen.slice(1)) {
      const links = Math.min(...z.teile.map((q) => q.left));
      if (links < rand - 3) { einzug.push({ el: pfad(el) + ' „' + el.textContent.trim().slice(0, 40) + '“', einzug: Math.round(rand), zeile: Math.round(links) }); break; }
    }
  }
  // Scrollbereiche der Fenster (Fensterkörper, einzeln scrollende Buchseite: Haken data-schnitt, schnittkante.ts) und
  // ihre Sicht: Im Buch endet sie je Seite an der Oberkante der Abdeckung, sonst an der Innenkante des Bereichs
  const bereiche = [...document.querySelectorAll('[data-fensterschicht] [data-schnitt]')].filter((k) => getComputedStyle(k).overflowY !== 'hidden').map((k) => {
    const kr = k.getBoundingClientRect();
    const oben = kr.top + k.clientTop, unten = oben + k.clientHeight, mitte = kr.left + k.clientLeft + k.clientWidth / 2;
    const buch = k.dataset.schnitt === 'buch';
    const deckel = (seite) => { const d = k.querySelector('[data-schnittabdeckung] > [data-seite="' + seite + '"]')?.getBoundingClientRect(); return d && d.height >= 1 ? d.top : unten; };
    const kante = { links: deckel('links'), rechts: deckel('rechts') };
    const seiteVon = (q) => (!buch || (q.left + q.right) / 2 < mitte ? 'links' : 'rechts');
    // Höhe, die der Bereich ohne Schnitt hätte (der Außenabstand unten kürzt eine Spalte bis zur Schnittkante)
    const raum = k.clientHeight + (parseFloat(k.style.marginBottom) || 0);
    return { k, kr, oben, unten, buch, kante, seiteVon, kanteVon: (q) => (buch ? kante[seiteVon(q)] : unten), raum, weiter: k.scrollTop + k.clientHeight < k.scrollHeight - 2 };
  });
  // Keine halb angeschnittene Zeile am unteren Rand der Sicht: Textzeilen und kleine Einheiten (bis drei Zeilen hoch:
  // Porträts, Abzeichen, Knöpfe) enden nie an der Kante. Höhere Bilder und Karten dürfen angeschnitten sein, wenn
  // „weiter unten“ darauf hinweist – so wie schnittkante.ts im Notfall schneidet (sonst bliebe bei hohen Karten zweier
  // Seiten kaum etwas stehen). Läuft der Inhalt weiter, muss der Hinweis zu sehen sein.
  const angeschnitten = [];
  for (const { k, kanteVon, weiter } of bereiche) {
    if (k.scrollHeight > k.clientHeight + 2 && weiter && !k.parentElement?.querySelector(':scope > [data-mehr-hinweis="sichtbar"]')) {
      angeschnitten.push({ el: pfad(k) + ' (läuft weiter ohne Hinweis)', kante: Math.round(kanteVon({ left: 0, right: 0 })), zeile: null });
    }
    const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      // unsichtbare Namen (nur für Bildschirmleser) und das Daumenregister neben dem Körper zählen nicht
      if (!n.data.trim() || !n.parentElement?.checkVisibility({ visibilityProperty: true }) || n.parentElement.closest('.unsichtbar') || ausserhalb(n.parentElement, k)) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const z = [...r.getClientRects()].find((q) => { const unten = kanteVon(q); const luft = Math.max(2, q.height / 8 + 1); return q.width > 1 && q.top < unten - luft && q.bottom > unten + luft; });
      if (z) { angeschnitten.push({ el: pfad(n.parentElement) + ' „' + n.data.trim().slice(0, 40) + '“', kante: Math.round(kanteVon(z)), zeile: Math.round(z.top) }); break; }
    }
    const klein = 3 * parseFloat(getComputedStyle(k).fontSize);
    for (const b of k.querySelectorAll('img, canvas, svg, .drachenbild, button, select, input')) {
      const q = b.getBoundingClientRect(); const unten = kanteVon(q);
      if (q.height > 1 && q.height <= klein && b.checkVisibility() && !ausserhalb(b, k) && q.top < unten - 2 && q.bottom > unten + 2) { angeschnitten.push({ el: pfad(b) + ' (Bild oder Knopf)', kante: Math.round(unten), zeile: Math.round(q.top) }); break; }
    }
  }
  // Sicht mehr als zur Hälfte leer, obwohl Inhalt folgt (Zuchtbuch mit großer Schrift zeigte fast leere Seiten): je
  // Seite des Buchs bzw. für die Spalte, gemessen gegen die Höhe, die der Bereich ohne Schnitt hätte. Im Buch zählt
  // auch, wenn die eine Seite kurz bleibt, während der Inhalt in Spalten drüben weiterläuft.
  const halbleer = [];
  for (const { k, kr, oben, unten, buch, kante, seiteVon, raum, weiter } of bereiche) {
    const seite = { links: { unten: oben, weiter: false }, rechts: { unten: oben, weiter: false } };
    const clipVon = (el) => { for (let a = el; a; a = a.parentElement) { if (a === k || /auto|scroll|hidden/.test(getComputedStyle(a).overflowY)) { const r = a.getBoundingClientRect(); return { oben: r.top + a.clientTop, unten: r.top + a.clientTop + a.clientHeight }; } } return { oben, unten }; };
    const zaehle = (q, el) => {
      const x = (q.left + q.right) / 2;
      if (q.width < 1 || q.height < 1 || x < kr.left || x > kr.right) return;
      const name = seiteVon(q), s = seite[name], c = clipVon(el);
      const sicht = Math.min(c.unten, buch ? kante[name] : unten);
      if (q.top >= sicht - 2) s.weiter = true;
      else if (q.bottom > c.oben) s.unten = Math.max(s.unten, Math.min(q.bottom, sicht));
    };
    const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim() || !n.parentElement?.checkVisibility({ visibilityProperty: true }) || n.parentElement.closest('.unsichtbar') || ausserhalb(n.parentElement, k)) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) zaehle(q, n.parentElement);
    }
    for (const b of k.querySelectorAll('img, canvas, .drachenbild, select, input')) if (b.checkVisibility()) zaehle(b.getBoundingClientRect(), b);
    // Fließt der Inhalt in Spalten von links nach rechts, hätte die kurze Seite Platz für das, was drüben weiterläuft;
    // stehen eigene Seiten nebeneinander (.seiten, .zwei-spalten), zählt nur, ob die kurze Seite selbst weiterliefe
    const inhalt = k.querySelector(':scope > [data-fensterinhalt]');
    const fluss = buch && inhalt && getComputedStyle(inhalt).columnCount !== 'auto' && !inhalt.querySelector(':scope > :is(.seiten, .zwei-spalten)');
    for (const [hier, dort] of buch ? [['links', 'rechts'], ['rechts', 'links']] : [['links', null]]) {
      const gefuellt = (seite[hier].unten - oben) / raum;
      const folgt = seite[hier].weiter || (fluss && seite[dort].weiter);
      if (gefuellt < 0.5 && weiter && folgt) halbleer.push({ el: pfad(k.closest('[data-fensterart]') ?? k) + ': ' + (buch ? 'Seite ' + hier : 'Sicht') + ' nur zu ' + Math.round(gefuellt * 100) + ' % gefüllt, ' + (seite[hier].weiter ? 'der Inhalt läuft weiter' : dort + ' geht es weiter') });
    }
  }
  // Schiebepfeile nur in Panoramen (Kern breiter als 1600); Räume ohne Panorama stehen mittig
  const welt = document.querySelector('.raumbuehne .welt');
  const weltBreite = welt ? parseFloat(welt.style.width) : 0;
  const pfeile = [...document.querySelectorAll('.raumbuehne .pfeil')].length;
  const pfeilFehler = weltBreite && weltBreite <= 1600 && pfeile ? [{ el: 'Schiebepfeile ohne Panorama', breite: weltBreite }] : [];
  // Bedienelemente der Bühne überdecken sich nicht (Raumtitel, Namensschilder, Rosetten, Beschriftungen, Pfeilspitzen)
  const ueberdeckt = [];
  if (flaeche) {
    const teile = [...document.querySelectorAll('.raumbuehne :is(.raumtitel, .schild, .rosetten, .beschriftung, .platzhalter-schild)')]
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.right > flaeche.left && r.left < flaeche.right);
    for (const p of document.querySelectorAll('.raumbuehne .pfeil:not(.ende)')) {
      const r = p.getBoundingClientRect(), m = (r.top + r.bottom) / 2, s = r.height / ((r.bottom - r.top) || 1);
      teile.push({ el: p, r: { left: r.left, right: r.right, top: m - 30, bottom: m + 30 } });
    }
    for (let i = 0; i < teile.length; i++) for (let j = i + 1; j < teile.length; j++) {
      const a = teile[i], c = teile[j];
      if (a.el.contains(c.el) || c.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left);
      const h = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top);
      if (w > 2 && h > 2) ueberdeckt.push({ a: pfad(a.el) + ' „' + (a.el.textContent ?? '').trim().slice(0, 30) + '“', b: pfad(c.el) + ' „' + (c.el.textContent ?? '').trim().slice(0, 30) + '“' });
    }
  }
  // Buch: kein Inhaltskasten schneidet die Mittellinie (Falz) zwischen den beiden Seiten
  const falz = [];
  for (const buch of document.querySelectorAll('[data-fensterart="buch"]')) {
    const inhalt = buch.querySelector('[data-fensterinhalt]');
    if (!inhalt) continue;
    const ri = inhalt.getBoundingClientRect();
    const mitte = (ri.left + ri.right) / 2;
    const struktur = '[data-fensterart], [data-schnitt], [data-fensterinhalt], [data-schnittabdeckung], [data-schnittabdeckung] > *, .fenster-kopf, .fenster-fuss, .seiten, .zwei-spalten';
    const kaesten = [];
    for (const el of buch.querySelectorAll('*')) {
      if (el.matches(struktur) || !el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) continue;
      const s = getComputedStyle(el);
      const sichtbar = /^(img|svg|canvas|input|button|select|textarea|hr|table|video)$/i.test(el.tagName)
        || (!/rgba\\(0, 0, 0, 0\\)|transparent/.test(s.backgroundColor)) || s.backgroundImage !== 'none'
        || ['Top', 'Right', 'Bottom', 'Left'].some((k) => parseFloat(s['border' + k + 'Width']) > 0 && s['border' + k + 'Style'] !== 'none' && !/, 0\\)$|transparent/.test(s['border' + k + 'Color']))
        || s.boxShadow !== 'none';
      if (sichtbar) for (const r of el.getClientRects()) kaesten.push({ el, r });
    }
    const w = document.createTreeWalker(buch, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim() || !n.parentElement?.checkVisibility({ visibilityProperty: true })) continue;
      if (n.parentElement.closest('.unsichtbar')) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) kaesten.push({ el: n.parentElement, r: q, text: n.data.trim().slice(0, 30) });
    }
    for (const { el, r, text } of kaesten) {
      if (r.width < 1 || r.height < 1) continue;
      if (r.left < mitte - 0.5 && r.right > mitte + 0.5) falz.push({ el: pfad(el) + (text ? ' „' + text + '“' : ''), r: [r.left, r.top, r.right, r.bottom].map(Math.round), mitte: Math.round(mitte) });
    }
  }
  // Rahmen, Schatten und Fokusringe werden vom Fensterkörper (Scrollbereich) nicht seitlich abgeschnitten
  const abgeschnitten = [];
  for (const k of document.querySelectorAll('[data-fensterart] > [data-schnitt]')) {
    const kr = k.getBoundingClientRect();
    const links = kr.left + k.clientLeft, rechts = links + k.clientWidth;
    for (const el of k.querySelectorAll('*')) {
      if (!el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) continue;
      const s = getComputedStyle(el);
      let extra = 0;
      // Fokusring (3 px, Abstand bis 3 px) an allem, was den Fokus bekommen kann
      if (el.matches('button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')) extra = Math.max(extra, 6);
      for (const sch of s.boxShadow === 'none' ? [] : s.boxShadow.split(/,(?![^(]*\\))/)) {
        if (/inset/.test(sch)) continue;
        const z = (sch.replace(/rgba?\\([^)]*\\)/, '').match(/-?[\\d.]+px/g) ?? []).map(parseFloat);
        extra = Math.max(extra, Math.abs(z[0] ?? 0) + (z[2] ?? 0) / 2 + (z[3] ?? 0));
      }
      const rand = ['Left', 'Right'].some((x) => parseFloat(s['border' + x + 'Width']) > 0 && s['border' + x + 'Style'] !== 'none');
      if (!extra && !rand) continue;
      if (ausserhalb(el, k)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || r.right < links || r.left > rechts) continue;
      if (r.left - extra < links - 0.5 || r.right + extra > rechts + 0.5) {
        abgeschnitten.push({ el: pfad(el), r: [r.left, r.top, r.right, r.bottom].map(Math.round), extra: Math.round(extra), koerper: [Math.round(links), Math.round(rechts)] });
      }
    }
  }
  const fenster = [...document.querySelectorAll('[data-fensterart]')].map((f) => { const k = f.querySelector(':scope > [data-schnitt]'); const r = f.getBoundingClientRect(); return { klasse: f.className, breite: Math.round(r.width), hoehe: Math.round(r.height), koerper: k ? { sichtbar: k.clientHeight, inhalt: k.scrollHeight } : null }; });
  return { texte: texte.filter((t) => t.oben).map(({ _el, oben, ...t }) => t), linien: linien.length, lineatur, verstoesse, zeiger, verdeckt, ueberdeckt, falz, abgeschnitten, pfeilFehler, einzug, angeschnitten, halbleer, fenster, titel: document.querySelector('[data-fenstertitel]')?.textContent?.trim() ?? null };
})()`;

const OHNE_TEXT = `(() => { const s = document.createElement('style'); s.id = 'ohne-text'; s.textContent = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}'; document.head.append(s); })()`;
const MIT_TEXT = `document.getElementById('ohne-text')?.remove()`;

// mit --nur: Ergebnisse früherer Läufe behalten und nur die gewählten Fenster ersetzen
let bericht = {};
if (nur) {
  try {
    bericht = JSON.parse(readFileSync(join(roh, 'pruefung.json'), 'utf8'));
  } catch {
    bericht = {};
  }
}
/**
 * Wartet, bis die Seite für ein Foto steht: Schriften und Bilder geladen, keine Drachenbilder mehr in Arbeit, alle
 * Hotspots der Bühne bereit (`data-bereit`) und die Lage (Höhe der Seite und des Fensters, Zahl der Elemente) über
 * zwei Prüfungen gleich – statt fester Pausen. Liefert, ob das innerhalb von `maxMs` gelang.
 */
async function bereitFuerFoto(maxMs = 20000) {
  const ende = Date.now() + maxMs;
  let vorher = null;
  let gleich = 0;
  while (Date.now() < ende) {
    await b.ruhe();
    const z = await b.auswerten(`(() => {
      const f = document.querySelector('[data-fensterschicht]');
      return {
        fertig: document.fonts.status === 'loaded' && [...document.images].every((i) => i.complete)
          && !document.querySelector('.drachenbild .platzhalter, [aria-busy=true]')
          && (document.querySelector('[data-bereit]')?.dataset.bereit ?? 'ja') === 'ja',
        zeichen: [document.documentElement.scrollHeight, f?.getBoundingClientRect().height ?? 0, f?.querySelectorAll('*').length ?? 0, f?.textContent.length ?? 0].join(':'),
      };
    })()`);
    if (z.fertig && z.zeichen === vorher) {
      if (++gleich >= 2) return true;
    } else gleich = 0;
    vorher = z.zeichen;
  }
  return false;
}

let n = 0;
for (const [name, adresse, groesse = [1600, 900], optionen = {}] of FENSTER) {
  if (nur && !nur.some((x) => name.includes(x))) continue;
  await b.sende('Emulation.setDeviceMetricsOverride', { width: groesse[0], height: groesse[1], deviceScaleFactor: 1, mobile: false });
  const [suche, hash] = adresse.split('#');
  await b.gehe(`http://127.0.0.1:${port}/${suche}&lauf=${++n}#${hash}`, 0);
  await b.auswerten(`document.fonts.ready.then(() => true)`);
  // warten, bis alle Drachenbilder gezeichnet sind (SwiftShader ist langsam); auffällig lange ist ein Befund
  const malStart = Date.now();
  let offeneBilder = 0;
  for (let i = 0; i < 360; i++) {
    offeneBilder = await b.auswerten(`document.querySelectorAll('.drachenbild .platzhalter').length`);
    if (!offeneBilder) break;
    await warte(250);
  }
  const malDauer = (Date.now() - malStart) / 1000;
  if (offeneBilder || malDauer > 20) console.log(`   Befund: ${offeneBilder} Drachenbilder ungezeichnet nach ${malDauer.toFixed(0)} s`);
  if (!(await bereitFuerFoto())) console.log(`   (${name}: Seite nach 20 s nicht ruhig)`);
  const eintrag = {};
  for (const gross of mitGross && optionen.gross !== false ? [false, true] : [false]) {
    await b.auswerten(`document.documentElement.dataset.schrift = '${gross ? 'gross' : 'normal'}'`);
    // Große Schrift: Bücher wie das Zuchtbuch bauen ihre Seiten neu auf (früher fehlten nach 700 ms Seiten im Bild);
    // gewartet wird, bis Schriften, Bilder und die Lage stehen
    await b.auswerten(`document.fonts.ready.then(() => true)`);
    if (gross) await bereitFuerFoto();
    else await b.ruhe();
    // Minispiele laufen in Echtzeit: bis zum Halt (`halt=<s>` nach dem Countdown) warten
    if (optionen.warten) await warte(optionen.warten);
    if (optionen.aufklappen) {
      // eingeklappte Abschnitte öffnen (z. B. die Rangliste eines Ergebnisses)
      await b.auswerten(`document.querySelectorAll(${JSON.stringify(optionen.aufklappen)}).forEach((d) => { d.open = true; })`);
      await b.ruhe();
    }
    if (optionen.waehle) {
      // eine Auswahl setzen, als hätte der Spieler sie getroffen (z. B. den Drachen am Plakat)
      const [sel, wert] = optionen.waehle;
      const ok = await b.auswerten(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || ![...e.options].some((o) => o.value === ${JSON.stringify(wert)})) return false; e.value = ${JSON.stringify(wert)}; e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      if (!ok) throw new Error(`${name}: Auswahl ${sel} = ${wert} nicht gefunden (Vorführstand geändert?)`);
      await b.ruhe();
    }
    if (optionen.zeige) {
      // eine Stelle weiter unten im Fenster in den Blick rollen (z. B. eine Zeile mit Info-Zeichen) – mit dem Mausrad wie
      // ein Spieler, damit der Bildlauf einrastet wie im Spiel (schnittkante.ts)
      const weg = await b.auswerten(`(() => { const e = document.querySelector(${JSON.stringify(optionen.zeige)}); const k = e?.closest('[data-schnitt]'); if (!e || !k) return null; const r = e.getBoundingClientRect(), q = k.getBoundingClientRect(); return [(q.left + q.right) / 2, (q.top + q.bottom) / 2, (r.top + r.bottom) / 2 - (q.top + q.bottom) / 2]; })()`);
      if (!weg) throw new Error(`${name}: ${optionen.zeige} nicht gefunden (Vorführstand geändert?)`);
      await b.sende('Input.dispatchMouseEvent', { type: 'mouseWheel', x: weg[0], y: weg[1], deltaX: 0, deltaY: weg[2] });
      await warte(600);
      await b.ruhe();
    }
    if (optionen.fokus) {
      // zeigen (Maus darüber) und fokussieren: Zettel mit dem Namen und Statuszeile
      const r = await b.auswerten(`(() => { const e = document.querySelector(${JSON.stringify(optionen.fokus)}); e?.focus({ focusVisible: true }); const q = e?.getBoundingClientRect(); return q ? [q.left + q.width / 2, q.top + q.height / 2] : null; })()`);
      if (r) await b.sende('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r[0], y: r[1] });
      await b.ruhe();
    }
    const datei = `${name}${gross ? '-gross' : ''}`;
    await b.foto(join(ziel, `${datei}.jpg`));
    const p = await b.auswerten(PRUEFEN);
    if (mitKontrast) {
      await b.auswerten(OHNE_TEXT);
      await b.ruhe();
      await b.foto(join(roh, `${datei}-grund.png`));
      await b.auswerten(MIT_TEXT);
    }
    eintrag[gross ? 'gross' : 'normal'] = { ...p, adresse };
    console.log(`${datei.padEnd(34)} ${p.titel ?? '(kein Fenster)'} · Linien ${p.linien}, durch Schrift ${p.verstoesse.length}, Lineatur-Bilder ${p.lineatur.length}, Systemzeiger ${p.zeiger.length}, verdeckt ${p.verdeckt.length}, überdeckt ${p.ueberdeckt.length}, über den Falz ${p.falz.length}, abgeschnitten ${p.abgeschnitten.length}, Pfeile ohne Panorama ${p.pfeilFehler.length}, Einzug ${p.einzug.length}, angeschnittene Zeilen ${p.angeschnitten.length}, halb leere Sicht ${p.halbleer.length}`);
    for (const v of p.halbleer) console.log(`   H: ${v.el}`);
    for (const v of p.angeschnitten.slice(0, 3)) console.log(`   A: ${v.el} Kante ${v.kante}, Zeile ab ${v.zeile}`);
    for (const v of p.einzug.slice(0, 3)) console.log(`   Z: ${v.el} Text ab ${v.einzug}, Folgezeile ab ${v.zeile}`);
    for (const v of p.abgeschnitten.slice(0, 3)) console.log(`   A: ${v.el} ${JSON.stringify(v.r)} +${v.extra} Körper ${JSON.stringify(v.koerper)}`);
    for (const v of p.falz.slice(0, 4)) console.log(`   F: ${v.el} ${JSON.stringify(v.r)} Falz ${v.mitte}`);
    for (const v of p.ueberdeckt.slice(0, 3)) console.log(`   Ü: ${v.a} ↔ ${v.b}`);
    for (const v of p.verdeckt.slice(0, 3)) console.log(`   S: ${v.el} ${JSON.stringify(v.r)}`);
    for (const v of p.verstoesse.slice(0, 3)) console.log(`   D: „${v.text}“ (${v.textPfad}) ← ${v.linie} @${v.y}`);
    for (const z of p.zeiger.slice(0, 3)) console.log(`   E: ${z.el}: ${z.cursor}`);
  }
  bericht[name] = eintrag;
}
const konsole = b.konsole.filter((k) => !/Download the Svelte|GPU stall|WebGL/.test(k));
// Befunde je Art über alle Fenster (normal und groß)
const ARTEN = { verstoesse: 'Linien durch Schrift', lineatur: 'Lineatur-Bilder', zeiger: 'Systemzeiger', verdeckt: 'verdeckt', ueberdeckt: 'überdeckt', falz: 'über den Falz', abgeschnitten: 'abgeschnitten', pfeilFehler: 'Pfeile ohne Panorama', einzug: 'Einzug', angeschnitten: 'angeschnittene Zeilen', halbleer: 'halb leere Sicht' };
const befunde = [];
const erwartet = [];
const getroffen = new Set();
/** Element am Ende des Pfads eines Befunds (Tag), für den Abgleich mit ERWARTET */
const endTag = (v) => (v.el ?? v.textPfad ?? '').split(' > ').at(-1)?.split(/[.:\s]/)[0];
for (const [name, eintrag] of Object.entries(bericht)) {
  for (const [g, p] of Object.entries(eintrag)) {
    const aufnahme = `${name}${g === 'gross' ? '-gross' : ''}`;
    for (const [art, text] of Object.entries(ARTEN)) {
      const neu = [];
      for (const v of p[art] ?? []) {
        const e = ERWARTET.find((x) => x.aufnahme === aufnahme && x.art === art && (!x.wo || endTag(v) === x.wo));
        if (e) getroffen.add(e);
        else neu.push(v);
      }
      if ((p[art]?.length ?? 0) > neu.length) erwartet.push(`${aufnahme}: ${p[art].length - neu.length} × ${text}`);
      if (neu.length) befunde.push(`${aufnahme}: ${neu.length} × ${text}`);
    }
  }
}
const aufgenommen = new Set(Object.entries(bericht).flatMap(([name, e]) => Object.keys(e).map((g) => `${name}${g === 'gross' ? '-gross' : ''}`)));
const veraltet = ERWARTET.filter((e) => aufgenommen.has(e.aufnahme) && !getroffen.has(e));
const konsoleFehler = konsole.filter((k) => /error|Ausnahme/i.test(k));
writeFileSync(join(roh, 'pruefung.json'), JSON.stringify(bericht));
writeFileSync(join(ziel, 'pruefung.json'), JSON.stringify(Object.fromEntries(Object.entries(bericht).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([g, p]) => [g, { titel: p.titel, adresse: p.adresse, linien: p.linien, durchSchrift: p.verstoesse, lineaturBilder: p.lineatur, systemzeiger: p.zeiger, verdeckt: p.verdeckt, ueberdeckt: p.ueberdeckt, falz: p.falz, abgeschnitten: p.abgeschnitten, pfeilFehler: p.pfeilFehler, einzug: p.einzug, angeschnitten: p.angeschnitten, halbleer: p.halbleer, fenster: p.fenster }]))])), null, 1));
if (konsole.length) console.log('Konsole:', konsole.slice(0, 10));
await b.schliessen();
server.beenden();
for (const z of erwartet) console.log(`Erwartet: ${z}`);
for (const e of veraltet) console.log(`Hinweis: erwarteter Befund tritt nicht mehr auf: ${e.aufnahme} (${ARTEN[e.art]}, ${e.datum}) – Eintrag in ERWARTET löschen`);
for (const z of befunde) console.log(`Befund: ${z}`);
for (const z of konsoleFehler.slice(0, 10)) console.log(`Befund: Konsole: ${z.slice(0, 200)}`);
console.log(`Oberflächenprüfung: ${Object.keys(bericht).length} Fenster, ${befunde.length + konsoleFehler.length} Befunde, ${erwartet.length} erwartet, ${veraltet.length} Hinweise (Grafik ${b.grafik}, WebGL: ${b.renderer ?? 'keins'})`);
process.exitCode = befunde.length + konsoleFehler.length ? 1 : 0;
