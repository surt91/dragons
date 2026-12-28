/**
 * Schriften im gezeichneten Bild der Minispiele: dieselben wie in der Oberfläche (IM Fell English, EB Garamond), nur
 * kleine Angaben bleiben in der gut lesbaren Atkinson Hyperlegible. Einzige Stelle für Familien, Gewichte und diese
 * Regel; die Zeichendateien setzen `ctx.font` nur mit `schriftImBild` (test/schrift.test.ts).
 *
 * Geladen sind die Schriften schon vor dem Start der App: Das Vorladen holt in Stufe 1 alle `@font-face` der
 * Stilblätter, auch die, die nur die Leinwand braucht (lib/vorladen/laden.ts).
 *
 * Keine der Schriften hat ✓, ✗ oder ♥, IM Fell English auch kein Minus (−): Zeichen malen, Werte mit Minus als `anzeige`.
 */

import { aufTelefon } from '../lib/geraet.ts';

/** Dieselben Familien wie `--schrift-titel` und `--schrift-text` in stil/grundlagen.css; die Leinwand kennt kein `var()`. */
export const TITEL = "'Ziffern', 'IM Fell English', 'P052', 'Palatino Linotype', Georgia, serif";
export const TEXT = "'EB Garamond', 'P052', 'Palatino Linotype', Georgia, serif";
const ATKINSON = "'Atkinson Hyperlegible Next Variable', sans-serif";

const ROLLEN = {
  /** Kurze Worte groß auf Papier: Meldungen am Schießstand. IM Fell English gibt es nur in 400 (kein künstliches Fett). */
  titel: { familie: TITEL, gewicht: 400 },
  /** Namen, Schilder, Zettel, Sprechblase. */
  schild: { familie: TEXT, gewicht: 600 },
  /** Punkte, Schaden, Countdown, Rückmeldung im Takt und was ohne Papier auf dem Bild steht („Los!“, „Ziel“): kräftig, damit es sich abhebt. */
  anzeige: { familie: TEXT, gewicht: 700 },
} as const;

export type SchriftRolle = keyof typeof ROLLEN;

/**
 * Darunter bleibt es bei Atkinson. Gemessen in Einheiten der Leinwand, nicht in Bildschirmpunkten: Im Lauf ist eine
 * Einheit ab 1280 × 720 mindestens ein Bildschirmpunkt (ADR 0058), und keine Beschriftung wechselt die Schrift, wenn sich die Fenstergröße ändert.
 */
const KLEIN_UNTER = 14;
const KLEIN_GEWICHT = 700;

/** Die Schriften der Oberfläche wirken kleiner als Atkinson (wie `--groesse-text` in grundlagen.css) und werden so viel größer gesetzt. */
const AUSGLEICH = 1.1;

/** Auf dem Smartphone ist eine Einheit nur gut ein halber Bildschirmpunkt (ADR 0065). */
const KLEINSTE_AUF_TELEFON = 18;

/** Größe einer kleinen Beschriftung, für deren Schild Platz zum Wachsen ist: Auf dem Smartphone bleibt sie lesbar. */
export const lesbareGroesse = (groesse: number): number => (aufTelefon() ? Math.max(groesse, KLEINSTE_AUF_TELEFON) : groesse);

/**
 * Angabe für `ctx.font`. `groesse` ist die Größe in Einheiten der Leinwand, gemessen an Atkinson. Schrumpft eine
 * Beschriftung im Lauf, nennt `kleinste` ihre kleinste Größe: Danach richtet sich die Schrift, damit sie nicht mittendrin wechselt.
 */
export function schriftImBild(rolle: SchriftRolle, groesse: number, kleinste: number = groesse): string {
  if (kleinste < KLEIN_UNTER) return `${KLEIN_GEWICHT} ${groesse}px ${ATKINSON}`;
  const { familie, gewicht } = ROLLEN[rolle];
  return `${gewicht} ${(groesse * AUSGLEICH).toFixed(1)}px ${familie}`;
}
