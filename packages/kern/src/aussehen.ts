/**
 * Aussehen – die gemeinsame Schnittstelle zwischen Simulationskern und Darstellung.
 *
 * Der Kern berechnet aus dem Genotyp (plus Aufzucht) ein `Aussehen`; die Darstellung
 * baut daraus Geometrie und Bild. Alle Längen sind in Welt-Einheiten (ein erwachsener
 * Glutdrache ist etwa 600 Einheiten lang), Winkel in Grad, Farben im HSL-Raum.
 *
 * Vertrag: Änderungen an diesem Typ nur in Abstimmung beider Seiten (Kern und Darstellung).
 */

/** Farbe im HSL-Raum: h in Grad (0–360), s und l jeweils 0–1. */
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** Körperbauplan: bestimmt Anzahl der Beine, Flügel-Anordnung und Grundhaltung. */
export type Bauplan = 'vierbeiner' | 'wyvern' | 'wurm' | 'himmel';
export type HornTyp = 'gebogen' | 'gerade' | 'geweih' | 'stummel';
export type RueckenTyp = 'stacheln' | 'platten' | 'maehne' | 'keine';
export type SchwanzSpitze = 'spaten' | 'stachel' | 'keule' | 'quaste' | 'keine';
export type MusterTyp = 'flecken' | 'streifen' | 'netz';
/** Welche gemalte Kopfvorlage die Darstellung verwendet (Teilebibliothek, werkzeuge/teile/auswahl.json). */
export type KopfTyp = 'kraeftig' | 'schlank' | 'funke' | 'wurm' | 'himmel';

export interface Muster {
  typ: MusterTyp;
  /** Deckkraft des Musters, 0–1. */
  kontrast: number;
  /** Skalierung des Musters, 1 = Normalgröße. */
  groesse: number;
  farbe: Hsl;
  /** Startwert für das Turing-Muster; gleicher Seed → gleiches Muster. */
  seed: number;
}

export interface Aussehen {
  bauplan: Bauplan;

  // Rumpf (Wirbelsäulen-Kurve)
  rumpfLaenge: number;
  rumpfDicke: number;
  /** Neigung des Rumpfes nach hinten-unten in Grad. */
  rumpfNeigung: number;
  /** Rückenwölbung in Grad. */
  rumpfWoelbung: number;
  /** Wellenamplitude des Rumpfes in Grad (Schlangenleib). */
  rumpfWelle: number;
  rumpfFrequenz: number;

  beinHoehe: number;
  /** Relativer Faktor für die Beindicke, 1 = normal. */
  beinDicke: number;

  halsLaenge: number;
  halsDicke: number;
  halsWinkel: number;
  /** Stärke der S-Krümmung des Halses in Grad. */
  halsS: number;

  kopfLaenge: number;
  kopfHoehe: number;
  /** Schnauzenlänge relativ, 1 = normal. */
  schnauze: number;
  kopfWinkel: number;
  kopfTyp: KopfTyp;

  schwanzLaenge: number;
  schwanzDicke: number;
  schwanzSenkung: number;
  schwanzFrequenz: number;
  schwanzPhase: number;
  /**
   * Eingerollte Schwanzspitze, 0 = gestreckt, 1 = Spirale (Wyvern). Die Darstellung rollt das letzte Drittel bauchwärts
   * ein, je nach Pose verschieden stark (Haltungsprofile).
   */
  schwanzRollung: number;

  hornTyp: HornTyp;
  hornLaenge: number;
  hornBreite: number;
  /** 0 = gerade, ~1 = stark gebogen. */
  hornKruemmung: number;

  /** Anzahl der Kammstacheln am Kopf. */
  kamm: number;
  wangenStacheln: number;
  zaehne: boolean;
  /** Länge der Barthaare relativ zur Kopflänge, 0 = keine. */
  barthaare: number;

  rueckenTyp: RueckenTyp;
  rueckenGroesse: number;

  schwanzSpitze: SchwanzSpitze;
  spitzenGroesse: number;

  /** Flügelgröße relativ, 0 = flügellos, ~0.4 = Stummelflügel, 1 = normal. */
  fluegel: number;
  fluegelHebung: number;
  fluegelFinger: 3 | 4;
  /** Flügelpaare: 2 = Urschwinge (ein zweites, kleineres Paar hinter dem ersten), sonst 1. Ohne Flügel 1. */
  fluegelPaare: 1 | 2;

  farbe: Hsl;
  bauch: Hsl;
  /** Flügelhaut. */
  haut: Hsl;
  horn: Hsl;
  auge: Hsl;
  maehne?: Hsl;
  muster: Muster;
  /** Schillern (Iris-Effekt), 0 = keins, ~0.3 = deutlich. */
  schillern: number;
}

/**
 * Haltung eines Drachen in einer Raumansicht (ADR 0008). Kein Teil des Aussehens:
 * Die App wählt sie nach Zustand (z. B. schlafend in der Nacht, fressend am Trog), die
 * Darstellung setzt sie um. 'stehend' ist die bisherige Seitenansicht.
 * Bewegte Posen ('fliegend', 'laufend') durchläuft die Darstellung über eine Animationsphase
 * (z. B. Flügelschlag im Rennen); flügellose Baupläne bewegen sich mit Körperwelle
 * (Himmelsdrache) bzw. Schlängeln und Beinarbeit (Lindwurm).
 * 'boxtuer': Stallübersicht – nur Hals und Kopf im Profil über der Halbtür der Box, der Körper steckt
 * hinter der Tür (raumansichten.md, „Boxtür-Pose für die Stallübersicht“).
 */
export type Pose = 'stehend' | 'liegend' | 'schlafend' | 'fressend' | 'fliegend' | 'laufend' | 'boxtuer';

/** Musterung der Eischale. */
export type EiMuster = 'glatt' | 'gesprenkelt' | 'gestreift' | 'marmoriert';

/**
 * Aussehen eines Eis – eine feste, lernbare Funktion weniger Gene (design/systeme/aufzucht.md, „Eier lesen“):
 * Grundfarbe aus dem Element, Dunkelheit der Zeichnung aus dem Melanin, Musterung aus dem Mustertyp,
 * Form und Größe aus der Art. Der Kern berechnet es, die Darstellung zeichnet es.
 */
export interface EiAussehen {
  /** Grundfarbe der Schale. */
  schale: Hsl;
  /** Farbe der Zeichnung (Sprenkel, Streifen, Marmorierung). */
  zeichnung: Hsl;
  muster: EiMuster;
  /** Deckkraft der Zeichnung, 0–1. */
  kontrast: number;
  /** Höhe des Eis in Welt-Einheiten (Glutdrache etwa 60). */
  groesse: number;
  /** Verhältnis Breite zu Höhe, ~0,6 (spitz, länglich) bis ~0,85 (rundlich). */
  form: number;
  /** Glanz der Schale, 0–1 (z. B. Schillern-Anlage). */
  glanz: number;
  /** Startwert für die Zeichnung; gleicher Seed → gleiches Ei. */
  seed: number;
}
