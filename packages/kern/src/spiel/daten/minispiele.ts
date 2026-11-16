/**
 * Stellwerte der Minispiele Rennen und Zielschießen (ADR 0018, 0021). Seit ADR 0021 ist das Ergebnis des Minispiels
 * die Wertung: die Rennzeit bzw. die Punkte. Gegner, Personal und Assistenzmodus bekommen ihr Ergebnis aus denselben
 * Regeln (simulierte Läufe in `minispiele/rennlauf.ts` und `minispiele/schiessstand.ts`). Deshalb stehen die Stellwerte
 * im Kern und nicht in der App.
 */
import type { Streckenprofil, Zielbahn } from '../typen.ts';

// ---------------------------------------------------------------- Rennen

/** Welt des Rennens in logischen Pixeln (Seitenansicht, der Drache fliegt nach rechts). */
export const RENN_WELT_HOEHE = 600;

export const RENNLAUF = {
  decke: 40,
  boden: 560,
  /** Simulationsschritt in s (fest, für Determinismus). */
  dt: 1 / 60,
  /** Ein Rennen endet spätestens nach dieser Zeit (s); länger braucht kein Drache. */
  maxZeit: 240,
  /**
   * Grundtempo: Reisetempo in px/s = `bezugsTempo · (Rennwert / bezugsWert) ^ exponent`. Der Rennwert ist der
   * Renn-Basiswert des Drachen (Attribute nach Strecke, Tagesform, Erfahrung, Alter, Techniken). Ein Exponent unter 1
   * hält die Spanne der Tempi spielbar: Ein Drache mit halbem Rennwert braucht nicht doppelt so lange.
   */
  bezugsTempo: 320,
  bezugsWert: 40,
  exponent: 0.6,
  torLuecke: 150,
  thermikHoehe: 190,
  sprintFaktor: 1.42,
  erschoepftFaktor: 0.72,
  erschoepfungsDauer: 2.5,
  /** Tempo gleicht sich mit dieser Rate (1/s) dem Sollwert an. */
  tempoAnpassung: 3,
  windschattenSprintKosten: 0.5,
  /**
   * Windschatten: Abstand hinter dem Schrittmacher in Sekunden Reiseflug (so gilt er für schnelle und langsame Drachen
   * gleich) und Höhenabweichung (px).
   */
  windschattenAbstand: [0.15, 0.8] as const,
  windschattenDy: 60,
  thermikErholung: 30,
  thermikAuftrieb: 45,
  torStrafe: 1.5,
  /** Schrittmacher: Tempo relativ zum eigenen Reisetempo und Vorsprung in s Reiseflug. */
  rivaleFaktor: 1.12,
  rivaleVorsprung: 1.5,
  /** Güte 0: so viel länger als der saubere Lauf ohne Taktik. */
  nullFaktor: 1.12,
  /** Der beste Lauf ist mindestens so viel schneller als der saubere (s). */
  idealVorsprung: 0.5,
} as const;

export interface RennstreckeDef {
  /** Länge der Strecke in Sekunden bei Bezugstempo (`RENNLAUF.bezugsTempo`). */
  readonly dauer: number;
  /** Torabstand in Sekunden bei Bezugstempo. */
  readonly torAbstand: readonly [number, number];
  /** Größter Höhensprung von Tor zu Tor (px): Je größer, desto mehr zählt die Wendigkeit. */
  readonly torSprung: number;
  readonly thermiken: number;
}

/**
 * Gestalt der Strecke je Profil. Alle Starter einer Veranstaltung fliegen dieselbe Strecke (`rennstrecke`). Der Sprint
 * ist kurz, die Langstrecke lang (Ausdauer), der Bergpass hat enge Tore mit großen Höhensprüngen (Wendigkeit).
 */
export const RENNSTRECKEN = {
  sprint: { dauer: 28, torAbstand: [2.1, 2.8], torSprung: 200, thermiken: 4 },
  langstrecke: { dauer: 46, torAbstand: [2.4, 3.2], torSprung: 200, thermiken: 6 },
  bergpass: { dauer: 36, torAbstand: [1.5, 2.1], torSprung: 320, thermiken: 5 },
} as const satisfies Readonly<Record<Streckenprofil, RennstreckeDef>>;

// ---------------------------------------------------------------- Zielschießen

/** Bühne des Zielschießens in logischen Pixeln. */
export const SCHIESSSTAND_BREITE = 960;
export const SCHIESSSTAND_HOEHE = 540;

export const SCHIESSSTAND = {
  /** Simulationsschritt in s (fest, für Determinismus). */
  dt: 1 / 60,
  /** Horizont und Fluchtpunkt der Bahn (logische Pixel). */
  horizont: 200,
  fluchtX: 640,
  /** Seitliche Ausdehnung der Bahn und Höhe des Bodens vorn (bei Maßstab 1). */
  seitenweite: 330,
  bodenTiefe: 420,
  /** Radius des größten Ziels bei Maßstab 1. */
  zielRadius: 78,
  /** Seitenversatz durch Wind in Zielradien je Windstärke 1 und Entfernung 1 (vor der Abdrift). */
  wind: 2.2,
  /** Abfall hinter der Reichweite in Zielradien je Entfernung 0,1. */
  abfall: 0.8,
  /** Eine leere Ladung trägt diesen Anteil der Reichweite, eine volle die ganze. */
  reichweiteLeer: 0.6,
  /** Atem der Hand: Dauer eines Atemzugs in s bei Tempo 1 und der Rest des Ausschlags im ruhigsten Moment. */
  atem: 2.6,
  atemRest: 0.15,
  /** Ausschlag des Fadenkreuzes am Ende der Haltezeit relativ zum Anfang. */
  haltUnruhe: 1.6,
  /** Fadenkreuz beim Laden mit Tasten: Pixel je Sekunde (Umschalt: fein). */
  tempo: 240,
  tempoFein: 70,
  /** Flugzeit des Odems in s: Grundzeit plus Anteil je Entfernung. */
  flug: [0.35, 0.45] as const,
  /** So lange steht der Einschlag, bevor der Drache zum nächsten Ziel schwenkt (s). */
  trefferZeit: 1.6,
  /** Das erste Ziel ist ein ruhiger Auftakt: so viel mal mehr Zeit. */
  auftakt: 2,
  /** Anteil des Schwenks, in dem das vorige Ziel wegklappt; danach klappt das neue hoch. */
  wegklappen: 0.4,
  /** Höhe des Bogens, den der Odem fliegt (logische Pixel): Grundhöhe plus Anteil je Entfernung. */
  bogen: [60, 90] as const,
  /** Die Punkte des sauberen Bezugsschützen liegen in diesem Anteil der bestmöglichen. */
  sauberAnteil: [0.3, 0.65] as const,
  /** Ein Schießen endet spätestens nach dieser Zeit (s). */
  maxZeit: 300,
} as const;

/**
 * Punkte je Schuss (ADR 0021): Zehn gleich breite Ringe zählen 10 (Mitte) bis 1 (außen), wie auf einer echten
 * Schießscheibe. Ein zersprungener Krug zählt die volle Zahl, ein Krug mit Sprung einen Teil.
 */
export const SCHUSS_PUNKTE = { ringe: 10, zersprungen: 10, sprung: 3 } as const;

/** Gestalt eines Ziels: Scheibe auf dem Bock, Scheibe am hohen Mast oder Tonkrug auf der Bank. */
export type ZielForm = 'scheibe' | 'mast' | 'krug';

/** Wie eine Zielbahn spielt (neben Zahl, Entfernung und Größe der Ziele aus `ZIELBAHNEN`): Gestalt und Zeit je Ziel. */
export interface BahnRegel {
  readonly form: ZielForm;
  /** Sekunden je Ziel, der Schwenk zählt mit. */
  readonly zeitJeZiel: number;
  /** Höhe des Ständers über dem Boden (bei Maßstab 1). */
  readonly staender: number;
}

export const BAHN_REGEL = {
  scheiben: { form: 'scheibe', zeitJeZiel: 9, staender: 70 },
  weite: { form: 'mast', zeitJeZiel: 10, staender: 120 },
  kruege: { form: 'krug', zeitJeZiel: 6.5, staender: 40 },
} as const satisfies Readonly<Record<Zielbahn, BahnRegel>>;

/** Ab dieser Ladung und bis zu diesem Abstand von der Mitte (Zielradien) zerspringt ein Krug, sonst bekommt er einen Sprung. */
export const KRUG_LADUNG = 0.9;
export const KRUG_BAUCH = 0.4;

// ---------------------------------------------------------------- Handhabung (Meistertechniken)

/**
 * Stellwerte der Handhabung im Minispiel, die eine Meistertechnik verändert (ADR 0022). Jeder Wert ist ein Faktor bzw.
 * eine Verschiebung; `KEINE_HANDHABUNG` lässt alles, wie es ist. Dieselben Werte gelten im Spiel, in den Bezugsläufen,
 * für Personal und Assistenzmodus.
 */
export interface Handhabung {
  /** Rennen: Faktor auf das Tempo, mit dem der Windschatten zieht (darüber rückt der Drache an den Schrittmacher heran). */
  readonly sog: number;
  /** Rennen: Faktor auf die Energiekosten des Sprints. */
  readonly sprintKosten: number;
  /** Zielschießen: Faktor auf die Haltezeit der vollen Ladung (die Hand wird dabei auch langsamer unruhig). */
  readonly haltezeit: number;
  /**
   * Schau: Verschiebung der Korridor-Obergrenze (0,03 = +3 Prozentpunkte), wie Bindung und Eigenheiten. Sie wirkt nur
   * über den Einfluss der Technik (`korridorEinfluesse`, `o`), nicht über `Basiswert.handhabung` – sonst zählte sie doppelt.
   */
  readonly korridorO: number;
}

export const KEINE_HANDHABUNG: Handhabung = { sog: 1, sprintKosten: 1, haltezeit: 1, korridorO: 0 };

// ---------------------------------------------------------------- Gegner und Personal

/**
 * Wie Gegner, Personal und Assistenzmodus ein Minispiel bestreiten (ADR 0021): Ihre Führungsgüte p (0–1, aus dem
 * Coach-Skill bzw. 0,5 im Assistenzmodus) legt ihr Ergebnis zwischen die simulierten Bezugsläufe ihres Drachen:
 * p = 0 → `null`, p = `P_SAUBER` → sauberer Lauf ohne Taktik, p = 1 → bestmöglicher Lauf.
 * Gegner bleiben unter `gegnerHoechstens`: Auch Spitzengegner lassen Punkte liegen, die Höchstpunktzahl bleibt dem
 * Spieler vorbehalten.
 */
export const FUEHRUNG = {
  gegnerHoechstens: 0.92,
} as const;

// ---------------------------------------------------------------- Proben in Abenteuern

/**
 * Kulisse einer Probe (design/systeme/abenteuer.md, „Proben, sparsam“): eine kurze Fassung eines vorhandenen
 * Minispiels mit eigener Kulisse. Die App zeichnet die Kulisse; der Kern liefert Aufgabe, Bezug und Schwelle.
 */
export type ProbenKulisse = 'schlucht' | 'ranken';

/** Welches Minispiel eine Probe kürzt und wie: ein Rennen auf den ersten Sekunden einer Strecke, ein Zielschießen mit wenigen Zielen. */
export type ProbenAufgabeDef =
  | { readonly disziplin: 'rennen'; readonly strecke: Streckenprofil; readonly dauer: number }
  | { readonly disziplin: 'zielschiessen'; readonly zielbahn: Zielbahn; readonly ziele: number };

/** Disziplinen, in denen es eine kurze Probe gibt (abgeleitet aus `ProbenAufgabeDef`). */
export type ProbenDisziplin = ProbenAufgabeDef['disziplin'];

/**
 * Kulissen der Proben (vorläufig, abzunehmen): eine Schlucht durchfliegen (Rennen auf den engen Toren des Bergpasses,
 * rund die Hälfte des Sprints) und Dornenranken hoch am Torbogen wegbrennen (drei Weitziele: Hier zählt die Reichweite
 * des Odems, so entscheiden die Werte mit; auf den Scheiben träfe fast jeder Drache gleich gut).
 */
export const PROBEN_KULISSEN = {
  schlucht: { name: 'Durch die Schlucht', aufgabe: { disziplin: 'rennen', strecke: 'bergpass', dauer: 14 } },
  ranken: { name: 'Ranken wegbrennen', aufgabe: { disziplin: 'zielschiessen', zielbahn: 'weite', ziele: 3 } },
} as const satisfies Readonly<Record<ProbenKulisse, { readonly name: string; readonly aufgabe: ProbenAufgabeDef }>>;

/**
 * Wann eine Probe gelingt (vorläufig, abzunehmen). Die Schwelle ist das Ergebnis eines Bezugsdrachen, dessen Werte alle
 * gleich der Schwierigkeit der Probe sind, bei einem sauberen Lauf (`P_SAUBER`) auf derselben Aufgabe. Ein stärkerer
 * Drache schafft sie also leichter, ein schwächerer braucht gute Führung. Abgewählt („Der Drache schafft es allein“)
 * läuft der Drache mit der Führungsgüte des Assistenzmodus (`ASSISTENZ_P`).
 * - `erleichterungJeVersuch`: Jeder frühere Versuch an dieser Szene senkt die Schwierigkeit („ihr kennt den Weg jetzt“),
 *   bis `mindestSchwierigkeit`. So ist Scheitern nie endgültig.
 * - `leichtAb`: Schafft der Drache allein die Schwelle mit diesem Abstand (Anteil), heißt die Einschätzung „leicht“.
 */
export const PROBE = {
  erleichterungJeVersuch: 6,
  mindestSchwierigkeit: 10,
  leichtAb: 0.08,
} as const;

// ---------------------------------------------------------------- Karte lesen

/** Gelände eines Felds auf der Karte („Karte lesen“). */
export type GelaendeId = 'wiese' | 'wald' | 'fels' | 'sand' | 'heide' | 'moos';

/** Name und Ort im Satz („Der Schatz liegt im Sand.“). */
export const GELAENDE = {
  wiese: { name: 'Wiese', ort: 'auf der Wiese' },
  wald: { name: 'Wald', ort: 'im Wald' },
  fels: { name: 'Fels', ort: 'zwischen den Felsen' },
  sand: { name: 'Sand', ort: 'im Sand' },
  heide: { name: 'Heide', ort: 'in der Heide' },
  moos: { name: 'Moos', ort: 'im Moos' },
} as const satisfies Readonly<Record<GelaendeId, { readonly name: string; readonly ort: string }>>;

/** Landmarke auf der Karte; sie steht auf einem Feld, dort wird nicht gegraben. */
export type LandmarkeId =
  | 'eiche' | 'quelle' | 'huette' | 'meiler' | 'wrack' | 'pfahl' | 'felsnadel' | 'turm' | 'brunnen' | 'tor' | 'menhir' | 'kiefer';

/** Name und Fälle für die Hinweise („gleich neben dem Brunnen“, „nördlich des Brunnens“). */
export const LANDMARKEN = {
  eiche: { name: 'Eiche', dativ: 'der alten Eiche', genitiv: 'der alten Eiche' },
  quelle: { name: 'Quelle', dativ: 'der Quelle', genitiv: 'der Quelle' },
  huette: { name: 'Hütte', dativ: 'der Hütte', genitiv: 'der Hütte' },
  meiler: { name: 'Meiler', dativ: 'dem alten Meiler', genitiv: 'des alten Meilers' },
  wrack: { name: 'Wrack', dativ: 'dem Wrack', genitiv: 'des Wracks' },
  pfahl: { name: 'Pfahl', dativ: 'dem Pfahl', genitiv: 'des Pfahls' },
  felsnadel: { name: 'Felsnadel', dativ: 'der Felsnadel', genitiv: 'der Felsnadel' },
  turm: { name: 'Turm', dativ: 'dem Turm', genitiv: 'des Turms' },
  brunnen: { name: 'Brunnen', dativ: 'dem Brunnen', genitiv: 'des Brunnens' },
  tor: { name: 'Tor', dativ: 'dem Tor', genitiv: 'des Tors' },
  menhir: { name: 'Menhir', dativ: 'dem Menhir', genitiv: 'des Menhirs' },
  kiefer: { name: 'Kiefer', dativ: 'der Kiefer', genitiv: 'der Kiefer' },
} as const satisfies Readonly<Record<LandmarkeId, { readonly name: string; readonly dativ: string; readonly genitiv: string }>>;

/** Himmelsrichtung eines Hinweises; Norden ist oben (Zeile 0), Osten rechts. */
export type Himmelsrichtung = 'nord' | 'ost' | 'sued' | 'west';

/** Wort im Hinweis und Richtung auf der Karte (Spalte nach rechts, Zeile nach unten). */
export const HIMMELSRICHTUNGEN = {
  nord: { wort: 'nördlich', spalte: 0, zeile: -1 },
  ost: { wort: 'östlich', spalte: 1, zeile: 0 },
  sued: { wort: 'südlich', spalte: 0, zeile: 1 },
  west: { wort: 'westlich', spalte: -1, zeile: 0 },
} as const satisfies Readonly<Record<Himmelsrichtung, { readonly wort: string; readonly spalte: number; readonly zeile: number }>>;

/** Arten von Hinweisen: auf welchem Gelände, gleich neben einer Landmarke, in einer Himmelsrichtung von ihr. */
export type HinweisArt = 'gelaende' | 'nahe' | 'richtung';

/** Was eine Schatzsuche über ihre Karte festlegt; Lage, Schatz und die Größen der Hinweise erzeugt der Kern je Spiel. */
export interface KartenDef {
  /** Gelände, das auf der Karte vorkommt (mindestens zwei). */
  readonly gelaende: readonly GelaendeId[];
  /** Landmarken auf der Karte (je eine). */
  readonly landmarken: readonly LandmarkeId[];
  /** Arten der Hinweise, in der Reihenfolge der Quellen der Schatzsuche. */
  readonly hinweise: readonly HinweisArt[];
}

/**
 * „Karte lesen“ (vorläufig, abzunehmen): Stellwerte des Minispiels der Schatzsuchen.
 * - `breite`, `hoehe`: Felder der Karte.
 * - `versuche`: so oft probiert der Erzeuger eine Karte, bis die Hinweise die Stelle eindeutig machen (fest je Seed).
 * - `spuernase`: wie viele falsche Stellen der Drache vor dem Graben ausschließt, nach seiner Intelligenz (Wesen,
 *   0–100); die höchste erreichte Stufe gilt.
 * - `ausschlussJeVersuch`: Jeder frühere Versuch schließt eine weitere falsche Stelle aus („ihr kennt den Ort jetzt
 *   besser“). So ist Scheitern nie endgültig und die Zahl der Versuche begrenzt.
 * - `ohneZusatzHoechstens`: Mit den sicheren Hinweisen allein (ohne die zusätzlichen aus Gerüchten) bleiben höchstens so
 *   viele Stellen, mindestens zwei. Mit allen Hinweisen ist die Stelle eindeutig.
 * - `landmarkenAbstand`: Landmarken stehen mindestens so viele Felder voneinander entfernt (Schachbrett-Abstand), damit
 *   „gleich neben“ eindeutig bleibt.
 */
export const KARTE_LESEN = {
  breite: 6,
  hoehe: 5,
  versuche: 400,
  spuernase: [{ ab: 0, felder: 0 }, { ab: 50, felder: 1 }, { ab: 70, felder: 2 }],
  ausschlussJeVersuch: 1,
  ohneZusatzHoechstens: 4,
  landmarkenAbstand: 2,
  /** So viele Geländeflecken (je Fleck ein Gelände, die Felder nehmen den nächsten Fleck). */
  flecken: 5,
} as const;

/** Sperrgründe beim Graben (kurz, design/oberflaeche/texte-und-hilfen.md). */
export const KARTE_LESEN_GRUENDE = {
  ausserhalb: 'Diese Stelle liegt nicht auf der Karte.',
  landmarke: 'Unter einer Landmarke wird nicht gegraben.',
  ausgeschlossen: 'Dort hat die Spürnase nichts gewittert.',
  schonGegraben: 'Hier wurde schon gegraben.',
} as const;
