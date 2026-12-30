/**
 * Wertung der Schau: Schauwert und seine Teile, der Leistungskorridor mit den Richterpunkten und die Gegner der
 * Schaumeisterschaft. Die Schau wertet als einzige Disziplin über den Korridor (ADR 0002), nicht direkt.
 */
import type { ArtId } from '../../daten/referenz-aussehen.ts';
import type { Phaenotyp } from '../../genetik/phaenotyp.ts';
import type { Zufall } from '../../zufall.ts';
import { type SpielArt, VERBREITETE_ARTEN } from '../daten/arten.ts';
import type { Schauformat } from '../daten/minispiele.ts';
import { ERGEBNIS_RAUSCHEN, KORRIDOR, NPC_SCHAU_HALTUNG, RIVALE_SCHWERPUNKT, SCHAU } from '../daten/wettbewerb.ts';
import { bindungsstufeDef } from '../drachenleben.ts';
import { schauformatVon } from '../festtage.ts';
import { altersfaktor, aussehenVon, glanzAuspraegung, hauptart, symmetrieAuspraegung } from '../grundlagen.ts';
import { idealPhaenotyp, standardtreue } from '../standard.ts';
import { type Drache, type Korridor, Spielfehler } from '../typen.ts';
import { rundeErgebnis } from '../wettbewerb-einheit.ts';
import { aufgabenSeed } from '../wettbewerb-leistung.ts';
import { OHNE_GAESTE, runde } from './gemeinsam.ts';
import type { Basiswert, Disziplinwertung, Faktoren, Feld, NpcErgebnis } from './schnittstelle.ts';

export interface Schauaufgabe {
  readonly disziplin: 'schau';
  readonly schauformat: Schauformat;
  /** Seed des Ablaufs (Takt, Präsentationen) und Kennung, aus der folgt, wer richtet. */
  readonly seed: number;
  readonly richterKennung: number;
  /** In der Schaumeisterschaft (C10): alle Gegner mit Vorrunden- und Endpunktzahl für Cut und Finalring. */
  readonly gegnerFeld?: readonly SchauGegner[];
}

/** Teile, aus denen sich der Schauwert und damit die Erscheinung zusammensetzt (ADR 0021). */
export const SCHAU_TEILE = ['standardtreue', 'glanz', 'symmetrie', 'seltenheit', 'gelassenheit', 'praesentation'] as const;
export type SchauTeil = (typeof SCHAU_TEILE)[number];

type SchauTeilwerte = { readonly standardtreue: number; readonly glanz: number; readonly symmetrie: number; readonly seltenheit: number; readonly gelassenheit: number };

/**
 * Beitrag jedes Teils zum Schauwert: die fünf gewichteten Teilwerte und der Präsentationsbonus auf ihre Summe.
 * Ihre Summe ist der Schauwert.
 */
export function schauBeitraege(werte: SchauTeilwerte, praesentation: number): Record<SchauTeil, number> {
  const roh = {
    standardtreue: SCHAU.standardtreue * werte.standardtreue,
    glanz: SCHAU.glanz * werte.glanz,
    symmetrie: SCHAU.symmetrie * werte.symmetrie,
    seltenheit: SCHAU.seltenheit * werte.seltenheit,
    gelassenheit: SCHAU.gelassenheit * werte.gelassenheit,
  };
  const summe = roh.standardtreue + roh.glanz + roh.symmetrie + roh.seltenheit + roh.gelassenheit;
  return { ...roh, praesentation: summe * SCHAU.praesentationBonus * praesentation };
}

/** Schauwert aus den Teilwerten (ohne Tagesform, Erfahrung und Alter): gewichtete Summe · Präsentationsbonus. */
export function schauwert(werte: SchauTeilwerte, praesentation: number): number {
  const b = schauBeitraege(werte, praesentation);
  return SCHAU_TEILE.reduce((x, t) => x + b[t], 0);
}

/**
 * Die Erscheinung einer Schau (Richterpunkte vor der ersten Runde) aufgeteilt auf ihre Teile: im Verhältnis ihrer
 * Beiträge zum Schauwert, auf Zehntel so gerundet, dass die Summe genau die Erscheinung ist (Tagesform, Erfahrung,
 * Alter und Rauschen wirken auf alle Teile gleich). Liest die Werte der Startvorbereitung (`Basiswert.werte`, die
 * Präsentation 0–100). Teile ohne Beitrag fehlen.
 */
export function schauTeilpunkte(werte: Readonly<Record<string, number>>, erscheinung: number): { readonly teil: SchauTeil; readonly punkte: number }[] {
  const w = (k: string): number => werte[k] ?? 0;
  const b = schauBeitraege({
    standardtreue: w('standardtreue'), glanz: w('glanz'), symmetrie: w('symmetrie'), seltenheit: w('seltenheit'), gelassenheit: w('gelassenheit'),
  }, w('praesentation') / 100);
  const teile = SCHAU_TEILE.filter((t) => b[t] > 0);
  const summe = teile.reduce((x, t) => x + b[t], 0);
  const zehntel = Math.round(erscheinung * 10);
  if (summe <= 0) return [{ teil: 'standardtreue', punkte: zehntel / 10 }];
  // Größter Rest: erst abrunden, die fehlenden Zehntel an die Teile mit dem größten Rest
  const genau = teile.map((t) => (zehntel * b[t]) / summe);
  const ganz = genau.map(Math.floor);
  const reihenfolge = genau.map((g, i) => [g - ganz[i]!, i] as const).sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  const fehlend = zehntel - ganz.reduce((x, y) => x + y, 0);
  for (let k = 0; k < fehlend; k++) {
    const i = reihenfolge[k % reihenfolge.length]![1];
    ganz[i] = ganz[i]! + 1;
  }
  return teile.map((teil, i) => ({ teil, punkte: ganz[i]! / 10 }));
}

const IDEALWERTE = new Map<ArtId, number>();

/**
 * Idealwert einer Art: Schau-Basiswert des Idealdrachen (Standardtreue 100, Anlagen des typischen Vertreters),
 * gehalten wie bei den Rivalen (`NPC_SCHAU_HALTUNG`), ohne Erfahrung. Die NPC-Felder sind ein Anteil davon.
 */
export function schauIdealwert(art: ArtId): number {
  const vorhanden = IDEALWERTE.get(art);
  if (vorhanden !== undefined) return vorhanden;
  const p = idealPhaenotyp(art).potenzial;
  const wert = schauwert({
    standardtreue: 100, glanz: p.glanz * NPC_SCHAU_HALTUNG.glanz, symmetrie: p.symmetrie, seltenheit: p.seltenheit, gelassenheit: p.gelassenheit,
  }, NPC_SCHAU_HALTUNG.praesentation);
  IDEALWERTE.set(art, wert);
  return wert;
}

function schauBasiswert(d: Drache, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert {
  // Reinrassige gegen ihren eigenen Artstandard, Mischlinge gegen den bestpassenden Artstandard (ADR 0037).
  const ziel = hauptart(d.artanteile) ?? 'offen';
  const werte = {
    standardtreue: standardtreue(aussehenVon(d, woche, phaenotyp), ziel),
    glanz: glanzAuspraegung(d, phaenotyp),
    symmetrie: symmetrieAuspraegung(d, phaenotyp),
    seltenheit: phaenotyp.potenzial.seltenheit,
    gelassenheit: phaenotyp.potenzial.gelassenheit,
    praesentation: Math.round(100 * d.praesentation),
  };
  // Die Schau altert (ADR 0011): Glanz und Kondition lassen nach wie die Rennleistung.
  const alter = altersfaktor(d, woche, phaenotyp);
  return {
    basiswert: runde(Math.max(1, schauwert(werte, d.praesentation) * f.tagesform * f.erfahrung * alter)),
    werte, alter, ...f,
  };
}

/**
 * Leistungskorridor der Schau. Die Bindungsstufe verschiebt die Obergrenze (Scheu −2, Verbunden +2, Seelenband +4
 * Prozentpunkte), `zusatzO` kommt aus Eigenheiten. Die Untergrenze bleibt immer B · (1 − u).
 */
export function korridor(b: number, bindung: number, zusatzO = 0): Korridor {
  return korridorMitO(b, bindungsstufeDef(bindung).korridorO + zusatzO);
}

export function korridorMitO(b: number, verschiebung: number): Korridor {
  const { u, o } = KORRIDOR.schau;
  return { min: runde(b * (1 - u)), max: runde(b * (1 + Math.max(0, o + verschiebung))) };
}

/** Lage im Korridor bei einer Leistung p (ohne Rauschen). */
export function imKorridor(k: Korridor, p: number): number {
  return k.min + Math.min(1, Math.max(0, p)) * (k.max - k.min);
}

/** Begrenzt einen Wert auf den Korridor – so bleibt die Garantie aus ADR 0002 exakt erhalten. */
function begrenzt(k: Korridor, x: number): number {
  return runde(Math.min(k.max, Math.max(k.min, x)));
}

export function ergebnisImKorridor(k: Korridor, p: number, b: number, zufall: Zufall): number {
  return schauErgebnis(k, b, zufall.gauss(), p);
}

/**
 * Ergebnis der Schau bei einer Leistung p mit einem festen Rauschen (Normalverteilung, `Startvorbereitung.rauschen`):
 * So rechnet die App vor der Auswertung die Richterpunkte jeder Runde, und sie summieren sich genau zum Ergebnis.
 */
export function schauErgebnis(k: Korridor, b: number, rauschen: number, p: number): number {
  return begrenzt(k, imKorridor(k, p) + rauschen * ERGEBNIS_RAUSCHEN * b);
}

/** Ein Gegner in der Schaumeisterschaft (C10, ADR 0043): Vorrundenstand für den Cut und Endpunktzahl für den Finalring. */
export interface SchauGegner {
  readonly name: string;
  readonly gestuet: string;
  readonly gast: boolean;
  readonly art: SpielArt;
  /** Punkte nach den zwei Vorrunden (Cut auf die Top 3). */
  readonly vorrunde: number;
  /** Endpunktzahl nach Vorrunde und Finalkür (exakt die gewertete Punktzahl der Rangliste). */
  readonly ergebnis: number;
}

function npcErgebnis({ gegner }: Feld, index: number): NpcErgebnis & { readonly korridor: Korridor } {
  const n = gegner[index]!.npc;
  const k = korridorMitO(n.b, n.bindungO);
  return {
    korridor: k, erwartet: runde(imKorridor(k, n.p)),
    ergebnis: begrenzt(k, imKorridor(k, n.p) + n.tagesform * n.b + n.rauschen * ERGEBNIS_RAUSCHEN * n.b),
  };
}

/** Alle Gegner einer Schaumeisterschaft für das Minispiel (C10, ADR 0043). */
export function meisterschaftsgegner(feld: Feld): readonly SchauGegner[] {
  return feld.gegner.map(({ zug: z }, i) => {
    const { korridor: k, ergebnis } = npcErgebnis(feld, i);
    const vorrunde = rundeErgebnis('schau', k.min + (ergebnis - k.min) * 0.5);
    return { name: z.name, gestuet: z.rivale.name, gast: z.gast, art: z.art, vorrunde, ergebnis };
  });
}

export const SCHAU_WERTUNG: Disziplinwertung<'schau'> = {
  basiswert: (d, _v, woche, phaenotyp, f) => schauBasiswert(d, woche, phaenotyp, f),
  arten: () => VERBREITETE_ARTEN,
  npcArt: (_v, rivale, zufall): SpielArt => (zufall.chance(RIVALE_SCHWERPUNKT) ? rivale.schwerpunkt : zufall.auswahl(VERBREITETE_ARTEN)),
  gaeste: () => OHNE_GAESTE,
  npcGrundwert: schauIdealwert,
  npcErgebnis,
  start: ({ seed, v, basis, o, schuetze, feld }) => {
    const schauformat = schauformatVon(v);
    return {
      korridor: korridorMitO(basis.basiswert, o),
      aufgabe: {
        disziplin: 'schau', schauformat, seed: aufgabenSeed(seed, `schau:${schuetze}`), richterKennung: aufgabenSeed(seed, `richter:${v.id}`),
        ...(schauformat === 'meisterschaft' ? { gegnerFeld: meisterschaftsgegner(feld()) } : {}),
      },
    };
  },
  direktesErgebnis: () => {
    throw new Spielfehler('falscheWertung', 'Die Schau wertet die Vorführung, keine Zeit und keine Punkte.');
  },
  leistungsbezug: () => null,
};
