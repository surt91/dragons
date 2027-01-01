/**
 * Schatzsuchen (design/systeme/abenteuer.md, „Eine Form statt drei Systeme“): Eine Schatzsuche ist ein Eintrag in
 * `SCHATZSUCHEN`. Ihre Schritte sind gewöhnliche Ausflugsszenen; die Kette entsteht hier aus den Daten:
 *
 *   Gerücht → Schritt 1 → … → Grabung (Minispiel „Karte lesen“) → Schlussschritt am selben Tag → besonderes Fundstück
 *
 * - Der erste Schritt verlangt das Gerücht der Schatzsuche, jeder weitere, dass der vorige abgeschlossen ist; dazu
 *   kommen die Gegenstände in `braucht`.
 * - In jedem Schritt vor dem Schluss schließt genau eine Wahl ab und bringt die Schatzsuche voran; die andere lässt
 *   alles, wie es ist. Eine Probe kann scheitern (`misslungen`), dann kommt der Schritt beim nächsten Ausflug wieder.
 * - Die Grabung ist die Wahl mit der Probe „Karte lesen“ im vorletzten Schritt. Gelingt sie, folgt am selben Tag der
 *   Schlussschritt (`amSelbenTag`, C3): Beide Wahlen schließen ab und bringen das Fundstück (`fund`).
 * - Ein Schritt mit Probe mitten in der Kette kann einen Ausklang am selben Tag haben (`ausklang`, K9).
 * - Die Hinweise der Karte kommen aus Gegenständen (Kartenstücke, sicher, wenn sie ein Schritt bringt) und Gerüchten
 *   (Zusatz). Mit allen ist die Stelle eindeutig.
 *
 * Inhalte, Namen und Texte hat der Auftraggeber am 2026-12-26 abgenommen.
 */
import type { GegenstandId, GeruechtId } from './abenteuer.ts';
import {
  ALLTAGSSZENEN, IM_WINTER, WEGWEISER_SZENEN, type AusflugSzeneDef, type AusflugVoraussetzung, type AusflugWahlDef, type AusflugszielId,
  type ProbenAusklang, type SzenenTextFassung, mitAusklang,
} from './ausfluege.ts';
import type { GelaendeId, HinweisArt, LandmarkeId } from './minispiele.ts';
import type { FundstueckId } from './trophaeenzimmer.ts';
import { WERKBANK_SZENEN } from './werkbank.ts';
import { ABENTEUER_IDS, type AbenteuerId, abenteuerDef, abenteuerSzenen } from './abenteuerketten.ts';

/** Ein Schritt einer Schatzsuche; seine `id` ist die ID der Szene (gespeichert in `stand.ausfluege.erlebt`). */
export interface SchatzsucheSchritt {
  readonly id: string;
  readonly ziel: AusflugszielId;
  readonly titel: string;
  readonly text: string;
  /** Andere Fassungen des Texts je Lage (`AusflugSzeneDef.textJe`). */
  readonly textJe?: readonly SzenenTextFassung[];
  /** Gegenstände, ohne die der Schritt nicht vorkommt (das Abenteuerbuch nennt sie). */
  readonly braucht?: readonly GegenstandId[];
  readonly passtZu?: AusflugSzeneDef['passtZu'];
  /** Folgt am selben Tag auf den vorigen Schritt (der Schlussschritt nach der Grabung, C3). */
  readonly amSelbenTag?: true;
  /** Ausklang am selben Tag nach der Probe dieses Schritts, gelungen oder nicht (K9, `ProbenAusklang`). */
  readonly ausklang?: ProbenAusklang;
  readonly wahl: readonly [AusflugWahlDef, AusflugWahlDef];
}

/** Woher ein Hinweis der Karte kommt: ein Gegenstand (Kartenstück) oder ein Gerücht. */
export type HinweisQuelle =
  | { readonly art: 'gegenstand'; readonly gegenstand: GegenstandId }
  | { readonly art: 'geruecht'; readonly geruecht: GeruechtId };

export interface SchatzsucheDef {
  readonly name: string;
  /** Wo der Schatz liegt: Seite im Abenteuerbuch und Ort auf der Karte im Kontor. */
  readonly ziel: AusflugszielId;
  /** Das Gerücht, das die Schatzsuche ankündigt; ohne es kommt der erste Schritt nicht vor. */
  readonly geruecht: GeruechtId;
  /** Der Schatz (`BESONDERE_FUNDSTUECKE`), gehoben mit der Grabung. */
  readonly fund: FundstueckId;
  readonly schritte: readonly SchatzsucheSchritt[];
  /** Karte der Grabung: Gelände, Landmarken und die Hinweise mit ihrer Quelle. */
  readonly karte: {
    readonly gelaende: readonly GelaendeId[];
    readonly landmarken: readonly LandmarkeId[];
    readonly hinweise: readonly { readonly art: HinweisArt; readonly quelle: HinweisQuelle }[];
  };
}

/** Wahl „Karte lesen und graben“ vor dem Schluss jeder Schatzsuche (das Fundstück bringt der Schlussschritt). */
const grabung = (gefunden: string, misslungen: string): AusflugWahlDef => ({
  text: 'Karte lesen und graben',
  probe: { art: 'karte' },
  ergebnis: { text: gefunden, bindung: 2, stimmung: 1, schliesstAb: true },
  misslungen: { text: misslungen, bindung: 0.5, erschoepfung: 0.02 },
});

/**
 * Die Schatzsuchen: vier, je eine Stufe der Seltenheit, über die Ziele verteilt. Die Krone der
 * Nebelinseln führt über zwei Ziele und verlangt das Reiten.
 */
export const SCHATZSUCHEN = {
  koehlerin: {
    name: 'Der Schatz der Köhlerin', ziel: 'wald', geruecht: 'koehlerin', fund: 'holzdrache',
    schritte: [
      {
        id: 'koehlerin-huette', ziel: 'wald', titel: 'Die Köhlerhütte',
        text: 'Tief im Wald steht eine verlassene Hütte. Ruß klebt an den Balken, und {name} niest, als ihr eintretet.',
        wahl: [
          {
            text: 'Die Hütte durchsuchen',
            ergebnis: { text: 'Unter einer losen Diele findet {name} ein rußiges Blatt mit Strichen und Zeichen. Es ist eine Skizze des Waldes.', gegenstand: 'koehlerskizze', bindung: 1, schliesstAb: true },
          },
          {
            text: 'Nur kurz rasten',
            ergebnis: { text: 'Ihr rastet auf der Schwelle. {name} döst ein wenig, die Hütte läuft nicht weg.', bindung: 1.5, stimmung: 1 },
          },
        ],
      },
      {
        id: 'koehlerin-meiler', ziel: 'wald', titel: 'Der alte Meiler', braucht: ['spaten'],
        text: 'Auf der Skizze ist eine Lichtung eingezeichnet. Dort stand einst der Meiler der Köhlerin. {name} schnuppert am verkohlten Boden.',
        ausklang: {
          id: 'koehlerin-meiler-ausklang',
          titel: 'Rast an der Hütte',
          bild: 'koehlerin-huette',
          misslungen: 'An der alten Hütte klopft ihr euch die Asche ab. Irgendwo auf der Lichtung muss es liegen. Du streichst die falsche Stelle auf der Skizze durch.',
          wahl: [
            {
              text: 'Den Spaten schultern',
              ergebnis: { text: 'Ihr geht heim, und {name} trägt Asche auf der Nase.', bindung: 0.5 },
            },
            {
              text: 'Auf der Schwelle sitzen',
              ergebnis: { text: 'Ihr teilt euch ein Stück Brot, bis es im Wald dunkel wird.', bindung: 0.5, stimmung: 1 },
            },
          ],
        },
        wahl: [
          grabung(
            'Der Spaten stößt auf Holz. In einem Kästchen liegt ein kleiner geschnitzter Drache, dunkel vom Rauch.',
            'Ihr grabt ein tiefes Loch und findet nur Asche. {name} schaut dich schief an. Ein andermal.',
          ),
          { text: 'Über die Lichtung streifen', ergebnis: { text: 'Ihr lasst den Spaten liegen und streift über die Lichtung. {name} jagt einem wirbelnden Blatt nach.', stimmung: 1, bindung: 1 } },
        ],
      },
      {
        id: 'koehlerin-kaestchen', ziel: 'wald', titel: 'Das Kästchen der Köhlerin', amSelbenTag: true,
        text: 'Im Kästchen liegt der kleine Holzdrache auf einem Bett aus trockenem Moos. Auf dem Deckel ist ein Name eingebrannt, halb verkohlt. {name} schnuppert am Rauchgeruch.',
        wahl: [
          {
            text: 'Den Holzdrachen einpacken',
            ergebnis: { text: 'Du wickelst den kleinen Drachen in dein Halstuch. Auf dem Heimweg schaut {name} immer wieder nach, ob er noch da ist.', bindung: 2, stimmung: 1, schliesstAb: true },
          },
          {
            text: 'Die Grube wieder zuschütten',
            ergebnis: { text: 'Ihr füllt die Grube und legt ein Büschel Moos darauf, wie es die Köhlerin wohl getan hätte. Den Holzdrachen nehmt ihr mit.', bindung: 2, schliesstAb: true },
          },
        ],
      },
    ],
    karte: {
      gelaende: ['wald', 'wiese', 'moos'], landmarken: ['huette', 'eiche', 'quelle', 'meiler'],
      hinweise: [
        { art: 'nahe', quelle: { art: 'gegenstand', gegenstand: 'koehlerskizze' } },
        { art: 'gelaende', quelle: { art: 'gegenstand', gegenstand: 'koehlerskizze' } },
        { art: 'richtung', quelle: { art: 'geruecht', geruecht: 'meilerquelle' } },
      ],
    },
  },
  wrack: {
    name: 'Das Wrack in der Bucht', ziel: 'kueste', geruecht: 'wrack', fund: 'kompass',
    schritte: [
      {
        id: 'wrack-ebbe', ziel: 'kueste', titel: 'Das Wrack bei Ebbe', braucht: ['seil'],
        text: 'Bei Ebbe liegt das Wrack fast trocken. Der Rumpf ist schief, und durch ein Loch im Deck geht es hinab ins Dunkel.',
        passtZu: { wesen: ['mutig', 'neugierig'] },
        wahl: [
          {
            text: 'Am Seil hinabsteigen',
            ergebnis: { text: 'Du kletterst am Seil hinab, und {name} hält oben Wache. In der Kajüte liegt eine fleckige Seekarte der Bucht. Am Rand sind auch die steilen Nordklippen eingezeichnet, wo Seevögel nisten.', gegenstand: 'seekarte', bindung: 1, erschoepfung: 0.02, schliesstAb: true },
          },
          {
            text: 'Vom Strand aus schauen',
            ergebnis: { text: 'Ihr bleibt am Strand und schaut, wie die Flut zurückkommt. {name} faucht die Wellen an.', stimmung: 1, bindung: 1 },
          },
        ],
      },
      {
        id: 'wrack-sandbank', ziel: 'kueste', titel: 'Die Sandbank', braucht: ['spaten'],
        text: 'Die Seekarte zeigt die Sandbank vor der Bucht. Bei Ebbe watet ihr hinaus, und {name} scharrt schon im nassen Sand.',
        ausklang: {
          id: 'wrack-sandbank-ausklang',
          titel: 'Vor der Flut',
          bild: 'wrack-ebbe',
          misslungen: 'Mit nassen Füßen erreicht ihr den Strand. Hinter euch schließt sich das Wasser über dem Loch. Auf der Seekarte ist nun eine Stelle weniger offen.',
          wahl: [
            {
              text: 'Heimgehen',
              ergebnis: { text: '{name} trabt voraus und schüttelt bei jedem Schritt Sand ab.', bindung: 0.5 },
            },
            {
              text: 'Dem Wasser zusehen',
              ergebnis: { text: 'Ihr seht zu, wie die Sandbank verschwindet. Morgen liegt sie wieder da.', bindung: 0.5, stimmung: 1 },
            },
          ],
        },
        wahl: [
          grabung(
            'Unter einer Handbreit Sand glänzt Messing: ein Kompass, grün angelaufen. Die Nadel zittert und zeigt nach Norden.',
            'Das Loch füllt sich schneller mit Wasser, als ihr graben könnt, und die Flut kommt. Ein andermal.',
          ),
          { text: 'Muscheln sammeln', ergebnis: { text: 'Ihr sammelt Muscheln, bis die Flut kommt. {name} trägt die schönste im Maul nach Hause.', stimmung: 1, bindung: 1 } },
        ],
      },
      {
        id: 'wrack-kompass', ziel: 'kueste', titel: 'Der Kompass im Sand', amSelbenTag: true,
        text: 'Der Kompass liegt kühl und schwer in deiner Hand. Die Flut läuft schon über die Sandbank, und {name} trippelt ungeduldig Richtung Ufer.',
        wahl: [
          {
            text: 'Rasch an Land waten',
            ergebnis: { text: 'Ihr watet mit nassen Füßen an Land. Am Strand zittert die Nadel noch immer und zeigt stur nach Norden.', bindung: 1.5, stimmung: 1, schliesstAb: true },
          },
          {
            text: '{name} den Kompass tragen lassen',
            ergebnis: { text: '{name} nimmt den Kompass behutsam ins Maul und trägt ihn über das Wasser. Am Strand legt {er} ihn dir stolz vor die Füße.', bindung: 2.5, schliesstAb: true },
          },
        ],
      },
    ],
    karte: {
      gelaende: ['sand', 'fels', 'wiese'], landmarken: ['wrack', 'pfahl', 'felsnadel', 'kiefer'],
      hinweise: [
        { art: 'richtung', quelle: { art: 'gegenstand', gegenstand: 'seekarte' } },
        { art: 'gelaende', quelle: { art: 'gegenstand', gegenstand: 'seekarte' } },
        { art: 'nahe', quelle: { art: 'geruecht', geruecht: 'flaschenpost' } },
      ],
    },
  },
  drachenreiter: {
    name: 'Der Helm des Drachenreiters', ziel: 'ruinen', geruecht: 'drachenreiter', fund: 'reiterhelm',
    schritte: [
      {
        id: 'reiter-keller', ziel: 'ruinen', titel: 'Der Burgkeller', braucht: ['laterne'],
        text: 'Hinter dem Burghof führt eine Treppe in den Keller. Dornenranken wachsen dicht vor der Tür, dahinter siehst du im Laternenlicht Regale.',
        passtZu: { wesen: ['ungestuem'] },
        ausklang: {
          id: 'reiter-burghof', titel: 'Im Burghof',
          gelungen: 'Oben im Burghof breitest du den Plan auf den Steinen aus: Mauern, Türme und ringsum der alte Graben, an einer Stelle ein kleines Kreuz. {name} legt die Schnauze genau daneben. Um dort zu graben, braucht ihr einen Spaten.',
          misslungen: 'Ihr setzt euch auf die Stufen im Burghof. Hinter euch rascheln die Ranken vor der Kellertür. {name} schnuppert an einem verkohlten Zweig und schnaubt.',
          wahl: [
            { text: 'Heimkehren', ergebnis: { text: 'Ihr geht durch das alte Tor hinaus und den Hügel hinab. {name} dreht sich noch zweimal nach den Türmen um.', bindung: 0.5 } },
            { text: 'Den Dohlen zusehen', ergebnis: { text: 'Über den Mauern streiten sich die Dohlen um die besten Plätze. {name} sieht ihnen zu, bis die Sonne tief steht.', bindung: 0.5, stimmung: 1 } },
          ],
        },
        wahl: [
          {
            text: 'Ranken wegbrennen lassen',
            probe: { art: 'disziplin', kulisse: 'ranken', schwierigkeit: 40 },
            ergebnis: {
              text: '{name} brennt die Ranken Stück für Stück weg, ohne die Tür zu treffen. Im Keller liegt ein Plan der Burg auf Pergament.',
              gegenstand: 'burgplan', bindung: 1.5, erfahrung: { disziplin: 'zielschiessen', wert: 0.5 }, schliesstAb: true,
            },
            misslungen: { text: 'Die feuchten Ranken glimmen nur und bleiben dicht vor der Tür. {name} schnaubt enttäuscht. Ein andermal.', bindung: 0.5 },
          },
          {
            text: 'Auf der Treppe rasten',
            ergebnis: { text: 'Ihr setzt euch auf die Treppe und esst euer Brot. {name} bekommt die Rinde.', bindung: 1.5 },
          },
        ],
      },
      {
        id: 'reiter-graben', ziel: 'ruinen', titel: 'Im Burggraben', braucht: ['spaten'],
        text: 'Der Plan zeigt den alten Burggraben. Heute wachsen dort Heide und Moos. {name} läuft den Graben ab, die Nase am Boden.',
        textJe: [{ wenn: [IM_WINTER], text: 'Der Plan zeigt den alten Burggraben. Heute liegt er unter Schnee, nur die Heide schaut noch heraus. {name} läuft den Graben ab, die Nase am Boden.' }],
        ausklang: {
          id: 'reiter-graben-ausklang',
          titel: 'Am Rand des Grabens',
          bild: 'reiter-graben',
          misslungen: 'Du schüttest das Loch wieder zu und setzt dich auf den Wall. Auf dem Plan streichst du die Stelle durch. Der Graben ist lang, aber nicht endlos.',
          wahl: [
            {
              text: 'Nach Hause gehen',
              ergebnis: { text: '{name} schüttelt sich die Erde aus den Schuppen und geht voran.', bindung: 0.5 },
            },
            {
              text: 'Den Dohlen zusehen',
              ergebnis: { text: 'Über den Mauern kreisen die Dohlen. {name} folgt ihnen mit dem ganzen Kopf.', bindung: 0.5, stimmung: 1 },
            },
          ],
        },
        wahl: [
          grabung(
            'Der Spaten trifft Metall. Ihr hebt einen Helm mit Flügelkamm aus der Erde. {name} betrachtet ihn lange.',
            'Nur Steine und Wurzeln. {name} legt sich in die Heide und wartet. Ein andermal.',
          ),
          { text: 'Den Graben entlanggehen', ergebnis: { text: 'Ihr folgt dem Graben einmal um die Burg. {name} klettert auf jede Mauer.', stimmung: 1, bindung: 1 } },
        ],
      },
      {
        id: 'reiter-helm', ziel: 'ruinen', titel: 'Der Helm im Graben', amSelbenTag: true,
        text: 'Der Helm ist schwer und kalt, der Flügelkamm verbogen. Innen steht ein Name, den der Rost fast gefressen hat. Über dem Graben kreisen die Dohlen.',
        wahl: [
          {
            text: 'Den Rost abreiben',
            ergebnis: { text: 'Mit einer Handvoll Moos reibst du den Rost vom Kamm, bis das Metall wieder schimmert. Innen klemmt ein brüchiger Zettel über den verlorenen Reiterhandschuh am Nordufer des Bergsees.', bindung: 2, stimmung: 1, geruecht: 'handschuh', schliesstAb: true },
          },
          {
            text: '{name} den Helm zeigen',
            ergebnis: { text: '{name} beschnuppert den Helm lange und stupst ihn sanft an. Ein alter Lederstreifen fällt heraus: eine Notiz zum Reiterhandschuh am Nordufer des Bergsees. Dann tragt ihr ihn gemeinsam heim.', bindung: 2.5, geruecht: 'handschuh', schliesstAb: true },
          },
        ],
      },
    ],
    karte: {
      gelaende: ['heide', 'moos', 'fels'], landmarken: ['turm', 'tor', 'brunnen', 'eiche'],
      hinweise: [
        { art: 'nahe', quelle: { art: 'gegenstand', gegenstand: 'burgplan' } },
        { art: 'richtung', quelle: { art: 'gegenstand', gegenstand: 'burgplan' } },
        { art: 'gelaende', quelle: { art: 'geruecht', geruecht: 'burggraben' } },
      ],
    },
  },
  nebelkrone: {
    name: 'Die Krone der Nebelinseln', ziel: 'nebelinseln', geruecht: 'steinkreis', fund: 'nebelkrone',
    schritte: [
      {
        id: 'krone-klamm', ziel: 'wolkenkamm', titel: 'Die Klamm', braucht: ['proviant'],
        text: 'Hinter dem Wolkenkamm öffnet sich eine enge Klamm. Wind pfeift zwischen den Wänden. An ihrem Ende soll ein alter Horst liegen.',
        passtZu: { wesen: ['mutig', 'ehrgeizig'], beschaeftigung: ['fliegen'] },
        ausklang: {
          id: 'krone-horst', titel: 'Am alten Horst',
          gelungen: 'Am Horst wischst du den Staub von der Bernsteintafel. Die Sterne darauf stehen im Kreis, wie Steine auf einer Insel. {name} blickt übers Wolkenmeer nach Westen, wo die Nebelinseln liegen.',
          misslungen: 'Vom Kamm aus seht ihr den alten Horst am Ende der Klamm, klein wie ein Vogelnest. {name} senkt den Kopf und atmet tief durch. So scharf bläst der Wind nicht jeden Tag.',
          wahl: [
            { text: 'Heimfliegen', ergebnis: { text: 'Ihr fliegt mit dem Abendwind hinab ins Tal. {name} lässt sich ruhig von der Luft tragen.', bindung: 0.5 } },
            { text: 'Rasten und essen', ergebnis: { text: 'Ihr teilt das Brot aus dem Proviantbeutel. {name} bekommt das größere Stück und kaut zufrieden.', bindung: 0.5, stimmung: 1 } },
          ],
        },
        wahl: [
          {
            text: 'Durch die Klamm fliegen',
            probe: { art: 'disziplin', kulisse: 'schlucht', schwierigkeit: 40 },
            ergebnis: {
              text: '{name} jagt zwischen den Felswänden hindurch und landet am Horst. Zwischen alten Ästen liegt eine Tafel aus Bernstein voller Sterne.',
              gegenstand: 'sternkarte', bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, erschoepfung: 0.04, schliesstAb: true,
            },
            misslungen: { text: 'Eine Böe drückt {name|deinen Drachen} gegen die Wand. {Er} dreht ab, und ihr landet erschöpft auf dem Kamm. Ein andermal.', bindung: 0.5, erschoepfung: 0.04 },
          },
          {
            text: 'Über dem Kamm kreisen',
            ergebnis: { text: 'Ihr kreist lange über dem Kamm und schaut in die Klamm hinab. {name} brummt zufrieden.', bindung: 2, stimmung: 1 },
          },
        ],
      },
      {
        id: 'krone-steinkreis', ziel: 'nebelinseln', titel: 'Der Steinkreis', braucht: ['spaten', 'laterne'],
        text: 'Im Nebel stehen die Steine im Kreis. Die Laterne macht einen kleinen hellen Raum, und die Sterne der Tafel passen zu den Steinen.',
        ausklang: {
          id: 'krone-steinkreis-ausklang',
          titel: 'Heimflug durch den Nebel',
          bild: 'krone-steinkreis',
          misslungen: 'Die Laterne leuchtet nur noch bis zum nächsten Stein. Du merkst dir die Stelle, an der ihr gegraben habt. Beim nächsten Mal sucht ihr woanders.',
          wahl: [
            {
              text: 'Heimfliegen',
              ergebnis: { text: 'Über dem Nebel ist der Himmel klar, und {name} findet den Weg von allein.', bindung: 0.5 },
            },
            {
              text: 'Den Stein berühren',
              ergebnis: { text: 'Der hohe Stein ist kühl und feucht. Für einen Moment ist es ganz still.', bindung: 0.5, stimmung: 1 },
            },
          ],
        },
        wahl: [
          grabung(
            'Unter dem Moos liegt eine flache Kiste. Darin eine Krone, leicht wie Glas. {name} legt den Kopf auf deine Schulter, ganz still.',
            'Die Kiste ist nicht hier. Der Nebel wird dichter, und ihr müsst zurück. Ein andermal.',
          ),
          { text: 'Dem Nebel lauschen', ergebnis: { text: 'Ihr sitzt im Kreis und lauscht. Irgendwo rufen Möwen, und {name} hält ganz still.', bindung: 1.5, stimmung: 1 } },
        ],
      },
      {
        id: 'krone-nebel', ziel: 'nebelinseln', titel: 'Die Krone im Nebel', amSelbenTag: true,
        text: 'Die Krone wiegt fast nichts. Wo das Laternenlicht sie trifft, schimmert sie wie Reif auf Glas. Ringsum steht der Nebel still zwischen den Steinen.',
        wahl: [
          {
            text: 'Die Krone gut verwahren',
            ergebnis: { text: 'Du legst die Krone zurück in die flache Kiste und bindest sie fest. Beim Aufbruch klirren zwischen den hinteren Steinsäulen leise Saiten, und im Nebel streicht der Schatten eines wilden Wyvern vorbei.', bindung: 2, geruecht: 'windharfe', schliesstAb: true },
          },
          {
            text: 'Sie ins Licht halten',
            ergebnis: { text: 'Du hältst die Krone in den Schein der Laterne. Kleine Lichter tanzen über die Steine. Von drüben antwortet das feine Klirren einer alten Windharfe, über der im Nebel ein wilder Wyvern wacht.', bindung: 2, stimmung: 2, geruecht: 'windharfe', schliesstAb: true },
          },
        ],
      },
    ],
    karte: {
      gelaende: ['moos', 'fels', 'sand', 'heide'], landmarken: ['menhir', 'felsnadel', 'quelle', 'kiefer'],
      hinweise: [
        { art: 'richtung', quelle: { art: 'gegenstand', gegenstand: 'sternkarte' } },
        { art: 'nahe', quelle: { art: 'gegenstand', gegenstand: 'sternkarte' } },
        { art: 'gelaende', quelle: { art: 'geruecht', geruecht: 'nebellied' } },
      ],
    },
  },
} as const satisfies Readonly<Record<string, SchatzsucheDef>>;
export type SchatzsucheId = keyof typeof SCHATZSUCHEN;
export const SCHATZSUCHE_IDS = Object.keys(SCHATZSUCHEN) as readonly SchatzsucheId[];

/** Voraussetzung eines Hinweises als Ausflugs-Voraussetzung (Gegenstand bzw. Gerücht vorhanden). */
export function quelleAlsVoraussetzung(q: HinweisQuelle): AusflugVoraussetzung {
  switch (q.art) {
    case 'gegenstand': return { art: 'gegenstand', gegenstand: q.gegenstand };
    case 'geruecht': return { art: 'geruecht', geruecht: q.geruecht };
    default: return q satisfies never;
  }
}

/**
 * Die Szenen einer Schatzsuche: je Schritt eine Ausflugsszene mit den Voraussetzungen der Kette (Gerücht bzw. voriger
 * Schritt abgeschlossen, dazu `braucht`). Folgt der nächste Schritt am selben Tag, nennt jede abschließende Wahl ihn als
 * Folgeszene. Die abschließenden Wahlen des letzten Schritts bringen das Fundstück.
 */
export function schatzsucheSzenen(def: SchatzsucheDef): AusflugSzeneDef[] {
  return def.schritte.flatMap((schritt, i): AusflugSzeneDef[] => {
    const kette: AusflugVoraussetzung = i === 0
      ? { art: 'geruecht', geruecht: def.geruecht }
      : { art: 'abgeschlossen', szene: def.schritte[i - 1]!.id };
    const naechster = def.schritte[i + 1];
    const mitFund = (w: AusflugWahlDef): AusflugWahlDef => {
      if (!w.ergebnis.schliesstAb) return w;
      if (!naechster) return { ...w, ergebnis: { ...w.ergebnis, besonderesFundstueck: def.fund } };
      return naechster.amSelbenTag ? { ...w, ergebnis: { ...w.ergebnis, folge: naechster.id } } : w;
    };
    const ausklang = mitAusklang(schritt, [mitFund(schritt.wahl[0]), mitFund(schritt.wahl[1])]);
    return [{
      id: schritt.id, ziel: schritt.ziel, titel: schritt.titel, text: schritt.text, vorrang: true,
      ...(schritt.textJe ? { textJe: schritt.textJe } : {}),
      ...(schritt.passtZu ? { passtZu: schritt.passtZu } : {}),
      voraussetzungen: [kette, ...(schritt.braucht ?? []).map((gegenstand): AusflugVoraussetzung => ({ art: 'gegenstand', gegenstand }))],
      wahl: ausklang.wahl,
    }, ...ausklang.szenen];
  });
}

/**
 * Alle Ausflugsszenen: die alltäglichen, die Schritte der Schatzsuchen, die, die ein Stück der Werkbank öffnet, die
 * Wegweiser und die Stationen der Abenteuer.
 */
export const AUSFLUG_SZENEN: readonly AusflugSzeneDef[] = [
  ...ALLTAGSSZENEN,
  ...SCHATZSUCHE_IDS.flatMap((id) => schatzsucheSzenen(SCHATZSUCHEN[id])),
  ...WERKBANK_SZENEN,
  ...WEGWEISER_SZENEN,
  ...ABENTEUER_IDS.flatMap((id) => abenteuerSzenen(abenteuerDef(id))),
];

/** Zu welchem Abenteuer eine Station gehört (Szenen-ID → Abenteuer). */
export const ABENTEUER_DER_SZENE: ReadonlyMap<string, AbenteuerId> = new Map(
  ABENTEUER_IDS.flatMap((id) => abenteuerDef(id).stationen.map((s) => [s.id, id] as const)),
);

/** Zu welcher Schatzsuche ein Schritt gehört (Szenen-ID → Schatzsuche); alltägliche Szenen fehlen. */
export const SCHATZSUCHE_DER_SZENE: ReadonlyMap<string, SchatzsucheId> = new Map(
  SCHATZSUCHE_IDS.flatMap((id) => SCHATZSUCHEN[id].schritte.map((s) => [s.id, id] as const)),
);

const SZENEN_NACH_ID: ReadonlyMap<string, AusflugSzeneDef> = new Map(AUSFLUG_SZENEN.map((x) => [x.id, x]));

/** Verweis auf eine Kette von Ausflugsszenen (Schatzsuche oder Abenteuer). */
export type SzenenKette =
  | { readonly art: 'schatzsuche'; readonly id: SchatzsucheId }
  | { readonly art: 'abenteuer'; readonly id: AbenteuerId };

/** Eine Kette von Ausflugsszenen mit ihrem ankündigenden Gerücht (für Abenteuerbuch und „Gerücht nachgehen“). */
export interface KettenInfo {
  readonly art: SzenenKette['art'];
  readonly id: SchatzsucheId | AbenteuerId;
  readonly name: string;
  readonly geruecht: GeruechtId;
  readonly szenen: readonly AusflugSzeneDef[];
}

/**
 * Die Ausflugsszenen einer Kette in ihrer Reihenfolge (eine Wahrheit für Abenteuerbuch und „Gerücht nachgehen“).
 * Kommt eine neue Kettenart hinzu, meldet sich der Compiler hier mit einem Typfehler.
 */
export function kettenSzenen(kette: SzenenKette): readonly AusflugSzeneDef[] {
  switch (kette.art) {
    case 'schatzsuche': return SCHATZSUCHEN[kette.id].schritte.map((s) => SZENEN_NACH_ID.get(s.id)!);
    case 'abenteuer': return abenteuerDef(kette.id).stationen.map((st) => SZENEN_NACH_ID.get(st.id)!);
    default: return kette satisfies never;
  }
}

/** Alle Ketten von Ausflugsszenen (Schatzsuchen und Abenteuer) mit Name, ankündigendem Gerücht und Szenen. */
export const SZENEN_KETTEN: readonly KettenInfo[] = [
  ...SCHATZSUCHE_IDS.map((id): KettenInfo => ({
    art: 'schatzsuche', id, name: SCHATZSUCHEN[id].name, geruecht: SCHATZSUCHEN[id].geruecht,
    szenen: kettenSzenen({ art: 'schatzsuche', id }),
  })),
  ...ABENTEUER_IDS.map((id): KettenInfo => ({
    art: 'abenteuer', id, name: abenteuerDef(id).name, geruecht: abenteuerDef(id).geruecht,
    szenen: kettenSzenen({ art: 'abenteuer', id }),
  })),
];
