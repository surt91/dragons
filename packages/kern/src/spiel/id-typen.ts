/**
 * Zyklusfreie Basis-ID- und Wert-Typen des Spielkerns.
 *
 * Datenkataloge (`daten/wettbewerb.ts`, `daten/rivalen.ts` …) importieren diese einfachen Aufzählungen von hier
 * statt aus `typen.ts`, weil `typen.ts` wiederum Typen aus den Datenkatalogen verwendet. Alle Exporte werden in
 * `typen.ts` unverändert weitergereicht.
 */

/**
 * Disziplinen in ihrer Reihenfolge (Anschlagbrett, Jahreswertung). Eine neue Disziplin kommt hier hinzu; jede Tabelle
 * und jede Fallunterscheidung über `Disziplin` meldet dann einen Typfehler. Felder je Disziplin im Spielstand füllt
 * das Laden auf (`ergaenzeAufzaehlungen` in `speichern.ts`).
 */
export const DISZIPLINEN = ['schau', 'rennen', 'zielschiessen', 'kampf'] as const;
export type Disziplin = (typeof DISZIPLINEN)[number];

export type Jahreszeit = 'fruehling' | 'sommer' | 'herbst' | 'winter';

/** Ligen als Leiter (ADR 0011): Dorf, Regional, Königlich. */
export type Liga = 'dorf' | 'regional' | 'koeniglich';

export type Streckenprofil = 'sprint' | 'langstrecke' | 'bergpass';
/** Zielbahn des Zielschießens (wettbewerbe.md): Scheiben (Präzision), Weitziele (Reichweite), Tonkrüge (Odem-Kraft). */
export type Zielbahn = 'scheiben' | 'weite' | 'kruege';
/**
 * Ringregel des Kampfs (wettbewerbe.md, Kampf): wechselt von Festtag zu Festtag wie Strecke und Zielbahn. Drängen
 * (Stärke, Masse), Flammengang (Odem-Kraft), Bänderjagd (Wendigkeit); Stellwerte in `RINGREGELN` (`daten/minispiele.ts`).
 */
export type Ringregel = 'draengen' | 'flammengang' | 'baenderjagd';
/** Kampfart (ADR 0036): sportlicher Bänderkampf (Kampfliga) oder K.-o.-Kampf mit Lebenspunkten (Turnier & Abenteuer). */
export const KAMPFARTEN = ['baender', 'ko'] as const;
export type Kampfart = (typeof KAMPFARTEN)[number];
/** Rennklasse nach Bauplan (ADR 0017): Flugrennen für Drachen, die fliegen, Bodenrennen für die übrigen. */
export type Rennklasse = 'flug' | 'boden';

/** Bindungsstufen (drachenleben.md): Scheu 0–19, Vertraut 20–49, Verbunden 50–79, Seelenband 80–100. */
export type Bindungsstufe = 'scheu' | 'vertraut' | 'verbunden' | 'seelenband';

export type EigenheitId =
  | 'angeber' | 'lampenfieber' | 'draufgaenger' | 'scharfschuetze' | 'kaempferherz'
  | 'eitel' | 'sonnenanbeter' | 'winterkind' | 'gesellig' | 'einzelgaenger' | 'genuegsam'
  | 'anhaenglich' | 'eigensinnig' | 'naschkatze' | 'lernbegierig' | 'faulpelz'
  | 'beschuetzer' | 'fuersorglich' | 'wasserratte' | 'zaeh'
  | 'schmetterlingsjaeger' | 'schnarcher' | 'sternengucker' | 'schattenfaenger';

/** Körperliche Leistungsattribute mit Ausprägung (entwickeln sich durch Wachstum und Training). */
export type Leistungsattribut =
  | 'staerke' | 'masse' | 'panzerung' | 'ausdauer' | 'geschwindigkeit' | 'wendigkeit'
  | 'odemKraft' | 'odemReichweite' | 'praezision' | 'konstitution';

export const LEISTUNGSATTRIBUTE: readonly Leistungsattribut[] = [
  'staerke', 'masse', 'panzerung', 'ausdauer', 'geschwindigkeit', 'wendigkeit',
  'odemKraft', 'odemReichweite', 'praezision', 'konstitution',
];
