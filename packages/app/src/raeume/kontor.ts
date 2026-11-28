/**
 * Kontor: Schreibtisch mit Poststapel (Höhe = ungelesene Briefe) und dem Zuchtbuch, Wandkalender („Weiter“, Festtage, Plan der
 * Jahreszeit), Standardtafel (die grüne Tafel), Arbeitswand mit Pinnwand (Übersicht über Laufendes) und Aktenschrank
 * (Dossiers der Rivalen, ADR 0030), Bautisch (Baupläne; ein aufgerollter Plan mit Band, wenn ein Ausbau bezahlbar ist), Truhe (Finanzen), Regal
 * (Zuchtnotizbuch, Ahnengalerie), Wandkarte (groß ansehen: Ziele ins Abenteuerbuch, Weg in die Stadt), darunter auf dem
 * Schreibtisch das Abenteuerbuch (ADR 0024), Fenster mit der Jahreszeit, an der rechten Seitenwand die Tür ins
 * Trophäenzimmer (ADR 0023).
 *
 * Poststapel und Kalender sind gemalt: der Stapel in drei Höhen (`kontor/post-wenig|mittel|viel`), der Kalender als
 * Abreißkalender, auf dessen leeres Blatt die Woche gedruckt wird.
 */
import {
  GEBAEUDE, type GebaeudeId, type Spielstand, type Zettelform, ZUCHTBUCH, abenteuerbuch, freieZuchtbuchPlaetze, gebaeudeInfo, gebaeudeStufe,
  kalender, naechsterFesttag, pinnwand, pruefeAusbau, ungelesenePost,
} from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { bild, gibtBild, istPlatzhalter } from './bilder.ts';
import { objektRahmen } from './geometrie.ts';
import { KONTOR_VARIANTEN, NADEL_NEU_HOEHE, ZETTEL } from './daten/kontor.ts';
import { anker, ankerReihe, anzahl, flaeche, gold, grundSzene, jahreszeitVon, requisite } from './hilfen.ts';
import type { BildId, Flaeche, Objekt, Polygon, Punkt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Die Tür ins Trophäenzimmer an der rechten Seitenwand (in situ gemalter Bildteil, in allen Stufen derselbe). */
export const TUER_BILD = 'kontor/tuer-trophaeenzimmer';

/** Gebäude, deren nächste Stufe gerade bezahlbar und erlaubt ist (dann liegt ein Plan auf dem Bautisch). */
export function bezahlbareAusbauten(stand: Spielstand): GebaeudeId[] {
  return (Object.keys(GEBAEUDE) as GebaeudeId[]).filter((g) => pruefeAusbau(stand, g) === null);
}

export type PostHoehe = 'wenig' | 'mittel' | 'viel';

/** Höhe des gemalten Poststapels nach den ungelesenen Briefen: keiner, 1–2, 3–5, ab 6. */
export function postHoehe(ungelesen: number): PostHoehe | null {
  return ungelesen <= 0 ? null : ungelesen <= 2 ? 'wenig' : ungelesen <= 5 ? 'mittel' : 'viel';
}

/** Leeres Blatt des gemalten Abreißkalenders (Bildanteile u0, v0, u1, v1). */
export const KALENDERBLATT = [0.2, 0.36, 0.8, 0.86] as const;

/** Teilt das Regal waagrecht: oberes Drittel (Handbuch) und der Rest (Zuchtnotizbuch). */
export function regalTeilen(punkte: Polygon): [Punkt[], Punkt[]] {
  const xs = punkte.map((p) => p[0]);
  const ys = punkte.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const mitte = Math.round(y0 + (y1 - y0) / 3);
  const rechteck = (a: number, b: number): Punkt[] => [[x0, a], [x1, a], [x1, b], [x0, b]];
  return [rechteck(y0, mitte), rechteck(mitte, y1)];
}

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

  const postText = post > 0 ? `Poststapel: ${anzahl(post, 'ungelesener Brief', 'ungelesene Briefe')} – lesen` : 'Schreibtisch – Post ansehen';
  const pa = anker(v, 'post');
  const hoehe = postHoehe(post);
  const postHotspot = { text: postText, aktion: fenster({ art: 'post' }), zeiger: 'benutzen' as const };
  if (hoehe && gibtBild(`kontor/post-${hoehe}`)) {
    // Die drei Stapel liegen deckungsgleich auf einer gemeinsamen Leinwand (in situ gezeichnet); der Anker `post` ist
    // deren linke untere Ecke auf der Tischplatte, der Fuß jedes Stapels liegt darin, wo er gezeichnet ist
    const e = bild(`kontor/post-${hoehe}`);
    const b = pa.b ?? 246, h = (b * e.hoehe) / e.breite;
    const [fu, fv] = e.fuss ?? [0.5, 1];
    objekte.push({
      art: 'bild', id: 'poststapel', anker: 'post', bild: `kontor/post-${hoehe}`, x: Math.round(pa.x + fu * b), y: Math.round(pa.y - (1 - fv) * h), b,
      hotspot: postHotspot,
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
    hotspot: { text: `Zuchtbuch: ${eingetragen} von ${ZUCHTBUCH.plaetze} eingetragen – aufschlagen`, aktion: fenster({ art: 'zuchtbuch' }), zeiger: 'benutzen' },
  }, { typ: 'buch' }, (za.h ?? 100) * 0.8, za.h ?? 100, gibtBild('kontor/zuchtbuch') ? 'kontor/zuchtbuch' : 'requisiten/lebensbuch'));
  // Abenteuerbuch links auf dem Schreibtisch, unter der Wandkarte (in situ gemalt; ohne Bild ein gezeichneter Platzhalter)
  const ab = anker(v, 'abenteuerbuch');
  const neu = abenteuerbuch(s).neu;
  objekte.push(requisite({
    id: 'abenteuerbuch', anker: 'abenteuerbuch', x: ab.x, y: ab.y, schatten: { breite: 0.8, hoehe: 0.1, deckung: 0.4 },
    hotspot: {
      text: neu > 0 ? `Abenteuerbuch: ${anzahl(neu, 'neuer Eintrag', 'neue Einträge')} – aufschlagen` : 'Abenteuerbuch aufschlagen',
      aktion: fenster({ art: 'abenteuerbuch' }), zeiger: 'benutzen',
    },
  }, { typ: 'buch' }, ab.b ?? 86, ab.h ?? 40, 'kontor/abenteuerbuch'));
  flaechen.push({ id: 'schreibtisch', punkte: flaeche(v, 'schreibtisch'), hotspot: postHotspot });

  const festtag = naechsterFesttag(s.woche);
  const bis = festtag.woche - s.woche;
  const kalenderText = `Wandkalender: ${festtag.name} ${bis === 0 ? 'diese Woche' : `in ${anzahl(bis, 'Woche', 'Wochen')}`} – öffnen`;
  const ka = anker(v, 'kalender');
  const kalenderHotspot = { text: kalenderText, aktion: fenster({ art: 'kalender' }), zeiger: 'benutzen' as const };
  if (gibtBild('kontor/abreisskalender')) {
    // Der Abreißkalender hängt über dem gemalten Monatskalender der Wand und deckt ihn ab
    // in situ gezeichnet: Anker `abreisskalender` (Fuß und Breite des Ausschnitts); sonst über dem Monatskalender
    const e = bild('kontor/abreisskalender');
    const ab = v.anker['abreisskalender'];
    const b = ab?.b ?? (ka.b ?? 170) + 26;
    const h = (b * e.hoehe) / e.breite;
    objekte.push({
      art: 'bild', id: 'kalenderblatt', anker: ab ? 'abreisskalender' : 'kalender', bild: 'kontor/abreisskalender', x: ab?.x ?? ka.x,
      y: ab?.y ?? Math.round(ka.y - (ka.h ?? 205) - 52 + h), b,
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

  // Arbeitswand (ADR 0030): Pinnwand (gemalt, leer) mit den dringendsten Zetteln, darunter der Aktenschrank. Die Zettel
  // sind Schmuck; zugänglich ist die Übersicht (Klick).
  const zumZimmer = { aktion: zumRaum('trophaeenzimmer'), zeiger: 'gehen' as const };
  objekte.push(...zettelObjekte(v, s));
  const p = pinnwand(s);
  flaechen.push({
    id: 'pinnwand', punkte: flaeche(v, 'pinnwand'),
    hotspot: { text: p.neu > 0 ? `Pinnwand: ${anzahl(p.neu, 'neuer Zettel', 'neue Zettel')} – ansehen` : 'Pinnwand – Übersicht ansehen', aktion: fenster({ art: 'pinnwand' }), zeiger: 'ansehen' },
  });
  flaechen.push({ id: 'aktenschrank', punkte: flaeche(v, 'aktenschrank'), hotspot: { text: 'Aktenschrank – Dossiers der Rivalen', aktion: fenster({ art: 'aktenschrank' }), zeiger: 'benutzen' } });

  // Tür ins Trophäenzimmer an der rechten Seitenwand
  const ta = anker(v, 'tuer');
  objekte.push({
    art: 'bild', id: 'tuer', anker: 'tuer', bild: TUER_BILD, x: ta.x, y: ta.y, h: ta.h ?? 620, schatten: false,
    ...(istPlatzhalter(TUER_BILD) ? { platzhalter: true } : {}), hotspot: { ...zumZimmer, text: 'Tür ins Trophäenzimmer' },
  });

  // Bautisch: Baupläne aller Gebäude; ist ein Ausbau bezahlbar, liegt ein aufgerollter Plan mit Band darauf.
  // `schattenEbene: false` nutzt den weichen Boden-Kontaktschatten statt der schwachen In-situ-Kontur.
  const bt = anker(v, 'bautisch');
  const bereit = bezahlbareAusbauten(s).length;
  objekte.push({
    ...requisite({
      id: 'bautisch', anker: 'bautisch', x: bt.x, y: bt.y, schatten: { breite: 0.96, hoehe: 0.13, deckung: 0.55, dy: -0.01 },
      hotspot: {
        text: bereit > 0 ? `Bautisch: ${anzahl(bereit, 'Ausbau', 'Ausbauten')} bezahlbar – Baupläne` : 'Bautisch – Baupläne ansehen',
        aktion: fenster({ art: 'bauplaene' }), zeiger: 'benutzen',
      },
    }, { typ: 'bautisch', plan: bereit > 0 }, bt.b ?? 240, bt.h ?? 260, bereit > 0 && gibtBild('kontor/bautisch-plan') ? 'kontor/bautisch-plan' : 'kontor/bautisch'),
    ...(gibtBild('kontor/bautisch') ? { schattenEbene: false as const } : {}),
  });

  flaechen.push({ id: 'truhe', punkte: flaeche(v, 'truhe'), hotspot: { text: `Truhe: ${gold(s.gestuet.geld)} – Finanzen`, aktion: fenster({ art: 'finanzen' }), zeiger: 'benutzen' } });
  // Regal: oberstes Brett das Handbuch, darunter Zuchtnotizbuch und Ahnengalerie
  const [handbuchBrett, notizRegal] = regalTeilen(flaeche(v, 'regal'));
  // das gemalte Handbuch im Regal (Anker `handbuch`); das obere Drittel des Regals öffnet es weiterhin
  const hb = v.anker['handbuch'];
  if (hb && gibtBild('kontor/handbuch')) {
    objekte.push({
      art: 'bild', id: 'handbuch', anker: 'handbuch', bild: 'kontor/handbuch', x: hb.x, y: hb.y, h: hb.h ?? 60,
      hotspot: { text: 'Handbuch aufschlagen', aktion: fenster({ art: 'handbuch' }), zeiger: 'benutzen' },
    });
  }
  flaechen.push({ id: 'handbuch', punkte: handbuchBrett, hotspot: { text: 'Handbuch aufschlagen', aktion: fenster({ art: 'handbuch' }), zeiger: 'benutzen' } });
  flaechen.push({ id: 'regal', punkte: notizRegal, hotspot: { text: 'Zuchtnotizbuch und Ahnengalerie', aktion: fenster({ art: 'notizbuch' }), zeiger: 'benutzen' } });
  flaechen.push({ id: 'standardtafel', punkte: flaeche(v, 'standardtafel'), hotspot: { text: 'Standardtafel – ansehen', aktion: fenster({ art: 'standardtafel' }), zeiger: 'ansehen' } });
  flaechen.push({ id: 'wandkarte', punkte: flaeche(v, 'wandkarte'), hotspot: { text: 'Wandkarte – Ziele und Weg in die Stadt', aktion: fenster({ art: 'karte' }), zeiger: 'ansehen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const info = gebaeudeInfo(s, 'kontor');
  // Ein bezahlbarer Ausbau zeigt sich nur still am aufgerollten Plan auf dem Bautisch (Auftraggeber 2026-11-15: kein
  // eigener Indikator)
  return {
    ...grundSzene('kontor', v, s, `Kontor · ${info.stufenName}`, 'Klicke auf Post, Bücher, Karte oder Bautisch.'),
    objekte, flaechen, schilder,
  };
}

/** Bild je Zettelform (gemalte Teile mit Messing-Reißzwecke, werkzeuge/raeume/schaustuecke.py). */
const ZETTEL_BILD = {
  zettel: 'kontor/zettel-zettel', ausschnitt: 'kontor/zettel-ausschnitt', brief: 'kontor/zettel-brief',
} as const satisfies Readonly<Record<Zettelform, BildId>>;
/** Rote Nadel eines neuen Zettels (bis die Übersicht ihn gezeigt hat). */
export const NADEL_NEU = 'kontor/nadel-neu';

/**
 * Die Zettel an der Pinnwand: die ersten `PINNWAND.imRaum` Einträge der Pinnwand nach Dringlichkeit, je auf einem
 * Zettelplatz (`zettel-<n>`), jeder zweite gespiegelt. Ein neuer trägt die rote Nadel genau über seiner gemalten
 * Reißzwecke (waagrecht in der Mitte des Bilds, `ZETTEL.<form>.nadel` unter seiner Oberkante; der Schatten unter dem
 * Zettel ist eingemalt, die Unterkante des Bilds ist deshalb nicht sein Fuß). Ohne Hotspot: Ein Klick trifft die Fläche
 * `pinnwand` dahinter. Die Zettel liegen vor der gemalten Pinnwand und hinter allem, was davor steht (Standlinie der
 * Zettel weit oben im Bild).
 */
export function zettelObjekte(v: Variante, s: Spielstand): Objekt[] {
  const objekte: Objekt[] = [];
  const plaetze = ankerReihe(v, 'zettel');
  pinnwand(s).imRaum.slice(0, plaetze.length).forEach((e, i) => {
    const a = plaetze[i]!;
    const m = ZETTEL[e.form];
    const b = ZETTEL_BILD[e.form];
    const zettel: Objekt = {
      art: 'bild', id: `zettel-${i}`, anker: `zettel-${i + 1}`, bild: b, x: a.x, y: a.y, h: m.h, schatten: false, schattenEbene: false,
      ...(i % 2 === 1 ? { spiegeln: true } : {}), ...(istPlatzhalter(b) ? { platzhalter: true } : {}),
    };
    objekte.push(zettel);
    if (e.neu) {
      const r = objektRahmen(zettel)!;
      const h = NADEL_NEU_HOEHE;
      const [nu, nv] = bild(NADEL_NEU).fuss ?? [0.5, 1];
      const [mx, my] = [(r.x0 + r.x1) / 2, r.y0 + m.nadel * (r.y1 - r.y0)];
      objekte.push({
        art: 'bild', id: `zettel-${i}-neu`, anker: `zettel-${i + 1}`, bild: NADEL_NEU, x: Math.round(mx + (nu - 0.5) * h), y: Math.round(my + (nv - 0.5) * h), h,
        z: a.y + 0.5, schatten: false, schattenEbene: false, ...(istPlatzhalter(NADEL_NEU) ? { platzhalter: true } : {}),
      });
    }
  });
  return objekte;
}

export const KONTOR_RAUM: RaumDef = {
  id: 'kontor',
  name: 'Kontor',
  zurueck: () => 'hof',
  leistenEintrag: 'kontor',
  varianten: KONTOR_VARIANTEN,
  variante: (k) => kontorVariante(gebaeudeStufe(k.stand, 'kontor')),
  aufbauen: aufbauenKontor,
};
