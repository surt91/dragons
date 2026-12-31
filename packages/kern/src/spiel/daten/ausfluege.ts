/**
 * Ausflüge (ADR 0013, drachenleben.md „Ausflüge“): Ziele und Text-Szenen mit zwei bis vier Wahlmöglichkeiten.
 * Zuerst als Text (Vorschlag 7 der Konzept-Überarbeitung); Bilder folgen, wenn die Szenen im Spieltest tragen.
 * Hier stehen die alltäglichen Szenen (`ALLTAGSSZENEN`); die Szenen der Schatzsuchen entstehen aus `SCHATZSUCHEN`, und
 * alle zusammen sind `AUSFLUG_SZENEN` (`schatzsuchen.ts`).
 *
 * Platzhalter in allen Texten (`AUSFLUG_PLATZHALTER`): `{name}` Rufname, `{er}`/`{Er}` (er/sie), `{ihn}` (ihn/sie),
 * `{ihm}` (ihm/ihr) nach dem Geschlecht des Drachen. Szenen mit `passtZu` kommen bei passenden Drachen öfter vor.
 */
import type { StimmeId } from './stimmen.ts';
import type { HortstueckId } from './hortstuecke.ts';
import type { ArtId } from '../../daten/referenz-aussehen.ts';
import type { Beschaeftigung, Disziplin, EigenheitId, Jahreszeit, Lebensphase, Leistungsattribut } from '../typen.ts';
import type { SpielArt } from './arten.ts';
import type { BeinameId, GegenstandId, GeruechtId } from './abenteuer.ts';
import type { ProbenKulisse } from './minispiele.ts';
import type { FundstueckId } from './trophaeenzimmer.ts';
import type { GlueckId } from './gluecksbringer.ts';

export type AusflugszielId = 'gestuet' | 'wald' | 'kueste' | 'bergsee' | 'ruinen' | 'wolkenkamm' | 'nebelinseln';

export interface AusflugszielDef {
  readonly id: AusflugszielId;
  readonly name: string;
  /** „in den Wald“, „an die Küste“ – für Sätze wie „Ausflug mit Funkel in den Wald“. */
  readonly richtung: string;
  readonly beschreibung: string;
  /** Nur reitend erreichbar: ab der Bindungsstufe „Verbunden“, mit einem erwachsenen, flugfähigen Drachen. */
  readonly reiten: boolean;
  /** Ort am eigenen Hof (kein Reiseziel): verbraucht keinen der 3 besonderen Tage und gibt keine freie Tages-Grundbindung. */
  readonly amHof: boolean;
}

export const AUSFLUGSZIELE: Readonly<Record<AusflugszielId, AusflugszielDef>> = {
  gestuet: {
    id: 'gestuet', name: 'Gestüt', richtung: 'am Gestüt', reiten: false, amHof: true,
    beschreibung: 'Auf dem eigenen Hof, im Herrenhaus, im Trophäenzimmer und rund um den Stall.',
  },
  wald: { id: 'wald', name: 'Wald', richtung: 'in den Wald', reiten: false, amHof: false, beschreibung: 'Moos, Pilze und alte Eichen gleich hinter der Koppel.' },
  kueste: { id: 'kueste', name: 'Küste', richtung: 'an die Küste', reiten: false, amHof: false, beschreibung: 'Wind, Salz und weiter Strand, einen halben Tag zu Fuß.' },
  bergsee: { id: 'bergsee', name: 'Bergsee', richtung: 'an den Bergsee', reiten: false, amHof: false, beschreibung: 'Klares, kaltes Wasser zwischen Geröll und Bergkiefern.' },
  ruinen: { id: 'ruinen', name: 'Ruinen', richtung: 'zu den Ruinen', reiten: false, amHof: false, beschreibung: 'Die alte Burg auf dem Hügel, wo früher Drachenreiter lebten.' },
  wolkenkamm: {
    id: 'wolkenkamm', name: 'Wolkenkamm', richtung: 'zum Wolkenkamm', reiten: true, amHof: false,
    beschreibung: 'Gipfel über den Wolken, hoch über allen Wegen.',
  },
  nebelinseln: {
    id: 'nebelinseln', name: 'Nebelinseln', richtung: 'zu den Nebelinseln', reiten: true, amHof: false,
    beschreibung: 'Kleine Inseln draußen im Meer, oft im Nebel verborgen.',
  },
};

export const AUSFLUG = {
  /** Ab welcher Lebensphase ein Drache mitkommt (Schlüpflinge bleiben im Nest). */
  abPhasen: ['jungdrache', 'halbstarker', 'adult', 'alt'] as readonly Lebensphase[],
  /** Reiten: ab dieser Bindung (Stufe „Verbunden“) und nur erwachsen. */
  reitenAbBindung: 50,
  reitenPhasen: ['adult', 'alt'] as readonly Lebensphase[],
  /** Gewicht einer Szene je passendem Merkmal des Drachen (Eigenheit, Art, Wesen, Lieblingsbeschäftigung). */
  passendGewicht: 3,
  /** Gewichtungsfaktor für noch nie erlebte freie Szenen, damit neue Alltagsszenen und Gerüchte rascher auftauchen. */
  neuGewicht: 3,
  /** So viele zuletzt erlebte Szenen werden gemieden, solange es am Ziel andere gibt. */
  erinnerung: 6,
} as const;

/** Wesenszug aus den Wesen-Genen (für passende Szenen und Bindungsmomente). */
export type WesenZug = 'mutig' | 'vorsichtig' | 'gelassen' | 'ungestuem' | 'ehrgeizig' | 'neugierig';

/** Ab bzw. bis zu welchem Wert (0–100) ein Wesenszug gilt. */
export const WESEN_ZUEGE: Readonly<Record<WesenZug, { readonly attribut: 'mut' | 'gelassenheit' | 'aggression' | 'ehrgeiz' | 'intelligenz'; readonly ab?: number; readonly bis?: number }>> = {
  mutig: { attribut: 'mut', ab: 62 },
  vorsichtig: { attribut: 'mut', bis: 38 },
  gelassen: { attribut: 'gelassenheit', ab: 62 },
  ungestuem: { attribut: 'aggression', ab: 62 },
  ehrgeizig: { attribut: 'ehrgeiz', ab: 62 },
  neugierig: { attribut: 'intelligenz', ab: 62 },
};

/** Wesenszüge in Worten (Planung der Expeditionen: „hilft: mutig“). */
export const WESEN_ZUG_NAMEN = {
  mutig: 'mutig', vorsichtig: 'vorsichtig', gelassen: 'gelassen', ungestuem: 'ungestüm', ehrgeizig: 'ehrgeizig', neugierig: 'neugierig',
} as const satisfies Readonly<Record<WesenZug, string>>;

export interface AusflugErgebnisDef {
  readonly text: string;
  /** Zusätzliche Bindung (Grundwert vor Phasen- und Dämpfungsfaktor; der Ausflug selbst bringt `TAG_ARTEN.ausflug.bindung`). */
  readonly bindung?: number;
  /** Stimmungspunkte für diese Woche. */
  readonly stimmung?: number;
  /** Chance, eine Eigenheit oder Vorliebe zu entdecken (passende Eigenheiten der Szene zuerst). */
  readonly aufdecken?: number;
  readonly erfahrung?: { readonly disziplin: Disziplin; readonly wert: number };
  readonly gold?: number;
  /** Futter für so viel Gold (gespart, als Gold gutgeschrieben). */
  readonly futter?: number;
  /** Andenken für den Hort des Drachen (`HORTSTUECKE`, Lebensbuch). */
  readonly fundstueck?: HortstueckId;
  /**
   * Besonderes Fundstück für die Vitrine (`BESONDERE_FUNDSTUECKE`): Es gehört dem Gestüt, nicht dem Drachen, und kommt
   * ins Trophäenzimmer (`nimmFundstueckAuf`). Jedes gibt es nur einmal. Die Schatzsuchen vergeben es mit ihrer Grabung.
   */
  readonly besonderesFundstueck?: FundstueckId;
  /** Das Gestüt hört ein Gerücht (`GERUECHTE`); schon bekannte bleiben, wie sie sind. */
  readonly geruecht?: GeruechtId;
  /** Das Gestüt findet einen Gegenstand (`GEGENSTAENDE`, Herkunft „Fund“); er gehört danach dem Gestüt. */
  readonly gegenstand?: GegenstandId;
  /**
   * Ein Glücksbringer (`GLUECKSBRINGER`): in den Hort dieses Drachen oder ans Gestüt; wirkt nur auf Expeditionen.
   * Hat ihn der Empfänger schon, bleibt es beim Text.
   */
  readonly gluecksbringer?: GlueckId;
  /** Ein Beiname für den Drachen (`BEINAMEN`, ADR 0032); hat er schon einen, bleibt der erste. */
  readonly beiname?: BeinameId;
  /** Etwas Erschöpfung (anstrengende Wahl). */
  readonly erschoepfung?: number;
  /** Die Wahl schließt die Szene ab (z. B. Schatz gefunden): Danach kommt sie nicht wieder. */
  readonly schliesstAb?: true;
  /**
   * Folgeszene am selben Tag (ADR 0032, `AUSFLUG_SZENEN`): Sie tritt an die Stelle der laufenden Szene, ohne einen
   * weiteren besonderen Tag. Ist sie gerade nicht möglich (`szeneMoeglich`), endet der Tag wie sonst.
   */
  readonly folge?: string;
  /** E3 (Abenteuer-Katalog): legt ein einmaliges wildes Ei dieser Art ins Bruthaus (Eierkiste). */
  readonly wildesEi?: SpielArt;
  /** E4 (Abenteuer-Katalog): legt einen persönlichen Alltagsbrief in die Post. */
  readonly brief?: { readonly absender: string; readonly stimme: StimmeId; readonly betreff: string; readonly text: string };
}

/**
 * Voraussetzung einer Szene oder Wahl (design/systeme/abenteuer.md), ausgewertet gegen `stand.ausfluege` (und bei
 * `jahreszeit` gegen die Woche, E1, bei `bannstuecke` gegen die Zahl der an der Werkbank gelösten Bannstücke, C12;
 * beides über die `Lage` in `voraussetzungen.ts`). Szenen-IDs beziehen sich auf `AUSFLUG_SZENEN`. `nicht` kehrt eine
 * Voraussetzung um (C12: ein Text oder eine Wahl nur, solange Grauschwinge nicht zur Ruhe gekommen ist).
 */
export type AusflugVoraussetzung =
  | { readonly art: 'erlebt'; readonly szene: string }
  | { readonly art: 'abgeschlossen'; readonly szene: string }
  | { readonly art: 'geruecht'; readonly geruecht: GeruechtId }
  | { readonly art: 'gegenstand'; readonly gegenstand: GegenstandId }
  | { readonly art: 'jahreszeit'; readonly jahreszeit: Jahreszeit }
  | { readonly art: 'bannstuecke'; readonly mindestens: number }
  | { readonly art: 'bannstueckGeloest'; readonly fundstueck: FundstueckId }
  | { readonly art: 'mindestPhase'; readonly phase: Lebensphase }
  /** Das Gestüt war schon in einer früheren Jahreszeit an diesem Ziel (Auftraggeber 2026-12-28). */
  | { readonly art: 'gegendBekannt'; readonly ziel: AusflugszielId }
  | { readonly art: 'nicht'; readonly voraussetzung: AusflugVoraussetzung };

/**
 * Probe einer Wahl (design/systeme/abenteuer.md, „Proben, sparsam“): eine kurze Fassung eines Minispiels mit Kulisse
 * (`PROBEN_KULISSEN`) und einer Schwierigkeit (Werte eines Bezugsdrachen, 0–100), oder „Karte lesen“ an der
 * Grabungsstelle einer Schatzsuche. In der Gruft steht keine Schwierigkeit: Grauschwinges Stärke richtet sich nach den
 * gelösten Bannstücken (`GRAUSCHWINGE_STAERKE`, C12).
 */
export type AusflugProbeDef =
  | { readonly art: 'disziplin'; readonly kulisse: Exclude<ProbenKulisse, 'gruft'>; readonly schwierigkeit: number }
  | { readonly art: 'disziplin'; readonly kulisse: 'gruft'; readonly schwierigkeit?: undefined }
  | { readonly art: 'karte' };

/**
 * Was eine Wahl öffnet, die nur manche Drachen haben (ADR 0032): ein Wesenszug (`WESEN_ZUEGE`) oder ein Wert, dessen
 * Ausprägung (0–100) mindestens `ab` erreicht. Ist sie nicht offen, sieht der Spieler sie nicht.
 */
export type WahlOeffner =
  | { readonly art: 'wesen'; readonly zug: WesenZug }
  | { readonly art: 'wert'; readonly attribut: Leistungsattribut; readonly ab: number }
  | { readonly art: 'art'; readonly spielArt: SpielArt }
  | { readonly art: 'eigenheit'; readonly eigenheit: EigenheitId }
  | { readonly art: 'beschaeftigung'; readonly beschaeftigung: Beschaeftigung };

/**
 * Vermerk an einer vom Wert geöffneten Wahl, als Nebensatz nach „Weil“ (Platzhalter wie in den Szenen). Beim Wesenszug
 * steht dort sein Name (`WESEN_ZUG_NAMEN`): „Weil Funkel mutig ist.“
 */
export const WERT_OEFFNET_TEXTE = {
  staerke: '{name} stark genug ist', masse: '{name} schwer genug ist', panzerung: '{name} gut gepanzert ist',
  ausdauer: '{name} ausdauernd genug ist', geschwindigkeit: '{name} schnell genug ist', wendigkeit: '{name} wendig genug ist',
  odemKraft: '{name} feurig genug ist', odemReichweite: '{name} weit genug speit', praezision: '{name} genau genug zielt',
  konstitution: '{name} zäh genug ist',
} as const satisfies Readonly<Record<Leistungsattribut, string>>;

/**
 * Anmerkungen des Buchautors im Abenteuerbuch zu Wahlen, die ein Drache öffnet (ADR 0032, Spieltest 2, Nr. 16): Das
 * Buch spricht mit der Stimme dessen, der es schreibt, als Vermutung, nicht als Spielhinweis. `andererWeg` steht nach
 * dem Abschluss, wenn ein geöffneter Weg ungegangen blieb; `geoeffnet`, wenn das Gestüt einen geöffneten Weg gegangen
 * ist, und sagt, weshalb er möglich war. `{wer}` und `{weil}` je Wesenszug bzw. Wert. Vorläufig, abzunehmen.
 */
export const OEFFNER_ANMERKUNG = {
  andererWeg: 'Ich nehme an, dass {wer} hier auch einen anderen Weg gefunden hätte.',
  geoeffnet: 'Diesen Weg konnten wir nur gehen, weil unser Drache {weil}.',
  wesen: {
    mutig: { wer: 'ein mutiger Drache', weil: 'mutig war' },
    vorsichtig: { wer: 'ein vorsichtiger Drache', weil: 'vorsichtig war' },
    gelassen: { wer: 'ein gelassener Drache', weil: 'gelassen blieb' },
    ungestuem: { wer: 'ein ungestümer Drache', weil: 'ungestüm war' },
    ehrgeizig: { wer: 'ein ehrgeiziger Drache', weil: 'ehrgeizig war' },
    neugierig: { wer: 'ein neugieriger Drache', weil: 'neugierig war' },
  },
  wert: {
    staerke: { wer: 'ein starker Drache', weil: 'stark genug war' },
    masse: { wer: 'ein schwerer Drache', weil: 'schwer genug war' },
    panzerung: { wer: 'ein gut gepanzerter Drache', weil: 'gut gepanzert war' },
    ausdauer: { wer: 'ein ausdauernder Drache', weil: 'ausdauernd genug war' },
    geschwindigkeit: { wer: 'ein schneller Drache', weil: 'schnell genug war' },
    wendigkeit: { wer: 'ein wendiger Drache', weil: 'wendig genug war' },
    odemKraft: { wer: 'ein feuriger Drache', weil: 'feurig genug war' },
    odemReichweite: { wer: 'ein weit speiender Drache', weil: 'weit genug spie' },
    praezision: { wer: 'ein genau zielender Drache', weil: 'genau genug zielte' },
    konstitution: { wer: 'ein zäher Drache', weil: 'zäh genug war' },
  },
} as const satisfies {
  readonly andererWeg: string;
  readonly geoeffnet: string;
  readonly wesen: Readonly<Record<WesenZug, { readonly wer: string; readonly weil: string }>>;
  readonly wert: Readonly<Record<Leistungsattribut, { readonly wer: string; readonly weil: string }>>;
};

interface AusflugWahlBasis {
  readonly text: string;
  /** Nur für Drachen mit diesem Wesenszug oder Wert offen; sonst erscheint die Wahl nicht (fehlt = für alle). */
  readonly oeffnetDurch?: WahlOeffner;
  /** Verlangt einen flugfähigen Drachen (R5: für flugunfähige Drachen wie Lindwürmer ausgeblendet). */
  readonly brauchtFlug?: true;
  /** Ergebnis der Wahl; mit Probe das Ergebnis, wenn sie gelingt. */
  readonly ergebnis: AusflugErgebnisDef;
  /**
   * Nur möglich, wenn alle erfüllt sind (fehlt = immer möglich). Fehlt nur Ausrüstung, steht die Wahl gesperrt da
   * („Dafür fehlt euch …“); ist etwas anderes nicht erfüllt (Kette, Jahreszeit, Bannstücke), erscheint sie gar nicht
   * (`wahlErscheint`, C12).
   */
  readonly voraussetzungen?: readonly AusflugVoraussetzung[];
}

/**
 * Eine Wahlmöglichkeit, mit oder ohne Probe. Mit Probe gibt es ein zweites Ergebnis für das Scheitern (`misslungen`):
 * Es schließt nie ab, die Szene kommt also wieder (Scheitern ist nie endgültig).
 */
export type AusflugWahlDef = AusflugWahlBasis & (
  | { readonly probe?: undefined; readonly misslungen?: undefined }
  | { readonly probe: AusflugProbeDef; readonly misslungen: AusflugErgebnisDef }
);

/** Zwei bis vier Wahlmöglichkeiten je Szene (ADR 0032); mehr lässt der Typ nicht zu. */
export type AusflugWahlen =
  | readonly [AusflugWahlDef, AusflugWahlDef]
  | readonly [AusflugWahlDef, AusflugWahlDef, AusflugWahlDef]
  | readonly [AusflugWahlDef, AusflugWahlDef, AusflugWahlDef, AusflugWahlDef];

/** Stelle einer Wahl in ihrer Szene (`AusflugWahlen`). */
export type WahlIndex = 0 | 1 | 2 | 3;

/** Die Wahl an einer Stelle der Szene, oder `undefined`, wenn die Szene so viele nicht hat. */
export function wahlAn(def: AusflugSzeneDef, index: number): AusflugWahlDef | undefined {
  const liste: readonly AusflugWahlDef[] = def.wahl;
  return Number.isInteger(index) && index >= 0 ? liste[index] : undefined;
}

/** Bildet jede Wahl ab und behält ihre Zahl (`map` auf einem Tupel liefert für den Typ nur eine Liste). */
export function bildeWahlenAb(w: AusflugWahlen, f: (x: AusflugWahlDef) => AusflugWahlDef): AusflugWahlen {
  return w.map(f) as readonly AusflugWahlDef[] as AusflugWahlen;
}

/**
 * Ausklang nach einer Probe mitten in einer Kette (K9): eine kurze Szene am selben Tag, die den Tag rund abschließt
 * (Rückweg, Blick auf das Gefundene, ein Satz zur nächsten Station). Sie folgt auf die Probe, ob sie gelingt oder
 * misslingt; ihr Text richtet sich danach, ob die Station nun abgeschlossen ist. Ihre Wahlen haben kein Gewicht:
 * Keine schließt ab (Test), der Ausklang kommt also nach jedem neuen Versuch wieder.
 */
export interface ProbenAusklang {
  /** ID der Szene (gespeichert in `stand.ausfluege.erlebt`). */
  readonly id: string;
  readonly titel: string;
  /**
   * Text, wenn die Probe gelungen und die Station abgeschlossen ist. Fehlt er, folgt der Ausklang nur auf das
   * Misslingen: Gelungen geht der Tag mit der nächsten Station weiter.
   */
  readonly gelungen?: string;
  /** Text, wenn die Probe misslungen ist. */
  readonly misslungen: string;
  /** Vorhandenes Szenenbild des Orts, an dem der Ausklang spielt (Schlüssel unter `ausfluege/`); fehlt = eigenes Bild. */
  readonly bild?: string;
  readonly wahl: AusflugWahlen;
}

/**
 * Szene und Verknüpfung eines Ausklangs: Die Wahlen mit Probe der Station nennen ihn als Folgeszene (gelungen und
 * misslungen), ebenso abschließende Öffner-Wahlen ohne Probe (R6, z. B. `horn-windscharte`); seine Szene zeigt nach
 * abgeschlossener Station den Text `gelungen` (`textJe`). Ohne Ausklang bleibt alles, wie es ist.
 */
export function mitAusklang(
  station: { readonly id: string; readonly ziel: AusflugszielId; readonly ausklang?: ProbenAusklang },
  wahl: AusflugWahlen,
): { readonly wahl: AusflugWahlen; readonly szenen: readonly AusflugSzeneDef[] } {
  const a = station.ausklang;
  if (!a) return { wahl, szenen: [] };
  const folge = (w: AusflugWahlDef): AusflugWahlDef => {
    if (w.probe) return { ...w, ergebnis: a.gelungen ? { ...w.ergebnis, folge: a.id } : w.ergebnis, misslungen: { ...w.misslungen, folge: a.id } };
    if (a.gelungen && w.oeffnetDurch && w.ergebnis.schliesstAb && w.ergebnis.folge === undefined) {
      return { ...w, ergebnis: { ...w.ergebnis, folge: a.id } };
    }
    return w;
  };
  return {
    wahl: bildeWahlenAb(wahl, folge),
    szenen: [{
      id: a.id, ziel: station.ziel, titel: a.titel, text: a.misslungen, nurUeberSpur: true,
      ...(a.bild ? { bild: a.bild } : {}),
      ...(a.gelungen ? { textJe: [{ wenn: [{ art: 'abgeschlossen' as const, szene: station.id }], text: a.gelungen }] } : {}),
      wahl: a.wahl,
    }],
  };
}

export interface AusflugSzeneDef {
  readonly id: string;
  readonly ziel: AusflugszielId;
  readonly titel: string;
  readonly text: string;
  /**
   * Andere Fassungen des Szenentexts je Lage (C12, z. B. die Gruft vor den Bannstücken): Die erste, deren
   * Voraussetzungen erfüllt sind, ersetzt `text`; keine passt, gilt `text`. Die Wahlen bleiben dieselben; das Bild
   * auch, außer die Fassung nennt ein eigenes (`SzenenTextFassung.bild`, K10).
   */
  readonly textJe?: readonly SzenenTextFassung[];
  /** Szenenbild dieser Szene, wenn sie an einem schon gemalten Ort spielt (Schlüssel unter `ausfluege/`); fehlt = `id`. */
  readonly bild?: string;
  /**
   * Gerücht, von dem der Szenentext selbst erzählt (K10: Odila von der stummen Glocke): Das Gestüt hört es mit jeder
   * Wahl der Szene, vor dem Gerücht der Wahl (`AusflugErgebnisDef.geruecht`).
   */
  readonly erzaehlt?: GeruechtId;
  /** Passende Drachen erleben die Szene öfter (Gewicht `AUSFLUG.passendGewicht` je Treffer). */
  readonly passtZu?: {
    readonly eigenheiten?: readonly EigenheitId[];
    readonly arten?: readonly ArtId[];
    readonly wesen?: readonly WesenZug[];
    readonly beschaeftigung?: readonly Beschaeftigung[];
  };
  /** Die Szene kommt nur vor, wenn alle erfüllt sind (fehlt = immer). */
  readonly voraussetzungen?: readonly AusflugVoraussetzung[];
  /**
   * Ist die Szene möglich, kommt sie am Ziel vor allen anderen (Schritte der Schatzsuchen, Stationen der Abenteuer,
   * was ein Schlüssel der Werkbank öffnet): Wer mit Gerücht und Ausrüstung kommt, findet die Fortsetzung.
   */
  readonly vorrang?: true;
  /** Erscheint nicht bei gewöhnlichen Ausflügen, sondern nur gezielt über „Gerücht nachgehen“ (Entscheidung 2026-11-25). */
  readonly nurUeberSpur?: true;
  readonly wahl: AusflugWahlen;
}

/** Eine andere Fassung des Szenentexts, solange ihre Voraussetzungen erfüllt sind (`AusflugSzeneDef.textJe`). */
export interface SzenenTextFassung {
  readonly wenn: readonly AusflugVoraussetzung[];
  readonly text: string;
  /**
   * Eigenes Szenenbild dieser Fassung (Schlüssel unter `ausfluege/`), wenn das Bild der Szene nicht mehr zum Text passt
   * (K10: der Burghof ohne den Fahlen); fehlt = Bild der Szene.
   */
  readonly bild?: string;
}

/** Voraussetzung „nur in dieser Jahreszeit“ (Sperrgrund in `szeneFehlt`: „Erst im Winter.“). */
export function nurIm(jahreszeit: Jahreszeit): AusflugVoraussetzung {
  return { art: 'jahreszeit', jahreszeit };
}

/** Im Winter: für Szenen auf Schnee und Eis und für die Winterfassung eines Szenentexts (`textJe`). */
export const IM_WINTER: AusflugVoraussetzung = nurIm('winter');

/** Voraussetzung „nicht in dieser Jahreszeit“ (Sperrgrund in `szeneFehlt`). */
export function nichtIm(jahreszeit: Jahreszeit): AusflugVoraussetzung {
  return { art: 'nicht', voraussetzung: { art: 'jahreszeit', jahreszeit } };
}

/**
 * Voraussetzung freier Szenen, die in die Questreihe um Grauschwinge führen (Auftraggeber 2026-12-28): Der erste
 * Ausflug in eine Gegend stößt nie auf sie, und in der ersten Jahreszeit eines Gestüts kommt sie gar nicht vor.
 */
function gegendBekannt(ziel: AusflugszielId): AusflugVoraussetzung {
  return { art: 'gegendBekannt', ziel };
}

const S = (d: AusflugSzeneDef): AusflugSzeneDef => d;

/**
 * Alltägliche Szenen, höchstens an Lebensphase, Jahreszeit (was es nur dann gibt, etwa Pilze im Herbst) oder `gegendBekannt` gebunden: je drei bis vier an den vier Zielen zu Fuß, je zwei an den beiden Zielen im
 * Flug. Einige Wahlen bringen ein Gerücht, das eine Schatzsuche ankündigt oder ihre Karte ergänzt (vorläufig).
 */
export const ALLTAGSSZENEN: readonly AusflugSzeneDef[] = [
  // ------------------------------------------------------------ Wald
  S({
    id: 'wald-pilze', ziel: 'wald', titel: 'Die Lichtung mit den Pilzen',
    text: 'Mitten im Wald liegt eine Lichtung voller Pilze. {name} schnuppert und stupst einen roten Hut mit der Schnauze an.',
    passtZu: { wesen: ['neugierig'] },
    voraussetzungen: [nurIm('herbst')],
    wahl: [
      {
        text: '{name} schnuppern lassen',
        // Kleeblatt: Idee des Auftraggebers vom 2026-11-17; Fundort und Text vorläufig, abzunehmen
        ergebnis: {
          text: 'Unter den Pilzen findet {name} eine Handvoll Waldbeeren und schnuppert an einem vierblättrigen Kleeblatt. Die Beeren frisst {er}, das Kleeblatt nehmt ihr mit.',
          futter: 8, stimmung: 1, bindung: 1, gluecksbringer: 'kleeblatt',
        },
      },
      {
        text: 'Gemeinsam Pilze sammeln',
        ergebnis: { text: 'Ihr füllt einen ganzen Korb. Die Köchin im Dorf zahlt gut dafür, und {name} bekommt eine Brotkruste.', gold: 15, bindung: 0.5 },
      },
    ],
  }),
  S({
    id: 'wald-bach', ziel: 'wald', titel: 'Der Bach im Wald',
    text: 'Zwischen runden Steinen gluckert ein schmaler Waldbach. {name} legt den Kopf schief und lauscht, als hätte das Wasser etwas gesagt.',
    passtZu: { wesen: ['gelassen', 'ungestuem'], beschaeftigung: ['schwimmen'] },
    wahl: [
      {
        text: 'Dem Bach lauschen',
        ergebnis: { text: 'Ihr setzt euch auf einen Stein und hört zu. Nach einer Weile gluckert {name} leise zurück.', bindung: 1.5, stimmung: 1 },
      },
      {
        text: 'Einen Damm bauen',
        ergebnis: { text: 'Du schichtest Steine, und {name} schleppt Äste herbei. Der letzte ist so dick, dass der ganze Damm davonschwimmt. {name} schaut ihm verdutzt nach.', stimmung: 2, bindung: 1 },
      },
      {
        text: '{name} hinüberspringen lassen',
        ergebnis: { text: '{name} springt von Stein zu Stein und landet fast immer trocken. Beim letzten Satz spritzt es bis zu dir.', stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 0.5 } },
      },
    ],
  }),
  S({
    id: 'wald-eichhoernchen', ziel: 'wald', titel: 'Ein frecher Gast',
    text: 'Ein Eichhörnchen schimpft {name|deinen Drachen} von einem Ast aus an. {name} legt den Kopf schief und schaut fragend zu dir.',
    passtZu: { eigenheiten: ['schmetterlingsjaeger', 'draufgaenger'], beschaeftigung: ['spielen'] },
    wahl: [
      {
        text: 'Spielen lassen',
        ergebnis: { text: '{name} jagt das Eichhörnchen um den Baum und erwischt es nie. Ihr kommt außer Atem und bester Laune heim.', stimmung: 2, bindung: 1, aufdecken: 0.4 },
      },
      {
        text: 'Ruhig weitergehen',
        ergebnis: { text: 'Ihr geht weiter. {name} bleibt dicht an deiner Seite und schaut nur einmal zurück.', bindung: 1.5 },
      },
    ],
  }),
  S({
    id: 'wald-baumstamm', ziel: 'wald', titel: 'Der umgestürzte Baum',
    text: 'Ein umgestürzter Baum versperrt den Pfad. {name} prüft den Stamm mit einer Pranke und schaut dich an.',
    passtZu: { wesen: ['mutig', 'ungestuem'], beschaeftigung: ['graben'] },
    wahl: [
      {
        text: 'Den Stamm beiseiteschieben lassen',
        ergebnis: {
          text: 'Mit einem Ruck schiebt {name} den Stamm vom Weg. Der Förster bedankt sich mit Münzen und erzählt, die alte Köhlerin habe vor ihrem Wegzug etwas im Wald vergraben.',
          gold: 10, bindung: 0.5, erschoepfung: 0.03, geruecht: 'koehlerin',
        },
      },
      {
        text: 'Einen anderen Weg suchen',
        ergebnis: {
          text: 'Der Umweg führt an einer verlassenen Köhlerhütte vorbei. Der Förster kommt vorbei und erzählt, die alte Köhlerin habe etwas im Wald vergraben. Im Bachkies findet {name} grünes Glas.',
          fundstueck: 'bachglas', bindung: 1, geruecht: 'koehlerin',
        },
      },
    ],
  }),
  S({
    id: 'wald-vogelsang', ziel: 'wald', titel: 'Der Kreis ohne Vogelsang',
    voraussetzungen: [gegendBekannt('wald')],
    text: 'Unter den alten Buchen wird es plötzlich still. Kein Vogel singt, und auf den Farnen und Wurzeln schimmert ein feiner Schleier aus Reif. {name} hebt den Kopf und wittert.',
    passtZu: { wesen: ['vorsichtig', 'neugierig'] },
    wahl: [
      {
        text: 'Still weitergehen',
        ergebnis: { text: 'Ihr geht schweigend aus der Kälte zurück in den hellen Wald. Erst am Waldrand schüttelt {name} den Frost aus den Schuppen.', bindung: 1.5, aufdecken: 0.3 },
      },
      {
        text: 'Den Reif prüfen',
        ergebnis: { text: 'Der Reif ist trocken wie Staub und schmilzt an deiner Hand nicht. Weiter drin im stillen Kreis steht eine uralte Eiche, zwischen deren Wurzeln etwas aus angelaufenem Messing schimmert.', stimmung: 1, bindung: 1, geruecht: 'namensband' },
      },
    ],
  }),
  // ------------------------------------------------------------ Küste
  S({
    id: 'kueste-ebbe', ziel: 'kueste', titel: 'Ebbe am Strand',
    text: 'Das Meer hat sich weit zurückgezogen. In den Pfützen zappeln kleine Fische, und {name} trippelt aufgeregt hin und her.',
    passtZu: { beschaeftigung: ['schwimmen'], eigenheiten: ['naschkatze'] },
    wahl: [
      {
        text: 'Fische fangen lassen',
        ergebnis: { text: '{name} zielt und schnappt in die Pfützen, bis kaum ein Fisch danebengeht. Den Fang trägst du im Eimer heim, genug für ein paar Tage.', futter: 12, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 0.5 } },
      },
      {
        text: 'Muscheln suchen',
        ergebnis: { text: 'Zwischen den Steinen findet ihr eine Muschel, die wie Perlmutt schimmert. {name} betrachtet sie lange.', fundstueck: 'kuestenmuschel', aufdecken: 0.3, bindung: 1 },
      },
    ],
  }),
  S({
    id: 'kueste-wellen', ziel: 'kueste', titel: 'Die großen Wellen',
    text: 'Hohe Wellen rollen an den Strand. {name} steht am Wasser und lässt sich die Gischt ins Gesicht wehen.',
    passtZu: { wesen: ['mutig'], beschaeftigung: ['schwimmen'] },
    voraussetzungen: [nichtIm('winter')],
    wahl: [
      {
        text: 'Mit in die Wellen gehen',
        ergebnis: { text: 'Ihr springt gemeinsam in die Brandung. Ihr seid nass bis auf die Knochen, aber {name} strahlt.', bindung: 2, stimmung: 2, erschoepfung: 0.03 },
      },
      {
        text: 'Am Ufer bleiben und zuschauen',
        ergebnis: {
          text: 'Ihr sitzt im warmen Sand und schaut den Wellen zu. Ein Muschelsammler singt ein altes Lied von der Nebelkönigin und ihrer Krone. Irgendwann legt {name} den Kopf auf deine Knie.',
          bindung: 1.5, stimmung: 1, geruecht: 'nebellied',
        },
      },
    ],
  }),
  S({
    id: 'kueste-fischer', ziel: 'kueste', titel: 'Der alte Fischer',
    text: 'Am Steg flickt ein alter Fischer seine Netze. Er wirft {name|deinem Drachen} einen misstrauischen Blick zu.',
    passtZu: { wesen: ['vorsichtig', 'gelassen'] },
    wahl: [
      {
        text: 'Beim Netzeschleppen helfen',
        ergebnis: {
          text: '{name} zieht die schweren Netze ans Ufer. Der Fischer brummt zufrieden, gibt euch Fisch mit und zeigt auf ein Wrack draußen in der Bucht.',
          futter: 10, erfahrung: { disziplin: 'rennen', wert: 0.5 }, erschoepfung: 0.02, geruecht: 'wrack',
        },
      },
      {
        text: 'Nach Geschichten fragen',
        ergebnis: {
          text: 'Der Fischer erzählt von Seedrachen aus seiner Jugend und von einem Wrack draußen in der Bucht. {name} hört zu, als verstünde {er} jedes Wort.',
          bindung: 1, aufdecken: 0.35, geruecht: 'wrack',
        },
      },
    ],
  }),
  S({
    id: 'kueste-strandgut', ziel: 'kueste', titel: 'Die Strandgutsammlerin',
    voraussetzungen: [gegendBekannt('kueste')],
    text: 'Eine alte Frau liest grüne Glasschwimmer zwischen Treibholz auf. Sie winkt {name|deinem Drachen} zu und deutet hinüber zum schmalen Leuchtturm auf der Landzunge.',
    passtZu: { eigenheiten: ['gesellig'], wesen: ['gelassen', 'neugierig'] },
    wahl: [
      {
        text: 'Den Korb tragen helfen',
        ergebnis: { text: '{name} hebt den Weidenkorb vorsichtig mit den Zähnen auf den Felsen. Die Alte schenkt euch zwei geräucherte Sprotten.', futter: 8, bindung: 1.5 },
      },
      {
        text: 'Nach dem Leuchtturm fragen',
        ergebnis: { text: '„Dort drüben brennt manchmal ein Licht“, murmelt sie, „aber das Öl wärmt niemanden.“ {name} schaut lange übers Wasser.', bindung: 1, stimmung: 1, aufdecken: 0.3, geruecht: 'laterne' },
      },
    ],
  }),
  S({
    id: 'kueste-duenen', ziel: 'kueste', titel: 'Wind über den Dünen',
    text: 'Warmer Seewind streicht durch das hohe Strandgras. {name} schnuppert an der salzigen Luft und reckt den Kopf gegen die Böen.',
    passtZu: { wesen: ['gelassen', 'neugierig'], beschaeftigung: ['fliegen'] },
    voraussetzungen: [nichtIm('winter')],
    wahl: [
      {
        text: 'Gegen den Wind anlaufen',
        ergebnis: { text: '{name} stemmt sich in die Böen und jagt den Kamm der Düne entlang. Der Sand stiebt unter den Pranken.', stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 0.5 }, erschoepfung: 0.02 },
      },
      {
        text: 'Im Windschatten rasten',
        ergebnis: { text: 'Hinter der höchsten Düne ist es warm und still. {name} rollt sich neben dir im Sand zusammen.', bindung: 1.5, stimmung: 1, aufdecken: 0.3 },
      },
      {
        text: 'Auf dem Aufwind kreisen',
        oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 45 },
        brauchtFlug: true,
        ergebnis: { text: '{name} hebt lautlos vom Dünenkamm ab und hält sich sicher im Aufwind. Vom Strand aus sieht es mühelos aus.', bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, stimmung: 1 },
      },
    ],
  }),
  S({
    id: 'kueste-gezeitenbecken', ziel: 'kueste', titel: 'Die stillen Gezeitenbecken',
    text: 'Zwischen dunklen Uferfelsen hat die Flut klare Becken zurückgelassen. Winzige Krebse huschen über helle Kiesel, und {name} beugt sich neugierig über den Rand.',
    passtZu: { wesen: ['neugierig', 'vorsichtig'], beschaeftigung: ['schwimmen'] },
    wahl: [
      {
        text: 'Die Krebse beobachten',
        ergebnis: { text: '{name} verfolgt jeden Krebs mit ruhigem Blick und berührt das Wasser nur mit der Nasenspitze. Die Ruhe tut euch beiden gut.', bindung: 1.5, aufdecken: 0.4 },
      },
      {
        text: 'Nach Bernstein suchen',
        ergebnis: { text: 'Zwischen angeschwemmtem Tang glänzen ein paar kleine Stücke Bernstein. Ein Händler am Hafen zahlt dir dafür gutes Silber.', gold: 14, stimmung: 1 },
      },
      {
        text: 'Einen Seestern zurücksetzen',
        oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
        ergebnis: { text: '{name} hebt den gestrandeten Seestern sacht mit einer Kralle auf und legt ihn in das tiefste Becken. Danach schaut {er} stolz zu dir auf.', bindung: 2, stimmung: 2 },
      },
    ],
  }),
  // ------------------------------------------------------------ Bergsee
  S({
    id: 'bergsee-spiegel', ziel: 'bergsee', titel: 'Spiegelglattes Wasser',
    text: 'Der Bergsee liegt ganz still. {name} beugt sich über das Wasser und betrachtet das eigene Spiegelbild.',
    passtZu: { eigenheiten: ['eitel', 'angeber'] },
    wahl: [
      {
        text: '{name} sich bewundern lassen',
        ergebnis: { text: '{name} dreht sich hin und her und kann sich kaum sattsehen. Für den nächsten Auftritt ist {er} jedenfalls bester Laune.', stimmung: 2, aufdecken: 0.5, erfahrung: { disziplin: 'schau', wert: 0.5 } },
      },
      {
        text: 'Steine übers Wasser hüpfen lassen',
        voraussetzungen: [nichtIm('winter')],
        ergebnis: { text: 'Dein Stein hüpft fünfmal. {name} zielt mit einem Felsbrocken auf deinen letzten Ring im Wasser und trifft. Es spritzt gewaltig, und ihr lacht beide.', stimmung: 1, bindung: 1.5, erfahrung: { disziplin: 'zielschiessen', wert: 0.5 } },
      },
      {
        text: 'Über das Eis schlittern',
        voraussetzungen: [IM_WINTER],
        ergebnis: { text: '{name} setzt eine Pranke auf das Eis am flachen Ufer und rutscht auf dem Bauch davon. Du schlitterst hinterher, und ihr landet lachend im Schnee.', stimmung: 1, bindung: 1.5, erfahrung: { disziplin: 'rennen', wert: 0.5 } },
      },
    ],
  }),
  S({
    id: 'bergsee-bad', ziel: 'bergsee', titel: 'Ein Bad im kalten Wasser',
    text: 'Das Wasser ist eiskalt und klar bis auf den Grund. {name} hält eine Kralle hinein und zieht sie schnell wieder zurück.',
    passtZu: { beschaeftigung: ['schwimmen', 'sonnenbaden'], eigenheiten: ['sonnenanbeter', 'schnarcher'] },
    voraussetzungen: [nichtIm('winter')],
    wahl: [
      {
        text: 'Gemeinsam hineinspringen',
        ergebnis: { text: 'Ihr schwimmt bis zur kleinen Insel und zurück. Danach zittert ihr beide, aber {name} weicht dir nicht von der Seite.', bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, erschoepfung: 0.03 },
      },
      {
        text: 'Sich auf den Felsen sonnen',
        ergebnis: {
          text: 'Ihr macht es euch auf den Felsen in der Sonne bequem. {name} döst, und ein Holzsammler erzählt dir von der Köhlerin und ihrem Meiler.',
          stimmung: 1, bindung: 1, aufdecken: 0.4, geruecht: 'meilerquelle',
        },
      },
    ],
  }),
  S({
    id: 'bergsee-kristall', ziel: 'bergsee', titel: 'Am Geröllhang',
    text: 'Am Hang über dem See funkelt etwas zwischen den Steinen. {name} hat es zuerst gesehen und scharrt schon.',
    passtZu: { beschaeftigung: ['graben'], wesen: ['neugierig'] },
    wahl: [
      {
        text: 'Graben lassen und behalten',
        ergebnis: { text: '{name} gräbt einen faustgroßen Bergkristall aus. Er bekommt einen Ehrenplatz in der Box.', fundstueck: 'bergkristall', bindung: 1, stimmung: 1 },
      },
      {
        text: 'Den Kristall dem Händler bringen',
        ergebnis: { text: 'Der Händler zahlt einen guten Preis für den Kristall. {name} schaut ihm ein bisschen wehmütig nach.', gold: 25 },
      },
    ],
  }),
  S({
    id: 'bergsee-einsiedelei', ziel: 'bergsee', titel: 'Rauch über der Einsiedelei',
    voraussetzungen: [gegendBekannt('bergsee')],
    text: 'Über dem steilen Ufer steigt aus einer kleinen Steinhütte ein dünner Faden Rauch auf. Auf dem Schindeldach sitzt eine einzelne schwarze Dohle und mustert {name|deinen Drachen}.',
    passtZu: { wesen: ['vorsichtig', 'neugierig'], eigenheiten: ['gesellig'] },
    wahl: [
      {
        text: 'Leise näher herangehen',
        ergebnis: { text: 'Hinter den Kiefern schlägt kurz eine hölzerne Tür, dann bleibt es still. Die Dohle wirft {name|deinem Drachen} eine blanke Nadel aus Messing vor die Krallen.', fundstueck: 'messingnadel', bindung: 1.5, aufdecken: 0.3 },
      },
      {
        text: 'Vom Ufer aus grüßen',
        ergebnis: { text: 'Die Dohle krächzt vom First, und eine ältere Frau winkt aus dem Fenster. Jeder im Dorf kennt sie: Es ist Odila, die Chronistin der alten Drachenreiter. {name} schnaubt freundlich.', bindung: 1.5, stimmung: 1, geruecht: 'odila' },
      },
    ],
  }),
  // ------------------------------------------------------------ Ruinen
  S({
    id: 'ruinen-turm', ziel: 'ruinen', titel: 'Der alte Wachturm',
    text: 'Von der Burg steht nur noch ein halber Turm. Drinnen ist es dunkel, und es riecht nach altem Stein.',
    passtZu: { wesen: ['mutig', 'neugierig'] },
    wahl: [
      {
        text: 'Hinaufsteigen',
        ergebnis: { text: 'Oben weht der Wind, und ihr seht bis zum Gestüt. {name} schnuppert in die Brise und reckt den Hals weit über die Brüstung.', bindung: 1.5, erfahrung: { disziplin: 'rennen', wert: 0.5 } },
      },
      {
        text: 'Im Schutt stöbern',
        ergebnis: { text: 'Unter dem Schutt liegt eine alte Münze mit einem Drachenkopf. {name} hat sie mit der Schnauze freigeschoben.', gold: 8, fundstueck: 'drachenmuenze' },
      },
    ],
  }),
  S({
    id: 'ruinen-mosaik', ziel: 'ruinen', titel: 'Das Mosaik im Burghof',
    text: 'Unter dem Moos im Burghof schimmert ein Mosaik. Es zeigt einen Drachen mit ausgebreiteten Flügeln, umringt von Menschen.',
    passtZu: { eigenheiten: ['sternengucker', 'angeber'] },
    wahl: [
      {
        text: 'Das Moos wegkratzen',
        ergebnis: {
          text: 'Unter dem Moos kommt eine Inschrift zum Vorschein. Sie erzählt vom Helm des letzten Drachenreiters, der unter der Burg liegen soll. {name} hebt den Kopf wie der Drache im Stein.',
          aufdecken: 0.4, stimmung: 1, erfahrung: { disziplin: 'schau', wert: 1 }, geruecht: 'drachenreiter',
        },
      },
      {
        text: 'Abzeichnen und weiterziehen',
        ergebnis: {
          text: 'Du zeichnest Bild und Inschrift ab. Zu Hause liest du sie in Ruhe: Sie erzählt vom Helm des letzten Drachenreiters, der unter der Burg liegen soll. {name} schaut das Blatt oft an.',
          fundstueck: 'mosaikzeichnung', bindung: 1, geruecht: 'drachenreiter',
        },
      },
    ],
  }),
  S({
    id: 'ruinen-gewitter', ziel: 'ruinen', titel: 'Gewitter über den Ruinen',
    text: 'Plötzlich zieht ein Gewitter auf. Der erste Donner rollt über die Mauern, und {name} drückt sich eng an dich.',
    textJe: [{ wenn: [IM_WINTER], text: 'Plötzlich zieht ein Wintergewitter auf. Der erste Donner rollt über die verschneiten Mauern, und {name} drückt sich eng an dich.' }],
    passtZu: { wesen: ['vorsichtig'], eigenheiten: ['lampenfieber', 'anhaenglich'] },
    wahl: [
      {
        text: 'Unter dem Torbogen Schutz suchen',
        ergebnis: { text: 'Ihr wartet dicht beieinander, bis das Gewitter vorbei ist. Nach jedem Donner wird {name} ein bisschen ruhiger.', bindung: 2.5 },
      },
      {
        text: 'Schnell nach Hause laufen',
        ergebnis: { text: 'Ihr rennt durch Wind und Wetter und kommt lachend und klatschnass im Stall an.', stimmung: 1, bindung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, erschoepfung: 0.03 },
      },
    ],
  }),
  S({
    id: 'ruinen-warme-steine', ziel: 'ruinen', titel: 'Warme Steine',
    text: 'Die Mauern der Ruine haben die Mittagssonne gespeichert. {name} legt sich bäuchlings auf die warmen Steine und seufzt.',
    textJe: [{ wenn: [IM_WINTER], text: 'Ringsum liegt Schnee, doch vor der Südmauer hat ihn die Sonne weggetaut. {name} legt sich bäuchlings auf die warmen Steine und seufzt.' }],
    passtZu: { arten: ['glutdrache'], beschaeftigung: ['sonnenbaden'], eigenheiten: ['sonnenanbeter', 'faulpelz'] },
    wahl: [
      {
        text: 'Liegen lassen',
        ergebnis: { text: 'Eine ganze Stunde rührt sich {name} nicht. Danach ist {er} so zufrieden wie lange nicht.', stimmung: 2, bindung: 1, aufdecken: 0.4 },
      },
      {
        text: 'Mit einem Stock spielen',
        ergebnis: { text: 'Du wirfst einen Stock über den Burghof. {name} bringt ihn zurück. Meistens jedenfalls.', bindung: 1.5, stimmung: 1 },
      },
    ],
  }),
  S({
    id: 'ruinen-dohlen', ziel: 'ruinen', titel: 'Dohlen im Glockenstuhl',
    voraussetzungen: [gegendBekannt('ruinen')],
    text: 'Oben im zerbrochenen Giebel der Burgkapelle hängt eine große, stumme Glocke. Zwei schwarze Dohlen hüpfen über das Balkenwerk und krächzen auf {name|deinen Drachen} hinab.',
    passtZu: { wesen: ['neugierig', 'gelassen'], eigenheiten: ['sternengucker'] },
    wahl: [
      {
        text: 'Hinauf zu den Dohlen',
        ergebnis: { text: 'Die Dohlen flattern erst auf, dann setzt sich eine keck auf das Horn von {name|deinem Drachen}. In der Kapelle schimmert Moos.', bindung: 1.5, stimmung: 1, aufdecken: 0.3 },
      },
      {
        text: 'In die Kapelle blicken',
        ergebnis: { text: 'Der Wind streicht durch die leeren Bögen, doch die Glocke rührt sich nicht, und feiner Reif liegt auf den Steinen. {name} findet ein glattes Stück Kupfer.', fundstueck: 'gruenesKupfer', bindung: 1, geruecht: 'glocke' },
      },
    ],
  }),
  // ------------------------------------------------------------ Wolkenkamm (reitend)
  S({
    id: 'wolkenkamm-aufstieg', ziel: 'wolkenkamm', titel: 'Über den Wolken',
    text: 'Du sitzt auf dem Rücken von {name|deinem Drachen}, und ihr steigt durch die Wolken. Oben liegt ein weißes Meer in der Sonne.',
    passtZu: { wesen: ['ehrgeizig', 'mutig'], beschaeftigung: ['fliegen'] },
    wahl: [
      {
        text: 'Höher steigen',
        ergebnis: {
          text: '{name} schraubt sich höher, bis dir die Ohren knacken. Tief unten liegen die Ruinen, und im alten Burggraben zeigt sich ein Muster, das man vom Boden aus nie sieht.',
          bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1.5 }, erschoepfung: 0.05, geruecht: 'burggraben',
        },
      },
      {
        text: 'Über das Wolkenmeer gleiten',
        ergebnis: { text: 'Ihr gleitet lange und ganz still über die Wolken. Kein Laut ist zu hören außer dem Wind.', bindung: 2.5, stimmung: 1 },
      },
    ],
  }),
  S({
    id: 'wolkenkamm-horst', ziel: 'wolkenkamm', titel: 'Der verlassene Horst',
    text: 'Auf einem Felsvorsprung liegt ein alter Drachenhorst aus Ästen und Knochen. Hier hat lange niemand mehr gewohnt.',
    passtZu: { arten: ['wyvern'], wesen: ['neugierig'] },
    wahl: [
      {
        text: 'Landen und nachsehen',
        ergebnis: {
          text: 'Im Horst liegt eine riesige Schuppe, älter als jeder Stein. Hier oben muss noch ein uralter Wilddrache leben. {name} schnuppert lange daran.',
          fundstueck: 'alteDrachenschuppe', aufdecken: 0.3, bindung: 1, geruecht: 'wilddrache',
        },
      },
      {
        text: 'Weiterfliegen',
        ergebnis: { text: 'Ihr umkreist den Horst einmal und fliegt weiter. Zum Abschied trifft {name} mit einem Feuerstoß genau die Spitze der Felsnadel daneben.', stimmung: 2, bindung: 1.5, erfahrung: { disziplin: 'zielschiessen', wert: 1 } },
      },
    ],
  }),
  S({
    id: 'wolkenkamm-abdruck', ziel: 'wolkenkamm', titel: 'Abdruck im Schnee',
    text: 'Auf einem sonnigen Schneefeld hinter dem Grat liegt ein gewaltiger Abdruck. Vier tiefe Krallen, größer als ein ganzer Tisch. {name} tritt staunend an den Rand.',
    passtZu: { wesen: ['mutig', 'neugierig'], beschaeftigung: ['fliegen'] },
    wahl: [
      {
        text: 'Der Spur im Schnee folgen',
        ergebnis: {
          text: 'Die Spur zieht steil hinauf zur Wolkenwand und verliert sich im Wind. Hier oben muss noch ein uralter Wilddrache leben. {name} schnaubt aufgeregt.',
          bindung: 1.5, aufdecken: 0.3, geruecht: 'wilddrache',
        },
      },
      {
        text: 'Die Größe am Abdruck messen',
        ergebnis: {
          text: '{name} setzt eine Vorderpfote mitten in den Abdruck und wirkt darin wie ein Jungtier. Der alte Wilddrache auf diesem Kamm muss riesig sein.',
          bindung: 1, stimmung: 2, geruecht: 'wilddrache',
        },
      },
    ],
  }),
  S({
    id: 'wolkenkamm-aufwind', ziel: 'wolkenkamm', titel: 'Aufwind an der Steilwand',
    text: 'Die Mittagssonne wärmt die helle Felswand. Warme Luft steigt wie ein unsichtbarer Fluss am Grat hinauf, und {name} spürt den warmen Auftrieb unter sich.',
    passtZu: { wesen: ['ehrgeizig', 'mutig'], beschaeftigung: ['fliegen'] },
    wahl: [
      {
        text: 'Im Aufwind kreisen',
        ergebnis: { text: 'Ohne Hast trägt euch die warme Luft immer höher am Grat entlang. {name} legt sich elegant in jede Kurve.', bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 } },
      },
      {
        text: 'Am warmen Fels rasten',
        ergebnis: { text: 'Ihr landet auf einer sonnigen Platte hoch über dem Tal. {name} streckt sich wohlig in der Sonne und döst zufrieden.', stimmung: 2, bindung: 1.5 },
      },
      {
        text: 'Im Sturzflug am Grat entlang',
        oeffnetDurch: { art: 'wert', attribut: 'geschwindigkeit', ab: 55 },
        ergebnis: { text: '{name} zieht den Körper schmal zusammen und saust am Fels vorbei, ehe {er} vor der Wolkendecke scharf hochzieht. Der Wind pfeift dir in den Ohren.', bindung: 2, stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 1.5 }, erschoepfung: 0.03 },
      },
    ],
  }),
  S({
    id: 'wolkenkamm-gletscherbach', ziel: 'wolkenkamm', titel: 'Der klare Gletscherbach',
    text: 'Schmelzwasser rinnt über blanken Schiefer in ein flaches Becken voller Eisstücke. {name} senkt den Kopf und trinkt in langen Zügen.',
    passtZu: { wesen: ['gelassen', 'vorsichtig'], beschaeftigung: ['schwimmen'] },
    voraussetzungen: [nichtIm('winter')],
    wahl: [
      {
        text: 'Am Wasser verweilen',
        ergebnis: { text: 'Das Wasser ist eiskalt und klar. {name} schüttelt Tropfen aus den Schuppen, die in der Bergsonne glitzern.', stimmung: 2, bindung: 1.5, aufdecken: 0.3 },
      },
      {
        text: 'Bergkräuter pflücken',
        ergebnis: { text: 'Zwischen den Steinen wachsen würzige Alpenkräuter. Du packst ein Bündel ein, das im Stall noch lange duftet.', futter: 10, bindung: 1 },
      },
      {
        text: 'Mit Eisschollen spielen',
        oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
        ergebnis: { text: '{name} stupst eine Eisplatte quer über das Becken und schnappt nach dem Spritzer. Ein kleiner Fund bleibt aus, doch die Laune steigt gewaltig.', stimmung: 2, bindung: 1.5, erfahrung: { disziplin: 'zielschiessen', wert: 0.5 } },
      },
    ],
  }),
  S({
    id: 'wolkenkamm-adler', ziel: 'wolkenkamm', titel: 'Begegnung mit dem Steinadler',
    text: 'Ein großer Steinadler zieht weite Kreise über dem Kamm. Als {name} auf dem Grat landet, gleitet der Vogel näher und mustert euch furchtlos.',
    passtZu: { wesen: ['mutig', 'ehrgeizig'], eigenheiten: ['angeber', 'eitel'] },
    wahl: [
      {
        text: 'Sich stolz aufrichten',
        ergebnis: { text: '{name} richtet sich zu voller Größe auf und stößt ein tiefes Grollen aus. Der Adler ruft einmal hell und dreht respektvoll ab.', stimmung: 2, erfahrung: { disziplin: 'schau', wert: 1 }, bindung: 1 },
      },
      {
        text: 'Dem Adler den Himmel lassen',
        ergebnis: { text: 'Ihr bleibt ruhig am Boden, bis der Adler über den nächsten Gipfel zieht. {name} verfolgt seinen Flug mit wachem Blick.', bindung: 1.5, aufdecken: 0.4 },
      },
      {
        text: 'Funken in den Wind setzen',
        oeffnetDurch: { art: 'wert', attribut: 'praezision', ab: 50 },
        ergebnis: { text: '{name} schickt einen kleinen, präzisen Funkenbogen weit vor den Grat, ohne den Vogel zu erschrecken. Der Adler kreist noch einmal neugierig darüber.', bindung: 1.5, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 } },
      },
    ],
  }),
  // ------------------------------------------------------------ Nebelinseln (reitend)
  S({
    id: 'nebelinseln-landung', ziel: 'nebelinseln', titel: 'Landung im Nebel',
    text: 'Ihr fliegt übers Meer zu den Nebelinseln. Der Nebel ist so dicht, dass du kaum den Kopf von {name|deinem Drachen} siehst.',
    passtZu: { wesen: ['gelassen', 'vorsichtig'] },
    wahl: [
      {
        text: 'Vorsichtig tiefer gehen',
        ergebnis: {
          text: '{name} landet sanft neben einem alten Steinkreis. Auf dem größten Stein sind eine Krone und die Sterne über einer Klamm eingeritzt, wie am Wolkenkamm. Du klopfst {ihm} den Hals.',
          bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, geruecht: 'steinkreis',
        },
      },
      {
        text: 'Über den Nebel steigen',
        ergebnis: {
          text: 'Über dem Nebel ragen die Inseln aus dem Weiß. Auf der größten steht ein Steinkreis. Dir fällt die Sage von der Krone der Nebelkönigin und der Sternkarte am Wolkenkamm ein.',
          stimmung: 2, bindung: 1.5, geruecht: 'steinkreis',
        },
      },
    ],
  }),
  S({
    id: 'nebelinseln-moewen', ziel: 'nebelinseln', titel: 'Der Möwenfelsen',
    text: 'Auf einem Felsen brüten tausend Möwen. Als {name} landet, steigen sie kreischend auf.',
    passtZu: { eigenheiten: ['beschuetzer', 'fuersorglich', 'gesellig'] },
    voraussetzungen: [nichtIm('herbst'), nichtIm('winter')], // Brutzeit
    wahl: [
      {
        text: 'Still abwarten',
        ergebnis: { text: 'Ihr setzt euch still an den Rand. Nach und nach kehren die Möwen zurück. Eine landet sogar auf dem Schwanz von {name|deinem Drachen}.', bindung: 2, aufdecken: 0.4 },
      },
      {
        text: 'Am Strand nach Treibgut suchen',
        ergebnis: {
          text: 'Am Strand liegt eine alte Flaschenpost. Vom Zettel ist nur ein Satz über die Sandbank an der Küste zu lesen. Die grüne Flasche ist wunderschön.',
          fundstueck: 'flaschenpost', gold: 5, stimmung: 1, geruecht: 'flaschenpost',
        },
      },
    ],
  }),
  S({
    id: 'nebelinseln-lied', ziel: 'nebelinseln', titel: 'Das Lied im Steinkreis',
    voraussetzungen: [gegendBekannt('nebelinseln')],
    text: 'Weißer Seenebel zieht durch den alten Steinkreis. Durch runde Löcher in den hohen Steinen pfeift der Wind wie eine leise, tiefe Melodie, und {name} legt den Kopf schief.',
    passtZu: { wesen: ['gelassen', 'neugierig'], eigenheiten: ['sternengucker'] },
    wahl: [
      {
        text: 'Dem Wind im Kreis lauschen',
        ergebnis: { text: 'Zwischen dem Pfeifen der Steine klirren leise Saiten wie von einer alten Harfe. Hoch im Nebel gleitet kurz der Schatten eines wilden Wyvern vorbei. {name} summt leise mit.', bindung: 2, stimmung: 2, aufdecken: 0.3, geruecht: 'windharfe' },
      },
      {
        text: 'Die Steine näher betrachten',
        ergebnis: { text: 'Der Wind hat die Löcher über Jahrhunderte glatt geschliffen, und zwischen den Steinen hängen feine Salzkrusten. {name} schnuppert lange am kühlen Fels.', bindung: 1.5, erfahrung: { disziplin: 'schau', wert: 1 } },
      },
    ],
  }),
  S({
    id: 'nebelinseln-heide', ziel: 'nebelinseln', titel: 'Die Inselheide',
    text: 'Hinter den Klippen öffnet sich ein sanfter Hügel voller violetter Heide. Der Nebel hängt tief über dem Meer, doch hier oben wärmt blasse Sonne das Gras.',
    textJe: [{ wenn: [IM_WINTER], text: 'Hinter den Klippen öffnet sich ein sanfter Hügel voller Heide, überzuckert vom Schnee. Der Nebel hängt tief über dem Meer, doch hier oben scheint eine blasse Sonne.' }],
    passtZu: { wesen: ['gelassen', 'vorsichtig'], eigenheiten: ['sternengucker'] },
    voraussetzungen: [nichtIm('fruehling')], // die Heide blüht ab dem Sommer
    wahl: [
      {
        text: 'Durch die Heide streifen',
        ergebnis: { text: 'Der Boden federt unter euren Schritten, und das Kraut duftet herb. {name} schnauft zufrieden in den weichen Wind.', bindung: 2, stimmung: 2 },
      },
      {
        text: 'Heidekraut sammeln',
        ergebnis: { text: 'Du bindest ein duftendes Bündel Heidekraut fest. {name} trägt es stolz bis zum Abflug im Maul.', futter: 8, bindung: 1.5, aufdecken: 0.3 },
      },
      {
        text: 'Dem Nebelmeer zusehen',
        oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
        ergebnis: { text: 'Ihr sitzt lange nebeneinander auf dem Hügel, während unten der Nebel wie Watte vorbeizieht. Keine Eile, kein Lärm.', bindung: 2.5, stimmung: 1 },
      },
    ],
  }),
  S({
    id: 'nebelinseln-basalt', ziel: 'nebelinseln', titel: 'Die Basaltstufen',
    text: 'An der Ostseite der Insel fallen sechseckige Steinsäulen wie gewaltige Treppenstufen ins graue Meer ab. Gischt steigt zwischen den Fugen hoch, und {name} prüft vorsichtig den Halt.',
    passtZu: { wesen: ['mutig', 'ungestuem'], beschaeftigung: ['fliegen'] },
    wahl: [
      {
        text: 'Über die Stufen hinabklettern',
        ergebnis: { text: '{name} setzt jede Pranke sicher auf den feuchten Stein. Ganz unten glänzt die Brandung wie geschliffenes Silber.', bindung: 1.5, erfahrung: { disziplin: 'kampf', wert: 1 }, erschoepfung: 0.02 },
      },
      {
        text: 'An den Klippen entlangfliegen',
        ergebnis: { text: 'Ihr hebt von der höchsten Säule ab und gleitet dicht an der steilen Wand entlang. Die Meeresluft weckt jeden Muskel.', stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 1 } },
      },
      {
        text: 'Der Brandung unten trotzen',
        oeffnetDurch: { art: 'wert', attribut: 'konstitution', ab: 50 },
        ergebnis: { text: '{name} stemmt sich auf der untersten Stufe fest gegen die spritzende Gischt und weicht keinen Schritt zurück.', bindung: 2, stimmung: 1, erfahrung: { disziplin: 'kampf', wert: 1.5 } },
      },
    ],
  }),
  S({
    id: 'nebelinseln-lichtung', ziel: 'nebelinseln', titel: 'Sonne durch den Nebel',
    text: 'Plötzlich reißt die Nebeldecke über einer kleinen Bucht auf. Ein breiter Strahl Sonnenlicht fällt auf das stille Wasser, und {name} bleibt wie gebannt stehen.',
    passtZu: { eigenheiten: ['eitel', 'sternengucker'], wesen: ['neugierig'] },
    wahl: [
      {
        text: 'Im Lichtstrahl verweilen',
        ergebnis: { text: 'Die Schuppen von {name|deinem Drachen} leuchten im plötzlichen Licht wie Edelsteine. Selbst als der Nebel wieder dicht wird, hält die gute Stimmung an.', stimmung: 2, erfahrung: { disziplin: 'schau', wert: 1 }, bindung: 1.5 },
      },
      {
        text: 'Fische in der Bucht fangen',
        ergebnis: { text: 'Im hellen Wasser blitzen Schwärme kleiner Fische dicht unter der Oberfläche. {name} schnappt flink und füllt euren Proviantbeutel.', futter: 12, erfahrung: { disziplin: 'zielschiessen', wert: 0.5 } },
      },
      {
        text: 'Flach über das Wasser fliegen',
        oeffnetDurch: { art: 'wesen', zug: 'mutig' },
        ergebnis: { text: '{name} streicht so tief über das sonnige Wasser, dass der Luftzug feine Kreise zieht. Der Nebel schließt sich erst hinter euch wieder.', bindung: 2, stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 0.5 } },
      },
    ],
  }),
  // ------------------------------------------------------------ L5 Gerücht-Szenen (Paket 1)
  S({
    id: 'brunnen-geruecht', ziel: 'ruinen', titel: 'Ziegen an der Burgmauer',
    text: 'Eine Ziegenhirtin treibt ihre Herde in großem Bogen außen um die Burgmauer. In den offenen Hof will keines ihrer Tiere treten.',
    passtZu: { wesen: ['vorsichtig', 'neugierig'] },
    wahl: [
      {
        text: 'Die Hirtin ansprechen',
        ergebnis: {
          text: '„Im Brunnen jammert es, sobald es dunkel wird“, sagt sie. „Meine Großmutter hat es schon gehört. Die Ziegen wissen, warum sie nicht hineinwollen.“',
          bindung: 1, stimmung: 1, geruecht: 'burgbrunnen',
        },
      },
      {
        text: 'Den Ziegen Platz machen',
        ergebnis: {
          text: 'Im Vorbeigehen nickt die Hirtin dir dankbar zu und deutet zum Burghof. „Wenn es dämmert, jammert es aus dem alten Brunnen. Bleibt lieber weg!“',
          bindung: 1.5, geruecht: 'burgbrunnen',
        },
      },
    ],
  }),
  S({
    id: 'bruch-geruecht', ziel: 'wald', titel: 'Die Pilzsammlerin am Bruch',
    text: 'Am Rand des nebligen Erlenbruchs füllt eine ältere Frau ihren Weidenkorb mit Pfifferlingen. Weiter hinein ins Moor setzt sie keinen Fuß.',
    passtZu: { wesen: ['vorsichtig', 'gelassen'] },
    voraussetzungen: [nurIm('herbst')],
    wahl: [
      {
        text: 'Nach dem Moor fragen',
        ergebnis: {
          text: '„Abends tanzen dort Lichter über dem Wasser“, sagt sie leise. „Mein Großvater ist ihnen nachgegangen. Er kam zurück, sein Karren nicht.“',
          bindung: 1, stimmung: 1, geruecht: 'erlenbruch',
        },
      },
      {
        text: 'Pilze am Rand suchen',
        ergebnis: {
          text: 'Sie zeigt euch die besten Stellen und warnt vor dem Erlenbruch: „Bei Dämmerung tanzen dort Lichter. Großvaters Karren liegt noch heute im Torf.“',
          bindung: 1.5, geruecht: 'erlenbruch',
        },
      },
    ],
  }),
  S({
    id: 'post-hohlweg', ziel: 'wald', titel: 'Der Postkarren im Hohlweg',
    text: 'Im Hohlweg steckt der gelbe Postkarren bis zur Achse im Schlamm. Der Postbote schiebt, das Maultier schaut zu. {name} schaut auch zu.',
    voraussetzungen: [{ art: 'mindestPhase', phase: 'halbstarker' }],
    passtZu: { wesen: ['gelassen', 'mutig'] },
    wahl: [
      {
        text: '{name} ziehen lassen',
        ergebnis: {
          text: 'Ein Ruck, und der Karren steht wieder fest. Der Bote reicht dir eine alte Posttasche mit drei Briefen: „Forsthaus, Sennhütte, Salzhafen. Fritz meint, das sei Arbeit für einen Drachen!“',
          bindung: 1.5, stimmung: 1, geruecht: 'drachenpost',
        },
      },
      {
        text: 'Die Säcke umladen helfen',
        ergebnis: {
          text: 'Ihr tragt die Säcke ans Trockene. Der Bote steckt drei Briefe in eine lederne Posttasche und reicht sie dir: „Forsthaus, Sennhütte, Salzhafen. Nur ein Drache kommt überall hin.“',
          bindung: 1, stimmung: 1, geruecht: 'drachenpost',
        },
      },
    ],
  }),
  S({
    id: 'netzdieb-geruecht', ziel: 'kueste', titel: 'Der leere Netzpfahl',
    text: 'Am Strand von Salzhafen steht ein Trockengestell leer, nur ein abgerissenes Seil weht im Wind. Eine Fischerin stapft wütend vorbei.',
    passtZu: { wesen: ['neugierig'], beschaeftigung: ['schwimmen'] },
    wahl: [
      {
        text: 'Die Fischerin fragen',
        ergebnis: {
          text: '„Wieder eins weg“, schimpft sie. „Jede Nacht ein Netz vom Steg, samt den grünen Glasschwimmern, die es oben halten. Und keine Spur im Sand!“',
          bindung: 1, stimmung: 1, geruecht: 'netzdieb',
        },
      },
      {
        text: 'Den Strand absuchen',
        ergebnis: {
          text: 'Im glatten Sand liegt nur ein grüner Glasschwimmer von einem Fischernetz, sonst keine Spur. Die Fischerin ruft herüber: „Jede Nacht fehlt ein Netz am Steg!“',
          bindung: 1.5, geruecht: 'netzdieb',
        },
      },
    ],
  }),
  // ------------------------------------------------------------ L5 Gerücht-Szenen (Pakete 2 & 3)
  S({
    id: 'stern-geruecht', ziel: 'ruinen', titel: 'Sternenwarte am Wachturm',
    text: 'Auf der Steinterrasse neben dem alten Wachturm hat Dorflehrerin Mathilde Decken, Sternkarten und ein kleines Fernrohr für ihre Schulklasse ausgebreitet.',
    passtZu: { eigenheiten: ['sternengucker'], wesen: ['neugierig'] },
    wahl: [
      {
        text: 'Durchs Fernrohr schauen',
        ergebnis: {
          text: '„In klaren Nächten fallen die Sterne“, erklärt ein Mädchen stolz. „Manche kommen bis herunter. Vom Wolkenkamm aus sieht man genau, wo!“',
          bindung: 1, stimmung: 1, geruecht: 'gefallenerStern',
        },
      },
      {
        text: 'Den Kindern zuhören',
        ergebnis: {
          text: 'Mathilde zeigt über die fernen Gipfel: „Wenn in klaren Nächten die Sterne fallen, sieht man vom Wolkenkamm aus, wo ein Sternenstein einschlägt.“',
          bindung: 1.5, geruecht: 'gefallenerStern',
        },
      },
    ],
  }),
  S({
    id: 'leuchten-geruecht', ziel: 'kueste', titel: 'Der Krabbenfischer am Wasser',
    text: 'Ein Krabbenfischer zieht sein kleines Holzboot auf den feuchten Sand und lacht, als {name} den Kopf neugierig über die Reusen streckt.',
    passtZu: { beschaeftigung: ['schwimmen'], wesen: ['neugierig'] },
    wahl: [
      {
        text: 'Mit dem Fischer plaudern',
        ergebnis: {
          text: '„In windstillen Nächten leuchtet das Meer vor den Nebelinseln blau wie Feuer“, sagt er. „Jeder Ruderschlag brennt. Ich fahre dann nicht hinaus. Es ist zu schön zum Arbeiten.“',
          bindung: 1, stimmung: 1, geruecht: 'meeresleuchten',
        },
      },
      {
        text: 'Beim Boot helfen',
        ergebnis: {
          text: 'Zusammen zieht ihr den Kahn trocken. Zum Dank verrät er: „Fliegt an einem ruhigen Abend zu den Nebelinseln. Dort brennt das Meer in blauem Licht!“',
          bindung: 1.5, geruecht: 'meeresleuchten',
        },
      },
    ],
  }),
  S({
    id: 'geroell-geruecht', ziel: 'bergsee', titel: 'Die Hirtin am Geröllhang',
    text: 'Auf der Bergweide über dem See hütet eine Hirtin ihre Schafe und blickt immer wieder besorgt hinauf zum frischen Geröllhang.',
    textJe: [{ wenn: [IM_WINTER], text: 'Auf der verschneiten Bergweide über dem See streut eine Hirtin Heu für ihre Schafe und blickt immer wieder besorgt hinauf zum frischen Geröllhang.' }],
    passtZu: { wesen: ['vorsichtig', 'neugierig'], eigenheiten: ['fuersorglich'] },
    wahl: [
      {
        text: 'Die Hirtin fragen',
        ergebnis: {
          text: '„Seit dem letzten Steinschlag scharrt dort oben jede Nacht etwas im Geröll“, sagt sie leise. „Es klingt wie ein Tier, das etwas sucht, und wird jede Nacht leiser.“',
          bindung: 1, stimmung: 1, geruecht: 'geroellEi',
        },
      },
      {
        text: 'Zum Hang hinaufspähen',
        ergebnis: {
          text: 'Zwischen frischen Felsbrocken rieselt Staub. Die Hirtin nickt hinauf: „Jede Nacht gräbt dort oben etwas im Geröll, seit dem letzten Steinschlag.“',
          bindung: 1.5, geruecht: 'geroellEi',
        },
      },
    ],
  }),
  S({
    id: 'lichterfest-geruecht', ziel: 'bergsee', titel: 'Spiegelglattes Wasser',
    text: 'Am Kieselstrand liegen flache Steine auf einem Treibholzstamm. Ein Hirtenmädchen zählt die Ringe auf dem spiegelglatten See und lächelt {name|deinen Drachen} an.',
    passtZu: { wesen: ['gelassen', 'neugierig'] },
    voraussetzungen: [nichtIm('winter')], // das Mädchen erzählt vom kommenden Winter
    wahl: [
      {
        text: 'Steine hüpfen lassen',
        ergebnis: {
          text: '„Im Winter geht das nicht“, sagt das Mädchen. „In der längsten Nacht stellen wir hundert Eislaternen aufs Eis. Wer beim Eisschneiden hilft, feiert mit!“',
          bindung: 1, stimmung: 1, geruecht: 'lichterfest',
        },
      },
      {
        text: 'Am Ufer ausruhen',
        ergebnis: {
          text: 'Das Mädchen erzählt vom Winter am Bergsee: „In der längsten Nacht brennen hundert Lichter auf dem Eis. Eins für jeden, der fehlt.“',
          bindung: 1.5, geruecht: 'lichterfest',
        },
      },
    ],
  }),
  S({
    id: 'schlitten-geruecht', ziel: 'wald', titel: 'Schlitten am Waldrand',
    text: 'Am Birkenzaun oberhalb der Dorfwiese lehnen zwei alte Hörnerschlitten. Zwei Kinder aus Birkenried mustern {name|deinen Drachen} mit großen, begeisterten Augen.',
    passtZu: { wesen: ['ehrgeizig', 'ungestuem'] },
    voraussetzungen: [nichtIm('winter')], // die Kinder warten auf den Schnee
    wahl: [
      {
        text: 'Die Kinder begrüßen',
        ergebnis: {
          text: '„So einen brauchen wir!“, ruft das eine. „Sobald Schnee liegt, bauen wir am Waldhang die längste Schlittenbahn der Welt. Uns fehlt nur wer zum Hochziehen!“',
          bindung: 1, stimmung: 1, geruecht: 'schlittenbahn',
        },
      },
      {
        text: 'Den Hang betrachten',
        ergebnis: {
          text: 'Der Hang fällt lang und frei hinab. „Im Winter bauen wir hier die längste Schlittenbahn der Welt“, rufen die Kinder. „Kommt unbedingt vorbei!“',
          bindung: 1.5, geruecht: 'schlittenbahn',
        },
      },
    ],
  }),
];

/**
 * Wegweiser (ADR 0065): freie Szenen mit Vorrang für Gestüte, denen auf dem gewöhnlichen Weg ein Gerücht entgangen ist.
 * Statt den Weg zu nennen, gibt die Geschichte eine Vermutung (`WARTET_AUF`); wer ihr folgt, wird hier sicher fündig.
 * Wer das Gerücht schon kennt, sieht sie nie; das Abenteuerbuch vermisst sie deshalb nicht (`mehrZuEntdecken`).
 */
export const WEGWEISER_SZENEN: readonly AusflugSzeneDef[] = [
  S({
    // Wer das Zeichen am Glockenrand gesehen hat und am Bergsee nachsieht, findet Odila sicher.
    id: 'bergsee-dohle', ziel: 'bergsee', titel: 'Die Dohle über dem See', bild: 'bergsee-einsiedelei', vorrang: true,
    voraussetzungen: [{ art: 'abgeschlossen', szene: 'glocke-sichtung' }, { art: 'nicht', voraussetzung: { art: 'geruecht', geruecht: 'odila' } }],
    text: 'Eine schwarze Dohle segelt dicht über die Wellen des Bergsees. Dann steigt sie hinauf zu einer kleinen Steinhütte, aus der Rauch kommt. {name} schaut ihr nach. Auch du bleibst stehen.',
    passtZu: { wesen: ['vorsichtig', 'neugierig'] },
    wahl: [
      {
        text: 'Zur Hütte hinaufwinken',
        ergebnis: { text: 'Eine ältere Frau winkt aus dem Fenster zurück, und die Dohle landet neben ihr auf dem Sims. Jeder im Dorf kennt sie: Es ist Odila, die Chronistin der alten Drachenreiter. {name} schnaubt freundlich.', bindung: 1.5, stimmung: 1, geruecht: 'odila' },
      },
      {
        text: 'Einen Fischer fragen',
        ergebnis: { text: '„Da oben wohnt Odila mit ihrer Dohle“, sagt der Fischer und flickt weiter an seinem Netz. „Die weiß noch alles über die Drachenreiter.“ {name} bekommt einen kleinen Fisch.', bindung: 1.5, futter: 4, geruecht: 'odila' },
      },
    ],
  }),
  S({
    // Umgekehrt: Wer Odilas Zeichen kennt und in den Ruinen nachsieht, findet die Glocke sicher.
    id: 'ruinen-glockenstuhl', ziel: 'ruinen', titel: 'Der Glockenstuhl der Kapelle', bild: 'ruinen-dohlen', vorrang: true,
    voraussetzungen: [{ art: 'abgeschlossen', szene: 'odila-zeichen' }, { art: 'nicht', voraussetzung: { art: 'geruecht', geruecht: 'glocke' } }],
    text: 'Zwei schwarze Dohlen kreisen über der alten Burgkapelle und lassen sich oben im zerbrochenen Giebel nieder. Zwischen den Balken hängt eine große Glocke. {name} reckt den Hals und lauscht.',
    passtZu: { wesen: ['neugierig', 'gelassen'] },
    wahl: [
      {
        text: 'Auf den Klang warten',
        ergebnis: { text: 'Der Wind fährt durch den Giebel, doch die Glocke bleibt stumm. Feiner Reif liegt auf ihr, mitten im Sonnenschein. {name} rückt näher an dich heran.', bindung: 1.5, geruecht: 'glocke' },
      },
      {
        text: 'Durch die Kapellentür spähen',
        ergebnis: { text: 'Drinnen ist es kalt wie in einem Keller. Oben im Gebälk hängt die Glocke ohne Klöppel, ihr Rand ist weiß von Reif. {name} schnaubt eine kleine Wolke.', bindung: 1.5, geruecht: 'glocke' },
      },
    ],
  }),
];
