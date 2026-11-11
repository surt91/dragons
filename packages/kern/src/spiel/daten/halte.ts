/**
 * Halte für „Weiter“ (ADR 0013): Reihenfolge, Schwellen und Texte. Startwerte fürs Balancing.
 * Platzhalter in den Texten: `{name}`, `{festtag}`, `{jahreszeit}`, `{jahr}`, `{geld}`, `{tage}`, `{stufe}`.
 */
import type { HaltArt } from '../typen.ts';

export const HALTE = {
  /** Reihenfolge, wenn mehrere Anlässe zugleich halten (kleiner = zuerst gezeigt). */
  rang: {
    abschied: 0, bindungsmoment: 1, warnung: 2, schlupf: 3, kinderstube: 4, erwachsen: 5, gelege: 6, namenGeben: 7, brief: 8,
    verpaarung: 9, phasenwechsel: 10, zuchtreif: 11, farbschlag: 12, festtag: 13, jahreszeit: 14,
  } as Readonly<Record<HaltArt, number>>,
  /** Warnung „Geld“: wenn die Truhe weniger als so viele Wochen der laufenden Kosten deckt (einmal je Jahreszeit). */
  geldWochen: 3,
  /** Gesehene Anlässe, die nicht mehr bestehen, vergisst das Spiel nach so vielen Wochen. */
  gedaechtnisWochen: 24,
  /** „Weiter“ läuft höchstens so viele Wochen am Stück (Sicherheitsgrenze; spätestens die Jahreszeit hält). */
  maxWochen: 24,
} as const;

export const HALT_TEXTE = {
  festtag: 'Festtag – {festtag}: Schau und Rennen in allen drei Ligen. Wen nennst du, wen führst du selbst?',
  meisterschaft: 'Festtag – die Meisterschaft: Schau und Rennen in allen drei Ligen, die Sieger tragen ein Jahr lang den Meistertitel.',
  jahreszeit: 'Der {jahreszeit} beginnt. Wem widmest du dich in dieser Jahreszeit? Dazu stehen {tage} besondere Tage bereit.',
  neuesJahr: 'Jahr {jahr} beginnt mit dem Frühling. Wem widmest du dich in dieser Jahreszeit? Dazu stehen {tage} besondere Tage bereit.',
  geld: 'Die Truhe wird leer: Mit {geld} Gold reicht es nur noch für wenige Wochen.',
  notunterbringung: 'Im Stall fehlen Boxen – {name} steht in der Notunterbringung.',
  phasen: {
    jungdrache: '{name} ist jetzt ein Jungdrache und verlässt das Nest.',
    halbstarker: '{name} ist jetzt halbstark: Die ersten Eigenheiten zeigen sich, und an Festtagen darf {er} starten.',
    alt: '{name} ist alt geworden. Auf der Sonnenwiese wäre ein Platz für einen verdienten Ruhestand.',
  },
  erwachsen: '{name} ist erwachsen.',
  zuchtreif: '{name} ist jetzt zuchtreif.',
  bindungsmoment: '{name} und du: {stufe}.',
  schwerpunktFrei: 'Ein Schwerpunkt ist frei geworden.',
} as const;
