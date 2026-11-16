/**
 * Gestütsübersicht (Hub): Gebäude in ihrer Ausbaustufe (gebaut wird am Bautisch im Kontor), Trainingsplatz ab der ersten
 * Anlage, Sonnenwiese mit Ruheständlern, Drache mit Seelenband, Briefkasten vor dem Kontor, Tor zur Stadt.
 */
import {
  type AnlageId, type GebaeudeId, bindungsstufe, istUnterwegs, gebaeudeInfo, lebensphase, ruhestaendler, stallDrachen, trainingsplatz, ungelesenePost,
} from '@drachen/kern';
import { fenster, zumRaum, type RaumId } from '../lib/fenster.ts';
import { erstesBild, gibtBild, istPlatzhalter } from './bilder.ts';
import { HOF } from './daten/hof.ts';
import { anker, anzahl, drachenAussehen, flaeche, grundSzene, jahreszeitVon, kurzname } from './hilfen.ts';
import { waehlePose } from './posen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Gebäude auf der Übersicht und der Raum dahinter. */
/**
 * Drachen stehen auf der Übersicht größer als maßstabsgetreu: Die Karte ist ein Schaubild, und in echter Größe
 * (ein Drache neben einem Haus) erkennt man sie kaum (Spieltest 2026-11-13).
 */
const HOF_FIGUREN = 2.2;

/** Gebäude mit eigenem Bild je Stufe; die Anlagen stehen gemeinsam als Trainingsplatz auf der Übersicht (unten). */
export const HOF_GEBAEUDE: readonly { id: Exclude<GebaeudeId, 'sonnenwiese' | AnlageId>; raum: RaumId }[] = [
  { id: 'stall', raum: 'stall' },
  { id: 'bruthaus', raum: 'bruthaus' },
  { id: 'labor', raum: 'labor' },
  { id: 'kontor', raum: 'kontor' },
];

export function aufbauenHof(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const jahreszeit = jahreszeitVon(s);
  const winter = jahreszeit === 'winter';
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];

  for (const g of HOF_GEBAEUDE) {
    const info = gebaeudeInfo(s, g.id);
    const stufe = info.stufe;
    // höchste vorhandene Stufe als Ersatz, bis das Bild gemalt ist
    const kandidaten = Array.from({ length: stufe }, (_, i) => `hof/${g.id}-${stufe - i}`);
    const { bild, ersatz } = erstesBild(...kandidaten);
    // Bild je Jahreszeit (mit gezeichnetem Bodenkontakt: Gras bzw. Schnee am Sockel, Kontaktschatten, Erde vor der
    // Tür), sonst das Sommerbild; Anker je Jahreszeit, sonst der der Stufe
    const zeitBild = jahreszeit === 'sommer' ? bild : `${bild}-${jahreszeit}`;
    const mitZeit = gibtBild(zeitBild);
    const ankerId = v.anker[`${g.id}-${stufe}-${jahreszeit}`] && (mitZeit || jahreszeit === 'sommer') ? `${g.id}-${stufe}-${jahreszeit}` : `${g.id}-${stufe}`;
    const a = anker(v, ankerId);
    const bodenkontakt = gibtBild(`${bild}`) && !gibtBild(`${bild}-schatten`);
    const belegung = info.einheit ? `, ${info.belegt} von ${info.kapazitaet} ${info.einheit} belegt` : '';
    objekte.push({
      art: 'bild', id: `gebaeude-${g.id}`, anker: ankerId, x: a.x, y: a.y, ...(a.b !== undefined ? { b: a.b } : {}),
      bild: mitZeit ? zeitBild : bild,
      ...(winter && !mitZeit ? { winterFilter: true } : {}),
      ...(ersatz ? { platzhalter: true } : {}),
      // Der Kontaktschatten ist bei den Bildern mit Bodenkontakt gezeichnet
      schatten: bodenkontakt ? false : { breite: 0.95, hoehe: 0.42, dx: 0.12, dy: -0.16, deckung: 0.42 },
      hotspot: { text: `${info.stufenName}${belegung} – betreten`, aktion: zumRaum(g.raum), zeiger: 'gehen' },
    });
  }

  // Trainingsplatz (ADR 0022): erscheint mit der ersten gebauten Anlage; ein Bild für alle Stufen
  if (trainingsplatz(s).sichtbar) {
    const a = anker(v, 'trainingsplatz');
    const bild = winter && gibtBild('hof/trainingsplatz-winter') ? 'hof/trainingsplatz-winter' : 'hof/trainingsplatz';
    objekte.push({
      art: 'bild', id: 'trainingsplatz', anker: 'trainingsplatz', bild, x: a.x, y: a.y, ...(a.b !== undefined ? { b: a.b } : {}),
      ...(winter && bild === 'hof/trainingsplatz' ? { winterFilter: true } : {}), ...(istPlatzhalter(bild) ? { platzhalter: true } : {}),
      schatten: false, hotspot: { text: 'Trainingsplatz – betreten', aktion: zumRaum('trainingsplatz'), zeiger: 'gehen' },
    });
  }

  // Sonnenwiese mit Ruheständlern
  const wiese = gebaeudeInfo(s, 'sonnenwiese');
  const alte = ruhestaendler(s);
  for (const [i, d] of alte.slice(0, 4).entries()) {
    const a = anker(v, `wiese-${i + 1}`);
    objekte.push({
      art: 'drache', id: `wiese-${d.id}`, anker: `wiese-${i + 1}`, drachenId: d.id, aussehen: drachenAussehen(s, d.id), x: a.x, y: a.y,
      pose: waehlePose({ id: d.id, erschoepfung: d.erschoepfung, stimmung: d.stimmung, lebensphase: lebensphase(d, s.woche) }, { woche: s.woche, ort: 'wiese' }),
      massstab: v.weltmassstab * HOF_FIGUREN * (a.tiefe ?? 1), spiegeln: i % 2 === 1,
      schatten: { breite: 0.7, hoehe: 0.14, deckung: 0.4 },
      hotspot: { text: `${kurzname(d)} im Ruhestand – besuchen`, aktion: zumRaum('box', d.id), zeiger: 'ansehen' },
    });
  }
  flaechen.push({
    id: 'sonnenwiese', punkte: flaeche(v, 'sonnenwiese'),
    hotspot: {
      text: `${wiese.stufenName}: ${anzahl(alte.length, 'Ruheständler', 'Ruheständler')}, ${wiese.kapazitaet} Plätze`,
      aktion: fenster({ art: 'sonnenwiese' }), zeiger: 'ansehen',
    },
  });
  const sw = anker(v, 'sonnenwiese');
  schilder.push({ id: 'schild-sonnenwiese', x: sw.x, y: sw.y, text: wiese.stufenName, art: 'holz' });

  // Drache mit Seelenband streift über das Gelände
  const liebling = stallDrachen(s)
    .filter((d) => bindungsstufe(d.bindung) === 'seelenband' && lebensphase(d, s.woche) !== 'schluepfling' && !istUnterwegs(s, d.id))
    .sort((a, b) => b.bindung - a.bindung)[0];
  if (liebling) {
    const a = anker(v, 'liebling');
    objekte.push({
      art: 'drache', id: `liebling-${liebling.id}`, anker: 'liebling', drachenId: liebling.id, aussehen: drachenAussehen(s, liebling.id), x: a.x, y: a.y,
      pose: 'stehend', massstab: v.weltmassstab * HOF_FIGUREN * (a.tiefe ?? 1), schatten: { breite: 0.6, hoehe: 0.14, deckung: 0.4 },
      hotspot: { text: `${kurzname(liebling)} begleitet dich – zur Box`, aktion: zumRaum('box', liebling.id), zeiger: 'ansehen' },
    });
  }

  // Post: Briefkasten am Weg vor dem Kontor, immer da; die Fahne ist oben, wenn ungelesene Briefe warten. Die Zahl
  // steht in Leiste und Statuszeile, nicht im Bild (Spieltest 2026-11-13, Befund 16).
  const post = ungelesenePost(s);
  const bk = anker(v, 'briefkasten');
  const postHotspot = {
    text: post > 0 ? `Briefkasten: ${anzahl(post, 'ungelesener Brief', 'ungelesene Briefe')} – lesen` : 'Briefkasten: keine neue Post – Briefe ansehen',
    aktion: fenster({ art: 'post' }), zeiger: 'benutzen' as const,
  };
  const bkBild = post > 0 ? 'hof/briefkasten-fahne' : 'hof/briefkasten';
  if (gibtBild(bkBild)) {
    objekte.push({
      art: 'bild', id: 'briefkasten', anker: 'briefkasten', bild: bkBild, x: bk.x, y: bk.y, ...(bk.h !== undefined ? { h: bk.h } : {}),
      ...(winter && gibtBild(`${bkBild}-winter`) ? { bild: `${bkBild}-winter` } : {}), hotspot: postHotspot,
    });
  } else if (post > 0) {
    // ohne Bild: gezeichneter Brief am Platz des Briefkastens
    objekte.push({
      art: 'requisit', id: 'briefkasten', anker: 'briefkasten', x: bk.x, y: bk.y, b: 54, h: 46, requisit: { typ: 'brief', anzahl: post },
      schatten: false, platzhalter: true, hotspot: postHotspot,
    });
  }

  flaechen.push({ id: 'tor', punkte: flaeche(v, 'tor'), hotspot: { text: 'Zur Stadt', aktion: zumRaum('stadt'), zeiger: 'gehen' } });

  return {
    ...grundSzene('hof', v, s, `Gestüt ${s.gestuet.name}`, 'Klicke auf ein Gebäude, um hineinzugehen.'),
    objekte, flaechen, schilder,
  };
}

export const HOF_RAUM: RaumDef = {
  id: 'hof',
  name: 'Übersicht',
  zurueck: () => null,
  leistenEintrag: 'hof',
  varianten: [HOF],
  variante: () => HOF,
  aufbauen: aufbauenHof,
};

