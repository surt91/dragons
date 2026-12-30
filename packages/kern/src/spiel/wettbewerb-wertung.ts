/**
 * Wertung der Wettbewerbe (wettbewerbe.md, ADR 0002): Basiswert je Disziplin, Leistungskorridor mit seinen Einflüssen,
 * das p des Personals und die Gegnerfelder der Rivalen. Reine Rechnungen ohne Ablauf; Nennung und Auswertung stehen
 * in `wettbewerb.ts`, die Anzeige (Startaussicht, Anschlagbrett, Pokale) in `wettbewerb-anzeige.ts`.
 *
 * Eingang der Wertung für die anderen Module: Was je Disziplin verschieden ist, steht in `wertung/` (ein Modul je
 * Disziplin, zusammengeführt in `DISZIPLINWERTUNG`), das Gegnerfeld in `wertung/feld.ts`.
 *
 * Basiswert B = Attribute · Tagesform (Erschöpfung, Stimmung) · Erfahrungsfaktor · Altersfaktor · Techniken.
 * Korridor [B · (1 − u), B · (1 + o)] je Disziplin (`KORRIDOR`): Bindungsstufe und Eigenheiten verschieben nur die
 * Obergrenze o.
 *
 * Garantie (ADR 0002): Jedes Ergebnis liegt im Korridor seines Drachen – auch das kleine Rauschen und die verborgene
 * Tagesform der Gegner verschieben nur die Lage innerhalb des Korridors. Liegt die Untergrenze eines Drachen über der
 * Obergrenze eines anderen, ist die Reihenfolge deshalb unabhängig von p, Rauschen und Tagesform.
 */
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import { technikWirkung } from './besondere-tage.ts';
import { BINDUNG, EIGENHEITEN, EIGENHEIT_WIRKUNG } from './daten/drachenleben.ts';
import type { Stellwerte } from './daten/schwierigkeit.ts';
import { DISZIPLIN, type DisziplinDef } from './daten/wettbewerb.ts';
import { bindungsstufe, bindungsstufeDef, saisonSchluessel } from './drachenleben.ts';
import type { Veranstaltung } from './festtage.ts';
import { phaenotypVon } from './grundlagen.ts';
import type { Leistungsbezug } from './minispiele/fuehrung.ts';
import type { Disziplin, Drache, EigenheitId, Korridor, Spielstand } from './typen.ts';
import { DISZIPLINWERTUNG } from './wertung/disziplinen.ts';
import { faktoren } from './wertung/faktoren.ts';
import { feldVon } from './wertung/feld.ts';
import { type KorridorEinfluss, alsObjekt, verschiebung } from './wertung/gemeinsam.ts';
import type { Kampfgegnerwahl } from './wertung/kampf.ts';
import { korridorMitO } from './wertung/schau.ts';
import type { Aufgaben, Basiswert, Disziplinwertung, Minispielaufgabe } from './wertung/schnittstelle.ts';

export type { Basiswert, FeldStarter, Minispielaufgabe } from './wertung/schnittstelle.ts';
export { type KorridorEinfluss, coachP, erwartungP, runde, verschiebung } from './wertung/gemeinsam.ts';
export {
  SCHAU_TEILE, type SchauGegner, type SchauTeil, ergebnisImKorridor, imKorridor, korridor, schauBeitraege, schauErgebnis, schauIdealwert, schauTeilpunkte, schauwert,
} from './wertung/schau.ts';
export { type FeldRenngegner, rennGewichte, rennwert, startFahrwerte } from './wertung/rennen.ts';
export { type GegnerSchuss, type SchiessGegner, startZielwerte, zielGewichte, zielwert, zielwerteVon } from './wertung/zielschiessen.ts';
export {
  type Kampfausgang, type Kampfende, type Kampfgegner, type Kampfgegnerwahl, kampfAusEingaben, kampfBeiP, kampfgegnerIndex, startKampfwerte,
} from './wertung/kampf.ts';
export {
  feldBesetzung, gegnerImFeld, gegnerfeld, kampfNpcFuerRivale, kampfgegner, schauMeisterschaftsGegner, schiessMeisterschaftsGegner,
} from './wertung/feld.ts';

export function basiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp = phaenotypVon(d)): Basiswert {
  return DISZIPLINWERTUNG[v.disziplin].basiswert(d, v, woche, phaenotyp, faktoren(d, v));
}

/** Starts eines Drachen in der Saison (Jahr und Jahreszeit) vor der Woche `woche` bzw. in ihr. */
function startsInSaison(stand: Spielstand, drachenId: string, woche: number): number {
  const saison = saisonSchluessel(woche);
  return [...stand.wettbewerb.ergebnisse, ...stand.wettbewerb.offeneStarts]
    .filter((x) => x.drachenId === drachenId && saisonSchluessel(x.woche) === saison).length;
}

/** Einflüsse von Bindung und Eigenheiten auf die Korridor-Obergrenze dieses Starts. */
export function korridorEinfluesse(stand: Spielstand, d: Drache, v: Veranstaltung): KorridorEinfluss[] {
  const einfluesse: KorridorEinfluss[] = [];
  const stufe = bindungsstufeDef(d.bindung);
  if (stufe.korridorO !== 0) einfluesse.push({ quelle: 'bindung', text: `Bindung „${stufe.name}“`, o: stufe.korridorO });
  const eigen = (id: EigenheitId, o: number) => {
    const e = d.eigenheiten.find((x) => x.id === id);
    if (e) einfluesse.push({ quelle: 'eigenheit', text: e.aufgedeckt ? EIGENHEITEN[id].name : 'unbekannte Eigenheit', o, eigenheit: id });
  };
  const fach: DisziplinDef['eigenheit'] = DISZIPLIN[v.disziplin].eigenheit;
  if (fach) eigen(fach.id, fach.o);
  if (startsInSaison(stand, d.id, v.woche) < EIGENHEIT_WIRKUNG.lampenfieberStarts) eigen('lampenfieber', EIGENHEIT_WIRKUNG.lampenfieberO);
  if (bindungsstufe(d.bindung) === 'verbunden' || bindungsstufe(d.bindung) === 'seelenband') eigen('eigensinnig', BINDUNG.eigensinnigKorridorO);
  for (const t of technikWirkung(d, v).techniken) {
    const w = t.wirkung;
    const prefix = t.lernweg.weg === 'lehrauftrag' ? 'Meistertechnik' : 'Technik';
    einfluesse.push({ quelle: 'technik', text: `${prefix} „${t.name}“`, o: w.handhabung.korridorO ?? 0, handhabung: w.text });
  }
  return einfluesse;
}

/** Korridor eines eigenen Drachen für eine Schau (Bindung und Eigenheiten eingerechnet). */
export function korridorFuer(stand: Spielstand, d: Drache, v: Veranstaltung, b: number): Korridor {
  return korridorMitO(b, verschiebung(korridorEinfluesse(stand, d, v)));
}

/**
 * Bedingungen eines eigenen Drachen in einer Veranstaltung: Basiswert, Korridor (nur Schau) und die Aufgabe des
 * Minispiels mit dem Bezug. `einfluesse` sind Bindung und Eigenheiten dieses Starts (`korridorEinfluesse` ohne den
 * Start selbst). `schuetze` legt das Wackeln der Hand im Zielschießen und den Ablauf der Schau fest (Veranstaltung und Drache, damit Startaussicht,
 * Minispiel und Auswertung denselben Bezug haben). Gleich für Minispiel, Auswertung und Startaussicht.
 */
export function startbedingungen(
  seed: number, d: Drache, v: Veranstaltung, woche: number, einfluesse: readonly KorridorEinfluss[], schuetze: string, w: Stellwerte,
  kampf: Kampfgegnerwahl = { art: 'los', mitTagesform: true },
): { readonly basis: Basiswert; readonly korridor: Korridor | null; readonly aufgabe: Minispielaufgabe } {
  const phaenotyp = phaenotypVon(d);
  const basis = basiswert(d, v, woche, phaenotyp);
  const start = DISZIPLINWERTUNG[v.disziplin].start({
    seed, drache: d, phaenotyp, v, woche, basis, o: verschiebung(einfluesse), schuetze, w, kampf, feld: () => feldVon(seed, v, w),
  });
  return { basis, ...start };
}

/** Die Wertung zur Disziplin einer Aufgabe. */
function wertungVon<D extends Disziplin>(a: Aufgaben[D]): Disziplinwertung<D> {
  return DISZIPLINWERTUNG[a.disziplin as D];
}

/**
 * Ergebnis eines selbst gespielten Minispiels in Rennen und Zielschießen (ADR 0021): die Rennzeit `{ zeit }` bzw. die
 * Punkte `{ punkte }`, geprüft und auf die Stellen der Wertung gerundet, dazu die Führungsgüte p am Bezug des Drachen.
 * Gleich für Start (`werteStartAus`) und Übungslauf (`uebungsErgebnis`). Die Schau wertet p, nicht hier.
 */
export function direktesErgebnis<D extends Disziplin>(
  a: Aufgaben[D], ausfuehrung: unknown,
): { readonly ergebnis: number; readonly p: number } {
  return wertungVon(a).direktesErgebnis(a, alsObjekt(ausfuehrung));
}

/** Bezug einer Aufgabe als Leistung (größer = besser); `null` in der Schau. */
export function leistungsbezug<D extends Disziplin>(a: Aufgaben[D]): Leistungsbezug | null {
  return wertungVon(a).leistungsbezug(a);
}
