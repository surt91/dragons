/**
 * Saisonkalender (ADR 0013, ADR 0037): acht Festtage je Jahr, an jedem Festtag je Liga eine Schau (alle Arten und
 * Mischlinge), Flug- und Bodenrennen (ADR 0017) auf derselben Strecke, ein Zielschießen (ADR 0018) auf der Zielbahn
 * des Festtags sowie der Kampf (7 Spieltage der Kampfliga, K.-o.-Kampfturnier zur Kampfmeisterschaft). Je Disziplin
 * ist ein Festtag im Jahr ihre Meisterschaft (`FesttagDef.meisterschaft`, ADR 0041).
 * Alles ist eine reine Funktion der Woche – der Kalender steht im Spielstand nicht.
 *
 * Für das Anschlagbrett und die Vorschau:
 * - `festtagInWoche(woche)` bzw. `festtag(id)` – ein Festtag mit seinen Veranstaltungen (oder `null`)
 * - `naechsterFesttag(woche)`, `festtagVorschau(stand, anzahl)`, `festtageImJahr(jahr)`
 * - `veranstaltungenInWoche(woche)`, `kalenderVorschau(stand, wochen)`, `veranstaltung(id)`
 */
import type { Rennformat, Schauformat, Schiessformat } from './daten/minispiele.ts';
import {
  ARTIKEL, DISZIPLIN, FESTTAGE, type FesttagDef, type Genus, LIGA_REIHENFOLGE, LIGEN, MEISTERSCHAFT,
  RENNKLASSE_REIHENFOLGE, RENNKLASSEN, STRECKENPROFILE, type Wettbewerbsmodus, ZIELBAHN_REIHENFOLGE, ZIELBAHNEN,
} from './daten/wettbewerb.ts';
import { WOCHEN_JE_JAHR, absoluteWoche, kalender } from './grundlagen.ts';
import {
  type Disziplin, DISZIPLINEN, type Jahreszeit, type Kampfart, type Liga, type Rennklasse, type Spielstand,
  Spielfehler, type Streckenprofil, type Zielbahn,
} from './typen.ts';

export interface Veranstaltung {
  /** z. B. „J1-W2-dorf-schau“, „J1-W2-dorf-rennen“, „J1-W2-dorf-kampf“ */
  readonly id: string;
  readonly woche: number;
  readonly name: string;
  readonly disziplin: Disziplin;
  readonly modus: Wettbewerbsmodus;
  readonly liga: Liga;
  /** Rennen: Flugrennen oder Bodenrennen (ADR 0017); beide auf derselben Strecke. */
  readonly rennklasse?: Rennklasse;
  readonly strecke?: Streckenprofil;
  /** Rennen: Zeitrennen mit Schrittmacher oder Feldrennen zur Rennmeisterschaft (C8, ADR 0042). */
  readonly rennformat?: Rennformat;
  /** Schau: einzelne Ringvorführung oder Große Kür mit Dreier-Gremium und Finalring (C10, ADR 0043). */
  readonly schauformat?: Schauformat;
  /** Zielschießen: die Zielbahn des Festtags (`ZIELBAHNEN`). */
  readonly zielbahn?: Zielbahn;
  /** Zielschießen: Einzelbahn oder 3-Etappen-Ausscheidung mit Scheibenduell (C10, ADR 0043). */
  readonly schiessformat?: Schiessformat;
  /** Optionale Kampfart (z. B. Übungskampf am Kampfring; sonst aus `WETTBEWERBSMODUS[modus]`). */
  readonly kampfart?: Kampfart;
  readonly startgebuehr: number;
  /** Preisgeld für Platz 1, 2, 3 … */
  readonly preisgeld: readonly number[];
  readonly rufMindestens: number;
  /** Festtag, z. B. „J1-W2“. */
  readonly festtag: string;
  /** Meisterschaft dieser Disziplin (ADR 0041): höheres Preisgeld, Meistertitel für den Sieger. */
  readonly meisterschaft: boolean;
}

export interface Festtag {
  /** z. B. „J1-W2“ */
  readonly id: string;
  readonly woche: number;
  readonly jahr: number;
  readonly wocheImJahr: number;
  readonly jahreszeit: Jahreszeit;
  readonly name: string;
  /** Disziplin, deren Meisterschaft an diesem Festtag läuft (ADR 0041), sonst `null`. */
  readonly meisterschaft: Disziplin | null;
  readonly strecke: Streckenprofil;
  /** Zielbahn des Zielschießens an diesem Festtag. */
  readonly zielbahn: Zielbahn;
  /** Kampf-Art dieses Festtags (`spieltag` = Kampfliga, `turnier` = K.-o.-Turnier, `frei` = kein Kampf). */
  readonly kampf: FesttagDef['kampf'];
  /** Je Liga (Dorf, Regional, Königlich) eine Schau, je Rennklasse ein Rennen, ein Zielschießen und ein Kampf. */
  readonly veranstaltungen: readonly Veranstaltung[];
}

function festtagId(jahr: number, wocheImJahr: number): string {
  return `J${jahr}-W${wocheImJahr}`;
}

/**
 * Was eine Veranstaltung im Jahreskalender ist, ohne Jahr (ADR 0038, für Siegertitel): Festtag (Woche im Jahr), Liga,
 * Disziplin und beim Rennen die Rennklasse (sonst `null`).
 */
export interface VeranstaltungsArt {
  readonly festtag: number;
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  readonly rennklasse: Rennklasse | null;
}

/** Die Art einer Veranstaltung (ohne Jahr). */
export function veranstaltungsArt(v: Pick<Veranstaltung, 'woche' | 'liga' | 'disziplin' | 'rennklasse'>): VeranstaltungsArt {
  return { festtag: kalender(v.woche).wocheImJahr, liga: v.liga, disziplin: v.disziplin, rennklasse: v.rennklasse ?? null };
}

/**
 * Name einer Veranstaltungsart ohne den jährlich wechselnden Zusatz (Strecke, Zielbahn), z. B. „Erntefest: Dorfschau“,
 * „Wintersonnwende: Dorfrennen am Boden“. Wirft bei einem unbekannten Festtag oder einer Art, die es dort nicht gibt.
 */
export function grundname(a: VeranstaltungsArt): string {
  const def = FESTTAGE.find((f) => f.wocheImJahr === a.festtag);
  if (!def) throw new Spielfehler('unbekannteVeranstaltung', `Keinen Festtag in Woche ${a.festtag}.`);
  return grundnameVon(def, a.liga, a.disziplin, a.rennklasse);
}

function grundnameVon(def: FesttagDef, liga: Liga, disziplin: Disziplin, rennklasse: Rennklasse | null): string {
  const l = LIGEN[liga];
  switch (disziplin) {
    case 'schau': return `${def.name}: ${l.schau}`;
    case 'rennen':
      if (rennklasse === null) throw new Spielfehler('unbekannteVeranstaltung', 'Rennen ohne Rennklasse.');
      return `${def.name}: ${l.rennen}${RENNKLASSEN[rennklasse].namenszusatz}`;
    case 'zielschiessen': return `${def.name}: ${l.zielschiessen}`;
    case 'kampf':
      switch (def.kampf) {
        case 'spieltag': return `${def.name}: ${l.kampf}`;
        case 'turnier': return `${def.name}: ${l.kampfturnier}`;
        case 'frei': throw new Spielfehler('unbekannteVeranstaltung', `Am ${def.name} wird nicht gekämpft.`);
        default: return def.kampf satisfies never;
      }
    default: return disziplin satisfies never;
  }
}

function baueFesttag(jahr: number, def: FesttagDef): Festtag {
  const woche = absoluteWoche(jahr, def.wocheImJahr);
  const id = festtagId(jahr, def.wocheImJahr);
  const meisterschaft = def.meisterschaft ?? null;
  const profile = Object.keys(STRECKENPROFILE) as Streckenprofil[];
  const nr = FESTTAGE.indexOf(def);
  const strecke = profile[(jahr - 1 + nr) % profile.length]!;
  // Die Zielbahn rückt nach jedem vollen Umlauf der Strecken um eins weiter: Bei gleich vielen Werten käme sonst jede
  // Strecke immer mit derselben Zielbahn (der Sprint stets mit den Scheiben); so kommen alle Paarungen vor.
  const zielbahn = ZIELBAHN_REIHENFOLGE[(jahr - 1 + nr + Math.floor(nr / profile.length)) % ZIELBAHN_REIHENFOLGE.length]!;
  const veranstaltungen: Veranstaltung[] = [];
  for (const liga of LIGA_REIHENFOLGE) {
    const l = LIGEN[liga];
    // Die IDs werden in Ergebnissen, Starts und Begegnungen gespeichert: Ihr Aufbau ändert sich nur mit einer Migration.
    for (const disziplin of DISZIPLINEN) {
      const istMeisterschaft = meisterschaft === disziplin;
      const faktor = istMeisterschaft ? MEISTERSCHAFT.preisgeldFaktor : 1;
      const gemeinsam = {
        woche, liga, startgebuehr: l.startgebuehr, preisgeld: l.preisgeld.map((x) => Math.round(x * faktor)),
        rufMindestens: l.rufMindestens, festtag: id, meisterschaft: istMeisterschaft,
      };
      switch (disziplin) {
        case 'schau':
          veranstaltungen.push({
            ...gemeinsam, id: `${id}-${liga}-schau`, disziplin, modus: 'feld',
            schauformat: istMeisterschaft ? 'meisterschaft' : 'einzel',
            name: grundnameVon(def, liga, disziplin, null),
          });
          break;
        case 'rennen':
          for (const rennklasse of RENNKLASSE_REIHENFOLGE) {
            const k = RENNKLASSEN[rennklasse];
            veranstaltungen.push({
              ...gemeinsam, id: `${id}-${liga}-rennen${k.idZusatz}`, disziplin, modus: 'feld', rennklasse, strecke,
              rennformat: istMeisterschaft ? 'feld' : 'zeit',
              name: `${grundnameVon(def, liga, disziplin, rennklasse)} (${STRECKENPROFILE[strecke].name})`,
            });
          }
          break;
        case 'zielschiessen':
          veranstaltungen.push({
            ...gemeinsam, id: `${id}-${liga}-zielschiessen`, disziplin, modus: 'feld', zielbahn,
            schiessformat: istMeisterschaft ? 'meisterschaft' : 'einzelbahn',
            name: istMeisterschaft
              ? `${grundnameVon(def, liga, disziplin, null)} (Meisterschaft)`
              : `${grundnameVon(def, liga, disziplin, null)} (${ZIELBAHNEN[zielbahn].name})`,
          });
          break;
        case 'kampf':
          switch (def.kampf) {
            case 'spieltag':
              veranstaltungen.push({
                ...gemeinsam, id: `${id}-${liga}-kampf`, disziplin, modus: 'liga',
                name: grundnameVon(def, liga, disziplin, null),
              });
              break;
            case 'turnier':
              veranstaltungen.push({
                ...gemeinsam, id: `${id}-${liga}-kampf`, disziplin, modus: 'turnier',
                name: grundnameVon(def, liga, disziplin, null),
              });
              break;
            case 'frei': break;
            default: def.kampf satisfies never;
          }
          break;
        default: disziplin satisfies never;
      }
    }
  }
  return {
    id, woche, jahr, wocheImJahr: def.wocheImJahr, jahreszeit: kalender(woche).jahreszeit, name: def.name, meisterschaft,
    strecke, zielbahn, kampf: def.kampf, veranstaltungen,
  };
}

/** Festtag einer Woche oder `null`. */
export function festtagInWoche(woche: number): Festtag | null {
  const { jahr, wocheImJahr } = kalender(woche);
  const def = FESTTAGE.find((f) => f.wocheImJahr === wocheImJahr);
  return def ? baueFesttag(jahr, def) : null;
}

/** Festtag nach ID („J1-W2“). */
export function festtag(id: string): Festtag {
  const m = /^J(\d+)-W(\d+)$/.exec(id);
  const f = m ? festtagInWoche(absoluteWoche(Number(m[1]), Number(m[2]))) : null;
  if (!f || f.id !== id) throw new Spielfehler('unbekannterFesttag', `Einen Festtag ${id} gibt es nicht.`);
  return f;
}

/**
 * Woche im Jahr der Meisterschaft einer Disziplin (ADR 0041). Je Disziplin gibt es genau einen solchen Festtag
 * (Test „jede Disziplin genau eine Meisterschaft im Jahr“).
 */
export function meisterschaftsWoche(disziplin: Disziplin): number {
  const def = FESTTAGE.find((f) => f.meisterschaft === disziplin);
  if (!def) throw new Spielfehler('unbekannterFesttag', `Keine Meisterschaft für ${disziplin} im Kalender.`);
  return def.wocheImJahr;
}

/** Absolute Woche der nächsten Meisterschaft dieser Disziplin strikt nach `woche`. */
export function naechsteMeisterschaft(disziplin: Disziplin, woche: number): number {
  const { jahr, wocheImJahr } = kalender(woche);
  const w = meisterschaftsWoche(disziplin);
  return w > wocheImJahr ? absoluteWoche(jahr, w) : absoluteWoche(jahr + 1, w);
}

/**
 * Festtagsname mit Präposition für Erzähltexte: „beim Blütenfest“, „zum Erntefest“, „zur Wintersonnwende“.
 * Weiblich sind unter den Festtagen nur die Namen auf „-wende“.
 */
export function mitFesttag(praeposition: 'bei' | 'zu', name: string): string {
  const weiblich = /wende$/.test(name);
  if (praeposition === 'bei') return `${weiblich ? 'bei der' : 'beim'} ${name}`;
  return `${weiblich ? 'zur' : 'zum'} ${name}`;
}

function dativ(bezeichnung: string): string {
  return bezeichnung.replace(/^Königliche[rs]? /, 'Königlichen ');
}

function bezeichnungFuer(liga: Liga, disziplin: Disziplin, modus?: Wettbewerbsmodus): { readonly name: string; readonly genus: Genus } {
  if (modus === 'turnier' && disziplin === 'kampf') return { name: LIGEN[liga].kampfturnier, genus: 'n' };
  return { name: LIGEN[liga][disziplin], genus: DISZIPLIN[disziplin].genus };
}

/** Wettbewerb einer Liga im Dativ für Erzähltexte: „in der Dorfschau“, „im Königlichen Rennen“. */
export function imWettbewerb(liga: Liga, disziplin: Disziplin, modus?: Wettbewerbsmodus): string {
  const b = bezeichnungFuer(liga, disziplin, modus);
  return `${ARTIKEL[b.genus].imDativ} ${dativ(b.name)}`;
}

/** Wettbewerb einer Liga im Akkusativ für Erzähltexte: „gewinnt die Dorfschau“, „gewinnt den Königlichen Kampf“. */
export function wettbewerbImAkkusativ(liga: Liga, disziplin: Disziplin, modus?: Wettbewerbsmodus): string {
  const b = bezeichnungFuer(liga, disziplin, modus);
  return `${ARTIKEL[b.genus].akkusativ} ${b.name.replace(/^Königlicher /, 'Königlichen ').replace(/^Königliches /, 'Königliche ')}`;
}

/** Liga im Dativ: „Dorfliga“, „Königlichen Liga“ (für „aus der …“, „in der …“). */
export function ligaImDativ(liga: Liga): string {
  return dativ(LIGEN[liga].bezeichnung);
}

/** Alle Festtage eines Jahres. */
export function festtageImJahr(jahr: number): Festtag[] {
  return FESTTAGE.map((def) => baueFesttag(jahr, def));
}

/** Nächster Festtag ab der Woche `woche` (einschließlich). */
export function naechsterFesttag(woche: number): Festtag {
  for (let w = woche; w < woche + WOCHEN_JE_JAHR + 1; w++) {
    const f = festtagInWoche(w);
    if (f) return f;
  }
  throw new Spielfehler('keinFesttag', 'Im Kalender steht kein Festtag.');
}

/** Der nächste Anlass im Kalender (für die Leiste): bisher der nächste Festtag. */
export interface NaechsterAnlass {
  readonly art: 'festtag';
  readonly festtagId: string;
  readonly name: string;
  /** Wochen bis dahin; 0 = diese Woche. */
  readonly inWochen: number;
}

/** Nächster Anlass ab der aktuellen Woche (einschließlich). */
export function naechsterAnlass(stand: Spielstand): NaechsterAnlass {
  const f = naechsterFesttag(stand.woche);
  return { art: 'festtag', festtagId: f.id, name: f.name, inWochen: f.woche - stand.woche };
}

/** Die nächsten Festtage ab der aktuellen Woche (einschließlich) – für Vorschau und Kontor-Kalender. */
export function festtagVorschau(stand: Spielstand, anzahl = 3): Festtag[] {
  const ergebnis: Festtag[] = [];
  let w = stand.woche;
  while (ergebnis.length < anzahl) {
    const f = naechsterFesttag(w);
    ergebnis.push(f);
    w = f.woche + 1;
  }
  return ergebnis;
}

/** Veranstaltungen einer Woche (die des Festtags, sonst keine). */
export function veranstaltungenInWoche(woche: number): Veranstaltung[] {
  return [...(festtagInWoche(woche)?.veranstaltungen ?? [])];
}

/** Veranstaltungen der nächsten Wochen (inklusive der aktuellen). */
export function kalenderVorschau(stand: Spielstand, wochen = 6): Veranstaltung[] {
  return Array.from({ length: wochen }, (_, i) => veranstaltungenInWoche(stand.woche + i)).flat();
}

/** Veranstaltung nach ID; der Festtag steht vorn in der ID, die Veranstaltung selbst wird gesucht, nicht zerlegt. */
export function veranstaltung(id: string): Veranstaltung {
  const m = /^(J\d+-W\d+)-/.exec(id);
  let v: Veranstaltung | undefined;
  if (m) {
    try {
      v = festtag(m[1]!).veranstaltungen.find((x) => x.id === id);
    } catch {
      v = undefined;
    }
  }
  if (!v) throw new Spielfehler('unbekannteVeranstaltung', `Veranstaltung ${id} gibt es nicht.`);
  return v;
}

/** Zielbahn eines Zielschießens (wirft bei anderen Disziplinen). */
export function zielbahnVon(v: Pick<Veranstaltung, 'id' | 'zielbahn'>): Zielbahn {
  if (!v.zielbahn) throw new Spielfehler('keinZielschiessen', `${v.id} ist kein Zielschießen.`);
  return v.zielbahn;
}

/** Strecke und Rennklasse eines Rennens (wirft bei einer Schau). */
export function rennart(v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse'>): { readonly strecke: Streckenprofil; readonly rennklasse: Rennklasse } {
  if (!v.strecke || !v.rennklasse) throw new Spielfehler('keinRennen', `${v.id} ist kein Rennen.`);
  return { strecke: v.strecke, rennklasse: v.rennklasse };
}

/** Rennformat eines Rennens (C8, ADR 0042): Feldrennen an der Rennmeisterschaft, sonst Zeitrennen. */
export function rennformatVon(v: Pick<Veranstaltung, 'rennformat'>): Rennformat {
  return v.rennformat ?? 'zeit';
}

/** Schauformat einer Schau (C10, ADR 0043): Große Kür mit Finalring an der Schaumeisterschaft, sonst einzelne Ringvorführung. */
export function schauformatVon(v: Pick<Veranstaltung, 'schauformat'>): Schauformat {
  return v.schauformat ?? 'einzel';
}

/** Schießformat eines Zielschießens (C10, ADR 0043): Ausscheidung & Scheibenduell an der Schießmeisterschaft, sonst Einzelbahn. */
export function schiessformatVon(v: Pick<Veranstaltung, 'schiessformat'>): Schiessformat {
  return v.schiessformat ?? 'einzelbahn';
}
