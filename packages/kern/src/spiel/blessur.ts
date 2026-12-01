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
import { personalAbwesend } from './gestuet.ts';
import { auspraegung, festerZufall, fuelleText, kalender, mitDrache, phaenotypVon } from './grundlagen.ts';
import type { Drache, Ereignis, Personal, Spielstand } from './typen.ts';

/** Anwesende (nicht auf Fortbildung befindliche) Tierärztin des Gestüts oder `null`. */
export function anwesendeTieraerztin(stand: Pick<Spielstand, 'personal' | 'woche'>): Personal | null {
  return stand.personal.find((p) => p.rolle === 'wissenschaftler' && p.fach === 'tieraerztin' && !personalAbwesend(stand, p)) ?? null;
}

/** Wahrscheinlichkeit einer Blessur im Bänderkampf bei so vielen Bändern Rückstand und dieser Konstitution (0 unter `abRueckstand`). */
export function blessurChance(rueckstand: number, konstitution: number): number {
  if (rueckstand < BLESSUR.abRueckstand) return 0;
  const p = BLESSUR.chance * BLESSUR.jeWeiteresBand ** (rueckstand - BLESSUR.abRueckstand)
    * (1 + BLESSUR.konstitution * (50 - konstitution) / 100);
  return Math.min(BLESSUR.hoechstens, Math.max(0, p));
}

/**
 * Wahrscheinlichkeit einer Blessur im K.-o.-Kampf nach eigenem Rest-LP-Anteil (0..1, ADR 0037):
 * - 0 LP (K. o.): sichere Blessur, nur bei hoher Konstitution (> 50) und Eigenheit `zäh` leicht gemildert (min. 75 %).
 * - 1–25 % Rest-LP: spürbare Chance (~40 %, nach Konstitution und `zäh`).
 * - über 25 % Rest-LP: 0.
 */
export function koBlessurChance(restLpAnteil: number, konstitution: number, zaeh = false): number {
  const k = BLESSUR.ko;
  if (restLpAnteil > k.abRestLpAnteil) return 0;
  if (restLpAnteil <= 0) {
    const konstFaktor = 1 - (Math.max(0, konstitution - 50) / 50) * k.koKonstitutionAbzug;
    const p = k.beiKoChance * konstFaktor * (zaeh ? k.koZaehFaktor : 1);
    return Math.max(k.koMindestChance, Math.min(1, p));
  }
  const p = k.beiNiedrigChance
    * (1 + (k.niedrigKonstitution * (50 - konstitution)) / 100)
    * (zaeh ? EIGENHEIT_WIRKUNG.zaehBlessur : 1);
  return Math.min(k.niedrigHoechstens, Math.max(0, p));
}

/** Dauer einer Blessur in Wochen nach der Konstitution; eine anwesende Tierärztin verkürzt sie auf mindestens eine Woche. */
export function blessurWochen(konstitution: number, mitTieraerztin = false): number {
  const basis = konstitution < BLESSUR.langsamUnter ? BLESSUR.wochen[1] : BLESSUR.wochen[0];
  return mitTieraerztin ? Math.max(1, basis - BLESSUR.tieraerztinKuerzung) : basis;
}

/**
 * Zieht nach einem Bänderkampf (`schluessel`, z. B. die Start-ID) mit eigenem Zufallsstrom, ob sich der Drache eine Blessur
 * holt. Liefert die Woche (absolut), ab der er wieder gesund ist, oder `null`.
 */
export function ziehBlessur(
  seed: number, schluessel: string, d: Drache, rueckstand: number, woche: number, mitTieraerztin = false,
): number | null {
  const konstitution = auspraegung(d, woche, phaenotypVon(d)).konstitution;
  const chance = blessurChance(rueckstand, konstitution) * (hatEigenheit(d, 'zaeh') ? EIGENHEIT_WIRKUNG.zaehBlessur : 1);
  if (chance <= 0 || !festerZufall(seed, `blessur:${schluessel}`).chance(chance)) return null;
  return woche + 1 + blessurWochen(konstitution, mitTieraerztin);
}

/**
 * Zieht nach einem K.-o.-Kampf (Turnier oder Abenteuer-Kampfprobe) nach dem niedrigsten eigenen Rest-LP-Anteil (0..1),
 * ob sich der Drache eine Blessur holt. Liefert die Woche (absolut), ab der er wieder gesund ist, oder `null`.
 */
export function ziehKoBlessur(
  seed: number, schluessel: string, d: Drache, restLpAnteil: number, woche: number, mitTieraerztin = false,
): number | null {
  const konstitution = auspraegung(d, woche, phaenotypVon(d)).konstitution;
  const chance = koBlessurChance(restLpAnteil, konstitution, hatEigenheit(d, 'zaeh'));
  if (chance <= 0 || !festerZufall(seed, `blessur:${schluessel}`).chance(chance)) return null;
  return woche + 1 + blessurWochen(konstitution, mitTieraerztin);
}

/** Der Drache mit Blessur bis zur Woche `bis` und dem Eintrag im Lebensbuch (`anlass`, z. B. „im Dorfkampf“). */
export function mitBlessur(d: Drache, woche: number, bis: number, anlass: string, versorgt = false): Drache {
  return mitLebensbuch(
    { ...d, blessur: { seit: woche, bis, ...(versorgt ? { versorgt: true } : {}) } },
    { woche, art: 'blessur', text: fuelleText(BLESSUR_TEXTE.lebensbuch, d, { anlass }) },
  );
}

/** Text der Blessur für Bericht und Ergebnis. */
export function blessurText(d: Drache, anlass: string, bis: number, tieraerztin?: string | null): string {
  const woche = String(kalender(bis).wocheImJahr);
  return tieraerztin
    ? fuelleText(BLESSUR_TEXTE.ereignisVersorgt, d, { anlass, woche, tieraerztin })
    : fuelleText(BLESSUR_TEXTE.ereignis, d, { anlass, woche });
}

/**
 * Wochenlauf (nach dem Wechsel in die neue Woche): Ist eine Tierärztin anwesend, versorgt sie noch unversorgte
 * Blessuren eigener Stalldrachen und verkürzt die verbleibende Schonung um `BLESSUR.tieraerztinKuerzung` (auf
 * mindestens eine Woche). Danach heilen alle Blessuren, deren Schonung vorbei ist.
 */
export function heileBlessuren(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  const aerztin = anwesendeTieraerztin(s);
  for (const d0 of Object.values(stand.drachen)) {
    let d = d0;
    let blessur = d.blessur;
    if (!blessur) continue;
    if (aerztin && d.status === 'stall' && !blessur.versorgt && blessur.bis - stand.woche > 1) {
      const bisNeu = Math.max(stand.woche + 1, blessur.bis - BLESSUR.tieraerztinKuerzung);
      blessur = { ...blessur, bis: bisNeu, versorgt: true };
      d = { ...d, blessur };
      s = mitDrache(s, d);
      ereignisse.push({
        art: 'blessur',
        text: fuelleText(BLESSUR_TEXTE.versorgt, d, { tieraerztin: aerztin.name, woche: String(kalender(bisNeu).wocheImJahr) }),
        drachenId: d.id,
      });
    }
    if (stand.woche < blessur.bis) continue;
    const { blessur: _, ...gesund } = d;
    s = mitDrache(s, gesund);
    // Nur eigene Drachen im Gestüt bekommen eine Zeile im Bericht.
    if (d.status === 'stall') ereignisse.push({ art: 'blessur', text: fuelleText(BLESSUR_TEXTE.geheilt, d), drachenId: d.id });
  }
  return { stand: s, ereignisse };
}
