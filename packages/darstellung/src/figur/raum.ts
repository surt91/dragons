/**
 * Papierfiguren in Räumen: welche Figur, welche Bewegung und welche feste Stellung zu einer Pose der App gehört, und
 * der Weltausschnitt, den eine Bewegung braucht (damit Bodenpunkt und Anker von Bild zu Bild an derselben Stelle bleiben).
 *
 * Zuordnung (Umsetzung Papiertheater, Arbeitspaket 3):
 *
 * | Pose      | Figur | Bewegung im Raum | Standbild                                  |
 * |-----------|-------|------------------|--------------------------------------------|
 * | stehend   | Stand | stehen (Ruhe, gähnt gelegentlich) | Ruhestellung              |
 * | fressend  | Stand | fressen          | fressen beim Kauen, Kopf am Boden, Maul auf |
 * | liegend   | Stand | liegen           | liegend, Kopf erhoben, Augen offen         |
 * | schlafend | Stand | schlummern       | liegend eingerollt, Kopf am Boden          |
 * | laufend   | Stand | gehen            | gehen                                      |
 * | fliegend  | Flug  | fliegen          | fliegen                                    |
 *
 * Standbilder blinzeln und atmen nicht und haben keine Wellen (`STANDBILD_MORPHS`): Stehen und Liegen ruhen in der
 * Stellung der Pose, ohne Hals-, Schwanz- und Schlängelwellen (Entscheidung des Auftraggebers 2026-12-09). Beginnt die
 * Bewegung im Raum, blendet sie aus dem Standbild über (`raumStellung`). Die Boxtür-Pose hat keine Figur.
 */
import type { Pose } from '@drachen/kern';
import type { Rechteck } from '../geometrie/typen.ts';
import { ALLE_MORPHS, type Bewegung, FEUER_DAUER, GAEHN_ABSTAND, GAEHNEN_DAUER, type Morphs, stellung } from './bewegung.ts';
import { KAMPF_BEWEGUNG } from './kampf.ts';
import { KAMPF_BEWEGUNGEN } from './kampf-namen.ts';
import type { Figurhaltung, Gliederfigur } from './gliederung.ts';
import { figurGrenzen, type Papierfigur } from './papierfigur.ts';
import { weich } from './bewegung-hilfen.ts';
import { type Loesung, type Stellung, loese, mische } from './stellung.ts';

export interface PosenFigur {
  /** Figur, aus der der Drache geschnitten wird. */
  haltung: Figurhaltung;
  /** Bewegung, die im Raum läuft. */
  bewegung: Bewegung;
  /** Zeitpunkt (Sekunden) der festen Stellung des Standbilds in dieser Bewegung. */
  standzeit: number;
}

const POSEN: Readonly<Record<Exclude<Pose, 'boxtuer'>, PosenFigur>> = {
  stehend: { haltung: 'stehend', bewegung: 'stehen', standzeit: 0 },
  fressend: { haltung: 'stehend', bewegung: 'fressen', standzeit: 3.125 },
  liegend: { haltung: 'stehend', bewegung: 'liegen', standzeit: 0 },
  schlafend: { haltung: 'stehend', bewegung: 'schlummern', standzeit: 0 },
  laufend: { haltung: 'stehend', bewegung: 'gehen', standzeit: 0 },
  fliegend: { haltung: 'fliegend', bewegung: 'fliegen', standzeit: 0 },
};

/** Figur, Bewegung und Standbild-Zeit einer Pose; null für die Boxtür (keine Figur). */
export function posenFigur(pose: Pose): PosenFigur | null {
  return pose === 'boxtuer' ? null : POSEN[pose];
}

/** Morphs der Standbilder: Stauchen wie in der Bewegung, aber ohne Blinzeln (keine halb geschlossenen Augen), Atmen und Wellen. */
export const STANDBILD_MORPHS: Morphs = { ...ALLE_MORPHS, blinzeln: false, atmen: false, wellen: false };

/** Feste Stellung des Standbilds einer Pose. */
export function standStellung(f: Gliederfigur, p: PosenFigur): Stellung {
  return stellung(f, p.bewegung, p.standzeit, STANDBILD_MORPHS);
}

/** Sekunden, in denen die Bewegung im Raum aus dem Standbild in ihren Lauf übergeht. */
export const EINBLENDEN = 1.6;

/**
 * Sekunden, in denen die Schatten je Teil der bewegten Figur (unter Flügel, Kopf und Beinen) den Gesamtschatten des
 * Standbilds ablösen (`zeichneFigurEinblendend`).
 */
export const SCHATTEN_EINBLENDEN = 0.25;

/** Deckung der Schatten je Teil `seit` Sekunden nach dem Standbild: 0 am Anfang, stetig steigend, 1 nach `SCHATTEN_EINBLENDEN`. */
export const innenschattenDeckung = (seit: number): number => weich(seit / SCHATTEN_EINBLENDEN);

/**
 * Stellung der Bewegung einer Pose im Raum zur Zeit `t`, `seit` Sekunden nachdem sie das Standbild abgelöst hat: Sie
 * beginnt im Standbild und blendet weich in den Lauf über (bei Stehen und Liegen wachsen so die Wellen langsam an).
 */
export function raumStellung(f: Gliederfigur, p: PosenFigur, t: number, seit: number): Stellung {
  const lauf = stellung(f, p.bewegung, t);
  return seit >= EINBLENDEN ? lauf : mische(standStellung(f, p), lauf, weich(seit / EINBLENDEN));
}

/**
 * Zeiten, an denen eine Bewegung für ihre Grenzen abgetastet wird: eine Schleife (Fressen 7 s, Gehen 2,2 s …), bei
 * den ruhigen Bewegungen so lang, dass alle Schwingungen ihre Ausschläge erreichen.
 */
export function abtastZeiten(bewegung: Bewegung, schritt = 1 / 15): number[] {
  const dauer: Partial<Record<Bewegung, number>> = {
    ruhe: 16.8, stehen: GAEHN_ABSTAND, fressen: 14, gaehnen: GAEHNEN_DAUER, feuerspucken: FEUER_DAUER, liegen: 17, schlummern: 17, gehen: 2.2, fluegel: 2.4, fliegen: 4.4, gleiten: 4.4,
    ...Object.fromEntries(KAMPF_BEWEGUNGEN.map((b) => [b, KAMPF_BEWEGUNG[b].schleife])),
  };
  const bis = dauer[bewegung] ?? 12;
  const zeiten: number[] = [];
  for (let t = 0; t < bis; t += schritt) zeiten.push(t);
  return zeiten;
}

/**
 * Weltausschnitt, den die Figur in einer Bewegung braucht (Grenzen aller abgetasteten Bilder, dazu die Stellungen in
 * `auch`, etwa das Standbild). Wer die Figur Bild für Bild in diesen Ausschnitt zeichnet, hat einen festen Bodenpunkt.
 */
export function bewegungsGrenzen(figur: Papierfigur, bewegung: Bewegung, auch: readonly Loesung[] = []): Rechteck {
  const f = figur.glieder;
  const loesungen = abtastZeiten(bewegung).map((t) => loese(f, stellung(f, bewegung, t)));
  return figurGrenzen(figur, [...loesungen, ...auch]);
}
