/**
 * Andenken für den Hort eines Drachen (ADR 0038): kleine Funde aus Ausflügen, Abenteuern und Expeditionen. Sie gehören
 * dem Drachen und stehen in seinem Lebensbuch (`LebensbuchEintrag.hort`); die besonderen Fundstücke der Vitrine
 * (`BESONDERE_FUNDSTUECKE`) und die Glücksbringer (`GLUECKSBRINGER`) haben eigene Kataloge.
 *
 * Die IDs sind gespeicherte Form (Kern-Regel 5): nicht umbenennen.
 */

export const HORTSTUECK_IDS = [
  'bachglas', 'kuestenmuschel', 'bergkristall', 'messingnadel', 'drachenmuenze', 'mosaikzeichnung', 'gruenesKupfer',
  'alteDrachenschuppe', 'flaschenpost', 'eisschuppe', 'wyvernfeder', 'chronikAbschrift', 'bannstueckZeichnung',
  'uhufeder', 'glasprisma', 'glaskugel', 'leuchtmuschel', 'eischale', 'kerzenstumpf', 'kinderzeichnung',
] as const;

export type HortstueckId = (typeof HORTSTUECK_IDS)[number];

export interface HortstueckDef {
  /** Mit Artikel im Akkusativ, so wie es im Lebensbuch steht („Fand …“): „einen Bergkristall vom Geröllhang“. */
  readonly text: string;
}

export const HORTSTUECKE = {
  bachglas: { text: 'ein Stück grünes Bachglas aus dem Wald' },
  kuestenmuschel: { text: 'eine schimmernde Muschel von der Küste' },
  bergkristall: { text: 'einen Bergkristall vom Geröllhang' },
  messingnadel: { text: 'eine kleine Messingnadel von der Einsiedelei' },
  drachenmuenze: { text: 'eine alte Münze mit Drachenkopf aus den Ruinen' },
  mosaikzeichnung: { text: 'eine Zeichnung des Drachenmosaiks aus der Burg' },
  gruenesKupfer: { text: 'ein Stück grünes Kupfer aus der Burgkapelle' },
  alteDrachenschuppe: { text: 'eine riesige alte Drachenschuppe vom Wolkenkamm' },
  flaschenpost: { text: 'eine Flaschenpost von den Nebelinseln' },
  eisschuppe: { text: 'eine Schuppe aus blauem Eis vom Himmelsgletscher' },
  wyvernfeder: { text: 'eine Kammfeder eines wilden Wyvern' },
  chronikAbschrift: { text: 'eine Abschrift aus Odilas Chronik' },
  bannstueckZeichnung: { text: 'Odilas Zeichnung der sieben Bannstücke' },
  uhufeder: { text: 'eine Uhufeder aus dem Burgbrunnen' },
  glasprisma: { text: 'ein Glasprisma aus Großvaters Karren' },
  glaskugel: { text: 'eine grüne Glaskugel aus der Gezeitengrotte' },
  leuchtmuschel: { text: 'eine Leuchtmuschel von den Nebelinseln' },
  eischale: { text: 'eine grau gesprenkelte Eischale vom Geröllhang' },
  kerzenstumpf: { text: 'einen Kerzenstumpf vom Lichterfest' },
  kinderzeichnung: { text: 'eine Kinderzeichnung vom Schneedrachen' },
} as const satisfies Readonly<Record<HortstueckId, HortstueckDef>>;
