/**
 * Werkbank mit Esse (design/systeme/abenteuer.md, „Werkbank“): Rezepte als Einzelstücke und die Szenen, die ein
 * gefertigtes Stück öffnet. Kein Rohstoff-Handwerk: Jedes Rezept ist von Hand geschrieben, braucht bestimmte gefundene
 * Gegenstände (und manchmal etwas Gold, Zeit bis zur nächsten Woche oder einen Drachen, dessen Odem die Esse heizt) und
 * wird genau einmal gefertigt. Es erscheint erst, wenn sein Ausgangsgegenstand da ist, und verschwindet, wenn es
 * erledigt ist. Ergebnisse sind Schlüssel (ein Werkzeug für weitere Szenen oder Expeditionen) oder Andenken für den
 * Hort, nie Leistungsboni.
 *
 * Inhalte, Namen, Texte, Preise und Schwellen sind vorläufig und vom Auftraggeber abzunehmen.
 */
import type { GegenstandId } from './abenteuer.ts';
import type { AusflugSzeneDef } from './ausfluege.ts';
import type { FundstueckId } from './trophaeenzimmer.ts';

/**
 * Die Esse heizt ein Drache mit seinem Odem: ab dieser Odem-Kraft (Ausprägung 0–100) sofort, mit schwächerem Odem bis
 * zur nächsten Woche (vorläufig: Gründer liegen meist bei 15–25, die Schwelle soll Zucht belohnen, nicht sperren). Nur
 * ein Drache ganz ohne Odem kann es nicht.
 */
export interface EsseDef {
  readonly odemKraftAb: number;
}

/**
 * Was ein Rezept ergibt: ein Gegenstand des Gestüts (Werkzeug, Herkunft „Werkbank“) oder ein Andenken für den Hort des
 * Drachen, der die Esse geheizt hat (nur mit Esse).
 */
export type RezeptErgebnis =
  | { readonly art: 'gegenstand'; readonly gegenstand: GegenstandId }
  | { readonly art: 'andenken'; readonly name: string }
  | { readonly art: 'bannstueck'; readonly fundstueck: FundstueckId };

interface RezeptBasis {
  readonly name: string;
  /** Was an der Werkbank getan wird (Erzählung, ein bis zwei Sätze). */
  readonly text: string;
  /** Was danach da ist (Erzählung, ein Satz; `{name}` ist der Drache an der Esse). */
  readonly fertigText: string;
  /**
   * Die Gegenstände, aus denen das Stück entsteht; der erste ist der Ausgangsgegenstand (ohne ihn ist das Rezept
   * unsichtbar). Alle werden umgearbeitet und sind danach nicht mehr da.
   */
  readonly zutaten: readonly [GegenstandId, ...GegenstandId[]];
  /** Gold für Zugekauftes (Silber, Nieten); fehlt = nichts. */
  readonly gold?: number;
  /** 0: sofort fertig; 1: fertig mit dem nächsten Wochenwechsel („nur Zeit“, höchstens bis zur nächsten Woche). */
  readonly wochen: 0 | 1;
}

/** Ein Rezept; ein Andenken für den Hort gibt es nur mit Esse (es gehört dem Drachen, der sie geheizt hat). */
export type RezeptDef = RezeptBasis & (
  | { readonly esse?: EsseDef; readonly ergebnis: { readonly art: 'gegenstand'; readonly gegenstand: GegenstandId } }
  | { readonly esse: EsseDef; readonly ergebnis: { readonly art: 'andenken'; readonly name: string } }
  | { readonly esse: EsseDef; readonly ergebnis: { readonly art: 'bannstueck'; readonly fundstueck: FundstueckId } }
);

/** Die Rezepte (vorläufig, abzunehmen). */
export const REZEPTE = {
  schluessel: {
    name: 'Den Schlüssel schmieden',
    text: 'Der Bart ist abgebrochen. In der heißen Esse lässt sich ein neuer anschmieden.',
    fertigText: '{name} faucht in die Esse, bis das Eisen glüht. Der Schlüssel ist wieder ganz.',
    zutaten: ['bruchschluessel'], wochen: 0, esse: { odemKraftAb: 30 },
    ergebnis: { art: 'gegenstand', gegenstand: 'ruinenschluessel' },
  },
  ring: {
    name: 'Den Granat fassen',
    text: 'Ein Silberreif vom Goldschmied, der Granat geschliffen und gefasst. Die Esse muss dafür nur warm sein.',
    fertigText: 'Der Ring ist fertig. {name} schaut ihn lange an und trägt ihn in den Hort.',
    zutaten: ['rohgranat'], gold: 30, wochen: 0, esse: { odemKraftAb: 20 },
    ergebnis: { art: 'andenken', name: 'Granatring' },
  },
  fernrohr: {
    name: 'Ein Fernrohr bauen',
    text: 'Die Linse muss genau ins Rohr passen. Das Kitten braucht Ruhe bis zur nächsten Woche.',
    fertigText: 'Das Fernrohr ist fertig. Durch das Glas siehst du die Gipfel zum Greifen nah.',
    zutaten: ['glaslinse', 'messingrohr'], wochen: 1,
    ergebnis: { art: 'gegenstand', gegenstand: 'fernrohr' },
  },
  // L4 (ADR 0032, vorläufig): Bannstücke des Fahlen lösen.
  glockenKloeppel: {
    name: 'Einen Glockenklöppel schmieden',
    text: 'Aus der alten Glockenspeise lässt sich ein neuer Klöppel gießen und schmieden, damit die Glocke wieder läutet.',
    fertigText: '{name} heizt die Esse, und der neue Klöppel erklingt hell. Die Kälte weicht von der Glocke.',
    zutaten: ['glockenbronze'], wochen: 0, esse: { odemKraftAb: 25 },
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckGlocke' },
  },
  laterneEntzuenden: {
    name: 'Die kalte Laterne warm entzünden',
    text: 'Nur echter, warmer Drachenodem kann den alten Frost von der Leuchtturm-Laterne lösen.',
    fertigText: '{name} haucht sanft in das Glas. Das Eis schmilzt zu Tropfen, und die Laterne brennt ruhig und warm.',
    zutaten: ['laternenkappe'], wochen: 0, esse: { odemKraftAb: 30 },
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckLaterne' },
  },
  // L5 (Abenteuer-Katalog):
  magnetangel: {
    name: 'Eine Magnetangel bauen',
    text: 'Der Sternsplitter zieht Eisen an. Fest ans Seil gebunden holt er selbst aus tiefen Brunnen herauf, was dort liegt.',
    fertigText: 'Die Magnetangel ist fertig. Selbst Nägel auf der Werkbank springen ihr entgegen.',
    zutaten: ['sternsplitter'], wochen: 0,
    ergebnis: { art: 'gegenstand', gegenstand: 'magnetangel' },
  },
  // Skelettdrachen-Quest (ADR 0032, Entscheidung 2026-11-29): Bannstücke 3–6 lösen.
  windharfeStimmen: {
    name: 'Die Windharfe neu bespannen',
    text: 'Mit frischen Messingsaiten und milder Wärme aus der Esse verliert der Holzrahmen seinen Frost und stimmt sich wieder rein.',
    fertigText: '{name} wärmt das Holz sanft an. Ein ruhiger, goldener Akkord klingt durch das Labor – die Windharfe ist gelöst.',
    zutaten: ['harfensaiten'], wochen: 0, esse: { odemKraftAb: 25 },
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckWindharfe' },
  },
  handschuhWaermen: {
    name: 'Den Reiterhandschuh wachsen und wärmen',
    text: 'Über sanfter Glut schmilzt das Bienenwachs tief in das erstarrte Leder, bis jeder Finger wieder beweglich wird.',
    fertigText: '{name} hält die Esse mild und ruhig. Der alte Reiterhandschuh taut auf und duftet warm nach Wachs und Leder.',
    zutaten: ['sattelfett'], wochen: 0, esse: { odemKraftAb: 20 },
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckHandschuh' },
  },
  namensbandPolieren: {
    name: 'Das Namensband reinigen und polieren',
    text: 'Mit feiner Polierkreide und warmem Messingglanz kommt unter dem Grünspan der Name des alten Wächters wieder zum Vorschein.',
    fertigText: '{name} bläst die letzten Staubkörner fort. Auf dem blanken Messing steht klar und warm: „Grauschwinge“.',
    zutaten: ['polierkreide'], wochen: 0, esse: { odemKraftAb: 20 },
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckNamensband' },
  },
  steineiWaermen: {
    name: 'Das steinerne Ei durchwärmen',
    text: 'In alter Herdasche gebettet nimmt der Stein die Wärme tief bis in den Kern auf und gibt die letzte Kälte frei.',
    fertigText: '{name} legt seinen kräftigsten Odem in die Asche. Der kalte Reif verdampft, und das Steinei strahlt milde Nestwärme aus.',
    zutaten: ['glutasche'], wochen: 0, esse: { odemKraftAb: 30 },
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckSteinei' },
  },
} as const satisfies Readonly<Record<string, RezeptDef>>;
export type RezeptId = keyof typeof REZEPTE;
export const REZEPT_IDS = Object.keys(REZEPTE) as readonly RezeptId[];

/** Sperrgründe und kurze Zustände der Werkbank (design/oberflaeche/texte-und-hilfen.md). */
export const WERKBANK_TEXTE = {
  nichtGebaut: 'Im Labor steht noch keine Werkbank.',
  unbekannt: 'Dieses Rezept gibt es nicht.',
  schonGefertigt: 'Das ist schon gefertigt.',
  inArbeit: 'An der Werkbank liegt schon etwas in Arbeit.',
  zutatFehlt: 'Dafür fehlt: {zutaten}.',
  zuWenigGeld: 'Dafür reicht das Geld nicht.',
  esseOhneDrache: 'Wähle einen Drachen, der die Esse heizt.',
  esseNichtNoetig: 'Für dieses Rezept braucht es die Esse nicht.',
  ohneOdem: 'Ohne Odem heizt {name} die Esse nicht.',
  fertig: 'An der Werkbank fertig: {stueck}.',
  inArbeitZeile: 'An der Werkbank in Arbeit: {stueck}, fertig nächste Woche.',
} as const;

/**
 * Szenen, die erst ein gefertigtes Stück öffnet (vorläufig): Sie gehören zu `AUSFLUG_SZENEN` und stehen im
 * Abenteuerbuch wie die alltäglichen.
 */
export const WERKBANK_SZENEN: readonly AusflugSzeneDef[] = [
  {
    id: 'ruinen-truhe', ziel: 'ruinen', titel: 'Die eiserne Truhe', vorrang: true,
    text: 'Im Torhaus der Ruine steht eine eiserne Truhe. Am Schloss ist derselbe Drachenkopf wie am Griff deines Schlüssels. {name} schnaubt den Staub weg.',
    voraussetzungen: [{ art: 'gegenstand', gegenstand: 'ruinenschluessel' }],
    passtZu: { wesen: ['neugierig'] },
    wahl: [
      {
        text: 'Die Truhe aufschließen',
        ergebnis: {
          text: 'Das Schloss knirscht und gibt nach. In der Truhe liegen ein Messingrohr und ein vergilbter Brief über einen Gletscher hinter dem Wolkenkamm. {name} schnuppert am Papier.',
          gegenstand: 'messingrohr', geruecht: 'gletscher', bindung: 1, schliesstAb: true,
        },
      },
      {
        text: 'Im Burghof rasten',
        ergebnis: { text: 'Ihr rastet im Burghof in der Sonne. Die Truhe bleibt zu, sie läuft nicht weg.', bindung: 1.5, stimmung: 1 },
      },
    ],
  },
  {
    id: 'brunnen-magnet', ziel: 'ruinen', titel: 'Was im Brunnen liegt', vorrang: true,
    text: 'Im hellen Tageslicht schlafen die Uhus im alten Burgbrunnen. Deine Magnetangel liegt bereit, und {name} späht neugierig über den Steinrand.',
    voraussetzungen: [{ art: 'abgeschlossen', szene: 'brunnen-schreihals' }, { art: 'gegenstand', gegenstand: 'magnetangel' }],
    passtZu: { wesen: ['neugierig'] },
    wahl: [
      {
        text: 'Die Magnetangel hinablassen',
        ergebnis: {
          text: 'Es klackt tief unten im Wasser. Du ziehst einen alten Eimerhenkel, elf Nägel und ein tellergroßes Hufeisen herauf – ein echter Glücksbringer fürs Gestüt!',
          gluecksbringer: 'hufeisen', bindung: 1.5, stimmung: 2, schliesstAb: true,
        },
      },
      {
        text: 'Die Uhus schlafen lassen',
        ergebnis: { text: 'Ihr lasst die Vögel in Ruhe und genießt die Sonne im Burghof. Der Brunnen läuft nicht weg.', bindung: 1, stimmung: 1 },
      },
    ],
  },
];
