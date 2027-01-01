/**
 * Daten der Gründung (design/systeme/spielstart.md, ADR 0031): Gründungsurkunde mit Wappen, die drei Startwege, die
 * Gründungspunkte je Voreinstellung, die Kosten der Gründerwerkstatt und der Gründungsmarkt. Alle Zahlen sind
 * Startwerte (vorläufig, abzunehmen); die Begründung der Punktwerte steht in ADR 0031.
 */
import type { Gruendungsweg, Schwierigkeit, Wappen, WappenFarbe, WappenSymbol } from '../typen.ts';

// ---------------------------------------------------------------- Startwege

/** Namen der Startwege, in der Reihenfolge der Wahl. */
export const GRUENDUNGSWEG_NAME = {
  klassisch: 'Klassischer Start',
  markt: 'Gründungsmarkt',
  werkstatt: 'Gründerwerkstatt',
  szenario: 'Szenario',
} as const satisfies Readonly<Record<Gruendungsweg, string>>;

/**
 * Ob ein Startweg mit einem sicheren ersten Ei im Bruthaus beginnt (sofern ein Paar derselben Art da ist). Der klassische
 * Start behält es, weil Tutorial und Lehrgen darauf aufbauen (ADR 0007); wer seine Gründer selbst wählt, beginnt ohne Ei
 * und kann sie gleich verpaaren (Auftraggeber 2026-12-05/06).
 */
export const GRUENDUNG_START_EI = {
  klassisch: true,
  markt: false,
  werkstatt: false,
  szenario: false,
} as const satisfies Readonly<Record<Gruendungsweg, boolean>>;

/** Die Startwege in der Reihenfolge der Wahl (aus `GRUENDUNGSWEG_NAME`, also vollständig). */
export const GRUENDUNGSWEGE = Object.keys(GRUENDUNGSWEG_NAME) as readonly Gruendungsweg[];

// ---------------------------------------------------------------- Voreinstellungen

/**
 * Was eine Voreinstellung bei der Gründung erlaubt (Auftraggeber, 2026-11-17: „3 Presets für Start-Punktewerte: Schwer,
 * normal und Sandbox, wo alles erlaubt ist“; „Schwer“ am 2026-12-06 gestrichen, Nachtrag in ADR 0031):
 * - `punkte`: Gründungspunkte für das Gründerpaar der Werkstatt bzw. die Tiere des Gründungsmarkts; `null` = ohne Grenze.
 * - `seltenes`: Auch die seltenen Arten (Lindwurm, Himmelsdrache) und Ur-Allele (Atavismen) sind wählbar. Sonst gilt
 *   bei der Gründung, was der Händler zu Beginn führt: nur verbreitete Arten (Rufschwelle, ADR 0017 und 0029).
 *
 * Begründung der Zahlen (Langzeit-Probe gegen den klassischen Start) in ADR 0031.
 */
export const GRUENDUNG_JE_GRAD = {
  ausgewogen: { punkte: 25, seltenes: false },
  sandbox: { punkte: null, seltenes: true },
} as const satisfies Readonly<Record<Schwierigkeit, { readonly punkte: number | null; readonly seltenes: boolean }>>;

// ---------------------------------------------------------------- Kosten der Werkstatt

/**
 * Kosten eines Allels in der Gründerwerkstatt (`allelKosten`), berechnet aus dem Gen-Katalog und den Allelhäufigkeiten der
 * Art – nicht je Allel gepflegt. Ausgangspunkt ist der Wildtyp der Art (an jedem Gen das häufigste Allel, 0 Punkte).
 *
 * - `seltenheit`: Merkmale des Aussehens und des Körperbaus kosten je Kopie `runde(seltenheit · log2(häufigstes / gewähltes))`.
 *   Eine reinerbige Wahl kostet so doppelt so viel wie eine mischerbige.
 * - `ideal`: Zuschlag je Kopie eines Ideal-Allels des Standards der Art (der Wert für die Schau).
 * - `leistungJeStufe`: Anlagen mit Stufen (Leistung, Wesen, Zucht) kosten je Kopie `leistungJeStufe · Δ²` für Δ Stufen über
 *   dem Wildtyp – jeder Schritt mehr kostet mehr. Höher als die Art in der Wildbahn trägt, geht es nicht (Obergrenze).
 * - `rueckgabeJeStufe`: Stufen unter dem Wildtyp geben je Kopie und Stufe Punkte zurück.
 * - `erbkrankheit`: Jede Kopie eines Erbkrankheits-Allels gibt Punkte zurück (Träger; reinerbig erkrankt).
 * - `last`: Jede Kopie eines verdeckten Last-Allels gibt Punkte zurück.
 * - `rueckgabeHoechstens`: So viele Punkte geben Nachteile je Paar höchstens zurück; niemand „spart“ nur aus Nachteilen.
 */
export const WERKSTATT_KOSTEN = {
  seltenheit: 4,
  ideal: 4,
  leistungJeStufe: 4,
  rueckgabeJeStufe: 2,
  erbkrankheit: 3,
  last: 1,
  rueckgabeHoechstens: 20,
} as const;

/**
 * Zufall in der Werkstatt („Überrasch mich“): so viele Änderungsversuche; in der Sandbox gilt als Rahmen das Budget von
 * „Normal“.
 */
export const WERKSTATT_ZUFALL = { versuche: 400, sandboxWie: 'ausgewogen' } as const satisfies { readonly versuche: number; readonly sandboxWie: Schwierigkeit };

// ---------------------------------------------------------------- Gründungsmarkt

/**
 * Gründungsmarkt (design/systeme/spielstart.md, „Startdrachen wählen“): Angebote aus dem Weltsamen, jedes ein junger
 * erwachsener Drache, je zur Hälfte Weibchen und Männchen. Manche stammen aus Zuchten und tragen Ideal-Allele (wie
 * Deckrüden). Der Preis in Gründungspunkten folgt aus seinen Anlagen (`marktPreis`): `preisFaktor` mal ihr Wert über
 * `freibetrag` (etwa der Wert eines gewöhnlichen Wildtiers), nie unter 0.
 * - `auswahl`: so viele Tiere wählt der Spieler (mindestens ein Weibchen und ein Männchen; drei Boxen).
 * - `versuche`: so oft wird ein zu teures Angebot als Wildfang neu gezogen, bis es in die Gründungspunkte passt (beim
 *   kostenlosen Wildfang-Paar: bis es nichts kostet).
 */
export const GRUENDUNGSMARKT = {
  angebote: 8,
  auswahl: [2, 3] as readonly [number, number],
  zuchtAnteil: 0.6,
  idealAllele: [1, 4] as readonly [number, number],
  reinerbigChance: 0.3,
  freibetrag: 25,
  versuche: 30,
  preisFaktor: 0.3,
} as const;

/** Kurze Herkunft eines Angebots (Erzählung; Zucht bzw. Wildfang). */
export const MARKT_HERKUNFT = {
  zucht: [
    'Erbstück einer alten Züchterfamilie.',
    'Aus einer kleinen Zucht am Mühlbach.',
    'Abgegeben von einem Gestüt, das aufgibt.',
    'Aus der Nachzucht eines Dorfsiegers.',
  ],
  wildfang: [
    'Wildfang aus dem Nebelmoor.',
    'Im Bergwald als Jungtier gefunden.',
    'Wildfang von der Heide, scheu, aber gesund.',
  ],
} as const satisfies Readonly<Record<MarktQuelle, readonly string[]>>;

/** Woher ein Tier des Gründungsmarkts kommt. */
export type MarktQuelle = 'zucht' | 'wildfang';

// ---------------------------------------------------------------- Urkunde und Wappen

/**
 * Farben des Wappens in der Reihenfolge der Wahl (ein Raster aus zwei Zeilen: oben die hellen, unten die dunklen Töne
 * jeder Familie), mit Namen. Die Farbwerte stehen in der App (`--wappen-<kennung>`). Vorläufig, abzunehmen.
 */
export const WAPPEN_FARBEN = {
  silber: 'Silber', sand: 'Sand', strohgelb: 'Strohgelb', kupfer: 'Kupfer', rosenrot: 'Rosenrot', lavendel: 'Lavendel',
  himmelblau: 'Himmelblau', petrol: 'Petrol', maigruen: 'Maigrün', zinngrau: 'Zinngrau',
  schwarz: 'Schwarz', braun: 'Braun', gold: 'Gold', rot: 'Rot', weinrot: 'Weinrot', purpur: 'Purpur',
  blau: 'Blau', nachtblau: 'Nachtblau', gruen: 'Grün', tannengruen: 'Tannengrün',
} as const satisfies Readonly<Record<WappenFarbe, string>>;

/** Figuren des Wappens in der Reihenfolge der Wahl, mit Namen. Vorläufig, abzunehmen. */
export const WAPPEN_SYMBOLE = {
  ei: 'Drachenei', drachenkopf: 'Drachenkopf', schwinge: 'Schwinge', klaue: 'Klaue', schweif: 'Schweif', horn: 'Horn',
  flamme: 'Flamme', stern: 'Stern',
  sonne: 'Sonne', mond: 'Mondsichel', berg: 'Berg', eiche: 'Eiche', aehre: 'Ähre', rose: 'Rose', lilie: 'Lilie',
  kleeblatt: 'Kleeblatt',
  hufeisen: 'Hufeisen', schluessel: 'Schlüssel', turm: 'Turm', schwert: 'Schwert', rad: 'Rad', pokal: 'Pokal',
  krone: 'Krone', herz: 'Herz',
} as const satisfies Readonly<Record<WappenSymbol, string>>;

/** Wappen eines Gestüts, das keines gewählt hat (`?seed=`). */
export const WAPPEN_VORGABE: Wappen = { feld: 'rot', figur: 'gold', symbol: 'ei' };

/** Längen auf der Urkunde (Zeichen). Das Kennzeichen-Kürzel hat genau zwei Großbuchstaben. */
export const URKUNDE = { nameHoechstens: 30, zuechterHoechstens: 30 } as const;

/** Sperrgründe der Gründung (kurz, design/oberflaeche/texte-und-hilfen.md). */
export const GRUENDUNG_GRUENDE = {
  nameFehlt: 'Das Gestüt braucht einen Namen.',
  nameLang: 'Der Name ist zu lang.',
  zuechterLang: 'Der Züchtername ist zu lang.',
  kuerzel: 'Das Kürzel hat zwei Buchstaben.',
  wappenGleich: 'Feld und Figur brauchen zwei Farben.',
  artGesperrt: 'Diese Art gibt es erst mit mehr Ruf.',
  allelGesperrt: 'Diese Anlage gibt es bei der Gründung nicht.',
  geschlecht: 'Du brauchst ein Weibchen und ein Männchen.',
  zuTeuer: 'Dafür reichen die Gründungspunkte nicht.',
  auswahlZahl: `Wähle ${GRUENDUNGSMARKT.auswahl[0]} oder ${GRUENDUNGSMARKT.auswahl[1]} Drachen.`,
  angebotFehlt: 'Dieses Angebot gibt es nicht.',
} as const;
