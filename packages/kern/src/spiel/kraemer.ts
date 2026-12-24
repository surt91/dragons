/**
 * Ankauf beim Krämer (ADR 0055): Kaspar sucht in jeder Jahreszeit eine einfache Ware an einem Nahziel (`KRAEMER_WAREN`).
 * Freie Ausflüge dorthin bringen nebenbei Portionen mit (`mitKraemerfund`), im Laden kauft er alles auf einmal an
 * (`verkaufeFunde`). Gegenstände, Fundstücke, Andenken und Glücksbringer sind einmalig und nie verkäuflich.
 */
import { AUSFLUGSZIELE, type AusflugszielId } from './daten/ausfluege.ts';
import { KRAEMER_ANKAUF, KRAEMER_TEXTE, KRAEMER_WAREN, KRAEMER_WECHSEL, KRAEMER_ZIELE, type KraemerWare, type KraemerZiel } from './daten/kraemer.ts';
import { WOCHEN_JE_JAHR, festerZufall, kalender } from './grundlagen.ts';
import { type KraemerFund, type Spielstand, Spielfehler } from './typen.ts';

/** Laufende Nummer der Jahreszeit seit Spielbeginn. */
function jahreszeitNummer(woche: number): number {
  return Math.floor(woche / (WOCHEN_JE_JAHR / 4));
}

/** Wo Kaspar in der Jahreszeit dieser Woche suchen lässt: der Anfang folgt aus dem Weltsamen, danach reihum. */
function zielIn(stand: Spielstand, woche: number): KraemerZiel {
  const k = kalender(woche);
  const anfang = festerZufall(stand.zufall.seed, 'kraemer').ganzzahl(0, KRAEMER_ZIELE.length - 1);
  return KRAEMER_ZIELE[(anfang + k.jahr + KRAEMER_WECHSEL[k.jahreszeit]) % KRAEMER_ZIELE.length]!;
}

function wareIn(stand: Spielstand, woche: number): KraemerWare {
  return KRAEMER_WAREN[kalender(woche).jahreszeit][zielIn(stand, woche)];
}

/** Die Funde, die Kaspar noch annimmt. */
function gueltigeFunde(stand: Spielstand): KraemerFund[] {
  return (stand.kraemer ?? []).filter((f) => jahreszeitNummer(stand.woche) - jahreszeitNummer(f.woche) <= KRAEMER_ANKAUF.nachfrist);
}

function fundDieserJahreszeit(stand: Spielstand): KraemerFund | undefined {
  return gueltigeFunde(stand).find((f) => jahreszeitNummer(f.woche) === jahreszeitNummer(stand.woche));
}

export interface KraemerGesuch extends KraemerWare {
  readonly ziel: KraemerZiel;
  /** Name des Ausflugsziels. */
  readonly ort: string;
  /** Portionen, die das Gestüt in dieser Jahreszeit schon mitgebracht hat (auch verkaufte). */
  readonly gefunden: number;
  readonly hoechstens: number;
  /** Preis je Portion. */
  readonly preis: number;
}

/** Was Kaspar in dieser Jahreszeit sucht. */
export function kraemerGesuch(stand: Spielstand): KraemerGesuch {
  const ziel = zielIn(stand, stand.woche);
  return {
    ...wareIn(stand, stand.woche), ziel, ort: AUSFLUGSZIELE[ziel].name, gefunden: fundDieserJahreszeit(stand)?.gefunden ?? 0,
    hoechstens: KRAEMER_ANKAUF.jeJahreszeit, preis: KRAEMER_ANKAUF.preis,
  };
}

/**
 * Ein freier Ausflug zu `ziel` ist zu Ende: Sucht Kaspar dort gerade etwas und nimmt er noch mehr, bringt das Gestüt
 * eine Portion mit. `zeile` ist die Wirkung für den Bericht oder `null`.
 */
export function mitKraemerfund(stand: Spielstand, ziel: AusflugszielId): { stand: Spielstand; zeile: string | null } {
  const gesuch = kraemerGesuch(stand);
  if (gesuch.ziel !== ziel || gesuch.gefunden >= gesuch.hoechstens) return { stand, zeile: null };
  const alt = fundDieserJahreszeit(stand);
  const fund: KraemerFund = { woche: stand.woche, gefunden: gesuch.gefunden + 1, verkauft: alt?.verkauft ?? 0 };
  return {
    stand: { ...stand, kraemer: [...gueltigeFunde(stand).filter((f) => f !== alt), fund] },
    zeile: KRAEMER_TEXTE.mitgebracht.replace('{portion}', gesuch.portion),
  };
}

export interface KraemerAnkauf {
  /** Was zum Verkauf bereitliegt, das Ältere zuerst. */
  readonly posten: readonly { readonly name: string; readonly anzahl: number; readonly erloes: number }[];
  readonly erloes: number;
}

/** Was Kaspar jetzt ankaufen würde. */
export function kraemerAnkauf(stand: Spielstand): KraemerAnkauf {
  const posten = gueltigeFunde(stand).filter((f) => f.gefunden > f.verkauft).map((f) => {
    const anzahl = f.gefunden - f.verkauft;
    return { name: wareIn(stand, f.woche).name, anzahl, erloes: anzahl * KRAEMER_ANKAUF.preis };
  });
  return { posten, erloes: posten.reduce((a, p) => a + p.erloes, 0) };
}

/** Prüft den Verkauf an Kaspar; Grund oder `null`. */
export function pruefeFundverkauf(stand: Spielstand): string | null {
  return kraemerAnkauf(stand).posten.length === 0 ? KRAEMER_TEXTE.nichtsDabei : null;
}

/** Verkauft alle mitgebrachten Portionen an Kaspar. */
export function verkaufeFunde(stand: Spielstand): Spielstand {
  const grund = pruefeFundverkauf(stand);
  if (grund) throw new Spielfehler('nichtsZuVerkaufen', grund);
  return {
    ...stand,
    gestuet: { ...stand.gestuet, geld: Math.round((stand.gestuet.geld + kraemerAnkauf(stand).erloes) * 10) / 10 },
    kraemer: gueltigeFunde(stand).map((f) => ({ ...f, verkauft: f.gefunden })),
  };
}
