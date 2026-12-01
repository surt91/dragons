/**
 * Saisonkalender (ADR 0013): acht Festtage je Jahr, an jedem Festtag je Liga Schau, Rennen und Zielschießen (ADR 0018,
 * eine Veranstaltung auf der Zielbahn des Festtags, `ZIELBAHNEN`). An Artklassen-Festtagen
 * hat jede Art (`ARTKLASSEN`) ihre eigene Schau: Jeder reinrassige Drache startet in der Klasse seiner Art, gegen ein
 * Feld dieser Art; Mischlinge starten nur in der offenen Klasse. Das Rennen gibt es je Rennklasse (`RENNKLASSEN`,
 * ADR 0017): Flugrennen für Drachen, die fliegen, Bodenrennen für die übrigen, auf derselben Strecke.
 * Der Kampf (wettbewerbe.md) hat an jedem Spieltag der Kampfliga (`FesttagDef.kampf`, ADR 0033) je Liga eine
 * Veranstaltung mit der Ringregel des Festtags (`RINGREGELN`); in Woche 11 keinen.
 * Alles ist eine reine Funktion der Woche – der Kalender steht im Spielstand nicht.
 *
 * Für das Anschlagbrett und die Vorschau:
 * - `festtagInWoche(woche)` bzw. `festtag(id)` – ein Festtag mit seinen Veranstaltungen (oder `null`): je Liga ein
 *   Rennen und eine Schau in der offenen Klasse bzw. eine Schau je Artklasse
 * - `artklasse(festtag, liga, art)` – die Schau der Artklasse einer Art (oder `null`)
 * - `naechsterFesttag(woche)`, `festtagVorschau(stand, anzahl)`, `festtageImJahr(jahr)`
 * - `veranstaltungenInWoche(woche)`, `kalenderVorschau(stand, wochen)`, `veranstaltung(id)`
 */
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import {
  ARTIKEL, ARTKLASSEN, DISZIPLIN, FESTTAGE, type FesttagDef, type Genus, LIGA_REIHENFOLGE, LIGEN, MEISTERSCHAFT,
  RENNKLASSE_REIHENFOLGE, RENNKLASSEN, STRECKENPROFILE, type Wettbewerbsmodus, ZIELBAHN_REIHENFOLGE, ZIELBAHNEN,
} from './daten/wettbewerb.ts';
import { RINGREGELN, RINGREGEL_REIHENFOLGE } from './daten/minispiele.ts';
import { WOCHEN_JE_JAHR, absoluteWoche, kalender } from './grundlagen.ts';
import {
  type Disziplin, DISZIPLINEN, type Jahreszeit, type Kampfart, type Liga, type Rennklasse, type Ringregel, type SchauKlasse, type Spielstand,
  Spielfehler, type Streckenprofil, type Zielbahn,
} from './typen.ts';

export interface Veranstaltung {
  /** z. B. „J1-W5-dorf-schau“ (offene Klasse), „J1-W2-dorf-schau-glutdrache“ (Artklasse), „J1-W2-dorf-rennen“ */
  readonly id: string;
  readonly woche: number;
  readonly name: string;
  readonly disziplin: Disziplin;
  readonly modus: Wettbewerbsmodus;
  readonly liga: Liga;
  /** Schau: offene Klasse oder die Art der Artklasse. */
  readonly klasse?: SchauKlasse;
  /** Rennen: Flugrennen oder Bodenrennen (ADR 0017); beide auf derselben Strecke. */
  readonly rennklasse?: Rennklasse;
  readonly strecke?: Streckenprofil;
  /** Zielschießen: die Zielbahn des Festtags (`ZIELBAHNEN`). */
  readonly zielbahn?: Zielbahn;
  /** Kampf: die Ringregel des Festtags (`RINGREGELN`; fehlt bei neutralem K.-o.-Kampf). */
  readonly ringregel?: Ringregel;
  /** Optionale Kampfart (z. B. Übungskampf am Kampfring; sonst aus `WETTBEWERBSMODUS[modus]`). */
  readonly kampfart?: Kampfart;
  readonly startgebuehr: number;
  /** Preisgeld für Platz 1, 2, 3 … */
  readonly preisgeld: readonly number[];
  readonly rufMindestens: number;
  /** Festtag, z. B. „J1-W2“. */
  readonly festtag: string;
  /** Meisterschaft (Woche 11): höheres Preisgeld, Meistertitel für den Sieger. */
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
  readonly meisterschaft: boolean;
  /** Schau aller Ligen an diesem Festtag: Artklassen (je Art eine Schau) oder die offene Klasse. */
  readonly klasse: 'art' | 'offen';
  /** Arten mit eigener Schau an diesem Festtag (leer bei der offenen Klasse). */
  readonly artklassen: readonly ArtId[];
  readonly strecke: Streckenprofil;
  /** Zielbahn des Zielschießens an diesem Festtag. */
  readonly zielbahn: Zielbahn;
  /** Kampf-Art dieses Festtags (`spieltag` = Kampfliga mit Ringregel, `turnier` = neutrales K.-o.-Turnier, `frei` = kein Kampf). */
  readonly kampf: FesttagDef['kampf'];
  /** Ringregel des Kampfs an diesem Festtag (`null` bei neutralem K.-o.-Turnier oder kampffreiem Festtag). */
  readonly ringregel: Ringregel | null;
  /**
   * Je Liga (Dorf, Regional, Königlich) die Schau – offene Klasse oder je Artklasse eine –, je Rennklasse ein Rennen und
   * ein Zielschießen.
   */
  readonly veranstaltungen: readonly Veranstaltung[];
}

function festtagId(jahr: number, wocheImJahr: number): string {
  return `J${jahr}-W${wocheImJahr}`;
}

function klassenName(klasse: SchauKlasse): string {
  return klasse === 'offen' ? 'offene Klasse' : ARTEN[klasse as ArtId].name;
}

function baueFesttag(jahr: number, def: FesttagDef): Festtag {
  const woche = absoluteWoche(jahr, def.wocheImJahr);
  const id = festtagId(jahr, def.wocheImJahr);
  const meisterschaft = def.meisterschaft === true;
  const klassen: readonly SchauKlasse[] = def.schau === 'art' ? ARTKLASSEN : ['offen'];
  const profile = Object.keys(STRECKENPROFILE) as Streckenprofil[];
  const strecke = profile[(jahr - 1 + FESTTAGE.indexOf(def)) % profile.length]!;
  const zielbahn = ZIELBAHN_REIHENFOLGE[(jahr - 1 + FESTTAGE.indexOf(def)) % ZIELBAHN_REIHENFOLGE.length]!;
  // Um eins versetzt gegen die Zielbahn, damit nicht immer dieselbe Bahn mit derselben Ringregel zusammenfällt.
  const ringregel = RINGREGEL_REIHENFOLGE[(jahr + FESTTAGE.indexOf(def)) % RINGREGEL_REIHENFOLGE.length]!;
  const faktor = meisterschaft ? MEISTERSCHAFT.preisgeldFaktor : 1;
  const veranstaltungen: Veranstaltung[] = [];
  for (const liga of LIGA_REIHENFOLGE) {
    const l = LIGEN[liga];
    const gemeinsam = {
      woche, liga, startgebuehr: l.startgebuehr, preisgeld: l.preisgeld.map((x) => Math.round(x * faktor)),
      rufMindestens: l.rufMindestens, festtag: id, meisterschaft,
    };
    // Die IDs werden in Ergebnissen, Starts und Begegnungen gespeichert: Ihr Aufbau ändert sich nur mit einer Migration.
    for (const disziplin of DISZIPLINEN) {
      switch (disziplin) {
        case 'schau':
          for (const klasse of klassen) {
            veranstaltungen.push({
              ...gemeinsam, id: klasse === 'offen' ? `${id}-${liga}-schau` : `${id}-${liga}-schau-${klasse}`, disziplin,
              modus: 'feld', klasse, name: `${def.name}: ${l.schau} (${klassenName(klasse)})`,
            });
          }
          break;
        case 'rennen':
          for (const rennklasse of RENNKLASSE_REIHENFOLGE) {
            const k = RENNKLASSEN[rennklasse];
            veranstaltungen.push({
              ...gemeinsam, id: `${id}-${liga}-rennen${k.idZusatz}`, disziplin, modus: 'feld', rennklasse, strecke,
              name: `${def.name}: ${l.rennen}${k.namenszusatz} (${STRECKENPROFILE[strecke].name})`,
            });
          }
          break;
        case 'zielschiessen':
          veranstaltungen.push({
            ...gemeinsam, id: `${id}-${liga}-zielschiessen`, disziplin, modus: 'feld', zielbahn,
            name: `${def.name}: ${l.zielschiessen} (${ZIELBAHNEN[zielbahn].name})`,
          });
          break;
        case 'kampf':
          switch (def.kampf) {
            case 'spieltag':
              veranstaltungen.push({
                ...gemeinsam, id: `${id}-${liga}-kampf`, disziplin, modus: 'liga', ringregel,
                name: `${def.name}: ${l.kampf} (${RINGREGELN[ringregel].name})`,
              });
              break;
            case 'turnier':
              veranstaltungen.push({
                ...gemeinsam, id: `${id}-${liga}-kampf`, disziplin, modus: 'turnier',
                name: `${def.name}: ${l.kampfturnier}`,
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
    klasse: def.schau, artklassen: def.schau === 'art' ? ARTKLASSEN : [], strecke, zielbahn,
    kampf: def.kampf, ringregel: def.kampf === 'spieltag' ? ringregel : null, veranstaltungen,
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
 * Festtagsname mit Präposition für Erzähltexte: „beim Blütenfest“, „bei der Meisterschaft“, „zum Erntefest“,
 * „zur Wintersonnwende“. Weiblich sind die Namen auf „-schaft“ und „-wende“.
 */
export function mitFesttag(praeposition: 'bei' | 'zu', name: string): string {
  const weiblich = /(schaft|wende)$/.test(name);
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

/**
 * Schau der Artklasse einer Art an einem Festtag in einer Liga – `null` an Festtagen mit offener Klasse, für
 * Mischlinge (`art` = `null`) und für Arten ohne eigene Klasse.
 */
export function artklasse(f: Festtag, liga: Liga, art: ArtId | null): Veranstaltung | null {
  if (!art) return null;
  return f.veranstaltungen.find((v) => v.liga === liga && v.disziplin === 'schau' && v.klasse === art) ?? null;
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

/** Ringregel eines Kampfs (`null` bei neutralem K.-o.-Kampf wie dem Kampfturnier; wirft bei anderen Disziplinen). */
export function ringregelVon(v: Pick<Veranstaltung, 'id' | 'disziplin' | 'ringregel'>): Ringregel | null {
  if (v.disziplin !== 'kampf') throw new Spielfehler('keinKampf', `${v.id} ist kein Kampf.`);
  return v.ringregel ?? null;
}

/** Strecke und Rennklasse eines Rennens (wirft bei einer Schau). */
export function rennart(v: Pick<Veranstaltung, 'id' | 'strecke' | 'rennklasse'>): { readonly strecke: Streckenprofil; readonly rennklasse: Rennklasse } {
  if (!v.strecke || !v.rennklasse) throw new Spielfehler('keinRennen', `${v.id} ist kein Rennen.`);
  return { strecke: v.strecke, rennklasse: v.rennklasse };
}
