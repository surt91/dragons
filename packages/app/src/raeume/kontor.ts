/**
 * Kontor: Schreibtisch mit Poststapel (Höhe = ungelesene Briefe) und dem Zuchtbuch, Wandkalender („Weiter“, Festtage, Plan der
 * Jahreszeit), Standardtafel (die grüne Tafel), Pokalschrank mit jedem gewonnenen Pokal, Truhe (Finanzen), Regal
 * (Zuchtnotizbuch, Ahnengalerie), Wandkarte (Stadt), Fenster mit der Jahreszeit.
 *
 * Poststapel und Kalender sind gemalt: der Stapel in drei Höhen (`kontor/post-wenig|mittel|viel`), der Kalender als
 * Abreißkalender, auf dessen leeres Blatt die Woche gedruckt wird.
 */
import { ZUCHTBUCH, freieZuchtbuchPlaetze, gebaeudeInfo, gebaeudeStufe, kalender, naechsterFesttag, pokale, ungelesenePost } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { bild, gibtBild } from './bilder.ts';
import { KONTOR_VARIANTEN } from './daten/kontor.ts';
import { anker, ankerReihe, anzahl, flaeche, gold, grundSzene, jahreszeitVon, requisite } from './hilfen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

export type PostHoehe = 'wenig' | 'mittel' | 'viel';

/** Höhe des gemalten Poststapels nach den ungelesenen Briefen: keiner, 1–2, 3–5, ab 6. */
export function postHoehe(ungelesen: number): PostHoehe | null {
  return ungelesen <= 0 ? null : ungelesen <= 2 ? 'wenig' : ungelesen <= 5 ? 'mittel' : 'viel';
}

/** Anzeigebreite des Stapels je Höhe (der hohe Stapel ist schmaler). */
const POST_BREITE: Readonly<Record<PostHoehe, number>> = { wenig: 150, mittel: 150, viel: 132 };

/** Leeres Blatt des gemalten Abreißkalenders (Bildanteile u0, v0, u1, v1). */
export const KALENDERBLATT = [0.2, 0.36, 0.8, 0.86] as const;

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
  const hoehe = postHoehe(post);
  const postHotspot = { text: postText, aktion: fenster({ art: 'post' }), zeiger: 'benutzen' as const };
  if (hoehe && gibtBild(`kontor/post-${hoehe}`)) {
    objekte.push({
      art: 'bild', id: 'poststapel', anker: 'post', bild: `kontor/post-${hoehe}`, x: pa.x, y: pa.y, b: POST_BREITE[hoehe],
      schatten: { breite: 0.95, hoehe: 0.1, deckung: 0.4, schlag: { stauchung: 0.12, scher: 60, weich: 2, deckung: 0.3 } }, hotspot: postHotspot,
    });
  } else if (hoehe) {
    objekte.push({
      art: 'requisit', id: 'poststapel', anker: 'post', x: pa.x, y: pa.y, b: pa.b ?? 140, h: pa.h ?? 120, requisit: { typ: 'poststapel', anzahl: post },
      schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.4 }, platzhalter: true, hotspot: postHotspot,
    });
  }
  // Zuchtbuch auf dem Schreibtisch (vor der Fläche des Schreibtischs, damit es eigens anklickbar ist)
  const za = anker(v, 'zuchtbuch');
  const eingetragen = ZUCHTBUCH.plaetze - freieZuchtbuchPlaetze(s);
  objekte.push(requisite({
    id: 'zuchtbuch', anker: 'zuchtbuch', x: za.x, y: za.y, schatten: { breite: 0.8, hoehe: 0.1, deckung: 0.4 },
    hotspot: { text: `Zuchtbuch: deine Linie, ${eingetragen} von ${ZUCHTBUCH.plaetze} Plätzen eingetragen – aufschlagen`, aktion: fenster({ art: 'zuchtbuch' }), zeiger: 'benutzen' },
  }, { typ: 'buch' }, (za.h ?? 100) * 0.8, za.h ?? 100, 'requisiten/lebensbuch'));
  flaechen.push({ id: 'schreibtisch', punkte: flaeche(v, 'schreibtisch'), hotspot: postHotspot });

  const festtag = naechsterFesttag(s.woche);
  const bis = festtag.woche - s.woche;
  const kalenderText = `Wandkalender: Woche ${datum.wocheImJahr}, ${festtag.name} ${bis === 0 ? 'diese Woche' : `in ${anzahl(bis, 'Woche', 'Wochen')}`} – Weiter, Plan der Jahreszeit`;
  const ka = anker(v, 'kalender');
  const kalenderHotspot = { text: kalenderText, aktion: fenster({ art: 'kalender' }), zeiger: 'benutzen' as const };
  if (gibtBild('kontor/abreisskalender')) {
    // Der Abreißkalender hängt über dem gemalten Monatskalender der Wand und deckt ihn ab
    const e = bild('kontor/abreisskalender');
    const b = (ka.b ?? 170) + 26;
    const h = (b * e.hoehe) / e.breite;
    objekte.push({
      art: 'bild', id: 'kalenderblatt', anker: 'kalender', bild: 'kontor/abreisskalender', x: ka.x, y: Math.round(ka.y - (ka.h ?? 205) - 52 + h), b,
      beschriftung: {
        flaeche: KALENDERBLATT, schrift: 'druck',
        zeilen: [{ text: 'Woche', gross: true, groesse: 1 }, { text: String(datum.wocheImJahr), gross: true, groesse: 2.6 }, { text: `Jahr ${datum.jahr}` }],
      },
      schatten: { breite: 0.9, hoehe: 0.05, deckung: 0.25 }, hotspot: kalenderHotspot,
    });
  } else {
    objekte.push({
      art: 'requisit', id: 'kalenderblatt', anker: 'kalender', x: ka.x, y: ka.y, b: ka.b ?? 108, h: ka.h ?? 164, schatten: false, platzhalter: true,
      requisit: { typ: 'kalenderblatt', woche: datum.wocheImJahr, jahr: datum.jahr }, hotspot: kalenderHotspot,
    });
  }
  flaechen.push({ id: 'kalender', punkte: flaeche(v, 'kalender'), hotspot: kalenderHotspot });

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
  flaechen.push({ id: 'standardtafel', punkte: flaeche(v, 'standardtafel'), hotspot: { text: 'Standardtafel: der Idealdrache jeder Art und dein Vergleich', aktion: fenster({ art: 'standardtafel' }), zeiger: 'ansehen' } });
  flaechen.push({ id: 'wandkarte', punkte: flaeche(v, 'wandkarte'), hotspot: { text: 'Wandkarte – in die Stadt reisen', aktion: zumRaum('stadt'), zeiger: 'gehen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const info = gebaeudeInfo(s, 'kontor');
  return {
    ...grundSzene('kontor', v, s, `Kontor · ${info.stufenName}`, 'Das Kontor: Post, Zuchtbuch, Wandkalender, Standardtafel, Pokale und die Truhe mit dem Gold.'),
    objekte, flaechen, schilder,
  };
}

export const KONTOR_RAUM: RaumDef = {
  id: 'kontor',
  varianten: KONTOR_VARIANTEN,
  variante: (k) => kontorVariante(gebaeudeStufe(k.stand, 'kontor')),
  aufbauen: aufbauenKontor,
};
