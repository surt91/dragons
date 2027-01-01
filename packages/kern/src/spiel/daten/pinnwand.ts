/**
 * Pinnwand im Kontor (ADR 0030): Arten der Einträge, ihre Gruppen in der Übersicht, die Form des Zettels im Raum, die
 * Grunddringlichkeit und die Texte. Was an der Pinnwand hängt, ist ganz aus dem Spielstand abgeleitet (`pinnwand.ts`).
 *
 * Alle Zahlen und Texte sind vorläufig und vom Auftraggeber abzunehmen.
 */
import type { BriefArt } from '../typen.ts';

/** Gruppen der Übersicht, in dieser Reihenfolge. Eine Gruppe ohne Einträge wird nicht gezeigt. */
export const PINNWAND_GRUPPEN = ['auftraege', 'hinweise', 'unterwegs', 'festtag', 'laufendes', 'ziel', 'zeitung'] as const;
export type PinnwandGruppe = (typeof PINNWAND_GRUPPEN)[number];

/** Überschrift je Gruppe (Beschriftung, höchstens drei Wörter). */
export const PINNWAND_GRUPPE = {
  auftraege: { name: 'Aufträge' },
  hinweise: { name: 'Hinweise' },
  unterwegs: { name: 'Unterwegs' },
  festtag: { name: 'Nächster Festtag' },
  laufendes: { name: 'Laufendes' },
  ziel: { name: 'Nächstes Ziel' },
  zeitung: { name: 'Aus der Zeitung' },
} as const satisfies Readonly<Record<PinnwandGruppe, { readonly name: string }>>;

/**
 * Arten von Einträgen. Jede Art hat genau eine Quelle in `pinnwand.ts` (vollständige Tabelle); eine neue Art ist ein
 * Eintrag hier und eine Quelle dort.
 *
 * - `auftrag`: angenommener Lieferauftrag mit Frist (ADR 0035).
 * - `szenario`: Ziel und Restzeit eines laufenden Szenarios (ADR 0056).
 * - `geruecht`: eine Schatzsuche, von der das Gestüt nur ein Gerücht kennt.
 * - `schatzsuche`: eine begonnene Schatzsuche mit ihrem nächsten Schritt.
 * - `expedition`: eine bekannte Expedition, die noch niemand versucht hat.
 * - `unterwegs`: ein Drache auf Expedition.
 * - `festtag`: der nächste Festtag mit den eigenen Nennungen.
 * - `lehrauftrag`: ein laufender Lehrauftrag.
 * - `schlupf`: ein Ei kurz vor dem Schlupf.
 * - `schonung`: ein Drache, der nach einer Blessur geschont wird (ersetzt den Verband an der Box, Spieltest 10, Nr. 8).
 * - `besuch`: ein Gast, der einen Drachen sehen möchte (ADR 0054), bis zum Ende der Frist.
 * - `brief`: ein ungelesener Brief, der etwas verlangt (`PINNWAND_BRIEF`).
 * - `ziel`: das nächste langfristige Ziel, höchstens eines (`naechstes-ziel.ts`).
 * - `ausschnitt`: Zeitungsausschnitt über einen Rivalen (`AUSSCHNITT_ANLAESSE`).
 * - `chronik`: am Jahresanfang die neue Seite der Gestütschronik (ADR 0052, `CHRONIK.zettelWochen`).
 */
export const PINNWAND_ARTEN = [
  'auftrag', 'szenario', 'geruecht', 'schatzsuche', 'expedition', 'unterwegs', 'festtag', 'lehrauftrag', 'fortbildung', 'schlupf', 'schonung', 'besuch', 'brief', 'ziel', 'ausschnitt', 'chronik',
] as const;
export type PinnwandArt = (typeof PINNWAND_ARTEN)[number];

/** Form des Zettels im Raum: Notizzettel, Zeitungsausschnitt, Brief bzw. Auftrag. */
export const ZETTELFORMEN = ['zettel', 'ausschnitt', 'brief'] as const;
export type Zettelform = (typeof ZETTELFORMEN)[number];

/**
 * Je Art: Gruppe der Übersicht, Form des Zettels und Grunddringlichkeit (größer = dringender). Rückt eine Frist näher,
 * kommt `PINNWAND.fristBonus` je Woche hinzu (höchstens `PINNWAND.fristWochen` Wochen voraus).
 */
export const PINNWAND_ART = {
  auftrag: { gruppe: 'auftraege', form: 'brief', dringlichkeit: 60 },
  szenario: { gruppe: 'auftraege', form: 'brief', dringlichkeit: 50 },
  geruecht: { gruppe: 'hinweise', form: 'zettel', dringlichkeit: 20 },
  schatzsuche: { gruppe: 'hinweise', form: 'zettel', dringlichkeit: 30 },
  expedition: { gruppe: 'hinweise', form: 'zettel', dringlichkeit: 15 },
  unterwegs: { gruppe: 'unterwegs', form: 'zettel', dringlichkeit: 35 },
  festtag: { gruppe: 'festtag', form: 'brief', dringlichkeit: 40 },
  lehrauftrag: { gruppe: 'laufendes', form: 'zettel', dringlichkeit: 25 },
  fortbildung: { gruppe: 'laufendes', form: 'zettel', dringlichkeit: 25 },
  schlupf: { gruppe: 'laufendes', form: 'zettel', dringlichkeit: 45 },
  schonung: { gruppe: 'laufendes', form: 'zettel', dringlichkeit: 30 },
  besuch: { gruppe: 'laufendes', form: 'brief', dringlichkeit: 25 },
  brief: { gruppe: 'laufendes', form: 'brief', dringlichkeit: 35 },
  ziel: { gruppe: 'ziel', form: 'zettel', dringlichkeit: 5 },
  ausschnitt: { gruppe: 'zeitung', form: 'ausschnitt', dringlichkeit: 10 },
  chronik: { gruppe: 'laufendes', form: 'zettel', dringlichkeit: 20 },
} as const satisfies Readonly<Record<PinnwandArt, { readonly gruppe: PinnwandGruppe; readonly form: Zettelform; readonly dringlichkeit: number }>>;

/**
 * Stellgrößen der Pinnwand:
 * - `imRaum`: so viele Zettel hängen höchstens an der Pinnwand im Raum (die dringendsten); alles steht in der Übersicht.
 * - `fristWochen`, `fristBonus`: eine Frist zählt ab so vielen Wochen voraus, je Woche näher so viel dringender.
 * - `schlupfVorWochen`: ein Ei im Nest hängt so viele Wochen vor dem Schlupf an der Pinnwand.
 * - `ausschnittWochen`: so lange hängt ein Zeitungsausschnitt.
 */
export const PINNWAND = {
  imRaum: 7,
  fristWochen: 4,
  fristBonus: 15,
  schlupfVorWochen: 2,
  ausschnittWochen: 4,
} as const;

/** Langfristige Ziele des Zettels „Nächstes Ziel“; bei gleichem Anteil gewinnt das frühere. */
export const ZIEL_ARTEN = ['liga', 'farbschlag', 'ehrengast'] as const;
export type ZielArt = (typeof ZIEL_ARTEN)[number];

/**
 * Ab wann ein Ziel begonnen ist und an der Pinnwand hängen darf: eigene Starts (Liga), bekannte reinerbige Tiere
 * (Farbschlag), erfüllte Bedingungen (Ehrengast). Vorläufig, abzunehmen.
 */
export const ZIEL_AB = { liga: 1, farbschlag: 2, ehrengast: 2 } as const satisfies Readonly<Record<ZielArt, number>>;

/**
 * Ungelesene Briefe, die an die Pinnwand kommen: nur, was nach einer Antwort oder Handlung verlangt – der Bescheid des
 * Verbands und die Rückkehr einer Expedition (mit Funden). Alles Übrige liegt im Poststapel, der seine ungelesenen
 * Briefe selbst zählt. Vollständig über alle Briefarten.
 */
export const PINNWAND_BRIEF = {
  verband: true, rueckkehr: true, auftrag: true, deckanfrage: true,
  urkunde: false, ehrung: false, einladung: false, schlupfbrief: false, halterbrief: false, abschied: false, zeitraum: false,
  mitteilung: false, bindungsmoment: false, unterwegs: false, rivale: false, abenteuerbrief: false,
  ehreneinladung: false,
  // hat einen eigenen Eintrag (`besuch`)
  besuch: false,
  atelier: false,
  vorhaben: false,
} as const satisfies Readonly<Record<BriefArt, boolean>>;

/** Anlass eines Zeitungsausschnitts über das Aushängeschild eines Rivalen. */
export const AUSSCHNITT_ANLAESSE = ['sieg', 'ligapokal', 'turnier', 'abschied', 'vorstellung'] as const;
export type AusschnittAnlass = (typeof AUSSCHNITT_ANLAESSE)[number];

/**
 * Schlagzeile und Unterzeile je Anlass (`fuelleText`: {schild} Name des Aushängeschilds, {gestuet} Rivalen-Gestüt,
 * {imWettbewerb} etwa „im Regionalrennen“, {beimFest} etwa „beim Sommerfest“, {vorgaenger}, {liga} etwa „Dorfliga“,
 * {turnier}, {sieger}, {jahr}). `ligapokal`: Erster der Kampfliga (ADR 0033); `turnier`: Sieger des Kampfturniers
 * zur Kampfmeisterschaft (ADR 0034, ADR 0041). Vorläufig, abzunehmen.
 */
export const AUSSCHNITT_TEXTE = {
  sieg: { schlagzeile: '{schild} siegt {imWettbewerb}', unterzeile: '{gestuet} {beimFest}' },
  ligapokal: { schlagzeile: '{gestuet} holt den Ligapokal', unterzeile: 'Erster der {liga} im Kampf, Jahr {jahr}' },
  turnier: { schlagzeile: '{gestuet} gewinnt {turnier}', unterzeile: '{sieger} siegt bei der Kampfmeisterschaft, Jahr {jahr}' },
  abschied: { schlagzeile: 'Abschied von {schild}', unterzeile: '{gestuet} verabschiedet sein Aushängeschild' },
  vorstellung: { schlagzeile: '{gestuet} stellt {schild} vor', unterzeile: 'Nachfolger von {vorgaenger}' },
} as const satisfies Readonly<Record<AusschnittAnlass, { readonly schlagzeile: string; readonly unterzeile: string }>>;

/** Zeilen der Einträge (Zustände, kurz; design/oberflaeche/texte-und-hilfen.md). Vorläufig, abzunehmen. */
export const PINNWAND_TEXTE = {
  fehlt: 'Fehlt: {liste}.',
  chronikTitel: 'Gestütschronik',
  chronik: 'Die Seite für Jahr {jahr} ist fertig.',
  /** Erste Zeile einer Schatzsuche je Art: wohin der nächste Schritt führt. */
  ort: { geruecht: 'Gerücht: {ort}.', schatzsuche: 'Weiter: {ort}.' },
  spurOffen: 'Die Spur ist noch offen.',
  bereit: 'Bereit zum Aufbruch.',
  unterwegsTitel: '{name} auf Expedition',
  reisefrage: 'Merle wartet auf deine Antwort.',
  deckdienstTitel: '{name} zum Decken auswärts',
  szenarioTitel: 'Szenario: {name}',
  szenarioFrist: 'Noch {wochen}.',
  auftragTitel: 'Auftrag: {kunde}',
  auftragFrist: 'Noch {wochen}, bis Woche {woche} in Jahr {jahr}.',
  auftragFristJetzt: 'Letzte Woche der Frist.',
  auftragBereit: 'Passender Drache im Stall bereit.',
  festtagHeute: 'Diese Woche.',
  festtagIn: 'In {wochen}.',
  genannt: 'Angemeldet: {namen}.',
  nichtsGenannt: 'Noch niemand angemeldet.',
  nennungFrei: 'Anmeldungen frei.',
  selbstOffen: 'Dein eigener Start steht noch aus.',
  /** Kampfliga (ADR 0033): nächster Gegner und Tabellenstand der Liga, in der das Gestüt zuletzt gekämpft hat. */
  ligaGegner: 'Kampf {wann}: gegen {gegner} aus {gestuet}.',
  ligaHeute: 'diese Woche',
  /** Hinter der Zahl der Anmeldungen, wenn ein Ligakampf angemeldet ist (er belegt keine Anmeldung). */
  dazuLigakampf: ', dazu der Ligakampf',
  ligaWoche: 'in Woche {woche}',
  ligaStand: '{liga}: Platz {platz} von {von}, {punkte}.',
  lehrauftragTitel: '{technik} für {name}',
  lehrauftrag: 'Bei {coach}: {wochen} von {gesamt} Wochen.',
  fortbildungTitel: 'Fortbildung: {name}',
  fortbildung: '{wochen} von {gesamt} Wochen, zurück ab Woche {zurueck}.',
  schlupfTitel: 'Ei von {mutter}',
  schlupfJetzt: 'Schlüpft diese Woche.',
  schlupfIn: 'Schlüpft in {wochen}.',
  /** Schonung (A5): Wortlaut vom Auftraggeber abgenommen, 2026-12-04. */
  schonungTitel: '{name} wird geschont',
  schonung: 'Einsatzbereit ab Woche {woche}.',
  besuchTitel: 'Besuch: {name}',
  besuchWunsch: 'Möchte {wunsch} sehen.',
  besuchWunschMehrere: 'Möchten {wunsch} sehen.',
  besuchFrist: 'Noch {wochen}.',
  besuchFristJetzt: 'Nur noch diese Woche.',
  briefVon: 'Von {absender}.',
  /** Nächstes Ziel (G8), vorläufig, abzunehmen. */
  zielLigaTitel: 'Noch {fehlt} Ruf bis zur {liga}',
  zielLiga: 'Ruf {ist} von {soll}.',
  zielFarbschlagTitel: 'Farbschlag „{auspraegung}“: {ist} von {soll} Tieren',
  zielFarbschlagMerkmal: '{art} · {merkmal}.',
  zielFarbschlag: 'Reinerbig aus {ist} von {soll} Generationen.',
  zielFarbschlagBereit: 'Bereit für die Anmeldung beim Verband.',
  zielEhrengastTitel: '{name} auf dem Weg zum Ehrengast',
  zielEhrengast: '{ist} von {soll} Bedingungen erfüllt.',
} as const;
