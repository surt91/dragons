/**
 * Markt (wirtschaft-und-progression.md): Händlerangebot, Preisformel, Marktsättigung,
 * Kaufen und Verkaufen mit Stallplatzgrenze. Fremde Tiere zeigen nur Aussehen und Zertifikate.
 */
import type { Aussehen } from '../aussehen.ts';
import { ERBKRANKHEITEN } from '../daten/erbkrankheiten.ts';
import { genotyp } from '../genetik/genom.ts';
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import { trageEin } from '../abstammung.ts';
import type { Zufall } from '../zufall.ts';
import { MARKT } from './daten/wirtschaft.ts';
import { erzeugeWildDrache } from './erzeugung.ts';
import {
  artBezeichnung, auspraegung, aussehenVon, belegteStallplaetze, eigenerDrache, hauptart, kalender, lebensphase,
  mitDrache, phaenotypVon, zufallsname, zufallsstrom,
} from './grundlagen.ts';
import { SLICE_ARTEN, standardtreue } from './wettbewerb.ts';
import {
  type Angebot, type Drache, type Lebensphase, type Spielstand, Spielfehler, type Zertifikat,
} from './typen.ts';

/** Loci, für die Züchter „reinerbig“-Zertifikate ausstellen. */
const ZERTIFIKAT_LOCI = ['ALB', 'HORN', 'PAT'] as const;

/** Qualität 0–1: drei beste Leistungswerte und Standardtreue (offene Klasse). */
export function qualitaet(d: Drache, woche: number, ph: Phaenotyp = phaenotypVon(d)): number {
  const besten = Object.values(auspraegung(d, ph)).sort((a, b) => b - a).slice(0, 3);
  const leistung = besten.reduce((s, x) => s + x, 0) / besten.length;
  return (0.5 * leistung + 0.5 * standardtreue(aussehenVon(d, woche, ph), 'offen')) / 100;
}

/** Marktwert ohne Sättigung und Händleraufschlag. */
export function marktwert(d: Drache, woche: number, ph: Phaenotyp = phaenotypVon(d)): number {
  const art = hauptart(d.artanteile) ?? 'mischling';
  const grund = MARKT.grundwert[art] ?? MARKT.grundwert.mischling!;
  const phase: Lebensphase = lebensphase(d, woche, ph);
  const titel = 1 + Math.min(MARKT.maxTitelBonus, MARKT.jeTitel * d.titel.length);
  const krank = ph.erkrankungen.length > 0 ? MARKT.krankFaktor : 1;
  return grund * (0.5 + qualitaet(d, woche, ph)) * MARKT.phase[phase] * (1 + ph.potenzial.seltenheit / 100) * titel * krank;
}

function saettigungsSchluessel(d: Drache): string {
  return hauptart(d.artanteile) ?? 'mischling';
}

/** Erlös beim Verkauf an den Händler (mit Marktsättigung). */
export function verkaufspreis(stand: Spielstand, drachenId: string): number {
  const d = eigenerDrache(stand, drachenId);
  const saettigung = stand.markt.saettigung[saettigungsSchluessel(d)] ?? 0;
  return Math.round(marktwert(d, stand.woche) * (1 - saettigung));
}

/** Wahre Zertifikate eines Tieres, aus denen ein Züchter auswählt. */
export function moeglicheZertifikate(d: Drache): Zertifikat[] {
  const ph = phaenotypVon(d);
  const ergebnis: Zertifikat[] = [];
  for (const k of ERBKRANKHEITEN) {
    if (!ph.traeger.includes(k.id) && !ph.erkrankungen.some((e) => e.id === k.id)) ergebnis.push({ typ: 'frei', krankheit: k.id });
  }
  for (const locus of ZERTIFIKAT_LOCI) {
    const g = genotyp(d.genom, locus);
    if (g.length === 2 && g[0] === g[1]) ergebnis.push({ typ: 'reinerbig', locus, allel: g[0]! });
  }
  return ergebnis;
}

/** Erzeugt ein neues Händlerangebot (Wildfänge und Züchtertiere mit Zertifikaten). */
export function frischesAngebot(stand: Spielstand, zufall: Zufall): Spielstand {
  const { jahreszeit } = kalender(stand.woche);
  const anzahl = MARKT.angebotGroesse[jahreszeit] ?? 3;
  let s = stand;
  const angebot: Angebot[] = [];
  for (let i = 0; i < anzahl; i++) {
    const id = `D${s.naechsteNummer}`;
    s = { ...s, naechsteNummer: s.naechsteNummer + 1 };
    const art = zufall.auswahl(SLICE_ARTEN);
    const wildfang = zufall.chance(0.4);
    const alter = wildfang ? 14 + zufall.ganzzahl(0, 60) : zufall.chance(0.5) ? 7 + zufall.ganzzahl(0, 4) : 14 + zufall.ganzzahl(0, 30);
    let d = erzeugeWildDrache(art, zufall, {
      id, name: zufallsname(zufall), woche: s.woche, alter, herkunft: 'markt',
      bindung: wildfang ? 10 : 30, trainiert: wildfang ? 0.05 : 0.15,
    });
    let zertifikate: Zertifikat[] = [];
    if (!wildfang) {
      const moeglich = moeglicheZertifikate(d);
      const n = Math.min(moeglich.length, zufall.ganzzahl(1, 2));
      for (let k = 0; k < n; k++) {
        const z = zufall.auswahl(moeglich.filter((x) => !zertifikate.includes(x)));
        zertifikate = [...zertifikate, z];
      }
      d = { ...d, zertifikate };
    }
    const preis = Math.round(marktwert(d, s.woche) * MARKT.aufschlag * (wildfang ? MARKT.wildfangRabatt : 1) * (1 + MARKT.jeZertifikat * zertifikate.length));
    angebot.push({ id, drache: d, preis, quelle: wildfang ? 'wildfang' : 'zuechter' });
  }
  return { ...s, markt: { ...s.markt, angebot, aufgefrischt: s.woche } };
}

/** Was man vor dem Kauf sieht: Aussehen, grobe Art, Geschlecht, Alter, Zertifikate, Preis. */
export interface Angebotsinfo {
  readonly id: string;
  readonly name: string;
  readonly art: string;
  readonly geschlecht: Drache['geschlecht'];
  readonly alterWochen: number;
  readonly lebensphase: Lebensphase;
  readonly aussehen: Aussehen;
  readonly zertifikate: readonly Zertifikat[];
  readonly preis: number;
  readonly quelle: Angebot['quelle'];
}

export function angebotsInfo(stand: Spielstand, angebotId: string): Angebotsinfo {
  const a = stand.markt.angebot.find((x) => x.id === angebotId);
  if (!a) throw new Spielfehler('unbekanntesAngebot', `Angebot ${angebotId} gibt es nicht (mehr).`);
  const d = a.drache;
  return {
    id: a.id, name: d.name, art: artBezeichnung(d.artanteile), geschlecht: d.geschlecht,
    alterWochen: stand.woche - d.geschluepft, lebensphase: lebensphase(d, stand.woche),
    aussehen: aussehenVon(d, stand.woche), zertifikate: d.zertifikate, preis: a.preis, quelle: a.quelle,
  };
}

/**
 * Prüft einen Kauf; liefert den Grund, warum er nicht geht, oder `null`.
 * (Abfrage für Knöpfe, entspricht den Prüfungen in `kaufeDrache`.)
 */
export function pruefeKauf(stand: Spielstand, angebotId: string): string | null {
  const a = stand.markt.angebot.find((x) => x.id === angebotId);
  if (!a) return 'Dieses Angebot gibt es nicht mehr.';
  if (stand.gestuet.geld < a.preis) return `Es fehlen ${Math.ceil(a.preis - stand.gestuet.geld)} Gold.`;
  if (belegteStallplaetze(stand) >= stand.gestuet.stallplaetze) return 'Kein freier Stallplatz.';
  return null;
}

/** Kauft ein Tier vom Händler. Braucht Geld und einen freien Stallplatz. */
export function kaufeDrache(stand: Spielstand, angebotId: string): Spielstand {
  const a = stand.markt.angebot.find((x) => x.id === angebotId);
  if (!a) throw new Spielfehler('unbekanntesAngebot', `Angebot ${angebotId} gibt es nicht (mehr).`);
  if (stand.gestuet.geld < a.preis) throw new Spielfehler('zuWenigGeld', `Für ${a.drache.name} fehlen ${a.preis - stand.gestuet.geld} Gold.`);
  if (belegteStallplaetze(stand) >= stand.gestuet.stallplaetze) throw new Spielfehler('stallVoll', 'Kein freier Stallplatz.');
  const s: Spielstand = {
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld - a.preis },
    markt: { ...stand.markt, angebot: stand.markt.angebot.filter((x) => x.id !== angebotId) },
    stammbaum: trageEin(stand.stammbaum, a.drache.id),
  };
  return mitDrache(s, a.drache);
}

/** Verkauft ein eigenes Tier. Marktsättigung drückt den Preis; Mittelmaß kostet Ruf, Qualität bringt Ruf. */
export function verkaufeDrache(stand: Spielstand, drachenId: string): { stand: Spielstand; erloes: number; rufAenderung: number } {
  const d = eigenerDrache(stand, drachenId);
  if (stand.wettbewerb.offeneStarts.some((x) => x.drachenId === drachenId)) {
    throw new Spielfehler('imWettbewerb', `${d.name} ist für einen Wettbewerb genannt.`);
  }
  const erloes = verkaufspreis(stand, drachenId);
  const q = qualitaet(d, stand.woche);
  const rufAenderung = q < MARKT.qualitaetSchlecht ? -1 : q > MARKT.qualitaetGut ? 1 : 0;
  const schluessel = saettigungsSchluessel(d);
  const saettigung = Math.min(MARKT.saettigungMax, (stand.markt.saettigung[schluessel] ?? 0) + MARKT.saettigungJeVerkauf);
  const s: Spielstand = {
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld + erloes, ruf: Math.min(100, Math.max(0, stand.gestuet.ruf + rufAenderung)) },
    markt: { ...stand.markt, saettigung: { ...stand.markt.saettigung, [schluessel]: saettigung } },
  };
  return { stand: mitDrache(s, { ...d, status: 'verkauft' }), erloes, rufAenderung };
}

/** Wöchentliche Markt-Erholung und Auffrischung des Angebots. */
export function marktWoche(stand: Spielstand): { stand: Spielstand; aufgefrischt: boolean } {
  const saettigung = Object.fromEntries(
    Object.entries(stand.markt.saettigung).map(([k, x]) => [k, Math.max(0, Math.round((x - MARKT.saettigungErholung) * 1000) / 1000)]),
  );
  let s: Spielstand = { ...stand, markt: { ...stand.markt, saettigung } };
  if (s.woche - s.markt.aufgefrischt < MARKT.auffrischenAlleWochen) return { stand: s, aufgefrischt: false };
  const strom = zufallsstrom(s);
  s = frischesAngebot(strom.stand, strom.zufall);
  return { stand: s, aufgefrischt: true };
}
