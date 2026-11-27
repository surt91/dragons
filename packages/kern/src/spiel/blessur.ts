/**
 * Leichte Blessur (wettbewerbe.md, Kampf; drachenleben.md): Nach einer klaren Niederlage im Kampf holt sich ein Drache
 * selten eine Blessur. Nichts Bleibendes – er wird ein paar Wochen geschont (`schonungsGrund` in `unterwegs.ts`): Er
 * startet nicht, trainiert nicht und geht nicht auf Expedition. Der Wochenlauf heilt sie (`heileBlessuren`).
 *
 * Zufall: je Anlass ein eigener, benannter Strom aus dem Weltsamen (`festerZufall(seed, 'blessur:…')`), kein bestehender
 * Strom wird geteilt. Riskante Wahlen in Abenteuern können später dieselbe Funktion nutzen.
 */
import { BLESSUR, BLESSUR_TEXTE, EIGENHEIT_WIRKUNG } from './daten/drachenleben.ts';
import { hatEigenheit, mitLebensbuch } from './drachenleben.ts';
import { auspraegung, festerZufall, fuelleText, kalender, mitDrache, phaenotypVon } from './grundlagen.ts';
import type { Drache, Ereignis, Spielstand } from './typen.ts';

/** Wahrscheinlichkeit einer Blessur bei so vielen Bändern Rückstand und dieser Konstitution (0 unter `abRueckstand`). */
export function blessurChance(rueckstand: number, konstitution: number): number {
  if (rueckstand < BLESSUR.abRueckstand) return 0;
  const p = BLESSUR.chance * BLESSUR.jeWeiteresBand ** (rueckstand - BLESSUR.abRueckstand)
    * (1 + BLESSUR.konstitution * (50 - konstitution) / 100);
  return Math.min(BLESSUR.hoechstens, Math.max(0, p));
}

/** Dauer einer Blessur in Wochen nach der Konstitution. */
export function blessurWochen(konstitution: number): number {
  return konstitution < BLESSUR.langsamUnter ? BLESSUR.wochen[1] : BLESSUR.wochen[0];
}

/**
 * Zieht nach einem Anlass (`schluessel`, z. B. die Start-ID) mit eigenem Zufallsstrom, ob sich der Drache eine Blessur
 * holt. Liefert die Woche (absolut), ab der er wieder gesund ist, oder `null`.
 */
export function ziehBlessur(seed: number, schluessel: string, d: Drache, rueckstand: number, woche: number): number | null {
  const konstitution = auspraegung(d, woche, phaenotypVon(d)).konstitution;
  const chance = blessurChance(rueckstand, konstitution) * (hatEigenheit(d, 'zaeh') ? EIGENHEIT_WIRKUNG.zaehBlessur : 1);
  if (chance <= 0 || !festerZufall(seed, `blessur:${schluessel}`).chance(chance)) return null;
  // Geschont in den Wochen nach dem Kampf: Bei zwei Wochen ist der Drache zum nächsten Festtag wieder da, bei drei nicht.
  return woche + 1 + blessurWochen(konstitution);
}

/** Der Drache mit Blessur bis zur Woche `bis` und dem Eintrag im Lebensbuch (`anlass`, z. B. „im Dorfkampf“). */
export function mitBlessur(d: Drache, woche: number, bis: number, anlass: string): Drache {
  return mitLebensbuch({ ...d, blessur: { seit: woche, bis } }, { woche, art: 'blessur', text: fuelleText(BLESSUR_TEXTE.lebensbuch, d, { anlass }) });
}

/** Text der Blessur für Bericht und Ergebnis. */
export function blessurText(d: Drache, anlass: string, bis: number): string {
  return fuelleText(BLESSUR_TEXTE.ereignis, d, { anlass, woche: String(kalender(bis).wocheImJahr) });
}

/** Wochenlauf (nach dem Wechsel in die neue Woche): Blessuren, deren Schonung vorbei ist, heilen. */
export function heileBlessuren(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  for (const d of Object.values(stand.drachen)) {
    if (!d.blessur || stand.woche < d.blessur.bis) continue;
    const { blessur: _, ...gesund } = d;
    s = mitDrache(s, gesund);
    // Nur eigene Drachen im Gestüt bekommen eine Zeile im Bericht.
    if (d.status === 'stall') ereignisse.push({ art: 'blessur', text: fuelleText(BLESSUR_TEXTE.geheilt, d), drachenId: d.id });
  }
  return { stand: s, ereignisse };
}
