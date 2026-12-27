import { saisonSchluessel } from '../../src/spiel/drachenleben.ts';
import {
  type AllelId, type AnlageId, type ArtId, type Drache, type EhrengastBedingung, type Geschlecht, type LocusId, type VorhabenId, type Spielstand, type StartErgebnis, beendeWoche, brutdauer,
  erzeugeZufall, festtageImJahr, neuesSpiel, stellwerte, trageEin,
} from '../../src/index.ts';
import { EHRENGAST } from '../../src/spiel/daten/wettbewerb.ts';
import { HORTSTUECKE } from '../../src/spiel/daten/hortstuecke.ts';
import { erzeugeWildDrache } from '../../src/spiel/erzeugung.ts';

/** Stellwerte eines Spiels ohne gewählten Grad (also „Ausgewogen“), für Abfragen ohne Spielstand. */
export const OHNE_GRAD = stellwerte({});

/** Neues Spiel ohne Gründer, Start-Ei, Post und Händlerangebot – für kontrollierte Szenarien. */
export function leeresGestuet(seed = 1): Spielstand {
  const s = neuesSpiel(seed);
  return {
    ...s, drachen: {}, eier: {}, stammbaum: {}, post: [], markt: { ...s.markt, angebot: [] },
    zeit: { ...s.zeit, halte: [], gesehen: {} },
  };
}

/** Setzt das Vorhaben der laufenden Jahreszeit ohne Prüfung (auch außerhalb seiner Jahreszeit). */
export function mitVorhaben(s: Spielstand, id: VorhabenId, ziel: string | null = null): Spielstand {
  return { ...s, zuwendung: { ...s.zuwendung, vorhaben: { id, saison: saisonSchluessel(s.woche), ziel, woche: s.woche } } };
}

/** Eine Woche gemeinsame Zeit mit einem Drachen (Vorhaben „Kennenlernen“); danach ist nichts mehr vorgenommen. */
export function gemeinsameWoche(s: Spielstand, ziel: string): ReturnType<typeof beendeWoche> {
  const r = beendeWoche(mitVorhaben(s, 'kennenlernen', ziel));
  return { ...r, stand: { ...r.stand, zuwendung: { ...r.stand.zuwendung, vorhaben: null } } };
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
export function brueteAlle(stand: Spielstand, modus = stand.bruthaus.modus): Spielstand {
  const eier = Object.fromEntries(Object.values(stand.eier).map((e) => [e.id, e.zustand === 'nest' ? e : {
    ...e, zustand: 'nest' as const, brutBeginn: stand.woche, schlupfWoche: stand.woche + brutdauer(modus), brutmodus: modus,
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

/** Gestüt mit einem Drachen, der alle Bedingungen eines Ehrengasts (ADR 0047) erfüllt, bis auf die genannte. */
export function ehrengastKandidat(ohne?: EhrengastBedingung, seed = 5): { s: Spielstand; id: string } {
  const r = fuegeTierHinzu({ ...leeresGestuet(seed), woche: festtageImJahr(1)[0]!.woche }, { art: 'wyvern', geschlecht: 'weiblich', entwicklung: 1 });
  const andenken = Object.keys(HORTSTUECKE) as (keyof typeof HORTSTUECKE)[];
  const d: Drache = {
    ...r.stand.drachen[r.id]!,
    bindungsmomente: ohne === 'seelenband' ? [] : [{ stufe: 'seelenband', woche: 0, briefId: 'B0-1' }],
    lebensbuch: andenken.slice(0, ohne === 'hort' ? EHRENGAST.hortstuecke - 1 : EHRENGAST.hortstuecke)
      .map((id) => ({ woche: 0, art: 'fundstueck' as const, text: 'Fund', hort: { art: 'andenken' as const, id } })),
  };
  const start = (i: number): StartErgebnis => ({
    startId: `S-probe-${i}`, veranstaltungId: 'J1-W5-dorf-schau', veranstaltung: 'Probe', liga: 'dorf', disziplin: 'schau', festtag: `probe-${i}`,
    meisterschaft: false, fuehrung: 'personal', drachenId: r.id, woche: 0, p: 0.5, quelleP: 'coach', ergebnis: 60, platz: 6,
    teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
  });
  const ergebnisse = Array.from({ length: ohne === 'starts' ? EHRENGAST.starts - 1 : EHRENGAST.starts }, (_, i) => start(i))
    .map((e, i) => (ohne !== 'erfolg' && i < EHRENGAST.siege ? { ...e, liga: EHRENGAST.erfolgAb, platz: 1 } : e));
  return { s: { ...r.stand, drachen: { ...r.stand.drachen, [r.id]: d }, wettbewerb: { ...r.stand.wettbewerb, ergebnisse } }, id: r.id };
}
