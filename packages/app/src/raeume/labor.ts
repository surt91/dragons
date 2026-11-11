/**
 * Labor: genau die gekauften Geräte an ihren Stellplätzen, freie Plätze mit Staubumriss, angestellte Wissenschaftler
 * an ihren Arbeitsplätzen, Archivregal mit den Stammbäumen (öffnet das Zuchtbuch). Die Belegung der Stellplätze steht im Raumtitel; die
 * Geräteübersicht öffnet ein gemalter Gegenstand an der Wand (Fläche `geraete`).
 *
 * Geräte-Bilder sind austauschbar: `LABOR_GERAETE[g].bild` nennt den Manifest-Schlüssel (fehlt er, zeichnet die Bühne
 * eine Platzhalter-Requisite). Gibt es für die Variante einen in situ gemalten Ausschnitt, gewinnt er (`insitu`).
 * Die Schierlampe steht im Bruthaus.
 */
import { type GeraetId, type WissenschaftlerFach, GERAETE, belegteStellplaetze, gebaeudeInfo, gebaeudeStufe } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import { LABOR_VARIANTEN } from './daten/labor.ts';
import { anker, ankerRechteck, anzahl, flaeche, gold, grundSzene } from './hilfen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

export type LaborGeraet = Exclude<GeraetId, 'schierlampe'>;

/** Bild und Kurzbeschreibung je Laborgerät (Spike-Bilder; der Blutprobenkasten fehlt noch). */
export const LABOR_GERAETE: Readonly<Record<LaborGeraet, { bild: string; aktion: string }>> = {
  messstand: { bild: 'labor/messstand', aktion: 'exakte Werte aller Drachen' },
  pigmentprisma: { bild: 'labor/pigmentprisma', aktion: 'Farbgene ansehen' },
  blutprobenkasten: { bild: 'labor/blutprobenkasten', aktion: 'Trägerstatus für Erbkrankheiten' },
  erbfolgeAbakus: { bild: 'labor/abakus', aktion: 'Prognose für eine Verpaarung' },
  // noch ohne Bild: die Bühne zeichnet einen Platzhalter, bis `labor/<gerät>` im Manifest liegt
  knochenleuchte: { bild: 'labor/knochenleuchte', aktion: 'Potenzial der Leistungsattribute' },
  musterlinse: { bild: 'labor/musterlinse', aktion: 'Mustergene ansehen' },
  skelettspiegel: { bild: 'labor/skelettspiegel', aktion: 'Bauplan- und Kopfgene ansehen' },
};

/** Bild je Fachgebiet; solange `labor/talentspaeher` fehlt, steht der Farbkundler aus dem Spike stellvertretend da. */
export const WISSENSCHAFTLER_BILD: Readonly<Record<WissenschaftlerFach, { readonly bild: string; readonly stellvertreter: boolean }>> = {
  tieraerztin: { bild: 'labor/tieraerztin', stellvertreter: false },
  get talentspaeher() {
    return gibtBild('labor/talentspaeher') ? { bild: 'labor/talentspaeher', stellvertreter: false } : { bild: 'labor/farbkundler', stellvertreter: true };
  },
};

/** Gemalter Gegenstand, der die Geräteübersicht öffnet (Fläche `geraete` je Variante). */
const GERAETE_ORT: Readonly<Record<string, string>> = {
  'labor-1': 'Wandbord mit den Gerätebüchern',
  'labor-2': 'Anatomietafel',
  'labor-3': 'Anatomietafel',
};

/** Geräte auf dem Tisch (flacherer Schlagschatten als Geräte auf dem Boden). */
const AUF_TISCH: ReadonlySet<LaborGeraet> = new Set(['pigmentprisma', 'blutprobenkasten', 'erbfolgeAbakus', 'knochenleuchte', 'musterlinse', 'skelettspiegel']);

/**
 * In situ gemalter Ausschnitt (Verfahren A, werkzeuge/raeume/insitu.py) für Gerät bzw. Fachgebiet `name` auf dieser
 * Variante: Bild `labor/insitu/<variante>-<name>` (Ebenenpaar) am Anker `<name>-insitu`, sonst undefined → Sprite.
 */
function insitu(v: Variante, name: string): { bild: string; anker: string } | undefined {
  const bild = `labor/insitu/${v.id}-${name}`;
  return gibtBild(bild) && v.anker[`${name}-insitu`] ? { bild, anker: `${name}-insitu` } : undefined;
}

export function laborVariante(stufe: number): Variante {
  return LABOR_VARIANTEN[Math.min(LABOR_VARIANTEN.length, Math.max(1, stufe)) - 1]!;
}

export function aufbauenLabor(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];

  for (const [g, def] of Object.entries(LABOR_GERAETE) as [LaborGeraet, (typeof LABOR_GERAETE)[LaborGeraet]][]) {
    const a = anker(v, g);
    const geraet = GERAETE[g];
    if (s.geraete.includes(g)) {
      const hotspot = { text: `${geraet.name}: ${def.aktion}`, aktion: fenster({ art: 'geraet', geraet: g }), zeiger: 'benutzen' as const };
      const ins = insitu(v, g);
      if (ins) {
        const ai = anker(v, ins.anker);
        objekte.push({ art: 'bild', id: `geraet-${g}`, anker: ins.anker, bild: ins.bild, x: ai.x, y: ai.y, h: ai.h ?? 150, schatten: false, hotspot });
      } else if (gibtBild(def.bild)) {
        objekte.push({
          art: 'bild', id: `geraet-${g}`, anker: g, bild: def.bild, x: a.x, y: a.y, ...(a.h !== undefined ? { h: a.h } : { b: a.b ?? 150 }),
          schatten: AUF_TISCH.has(g) ? { breite: 0.95, hoehe: 0.14, deckung: 0.62, schlag: { stauchung: 0.16, scher: 62, weich: 2.5, deckung: 0.55 } } : { breite: 0.95, hoehe: 0.16, deckung: 0.58, schlag: { stauchung: 0.22, scher: 58, weich: 3.5, deckung: 0.5 } },
          hotspot,
        });
      } else {
        objekte.push({
          art: 'requisit', id: `geraet-${g}`, anker: g, x: a.x, y: a.y, b: a.b ?? 160, h: a.h ?? 110, platzhalter: true,
          requisit: { typ: 'geraet', name: geraet.name }, schatten: { breite: 1, hoehe: 0.16, deckung: 0.5 }, hotspot,
        });
      }
    } else {
      const b = a.b ?? (a.h ?? 150) * 0.9, h = a.h ?? 120;
      objekte.push({ art: 'requisit', id: `frei-${g}`, anker: g, x: a.x, y: a.y + 2, z: a.y - 1, b: Math.min(b, 180), h: 24, requisit: { typ: 'staubumriss' }, schatten: false });
      flaechen.push({
        id: `frei-${g}`, punkte: ankerRechteck(a, Math.max(120, b), h),
        hotspot: {
          text: `Freier Stellplatz – ${geraet.name} aufstellen (${gold(geraet.preis)}, ${geraet.stellplaetze} ${geraet.stellplaetze === 1 ? 'Stellplatz' : 'Stellplätze'})`,
          aktion: fenster({ art: 'geraet', geraet: g }), zeiger: 'benutzen',
        },
      });
    }
  }

  for (const p of s.personal.filter((x) => x.rolle === 'wissenschaftler' && x.fach)) {
    const fach = p.fach!;
    const a = v.anker[fach];
    if (!a) continue;
    const def = WISSENSCHAFTLER_BILD[fach];
    const ins = insitu(v, fach);
    const ai = ins ? anker(v, ins.anker) : a;
    objekte.push({
      art: 'bild', id: `person-${p.id}`, anker: ins?.anker ?? fach, bild: ins?.bild ?? def.bild, x: ai.x, y: ai.y, h: ai.h ?? 500, ...(def.stellvertreter && !ins ? { platzhalter: true } : {}),
      schatten: { breite: 1.2, hoehe: 0.16, deckung: 0.5, schlag: { stauchung: 0.22, scher: 58, weich: 3.5, deckung: 0.5 } },
      hotspot: { text: `${p.name} – Gespräch`, aktion: fenster({ art: 'person', personalId: p.id }), zeiger: 'sprechen' },
    });
  }

  const info = gebaeudeInfo(s, 'labor');
  const belegt = belegteStellplaetze(s);
  const geraete = s.geraete.filter((g) => g !== 'schierlampe').length;
  flaechen.push({
    id: 'geraete', punkte: flaeche(v, 'geraete'),
    hotspot: { text: `${GERAETE_ORT[v.id] ?? 'Laborplan'}: ${anzahl(geraete, 'Gerät', 'Geräte')}, ${belegt} von ${info.kapazitaet} Stellplätzen belegt – Geräte und Ausbau`, aktion: fenster({ art: 'geraete' }), zeiger: 'ansehen' },
  });

  flaechen.push({ id: 'regal', punkte: flaeche(v, 'regal'), hotspot: { text: 'Archivregal – Zuchtbuch und Stammbäume der Linie', aktion: fenster({ art: 'zuchtbuch' }), zeiger: 'benutzen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  return {
    ...grundSzene('labor', v, s, `${info.stufenName} · ${belegt} von ${info.kapazitaet} Stellplätzen`,
      'Das Labor: Jedes Gerät macht einen Teil der Gene sichtbar. Klicke auf ein Gerät oder einen freien Platz.'),
    objekte, flaechen, schilder,
  };
}

export const LABOR_RAUM: RaumDef = {
  id: 'labor',
  varianten: LABOR_VARIANTEN,
  variante: (k) => laborVariante(gebaeudeStufe(k.stand, 'labor')),
  aufbauen: aufbauenLabor,
};
