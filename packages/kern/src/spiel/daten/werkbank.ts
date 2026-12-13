/**
 * Werkbank mit Esse (design/systeme/abenteuer.md, „Werkbank“; vereinfacht nach ADR 0037): Rezepte als Einzelstücke
 * und die Szenen, die ein gefertigtes Stück öffnet. Jedes Rezept braucht bestimmte gefundene Gegenstände (und manchmal
 * etwas Gold oder einen Drachen, dessen Odem die Esse heizt) und wird direkt gefertigt. Es erscheint erst, wenn sein
 * Ausgangsgegenstand da ist, und bleibt danach als „gefertigt“ stehen. Ergebnisse sind Schlüssel (Werkzeug),
 * Vitrinenschmuck (`granatring`) oder gelöste Bannstücke, nie Leistungsboni.
 */
import type { GegenstandId } from './abenteuer.ts';
import type { AusflugSzeneDef } from './ausfluege.ts';
import type { FundstueckId } from './trophaeenzimmer.ts';

/**
 * Was ein Rezept ergibt: ein Gegenstand des Gestüts (Werkzeug, Herkunft „Werkbank“), ein besonderes Fundstück für die
 * Vitrine oder ein gelöstes Bannstück.
 */
export type RezeptErgebnis =
  | { readonly art: 'gegenstand'; readonly gegenstand: GegenstandId }
  | { readonly art: 'fundstueck'; readonly fundstueck: FundstueckId }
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
  /**
   * Gegenstände, die beim Fertigen vorhanden sein müssen, aber im Besitz des Gestüts bleiben (nicht verbraucht,
   * z. B. das Seil für die Magnetangel).
   */
  readonly braucht?: readonly GegenstandId[];
  /** Gold für Zugekauftes (Silber, Nieten); fehlt = nichts. */
  readonly gold?: number;
  /** Erst sichtbar und fertigbar, nachdem diese Abenteuer-Station abgeschlossen ist (R3: `odila-stube`). */
  readonly nachStation?: string;
}

/** Ein Rezept; `esse: true` verlangt einen anwesenden Drachen mit Odem (direkte Fertigung ohne Wartezeit, ADR 0037). */
export type RezeptDef = RezeptBasis & (
  | { readonly esse?: true; readonly ergebnis: { readonly art: 'gegenstand'; readonly gegenstand: GegenstandId } }
  | { readonly esse: true; readonly ergebnis: { readonly art: 'fundstueck'; readonly fundstueck: FundstueckId } }
  | { readonly esse: true; readonly ergebnis: { readonly art: 'bannstueck'; readonly fundstueck: FundstueckId } }
);

/** Die Rezepte (vorläufig, abzunehmen). */
export const REZEPTE = {
  schluessel: {
    name: 'Den Schlüssel schmieden',
    text: 'Der Bart ist abgebrochen. In der heißen Esse lässt sich ein neuer anschmieden.',
    fertigText: '{name} faucht in die Esse, bis das Eisen glüht. Der Schlüssel ist wieder ganz.',
    zutaten: ['bruchschluessel'], esse: true,
    ergebnis: { art: 'gegenstand', gegenstand: 'ruinenschluessel' },
  },
  ring: {
    name: 'Den Granat fassen',
    text: 'Ein Silberreif vom Goldschmied, der Granat geschliffen und gefasst. Ein kurzer Hauch aus der Esse genügt.',
    fertigText: 'Der Granatring ist fertig. {name} betrachtet den roten Stein, und das Stück wandert in die Vitrine.',
    zutaten: ['rohgranat'], gold: 30, esse: true,
    ergebnis: { art: 'fundstueck', fundstueck: 'granatring' },
  },
  fernrohr: {
    name: 'Ein Fernrohr bauen',
    text: 'Die Linse muss genau ins Rohr passen. Mit etwas Kitt und ruhiger Hand sitzt das Glas fest.',
    fertigText: 'Das Fernrohr ist fertig. Durch das Glas siehst du die Gipfel zum Greifen nah.',
    zutaten: ['glaslinse', 'messingrohr'],
    ergebnis: { art: 'gegenstand', gegenstand: 'fernrohr' },
  },
  // L4 (ADR 0032, vorläufig): Bannstücke des Fahlen lösen (erst nach Odilas Erklärung in `odila-stube`, R3).
  glockenKloeppel: {
    name: 'Einen Glockenklöppel schmieden',
    text: 'Aus der alten Glockenspeise lässt sich ein neuer Klöppel gießen und schmieden, damit die Glocke wieder läutet.',
    fertigText: '{name} heizt die Esse, und der neue Klöppel erklingt hell. Die Kälte weicht von der Glocke.',
    zutaten: ['glockenbronze'], esse: true, nachStation: 'odila-stube',
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckGlocke' },
  },
  laterneEntzuenden: {
    name: 'Die kalte Laterne warm entzünden',
    text: 'Mit goldenem Bernstein-Harzöl und echtem, warmem Drachenodem weicht der alte Frost aus der Leuchtturm-Laterne.',
    fertigText: '{name} haucht sanft in das Glas. Das Bernstein-Harzöl fängt Feuer, und die Laterne brennt ruhig und warm.',
    zutaten: ['bernsteinoel'], esse: true, nachStation: 'odila-stube',
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckLaterne' },
  },
  // L5 (Abenteuer-Katalog):
  magnetangel: {
    name: 'Eine Magnetangel bauen',
    text: 'Der Sternsplitter zieht Eisen an. Fest ans Seil gebunden holt er selbst aus tiefen Brunnen herauf, was dort liegt.',
    fertigText: 'Die Magnetangel ist fertig. Selbst Nägel auf der Werkbank springen ihr entgegen.',
    zutaten: ['sternsplitter'],
    braucht: ['seil'],
    ergebnis: { art: 'gegenstand', gegenstand: 'magnetangel' },
  },
  // Skelettdrachen-Quest (ADR 0032, Entscheidung 2026-11-29): Bannstücke 3–6 lösen (erst nach `odila-stube`, R3).
  windharfeStimmen: {
    name: 'Die Windharfe neu bespannen',
    text: 'Mit frischen Messingsaiten und milder Wärme aus der Esse verliert der Holzrahmen seinen Frost und stimmt sich wieder rein.',
    fertigText: '{name} wärmt das Holz sanft an. Ein ruhiger, goldener Akkord klingt durch das Labor – die Windharfe ist gelöst.',
    zutaten: ['harfensaiten'], esse: true, nachStation: 'odila-stube',
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckWindharfe' },
  },
  handschuhWaermen: {
    name: 'Den Reiterhandschuh wachsen und wärmen',
    text: 'Über sanfter Glut schmilzt das Bienenwachs tief in das erstarrte Leder, bis jeder Finger wieder beweglich wird.',
    fertigText: '{name} hält die Esse mild und ruhig. Der alte Reiterhandschuh taut auf und duftet warm nach Wachs und Leder.',
    zutaten: ['sattelfett'], esse: true, nachStation: 'odila-stube',
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckHandschuh' },
  },
  namensbandPolieren: {
    name: 'Das Namensband reinigen und polieren',
    text: 'Mit feiner Polierkreide und warmem Messingglanz kommt unter dem Grünspan der Name des alten Wächters wieder zum Vorschein.',
    fertigText: '{name} bläst die letzten Staubkörner fort. Auf dem blanken Messing steht klar und warm: „Grauschwinge“.',
    zutaten: ['polierkreide'], esse: true, nachStation: 'odila-stube',
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckNamensband' },
  },
  steineiWaermen: {
    name: 'Das steinerne Ei durchwärmen',
    text: 'In feiner Meilerasche gebettet nimmt der Stein die Wärme tief bis in den Kern auf und gibt die letzte Kälte frei.',
    fertigText: '{name} legt den kräftigsten Odem in die Asche. Der kalte Reif verdampft, und das Steinei strahlt milde Nestwärme aus.',
    zutaten: ['glutasche'], esse: true, nachStation: 'odila-stube',
    ergebnis: { art: 'bannstueck', fundstueck: 'bannstueckSteinei' },
  },
} as const satisfies Readonly<Record<string, RezeptDef>>;
export type RezeptId = keyof typeof REZEPTE;
export const REZEPT_IDS = Object.keys(REZEPTE) as readonly RezeptId[];

/** Sperrgründe und kurze Zustände der Werkbank (design/oberflaeche/texte-und-hilfen.md). */
export const WERKBANK_TEXTE = {
  nichtGebaut: 'Im Labor steht noch keine Werkbank.',
  unbekannt: 'Dieses Rezept gibt es nicht.',
  nochNichtBekannt: 'Erst Odila am Bergsee fragen, wie sich der Frost lösen lässt.',
  schonGefertigt: 'Das ist schon gefertigt.',
  zutatFehlt: 'Dafür fehlt: {zutaten}.',
  zuWenigGeld: 'Dafür reicht das Geld nicht.',
  esseOhneDrache: 'Wähle einen Drachen, der die Esse heizt.',
  esseNichtNoetig: 'Für dieses Rezept braucht es die Esse nicht.',
  ohneOdem: 'Ohne Odem heizt {name} die Esse nicht.',
  fertig: 'An der Werkbank fertig: {stueck}.',
} as const;

/** Odilas kurzer Aufbruchs-Brief zur Gruft, sobald alle 6 Bannstücke an der Werkbank gelöst sind (R3). */
export const BRIEF_ODILA_AUFBRUCH = {
  absender: 'Odila vom Bergsee',
  betreff: 'Alle sechs Bannstücke sind gelöst',
  text: 'Meine Dohle spürte den Wechsel schon über dem See: Der Frost über den Ruinen bricht.\n\nAlle sechs Bannstücke tragen wieder ihre Wärme. Jetzt ist die Stunde gekommen, mit deinem stärksten Gefährten die Treppe unter dem Burghof hinabzusteigen und Grauschwinge endlich Ruhe zu schenken.\n\nIch warte am Abend in deiner Halle.\nOdila vom Bergsee',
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
