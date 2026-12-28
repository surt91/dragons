/**
 * Szenarien (ADR 0056): vorgegebenes Start-Gestüt, ein Ziel und eine Frist. Ein neues Szenario ist ein Eintrag in
 * `SZENARIEN`; Reihenfolge der Tabelle = Reihenfolge der Auswahl, von leicht bis schwer.
 *
 * Jedes Szenario muss lösbar sein: `werkzeuge/szenarien.ts` spielt es über viele Weltsamen und nennt die Quote (sie steht
 * im ADR), `test/spiel/szenarien.test.ts` prüft, dass die Gründer alles Nötige tragen und keiner das Ziel schon erfüllt.
 * Ziel und Texte verraten nichts, was man erforschen muss: Sie nennen nur, was man sehen kann, nie, wer etwas trägt.
 *
 * Auswahl, Fristen und Texte sind vom Auftraggeber abgenommen (2026-12-28).
 */
import type { AllelId, Geschlecht, LocusId } from '../../genetik/typen.ts';
import type { AussehensWunsch, Bindungsstufe, Disziplin, GebaeudeId, Liga } from '../typen.ts';
import type { SpielArt } from './arten.ts';

export const SZENARIO_IDS = ['vertrauen', 'schleife', 'schneekleid', 'maerchengeweih', 'glutnetz', 'weisserHirsch'] as const;
export type SzenarioId = (typeof SZENARIO_IDS)[number];

export const SZENARIO_STUFEN = { leicht: 'leicht', mittel: 'mittel', schwer: 'schwer' } as const;
export type SzenarioStufe = keyof typeof SZENARIO_STUFEN;

/** Was zu schaffen ist; allein aus dem Spielstand entscheidbar (`zielErreicht` in `szenario.ts`). */
export type SzenarioZiel =
  /** Ein selbst gezüchteter, ausgewachsener Drache dieser Art, der so aussieht. */
  | { readonly art: 'zucht'; readonly drachenArt: SpielArt; readonly wuensche: readonly AussehensWunsch[] }
  /** Ein eigener Drache mit mindestens dieser Bindungsstufe. */
  | { readonly art: 'bindung'; readonly stufe: Bindungsstufe }
  /** Ein Platz unter den ersten `platz` in dieser Liga und Disziplin. */
  | { readonly art: 'wettbewerb'; readonly disziplin: Disziplin; readonly liga: Liga; readonly platz: number };

/** Ein Gründer, wie ihn die Gründerwerkstatt entwirft (`GruenderEntwurf`), immer mit Namen; ohne Punkte und Grenzen. */
export interface SzenarioGruender {
  readonly art: SpielArt;
  readonly geschlecht: Geschlecht;
  /** Abweichungen vom Wildtyp der Art. */
  readonly genotypen: Readonly<Record<LocusId, readonly AllelId[]>>;
  readonly musterSeed: number;
  readonly name: string;
}

export interface SzenarioDef {
  readonly name: string;
  readonly stufe: SzenarioStufe;
  /** Ausgangslage in ein, zwei Sätzen: für die Auswahl und den Willkommensbrief. */
  readonly lage: string;
  readonly ziel: SzenarioZiel;
  /** Das Ziel muss vor Ablauf so vieler Spieljahre erreicht sein. */
  readonly jahre: number;
  readonly weltsamen: number;
  readonly geld: number;
  readonly ruf: number;
  /** Abweichungen von den Startstufen (`GEBAEUDE[g].start`); was fehlt, steht wie in jedem neuen Spiel. */
  readonly gebaeude: Partial<Readonly<Record<GebaeudeId, number>>>;
  readonly gruender: readonly SzenarioGruender[];
}

export const SZENARIEN = {
  vertrauen: {
    name: 'Erstes Vertrauen', stufe: 'leicht', jahre: 1,
    lage: 'Zwei Funkendrachen sind neu auf dem Hof. Noch bleiben sie lieber unter sich.',
    ziel: { art: 'bindung', stufe: 'verbunden' },
    weltsamen: 5601, geld: 1200, ruf: 10, gebaeude: {},
    gruender: [
      { art: 'funkendrache', geschlecht: 'weiblich', musterSeed: 11, name: 'Liese', genotypen: {} },
      { art: 'funkendrache', geschlecht: 'maennlich', musterSeed: 12, name: 'Tamo', genotypen: {} },
    ],
  },
  schleife: {
    name: 'Die erste Schleife', stufe: 'leicht', jahre: 1,
    lage: 'Im Dorf traut dem neuen Gestüt noch keiner etwas zu. Die Dorfschau ist eine gute Gelegenheit.',
    ziel: { art: 'wettbewerb', disziplin: 'schau', liga: 'dorf', platz: 1 },
    weltsamen: 5602, geld: 1200, ruf: 10, gebaeude: { praesentationsring: 1 },
    gruender: [
      { art: 'funkendrache', geschlecht: 'weiblich', musterSeed: 21, name: 'Silja', genotypen: { PAT: ['streifen', 'streifen'] } },
      { art: 'funkendrache', geschlecht: 'maennlich', musterSeed: 22, name: 'Bruno', genotypen: { TAIL: ['quaste', 'quaste'] } },
    ],
  },
  schneekleid: {
    name: 'Das Schneekleid', stufe: 'leicht', jahre: 3,
    lage: 'Drei goldene Funkendrachen stehen im Stall. In ihrer Verwandtschaft soll es blasse Drachen geben.',
    ziel: { art: 'zucht', drachenArt: 'funkendrache', wuensche: [{ art: 'farbe', wert: 'hell' }] },
    weltsamen: 5603, geld: 1500, ruf: 10, gebaeude: { stall: 2 },
    gruender: [
      { art: 'funkendrache', geschlecht: 'weiblich', musterSeed: 31, name: 'Alma', genotypen: { ALB: ['A', 'a'] } },
      { art: 'funkendrache', geschlecht: 'maennlich', musterSeed: 32, name: 'Korbin', genotypen: { ALB: ['A', 'a'] } },
      { art: 'funkendrache', geschlecht: 'weiblich', musterSeed: 33, name: 'Nele', genotypen: { ALB: ['a', 'A'] } },
    ],
  },
  maerchengeweih: {
    name: 'Das Märchengeweih', stufe: 'mittel', jahre: 4,
    lage: 'Im Märchen trug ein Funkendrache ein Geweih und einen glatten Rücken. Deine vier Gründer sehen ganz gewöhnlich aus.',
    ziel: { art: 'zucht', drachenArt: 'funkendrache', wuensche: [{ art: 'horn', wert: 'geweih' }, { art: 'ruecken', wert: 'keine' }] },
    weltsamen: 5604, geld: 1800, ruf: 15, gebaeude: { stall: 3 },
    gruender: [
      { art: 'funkendrache', geschlecht: 'weiblich', musterSeed: 41, name: 'Runa', genotypen: { HORN: ['nadel', 'geweih'], DORS: ['stacheln', 'keine'], CLUTCH: ['s3', 's3'] } },
      { art: 'funkendrache', geschlecht: 'maennlich', musterSeed: 42, name: 'Falk', genotypen: { HORN: ['geweih', 'nadel'], DORS: ['keine', 'stacheln'], CLUTCH: ['s3', 's3'] } },
      { art: 'funkendrache', geschlecht: 'weiblich', musterSeed: 43, name: 'Wilma', genotypen: { HORN: ['nadel', 'geweih'], CLUTCH: ['s3', 's3'] } },
      { art: 'funkendrache', geschlecht: 'maennlich', musterSeed: 44, name: 'Jorin', genotypen: { DORS: ['stacheln', 'keine'], CLUTCH: ['s3', 's3'] } },
    ],
  },
  glutnetz: {
    name: 'Das Netz in der Glut', stufe: 'mittel', jahre: 6,
    lage: 'Vier gefleckte Glutdrachen mit Spatenschwanz. Ein Sammler sucht einen, der ganz anders aussieht.',
    ziel: { art: 'zucht', drachenArt: 'glutdrache', wuensche: [{ art: 'muster', wert: 'netz' }, { art: 'schwanz', wert: 'keule' }] },
    weltsamen: 5605, geld: 2200, ruf: 20, gebaeude: { stall: 3, bruthaus: 2 },
    gruender: [
      { art: 'glutdrache', geschlecht: 'weiblich', musterSeed: 51, name: 'Esra', genotypen: { PAT: ['flecken', 'netz'], TAIL: ['spaten', 'keule'], CLUTCH: ['s3', 's3'] } },
      { art: 'glutdrache', geschlecht: 'maennlich', musterSeed: 52, name: 'Brand', genotypen: { PAT: ['netz', 'flecken'], CLUTCH: ['s3', 's3'] } },
      { art: 'glutdrache', geschlecht: 'weiblich', musterSeed: 53, name: 'Cinja', genotypen: { TAIL: ['spaten', 'keule'], CLUTCH: ['s3', 's3'] } },
      { art: 'glutdrache', geschlecht: 'maennlich', musterSeed: 54, name: 'Rauk', genotypen: { PAT: ['flecken', 'netz'], TAIL: ['keule', 'spaten'], CLUTCH: ['s3', 's3'] } },
    ],
  },
  weisserHirsch: {
    name: 'Der Weiße Hirsch', stufe: 'schwer', jahre: 8,
    lage: 'Vier Funkendrachen aus vier Linien. Keiner von ihnen lässt ahnen, was du suchst.',
    ziel: { art: 'zucht', drachenArt: 'funkendrache', wuensche: [{ art: 'farbe', wert: 'hell' }, { art: 'horn', wert: 'geweih' }, { art: 'ruecken', wert: 'keine' }] },
    weltsamen: 5616, geld: 2500, ruf: 25, gebaeude: { stall: 3, bruthaus: 2 },
    gruender: [
      { art: 'funkendrache', geschlecht: 'weiblich', musterSeed: 61, name: 'Hedda', genotypen: { ALB: ['A', 'a'], HORN: ['nadel', 'geweih'], CLUTCH: ['s3', 's3'] } },
      { art: 'funkendrache', geschlecht: 'maennlich', musterSeed: 62, name: 'Odo', genotypen: { DORS: ['stacheln', 'keine'], ALB: ['a', 'A'], CLUTCH: ['s3', 's3'] } },
      { art: 'funkendrache', geschlecht: 'weiblich', musterSeed: 63, name: 'Ylvi', genotypen: { DORS: ['keine', 'stacheln'], HORN: ['nadel', 'geweih'], CLUTCH: ['s3', 's3'] } },
      { art: 'funkendrache', geschlecht: 'maennlich', musterSeed: 64, name: 'Sander', genotypen: { HORN: ['geweih', 'nadel'], ALB: ['A', 'a'], CLUTCH: ['s3', 's3'] } },
    ],
  },
} as const satisfies Readonly<Record<SzenarioId, SzenarioDef>>;

export const SZENARIO_TEXTE = {
  /** Ziel je Art; `{wunsch}`, `{stufe}`, `{platz}`, `{wettbewerb}` (etwa „in der Dorfschau“). */
  ziel: {
    zucht: 'Züchte einen ausgewachsenen Drachen: {wunsch}.',
    bindung: 'Erreiche mit einem deiner Drachen die Bindung „{stufe}“.',
    /** `{wettbewerb}` hier im Akkusativ („die Dorfschau“). */
    sieg: 'Gewinne {wettbewerb}.',
    wettbewerb: 'Komm {wettbewerb} auf Platz {platz} oder besser.',
  },
  brief: 'Willkommen auf dem {gestuet}! {gruender} stehen schon im Stall. {lage}',
  briefZiel: 'Du hast dir viel vorgenommen: {ziel} Zeit bleibt dir bis zum Ende von Jahr {jahr}.',
  /** Schlussfenster; vorgelesen vom Erzähler (`sprichSzenario`). `{name}` ist der Drache, der das Ziel erfüllt hat. */
  schluss: {
    geschafft: 'Geschafft!',
    held: '{name} hat dich ans Ziel gebracht.',
    verfehlt: 'Die Frist ist vorbei.',
    weiter: 'Dein Gestüt bleibt dir, es geht ohne Frist weiter.',
  },
  haltGeschafft: 'Geschafft: {name}!',
  haltVerfehlt: 'Die Frist für „{name}“ ist vorbei.',
} as const;
