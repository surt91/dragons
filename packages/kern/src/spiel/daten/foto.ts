/**
 * Fotomodus (ADR 0063): Orte, Posen, Regler und Formate. Ein Foto ist ein Rezept aus diesen Kennungen; gespeichert wird
 * es im Album (`Spielstand.fotos`), darum bleiben Kennungen bestehen. Wie eine Pose aussieht, steht in der Darstellung
 * (`FOTO_AUSGAENGE`), welches Bild zu einem Ort gehört, in der App.
 *
 * Ein neuer Ort ist ein Eintrag in `FOTO_ORTE`; die App verlangt dann sein Bild.
 */

export interface FotoOrtDef {
  readonly name: string;
  /**
   * Ausflugsszene, mit der sich der Ort öffnet; `null`: immer offen. Lässt sich die Szene abschließen (Schatz gefunden,
   * Skelettdrache besiegt), zählt erst der Abschluss, sonst genügt es, dort gewesen zu sein.
   */
  readonly szene: string | null;
}

export const FOTO_ORTE = {
  box: { name: 'Zu Hause im Stall', szene: null },
  wald: { name: 'Alte Eiche im Wald', szene: 'wald-eichhoernchen' },
  kueste: { name: 'Küste bei Ebbe', szene: 'kueste-ebbe' },
  duenen: { name: 'Dünen', szene: 'kueste-duenen' },
  bergsee: { name: 'Bergsee', szene: 'bergsee-spiegel' },
  ruine: { name: 'Burgruine', szene: 'ruinen-turm' },
  burgtor: { name: 'Burgtor im Regen', szene: 'ruinen-gewitter' },
  wolkenkamm: { name: 'Über den Wolken', szene: 'wolkenkamm-aufstieg' },
  gletscherbach: { name: 'Gletscherbach', szene: 'wolkenkamm-gletscherbach' },
  heide: { name: 'Heide auf den Nebelinseln', szene: 'nebelinseln-heide' },
  basalt: { name: 'Basaltküste', szene: 'nebelinseln-basalt' },
  sternnacht: { name: 'Sternennacht', szene: 'stern-nacht' },
  leuchtbucht: { name: 'Leuchtende Bucht', szene: 'leuchten-feuer' },
  leuchtturm: { name: 'Leuchtturm', szene: 'laterne-heimweg' },
  eichenhain: { name: 'Hain der alten Eichen', szene: 'namensband-lichtung' },
  gruft: { name: 'Gruft unter der Burg', szene: 'gruft-begegnung' },
  gewoelbe: { name: 'Halle der Wächter', szene: 'gewoelbe-halle' },
} as const satisfies Readonly<Record<string, FotoOrtDef>>;
export type FotoOrtId = keyof typeof FOTO_ORTE;

export const FOTO_POSEN = ['stehen', 'gehen', 'wachsam', 'ducken', 'jubel', 'feuer', 'fressen', 'liegen', 'schlafen', 'fliegen', 'fluegelschlag'] as const;
export type FotoPose = (typeof FOTO_POSEN)[number];
/** Diese Posen gibt es nur für Drachen, die fliegen können (`istFlugfaehig`). */
export const FOTO_FLUGPOSEN: readonly FotoPose[] = ['fliegen', 'fluegelschlag'];

/** Regler einer Pose, je −1 bis 1; 0 = wie die Pose. */
export const FOTO_REGLER = ['rumpf', 'hals', 'kopf', 'maul', 'schweif', 'schweifende', 'fluegel', 'faecher'] as const;
export type FotoRegler = (typeof FOTO_REGLER)[number];

export const FOTO_AUGEN = ['pose', 'auf', 'zu'] as const;
export type FotoAugen = (typeof FOTO_AUGEN)[number];

export const FOTO_FORMATE = ['quer', 'quadrat', 'hoch'] as const;
export type FotoFormat = (typeof FOTO_FORMATE)[number];

/** Grenzen der Zahlen in einer Einstellung. */
export const FOTO_GRENZEN = {
  /** Lage im Bild (Anteil der Breite). */
  x: [0, 1],
  /** Höhe über dem Boden (Anteil der Bildhöhe). */
  hoehe: [0, 0.6],
  groesse: [0.2, 1.3],
  zoom: [1, 3],
  kameraX: [0, 1],
  kameraY: [0, 1],
} as const satisfies Readonly<Record<string, readonly [number, number]>>;

export const ALBUM = {
  /** So viele Fotos passen ins Album; danach muss eines heraus. */
  plaetze: 60,
} as const;

export const FOTO_TEXTE = {
  unentdeckt: 'Diesen Ort kennt ihr noch nicht.',
  pose: 'Dieser Drache kann nicht fliegen.',
  voll: 'Das Album ist voll. Nimm erst ein Foto heraus.',
  fremd: 'Dieser Drache lebt nicht mehr bei dir.',
  keinDrache: 'Diesen Drachen gibt es nicht.',
  keinFoto: 'Dieses Foto gibt es nicht.',
} as const;
