/** Zuchttausch mit Rivalen (ADR 0053): Zahlen und Texte. Schwellen vorläufig, abzunehmen. */
import type { Verhaeltnisstufe } from './rivalen.ts';

export const TAUSCH = {
  /** Wie viele Eier (Geschwister) ein Züchter je Verhältnisstufe zur Wahl stellt; 0 = er tauscht noch nicht. */
  eier: { bekannt: 0, geschaetzt: 1, befreundet: 2 } satisfies Readonly<Record<Verhaeltnisstufe, number>>,
  /** Tausche des Gestüts im Spieljahr (je Züchter höchstens einer). */
  jeJahr: 2,
  /** Punkte im Verhältnis je Tausch. */
  verhaeltnis: 1,
  /** Alter des Partners in Wochen zu Beginn des Spieljahrs. */
  partnerAlter: 40,
  /** So oft wird höchstens neu gezogen, bis kein Ei eine ausgebrochene Erbkrankheit trägt. */
  versuche: 20,
} as const;

/** Gründe, warum ein Tausch nicht geht. `{zuechter}`, `{gestuet}`, `{ruf}`, `{gold}`, `{anzahl}`, `{stufe}` setzt der Kern ein. */
export const TAUSCH_GRUENDE = {
  unbekannt: 'Du kennst diesen Züchter noch nicht.',
  verhaeltnis: 'Tauscht erst, wenn euer Verhältnis „{stufe}“ ist.',
  ruf: 'Eier dieser seltenen Art gibt es erst ab Ruf {ruf}.',
  schonGetauscht: 'Ihr habt dieses Jahr schon getauscht.',
  jahresgrenze: 'Du kannst höchstens {anzahl} Mal im Jahr tauschen.',
  keinAngebot: 'Dieses Ei steht nicht zum Tausch.',
  eiFehlt: 'Dieses Ei gibt es nicht mehr.',
  imNest: 'Das Ei liegt schon im Nest.',
  fremdeZucht: 'Das Ei stammt nicht aus deiner Zucht.',
  zuWenigWert: 'Zu wenig wert: Das Ei muss mindestens {gold} Gold bringen.',
} as const;

export const TAUSCH_TEXTE = {
  /** Lebensbuch der eigenen Mutter. */
  mutter: 'Ein Ei ging im Tausch an {gestuet}.',
  /** Lebensbuch der fremden Eltern. */
  linie: 'Aus der Linie von {gestuet}.',
} as const;
