/**
 * Grundbausteine: Zufallsstrom aus dem Spielstand, Kalender, Lebensphasen und abgeleitete
 * Drachenwerte (Ausprägung, Aussehen mit Aufzucht-Einflüssen).
 */
import type { Aussehen } from '../aussehen.ts';
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { type Phaenotyp, ausdruecken } from '../genetik/phaenotyp.ts';
import type { Artanteile } from '../kreuzbarkeit.ts';
import { type Zufall, erzeugeZufall } from '../zufall.ts';
import { AUFZUCHT, LEBENSPHASEN } from './daten/aufzucht.ts';
import { NAMEN_HINTEN, NAMEN_VORNE } from './daten/namen.ts';
import {
  type Drache, type Jahreszeit, LEISTUNGSATTRIBUTE, type Lebensphase, type Leistungsattribut, type Plan,
  type Spielstand, Spielfehler,
} from './typen.ts';

// ---------------------------------------------------------------- Zufall

function fmix32(x: number): number {
  let h = x >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function textHash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h >>> 0;
}

/**
 * Zieht einen frischen Zufallsstrom aus dem Spielstand und zählt den Zustand weiter.
 * Jede zufällige Aktion verbraucht genau einen Strom – so bleibt der Spielstand serialisierbar.
 */
export function zufallsstrom(stand: Spielstand): { zufall: Zufall; stand: Spielstand } {
  const { seed, zaehler } = stand.zufall;
  const zufall = erzeugeZufall(fmix32((seed ^ Math.imul(zaehler + 1, 0x9e3779b9)) >>> 0));
  return { zufall, stand: { ...stand, zufall: { seed, zaehler: zaehler + 1 } } };
}

/** Fester Zufallsstrom zu einem Schlüssel (z. B. NPC-Feld einer Veranstaltung), unabhängig vom Zähler. */
export function festerZufall(seed: number, schluessel: string): Zufall {
  return erzeugeZufall(fmix32((seed ^ textHash(schluessel)) >>> 0));
}

/** Stabile Pseudozufallszahl in [0, 1) zu einem Schlüssel (z. B. Lage einer Wissenschaftler-Spanne). */
export function festerWert(seed: number, schluessel: string): number {
  return fmix32((seed ^ textHash(schluessel)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- Kalender

export const WOCHEN_JE_JAHR = 24;
const JAHRESZEITEN: readonly Jahreszeit[] = ['fruehling', 'sommer', 'herbst', 'winter'];
export const JAHRESZEIT_NAMEN: Readonly<Record<Jahreszeit, string>> = {
  fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter',
};

export interface Kalenderdatum {
  readonly jahr: number;
  /** 1–24 */
  readonly wocheImJahr: number;
  readonly jahreszeit: Jahreszeit;
}

export function kalender(woche: number): Kalenderdatum {
  const wocheImJahr = (((woche % WOCHEN_JE_JAHR) + WOCHEN_JE_JAHR) % WOCHEN_JE_JAHR) + 1;
  return {
    jahr: Math.floor(woche / WOCHEN_JE_JAHR) + 1,
    wocheImJahr,
    jahreszeit: JAHRESZEITEN[Math.floor((wocheImJahr - 1) / 6)]!,
  };
}

/** Absolute Woche aus Jahr und Woche im Jahr. */
export function absoluteWoche(jahr: number, wocheImJahr: number): number {
  return (jahr - 1) * WOCHEN_JE_JAHR + (wocheImJahr - 1);
}

// ---------------------------------------------------------------- Drachen

export function phaenotypVon(drache: Pick<Drache, 'genom' | 'musterSeed'>): Phaenotyp {
  return ausdruecken(drache.genom, { musterSeed: drache.musterSeed });
}

export function alterInWochen(drache: Drache, woche: number): number {
  return woche - drache.geschluepft;
}

export function altAbWochen(lebensdauer: number): number {
  return Math.round(WOCHEN_JE_JAHR * (AUFZUCHT.altBasisJahre + (AUFZUCHT.altJahreJeLebensdauer * lebensdauer) / 100));
}

export function lebensphase(drache: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(drache)): Lebensphase {
  const alter = alterInWochen(drache, woche);
  if (alter >= altAbWochen(phaenotyp.potenzial.lebensdauer)) return 'alt';
  let phase: Lebensphase = 'schluepfling';
  for (const p of LEBENSPHASEN) if (alter >= p.abWoche) phase = p.phase;
  return phase;
}

export function istZuchtreif(phase: Lebensphase): boolean {
  return phase === 'adult' || phase === 'alt';
}

/** Ausprägung der Leistungsattribute (0–100): Potenzial · Entwicklung, bei Stärke und Masse · Endgröße. */
export function auspraegung(drache: Drache, phaenotyp: Phaenotyp = phaenotypVon(drache)): Record<Leistungsattribut, number> {
  const ergebnis = {} as Record<Leistungsattribut, number>;
  for (const a of LEISTUNGSATTRIBUTE) {
    const groesse = a === 'staerke' || a === 'masse' ? drache.endgroesse : 1;
    ergebnis[a] = Math.round(phaenotyp.potenzial[a] * drache.entwicklung[a] * groesse);
  }
  return ergebnis;
}

/** Symmetrie-Ausprägung: genetisch, gemindert durch Mangel im Wachstumsfenster. */
export function symmetrieAuspraegung(drache: Drache, phaenotyp: Phaenotyp = phaenotypVon(drache)): number {
  return Math.max(0, Math.round(phaenotyp.potenzial.symmetrie - 40 * (1 - drache.endgroesse)));
}

export function glanzAuspraegung(drache: Drache, phaenotyp: Phaenotyp = phaenotypVon(drache)): number {
  return Math.round(phaenotyp.potenzial.glanz * drache.glanz);
}

/**
 * Aussehen mit Aufzucht-Einflüssen: Jungtiere sind kleiner, Mangel im Wachstumsfenster
 * verringert die Endgröße, Futter-Pigmente heben die Farbintensität leicht.
 */
export function aussehenVon(drache: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(drache)): Aussehen {
  const a = phaenotyp.aussehen;
  const reife = Math.min(1, Math.max(0, alterInWochen(drache, woche)) / AUFZUCHT.reifeWochen);
  const s = (0.35 + 0.65 * reife) * drache.endgroesse;
  const laenge = (x: number) => Math.round(x * s * 10) / 10;
  const satt = (c: Aussehen['farbe']) => ({ ...c, s: Math.min(1, Math.round((c.s + 0.08 * drache.pigmentierung) * 1000) / 1000) });
  return {
    ...a,
    rumpfLaenge: laenge(a.rumpfLaenge), rumpfDicke: laenge(a.rumpfDicke), beinHoehe: laenge(a.beinHoehe),
    halsLaenge: laenge(a.halsLaenge), halsDicke: laenge(a.halsDicke), kopfLaenge: laenge(a.kopfLaenge),
    kopfHoehe: laenge(a.kopfHoehe), schwanzLaenge: laenge(a.schwanzLaenge), schwanzDicke: laenge(a.schwanzDicke),
    hornLaenge: laenge(a.hornLaenge * reife), hornBreite: laenge(a.hornBreite), rueckenGroesse: laenge(a.rueckenGroesse),
    spitzenGroesse: laenge(a.spitzenGroesse),
    farbe: satt(a.farbe), haut: satt(a.haut),
    muster: { ...a.muster, farbe: satt(a.muster.farbe) },
  };
}

/** Art, wenn ein Anteil ≥ 75 % ist, sonst `null` (Mischling). */
export function hauptart(anteile: Artanteile): ArtId | null {
  for (const [art, x] of Object.entries(anteile)) if ((x ?? 0) >= 0.75 && art in ARTEN) return art as ArtId;
  return null;
}

/** Grobe Art bzw. Mischlingsgrad, wie ihn jeder sieht. */
export function artBezeichnung(anteile: Artanteile): string {
  const art = hauptart(anteile);
  if (art) return ARTEN[art].name;
  const teile = Object.entries(anteile)
    .filter(([, x]) => (x ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([id]) => ARTEN[id as ArtId]?.name ?? id);
  return `Mischling (${teile.join(' × ')})`;
}

export function zufallsname(zufall: Zufall): string {
  return zufall.auswahl(NAMEN_VORNE) + zufall.auswahl(NAMEN_HINTEN);
}

export function drache(stand: Spielstand, id: string): Drache {
  const d = stand.drachen[id];
  if (!d) throw new Spielfehler('unbekannterDrache', `Drache ${id} ist unbekannt.`);
  return d;
}

/** Drache im eigenen Stall (nicht verkauft). */
export function eigenerDrache(stand: Spielstand, id: string): Drache {
  const d = drache(stand, id);
  if (d.status !== 'stall') throw new Spielfehler('nichtImStall', `${d.name} gehört nicht mehr zum Gestüt.`);
  return d;
}

export function stallDrachen(stand: Spielstand): Drache[] {
  return Object.values(stand.drachen).filter((d) => d.status === 'stall');
}

/** Belegte Stallplätze: alle eigenen Drachen außer Schlüpflingen (die bleiben in der Brutkammer). */
export function belegteStallplaetze(stand: Spielstand): number {
  return stallDrachen(stand).filter((d) => lebensphase(d, stand.woche) !== 'schluepfling').length;
}

export function planVon(stand: Spielstand, d: Drache, phase: Lebensphase): Plan {
  const id = d.planId ?? stand.standardPlaene[phase];
  const plan = stand.plaene[id];
  if (!plan) throw new Spielfehler('unbekannterPlan', `Plan ${id} ist unbekannt.`);
  return plan;
}

export function neueId(stand: Spielstand, praefix: string): { id: string; stand: Spielstand } {
  return { id: `${praefix}${stand.naechsteNummer}`, stand: { ...stand, naechsteNummer: stand.naechsteNummer + 1 } };
}

export function mitDrache(stand: Spielstand, d: Drache): Spielstand {
  return { ...stand, drachen: { ...stand.drachen, [d.id]: d } };
}

/** Entwicklung, die ein Tier allein durch Wachstum in diesem Alter erreicht. */
export function reifeZiel(alter: number): number {
  const t = Math.min(1, Math.max(0, alter) / AUFZUCHT.reifeWochen);
  return AUFZUCHT.entwicklungBeimSchlupf + (AUFZUCHT.reifeOhneTraining - AUFZUCHT.entwicklungBeimSchlupf) * t;
}

export function gleicheEntwicklung(wert: number): Record<Leistungsattribut, number> {
  return Object.fromEntries(LEISTUNGSATTRIBUTE.map((a) => [a, wert])) as Record<Leistungsattribut, number>;
}
