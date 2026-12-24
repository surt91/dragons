/**
 * Gestütschronik (ADR 0052): Stellgrößen, Gewichte und Texte der Momente. Alle Zahlen und Texte sind vorläufig und vom
 * Auftraggeber abzunehmen.
 */
import type { HortQuelle, LebensbuchArt } from '../typen.ts';

/**
 * - `jahreMax`: so viele Jahre bleiben festgehalten (`Spielstand.chronik`), die jüngsten.
 * - `momente`: so viele Momente stehen höchstens auf einer Seite (dazu das Bild des Jahres).
 * - `geburten`, `abschiede`, `siege`: so viele stehen höchstens einzeln da; der Rest wird nur gezählt.
 * - `zettelWochen`: so lange hängt am Jahresanfang der Zettel an der Pinnwand.
 */
export const CHRONIK = { jahreMax: 100, momente: 3, geburten: 4, abschiede: 4, siege: 3, zettelWochen: 4 } as const;

export const CHRONIK_MOMENT_ARTEN = ['gruendung', 'farbschlag', 'seelenband', 'expedition', 'beiname', 'fundstueck', 'verbunden', 'ausflug'] as const;
export type ChronikMomentArt = (typeof CHRONIK_MOMENT_ARTEN)[number];

/**
 * Gewicht (größer = wichtiger) und Überschrift je Art. `text` füllt `fuelleText`; `null`: Es steht der Eintrag aus dem
 * Lebensbuch da.
 */
export const CHRONIK_MOMENT = {
  gruendung: { gewicht: 100, name: 'Die Gründung', text: 'Mit dem ersten Frühling beginnt die Geschichte von {gestuet}.' },
  farbschlag: { gewicht: 90, name: 'Neuer Farbschlag', text: 'Der Verband erkennt den Farbschlag „{farbschlag}“ an.' },
  seelenband: { gewicht: 80, name: 'Seelenband', text: 'Ihr seid jetzt ein Herz und eine Seele.' },
  expedition: { gewicht: 70, name: 'Expedition', text: null },
  beiname: { gewicht: 60, name: 'Beiname', text: null },
  fundstueck: { gewicht: 50, name: 'Besonderer Fund', text: null },
  verbunden: { gewicht: 40, name: 'Verbunden', text: 'Vertraut dir jetzt ganz.' },
  ausflug: { gewicht: 10, name: 'Zum ersten Mal', text: null },
} as const satisfies Readonly<Record<ChronikMomentArt, { readonly gewicht: number; readonly name: string; readonly text: string | null }>>;

/**
 * Welche Einträge im Lebensbuch selbst ein Moment sind. `null`: keiner, oder der Moment kommt aus einer anderen Quelle,
 * die mehr weiß (Bindung, Ausflug, Expedition) bzw. steht an anderer Stelle der Seite (Geburten, Siege, Abschiede).
 */
export const CHRONIK_LEBENSBUCH = {
  beiname: 'beiname', fundstueck: 'fundstueck',
  bindung: null, ausflug: null, expedition: null, besuch: null,
  schlupf: null, sieg: null, titel: null, abschied: null, abgabe: null,
  ankunft: null, namensgebung: null, phasenwechsel: null, zuchtreif: null, eigenheit: null, vorliebe: null, ersterStart: null,
  nachkommen: null, ruhestand: null, kinderstube: null, zuchtbuch: null, erfolg: null, technik: null, werkbank: null, blessur: null,
  laufbahn: null,
} as const satisfies Readonly<Record<LebensbuchArt, ChronikMomentArt | null>>;

/** Nur die besonderen Fundstücke des Gestüts sind ein Moment; Andenken und Glücksbringer gibt es oft. */
export const CHRONIK_FUND = { fundstueck: true, andenken: false, gluecksbringer: false } as const satisfies Readonly<Record<HortQuelle['art'], boolean>>;
