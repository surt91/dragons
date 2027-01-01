/**
 * Lieferaufträge und Deckanfragen per Brief (ADR 0035): Auftraggeber, Merkmal-Wünsche, Belohnungen,
 * Häufigkeiten, Fristen und Texte. Alle Zahlen und Texte stehen nur hier (vorläufig, abzunehmen).
 */
import type { HornTyp, MusterTyp, RueckenTyp, SchwanzSpitze } from '../../aussehen.ts';
import type { Geschlecht } from '../../genetik/typen.ts';
import type { StimmeId } from './stimmen.ts';

// ---------------------------------------------------------------- Parameter

export const AUFTRAG_REGELN = {
  /** Früheste absolute Woche, ab der Lieferaufträge eintreffen können (ab Sommer Jahr 1, damit der Start ruhig bleibt). */
  abWoche: 6,
  /** Höchstzahl gleichzeitig aktiver (offener oder angenommener) Lieferaufträge. */
  maxAktiv: 2,
  /** Mindestabstand in Wochen zwischen zwei neuen Lieferaufträgen. */
  abklingzeit: 6,
  /** Wöchentliche Chance auf einen neuen Lieferauftrag, wenn Platz und Abklingzeit frei sind. */
  chanceJeWoche: 0.28,
  /** So viele Wochen bleibt ein angebotener Auftrag offen, bevor das Angebot still verfällt. */
  angebotsFrist: 6,
  /** Frist ab Ausstellung für die Lieferung (genug Zeit zum Nachzüchten: Verpaarung + Brut + Jungdrache). */
  lieferFristMin: 18,
  lieferFristMax: 24,
  /** Grundlohn Gold (bei artenoffenen Aufträgen; bei bestimmter Art gilt `MARKT.grundwert[art]`) und Zuschläge. */
  goldBasis: 260,
  goldJeMerkmal: 60,
  goldSelteneArt: 80,
  /** Ruf-Belohnung für einen erfüllten Lieferauftrag (Basis + Zuschlag bei zwei Merkmalen oder seltener Art). */
  rufBasis: 2,
  rufBonus: 1,
  /** Wahrscheinlichkeit für eine besondere Dreingabe (Andenken, Ei, Deckrecht oder Gegenstand). */
  dreingabeChance: 0.75,
  /** So viele abgeschlossene Aufträge werden höchstens für alte Briefe behalten. */
  archivMax: 12,
} as const;

export const DECKANFRAGE_REGELN = {
  /** Früheste absolute Woche, ab der Deckanfragen eintreffen können (ab Sommer Jahr 1). */
  abWoche: 7,
  /** Höchstzahl gleichzeitig offener Deckanfragen. */
  maxOffen: 1,
  /** Mindestabstand in Wochen zwischen zwei neuen Deckanfragen. */
  abklingzeit: 7,
  /** Grundchance je Woche; mit einem Titelträger im Stall höher. */
  chanceBasis: 0.18,
  chanceMitTitel: 0.30,
  /** So viele Wochen bleibt eine unbeantwortete Deckanfrage offen. */
  angebotsFrist: 3,
  /** So viele Wochen ist der Drache beim Annehmen weg. */
  dauerWochen: 1,
  /** Mindestabstand in Wochen, bevor derselbe Drache erneut für einen Auswärts-Deckdienst angefragt wird. */
  drachenPause: 8,
  /** Deckgebühr: Grundbetrag + Güteanteil + Zuschlag je Titel, gedeckelt auf max. */
  gebuehrBasis: 60,
  gebuehrGueteMax: 70,
  gebuehrJeTitel: 25,
  gebuehrMax: 240,
  /** Ruf-Zuwachs bei Rückkehr nach erfolgreichem Deckdienst. */
  ruf: 1,
  /** So viele abgeschlossene Deckanfragen werden höchstens für alte Briefe behalten. */
  archivMax: 12,
} as const;

// ---------------------------------------------------------------- Farbfamilien & Merkmale

export const FARBFAMILIEN = ['rot', 'gold', 'gruen', 'blau', 'hell', 'dunkel'] as const;
export type Farbfamilie = (typeof FARBFAMILIEN)[number];

export const FARBFAMILIE_TEXT = {
  rot: { name: 'Rot- oder Kupferton', kurz: 'rötlich' },
  gold: { name: 'Gold- oder Bernsteinton', kurz: 'golden' },
  gruen: { name: 'Grün- oder Smaragdton', kurz: 'grünlich' },
  blau: { name: 'Blau-, Türkis- oder Violettton', kurz: 'bläulich' },
  hell: { name: 'helles oder weißliches Kleid', kurz: 'hell' },
  dunkel: { name: 'dunkles oder schieferfarbenes Kleid', kurz: 'dunkel' },
} as const satisfies Readonly<Record<Farbfamilie, { readonly name: string; readonly kurz: string }>>;

export const MUSTER_WUENSCHE = ['glatt', 'flecken', 'streifen', 'netz'] as const;
export type MusterWunsch = 'glatt' | MusterTyp;

export const MUSTER_WUNSCH_TEXT = {
  glatt: 'glattes Schuppenkleid ohne Muster',
  flecken: 'geflecktes Schuppenkleid',
  streifen: 'gestreiftes Schuppenkleid',
  netz: 'netzgemustertes Schuppenkleid',
} as const satisfies Readonly<Record<MusterWunsch, string>>;

export const HORN_WUNSCH_TEXT = {
  gebogen: 'gebogene Hörner',
  gerade: 'gerade Hörner',
  geweih: 'verzweigtes Geweih',
  stummel: 'kurze Stummelhörner',
} as const satisfies Readonly<Record<HornTyp, string>>;

export const RUECKEN_WUNSCH_TEXT = {
  stacheln: 'Rückenstacheln',
  platten: 'Rückenplatten',
  maehne: 'Rückenmähne',
  keine: 'glatter Rücken ohne Kamm',
} as const satisfies Readonly<Record<RueckenTyp, string>>;

export const SCHWANZ_WUNSCH_TEXT = {
  spaten: 'Spatenschwanz',
  stachel: 'Stachelschwanz',
  keule: 'Keulenschwanz',
  quaste: 'Schwanzquaste',
  keine: 'schlichte Schwanzspitze',
} as const satisfies Readonly<Record<SchwanzSpitze, string>>;

export const GESCHLECHT_WUNSCH_TEXT = {
  weiblich: 'Weibchen',
  maennlich: 'Männchen',
} as const satisfies Readonly<Record<Geschlecht, string>>;

// ---------------------------------------------------------------- Auftraggeber & Deck-Anfrager

export interface AuftraggeberDef {
  readonly id: string;
  readonly name: string;
  readonly ort: string;
  readonly anlass: string;
  /** Wie die Bitte im Brief klingt (`AUFTRAG_TEXTE.einleitung`). */
  readonly ton: 'schlicht' | 'gehoben';
  readonly gruss: string;
  /** Wer unterschreibt, liest den Brief auch vor (ADR 0059). */
  readonly stimme: StimmeId;
}

export const AUFTRAGGEBER: readonly AuftraggeberDef[] = [
  {
    id: 'graefin',
    name: 'Gräfin Hildegard von Falkenried',
    ort: 'Schloss Falkenried',
    anlass: 'Für die Jagden auf unserem Gut suche ich einen wohlgeratenen Drachen.',
    ton: 'gehoben',
    gruss: 'Mit freundlichem Gruß aus Falkenried',
    stimme: 'hildegard',
  },
  {
    id: 'baumeister',
    name: 'Baumeister Ruprecht',
    ort: 'Steinbach',
    anlass: 'Unsere Zunft möchte dem neuen Rathaus einen stattlichen Drachen als Wappentier schenken.',
    ton: 'schlicht',
    gruss: 'Beste Grüße aus der Bauhütte',
    stimme: 'ruprecht',
  },
  {
    id: 'apothekerin',
    name: 'Apothekerin Salome',
    ort: 'Heiligenbronn',
    anlass: 'Seit Jahren wünsche ich mir einen ruhigen Hofdrachen, der mir im Kräutergarten Gesellschaft leistet.',
    ton: 'schlicht',
    gruss: 'Herzliche Grüße aus der Apotheke',
    stimme: 'salome',
  },
  {
    id: 'wirt',
    name: 'Wirt Hannes',
    ort: 'Gasthof zum Goldenen Krug',
    anlass: 'Für den Hof unseres Gasthofs suche ich einen Drachen, den unsere Gäste schon von weitem bewundern.',
    ton: 'schlicht',
    gruss: 'Mit herzlichem Gruß',
    stimme: 'hannes',
  },
  {
    id: 'buergermeisterin',
    name: 'Bürgermeisterin Berta',
    ort: 'Riedlingen',
    anlass: 'Die Gemeinde Riedlingen stiftet zur Kirchweih einen Drachen für den neuen Wachturm.',
    ton: 'schlicht',
    gruss: 'Freundliche Grüße aus Riedlingen',
    stimme: 'berta',
  },
  {
    id: 'malermeister',
    name: 'Malermeister Tobias',
    ort: 'Kupfertal',
    anlass: 'Für meine Werkstatt suche ich einen Drachen mit ganz besonderem Aussehen.',
    ton: 'schlicht',
    gruss: 'Mit bunten Grüßen',
    stimme: 'tobias',
  },
  {
    id: 'schmied',
    name: 'Schmied Gunther',
    ort: 'Eisengrund',
    anlass: 'In meiner Schmiede ist immer Platz für einen kräftigen Drachen, der die Glut liebt.',
    ton: 'schlicht',
    gruss: 'Kräftige Grüße aus der Esse',
    stimme: 'gunther',
  },
  {
    id: 'kraeuterfrau',
    name: 'Kräuterfrau Gundula',
    ort: 'Lindenau',
    anlass: 'Seit dem letzten Winter ist es still auf meinem Hof. Mir fehlt ein treuer Drache.',
    ton: 'schlicht',
    gruss: 'Herzliche Grüße aus Lindenau',
    stimme: 'gundula',
  },
] as const;

export interface DeckAnfragerDef {
  readonly id: string;
  readonly name: string;
  readonly gestuet: string;
  readonly ort: string;
  readonly gruss: string;
  /** Wer unterschreibt, liest den Brief auch vor (ADR 0059). */
  readonly stimme: StimmeId;
}

export const DECK_ANFRAGER: readonly DeckAnfragerDef[] = [
  { id: 'birkengrund', name: 'Züchterin Alma', gestuet: 'Gestüt Birkengrund', ort: 'Birkengrund', gruss: 'Mit Züchtergruß', stimme: 'alma' },
  { id: 'tannenhang', name: 'Meister Dietrich', gestuet: 'Zwinger Tannenhang', ort: 'Tannenhang', gruss: 'Freundliche Grüße vom Tannenhang', stimme: 'dietrich' },
  { id: 'weiherhof', name: 'Frau Klara', gestuet: 'Weiherhof', ort: 'Mühlweiher', gruss: 'Herzliche Grüße vom Weiherhof', stimme: 'klara' },
  { id: 'steinhorst', name: 'Herr Lambert', gestuet: 'Gestüt Steinhorst', ort: 'Steinhorst', gruss: 'Mit bestem Gruß', stimme: 'lambert' },
  { id: 'rosental', name: 'Züchterin Mechthild', gestuet: 'Drachenhof Rosental', ort: 'Rosental', gruss: 'Herzliche Grüße aus dem Rosental', stimme: 'mechthild' },
] as const;

/** Ortsangabe mit passender Präposition („auf Gestüt Birkengrund“, „im Zwinger Tannenhang“, „auf dem Weiherhof“). */
export function beiGestuet(gestuet: string): string {
  if (/^Zwinger\b/i.test(gestuet)) return `im ${gestuet}`;
  if (/^(Gestüt|Haus)\b/i.test(gestuet)) return `auf ${gestuet}`;
  return `auf dem ${gestuet}`;
}

/** Andenken für das Trophäenzimmer, die ein Lieferauftrag mitbringen kann (`BESONDERE_FUNDSTUECKE`). */
export const AUFTRAG_ANDENKEN = ['porzellandrache', 'silberglocke', 'dankesschild'] as const;

// ---------------------------------------------------------------- Texte

export const AUFTRAG_TEXTE = {
  betreff: 'Lieferauftrag von {kunde}',
  einleitung: {
    schlicht: '{anlass} Kannst du einen passenden Drachen für mich züchten oder vermitteln? Das würde mich sehr freuen.',
    gehoben: '{anlass} Wenn du einen passenden Drachen für mich züchten oder vermitteln kannst, wäre ich dir sehr verbunden.',
  } satisfies Record<AuftraggeberDef['ton'], string>,
  wunschZeile: 'Gewünscht: {wuensche}.',
  fristZeile: 'Zeit dafür bleibt bis Woche {woche}, Jahr {jahr}.',
  lohnZeile: 'Als Lohn biete ich {lohn}.',
  nichtGefunden: 'Diesen Auftrag gibt es nicht.',
  nichtOffen: 'Dieser Auftrag kann nicht mehr angenommen werden.',
  nichtAngenommen: 'Dieser Auftrag ist nicht angenommen.',
  zuVieleAktiv: 'Du hast bereits genug offene Aufträge.',
  fristVorbei: 'Die Frist für diesen Auftrag ist abgelaufen.',
  dracheNichtImStall: 'Dieser Drache steht nicht in deinem Stall.',
  dracheZuJung: '{name} ist noch ein Schlüpfling im Nest.',
  erfuelltNicht: '{name} erfüllt nicht alle Wünsche dieses Auftrags.',
  geliefertEreignis: 'Lieferauftrag für {kunde} erfüllt: {name} übergeben ({lohn}).',
  abgelaufenEreignis: 'Die Frist für den Lieferauftrag von {kunde} ist abgelaufen.',
  deckBetreff: 'Deckanfrage für {name}',
  deckText: 'Dein {name|Drache} hat sich in der Gegend einen Namen gemacht. Dürften wir ihn für eine Woche {ort|auf unserem Hof} zum Decken ausleihen? Wir sorgen bestens für ihn und schicken ihn nach einer Woche wohlbehalten zurück.',
  deckNichtGefunden: 'Diese Deckanfrage gibt es nicht.',
  deckNichtOffen: 'Diese Deckanfrage ist nicht mehr offen.',
  deckDracheWeg: '{name} steht nicht mehr im Stall.',
  deckRuhestand: '{name} ist im Ruhestand.',
  deckNichtZuchtreif: '{name} ist nicht zuchtreif.',
  deckGenannt: '{name} ist diese Woche bereits für einen Wettbewerb gemeldet.',
  deckUnterwegs: '{name} ist zum Decken {ort}.',
  deckUnterwegsKurz: '{name} ist zum Decken auswärts.',
  deckZurueckEreignis: '{name} ist vom Deckdienst {ort} zurück (+{ruf} Ruf).',
  deckZurueckOhneRuf: '{name} ist vom Deckdienst {ort} zurück.',
  deckLebensbuch: 'Deckdienst {ort} ({gebuehr} Gold).',
} as const;
