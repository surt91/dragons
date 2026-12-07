/**
 * Minispiel des Zielschießens, Kern-Seite (wettbewerbe.md, ADR 0002, 0018): Was die App zum Zielen braucht, als reine
 * Abfrage ohne DOM. Die App baut das Minispiel daraus und liefert wie bei Schau und Rennen nur p (0–1) an
 * `werteStartAus`; den Basiswert rechnet der Kern.
 *
 * - Die **Werte des Drachen** bestimmen, wie schwer er zu führen ist: wie ruhig das Fadenkreuz steht (Präzision und
 *   Gelassenheit), wie schnell der Odem lädt (Odem-Kraft), wie lange die Ladung hält (Ausdauer), wie weit er trägt
 *   (Odem-Reichweite), wie schnell der Drache zum nächsten Ziel schwenkt (Wendigkeit) und wie stark ihn der Wind
 *   versetzt (Odem-Kraft).
 * - Die **Zielbahn** des Festtags legt Zahl, Entfernung und Größe der Ziele fest (`ZIELBAHNEN`).
 * - Der **Wind** ist fest je Spiel und Veranstaltung und für alle Starter gleich (Stärke nach Jahreszeit, Richtung,
 *   Böen). Er gehört zur Aufgabe, nicht zum Basiswert.
 * - Die **Aufstellung** sagt, ob die Ziele nacheinander hochklappen (Wettbewerb) oder alle von Anfang an stehen
 *   (Ranken-Probe, `ZielAufstellung`, freie Zielwahl); stehende Ziele stellt `zieleAufstellen` nach `STEHENDE_ZIELE` auf.
 *
 * Stellwerte: `ZIELSCHIESSEN` in `daten/wettbewerb.ts`.
 */
import {
  type Handhabung, KEINE_HANDHABUNG, MEISTER_SCHEIBE, SCHIESSFORMAT, type Schiessformat, STEHENDE_ZIELE, type ZielAufstellung,
} from './daten/minispiele.ts';
import { ZIELBAHNEN, ZIELSCHIESSEN, type Zielwerte } from './daten/wettbewerb.ts';
import { type Veranstaltung, schiessformatVon, zielbahnVon } from './festtage.ts';
import { festerZufall, kalender } from './grundlagen.ts';
import type { Zielbahn } from './typen.ts';

/** Wind am Schießstand: fest je Spiel und Veranstaltung. */
export interface Zielwind {
  /** Stärke 0 (still) bis 1 (Sturm). */
  readonly staerke: number;
  /** Richtung: −1 von rechts nach links, 1 von links nach rechts. */
  readonly richtung: -1 | 1;
  /** Anteil der Stärke, um den der Wind in Böen schwankt (0–1). */
  readonly boeen: number;
}

/** Ein Ziel auf der Bahn, in Anteilen der Bahn (Entfernung 1 = weitestes Ziel, Größe 1 = größtes Ziel). */
export interface Zielscheibe {
  readonly entfernung: number;
  /** Seitliche Lage −1 (links) bis 1 (rechts). */
  readonly seite: number;
  readonly groesse: number;
  /** Optionale eigene Zielart je Ziel (3-Etappen-Meisterschaft, C10 / ADR 0043); ohne Angabe gilt `aufgabe.bahn`. */
  readonly bahn?: Zielbahn;
  /** Höhe des Ständers bzw. der Aufhängung über dem Boden (bei Maßstab 1); ohne Angabe die der Zielbahn (`BAHN_REGEL`). */
  readonly staender?: number;
}

/** Wie der Drache sich führen lässt, aus seinen Werten (jeweils linear zwischen den Stellwerten für 0 und 100). */
export interface Zielfuehrung {
  /** Ausschlag des Fadenkreuzes als Anteil des Zielradius (kleiner = ruhiger). */
  readonly zittern: number;
  /** Schwingungen des Fadenkreuzes je Sekunde. */
  readonly zitterTempo: number;
  /** Sekunden bis zur vollen Ladung. */
  readonly aufladezeit: number;
  /** Sekunden, die die volle Ladung hält, bevor sie verpufft. */
  readonly haltezeit: number;
  /** Bis zu welcher Entfernung (Anteil der Bahn) der Odem ohne Abfall trägt; darüber fällt er ab. */
  readonly reichweite: number;
  /** Sekunden für den Schwenk zum nächsten Ziel. */
  readonly schwenkzeit: number;
  /** Wie stark der Wind den Odem versetzt (1 = voll, kleiner = weniger). */
  readonly abdrift: number;
}

/** Alles, was das Minispiel braucht: Zielbahn, Format, Ziele, Wind und die Führung des Drachen. */
export interface Zielschiessaufgabe {
  readonly bahn: Zielbahn;
  /** Format des Zielschießens (`einzelbahn` oder `meisterschaft`, C10 / ADR 0043); ohne Angabe `einzelbahn`. */
  readonly schiessformat?: Schiessformat;
  /** Nacheinander hochklappend oder von Anfang an stehend; stehende Ziele kommen aus `zieleAufstellen`. */
  readonly aufstellung: ZielAufstellung;
  readonly ziele: readonly Zielscheibe[];
  /** Zahl der Schüsse (Proben „alle Ziele“, ADR 0045); ohne Angabe einer je Ziel. */
  readonly schuesse?: number;
  /** Ab welchem Ring ein Treffer ein stehendes Ziel fällt (Proben, ADR 0045); ohne Angabe jeder Treffer. */
  readonly mindestRing?: number;
  readonly wind: Zielwind;
  readonly fuehrung: Zielfuehrung;
}

/** Linear zwischen dem Stellwert bei 0 und bei 100. */
function zwischen(spanne: { readonly bei0: number; readonly bei100: number }, wert: number): number {
  const t = Math.min(100, Math.max(0, wert)) / 100;
  return Math.round((spanne.bei0 + (spanne.bei100 - spanne.bei0) * t) * 1000) / 1000;
}

/**
 * Führung des Drachen aus seinen Zielwerten (`Startvorbereitung.werte` eines Zielschießens); eine Meistertechnik
 * verlängert die Haltezeit (ADR 0022).
 */
export function zielfuehrung(werte: Zielwerte, handhabung: Handhabung = KEINE_HANDHABUNG): Zielfuehrung {
  const z = ZIELSCHIESSEN;
  const ruhe = z.zittern.praezision * werte.praezision + (1 - z.zittern.praezision) * werte.gelassenheit;
  return {
    zittern: zwischen(z.zittern, ruhe),
    zitterTempo: zwischen(z.zitterTempo, werte.gelassenheit),
    aufladezeit: zwischen(z.aufladezeit, werte.odemKraft),
    haltezeit: Math.round(zwischen(z.haltezeit, werte.ausdauer) * handhabung.haltezeit * 1000) / 1000,
    reichweite: zwischen(z.reichweite, werte.odemReichweite),
    schwenkzeit: zwischen(z.schwenkzeit, werte.wendigkeit),
    abdrift: zwischen(z.abdrift, werte.odemKraft),
  };
}

/** Kein Wind (drinnen, etwa die Ranken-Probe im Burgkeller). */
export const WINDSTILL: Zielwind = { staerke: 0, richtung: 1, boeen: 0 };

/** Wind am Schießstand einer Veranstaltung: fest je Spiel (Seed) und Veranstaltung, Stärke nach Jahreszeit. */
export function zielwind(seed: number, v: Pick<Veranstaltung, 'id' | 'woche'>): Zielwind {
  const zufall = festerZufall(seed, `zielwind:${v.id}`);
  const [min, max] = ZIELSCHIESSEN.wind[kalender(v.woche).jahreszeit];
  const [bMin, bMax] = ZIELSCHIESSEN.boeen;
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return { staerke: r(min + (max - min) * zufall.zahl()), richtung: zufall.chance(0.5) ? 1 : -1, boeen: r(bMin + (bMax - bMin) * zufall.zahl()) };
}

/**
 * Ziele einer Veranstaltung: Zahl, Entfernung und Größe nach der Zielbahn bzw. den drei Etappen der Meisterschaft
 * (C10, ADR 0043: 2 Weitziele, 2 Tonkrüge, 3 Schüsse auf die große Meisterschaftsscheibe). Lage fest je Spiel und
 * Veranstaltung. Die App braucht es außerhalb eines Starts nur für die Entwicklerseite der Minispiele.
 */
export function zielscheiben(seed: number, v: Pick<Veranstaltung, 'id' | 'zielbahn' | 'schiessformat'>): Zielscheibe[] {
  const zufall = festerZufall(seed, `ziele:${v.id}`);
  const r = (x: number) => Math.round(x * 1000) / 1000;
  const format = schiessformatVon(v);
  switch (format) {
    case 'einzelbahn': {
      const bahn = ZIELBAHNEN[zielbahnVon(v)];
      const [eMin, eMax] = bahn.entfernung;
      return Array.from({ length: bahn.ziele }, () => ({
        entfernung: r(eMin + (eMax - eMin) * zufall.zahl()), seite: r(2 * zufall.zahl() - 1), groesse: bahn.zielgroesse,
      }));
    }
    case 'meisterschaft': {
      const liste: Zielscheibe[] = [];
      for (const etappe of SCHIESSFORMAT.meisterschaft.etappen) {
        if (etappe.bahn === 'scheiben') {
          for (let i = 0; i < etappe.ziele; i++) {
            liste.push({ entfernung: MEISTER_SCHEIBE.entfernung, seite: MEISTER_SCHEIBE.seite, groesse: MEISTER_SCHEIBE.groesse, bahn: 'scheiben' });
          }
        } else {
          const def = ZIELBAHNEN[etappe.bahn];
          const [eMin, eMax] = def.entfernung;
          for (let i = 0; i < etappe.ziele; i++) {
            liste.push({
              entfernung: r(eMin + (eMax - eMin) * zufall.zahl()), seite: r(2 * zufall.zahl() - 1), groesse: def.zielgroesse, bahn: etappe.bahn,
            });
          }
        }
      }
      return liste;
    }
    default: return format satisfies never;
  }
}

/**
 * Ziele für eine Aufstellung: nacheinander wie gezogen; stehend nach `STEHENDE_ZIELE`: alle in derselben Entfernung und
 * Größe, von links nach rechts über den Bogen verteilt (ein wenig der gezogenen Lage bleibt) und auf verschiedenen
 * Höhen, so dass sie zusammen den Durchgang versperren, ohne sich zu überdecken.
 */
export function zieleAufstellen(ziele: readonly Zielscheibe[], aufstellung: ZielAufstellung): Zielscheibe[] {
  switch (aufstellung) {
    case 'nacheinander': return [...ziele];
    case 'stehend': {
      const { seite: [links, rechts], zufall, entfernung, groesse, hoehen } = STEHENDE_ZIELE;
      const n = ziele.length;
      const r = (x: number) => Math.round(x * 1000) / 1000;
      return [...ziele].sort((a, b) => a.seite - b.seite).map((z, i) => ({
        ...z, entfernung, groesse, staender: hoehen[i % hoehen.length]!,
        seite: r(links + (rechts - links) * (n > 1 ? i / (n - 1) : 0.5) + zufall * z.seite),
      }));
    }
    default: return aufstellung satisfies never;
  }
}
