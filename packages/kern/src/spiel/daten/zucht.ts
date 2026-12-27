/**
 * Zucht über das eigene Gestüt hinaus (ADR 0012 „Jedes Ei erzählt“, ADR 0011 Farbschlag): Halter und
 * Schlupfbriefe, Zuchtbuch, Rückdeckung, Deckkatalog des Verbands, Kinderstube, Vermittlung, seltene Ereignisse,
 * Gründerpaar mit Lehrgen und Nachwuchs-Vorschau. Startwerte fürs Balancing.
 */
import type { AllelId, Geschlecht, LocusId } from '../../genetik/typen.ts';
import type { BrutModus } from './aufzucht.ts';
import type { StimmeId } from './stimmen.ts';
import type { Disziplin } from '../typen.ts';

// ---------------------------------------------------------------- Halter

export interface HalterDef {
  readonly id: string;
  /** Wer seine Briefe spricht (ADR 0059). */
  readonly stimme: StimmeId;
  /** Name, wie er unter Briefen steht. */
  readonly name: string;
  readonly ort: string;
  /** Kurzes Profil für Zuchtbuch und Briefe. */
  readonly profil: string;
  /** Wofür der Halter seine Drachen vorführt (Text der Erfolgsbriefe); `null` = Familientier. */
  readonly vorliebe: Disziplin | null;
  /** Eigener kurzer Satz im Schlupfbrief (`{er}`/`{ihn}`/`{ihm}`/`{name}`). */
  readonly schlupfSatz: string;
  /** Eigener kurzer Satz im Erfolgsbrief (`{er}`/`{ihn}`/`{ihm}`/`{name}`). */
  readonly erfolgSatz: string;
  /** Eigener Briefgruß über der Unterschrift. */
  readonly gruss: string;
}

/**
 * Benannte Halter (ADR 0012): Sie nehmen die Eier, die der Spieler nicht selbst ausbrütet, und Drachen, die er
 * vermittelt. Ein Halter gibt dem Schlüpfling den Rufnamen, der Zwingername bleibt.
 */
export const HALTER: readonly HalterDef[] = [
  {
    id: 'hollerbusch', stimme: 'hollerbusch', name: 'Hanne Hollerbusch', ort: 'Kaltfurt', vorliebe: null,
    profil: 'Hat einen großen Kräutergarten, ihre Drachen schlafen zwischen den Beeten.',
    schlupfSatz: 'Schon jetzt schläft {er} am liebsten zwischen dem Lavendel.',
    erfolgSatz: 'Zur Belohnung gab es frische Minze und Sonne im Kräutergarten.',
    gruss: 'Herzliche Grüße aus dem Kräutergarten',
  },
  {
    id: 'imker-bode', stimme: 'bode', name: 'Imker Bode', ort: 'Lindenau', vorliebe: 'schau',
    profil: 'Hält Bienen und Drachen und führt beide gern auf dem Markt vor.',
    schlupfSatz: 'Selbst meine Bienen blieben ganz ruhig am Korb.',
    erfolgSatz: 'Auf dem Markt fragten alle gleich nach deiner Zucht.',
    gruss: 'Beste Grüße aus Lindenau',
  },
  {
    id: 'schmiedin-gerda', stimme: 'gerda', name: 'Schmiedin Gerda', ort: 'Eisenbach', vorliebe: 'rennen',
    profil: 'Braucht Drachen fürs Schmiedefeuer und fürs Herbstrennen.',
    schlupfSatz: 'Vor der warmen Esse fühlt {er} sich schon wie zu Hause.',
    erfolgSatz: 'Kräftige Flügel und ein gutes Feuer – genau nach meinem Geschmack.',
    gruss: 'Kräftige Grüße aus Eisenbach',
  },
  {
    id: 'pfarrer-anselm', stimme: 'anselm', name: 'Pfarrer Anselm', ort: 'Heiligenbronn', vorliebe: null,
    profil: 'Lässt die Drachen im Pfarrgarten weiden und liest ihnen abends vor.',
    schlupfSatz: 'Abends im Pfarrgarten lauscht {er} schon still meiner Stimme.',
    erfolgSatz: 'Die ganze Gemeinde hat gejubelt und nach deiner Zucht gefragt.',
    gruss: 'Mit Segenswünschen aus Heiligenbronn',
  },
  {
    id: 'familie-moosgrund', stimme: 'moosgrund', name: 'Familie Moosgrund', ort: 'Moosgrund', vorliebe: 'zielschiessen',
    profil: 'Fünf Kinder, ein großer Hof, und hinter der Scheune stehen Tonkrüge zum Zielen.',
    schlupfSatz: 'Alle fünf Kinder stehen seit heute Morgen begeistert am Nest.',
    erfolgSatz: 'Unsere Kinder sind mächtig stolz auf das tägliche Üben hinter der Scheune.',
    gruss: 'Herzliche Grüße vom ganzen Hof Moosgrund',
  },
  {
    id: 'kapitaenin-wiebke', stimme: 'wiebke', name: 'Kapitänin Wiebke Strand', ort: 'Salzhafen', vorliebe: 'rennen',
    profil: 'Fuhr früher zur See, ihre Drachen fliegen jeden Morgen die Küste ab.',
    schlupfSatz: 'Die erste steife Brise von See hat {ihn} gar nicht geschreckt.',
    erfolgSatz: 'Gegen den Wind, genau wie ich es auf See mag.',
    gruss: 'Immer eine Handbreit Luft unter den Schwingen',
  },
  {
    id: 'gaertner-ole', stimme: 'ole', name: 'Hofgärtner Ole', ort: 'Schloss Rosenhag', vorliebe: 'schau',
    profil: 'Pflegt die Schlossdrachen so sorgfältig wie die Rosen.',
    schlupfSatz: 'Ein stattliches Tier, würdig der Rosenbeete von Schloss Rosenhag.',
    erfolgSatz: 'Haltung und Glanz wurden allseits gelobt – deine Linie macht sich bezahlt.',
    gruss: 'Mit höflichem Gruß aus Schloss Rosenhag',
  },
  {
    id: 'lehrerin-mathilde', stimme: 'mathilde', name: 'Dorflehrerin Mathilde', ort: 'Birkenried', vorliebe: 'schau',
    profil: 'Ihre Schulklasse hilft beim Striegeln und kommt zu jeder Schau mit.',
    schlupfSatz: 'Meine ganze Schulklasse hat schon ein Begrüßungsbild gemalt.',
    erfolgSatz: 'Die ganze Schulklasse hat vom Zaun aus mitgefiebert.',
    gruss: 'Freundliche Grüße aus der Schule in Birkenried',
  },
  {
    id: 'postmeister-fritz', stimme: 'fritz', name: 'Postmeister Fritz', ort: 'Wegscheid', vorliebe: 'rennen',
    profil: 'Träumt von der Drachenpost und trainiert dafür jeden Tag.',
    schlupfSatz: 'Wenn {er} so wächst, trägt {er} mir bald die Eilpost über den Pass.',
    erfolgSatz: 'So schnell kommt keine Kutsche über den Pass – ein Gewinn für die Post.',
    gruss: 'Eilige Grüße aus Wegscheid',
  },
];

/** Brut bei Haltern: zwei Wochen im Brutmodus Normal (Geschlecht wie vererbt, normale Schlupfchance). */
export const HALTER_BRUT = {
  wochen: 2,
  modus: 'normal',
} as const satisfies { readonly wochen: number; readonly modus: BrutModus };

// ---------------------------------------------------------------- Zuchtbuch

export const ZUCHTBUCH = {
  /** Höchstzahl eingetragener Halter-Tiere. */
  plaetze: 12,
  /** Verbandsgebühr je eingetragenem Tier und Jahr (bei der Eintragung und zu jedem Jahresbeginn). */
  gebuehrJeJahr: 15,
  /** Wochen im Jahr, in denen Halter über Erfolge schreiben (nach den Festtagen der Wochen 8 und 20). */
  briefWochen: [9, 21] as readonly number[],
  /** Ruf je Erfolgsbrief. */
  erfolgRuf: 1,
  /**
   * Erfolgschance je Briefwoche aus den Anlagen (Mittel aus den drei besten Leistungspotenzialen und der
   * Standardtreue des ausgewachsenen Tiers): linear von `anlagenAb` bis `anlagenVoll`, begrenzt auf
   * `erfolgMin`–`erfolgMax`. Ein typisches Wildtier (Anlagen ≈ 60) hat etwa 40 %.
   */
  anlagenAb: 45,
  anlagenVoll: 80,
  erfolgMin: 0.02,
  erfolgMax: 0.15,
  /** Ab diesen Anlagen startet das Halter-Tier in der Regionalliga. */
  regionalAb: 72,
} as const;

// ---------------------------------------------------------------- Rückdeckung und Deckkatalog

/** Rückdeckung durch ein eingetragenes, zuchtreifes Halter-Männchen (Gelege immer zu Hause). */
export const RUECKDECKUNG = {
  /** Höchstens so viele Rückdeckungen mit Gelege je Spieljahr für das ganze Gestüt. */
  jeJahr: 2,
  /** Deckgebühr (nur bei einem Gelege fällig). */
  gebuehr: 40,
} as const;

/**
 * Deckkatalog des Verbands (ab dem ersten Jahr): je Jahreszeit vier bis fünf Rüden aus den Arten des Slice, fest aus
 * dem Weltsamen. Sie stammen aus den Rivalen-Gestüten und tragen einige Ideal-Allele ihrer Art. Sichtbar sind
 * Aussehen und ein bis zwei Zertifikate. Je Rüde ein Gelege je Jahreszeit.
 */
export const DECKKATALOG = {
  ruedenMin: 4,
  ruedenMax: 5,
  /** Deckgebühr nach Güte (`qualitaet` 0–1, linear zwischen `gueteMin` und `gueteMax`), auf 10 Gold gerundet. */
  gebuehrMin: 80,
  gebuehrMax: 250,
  gueteMin: 0.5,
  gueteMax: 0.72,
  /** Ideal-Allele des Standards je Rüde (jeweils mit `reinerbigChance` reinerbig, sonst mischerbig). */
  idealAlleleMin: 2,
  idealAlleleMax: 5,
  reinerbigChance: 0.65,
  /** Alter in Wochen (zuchtreif, im besten Alter). */
  alterMin: 30,
  alterMax: 150,
  /** Trainingsstand über der Reife. */
  trainiert: 0.2,
  zertifikateMin: 1,
  zertifikateMax: 2,
} as const;

// ---------------------------------------------------------------- Kinderstube und Vermittlung

export const KINDERSTUBE = {
  /** Plätze je Ausbaustufe des Bruthauses (Index = Stufe − 1): einer, mit dem Brutgewölbe zwei. */
  plaetzeJeBruthausStufe: [1, 1, 2] as readonly number[],
  /**
   * Wochen, die ein erwachsenes Jungtier auf die Entscheidung wartet (behalten, vermitteln, verkaufen). Danach
   * zieht es in den Stall (Box, sonst Notunterbringung).
   */
  bedenkzeitWochen: 2,
} as const;

/** Vermittlung eines eigenen Drachen an einen Halter: Anteil am Händlerpreis und Ruf. */
export const VERMITTLUNG = {
  preisAnteil: 0.8,
  ruf: 1,
} as const;

// ---------------------------------------------------------------- Seltene Ereignisse

/**
 * Seltene Ereignisse je Ei (ADR 0012, Vorschlag 6 der Konzept-Überarbeitung). Die Mutationsrate je Locus bleibt
 * (`VERERBUNGS_PARAMETER`); die bemerkenswerte Mutation ist ein eigenes Ereignis und erzeugt nur sichtbare Allele,
 * nie Defekte.
 */
export const SELTENE_EREIGNISSE = {
  /** Chance je Ei auf eine bemerkenswerte Mutation. */
  bemerkenswerteMutation: 0.05,
  /** Hybrid-Fixierung je Keimzelle eines mischerbigen Hybrid-Element-Trägers (Genetik-Standard: 0,01). */
  hybridFixierung: 0.1,
  /** Nur Allele, die in der Art des Eis seltener als dieser Anteil sind, gelten als bemerkenswert. */
  seltenUnter: 0.05,
} as const;

export interface BemerkenswerteMutationDef {
  readonly locus: LocusId;
  readonly allel: AllelId;
  readonly gewicht: number;
  readonly name: string;
  readonly text: string;
}

/** Mögliche bemerkenswerte Mutationen (sichtbar schon bei Mischerbigen); gewählt wird nur, was das Ei sichtbar ändert. */
export const BEMERKENSWERTE_MUTATIONEN: readonly BemerkenswerteMutationDef[] = [
  { locus: 'SCHUP', allel: 'kristall', gewicht: 3, name: 'Kristallschuppen', text: 'Die Schuppen schimmern wie Kristall.' },
  { locus: 'MEL', allel: 'melano', gewicht: 2, name: 'Schwärzling', text: 'Die Schuppen sind ungewöhnlich dunkel.' },
  { locus: 'IRI', allel: 'opal', gewicht: 2, name: 'Opalschimmer', text: 'Ein Opalschimmer liegt auf den Schuppen.' },
  { locus: 'CREST', allel: 'praechtig', gewicht: 1, name: 'Prachtkamm', text: 'Ein prächtiger Kopfkamm wächst heran.' },
];

// ---------------------------------------------------------------- Farbschlag (ADR 0011)

export const FARBSCHLAG = {
  /** Lebende Tiere aus eigener Zucht (Stall, Sonnenwiese oder eingetragen im Zuchtbuch). */
  mindestTiere: 3,
  /** Verschiedene Generationen unter diesen Tieren (Gründer und Zukäufe sind Generation 0 und zählen nicht). */
  mindestGenerationen: 2,
  /** Inzuchtkoeffizient jedes Tiers unter diesem Wert. */
  inzuchtUnter: 0.25,
  gebuehr: 100,
  ruf: 10,
  /** Sichtbare Mendel-Merkmale, die für einen Farbschlag in Frage kommen. */
  loci: ['ALB', 'MEL', 'PAT', 'DORS', 'TAIL', 'HORN'] as readonly LocusId[],
  nameMin: 2,
  nameMax: 30,
} as const;

// ---------------------------------------------------------------- Nachwuchs-Vorschau (Erbfolge-Abakus)

export type VorschauBereich = 'farbe' | 'muster' | 'kopf' | 'koerper' | 'fluegel';

/** Gezeichnete mögliche Kinder: Anzahl und Bereiche des Bildes mit ihren Loci (unbekannte Bereiche: Fragezeichen). */
export const NACHWUCHS_VORSCHAU = {
  anzahl: 4,
  bereiche: {
    farbe: ['HUE', 'SAT', 'MEL', 'ALB', 'IRI'],
    muster: ['PAT', 'PSCALE', 'PCONT'],
    kopf: ['HEAD', 'HORN', 'SNOUT', 'CREST'],
    koerper: ['LIMB', 'BODY', 'DORS', 'TAIL'],
    fluegel: ['WING', 'WSPAN', 'WSHAPE'],
  } as Readonly<Record<VorschauBereich, readonly LocusId[]>>,
} as const;

// ---------------------------------------------------------------- Gründerpaar (Lehrgen)

/**
 * Startwerte der Gründer (je Tier gleichverteilt zwischen den Grenzen): Alter in Wochen, Bindung, Erfahrung je
 * Disziplin, Trainingsstand. Die Startbindung liegt knapp über dem Sockel „Vertraut“ (20): Mit regelmäßiger Zuwendung
 * (Spielen und Pflegen) sind die Gründer nach etwa einem halben bis einem Jahr „Verbunden“ (ab 50).
 */
export const GRUENDER_START = {
  alterWochen: [48, 78] as readonly [number, number],
  bindung: [20, 22] as readonly [number, number],
  erfahrung: [8, 18] as readonly [number, number],
  trainiert: 0.1,
} as const;

/**
 * Das Gründerpaar (ADR 0012, Spielstart): beide mischerbig am Grundton (Bernstein/Zitrin, intermediär – der
 * Nachwuchs spaltet 1 : 2 : 1 in Bernstein, Gold und Zitrin auf), beide verdeckte Albino-Träger, sichtbar
 * verschieden in Musterung (Netz/Flecken), Kopfkamm (keiner/hoch) und Helligkeit (hell/dunkel). Zusammen fehlen
 * ihnen die Ideal-Allele Quaste und Streifen des Funkendrachen-Standards. Die übrigen Gene sind wild.
 */
export const GRUENDERPAAR: readonly { readonly geschlecht: Geschlecht; readonly genotypen: Readonly<Record<LocusId, readonly AllelId[]>> }[] = [
  {
    geschlecht: 'weiblich',
    genotypen: { ALB: ['A', 'a'], HUE: ['bernstein', 'zitrin'], PAT: ['netz', 'netz'], TAIL: ['spaten', 'spaten'], CREST: ['kein', 'kein'], MEL: ['hell', 'hell'] },
  },
  {
    geschlecht: 'maennlich',
    genotypen: { ALB: ['A', 'a'], HUE: ['zitrin', 'bernstein'], PAT: ['flecken', 'flecken'], TAIL: ['spaten', 'spaten'], CREST: ['hoch', 'hoch'], MEL: ['dunkel', 'dunkel'] },
  },
];
