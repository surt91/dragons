/**
 * Titel eines Drachen (ADR 0038): gespeichert wird die Bedeutung (`DrachenTitel`), der Text entsteht beim Anzeigen
 * (Kern-Regel 8). Titel stehen ohne Jahr (Spieltest 2, Nr. 20): Wann einer errungen wurde, steht im Lebensbuch.
 */
import { ARTIKEL, DISZIPLIN, DISZIPLIN_NAMEN, LIGEN } from './daten/wettbewerb.ts';
import { grundname } from './festtage.ts';
import type { Disziplin, Drache, DrachenTitel, Liga } from './typen.ts';

/** „im Rennen“, „in der Schau“: die Disziplin im Dativ mit Artikel. */
export function inDerDisziplin(disziplin: Disziplin): string {
  return `${ARTIKEL[DISZIPLIN[disziplin].genus].imDativ} ${DISZIPLIN_NAMEN[disziplin]}`;
}

/** Championtitel einer Disziplin, z. B. „Champion Schau“. */
export function championName(disziplin: Disziplin): string {
  return `Champion ${DISZIPLIN_NAMEN[disziplin]}`;
}

/** Meistertitel einer Liga und Disziplin, z. B. „Dorfmeister im Rennen“, „Regionalmeister in der Schau“. */
export function meistertitel(liga: Liga, disziplin: Disziplin): string {
  return `${LIGEN[liga].meister} ${inDerDisziplin(disziplin)}`;
}

/** Text eines Titels, z. B. „Sieger Erntefest: Dorfschau“, „Dorfmeister im Rennen“, „Champion Schau“. */
export function titelName(t: DrachenTitel): string {
  switch (t.art) {
    case 'sieger': return `Sieger ${grundname(t)}`;
    case 'meister': return meistertitel(t.liga, t.disziplin);
    case 'champion': return championName(t.disziplin);
    default: return t satisfies never;
  }
}

/** Ob ein Titel den Porträtrahmen golden macht (Meister und Champion; ein Sieg allein nicht). */
export function goldenerTitel(t: DrachenTitel): boolean {
  switch (t.art) {
    case 'sieger': return false;
    case 'meister':
    case 'champion': return true;
    default: return t satisfies never;
  }
}

/** Ob zwei Titel derselbe sind. */
export function gleicherTitel(a: DrachenTitel, b: DrachenTitel): boolean {
  switch (a.art) {
    case 'sieger': return b.art === 'sieger' && a.festtag === b.festtag && a.liga === b.liga && a.disziplin === b.disziplin && a.rennklasse === b.rennklasse;
    case 'meister': return b.art === 'meister' && a.liga === b.liga && a.disziplin === b.disziplin;
    case 'champion': return b.art === 'champion' && a.disziplin === b.disziplin;
    default: return a satisfies never;
  }
}

/** Ob der Drache den Titel schon trägt. */
export function hatTitel(d: Pick<Drache, 'titel'>, t: DrachenTitel): boolean {
  return d.titel.some((x) => gleicherTitel(x, t));
}

/** Trägt einen Titel ein, den der Drache noch nicht trägt (ein zweiter Sieg ändert nichts). */
export function mitTitel(d: Drache, t: DrachenTitel): Drache {
  return hatTitel(d, t) ? d : { ...d, titel: [...d.titel, t] };
}
