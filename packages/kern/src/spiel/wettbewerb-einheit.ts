/**
 * Ergebnisse in der Einheit ihrer Disziplin (ADR 0021, `WERTUNG`): runden, vergleichen und als Text zeigen. Eine
 * Stelle für alle Ranglisten, Briefe und Fenster: Was gleich aussieht, ist auch gleich (gerundet wird im Kern auf
 * genau die Stellen der Anzeige), und was besser aussieht, steht weiter vorn.
 */
import { KAMPF_PUNKTE } from './daten/minispiele.ts';
import { WERTUNG, type Einheit } from './daten/wettbewerb.ts';
import type { Disziplin, Spielstand, StartErgebnis } from './typen.ts';

/** Rundet ein Ergebnis auf die Stellen seiner Disziplin. */
export function rundeErgebnis(disziplin: Disziplin, x: number): number {
  const f = 10 ** WERTUNG[disziplin].stellen;
  return Math.round(x * f) / f;
}

/** Ob `a` echt besser ist als `b` (Rennen: kürzer, sonst: mehr). */
export function besserAls(disziplin: Disziplin, a: number, b: number): boolean {
  return WERTUNG[disziplin].richtung * (a - b) > 0;
}

/** Sortierung „Bester zuerst“ für Ranglisten. */
export function ordnung(disziplin: Disziplin): (a: { readonly ergebnis: number }, b: { readonly ergebnis: number }) => number {
  const r = WERTUNG[disziplin].richtung;
  return (a, b) => r * (b.ergebnis - a.ergebnis);
}

/** Platz eines Ergebnisses unter anderen: 1 + Zahl der echt besseren (Gleichstand teilt sich den Platz). */
export function platzUnter(disziplin: Disziplin, ergebnis: number, andere: readonly number[]): number {
  return 1 + andere.filter((x) => besserAls(disziplin, x, ergebnis)).length;
}

function zahl(x: number, stellen: number): string {
  return x.toFixed(stellen).replace('.', ',');
}

/** Rennzeit als Text: „48,20 s“, ab einer Minute „1:23,45“. */
function zeitText(sekunden: number): string {
  if (sekunden < 60) return `${zahl(sekunden, 2)} s`;
  const min = Math.floor(sekunden / 60);
  const rest = sekunden - 60 * min;
  return `${min}:${rest < 10 ? '0' : ''}${zahl(rest, 2)}`;
}

/**
 * Kampfwertung in Sieg und Punkte zerlegt: Ein Sieg zählt `KAMPF_PUNKTE.sieg` vor den Punkten (so stehen Sieger vor
 * Verlierern). Die eine Stelle, die die Zahl der Rangliste so liest.
 */
export function kampfwertung(wertung: number): { readonly sieg: boolean; readonly punkte: number } {
  const sieg = wertung >= KAMPF_PUNKTE.sieg;
  return { sieg, punkte: Math.round(sieg ? wertung - KAMPF_PUNKTE.sieg : wertung) };
}

const TEXT: Readonly<Record<Einheit, (x: number, stellen: number) => string>> = {
  zeit: (x) => zeitText(x),
  punkte: (x, stellen) => `${zahl(x, stellen)} ${x === 1 ? 'Punkt' : 'Punkte'}`,
  richterpunkte: (x, stellen) => `${zahl(x, stellen)} Punkte`,
  // Die feinen Punkte des Kampfs zeigt nichts mehr (ADR 0033): nur, ob es ein Sieg war.
  kampf: (x) => (kampfwertung(x).sieg ? 'Sieg' : 'ohne Sieg'),
};

/** Ergebnis als Text in der Einheit der Disziplin: „1:23,45“, „37 Punkte“, „78,4 Punkte“. */
export function ergebnisText(disziplin: Disziplin, x: number): string {
  const w = WERTUNG[disziplin];
  return TEXT[w.einheit](rundeErgebnis(disziplin, x), w.stellen);
}

/** Ergebnis als Zahl ohne Einheit (für Tabellen mit Spaltenkopf): „83,45“, „37“, „78,4“. */
export function ergebnisZahl(disziplin: Disziplin, x: number): string {
  const w = WERTUNG[disziplin];
  return ZAHL[w.einheit](rundeErgebnis(disziplin, x), w.stellen);
}

/** Zahl ohne Einheit; im Kampf nur „Sieg“ bzw. „–“ (die feinen Punkte zeigt nichts, ADR 0033) – nie die gespeicherte Summe. */
const ZAHL: Readonly<Record<Einheit, (x: number, stellen: number) => string>> = {
  zeit: (x, stellen) => zahl(x, stellen),
  punkte: (x, stellen) => zahl(x, stellen),
  richterpunkte: (x, stellen) => zahl(x, stellen),
  kampf: (x) => (kampfwertung(x).sieg ? 'Sieg' : '–'),
};

/** Name der Wertung für Spaltenköpfe: „Zeit“, „Punkte“. */
export function wertungsName(disziplin: Disziplin): string {
  return WERTUNGS_NAMEN[WERTUNG[disziplin].einheit];
}

const WERTUNGS_NAMEN: Readonly<Record<Einheit, string>> = { zeit: 'Zeit', punkte: 'Punkte', richterpunkte: 'Punkte', kampf: 'Ausgang' };

/**
 * Abstand zu einem besseren Ergebnis als Text: „+2,31 s“ im Rennen, „−4“ bei Punkten; `null`, wenn `x` nicht
 * schlechter ist.
 */
export function abstandText(disziplin: Disziplin, x: number, besser: number): string | null {
  if (!besserAls(disziplin, besser, x)) return null;
  const w = WERTUNG[disziplin];
  return ABSTAND[w.einheit](zahl(Math.abs(rundeErgebnis(disziplin, x - besser)), w.stellen), x, besser);
}

const ABSTAND: Readonly<Record<Einheit, (betrag: string, x: number, besser: number) => string>> = {
  zeit: (d) => `+${d} s`,
  punkte: (d) => `−${d}`,
  richterpunkte: (d) => `−${d}`,
  // Die feinen Punkte zeigt nichts (ADR 0033): nur, ob der Abstand ein Sieg war.
  kampf: (_d, x, besser) => (kampfwertung(x).sieg === kampfwertung(besser).sieg ? 'knapp dahinter' : 'ohne Sieg'),
};

/**
 * Ob ein gespeichertes Ergebnis in der heutigen Einheit steht. Rennen und Zielschießen werten erst seit ADR 0021 direkt;
 * ältere Ergebnisse (ohne `direkt`) tragen dort eine abstrakte Leistungszahl (größer war besser). Die Schau ist
 * unverändert in Punkten.
 */
export function inHeutigerEinheit(e: { readonly disziplin: Disziplin; readonly direkt?: boolean }): boolean {
  return !wertetDirekt(e.disziplin) || e.direkt === true;
}

/** Ob eine Disziplin direkt aus dem Minispiel wertet (dann tragen neue Ergebnisse `direkt: true`). */
export function wertetDirekt(disziplin: Disziplin): boolean {
  const art = WERTUNG[disziplin].art;
  switch (art) {
    case 'direkt': return true;
    case 'korridor': return false;
    default: return art satisfies never;
  }
}

/** Kennzeichen eines neuen Ergebnisses bzw. einer Begegnung: `{ direkt: true }` in direkt gewerteten Disziplinen. */
export function direktKennzeichen(disziplin: Disziplin): { readonly direkt?: true } {
  return wertetDirekt(disziplin) ? { direkt: true } : {};
}

/** Sortierung „Bester zuerst“ für ein gespeichertes Ergebnis (alte Leistungszahlen: größer ist besser). */
export function ordnungFuer(e: { readonly disziplin: Disziplin; readonly direkt?: boolean }): (a: { readonly ergebnis: number }, b: { readonly ergebnis: number }) => number {
  return inHeutigerEinheit(e) ? ordnung(e.disziplin) : (a, b) => b.ergebnis - a.ergebnis;
}

/** Text eines gespeicherten Ergebnisses: in der Einheit der Disziplin, alte Leistungszahlen als „Wertung 39,7“. */
export function gespeichertesErgebnisText(e: { readonly disziplin: Disziplin; readonly direkt?: boolean }, x: number): string {
  return inHeutigerEinheit(e) ? ergebnisText(e.disziplin, x) : `Wertung ${zahl(x, 1)}`;
}

/**
 * Platz eines Ergebnisses, an dem Pokal, Rosette, Titel, Urkunde, Ruf und Podest hängen – die eine Stelle, die `platz`
 * für solche Folgen liest. `null` beim Ligakampf (ADR 0033): Er hat keinen Platz; seine Ehren kommen über die
 * Ligatabelle am Jahresende (Ligapokal, Podest der Liga).
 */
export function ehrenplatz(e: Pick<StartErgebnis, 'platz'>): number | null {
  return e.platz ?? null;
}

/**
 * Zählt eine Veranstaltung schon für Jahreswertung und Ligatabelle? Ihre Woche ist vorbei, oder es ist ihre Woche und
 * der eigene Start in ihr ist ausgetragen (kein eigener Start mehr offen). So stimmt die Wertung direkt nach dem
 * eigenen Start, nicht erst nach dem Wochenende (Spieltest 2, Nr. 27). Was das Personal führt, trägt erst das
 * Wochenende aus; bis dahin zählt die Veranstaltung nicht.
 */
export function veranstaltungGewertet(stand: Spielstand, v: { readonly id: string; readonly woche: number }): boolean {
  if (v.woche < stand.woche) return true;
  if (v.woche !== stand.woche) return false;
  return stand.wettbewerb.ergebnisse.some((e) => e.veranstaltungId === v.id)
    && !stand.wettbewerb.offeneStarts.some((x) => x.veranstaltungId === v.id);
}
