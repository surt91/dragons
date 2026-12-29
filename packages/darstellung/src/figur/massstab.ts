/**
 * Vorrat fertiger Zwischenbilder je Maßstab (Hautstücke, Teilschatten): Sie lohnen nur, wenn das nächste Bild sie
 * wiederfindet. Der Maßstab kommt aus der Abbildung der Figur und ist selten genau derselbe: Neigung im Flug bringt
 * Rundung, eine Pose wächst oder schrumpft langsam, und zwei Starter verschiedener Tiefe teilen sich eine Figur.
 */

/** Verhältnis benachbarter Stufen. */
const STUFE = 1.05;
/** So viele Stufen bleiben je Schlüssel: genug für die Tiefenbahnen des Feldrennens. */
const STUFEN_JE_SCHLUESSEL = 4;

/** Maßstab auf feste Stufen gerundet (höchstens 2,5 % daneben): hängt nur vom Maßstab ab, nicht von früheren Bildern. */
export function massstabStufe(sk: number): number {
  return STUFE ** Math.round(Math.log(sk) / Math.log(STUFE));
}

/** Je Schlüssel die zuletzt angelegten Stufen; ältere fallen heraus. */
export class Massstabsvorrat<K extends object, W> {
  private readonly je = new WeakMap<K, { stufe: number; wert: W }[]>();

  /** Wert zur Stufe von `sk`; `neu` legt ihn für die gerundete Stufe an. `passt` verwirft Werte zu anderen Einstellungen. */
  hole(schluessel: K, sk: number, neu: (stufe: number) => W, passt: (wert: W) => boolean = () => true): W {
    const stufe = massstabStufe(sk), vorrat = this.je.get(schluessel) ?? [];
    const alt = vorrat.find((e) => e.stufe === stufe && passt(e.wert));
    if (alt) return alt.wert;
    const wert = neu(stufe);
    this.je.set(schluessel, [{ stufe, wert }, ...vorrat].slice(0, STUFEN_JE_SCHLUESSEL));
    return wert;
  }
}
