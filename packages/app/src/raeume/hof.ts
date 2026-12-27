/**
 * Gestütsübersicht (Hub): Gebäude in ihrer Ausbaustufe (gebaut wird am Bautisch im Kontor; ein ungebautes Gebäude wie
 * das Labor zu Spielbeginn fehlt), Trainingsplatz ab der ersten Anlage, Sonnenwiese mit Ruheständlern,
 * Drache mit Seelenband, Tor zur Stadt. Namen stehen nur da, solange alle Hotspots gezeigt werden (Taste H). Briefe liegen im Kontor auf dem Tisch; einen Briefkasten gibt es nicht mehr
 * (Spieltest 2, Nr. 9).
 */
import {
  type AnlageId, type GebaeudeId, bindungsstufe, istUnterwegs, gebaeudeInfo, lebensphase, ruhestaendler, stallDrachen, trainingsplatz,
} from '@drachen/kern';
import { fenster, zumRaum, type RaumId } from '../lib/fenster.ts';
import { erstesBild, gibtBild } from './bilder.ts';
import { HOF } from './daten/hof.ts';
import { anker, anzahl, drachenAussehen, flaeche, grundSzene, jahreszeitVon, kurzname } from './hilfen.ts';
import { waehlePose } from './posen.ts';
import { STADT_RAUM } from './stadt.ts';
import { TRAININGSPLATZ_RAUM } from './trainingsplatz.ts';
import type { Anker, Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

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

/** So weit (Bühnenpixel) unter dem Fußpunkt eines Gebäudes liegt die Mitte seines Ortsschilds. */
const SCHILD_UNTER_FUSS = 18;

/** Ortsschild der Übersicht; nur mit Taste H, ohne eigenen Hotspot (der Klick gilt dem Ort dahinter). */
const ortsschild = (id: string, text: string, x: number, y: number): Schild => ({ id: `ort-${id}`, text, x, y, nurMitHotspots: true });

function aufbauenHof(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const jahreszeit = jahreszeitVon(s);
  const winter = jahreszeit === 'winter';
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const beschildere = (id: string, text: string, a: Anker): void => void schilder.push(ortsschild(id, text, a.x, a.y + SCHILD_UNTER_FUSS));

  for (const g of HOF_GEBAEUDE) {
    const info = gebaeudeInfo(s, g.id);
    const stufe = info.stufe;
    // noch nicht gebaut: freie Wiese
    if (stufe === 0) continue;
    // höchste vorhandene Stufe als Ersatz, bis das Bild gemalt ist
    const kandidaten = Array.from({ length: stufe }, (_, i) => `hof/${g.id}-${stufe - i}`);
    const { bild, ersatz } = erstesBild(...kandidaten);
    // Winter nutzt eigene verschneite Gebäude, die übrigen Jahreszeiten das sauber freigestellte Neutralbild.
    const zeitBild = jahreszeit === 'sommer' ? bild : `${bild}-${jahreszeit}`;
    const mitZeit = gibtBild(zeitBild);
    const ankerId = v.anker[`${g.id}-${stufe}-${jahreszeit}`] && (mitZeit || jahreszeit === 'sommer') ? `${g.id}-${stufe}-${jahreszeit}` : `${g.id}-${stufe}`;
    const a = anker(v, ankerId);
    const belegung = info.einheit ? `, ${info.belegt} von ${info.kapazitaet} ${info.einheit} belegt` : '';
    objekte.push({
      art: 'bild', id: `gebaeude-${g.id}`, anker: ankerId, x: a.x, y: a.y, ...(a.b !== undefined ? { b: a.b } : {}),
      bild: mitZeit ? zeitBild : bild,
      ...(winter && !mitZeit ? { winterFilter: true } : {}),
      ...(ersatz ? { platzhalter: true } : {}),
      // Schatten-Ebene aus dem Grundriss (Manifest; werkzeuge/raeume/gebaeudeschatten.py)
      hotspot: { text: `${info.stufenName}${belegung} – betreten`, aktion: zumRaum(g.raum), zeiger: 'gehen' },
    });
    beschildere(g.id, info.name, a);
  }

  // Trainingsplatz (ADR 0022): erscheint mit der ersten gebauten Anlage; nutzt Jahreszeitenbilder, sobald vorhanden.
  if (trainingsplatz(s).sichtbar) {
    const zeitBild = jahreszeit === 'sommer' ? 'hof/trainingsplatz' : `hof/trainingsplatz-${jahreszeit}`;
    const mitZeit = gibtBild(zeitBild);
    const bildId = mitZeit ? zeitBild : (winter ? 'hof/trainingsplatz-winter' : 'hof/trainingsplatz');
    const ankerId = v.anker[`trainingsplatz-${jahreszeit}`] && mitZeit ? `trainingsplatz-${jahreszeit}` : (winter ? 'trainingsplatz-winter' : 'trainingsplatz');
    const a = anker(v, ankerId);
    objekte.push({
      art: 'bild', id: 'trainingsplatz', anker: ankerId, bild: bildId, x: a.x, y: a.y, ...(a.b !== undefined ? { b: a.b } : {}),
      schatten: false, hotspot: { text: 'Trainingsplatz – betreten', aktion: zumRaum('trainingsplatz'), zeiger: 'gehen' },
    });
    beschildere('trainingsplatz', TRAININGSPLATZ_RAUM.name, a);
  }

  // Sonnenwiese mit Ruheständlern (ab Stufe 2 „Große Sonnenwiese“ mit Unterstand)
  const wiese = gebaeudeInfo(s, 'sonnenwiese');
  const alte = ruhestaendler(s);
  if (wiese.stufe >= 2) {
    const a = anker(v, 'sonnenwiese-unterstand');
    objekte.push({
      art: 'bild', id: 'sonnenwiese-unterstand', anker: 'sonnenwiese-unterstand',
      bild: winter && gibtBild('hof/sonnenwiese-unterstand-winter') ? 'hof/sonnenwiese-unterstand-winter' : 'hof/sonnenwiese-unterstand',
      x: a.x, y: a.y, ...(a.b !== undefined ? { b: a.b } : {}),
      hotspot: {
        text: `${wiese.stufenName}: ${anzahl(alte.length, 'Ruheständler', 'Ruheständler')}, ${wiese.kapazitaet} Plätze`,
        aktion: fenster({ art: 'sonnenwiese' }), zeiger: 'ansehen',
      },
    });
  }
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

  flaechen.push({ id: 'tor', punkte: flaeche(v, 'tor'), hotspot: { text: 'Zur Stadt', aktion: zumRaum('stadt'), zeiger: 'gehen' } });
  for (const [id, text] of [['sonnenwiese', wiese.name], ['tor', STADT_RAUM.name]] as const) {
    const a = anker(v, `schild-${id}`);
    schilder.push(ortsschild(id, text, a.x, a.y));
  }

  return {
    ...grundSzene('hof', v, s, `Gestüt ${s.gestuet.name}`),
    objekte, flaechen, schilder,
  };
}

export const HOF_RAUM: RaumDef = {
  id: 'hof',
  name: 'Übersicht',
  zurueck: () => null,
  leistenEintrag: 'hof',
  ausbau: null,
  varianten: [HOF],
  variante: () => HOF,
  aufbauen: aufbauenHof,
};

