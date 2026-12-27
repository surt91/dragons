/**
 * Labor: genau die gekauften Geräte an ihren Stellplätzen, freie Plätze mit Staubumriss, angestellte Wissenschaftler
 * an ihren Arbeitsplätzen, Archivregal links mit den Stammbäumen (öffnet das Zuchtbuch), Bücherregal
 * rechts mit dem Codex. Die Belegung der Stellplätze steht im Raumtitel; die
 * Geräteübersicht öffnet ein gemalter Gegenstand an der Wand (Fläche `geraete`).
 *
 * Geräte-Bilder sind austauschbar: `LABOR_GERAETE[g].bild` nennt den Manifest-Schlüssel (fehlt er, zeichnet die Bühne
 * eine Platzhalter-Requisite). Gibt es für die Variante einen in situ gemalten Ausschnitt, gewinnt er (`insitu`).
 * Die Schierlampe steht im Bruthaus.
 *
 * Rechts im Panorama die Werkecke (Teil 3): steht die Werkbank, öffnet sie das Fenster „Werkbank“ (Statuszeile: was in
 * Arbeit oder bereit ist); sonst zeigt ein Staubumriss ihren Platz, und ein Klick führt zum Bau.
 */
import { type GeraetId, type WissenschaftlerFach, GERAETE, belegteStellplaetze, gebaeudeInfo, gebaeudeStufe, personalAbwesend, werkbank } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild, istPlatzhalter } from './bilder.ts';
import { LABOR_VARIANTEN } from './daten/labor.ts';
import { anker, ankerRechteck, anzahl, fensterAusblick, flaeche, grundSzene, personalFigur } from './hilfen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

export type LaborGeraet = Exclude<GeraetId, 'schierlampe'>;

export interface LaborGeraetDef {
  readonly bild: string;
  readonly aktion: string;
  /** Aufstellung im Labor: Tischgeräte bekommen einen flacheren Schlagschatten als Bodengeräte. */
  readonly standort: 'tisch' | 'boden';
}

/** Bild, Kurzbeschreibung und Standort je Laborgerät. */
export const LABOR_GERAETE = {
  messstand: { bild: 'labor/messstand', aktion: 'Werte messen', standort: 'boden' },
  pigmentprisma: { bild: 'labor/pigmentprisma', aktion: 'Farbgene ansehen', standort: 'tisch' },
  blutprobenkasten: { bild: 'labor/blutprobenkasten', aktion: 'Erbkrankheiten prüfen', standort: 'tisch' },
  erbfolgeAbakus: { bild: 'labor/abakus', aktion: 'Nachwuchs vorhersagen', standort: 'tisch' },
  knochenleuchte: { bild: 'labor/knochenleuchte', aktion: 'Potenzial ansehen', standort: 'tisch' },
  musterlinse: { bild: 'labor/musterlinse', aktion: 'Mustergene ansehen', standort: 'tisch' },
  skelettspiegel: { bild: 'labor/skelettspiegel', aktion: 'Körperbau ansehen', standort: 'tisch' },
  elementarResonator: { bild: 'labor/elementarResonator', aktion: 'Elementgene ansehen', standort: 'tisch' },
  gemuetspendel: { bild: 'labor/gemuetspendel', aktion: 'Wesensgene ansehen', standort: 'tisch' },
} as const satisfies Readonly<Record<LaborGeraet, LaborGeraetDef>>;

/** Rückfall-Bild je Fachgebiet, falls eine Person kein eigenes Figurenbild unter `figuren/<id>` trägt. */
export const WISSENSCHAFTLER_BILD: Readonly<Record<WissenschaftlerFach, { readonly bild: string; readonly stellvertreter: boolean }>> = {
  tieraerztin: { bild: 'labor/tieraerztin', stellvertreter: false },
  farbkundler: { bild: 'labor/farbkundler', stellvertreter: false },
  talentspaeher: { bild: 'labor/talentspaeher', stellvertreter: false },
  anatomin: { bild: 'labor/anatomin', stellvertreter: false },
};

/** Gemalter Gegenstand, der die Geräteübersicht öffnet (Fläche `geraete` je Variante). */
const GERAETE_ORT: Readonly<Record<string, string>> = {
  'labor-1': 'Unteres Wandbord mit den Gerätebüchern',
  'labor-2': 'Anatomietafel',
  'labor-3': 'Anatomietafel',
};

/** Gemaltes Regal rechts, das den Codex öffnet (Fläche `codex`): In Stufe 1 liegen die Gerätebücher auf dem Bord darunter. */
const CODEX_ORT: Readonly<Record<string, string>> = {
  'labor-1': 'Oberes Wandbord',
  'labor-2': 'Bücherregal',
  'labor-3': 'Bücherregal',
};

/** Schlagschatten je Geräte-Standort (Tischgeräte flacher als Bodengeräte). */
const GERAET_SCHATTEN = {
  tisch: { breite: 0.95, hoehe: 0.14, deckung: 0.62, schlag: { richtung: 'vorn', stauchung: 0.16, scher: 62, weich: 2.5, deckung: 0.55 } },
  boden: { breite: 0.95, hoehe: 0.16, deckung: 0.58, schlag: { richtung: 'vorn', stauchung: 0.22, scher: 58, weich: 3.5, deckung: 0.5 } },
} as const satisfies Readonly<Record<LaborGeraetDef['standort'], Objekt['schatten']>>;

/**
 * In situ gemalter Ausschnitt (Verfahren A, werkzeuge/raeume/insitu.py) für Gerät bzw. Fachgebiet `name` auf dieser
 * Variante: Bild `labor/insitu/<variante>-<name>` (Ebenenpaar) am Anker `<name>-insitu`, sonst undefined → Sprite.
 */
function insitu(v: Variante, name: string): { bild: string; anker: string } | undefined {
  const bild = `labor/insitu/${v.id}-${name}`;
  return gibtBild(bild) && v.anker[`${name}-insitu`] ? { bild, anker: `${name}-insitu` } : undefined;
}

function laborVariante(stufe: number): Variante {
  return LABOR_VARIANTEN[Math.min(LABOR_VARIANTEN.length, Math.max(1, stufe)) - 1]!;
}

function aufbauenLabor(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];

  const stufe = LABOR_VARIANTEN.indexOf(v) + 1;
  for (const seite of ['links', 'rechts']) objekte.push(...fensterAusblick(v, s, `ausblick-${seite}`, `labor/ausblick-${stufe}-${seite}`));

  // Zuerst: Die Stellplätze auf dem Tisch davor liegen über dem Regal.
  flaechen.push({ id: 'codex', punkte: flaeche(v, 'codex'), hotspot: { text: `${CODEX_ORT[v.id] ?? 'Bücherregal'} – Codex`, aktion: fenster({ art: 'codex' }), zeiger: 'benutzen' } });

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
          schatten: GERAET_SCHATTEN[def.standort],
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
        id: `frei-${g}`, punkte: ankerRechteck(a, Math.max(96, b), h),
        hotspot: {
          text: `Freier Stellplatz – ${geraet.name} kaufen`,
          aktion: fenster({ art: 'geraet', geraet: g }), zeiger: 'benutzen',
        },
      });
    }
  }

  for (const p of s.personal.filter((x) => x.rolle === 'wissenschaftler' && x.fach && !personalAbwesend(s, x))) {
    const fach = p.fach!;
    const a = v.anker[fach];
    if (!a) continue;
    const def = WISSENSCHAFTLER_BILD[fach];
    const ins = insitu(v, fach);
    const figurBild = personalFigur(p);
    const ai = ins ? anker(v, ins.anker) : a;
    objekte.push({
      art: 'bild', id: `person-${p.id}`, anker: ins?.anker ?? fach, bild: ins?.bild ?? figurBild ?? def.bild, x: ai.x, y: ai.y, h: ai.h ?? 500, ...(def.stellvertreter && !ins && !figurBild ? { platzhalter: true } : {}),
      schatten: { breite: 1.2, hoehe: 0.16, deckung: 0.5, schlag: { richtung: 'vorn', stauchung: 0.22, scher: 58, weich: 3.5, deckung: 0.5 } },
      hotspot: { text: `${p.name} – Gespräch`, aktion: fenster({ art: 'person', personalId: p.id }), zeiger: 'sprechen' },
    });
  }

  const info = gebaeudeInfo(s, 'labor');
  const belegt = belegteStellplaetze(s);
  const geraete = s.geraete.filter((g) => g !== 'schierlampe').length;
  flaechen.push({
    id: 'geraete', punkte: flaeche(v, 'geraete'),
    hotspot: { text: `${GERAETE_ORT[v.id] ?? 'Laborplan'}: ${anzahl(geraete, 'Gerät', 'Geräte')} – Labortafel`, aktion: fenster({ art: 'geraete' }), zeiger: 'ansehen' },
  });

  // Werkecke rechts (Panorama): die in situ unter dem Schornstein gemalte Werkbank mit Esse, sobald gebaut; sonst ihr Platz.
  const wb = gebaeudeInfo(s, 'werkbank');
  const wa = anker(v, 'werkbank');
  if (wb.stufe >= 1) {
    const w = werkbank(s);
    const bereit = w.rezepte.filter((r) => r.zustand === 'offen' && r.grund === null).length;
    const zustand = bereit > 0 ? `${anzahl(bereit, 'Rezept', 'Rezepte')} bereit` : 'nichts bereit';
    const laborStufe = Math.min(3, Math.max(1, gebaeudeStufe(s, 'labor')));
    const wbBild = gibtBild(`labor/werkbank-${laborStufe}`) ? `labor/werkbank-${laborStufe}` : 'labor/werkbank';
    const istInSitu = wbBild !== 'labor/werkbank';
    objekte.push({
      art: 'bild', id: 'werkbank', anker: 'werkbank', bild: wbBild, x: wa.x, y: wa.y, b: wa.b ?? 560,
      ...(istPlatzhalter(wbBild) ? { platzhalter: true } : {}),
      schatten: istInSitu ? false : { breite: 0.95, hoehe: 0.12, deckung: 0.5 },
      ...(istInSitu ? { schattenEbene: false as const } : {}),
      hotspot: { text: `Werkbank mit Esse: ${zustand} – fertigen`, aktion: fenster({ art: 'werkbank' }), zeiger: 'benutzen' },
    });
  } else {
    objekte.push({ art: 'requisit', id: 'werkbank-platz', anker: 'werkbank', x: wa.x, y: wa.y + 2, z: wa.y - 1, b: Math.min(wa.b ?? 420, 360), h: 30, requisit: { typ: 'staubumriss' }, schatten: false });
    flaechen.push({
      id: 'werkbank', punkte: flaeche(v, 'werkbank'),
      hotspot: { text: wb.ausbauGrund ? `Platz für eine Werkbank – ${wb.ausbauGrund}` : 'Platz für eine Werkbank – bauen', aktion: fenster({ art: 'ausbau', gebaeude: 'werkbank' }), zeiger: 'benutzen' },
    });
  }

  flaechen.push({ id: 'regal', punkte: flaeche(v, 'regal'), hotspot: { text: 'Archivregal – Zuchtbuch', aktion: fenster({ art: 'zuchtbuch' }), zeiger: 'benutzen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  return {
    ...grundSzene('labor', v, s, `${info.stufenName} · ${belegt} von ${info.kapazitaet} Stellplätzen`),
    objekte, flaechen, schilder,
  };
}

export const LABOR_RAUM: RaumDef = {
  id: 'labor',
  name: 'Labor',
  zurueck: () => 'hof',
  leistenEintrag: 'labor',
  ausbau: 'labor',
  varianten: LABOR_VARIANTEN,
  variante: (k) => laborVariante(gebaeudeStufe(k.stand, 'labor')),
  aufbauen: aufbauenLabor,
};
