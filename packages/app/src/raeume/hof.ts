/**
 * Gestütsübersicht (Hub): Gebäude in ihrer Ausbaustufe, Bauschilder für den Ausbau, freie Bauplätze, Sonnenwiese
 * mit Ruheständlern, Drache mit Seelenband, Post am Kontor, Tor zur Stadt.
 */
import {
  type GebaeudeId, bindungsstufe, gebaeudeInfo, lebensphase, ruhestaendler, stallDrachen, ungelesenePost,
} from '@drachen/kern';
import { fenster, zumRaum, type RaumId } from '../lib/fenster.ts';
import { erstesBild, gibtBild } from './bilder.ts';
import { HOF } from './daten/hof.ts';
import { anker, anzahl, artVon, drachenAussehen, flaeche, gold, grundSzene, jahreszeitVon, kurzname, requisite } from './hilfen.ts';
import { waehlePose } from './posen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Gebäude auf der Übersicht und der Raum dahinter. */
export const HOF_GEBAEUDE: readonly { id: Exclude<GebaeudeId, 'sonnenwiese'>; raum: RaumId }[] = [
  { id: 'stall', raum: 'stall' },
  { id: 'bruthaus', raum: 'bruthaus' },
  { id: 'labor', raum: 'labor' },
  { id: 'kontor', raum: 'kontor' },
];

/** Bauplätze, auf denen im Kern-1.0 weitere Gebäude entstehen. */
export const BAUPLAETZE: readonly { anker: string; name: string; text: string }[] = [
  { anker: 'frei-1', name: 'Trainingsplatz', text: 'Hier entsteht im Kern-1.0 der Trainingsplatz mit Präsentationsring und Flugparcours.' },
  { anker: 'frei-2', name: 'Personalhaus', text: 'Hier entsteht im Kern-1.0 das Personalhaus mit Kammern für Pfleger, Coaches und Gelehrte.' },
];

function ausbauText(info: ReturnType<typeof gebaeudeInfo>): string {
  if (!info.naechsteStufe) return `${info.name}: ${info.stufenName} ist voll ausgebaut`;
  const n = info.naechsteStufe;
  const was = info.einheit ? ` (${n.kapazitaet} ${info.einheit})` : '';
  return `Bauschild am ${info.name}: Ausbau zum ${n.name}${was} für ${gold(n.preis)}`;
}

export function aufbauenHof(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const winter = jahreszeitVon(s) === 'winter';
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];

  for (const g of HOF_GEBAEUDE) {
    const info = gebaeudeInfo(s, g.id);
    const stufe = info.stufe;
    // höchste vorhandene Stufe als Ersatz, bis das Bild gemalt ist
    const kandidaten = Array.from({ length: stufe }, (_, i) => `hof/${g.id}-${stufe - i}`);
    const { bild, ersatz } = erstesBild(...kandidaten);
    const winterBild = `${bild}-winter`;
    const a = anker(v, `${g.id}-${stufe}`);
    const belegung = info.einheit ? `, ${info.belegt} von ${info.kapazitaet} ${info.einheit} belegt` : '';
    objekte.push({
      art: 'bild', id: `gebaeude-${g.id}`, anker: `${g.id}-${stufe}`, x: a.x, y: a.y, ...(a.b !== undefined ? { b: a.b } : {}),
      bild: winter && gibtBild(winterBild) ? winterBild : bild,
      ...(winter && !gibtBild(winterBild) ? { winterFilter: true } : {}),
      ...(ersatz ? { platzhalter: true } : {}),
      schatten: { breite: 0.95, hoehe: 0.42, dx: 0.12, dy: -0.16, deckung: 0.42 },
      hotspot: { text: `${info.stufenName}${belegung} – betreten`, aktion: zumRaum(g.raum), zeiger: 'gehen' },
    });
    const sa = anker(v, `ausbau-${g.id}`);
    objekte.push(requisite({
      id: `ausbau-${g.id}`, anker: `ausbau-${g.id}`, x: sa.x, y: sa.y, schatten: { breite: 0.9, hoehe: 0.25, deckung: 0.35 },
      hotspot: { text: ausbauText(info), aktion: fenster({ art: 'ausbau', gebaeude: g.id }), zeiger: 'benutzen' },
    }, { typ: 'bauschild' }, sa.b ?? 46, sa.h ?? 58, 'requisiten/bauschild'));
  }

  for (const p of BAUPLAETZE) {
    const a = anker(v, p.anker);
    objekte.push({
      art: 'bild', id: `bauplatz-${p.anker}`, anker: p.anker, bild: 'hof/bauplatz', x: a.x, y: a.y, b: a.b ?? 92,
      schatten: { breite: 0.8, hoehe: 0.3, deckung: 0.35 },
      hotspot: { text: `Bauplatz: ${p.name} (folgt im Kern-1.0)`, aktion: fenster({ art: 'bauplatz', name: p.name, text: p.text }), zeiger: 'ansehen' },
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
      massstab: v.weltmassstab * (a.tiefe ?? 1), spiegeln: i % 2 === 1,
      schatten: { breite: 0.7, hoehe: 0.14, deckung: 0.4 },
      hotspot: { text: `${kurzname(d)} genießt den Ruhestand auf der Sonnenwiese – besuchen`, aktion: zumRaum('box', d.id), zeiger: 'ansehen' },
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
  const sa = anker(v, 'ausbau-sonnenwiese');
  objekte.push(requisite({
    id: 'ausbau-sonnenwiese', anker: 'ausbau-sonnenwiese', x: sa.x, y: sa.y, schatten: { breite: 0.9, hoehe: 0.25, deckung: 0.35 },
    hotspot: { text: ausbauText(wiese), aktion: fenster({ art: 'ausbau', gebaeude: 'sonnenwiese' }), zeiger: 'benutzen' },
  }, { typ: 'bauschild' }, sa.b ?? 46, sa.h ?? 58, 'requisiten/bauschild'));

  // Drache mit Seelenband streift über das Gelände
  const liebling = stallDrachen(s)
    .filter((d) => bindungsstufe(d.bindung) === 'seelenband' && lebensphase(d, s.woche) !== 'schluepfling')
    .sort((a, b) => b.bindung - a.bindung)[0];
  if (liebling) {
    const a = anker(v, 'liebling');
    objekte.push({
      art: 'drache', id: `liebling-${liebling.id}`, anker: 'liebling', drachenId: liebling.id, aussehen: drachenAussehen(s, liebling.id), x: a.x, y: a.y,
      pose: 'stehend', massstab: v.weltmassstab * (a.tiefe ?? 1), schatten: { breite: 0.6, hoehe: 0.14, deckung: 0.4 },
      hotspot: { text: `${kurzname(liebling)} (${artVon(liebling)}, Seelenband) begleitet dich – zur Box`, aktion: zumRaum('box', liebling.id), zeiger: 'ansehen' },
    });
  }

  // Post: Briefsymbol über dem Kontor
  const post = ungelesenePost(s);
  if (post > 0) {
    const a = anker(v, 'post');
    objekte.push({
      art: 'requisit', id: 'post', anker: 'post', x: a.x, y: a.y, z: 2000, b: a.b ?? 54, h: a.h ?? 46, requisit: { typ: 'brief', anzahl: post }, schatten: false,
      hotspot: { text: `${anzahl(post, 'ungelesener Brief', 'ungelesene Briefe')} im Kontor – lesen`, aktion: fenster({ art: 'post' }), zeiger: 'benutzen' },
    });
  }

  flaechen.push({ id: 'tor', punkte: flaeche(v, 'tor'), hotspot: { text: 'Weg zur Stadt mit Markt und Anschlagbrett', aktion: zumRaum('stadt'), zeiger: 'gehen' } });

  return {
    ...grundSzene('hof', v, s, `Gestüt ${s.gestuet.name}`, 'Willkommen im Gestüt. Klicke auf ein Gebäude, um es zu betreten.'),
    objekte, flaechen, schilder,
  };
}

export const HOF_RAUM: RaumDef = {
  id: 'hof',
  varianten: [HOF],
  variante: () => HOF,
  aufbauen: aufbauenHof,
};

