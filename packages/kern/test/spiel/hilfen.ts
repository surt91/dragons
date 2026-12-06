import {
  type AllelId, type AnlageId, type ArtId, type Drache, type Geschlecht, type LocusId, type Schwerpunkt, type Spielstand, beendeWoche, brutdauer,
  erzeugeZufall, neuesSpiel, setzeZuwendung, stellwerte, trageEin,
} from '../../src/index.ts';
import { erzeugeWildDrache } from '../../src/spiel/erzeugung.ts';

/** Stellwerte eines Spiels ohne gewählten Grad (also „Ausgewogen“), für Abfragen ohne Spielstand. */
export const OHNE_GRAD = stellwerte({});

/** Neues Spiel ohne Gründer, Start-Ei, Post und Händlerangebot – für kontrollierte Szenarien. */
export function leeresGestuet(seed = 1): Spielstand {
  const s = neuesSpiel(seed);
  return {
    ...s, drachen: {}, eier: {}, stammbaum: {}, post: [], markt: { ...s.markt, angebot: [] },
    zuwendung: { ...s.zuwendung, schwerpunkte: [null, null, null, null, null] }, zeit: { ...s.zeit, halte: [], gesehen: {} },
  };
}

/** Eine Woche mit genau diesen Schwerpunkten (danach ist der Plan wieder leer, wie früher bei den Tagewerken). */
export function eineWoche(s: Spielstand, schwerpunkte: readonly Schwerpunkt[]): ReturnType<typeof beendeWoche> {
  const r = beendeWoche(setzeZuwendung(s, schwerpunkte));
  return { ...r, stand: setzeZuwendung(r.stand, []) };
}

/** Viel Geld (für Ausbau- und Kauftests). */
export function reich(s: Spielstand): Spielstand {
  return { ...s, gestuet: { ...s.gestuet, geld: 100000 } };
}

/** Das Labor auf mindestens dieser Stufe, ohne Kosten (zu Beginn steht keines, ADR 0031 Nachtrag Startgebäude). */
export function mitLabor(s: Spielstand, stufe = 1): Spielstand {
  return { ...s, gebaeude: { ...s.gebaeude, labor: Math.max(stufe, s.gebaeude.labor) } };
}

/**
 * Legt alle gelagerten Eier ins Nest – ohne Rücksicht auf die Zahl der Nester (nur für Statistik-Tests).
 * Temperatur und Brutdauer wie bei `bruteAus`.
 */
export function brueteAlle(stand: Spielstand, temperatur = stand.bruthaus.temperatur): Spielstand {
  const eier = Object.fromEntries(Object.values(stand.eier).map((e) => [e.id, e.zustand === 'nest' ? e : {
    ...e, zustand: 'nest' as const, brutBeginn: stand.woche, schlupfWoche: stand.woche + brutdauer(temperatur), bruttemperatur: temperatur,
  }]));
  return { ...stand, eier };
}

export interface TierVorgabe {
  readonly art?: ArtId;
  readonly geschlecht: Geschlecht;
  /** Alter in Wochen seit dem Schlupf (Standard 40 = adult). */
  readonly alter?: number;
  readonly genotypen?: Readonly<Record<LocusId, readonly AllelId[]>>;
  readonly mutter?: string;
  readonly vater?: string;
  /** Einheitliche Entwicklung aller Leistungsattribute (Standard: zum Alter passend). */
  readonly entwicklung?: number;
  readonly aenderung?: Partial<Drache>;
}

/** Fügt ein Tier mit festen Vorgaben in Stall und Stammbaum ein. */
export function fuegeTierHinzu(stand: Spielstand, v: TierVorgabe): { stand: Spielstand; id: string } {
  const id = `T${stand.naechsteNummer}`;
  const zufall = erzeugeZufall(stand.naechsteNummer * 7919 + 13);
  let d = erzeugeWildDrache(v.art ?? 'glutdrache', zufall, {
    id, name: `Tier ${id}`, woche: stand.woche, alter: v.alter ?? 40, herkunft: 'zucht',
    geschlecht: v.geschlecht, genotypen: v.genotypen, bindung: 50, trainiert: 0,
  });
  d = { ...d, mutter: v.mutter ?? null, vater: v.vater ?? null };
  if (v.entwicklung !== undefined) d = { ...d, entwicklung: Object.fromEntries(Object.keys(d.entwicklung).map((k) => [k, v.entwicklung])) as Drache['entwicklung'] };
  d = { ...d, ...v.aenderung };
  return {
    id,
    stand: {
      ...stand,
      naechsteNummer: stand.naechsteNummer + 1,
      stammbaum: trageEin(stand.stammbaum, id, { mutter: v.mutter ?? null, vater: v.vater ?? null }),
      drachen: { ...stand.drachen, [id]: d },
    },
  };
}

export function aendereDrache(stand: Spielstand, id: string, aenderung: Partial<Drache>): Spielstand {
  return { ...stand, drachen: { ...stand.drachen, [id]: { ...stand.drachen[id]!, ...aenderung } } };
}

export function wochen(stand: Spielstand, n: number): Spielstand {
  let s = stand;
  for (let i = 0; i < n; i++) s = beendeWoche(s).stand;
  return s;
}

/** Friert ein Objekt tief ein; jede versehentliche Änderung wirft dann im strikten Modus. */
export function tiefFrieren<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x)) tiefFrieren(v);
  }
  return x;
}

/** Eine Anlage des Trainingsplatzes auf mindestens dieser Stufe, ohne Kosten: Ohne sie lässt sich ihre Disziplin nicht trainieren (ADR 0039). */
export function mitAnlage(stand: Spielstand, anlage: AnlageId, stufe = 1): Spielstand {
  return { ...stand, gebaeude: { ...stand.gebaeude, [anlage]: Math.max(stufe, stand.gebaeude[anlage]) } };
}
