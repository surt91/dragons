/**
 * Kontor: Schreibtisch mit Poststapel (Höhe = ungelesene Briefe) und dem Zuchtbuch, Wandkalender („Weiter“, Festtage, Plan der
 * Jahreszeit), Standardtafel (die grüne Tafel), Pokalschrank mit den ausgestellten Trophäen (`ausgestellteTrophaeen`),
 * Bautisch (Baupläne; ein aufgerollter Plan mit Band, wenn ein Ausbau bezahlbar ist), Truhe (Finanzen), Regal
 * (Zuchtnotizbuch, Ahnengalerie), Wandkarte (Stadt), Fenster mit der Jahreszeit.
 *
 * Poststapel und Kalender sind gemalt: der Stapel in drei Höhen (`kontor/post-wenig|mittel|viel`), der Kalender als
 * Abreißkalender, auf dessen leeres Blatt die Woche gedruckt wird.
 */
import {
  GEBAEUDE, type GebaeudeId, type Spielstand, type Trophaee, type TrophaeenArt, ZUCHTBUCH, ausgestellteTrophaeen, freieZuchtbuchPlaetze, gebaeudeInfo, gebaeudeStufe,
  kalender, naechsterFesttag, pruefeAusbau, trophaeen, ungelesenePost,
} from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { bild, gibtBild } from './bilder.ts';
import { KONTOR_VARIANTEN } from './daten/kontor.ts';
import { anker, ankerReihe, anzahl, flaeche, gold, grundSzene, jahreszeitVon, requisite } from './hilfen.ts';
import type { Flaeche, Objekt, Polygon, Punkt, RaumDef, RaumKontext, Requisit, Schild, Szene, Variante } from './typen.ts';

/** Gebäude, deren nächste Stufe gerade bezahlbar und erlaubt ist (dann liegt ein Plan auf dem Bautisch). */
export function bezahlbareAusbauten(stand: Spielstand): GebaeudeId[] {
  return (Object.keys(GEBAEUDE) as GebaeudeId[]).filter((g) => pruefeAusbau(stand, g) === null);
}

/**
 * Gezeichnete Form je Trophäenart. PLATZHALTER (Trophäenzimmer, Kern): Der Championpokal hat noch keine eigene Form und
 * kein Bild und erscheint als Meisterpokal (design/beobachtungen/raeume-und-bilder.md).
 */
const REQUISIT_FORM = {
  pokal: 'pokal', rosette: 'rosette', meisterpokal: 'meisterpokal', championpokal: 'meisterpokal', ehrenteller: 'ehrenteller', urkunde: 'urkunde',
} as const satisfies Record<TrophaeenArt, string>;

/** Gezeichnete Trophäe: Form aus Art und Disziplin, Material aus der Liga (Dorf Zinn, Regional Messing, Königlich Gold mit Krone). */
export function trophaeenRequisit(t: Trophaee): Requisit {
  return {
    typ: 'trophaee', art: REQUISIT_FORM[t.art], disziplin: t.disziplin, stufe: t.stufe, anzahl: t.anzahl, krone: t.liga === 'koeniglich',
    material: t.liga === 'dorf' ? 'zinn' : t.liga === 'regional' ? 'messing' : 'gold',
  };
}

/**
 * Gemaltes Bild einer Trophäe (in situ im Pokalschrank gezeichnet, werkzeuge/raeume/insitu.py `kontor-trophaee-*`):
 * Pokale je Disziplin und Material, Rosetten in Silber und Bronze, Wanderpokal, Ehrenteller, gerahmte Urkunde.
 */
export function trophaeenBild(t: Trophaee): string | null {
  const r = trophaeenRequisit(t);
  if (r.typ !== 'trophaee') return null;
  // ohne gemaltes Bild (Zielschießen bis jetzt) steht der gezeichnete Pokal im Schrank (design/beobachtungen/raeume-und-bilder.md)
  if (r.art === 'pokal') return t.disziplin ? `kontor/trophaee-${t.disziplin}-${r.material}` : null;
  if (r.art === 'rosette') return `kontor/trophaee-rosette-${r.stufe === 'bronze' ? 'bronze' : 'silber'}`;
  return `kontor/trophaee-${r.art}`;
}

/**
 * Vergrößerung, in der die Trophäen und die Plakette gezeichnet sind: Bildpixel je Bühnenpixel. Die Bilder stehen so
 * groß im Schrank, wie sie dort gezeichnet wurden (kein einheitlicher Anker-Maßstab für Teller, Kelch und Urkunde).
 */
export const TROPHAEEN_ZOOM = 3;
export const PLAKETTE_ZOOM = 4;
/** Schreibfläche der gemalten Plakette (Bildanteile). */
export const PLAKETTE_FLAECHE = [0.2, 0.15, 0.8, 0.6] as const;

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

  // Pokalschrank: nur die ausgestellten Trophäen, die wertvollste oben links
  const alle = trophaeen(s);
  const ausgestellt = ausgestellteTrophaeen(s);
  const plaetze = ankerReihe(v, 'pokal');
  const trophaeenHotspot = { aktion: fenster({ art: 'pokale' }), zeiger: 'ansehen' as const };
  ausgestellt.slice(0, plaetze.length).forEach((t, i) => {
    const a = plaetze[i]!;
    const hotspot = { ...trophaeenHotspot, text: t.anzahl > 1 ? `${t.name}: ${t.anzahl}-mal gewonnen` : t.name };
    const gemalt = trophaeenBild(t);
    if (gemalt && gibtBild(gemalt)) {
      objekte.push({ art: 'bild', id: `pokal-${i}`, anker: `pokal-${i + 1}`, bild: gemalt, x: a.x, y: a.y, h: bild(gemalt).hoehe / TROPHAEEN_ZOOM, hotspot });
      // Stapel: kleine Messingplakette mit der Anzahl vor dem Fuß
      if (t.anzahl > 1 && gibtBild('kontor/plakette')) {
        objekte.push({
          art: 'bild', id: `plakette-${i}`, anker: `pokal-${i + 1}`, bild: 'kontor/plakette', x: a.x + 12, y: a.y + 1, z: a.y + 1,
          h: bild('kontor/plakette').hoehe / PLAKETTE_ZOOM, schattenEbene: false, hotspot,
          beschriftung: { flaeche: PLAKETTE_FLAECHE, schrift: 'gravur', zeilen: [{ text: `${t.anzahl}×`, gross: true }] },
        });
      }
      return;
    }
    objekte.push(requisite({ id: `pokal-${i}`, anker: `pokal-${i + 1}`, x: a.x, y: a.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.45 }, hotspot },
      trophaeenRequisit(t), a.b ?? 52, a.h ?? 86));
  });
  flaechen.push({
    id: 'pokalschrank', punkte: flaeche(v, 'pokalschrank'),
    hotspot: { ...trophaeenHotspot, text: alle.length ? `Pokalschrank: ${anzahl(alle.length, 'Trophäe', 'Trophäen')} – auswählen` : 'Pokalschrank – noch leer' },
  });

  // Bautisch: Baupläne aller Gebäude; ist ein Ausbau bezahlbar, liegt ein aufgerollter Plan mit Band darauf
  const bt = anker(v, 'bautisch');
  const bereit = bezahlbareAusbauten(s).length;
  objekte.push(requisite({
    id: 'bautisch', anker: 'bautisch', x: bt.x, y: bt.y, schatten: { breite: 0.95, hoehe: 0.1, deckung: 0.4 },
    hotspot: {
      text: bereit > 0 ? `Bautisch: ${anzahl(bereit, 'Ausbau', 'Ausbauten')} bezahlbar – Baupläne` : 'Bautisch – Baupläne ansehen',
      aktion: fenster({ art: 'bauplaene' }), zeiger: 'benutzen',
    },
  }, { typ: 'bautisch', plan: bereit > 0 }, bt.b ?? 240, bt.h ?? 260, bereit > 0 && gibtBild('kontor/bautisch-plan') ? 'kontor/bautisch-plan' : 'kontor/bautisch'));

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
  flaechen.push({ id: 'wandkarte', punkte: flaeche(v, 'wandkarte'), hotspot: { text: 'Wandkarte – in die Stadt reisen', aktion: zumRaum('stadt'), zeiger: 'gehen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const info = gebaeudeInfo(s, 'kontor');
  // Ein bezahlbarer Ausbau zeigt sich nur still am aufgerollten Plan auf dem Bautisch (Auftraggeber 2026-11-15: kein
  // eigener Indikator)
  return {
    ...grundSzene('kontor', v, s, `Kontor · ${info.stufenName}`, 'Klicke auf Post, Zuchtbuch, Kalender oder Bautisch.'),
    objekte, flaechen, schilder,
  };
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
