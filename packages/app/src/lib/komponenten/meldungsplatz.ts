/**
 * Platz der Meldungen: Die Zettel stehen in einer Ecke über der Bühne und sollen nichts Bedienbares verdecken – weder
 * Knöpfe im Fuß eines Fensters („Plan bestätigen“, „Starts austragen“) noch Dinge im Raum. Gewählt wird die Ecke, die
 * am wenigsten Bedienbares überdeckt, bei Gleichstand die, die weniger vom offenen Fenster verdeckt, sonst die erste in
 * `ECKEN`. Die bisherige Ecke bleibt, solange sie frei ist (die Zettel springen nicht).
 */

export type Ecke = 'unten-rechts' | 'oben-rechts' | 'oben-links' | 'unten-links';

/** Reihenfolge der Vorliebe: unten rechts über der Leiste wie bisher, dann die übrigen Ecken */
export const ECKEN: readonly Ecke[] = ['unten-rechts', 'oben-rechts', 'oben-links', 'unten-links'];

/** Ecke, in der die Zettel zuerst stehen */
export const ERSTE_ECKE: Ecke = 'unten-rechts';

export interface Kasten {
  readonly links: number;
  readonly oben: number;
  readonly rechts: number;
  readonly unten: number;
}

export interface Lage {
  /** Breite und Höhe der Sicht */
  readonly breite: number;
  readonly hoehe: number;
  /** Abstand der Zettel vom Rand der Sicht und, unten, vom Rand über der Leiste */
  readonly rand: number;
  readonly randUnten: number;
  /** Größe des Zettelstapels */
  readonly w: number;
  readonly h: number;
}

/** Wo der Stapel in einer Ecke läge */
export function eckKasten(ecke: Ecke, l: Lage): Kasten {
  const oben = ecke.startsWith('oben') ? l.rand : l.hoehe - l.randUnten - l.h;
  const links = ecke.endsWith('links') ? l.rand : l.breite - l.rand - l.w;
  return { links, oben, rechts: links + l.w, unten: oben + l.h };
}

function ueberlapp(a: Kasten, b: Kasten): number {
  const w = Math.min(a.rechts, b.rechts) - Math.max(a.links, b.links);
  const h = Math.min(a.unten, b.unten) - Math.max(a.oben, b.oben);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Wählt die Ecke: `bedienbar` sind die Kästen alles Anklickbaren in der obersten Ebene (im offenen Fenster bzw. im
 * Raum und in der Leiste), `fenster` die offenen Fenster.
 */
export function waehleEcke(l: Lage, bedienbar: readonly Kasten[], fenster: readonly Kasten[], bisher: Ecke): Ecke {
  const kosten = (e: Ecke): [number, number] => {
    const k = eckKasten(e, l);
    return [bedienbar.reduce((s, b) => s + ueberlapp(k, b), 0), fenster.reduce((s, f) => s + ueberlapp(k, f), 0)];
  };
  const [bisherBedienbar] = kosten(bisher);
  if (bisherBedienbar === 0) return bisher;
  let beste = bisher;
  let besteKosten = kosten(bisher);
  for (const e of ECKEN) {
    const k = kosten(e);
    if (k[0] < besteKosten[0] || (k[0] === besteKosten[0] && k[1] < besteKosten[1])) {
      beste = e;
      besteKosten = k;
    }
  }
  return beste;
}
