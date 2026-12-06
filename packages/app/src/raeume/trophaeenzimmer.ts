/**
 * Trophäenzimmer (ADR 0023, ADR 0026): ein Raum hinter der Tür im Kontor, aus Abschnitten zusammengesetzt
 * (daten/trophaeenzimmer.ts). Was dort steht und hängt, sagt der Kern (`trophaeenzimmer(stand)`): Trophäen im
 * Pokalschrank und Fundstücke in der Vitrine an ihrer Lage im Raster, Stücke auf den Ehrenplätzen (Podeste), die
 * Erinnerungen in ihren Rahmen, die verdienten Wandstücke an ihrem festen Platz. Freie Plätze zeigt weder das Raumbild
 * noch die Szene; die Einlage der Bühne (buehne/einlagen/TrophaeenzimmerEinlage.svelte) zeigt sie beim Zeigen und
 * Ziehen. Jedes Stück hat überall dieselbe Größe (`stueckMass`).
 *
 * Hotspots (für Tastatur und Bildschirmleser; mit Maus und Finger zieht und tippt man im Modus „Umräumen“ der Einlage):
 * ein Stück öffnet seine große Ansicht mit seiner Geschichte (Spieltest 2, Nr. 25), Schrank und Vitrine das Einräumen,
 * ein Ehrenplatz und die Truhe die Truhe, der Schubladenschrank seine Liste, eine hängende Erinnerung ihre große
 * Ansicht, die Tür das Kontor.
 */
import {
  type AusstellstueckInfo, type ErinnerungInfo, type Spielstand, gebaeudeStufe, grauschwingeZurRuhe, trophaeenzimmer, TROPHAEENZIMMER_STUFEN,
} from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { RASTER, RASTER_NAME } from '../lib/trophaeenzimmer.ts';
import { bild, erstesBild, gibtBild } from './bilder.ts';
import {
  ABSCHNITTE, RAHMEN, RAND, type SalonFormat, type SalonPlatz, TROPHAEENZIMMER_VARIANTEN, feldRechteck, gibtAbschnitt, salonHaengung, zimmerVariante,
} from './daten/trophaeenzimmer.ts';
import { type LichteWeite, anker, anzahl, bilderrahmen, bilderrahmen9Slice, drachenAussehen, flaeche, grundSzene, requisite } from './hilfen.ts';
import { PLAKETTE_FLAECHE, erinnerungAnsicht, stueckAnsicht, stueckBeschreibung, stueckMass, stueckText } from './trophaeen.ts';
import type { Anker, Flaeche, Hotspot, Objekt, RaumDef, RaumKontext, Szene, Variante } from './typen.ts';

/**
 * Ersatz für ein Wandstück ohne eigenes Bild (`trophaeenzimmer/wandstueck-<id>`): die gerahmte Urkunde des ersten
 * Meistertitels, als Platzhalter vermerkt.
 */
const WANDSTUECK_ERSATZ = 'trophaeenzimmer/wandstueck-meisterurkunde';
/** Plakette eines Stapels (Einzelbild, werkzeuge/raeume/schaustuecke.py) und ihre Höhe (Bühnenpixel). */
const PLAKETTE = 'trophaeenzimmer/plakette';
const PLAKETTE_HOEHE = 27;

/** Kontor-Stufe, nach der sich das Zimmer richtet (1 … Zahl der Stufen). */
export function zimmerStufe(stand: Spielstand): number {
  return Math.min(TROPHAEENZIMMER_STUFEN.length, Math.max(1, gebaeudeStufe(stand, 'kontor')));
}

/** Die Variante zum Spielstand: Stufe des Kontors und die Abschnitte, die es gibt. */
export function trophaeenzimmerVariante(stand: Spielstand): Variante {
  return zimmerVariante(zimmerStufe(stand), ABSCHNITTE.filter((a) => gibtAbschnitt(stand, a)));
}

/**
 * Fußpunkt eines Stücks: im Raster unten mittig auf seinen Feldern (Pokale auf dem Fachboden, Fundstücke auf dem
 * Samt), auf einem Ehrenplatz mitten auf dem Podest. `null`, wenn es im Lager liegt.
 */
export function stueckFuss(v: Variante, z: ReturnType<typeof trophaeenzimmer>, s: AusstellstueckInfo): { x: number; y: number } | null {
  const o = s.ort;
  if (!o) return null;
  switch (o.ort) {
    case 'pokalschrank': case 'vitrine': {
      const r = feldRechteck(o.ort, z[o.ort].mass, anker(v, o.ort), o.lage, s.groesse);
      return { x: (r.x0 + r.x1) / 2, y: r.y1 - RAND };
    }
    case 'ehrenplatz': {
      const a = anker(v, `ehrenplatz-${o.platz + 1}`);
      return { x: a.x, y: a.y };
    }
    case 'wandplatz': {
      const a = anker(v, `wandplatz-${o.platz + 1}`);
      return { x: a.x, y: a.y };
    }
    default: return o satisfies never;
  }
}

/** Ein Stück als Bühnenobjekt in seiner Darstellungsgröße (`stueckMass`, optional auf eine maximale Box begrenzt) mit dem Fuß auf (x, y). */
export function stueckObjekt(
  s: AusstellstueckInfo, id: string, ankerId: string, x: number, y: number, hotspot?: Hotspot, anWand = false,
  grenze?: { readonly maxB: number; readonly maxH: number },
): Objekt[] {
  const a = stueckAnsicht(s);
  const roh = stueckMass(s);
  const faktor = grenze ? Math.min(1, grenze.maxB / roh.b, grenze.maxH / roh.h) : 1;
  const m = { b: roh.b * faktor, h: roh.h * faktor };
  const hs = hotspot ? { hotspot } : {};
  switch (a.art) {
    case 'bild': {
      // Bei außermittigem Fußpunkt (z. B. Kompass) das Bild im Fach mittig setzen, damit nichts über den Rand ragt (G4).
      const fu = grenze ? (bild(a.bild).fuss?.[0] ?? 0.5) : 0.5;
      const bx = x + (fu - 0.5) * m.b;
      const objekte: Objekt[] = [{ art: 'bild', id, anker: ankerId, bild: a.bild, x: bx, y, h: m.h, ...(anWand ? { schatten: false } : {}), ...hs, ...(a.platzhalter ? { platzhalter: true } : {}) }];
      if (s.art === 'trophaee' && s.trophaee.anzahl > 1 && gibtBild(PLAKETTE)) {
        objekte.push({
          art: 'bild', id: `${id}-plakette`, anker: ankerId, bild: PLAKETTE, x: bx + 14, y: y + 1, z: y + 1,
          h: PLAKETTE_HOEHE, schattenEbene: false, ...(anWand ? { schatten: false } : {}), ...hs,
          beschriftung: { flaeche: PLAKETTE_FLAECHE, schrift: 'gravur', zeilen: [{ text: `${s.trophaee.anzahl}×`, gross: true }] },
        });
      }
      return objekte;
    }
    case 'requisit':
      return [{ art: 'requisit', id, anker: ankerId, x, y, b: m.b, h: m.h, requisit: a.requisit, platzhalter: true, ...(anWand ? {} : { schatten: { breite: 0.8, hoehe: 0.08, deckung: 0.35 } }), ...hs }];
    default: return a satisfies never;
  }
}

/** Größe eines Rahmens auf der Bühne (Breite aus dem gemalten Bild bei der Höhe `RAHMEN.h`, z. B. für Vorschauen). */
export function rahmenGroesse(): { b: number; h: number } {
  const { b, h } = bilderrahmen(0, 0, RAHMEN.h);
  return { b, h };
}

/** Lichte Weite eines Rahmens mit der Unterkante-Mitte (ax, ay) und optionalem Salon-Maß (b × h). */
export function rahmenInnen(ax: number, ay: number, mass?: { readonly b: number; readonly h: number }): LichteWeite {
  return mass ? bilderrahmen9Slice(ax, ay, mass.b, mass.h).innen : bilderrahmen(ax, ay, RAHMEN.h).innen;
}

/** Format einer Erinnerung für die Salonhängung (`quer` für 3:2/4:3-Bilder, `hoch` für Hochformat/Gedenktafel, `quadrat` für Porträts). */
export function erinnerungFormat(e: Pick<ErinnerungInfo, 'erinnerung' | 'gedenktafel'>): SalonFormat {
  const ansicht = erinnerungAnsicht(e);
  switch (ansicht.art) {
    case 'bild': {
      const g = bild(ansicht.bild);
      return g.breite / g.hoehe >= 1.15 ? 'quer' : 'hoch';
    }
    case 'bildnis': return ansicht.gedenktafel ? 'hoch' : 'quadrat';
    case 'requisit': return 'hoch';
    default: return ansicht satisfies never;
  }
}

/** Salonhängung aller Rahmenplätze (belegt und frei) in der Wandfläche der Variante `v`. */
export function salonPlaetze(v: Variante, rahmen: readonly (ErinnerungInfo | null)[]): ReadonlyMap<number, SalonPlatz> {
  const wand = anker(v, 'erinnerungswand');
  return salonHaengung(
    rahmen.map((e, platz) => (e ? { platz, format: erinnerungFormat(e), rang: e.woche ?? 0 } : null)),
    wand.x,
    wand.y,
  );
}

/** Ein Rahmen mit seiner Erinnerung: 9-Slice-Bilderrahmen, darin – in der lichten Weite – das Bildnis bzw. das Bild der Art. */
export function rahmenObjekte(
  s: Spielstand, e: ErinnerungInfo, i: number, ax: number, ay: number, hotspot?: Hotspot, mass?: { readonly b: number; readonly h: number },
): Objekt[] {
  const { b: rb, h: rh } = mass ?? rahmenGroesse();
  const hs = hotspot ? { hotspot } : {};
  const ns = mass ? bilderrahmen9Slice(ax, ay, rb, rh) : null;
  const innen = ns ? ns.innen : rahmenInnen(ax, ay);
  const ib = innen.x1 - innen.x0, ih = innen.y1 - innen.y0, mx = (innen.x0 + innen.x1) / 2;
  const rahmenObjekt: Objekt = ns && gibtBild('requisiten/bilderrahmen')
    ? {
        art: 'bild', id: `rahmen-${i}`, anker: `rahmen-${i + 1}`, bild: 'requisiten/bilderrahmen',
        x: ax, y: ay, z: ay, b: rb, h: rh, neunSlice: ns.neunSlice, schatten: false, schattenEbene: false, ...hs,
      }
    : requisite({ id: `rahmen-${i}`, anker: `rahmen-${i + 1}`, x: ax, y: ay, z: ay, schatten: false, ...hs }, { typ: 'rahmen' }, rb, rh, 'requisiten/bilderrahmen');
  const objekte: Objekt[] = [rahmenObjekt];
  const ansicht = erinnerungAnsicht(e);
  switch (ansicht.art) {
    case 'bildnis':
      objekte.push({
        art: 'drache', id: `bildnis-${i}`, anker: `rahmen-${i + 1}`, drachenId: ansicht.drachenId, aussehen: drachenAussehen(s, ansicht.drachenId),
        pose: 'stehend', x: mx, y: innen.y1, z: ay + 1, massstab: 1, portraet: { breite: ib, hoehe: ih }, schatten: false, ...hs,
      });
      if (ansicht.gedenktafel && gibtBild('trophaeenzimmer/trauerflor')) {
        const tf = bild('trophaeenzimmer/trauerflor');
        const tb = ib * 0.48, th = (tb * tf.hoehe) / tf.breite;
        const [fu, fv] = tf.fuss ?? [0.5, 1];
        objekte.push({
          art: 'bild', id: `erinnerung-${i}`, anker: `rahmen-${i + 1}`, bild: 'trophaeenzimmer/trauerflor',
          x: innen.x1 - tb * (1 - fu), y: innen.y0 + th * fv, z: ay + 2, h: th, schatten: false, schattenEbene: false, ...hs,
        });
      } else if (ansicht.requisit) {
        objekte.push({
          art: 'requisit', id: `erinnerung-${i}`, anker: `rahmen-${i + 1}`, x: mx, y: innen.y1, z: ay + 2, b: ib, h: ih,
          requisit: ansicht.requisit, platzhalter: false, schatten: false, ...hs,
        });
      }
      break;
    case 'bild': {
      const g = bild(ansicht.bild);
      const h = Math.min(ih, (ib * g.hoehe) / g.breite);
      objekte.push({
        art: 'bild', id: `erinnerung-${i}`, anker: `rahmen-${i + 1}`, bild: ansicht.bild, x: mx, y: innen.y1 - (ih - h) / 2, z: ay + 2, h,
        schatten: false, schattenEbene: false, ...hs,
      });
      break;
    }
    case 'requisit':
      objekte.push({
        art: 'requisit', id: `erinnerung-${i}`, anker: `rahmen-${i + 1}`, x: mx, y: innen.y1, z: ay + 2, b: ib, h: ih,
        requisit: ansicht.requisit, platzhalter: ansicht.platzhalter, schatten: false, ...hs,
      });
      break;
    default: ansicht satisfies never;
  }
  return objekte;
}

export function aufbauenTrophaeenzimmer(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const z = trophaeenzimmer(s);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const truheAuf = fenster({ art: 'truhe' });

  for (const moebel of RASTER) {
    for (const st of z[moebel].stuecke) {
      const f = stueckFuss(v, z, st);
      if (!f || st.ort?.ort !== moebel) continue;
      const r = feldRechteck(moebel, z[moebel].mass, anker(v, moebel), st.ort.lage, st.groesse);
      const grenze = { maxB: r.x1 - r.x0 - 2 * RAND, maxH: r.y1 - r.y0 - 2 * RAND };
      const hotspot: Hotspot = { text: `${stueckBeschreibung(s, st)} – ansehen`, aktion: fenster({ art: 'stueck', schluessel: st.schluessel }), zeiger: 'ansehen' };
      objekte.push(...stueckObjekt(st, `stueck-${st.schluessel}`, moebel, f.x, f.y, hotspot, false, grenze));
    }
  }
  const zahl = (n: number, wo: string) => (n > 0 ? `${wo}: ${anzahl(n, 'Stück', 'Stücke')} – einräumen` : `${wo} – einräumen`);
  for (const moebel of RASTER) {
    const name = RASTER_NAME[moebel];
    flaechen.push({
      id: moebel, punkte: flaeche(v, moebel),
      hotspot: { text: zahl(z[moebel].stuecke.length, name), aktion: fenster({ art: 'einraeumen', moebel }), zeiger: 'benutzen' },
    });
  }

  // Ehrenplätze: Stücke auf ihren Podesten; das Podest selbst ist Hotspot (frei oder belegt)
  z.ehrenplaetze.forEach((st, i) => {
    const id = `ehrenplatz-${i + 1}`;
    if (st) {
      const a: Anker = anker(v, id);
      objekte.push(...stueckObjekt(st, `stueck-${st.schluessel}`, id, a.x, a.y, { text: `Ehrenplatz: ${stueckBeschreibung(s, st)} – ansehen`, aktion: fenster({ art: 'stueck', schluessel: st.schluessel }), zeiger: 'ansehen' }));
    }
    flaechen.push({ id, punkte: flaeche(v, id), hotspot: { text: st ? `Ehrenplatz: ${stueckText(st)}` : 'Ehrenplatz – frei', aktion: truheAuf, zeiger: 'benutzen' } });
  });

  // Wandplätze: Wilddrachenhorn und wandtaugliche Trophäen direkt an der Wand
  z.wandplaetze.forEach((st, i) => {
    const id = `wandplatz-${i + 1}`;
    if (st) {
      const a: Anker = anker(v, id);
      objekte.push(...stueckObjekt(st, `stueck-${st.schluessel}`, id, a.x, a.y, { text: `Wandplatz: ${stueckBeschreibung(s, st)} – ansehen`, aktion: fenster({ art: 'stueck', schluessel: st.schluessel }), zeiger: 'ansehen' }, true));
    }
    flaechen.push({ id, punkte: flaeche(v, id), hotspot: { text: st ? `Wandplatz: ${stueckText(st)}` : 'Wandplatz – frei', aktion: truheAuf, zeiger: 'benutzen' } });
  });

  // Erinnerungswand als Salonhängung im Raster (D3): nur hängende Erinnerungen; freie Plätze sind Wand
  const salon = salonPlaetze(v, z.rahmen);
  z.rahmen.forEach((e, i) => {
    if (!e) return;
    const p = salon.get(i);
    if (!p) return;
    objekte.push(...rahmenObjekte(
      s, e, i, p.x, p.y,
      { text: `${e.artName}: ${e.titel} – ansehen`, aktion: fenster({ art: 'erinnerung', platz: i }), zeiger: 'ansehen' },
      { b: p.b, h: p.h },
    ));
  });
  flaechen.push({
    id: 'schubladenschrank', punkte: flaeche(v, 'schubladenschrank'),
    hotspot: { text: `Schubladenschrank: ${anzahl(z.schubladenschrank.length, 'Erinnerung', 'Erinnerungen')} – öffnen`, aktion: fenster({ art: 'schubladenschrank' }), zeiger: 'benutzen' },
  });

  // Wandstücke: nur verdiente; wo eines fehlt, ist Wand
  for (const w of z.wandstuecke) {
    if (w.seit === null) continue;
    const a = anker(v, `wandstueck-${w.id}`);
    const { bild: wb, ersatz } = erstesBild(`trophaeenzimmer/wandstueck-${w.id}`, WANDSTUECK_ERSATZ);
    objekte.push({
      art: 'bild', id: `wandstueck-${w.id}`, anker: `wandstueck-${w.id}`, bild: wb, x: a.x, y: a.y, h: a.h, schatten: false,
      ...(ersatz ? { platzhalter: true } : {}),
      hotspot: { text: `${w.name} – ansehen`, aktion: fenster({ art: 'wandstueck', id: w.id }), zeiger: 'ansehen' },
    });
  }

  // Tor zur Halle des Wächters (ADR 0032): ab dem ersten Bannstück bzw. nach dem Finale führt das Portal in den eigenen Raum.
  if (v.flaechen['waechtertuer']) {
    flaechen.push({
      id: 'waechtertuer',
      punkte: flaeche(v, 'waechtertuer'),
      hotspot: {
        text: grauschwingeZurRuhe(s)
          ? 'Tor zur Halle des Wächters – Grauschwinges Halle betreten'
          : 'Tor zur Halle des Wächters – Sockel der Bannstücke ansehen',
        aktion: zumRaum('waechterhalle'),
        zeiger: 'gehen',
      },
    });
  }

  const truhe = z.truhe.length;
  flaechen.push({
    id: 'truhe', punkte: flaeche(v, 'truhe'),
    hotspot: { text: truhe > 0 ? `Truhe: ${anzahl(truhe, 'Stück', 'Stücke')} – öffnen` : 'Truhe – leer', aktion: truheAuf, zeiger: 'benutzen' },
  });
  flaechen.push({ id: 'tuer', punkte: flaeche(v, 'tuer'), hotspot: { text: 'Tür – zurück ins Kontor', aktion: zumRaum('kontor'), zeiger: 'gehen' } });

  const ausgestellt = z.pokalschrank.stuecke.length + z.vitrine.stuecke.length
    + z.ehrenplaetze.filter((x) => x !== null).length
    + z.wandplaetze.filter((x) => x !== null).length;
  // Der Titel bleibt gleich: Ändert er sich, stellt die Bühne den Blick neu ein (Raumwechsel) – hier nach jedem Umstellen.
  const gruss = ausgestellt > 0 || z.truhe.length > 0
    ? `${anzahl(ausgestellt, 'Stück', 'Stücke')} ausgestellt. Klicke auf ein Stück für seine Geschichte.`
    : 'Noch leer. Was du im Spiel gewinnst und findest, kommt hierher.';
  return { ...grundSzene('trophaeenzimmer', v, s, 'Trophäenzimmer', gruss), objekte, flaechen, schilder: [] };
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
