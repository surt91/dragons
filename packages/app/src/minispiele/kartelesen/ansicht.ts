/**
 * „Karte lesen“ – was der Spieler über ein Feld liest und hört (rein, ohne DOM). Die Regeln stehen im Kern
 * (`kartelesen`); hier stehen nur Namen und Beschreibungen für Bildschirm und Bildschirmleser.
 *
 * Felder heißen wie auf alten Karten: Spalten A, B, C … von Westen nach Osten, Zeilen 1, 2, 3 … von Norden nach Süden.
 */
import { GELAENDE, type GelaendeId, LANDMARKEN, type LandmarkeId, kartelesen } from '@drachen/kern';

type Lage = kartelesen.Lage;

/** Zustand eines Felds für die Anzeige; die Reihenfolge ist auch die der Beschreibung. */
export interface FeldAnsicht {
  readonly lage: Lage;
  readonly name: string;
  readonly gelaende: GelaendeId;
  readonly landmarke: LandmarkeId | null;
  /** Von der Spürnase des Drachen gestrichen (nicht grabbar). */
  readonly ausgeschlossen: boolean;
  /** Vom Spieler für sich durchgestrichen (nur eine Notiz). */
  readonly notiert: boolean;
  readonly zeiger: boolean;
  readonly gegraben: boolean;
}

const gleich = (a: Lage, b: Lage): boolean => a.spalte === b.spalte && a.zeile === b.zeile;

/** Name eines Felds, z. B. „B3“. */
export function feldName(lage: Lage): string {
  return `${String.fromCharCode(65 + lage.spalte)}${lage.zeile + 1}`;
}

/** Spaltenbuchstaben der Karte (A …). */
export function spaltenNamen(breite: number): string[] {
  return Array.from({ length: breite }, (_, spalte) => feldName({ spalte, zeile: 0 }).slice(0, 1));
}

/** Alle Felder zeilenweise mit ihrem Zustand. */
export function felder(a: kartelesen.KartenAufgabe, g: kartelesen.Grabung): FeldAnsicht[][] {
  return Array.from({ length: a.hoehe }, (_, zeile) => Array.from({ length: a.breite }, (__, spalte) => {
    const lage = { spalte, zeile };
    return {
      lage, name: feldName(lage), gelaende: kartelesen.gelaendeAn(a, lage), landmarke: kartelesen.landmarkeAn(a, lage)?.art ?? null,
      ausgeschlossen: a.ausgeschlossen.some((x) => gleich(x, lage)), notiert: g.notizen.some((x) => gleich(x, lage)),
      zeiger: gleich(g.zeiger, lage), gegraben: g.gegraben !== null && gleich(g.gegraben, lage),
    };
  }));
}

/** Was der Bildschirmleser zu einem Feld sagt: „B3, Sand, Wrack, von dir durchgestrichen“. */
export function feldBeschreibung(f: FeldAnsicht): string {
  return [
    f.name, GELAENDE[f.gelaende].name, f.landmarke ? LANDMARKEN[f.landmarke].name : null,
    f.ausgeschlossen ? 'die Spürnase wittert hier nichts' : null, f.notiert ? 'von dir durchgestrichen' : null,
    f.gegraben ? 'hier gegraben' : null,
  ].filter((x) => x !== null).join(', ');
}

/** Gelände, die auf der Karte vorkommen (für die Legende), in der Reihenfolge des Katalogs. */
export function gelaendeDerKarte(a: Pick<kartelesen.KartenAufgabe, 'gelaende'>): GelaendeId[] {
  return (Object.keys(GELAENDE) as GelaendeId[]).filter((g) => a.gelaende.includes(g));
}

/**
 * Wie ein Gelände gezeichnet wird: Farbe (Stilvariable) und Muster (Halme, Bäumchen, Schraffur, Punkte, Striche,
 * Tupfen), damit es sich auch ohne Farbe unterscheidet. Ein neues Gelände im Kern meldet hier einen Typfehler.
 */
export const GELAENDE_ANSICHT: Readonly<Record<GelaendeId, { readonly farbe: string; readonly muster: string; readonly groesse: string }>> = {
  wiese: { farbe: 'var(--gelaende-wiese)', muster: 'repeating-linear-gradient(80deg, transparent 0 9px, var(--gelaende-muster) 9px 10.5px, transparent 10.5px 22px)', groesse: '22px 11px' },
  wald: { farbe: 'var(--gelaende-wald)', muster: 'radial-gradient(circle at 50% 45%, var(--gelaende-muster) 0 4px, transparent 4.5px)', groesse: '14px 14px' },
  fels: {
    farbe: 'var(--gelaende-fels)',
    muster: 'repeating-linear-gradient(45deg, transparent 0 7px, var(--gelaende-muster) 7px 8.5px), repeating-linear-gradient(-45deg, transparent 0 7px, var(--gelaende-muster) 7px 8.5px)',
    groesse: 'auto',
  },
  sand: { farbe: 'var(--gelaende-sand)', muster: 'radial-gradient(circle, var(--gelaende-muster) 0 1.2px, transparent 1.6px)', groesse: '7px 7px' },
  heide: { farbe: 'var(--gelaende-heide)', muster: 'repeating-linear-gradient(135deg, transparent 0 6px, var(--gelaende-muster) 6px 7.5px, transparent 7.5px 12px)', groesse: '12px 12px' },
  moos: { farbe: 'var(--gelaende-moos)', muster: 'radial-gradient(ellipse 5px 3px at 50% 50%, var(--gelaende-muster) 0 2.5px, transparent 3px)', groesse: '12px 9px' },
};
