/**
 * Trophäenzimmer (ADR 0023): ein Raum hinter der Tür im Kontor. Was dort steht und hängt, sagt der Kern
 * (`trophaeenzimmer(stand)`): Trophäen im Pokalschrank und Fundstücke in der Vitrine an ihrer Lage im Raster, das Stück
 * auf dem Ehrenplatz, die Erinnerungen in ihren Rahmen, die verdienten Wandstücke an ihrem festen Platz. Leere Plätze
 * zeigt das Raumbild (helle Stellen, Haken); hier entsteht für sie nur ein Hotspot.
 *
 * Klick auf Schrank oder Vitrine (oder ein Stück darin) öffnet das Einräumen, auf die Truhe oder den Ehrenplatz die
 * Truhe, auf den Schubladenschrank oder einen leeren Rahmen den Schubladenschrank, auf eine hängende Erinnerung ihre
 * große Ansicht, auf die Tür das Kontor.
 */
import {
  type AusstellstueckInfo, type ErinnerungInfo, type Rasterlage, type Spielstand, gebaeudeStufe, trophaeenzimmer,
} from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { RASTER, type Raster } from '../lib/trophaeenzimmer.ts';
import { bild, erstesBild, gibtBild } from './bilder.ts';
import {
  EHRENPLATZ_HOEHE, TROPHAEENZIMMER_VARIANTEN, WAND, WANDSTUECK_PLATZ, ZELLE, rasterRechteck,
} from './daten/trophaeenzimmer.ts';
import { anker, anzahl, drachenAussehen, flaeche, grundSzene, requisite } from './hilfen.ts';
import { PLAKETTE_FLAECHE, PLAKETTE_ZOOM, TROPHAEEN_ZOOM_ZIMMER, stueckAnsicht, stueckHoehe } from './trophaeen.ts';
import type { Flaeche, Hotspot, Objekt, Polygon, RaumDef, RaumKontext, Szene, Variante } from './typen.ts';

/** Ersatz für ein Wandstück ohne eigenes Bild (`trophaeenzimmer/wandstueck-<id>`): die gerahmte Urkunde, als Platzhalter vermerkt. */
const WANDSTUECK_ERSATZ = 'kontor/trophaee-urkunde';

/** Rand um ein Stück in seinem Feld (Bühnenpixel). */
const RAND = 8;

export function trophaeenzimmerVariante(stand: Spielstand): Variante {
  const n = TROPHAEENZIMMER_VARIANTEN.length;
  return TROPHAEENZIMMER_VARIANTEN[Math.min(n, Math.max(1, gebaeudeStufe(stand, 'kontor'))) - 1]!;
}

/** Fußpunkt und Platz eines Stücks im Raster: Pokale stehen auf dem Fachboden, Fundstücke liegen mittig in ihren Feldern. */
export function stueckLage(moebel: Raster, mass: Parameters<typeof rasterRechteck>[1], lage: Rasterlage, groesse: { breite: number; hoehe: number }): {
  x: number; y: number; b: number; h: number;
} {
  const r = rasterRechteck(moebel, mass);
  const z = ZELLE[moebel];
  const b = groesse.breite * z.b, h = groesse.hoehe * z.h;
  const x = r.x + lage.spalte * z.b + b / 2;
  const unten = r.y + (lage.zeile + groesse.hoehe) * z.h;
  return { x, y: unten - RAND, b: b - 2 * RAND, h: h - 2 * RAND };
}

/** Ein Stück als Bühnenobjekt, eingepasst in `b` × `h` mit dem Fuß auf (x, y). */
function stueckObjekt(s: AusstellstueckInfo, id: string, ankerId: string, x: number, y: number, b: number, h: number, hotspot: Hotspot): Objekt[] {
  const a = stueckAnsicht(s);
  switch (a.art) {
    case 'bild': {
      const e = bild(a.bild);
      // so groß wie im Zimmer gezeichnet, höchstens so groß wie der Platz
      const hoehe = Math.min(stueckHoehe(a.bild, TROPHAEEN_ZOOM_ZIMMER), h, (b * e.hoehe) / e.breite);
      const objekte: Objekt[] = [{ art: 'bild', id, anker: ankerId, bild: a.bild, x, y, h: hoehe, hotspot, ...(a.platzhalter ? { platzhalter: true } : {}) }];
      if (s.art === 'trophaee' && s.trophaee.anzahl > 1 && gibtBild('kontor/plakette')) {
        objekte.push({
          art: 'bild', id: `${id}-plakette`, anker: ankerId, bild: 'kontor/plakette', x: x + 14, y: y + 1, z: y + 1,
          h: (bild('kontor/plakette').hoehe / PLAKETTE_ZOOM) * (3 / TROPHAEEN_ZOOM_ZIMMER), schattenEbene: false, hotspot,
          beschriftung: { flaeche: PLAKETTE_FLAECHE, schrift: 'gravur', zeilen: [{ text: `${s.trophaee.anzahl}×`, gross: true }] },
        });
      }
      return objekte;
    }
    case 'requisit':
      return [{ art: 'requisit', id, anker: ankerId, x, y, b, h, requisit: a.requisit, platzhalter: true, schatten: { breite: 0.8, hoehe: 0.08, deckung: 0.35 }, hotspot }];
    default: return a satisfies never;
  }
}

/** Name eines Stücks für Statuszeile und Listen; Stapel mit ihrer Anzahl. */
export function stueckText(s: AusstellstueckInfo): string {
  switch (s.art) {
    case 'trophaee': return s.trophaee.anzahl > 1 ? `${s.name}: ${s.trophaee.anzahl}-mal gewonnen` : s.name;
    case 'fundstueck': return s.name;
    default: return s satisfies never;
  }
}

/** Ein Rahmen mit seiner Erinnerung: gemalter Bilderrahmen, darin das Bildnis aus dem Renderer bzw. die Form der Art. */
function rahmenObjekte(s: Spielstand, e: ErinnerungInfo, i: number, ax: number, ay: number, hotspot: Hotspot): Objekt[] {
  const rb = WAND.rahmenB, rh = WAND.rahmenH;
  const objekte: Objekt[] = [
    requisite({ id: `rahmen-${i}`, anker: `rahmen-${i + 1}`, x: ax, y: ay, z: ay, schatten: false, hotspot }, { typ: 'rahmen' }, rb, rh, 'requisiten/bilderrahmen'),
  ];
  const innenB = rb * 0.7, innenH = rh * 0.72;
  if (e.erinnerung.art === 'bildnis') {
    objekte.push({
      art: 'drache', id: `bildnis-${i}`, anker: `rahmen-${i + 1}`, drachenId: e.erinnerung.drachenId, aussehen: drachenAussehen(s, e.erinnerung.drachenId),
      pose: 'stehend', x: ax, y: ay - rh * 0.14, z: ay + 1, massstab: 1, portraet: { breite: innenB, hoehe: innenH }, schatten: false, hotspot,
    });
  }
  // die Form der Art (beim Bildnis leer) und bei der Gedenktafel der Trauerflor; Platzhalter, bis die Erinnerungen gemalt sind
  if (e.erinnerung.art !== 'bildnis' || e.gedenktafel) {
    objekte.push({
      art: 'requisit', id: `erinnerung-${i}`, anker: `rahmen-${i + 1}`, x: ax, y: ay - (rh - innenH) / 2, z: ay + 2, b: innenB, h: innenH,
      requisit: { typ: 'erinnerung', art: e.erinnerung.art, gedenktafel: e.gedenktafel }, platzhalter: e.erinnerung.art !== 'bildnis', schatten: false, hotspot,
    });
  }
  return objekte;
}

const rechteckUm = (x: number, y: number, b: number, h: number): Polygon => [[x - b / 2, y - h], [x + b / 2, y - h], [x + b / 2, y], [x - b / 2, y]];

export function aufbauenTrophaeenzimmer(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const z = trophaeenzimmer(s);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];

  for (const moebel of RASTER) {
    const raster = z[moebel];
    for (const st of raster.stuecke) {
      if (st.ort?.ort !== moebel) continue;
      const l = stueckLage(moebel, raster.mass, st.ort.lage, st.groesse);
      const hotspot: Hotspot = { text: `${stueckText(st)} – umstellen`, aktion: fenster({ art: 'einraeumen', moebel, stueck: st.schluessel }), zeiger: 'benutzen' };
      objekte.push(...stueckObjekt(st, `stueck-${st.schluessel}`, moebel, l.x, l.y, l.b, l.h, hotspot));
    }
  }
  const zahl = (n: number, wo: string) => (n > 0 ? `${wo}: ${anzahl(n, 'Stück', 'Stücke')} – einräumen` : `${wo} – einräumen`);
  flaechen.push({
    id: 'pokalschrank', punkte: flaeche(v, 'pokalschrank'),
    hotspot: { text: zahl(z.pokalschrank.stuecke.length, 'Pokalschrank'), aktion: fenster({ art: 'einraeumen', moebel: 'pokalschrank' }), zeiger: 'benutzen' },
  });
  flaechen.push({
    id: 'vitrine', punkte: flaeche(v, 'vitrine'),
    hotspot: { text: zahl(z.vitrine.stuecke.length, 'Vitrine'), aktion: fenster({ art: 'einraeumen', moebel: 'vitrine' }), zeiger: 'benutzen' },
  });

  // Ehrenplatz auf dem Schubladenschrank
  const ea = anker(v, 'ehrenplatz');
  const truheAuf = fenster({ art: 'truhe' });
  if (z.ehrenplatz) {
    const st = z.ehrenplatz;
    objekte.push(...stueckObjekt(st, 'ehrenplatz', 'ehrenplatz', ea.x, ea.y, EHRENPLATZ_HOEHE * 1.3, ea.h ?? EHRENPLATZ_HOEHE, {
      text: `Ehrenplatz: ${stueckText(st)}`, aktion: truheAuf, zeiger: 'ansehen',
    }));
  } else {
    flaechen.push({ id: 'ehrenplatz', punkte: rechteckUm(ea.x, ea.y, 140, 110), hotspot: { text: 'Ehrenplatz – frei', aktion: truheAuf, zeiger: 'benutzen' } });
  }

  // Erinnerungswand: hängende Erinnerungen; leere Rahmen nur als Hotspot (das Raumbild zeigt die helle Stelle)
  z.rahmen.forEach((e, i) => {
    const a = anker(v, `rahmen-${i + 1}`);
    if (e) {
      const hotspot: Hotspot = { text: `${e.artName}: ${e.titel} – ansehen`, aktion: fenster({ art: 'erinnerung', platz: i }), zeiger: 'ansehen' };
      objekte.push(...rahmenObjekte(s, e, i, a.x, a.y, hotspot));
    } else {
      flaechen.push({
        id: `rahmen-${i}`, punkte: rechteckUm(a.x, a.y, WAND.rahmenB, WAND.rahmenH),
        hotspot: { text: 'Leerer Rahmen – etwas aufhängen', aktion: fenster({ art: 'schubladenschrank', platz: i }), zeiger: 'benutzen' },
      });
    }
  });
  flaechen.push({
    id: 'schubladenschrank', punkte: flaeche(v, 'schubladenschrank'),
    hotspot: { text: `Schubladenschrank: ${anzahl(z.schubladenschrank.length, 'Erinnerung', 'Erinnerungen')} – öffnen`, aktion: fenster({ art: 'schubladenschrank' }), zeiger: 'benutzen' },
  });

  // Wandstücke: nur verdiente; der Platz der übrigen bleibt eine helle Stelle im Raumbild
  for (const w of z.wandstuecke) {
    if (w.seit === null) continue;
    const a = WANDSTUECK_PLATZ[w.id];
    const { bild: wb, ersatz } = erstesBild(`trophaeenzimmer/wandstueck-${w.id}`, WANDSTUECK_ERSATZ);
    objekte.push({
      art: 'bild', id: `wandstueck-${w.id}`, anker: `wandstueck-${w.id}`, bild: wb, x: a.x, y: a.y, h: a.h, schatten: false,
      ...(ersatz ? { platzhalter: true } : {}),
      hotspot: { text: `${w.name} – ansehen`, aktion: fenster({ art: 'wandstueck', id: w.id }), zeiger: 'ansehen' },
    });
  }

  const truhe = z.truhe.length;
  flaechen.push({
    id: 'truhe', punkte: flaeche(v, 'truhe'),
    hotspot: { text: truhe > 0 ? `Truhe: ${anzahl(truhe, 'Stück', 'Stücke')} – öffnen` : 'Truhe – leer', aktion: truheAuf, zeiger: 'benutzen' },
  });
  flaechen.push({ id: 'tuer', punkte: flaeche(v, 'tuer'), hotspot: { text: 'Tür – zurück ins Kontor', aktion: zumRaum('kontor'), zeiger: 'gehen' } });

  const ausgestellt = z.pokalschrank.stuecke.length + z.vitrine.stuecke.length + (z.ehrenplatz ? 1 : 0);
  const titel = ausgestellt > 0 ? `Trophäenzimmer · ${anzahl(ausgestellt, 'Stück', 'Stücke')} ausgestellt` : 'Trophäenzimmer';
  const gruss = ausgestellt > 0 || z.truhe.length > 0
    ? 'Klicke auf Pokalschrank, Vitrine, Truhe oder einen Rahmen.'
    : 'Noch leer. Was du im Spiel gewinnst und findest, kommt hierher.';
  return { ...grundSzene('trophaeenzimmer', v, s, titel, gruss), objekte, flaechen, schilder: [] };
}

export const TROPHAEENZIMMER_RAUM: RaumDef = {
  id: 'trophaeenzimmer',
  name: 'Trophäenzimmer',
  zurueck: () => 'kontor',
  leistenEintrag: 'kontor',
  varianten: TROPHAEENZIMMER_VARIANTEN,
  variante: (k) => trophaeenzimmerVariante(k.stand),
  aufbauen: aufbauenTrophaeenzimmer,
};
