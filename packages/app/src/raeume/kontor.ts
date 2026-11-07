/**
 * Kontor: Schreibtisch mit Poststapel (Höhe = ungelesene Briefe), Wandkalender (Woche beenden, Termine),
 * Pokalschrank mit jedem gewonnenen Pokal, Truhe (Finanzen), Regal (Zuchtnotizbuch, Ahnengalerie), Wandkarte (Stadt),
 * Fenster mit der Jahreszeit.
 */
import { gebaeudeInfo, gebaeudeStufe, kalender, pokale, ungelesenePost } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { KONTOR_VARIANTEN } from './daten/kontor.ts';
import { anker, ankerReihe, anzahl, flaeche, gold, grundSzene, jahreszeitVon, requisite } from './hilfen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

export function kontorVariante(stufe: number): Variante {
  return KONTOR_VARIANTEN[Math.min(KONTOR_VARIANTEN.length, Math.max(1, stufe)) - 1]!;
}

export function aufbauenKontor(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const post = ungelesenePost(s);
  const datum = kalender(s.woche);

  const postText = post > 0 ? `Poststapel: ${anzahl(post, 'ungelesener Brief', 'ungelesene Briefe')} – lesen` : 'Schreibtisch mit der Post – alle Briefe';
  const pa = anker(v, 'post');
  objekte.push({
    art: 'requisit', id: 'poststapel', anker: 'post', x: pa.x, y: pa.y, b: pa.b ?? 140, h: pa.h ?? 120, requisit: { typ: 'poststapel', anzahl: post },
    schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.4 }, hotspot: { text: postText, aktion: fenster({ art: 'post' }), zeiger: 'benutzen' },
  });
  flaechen.push({ id: 'schreibtisch', punkte: flaeche(v, 'schreibtisch'), hotspot: { text: postText, aktion: fenster({ art: 'post' }), zeiger: 'benutzen' } });

  const kalenderText = `Wandkalender: Jahr ${datum.jahr}, Woche ${datum.wocheImJahr} – Termine und Woche beenden`;
  const ka = anker(v, 'kalender');
  objekte.push({
    art: 'requisit', id: 'kalenderblatt', anker: 'kalender', x: ka.x, y: ka.y, b: ka.b ?? 108, h: ka.h ?? 164, schatten: false,
    requisit: { typ: 'kalenderblatt', woche: datum.wocheImJahr, jahr: datum.jahr },
    hotspot: { text: kalenderText, aktion: fenster({ art: 'kalender' }), zeiger: 'benutzen' },
  });
  flaechen.push({ id: 'kalender', punkte: flaeche(v, 'kalender'), hotspot: { text: kalenderText, aktion: fenster({ art: 'kalender' }), zeiger: 'benutzen' } });

  const au = anker(v, 'ausblick');
  const j = jahreszeitVon(s);
  objekte.push(requisite({ id: 'ausblick', anker: 'ausblick', x: au.x, y: au.y, z: 1, schatten: false }, { typ: 'ausblick', jahreszeit: j }, au.b ?? 236, au.h ?? 306, `kontor/ausblick-${j}`));

  // Pokalschrank: Pokale (1. Platz) und Rosetten (2. und 3.), neueste vorn
  const alle = pokale(s);
  const plaetze = ankerReihe(v, 'pokal');
  alle.slice(-plaetze.length).forEach((p, i) => {
    const a = plaetze[i]!;
    objekte.push(requisite({
      id: `pokal-${i}`, anker: `pokal-${i + 1}`, x: a.x, y: a.y, schatten: { breite: 0.9, hoehe: 0.14, deckung: 0.45 },
      hotspot: { text: `${p.art === 'gold' ? 'Pokal' : 'Rosette'}: ${p.drache}, Platz ${p.platz} bei „${p.veranstaltung}“`, aktion: fenster({ art: 'pokale' }), zeiger: 'ansehen' },
    }, p.art === 'gold' ? { typ: 'pokal', stufe: 'gold' } : { typ: 'rosette', stufe: p.art }, a.b ?? 52, a.h ?? 72,
    p.art === 'gold' ? 'requisiten/pokal-gold' : `requisiten/rosette-${p.art}`));
  });
  flaechen.push({
    id: 'pokalschrank', punkte: flaeche(v, 'pokalschrank'),
    hotspot: { text: alle.length ? `Pokalschrank: ${anzahl(alle.length, 'Auszeichnung', 'Auszeichnungen')}` : 'Pokalschrank – noch leer', aktion: fenster({ art: 'pokale' }), zeiger: 'ansehen' },
  });

  flaechen.push({ id: 'truhe', punkte: flaeche(v, 'truhe'), hotspot: { text: `Truhe: ${gold(s.gestuet.geld)} – Finanzen`, aktion: fenster({ art: 'finanzen' }), zeiger: 'benutzen' } });
  flaechen.push({ id: 'regal', punkte: flaeche(v, 'regal'), hotspot: { text: 'Bücherregal: Zuchtnotizbuch und Ahnengalerie', aktion: fenster({ art: 'notizbuch' }), zeiger: 'benutzen' } });
  flaechen.push({ id: 'wandkarte', punkte: flaeche(v, 'wandkarte'), hotspot: { text: 'Wandkarte – in die Stadt reisen', aktion: zumRaum('stadt'), zeiger: 'gehen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const info = gebaeudeInfo(s, 'kontor');
  return {
    ...grundSzene('kontor', v, s, `Kontor · ${info.stufenName}`, 'Das Kontor: Post, Kalender, Pokale und die Truhe mit dem Gold.'),
    objekte, flaechen, schilder,
  };
}

export const KONTOR_RAUM: RaumDef = {
  id: 'kontor',
  varianten: KONTOR_VARIANTEN,
  variante: (k) => kontorVariante(gebaeudeStufe(k.stand, 'kontor')),
  aufbauen: aufbauenKontor,
};
