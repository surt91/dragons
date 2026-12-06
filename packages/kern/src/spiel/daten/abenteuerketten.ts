/**
 * Abenteuer mit mehreren Stationen (ADR 0032): ein Eintrag in `ABENTEUER`, nach dem Muster der Schatzsuchen
 * (`schatzsuchen.ts`). Die Stationen sind gewöhnliche Ausflugsszenen; die Kette entsteht hier aus den Daten:
 *
 *   Gerücht → Station 1 → Station 2 → … → letzte Station abgeschlossen = Abenteuer abgeschlossen
 *
 * - Die erste Station verlangt das Gerücht des Abenteuers, jede weitere, dass die vorige abgeschlossen ist; dazu die
 *   Gegenstände in `braucht`. Jede Station kommt am Ziel vor allen anderen Szenen (`vorrang`).
 * - Eine Station mit `amSelbenTag` folgt ohne neuen Ausflugstag: Jede abschließende Wahl der Station davor nennt sie
 *   als Folgeszene. Eine Station ohne die Angabe beginnt einen neuen Ausflugstag (so trägt ein Abenteuer über mehrere
 *   Tage). Misslingt eine Probe, endet der Tag; beim nächsten Ausflug dorthin kommt dieselbe Station wieder.
 * - **Ungeordnete Stationen (C1):** Eine Station mit `nebenDerVorigen` bildet mit der vorigen eine Gruppe
 *   (`abenteuerAbschnitte`). Alle Stationen einer Gruppe verlangen dasselbe wie die erste (das Gerücht bzw. alle
 *   Stationen des Abschnitts davor) und stehen gleichzeitig offen; die Station nach der Gruppe verlangt alle der Gruppe.
 *   Folgt sie am selben Tag, nennt jede abschließende Wahl jeder Station der Gruppe sie als Folgeszene; sie kommt dann
 *   erst nach der letzten offenen Station der Gruppe (vorher ist sie nicht möglich, und der Tag endet wie sonst).
 * - **Nach einer Probe eine Schlussstation (C3):** Endet ein Abenteuer mit einer Probe, folgt eine kurze Station
 *   `amSelbenTag` ohne Probe; Fundstück, Beiname, Brief und Gerücht des Abschlusses vergibt sie, nicht die Probe.
 * - Wahlen können der Drache öffnen (`oeffnetDurch`), einen Beinamen vergeben (`beiname`) und ein besonderes Fundstück
 *   bringen, alles über die Felder der Ausflugsszenen.
 */
import type { Jahreszeit } from '../typen.ts';
import type { GegenstandId, GeruechtId } from './abenteuer.ts';
import { LOESBARE_BANNSTUECKE } from './trophaeenzimmer.ts';
import {
  type AusflugSzeneDef, type AusflugVoraussetzung, type AusflugWahlDef, type AusflugWahlen, type AusflugszielId, type SzenenTextFassung,
  bildeWahlenAb,
} from './ausfluege.ts';

/** Eine Station eines Abenteuers; ihre `id` ist die ID der Szene (gespeichert in `stand.ausfluege.erlebt`). */
export type AbenteuerStation = AbenteuerStationBasis & (
  | {
    /** Folgt am selben Tag auf die vorige Station; fehlt = beginnt einen neuen Ausflugstag. */
    readonly amSelbenTag?: true;
    readonly nebenDerVorigen?: undefined;
  }
  | {
    /**
     * Steht neben der vorigen Station (ungeordnete Gruppe, C1): verlangt dasselbe wie sie und beginnt immer einen
     * neuen Ausflugstag.
     */
    readonly nebenDerVorigen: true;
    readonly amSelbenTag?: undefined;
  }
);

interface AbenteuerStationBasis {
  readonly id: string;
  readonly ziel: AusflugszielId;
  readonly titel: string;
  readonly text: string;
  /** Andere Fassungen des Texts je Lage (C12, `AusflugSzeneDef.textJe`). */
  readonly textJe?: readonly SzenenTextFassung[];
  /** Gegenstände, ohne die die Station nicht vorkommt (das Abenteuerbuch nennt sie). */
  readonly braucht?: readonly GegenstandId[];
  /**
   * Weitere Stationen anderer Abenteuer, die abgeschlossen sein müssen (C4: Die Glocke holt man erst, nachdem Odila
   * erzählt hat). Gehört zur Kette: Das Buch nennt den Schritt erst, wenn sie erfüllt sind.
   */
  readonly nachStationen?: readonly string[];
  /** Jahreszeit, in der die Station nur stattfindet (E1, z. B. Winter für Feste auf Schnee und Eis). */
  readonly jahreszeit?: Jahreszeit;
  readonly passtZu?: AusflugSzeneDef['passtZu'];
  readonly wahl: AusflugWahlen;
}

export interface AbenteuerDef {
  readonly name: string;
  /** Seite im Abenteuerbuch. */
  readonly ziel: AusflugszielId;
  /** Das Gerücht, das das Abenteuer ankündigt; ohne es kommt die erste Station nicht vor. */
  readonly geruecht: GeruechtId;
  readonly stationen: readonly AbenteuerStation[];
}

/** Brief des Postmeisters nach der Drachenpost (beide Wahlen der Schlussstation). */
const BRIEF_DRACHENPOST = {
  absender: 'Postmeister Fritz, Wegscheid', betreff: 'Die erste Drachenpost',
  text: 'Alle drei Briefe sind angekommen, und die Antwort aus Salzhafen auch. Sie hat Ja gesagt – zum Tanz jedenfalls. Dreißig Jahre lang habe ich gesagt, ein Drache trägt die Post besser als jedes Maultier. Die Tasche gehört deinem Drachen.\n\nEilige Grüße aus Wegscheid\nPostmeister Fritz',
} as const;

/** Grauschwinge hat seine Ruhe gefunden (C12): der Sieg in der Gruft ist vorbei. */
const GRAUSCHWINGE_RUHT: AusflugVoraussetzung = { art: 'abgeschlossen', szene: 'gruft-ruhe' };
/** Grauschwinge wacht noch (C12). */
const GRAUSCHWINGE_WACHT: AusflugVoraussetzung = { art: 'nicht', voraussetzung: GRAUSCHWINGE_RUHT };
/** Alle lösbaren Bannstücke sind an der Werkbank gelöst (C12). */
const ALLE_BANNSTUECKE: AusflugVoraussetzung = { art: 'bannstuecke', mindestens: LOESBARE_BANNSTUECKE };
/** Noch nicht alle Bannstücke gelöst: Die Gruft warnt, Grauschwinge ist übermächtig (C12). */
const NICHT_ALLE_BANNSTUECKE: AusflugVoraussetzung = { art: 'nicht', voraussetzung: ALLE_BANNSTUECKE };

/** Odilas Brief am Morgen nach dem Epilog in der Halle des Wächters (alle abschließenden Wahlen, C12). */
const BRIEF_ODILA_ABSCHIED = {
  absender: 'Odila vom Bergsee',
  betreff: 'Über den Ruinen singen wieder die Vögel',
  text: 'Heute Morgen saß meine Dohle auf dem alten Glockenstuhl der Burg – und zum ersten Mal seit Menschengedenken sangen dort wieder Amseln.\n\nDu und dein Drache habt getan, was keine Waffe je vermocht hätte: Ihr habt Grauschwinge den Frieden wiedergegeben. Die Geschichte der Drachenreiter ist nun zu Ende erzählt. Hüte sie gut in deiner Halle.\n\nIn tiefer Dankbarkeit\nOdila vom Bergsee',
} as const;

/** Die Abenteuer (ADR 0032, vorläufig, abzunehmen). */
export const ABENTEUER = {
  wilddrachenhorn: {
    name: 'Das Horn des uralten Wilddrachen',
    ziel: 'wolkenkamm',
    geruecht: 'wilddrache',
    stationen: [
      {
        id: 'horn-wolkenwand',
        ziel: 'wolkenkamm',
        titel: 'Die Wolkenwand',
        text: 'Hinter dem Grat türmt sich eine steile Wand aus weißen Wolken. Eisiger Wind pfeift über den Kamm, und {name} legt die Ohren an.',
        passtZu: { wesen: ['mutig'], beschaeftigung: ['fliegen'] },
        wahl: [
          {
            text: 'Die Wolkenwand umfliegen',
            ergebnis: {
              text: 'Ihr schraubt euch seitlich an den Wolkenbänken vorbei. Hinter dem letzten Felszacken öffnet sich der Weg zur Scharte.',
              bindung: 1, erfahrung: { disziplin: 'rennen', wert: 0.5 }, erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Warten, bis sie aufreißt',
            ergebnis: {
              text: 'Ihr duckt euch hinter einen Felsen, bis der Wind die Wolken teilt. Kalt ist es, doch der Pass liegt frei vor euch.',
              bindung: 1.5, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Mitten hindurchfliegen',
            oeffnetDurch: { art: 'wesen', zug: 'mutig' },
            ergebnis: {
              text: '{name} stößt furchtlos in das weiße Toben hinein und bricht auf der anderen Seite ins helle Licht durch. Ein alter Name für solche Flieger fällt dir ein.',
              bindung: 2, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, beiname: 'sturmgaenger', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'horn-windscharte',
        ziel: 'wolkenkamm',
        titel: 'Die Windscharte',
        text: 'Zwischen zwei steilen Felswänden faucht der Sturm durch eine enge Scharte. Dahinter schimmert ein stiller, sonniger Kessel.',
        amSelbenTag: true,
        passtZu: { wesen: ['ehrgeizig', 'mutig'], beschaeftigung: ['fliegen'] },
        wahl: [
          {
            text: 'Durch die Windscharte fliegen',
            probe: { art: 'disziplin', kulisse: 'schlucht', schwierigkeit: 40 },
            ergebnis: {
              text: '{name} wirft sich in den Luftstrom und schießt sicher zwischen den Wänden hindurch bis zum stillen Kessel.',
              bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, erschoepfung: 0.04, schliesstAb: true,
            },
            misslungen: {
              text: 'Eine Fallböe drückt {name} gegen den Fels. {Er} dreht rechtzeitig ab, und ihr kehrt erschöpft auf den Kamm zurück. Ein andermal.',
              bindung: 0.5, erschoepfung: 0.04,
            },
          },
          {
            text: 'Vor der Scharte abdrehen',
            ergebnis: {
              text: 'Heute ist der Sturm zu scharf. {name} schlägt einen weiten Bogen heimwärts und merkt sich die Felsen genau.',
              bindung: 1, stimmung: 1,
            },
          },
          {
            text: 'Durch den Windspalt gleiten',
            oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 55 },
            ergebnis: {
              text: '{name} faltet die Schwingen halb ein und tänzelt mühelos durch den schmalsten Spalt über dem Wind. Auf der anderen Seite liegt der Kessel still.',
              bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'horn-kessel',
        ziel: 'wolkenkamm',
        titel: 'Der Kessel des Alten',
        text: 'Im windstillen Kessel ruht auf einer Steinplatte ein uralter Wilddrache mit grauen Schuppen und gewundenen Hörnern. Er öffnet ein goldenes Auge und mustert {name}.',
        passtZu: { wesen: ['gelassen', 'vorsichtig'] },
        wahl: [
          {
            text: 'Still am Rand landen',
            ergebnis: {
              text: 'Du bleibst mit {name} am Rand des Kessels stehen. Der Alte senkt langsam den Kopf und prüft euch schweigend.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Sich offen zeigen',
            ergebnis: {
              text: '{name} richtet den Hals auf und breitet die Flügel weit aus. Ein tiefes Brummen antwortet aus der Brust des Alten.',
              bindung: 1, erfahrung: { disziplin: 'schau', wert: 1 }, schliesstAb: true,
            },
          },
          {
            text: 'Sich neben ihn legen',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: '{name} legt sich ruhig auf den warmen Fels nicht weit von dem Alten. Lange atmen beide im selben Takt über den Wolken.',
              bindung: 2.5, stimmung: 2, beiname: 'wolkenruh', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'horn-pruefung',
        ziel: 'wolkenkamm',
        titel: 'Die Prüfung des Alten',
        text: 'Der Alte erhebt sich auf den Gipfelgrat, wo der Wind fegt. Vor ihm liegt ein kleiner Kreis aus glatten Kieseln im Fels.',
        amSelbenTag: true,
        passtZu: { wesen: ['neugierig', 'ehrgeizig'] },
        wahl: [
          {
            text: 'Sich im Wettflug messen',
            ergebnis: {
              text: 'Mit gewaltigen Schlägen kreist der Alte um den Gipfel. {name} fliegt eine enge Runde neben ihm her, bis beide wieder aufsetzen.',
              bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1.5 }, erschoepfung: 0.05, schliesstAb: true,
            },
          },
          {
            text: 'Dem Höhenwind standhalten',
            ergebnis: {
              text: '{name} stemmt die Krallen in den Fels und hält dem schneidenden Höhenwind stand, ohne einen Schritt zu weichen.',
              bindung: 2, erschoepfung: 0.05, schliesstAb: true,
            },
          },
          {
            text: 'Den Böen unbeirrt trotzen',
            oeffnetDurch: { art: 'wert', attribut: 'konstitution', ab: 42 },
            ergebnis: {
              text: 'Kalte Fallböen fegen über den Grat, doch {name} steht ungerührt wie ein Felsblock. Der Alte neigt anerkennend die Hörner.',
              bindung: 2.5, stimmung: 1, beiname: 'unbeirrt', schliesstAb: true,
            },
          },
          {
            text: 'Sein Steinspiel verstehen',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: '{name} schiebt mit der Schnauze einen grauen Kiesel genau in die Lücke des Rings. Der Alte stößt ein leises, helles Schnauben aus.',
              bindung: 2.5, stimmung: 2, beiname: 'raetselfreund', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'horn-geschenk',
        ziel: 'wolkenkamm',
        titel: 'Das Geschenk des Alten',
        text: 'Im späten Licht ruht der Alte wieder im Kessel. Ein altes Horn hat sich von seiner Stirn gelöst und liegt schwer auf dem flachen Fels vor euch.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Dem Alten danken',
            ergebnis: {
              text: 'Du verneigst dich tief, und {name} legt sanft die Schnauze neben das Horn, ehe ihr es aufhebt. Der Alte schließt die Augen.',
              bindung: 3, stimmung: 2, besonderesFundstueck: 'wilddrachenhorn', schliesstAb: true,
            },
          },
          {
            text: 'Den Proviant mit ihm teilen',
            voraussetzungen: [{ art: 'gegenstand', gegenstand: 'proviant' }],
            ergebnis: {
              text: 'Du legst Brot und Trockenfleisch auf den Stein. Der Alte schiebt dir einen bereiften Bronzesplitter hin, wie von einer Glocke, und blickt zu den fernen Burgruinen.',
              bindung: 5, stimmung: 2, besonderesFundstueck: 'wilddrachenhorn', geruecht: 'glocke', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // L4 Abenteuer A (ADR 0032; C4, Auftraggeber 2026-12-03): Beim ersten Besuch die Glocke sehen, den Fahlen sichten und
  // ohne sie fliehen; das Gießerzeichen führt zu Odila. Erst nach Odilas Rat (`odila-stube`) die Rückkehr, die die
  // Glocke als Bannstück birgt; der Brief zum alten Gewölbe folgt dem ersten Bannstück (`ausflug.ts`).
  stummeGlocke: {
    name: 'Die stumme Glocke',
    ziel: 'ruinen',
    geruecht: 'glocke',
    stationen: [
      {
        id: 'glocke-kapelle',
        ziel: 'ruinen',
        titel: 'Die Burgkapelle',
        text: 'Kein Vogel singt in den alten Mauern. Unter dem hölzernen Balken hängt die grüne Bronzeglocke ohne Klöppel, dick überzogen von Reif. Am Rand ist ein kleines Zeichen eingeprägt: eine Dohle über einer Welle.',
        passtZu: { wesen: ['vorsichtig', 'neugierig'] },
        wahl: [
          {
            text: 'Die Glocke vom Balken lösen',
            ergebnis: {
              text: 'Das Eisen sitzt fest, als wäre es mit dem Balken verwachsen. Je länger ihr zerrt, desto kälter wird es in der Kapelle, bis selbst {name} zurückweicht.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Die Inschrift am Rand prüfen',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: 'Neben der Dohle schimmern alte Zeichen der Drachenreiter: „Gegossen am Bergsee, zu wecken, wer wacht.“ {name} stupst die Glocke an. Sie bleibt stumm, und es wird eisig still.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'glocke-sichtung',
        ziel: 'ruinen',
        titel: 'Der Fahle auf der Mauer',
        text: 'Draußen im Burghof steht dünner Nebel über dem Kopfsteinpflaster. Oben auf der geborstenen Mauer ruht still ein bleicher Skelettdrache und sieht schweigend herab. {name} presst sich dicht an dich.',
        textJe: [
          {
            wenn: [GRAUSCHWINGE_RUHT],
            text: 'Draußen im Burghof steht dünner Nebel über dem Kopfsteinpflaster. Auf der geborstenen Mauer singen Amseln, doch um die Kapelle bleibt es kalt, als hielte die Glocke den Winter fest.',
          },
        ],
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'gelassen'] },
        wahl: [
          {
            text: 'Rasch zum Torbogen hinaus',
            ergebnis: {
              text: 'Ihr eilt hinaus bis an den Rand der Schlucht. Erst dort fällt dir das Zeichen am Glockenrand wieder ein: eine Dohle über einer Welle. So zeichnet die alte Glockengießerin vom Bergsee ihre Arbeit.',
              bindung: 1.5, erschoepfung: 0.03, geruecht: 'odila', schliesstAb: true,
            },
          },
          {
            text: 'Ruhig stehen bleiben',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            voraussetzungen: [GRAUSCHWINGE_WACHT],
            ergebnis: {
              text: '{name} senkt ruhig den Kopf. Für einen Atemzug wirkt der Fahle nicht drohend, sondern bloß unendlich müde. Auf dem Heimweg denkst du an die Dohle am Glockenrand, das Zeichen der Glockengießerin vom Bergsee.',
              bindung: 2.5, stimmung: 1, geruecht: 'odila', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'glocke-mittag',
        ziel: 'ruinen',
        titel: 'Die Glocke zur Mittagsstunde',
        text: 'Zur Mittagsstunde liegt der Burghof still. Oben auf der Mauer döst der Fahle, den Schädel auf die Klauen gelegt. In der Kapelle glänzt der Reif um die Glocke, so wie Odila es beschrieben hat.',
        textJe: [
          {
            wenn: [GRAUSCHWINGE_RUHT],
            text: 'Zur Mittagsstunde singen die Amseln im Burghof. Nur in der Kapelle glänzt noch der Reif um die Glocke, so wie Odila es beschrieben hat.',
          },
        ],
        nachStationen: ['odila-stube'],
        passtZu: { wesen: ['gelassen', 'vorsichtig'] },
        wahl: [
          {
            text: 'Reif mit warmem Atem lösen',
            ergebnis: {
              text: '{name} haucht das Eisen an, ruhig und gleichmäßig, wie Odila geraten hat. Tropfen für Tropfen gibt der Reif nach, und die Glocke sinkt schwer in deine Arme.',
              bindung: 2, schliesstAb: true,
            },
          },
          {
            text: 'Den Burghof im Blick behalten',
            oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
            ergebnis: {
              text: '{name} lässt die Mauer nicht aus den Augen, während du den Reif mit warmen Händen vom Eisen streichst. Schließlich gleitet die Glocke schwer vom Balken.',
              bindung: 2.5, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'glocke-schlucht',
        ziel: 'ruinen',
        titel: 'Durch die kalte Schlucht',
        text: 'Hinter dem Torbogen verengt sich der Weg zwischen bereiften Sandsteinwänden. Nebelschwaden ziehen durch die Schlucht, doch vorn schimmert schon das helle Licht der Wiesen.',
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'ehrgeizig'] },
        wahl: [
          {
            text: 'Mit der Glocke hindurcheilen',
            probe: { art: 'disziplin', kulisse: 'schlucht', schwierigkeit: 38 },
            ergebnis: {
              text: '{name} trägt die schwere Glocke sicher durch den Nebel und hinaus ins Sonnenlicht.',
              bindung: 2.5, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Der Nebel nimmt euch die Sicht. Ihr entkommt sicher, doch die Glocke bleibt am Torbogen liegen, bis ihr wiederkommt.',
              bindung: 0.5, erschoepfung: 0.04,
            },
          },
          {
            text: 'Den sicheren Randpfad nehmen',
            ergebnis: {
              text: 'Langsam, aber sicher führt {name} dich mit der Glocke aus dem Nebel hinaus.',
              bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Über die Felsbänder gleiten',
            oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 50 },
            ergebnis: {
              text: '{name} nutzt jeden Vorsprung mühelos und schwebt mit der Glocke ins Warme.',
              bindung: 3, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'glocke-heimweg',
        ziel: 'ruinen',
        titel: 'Die Glocke im Wiesenlicht',
        text: 'Hinter der Schlucht liegen die Wiesen in der Sonne. Der Reif ist von der Glocke gewichen, doch ohne Klöppel bleibt sie stumm. Das erste der sieben Bannstücke, hat Odila gesagt.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Die Glocke heimtragen',
            ergebnis: {
              text: '{name} trägt die Glocke samt einem losen Stück Glockenspeise aus dem Kronenring behutsam heim. An der Werkbank lässt sich daraus ein neuer Klöppel schmieden.',
              bindung: 2, besonderesFundstueck: 'bannstueckGlocke', gegenstand: 'glockenbronze', schliesstAb: true,
            },
          },
          {
            text: 'Die Glocke einmal anstoßen',
            ergebnis: {
              text: 'Kein Ton, nur ein feines Summen, und ein Stück Glockenspeise löst sich aus dem Rand. Ihr tragt beides heim; an der Werkbank wartet ein neuer Klöppel.',
              bindung: 2, stimmung: 1, besonderesFundstueck: 'bannstueckGlocke', gegenstand: 'glockenbronze', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // L4 Abenteuer B (ADR 0032, vorläufig, abzunehmen): Bannstück 2 im vereisten Leuchtturm.
  kaltesLicht: {
    name: 'Das kalte Licht',
    ziel: 'kueste',
    geruecht: 'laterne',
    stationen: [
      {
        id: 'laterne-klippe',
        ziel: 'kueste',
        titel: 'Der Leuchtturm auf der Klippe',
        text: 'Über dem stillen Meer ragt der alte Steinleuchtturm auf der Landzunge. Obwohl die Luft mild ist, hängen blasse Eiszapfen an seiner Galerie. {name} legt die Flügel an.',
        passtZu: { wesen: ['vorsichtig', 'mutig'] },
        wahl: [
          {
            text: 'Die Holztür öffnen und hinaufsteigen',
            ergebnis: {
              text: 'Die Treppe knarrt unter euren Schritten. Je höher ihr steigt, desto kühler wird die Luft im Turm.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Zuerst um den Turm spähen',
            oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
            ergebnis: {
              text: '{name} prüft die Klippe und die Fensterbögen. Niemand ist im Turm, nur die seltsame Kälte aus der obersten Kammer.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'laterne-turm',
        ziel: 'kueste',
        titel: 'Die vereiste Turmkammer',
        text: 'Durch hohe Bogenfenster fällt helles Tageslicht auf bereifte Steinstufen. Auf einem niedrigen Podest steht eine alte Messing-Sturmlaterne, ganz von feinem Eis überzogen.',
        amSelbenTag: true,
        passtZu: { wesen: ['neugierig', 'gelassen'] },
        wahl: [
          {
            text: 'Die Laterne hinauftragen',
            ergebnis: {
              text: 'Der Griff ist kalt wie Wintereisen. Du trägst die Laterne behutsam die schmale Wendeltreppe hinauf in die helle Laternenkammer, während {name} außen am Turm hinauffliegt.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Die Laterne vorsichtig anhauchen',
            ergebnis: {
              text: 'Du hältst die Laterne ans offene Bogenfenster, und ein kleiner warmer Hauch von {name} lässt erste Tropfen vom Glas perlen. Oben in der Galerie lässt sich das Eis lösen.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'laterne-licht',
        ziel: 'kueste',
        titel: 'Wärme über dem Meer',
        text: 'Oben in der hohen Glasgalerie weht salzige Seeluft herein. Auf dem Messingständer steht die Laterne – mit einem gezielten Funken oder an der Werkbank lässt sich ihr Licht wandeln.',
        amSelbenTag: true,
        passtZu: { wesen: ['ehrgeizig', 'mutig'] },
        wahl: [
          {
            text: 'Die Laterne mitnehmen',
            ergebnis: {
              text: 'Du packst die Laterne sorgsam ein und steigst den Turm hinab zu {name}. An der Werkbank kann {er} sie in Ruhe mit warmem Odem entzünden.',
              bindung: 2, schliesstAb: true,
            },
          },
          {
            text: 'Mit einem Funken wärmen',
            probe: { art: 'disziplin', kulisse: 'ranken', schwierigkeit: 36 },
            ergebnis: {
              text: 'Durch die offene Galerietür setzt {name} einen feinen Funken an den Docht. Ein erster warmer Schimmer flackert auf – an der Werkbank vollendet ihr das Werk.',
              bindung: 3, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Der Funke streift nur das kalte Glas und erlischt. Ihr kehrt heim und versucht es ein andermal erneut.',
              bindung: 0.5, erschoepfung: 0.03,
            },
          },
          {
            text: 'Den Frost mit Odem tauen',
            oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 35 },
            ergebnis: {
              text: 'Von der offenen Brüstung draußen lässt ein ruhiger, warmer Atemzug von {name} den Frost perlen. An der Werkbank gebt ihr der Laterne endgültig ihr warmes Licht zurück.',
              bindung: 3, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'laterne-heimweg',
        ziel: 'kueste',
        titel: 'Die Laterne im Arm',
        text: 'Am Fuß des Turms wartet {name}. Der erste Frost taut in der milden Seeluft von der Sturmlaterne, doch ihre Messingkappe bleibt kühl wie ein Wintermorgen. Unten rauscht das Meer.',
        amSelbenTag: true,
        passtZu: { wesen: ['vorsichtig', 'gelassen'] },
        wahl: [
          {
            text: 'Die Laterne sicher einschlagen',
            ergebnis: {
              text: 'Du wickelst die Laterne samt ihrer losen Messingkappe in deine Jacke. {name} trägt sie auf dem Heimweg so vorsichtig, als wäre sie ein Ei.',
              bindung: 2, besonderesFundstueck: 'bannstueckLaterne', gegenstand: 'laternenkappe', schliesstAb: true,
            },
          },
          {
            text: 'Noch aufs Meer hinausschauen',
            ergebnis: {
              text: 'Ihr setzt euch auf die Klippe, die Laterne mit ihrer vereisten Messingkappe zwischen euch. Draußen zieht ein Fischerboot heim, und {name} wärmt das Messing.',
              bindung: 2, stimmung: 1, besonderesFundstueck: 'bannstueckLaterne', gegenstand: 'laternenkappe', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // L4 Abenteuer C (ADR 0032, vorläufig, abzunehmen): Odila vom Bergsee erklärt die Bannstücke.
  odilasEinsiedelei: {
    name: 'Odilas Einsiedelei',
    ziel: 'bergsee',
    geruecht: 'odila',
    stationen: [
      {
        id: 'odila-pfad',
        ziel: 'bergsee',
        titel: 'Der Pfad zur Einsiedelei',
        text: 'Am sonnigen Ufer des Bergsees windet sich der schmale Pfad hinauf zur Steinhütte. Auf einem niedrigen Steinmännchen sitzt eine schwarze Dohle und blickt {name} wachsam entgegen.',
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Der Dohle zum Haus folgen',
            ergebnis: {
              text: 'Die Dohle hüpft voran, bis Odila die Tür öffnet. Schon an der Schwelle warnt sie vor der Gruft unter den Ruinen: Niemand suche den Fahlen, ehe seine Bannstücke gelöst sind.',
              bindung: 1.5, geruecht: 'gruft', schliesstAb: true,
            },
          },
          {
            text: 'Der Dohle etwas zuraunen',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: '{name} brummt leise, und die Dohle flattert zutraulich voran. Odila empfängt euch lächelnd an der Schwelle und flüstert schon von der Gruft des Fahlen unter den Ruinen.',
              bindung: 2, stimmung: 1, geruecht: 'gruft', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'odila-stube',
        ziel: 'bergsee',
        titel: 'Odilas Steinstube',
        text: 'In der schlichten Stube liegen alte Pergamentrollen, Glockenguss-Skizzen und ein geschliffener Bergkristall. Odila erzählt leise von Grauschwinge, dem fahlen Wächter, und seinen sieben Bannstücken. Das erste ist die stumme Glocke der Burgkapelle. „Der Reif hält sie, solange er wacht“, sagt sie. „Geht zur Mittagsstunde, wenn er döst, und löst ihn mit warmem Atem.“',
        textJe: [
          {
            wenn: [GRAUSCHWINGE_RUHT],
            text: 'In der schlichten Stube liegen alte Pergamentrollen, Glockenguss-Skizzen und ein geschliffener Bergkristall. Odila nickt dankbar: „Ihr habt Grauschwinge schon zur Ruhe gebracht. Doch der Reif auf der stummen Glocke der Burgkapelle weicht erst vor warmem Atem – geht zur Mittagsstunde dorthin.“',
          },
        ],
        amSelbenTag: true,
        passtZu: { wesen: ['neugierig', 'gelassen'] },
        wahl: [
          {
            text: 'Nach dem Fahlen fragen',
            ergebnis: {
              text: '„Er ist kein Feind“, sagt Odila, „nur ein Wächter im alten Gewölbe der Drachenwarte. Jedes gelöste Bannstück bringt ihn zur Ruhe – auf den Nebelinseln liegt noch eine Windharfe.“',
              bindung: 2, stimmung: 1, fundstueck: 'chronikAbschrift', geruecht: 'windharfe', schliesstAb: true,
            },
          },
          {
            text: 'Die Glockenguss-Skizzen studieren',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: 'Durch das offene Fenster streckt {name} neugierig die Schnauze zu den Zeichnungen auf dem Tisch. Odila schmunzelt, nickt anerkennend und gibt dir eine Skizze mit – und den Hinweis auf eine Windharfe im Steinkreis der Nebelinseln.',
              bindung: 2.5, stimmung: 2, fundstueck: 'bannstueckZeichnung', geruecht: 'windharfe', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // L4 Abenteuer D (ADR 0032, vorläufig, abzunehmen): Kampfprobe gegen den wilden Wyvern und Bannstück 3.
  waechterSteinkreis: {
    name: 'Der Wächter am Steinkreis',
    ziel: 'nebelinseln',
    geruecht: 'windharfe',
    stationen: [
      {
        id: 'steinkreis-nebel',
        ziel: 'nebelinseln',
        titel: 'Nebel um die Menhire',
        text: 'Aus dem blassen Morgennebel der Insel ragen die hohen, bemoosten Steine des Kreises. Dazwischen klirren leise Saiten – und auf einem Felsen regt sich ein mächtiger Flügel.',
        passtZu: { wesen: ['vorsichtig', 'mutig'] },
        wahl: [
          {
            text: 'Leise in den Kreis treten',
            ergebnis: {
              text: 'Ihr schreitet zwischen den beiden größten Menhiren hindurch. Auf dem Moosfelsen rechts hebt ein wilder, grauer Wyvern den Kopf.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Am Rand erst spähen',
            oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
            ergebnis: {
              text: '{name} mustert jeden Schatten zwischen den Steinen und entdeckt den wilden Wyvern auf dem rechten Felsen, ehe er euch bemerkt.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'steinkreis-waechter',
        ziel: 'nebelinseln',
        titel: 'Der wilde Wyvern',
        text: 'Auf dem bemoosten Felsblock breitet ein wilder Wyvern warnend die Schwingen aus. Er bewacht den Steinkreis wie sein eigenes Revier, und {name} spannt die Muskeln.',
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'ehrgeizig'] },
        wahl: [
          {
            text: 'Den wilden Wyvern herausfordern',
            probe: { art: 'disziplin', kulisse: 'steinkreis', schwierigkeit: 42 },
            ergebnis: {
              text: '{name} besteht im ehrlichen Kräftemessen. Der wilde Wyvern senkt anerkennend den Kopf, stößt sich vom Felsen ab und verschwindet im Nebel.',
              bindung: 3, erfahrung: { disziplin: 'kampf', wert: 1.5 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Der wilde Wyvern drängt {name} mit scharfen Finten zurück. Ihr weicht aus dem Kreis zurück und kehrt ein andermal wieder.',
              bindung: 0.5, erschoepfung: 0.05,
            },
          },
          {
            text: 'Vor dem Wächter ruhig verharren',
            ergebnis: {
              text: '{name} weicht keinen Schritt, greift aber auch nicht an. Nach langem, stillem Blickwechsel schwingt sich der wilde Wyvern in den Nebel davon.',
              bindung: 2, erschoepfung: 0.03, schliesstAb: true,
            },
          },
          {
            text: 'Ihm entschlossen entgegengehen',
            oeffnetDurch: { art: 'wesen', zug: 'mutig' },
            ergebnis: {
              text: '{name} tritt furchtlos vor und breitet die Schwingen weit aus. Der wilde Wyvern zögert kurz, neigt den Kopf und fliegt über das Meer davon.',
              bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'kampf', wert: 1 }, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'steinkreis-harfe',
        ziel: 'nebelinseln',
        titel: 'Die Windharfe im Kreis',
        text: 'Der Nebel lichtet sich über den stillen Steinen. Genau zwischen zwei hohen Menhiren steht eine alte Windharfe aus Treibholz und Messing, deren Saiten fein bereift sind.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Die Windharfe behutsam bergen',
            ergebnis: {
              text: 'Du hebst die Windharfe vorsichtig aus dem Kreis. Im Kästchen am Fuß liegen noch unversehrte Messing-Harfensaiten – und ein eingeritzter Verweis auf einen Reiterhandschuh in einer Eisspalte am Bergsee.',
              bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckWindharfe', gegenstand: 'harfensaiten', geruecht: 'handschuh', schliesstAb: true,
            },
          },
          {
            text: 'Den letzten Ton abwarten',
            ergebnis: {
              text: 'Ein stiller Windstoß lässt die Saiten noch einmal klar aufklingen. Dann nimmst du die Windharfe samt dem Bündel Messingsaiten mit – am Rahmen nennt eine Kerbe den Bergsee und den Handschuh des letzten Reiters.',
              bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckWindharfe', gegenstand: 'harfensaiten', geruecht: 'handschuh', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // L5 Paket 1 (Abenteuer-Katalog: zu Fuß erreichbar):
  burgbrunnen: {
    name: 'Das Gespenst im Burgbrunnen',
    ziel: 'ruinen',
    geruecht: 'burgbrunnen',
    stationen: [
      {
        id: 'brunnen-stimmen',
        ziel: 'ruinen',
        titel: 'Stimmen aus dem Brunnen',
        text: 'Der Brunnen im Burghof ist tiefer, als das Abendlicht reicht. Aus dem Schacht steigt ein langes, heiseres Jammern. {name} stellt die Nackenschuppen auf.',
        passtZu: { wesen: ['mutig', 'vorsichtig'] },
        wahl: [
          {
            text: 'Hinunterrufen',
            ergebnis: {
              text: 'Dein Ruf hallt zurück, dann kreischt es dreistimmig. Zwei gelbe Augen steigen auf: Ein Uhu landet auf dem Rand und mustert {name}.',
              bindung: 1.5, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Lieber gehen',
            ergebnis: {
              text: 'Ihr geht, bevor es ganz dunkel ist. {name} dreht sich dreimal um, während das Jammern euch bis zum Tor folgt.',
              bindung: 0.5, stimmung: 1,
            },
          },
          {
            text: 'Die Laterne hinablassen',
            voraussetzungen: [{ art: 'gegenstand', gegenstand: 'laterne' }, { art: 'gegenstand', gegenstand: 'seil' }],
            ergebnis: {
              text: 'Im Lichtkegel zeigt sich ein Nestloch in der Mauer mit zwei empörten Uhuküken – tiefer auf einem Sims sitzt ein drittes und schreit.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: '{name} hineinsehen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'mutig' },
            ergebnis: {
              text: '{name} schiebt den Kopf bis zu den Schultern in den Schacht. Nach lautem Gezeter fährt {er} zurück – auf der Nase klebt eine Feder.',
              bindung: 2, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'brunnen-schreihals',
        ziel: 'ruinen',
        titel: 'Der Schreihals',
        text: 'Tiefer im Schacht sitzt ein kleines Uhuküken auf einem Sims und sträubt seine Daunen. Oben auf dem Brunnenrand wacht ein alter Uhu.',
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'gelassen'] },
        wahl: [
          {
            text: 'Den Brunneneimer hinablassen',
            ergebnis: {
              text: 'Ihr kurbelt den Eimer hinab und lockt das Junge hinein. Oben flattert es ins Nestloch zurück. Die Ziegenhirtin glaubt kein Wort, schenkt aber Ziegenkäse.',
              bindung: 2, stimmung: 2, fundstueck: 'uhufeder', schliesstAb: true,
            },
          },
          {
            text: 'Selbst hinabsteigen',
            voraussetzungen: [{ art: 'gegenstand', gegenstand: 'seil' }],
            ergebnis: {
              text: 'Am Seil steigst du kurz auf den Sims und setzt das Küken behutsam ins Nestloch zurück. Der Uhu schnappt leise mit dem Schnabel.',
              bindung: 2.5, stimmung: 1, fundstueck: 'uhufeder', schliesstAb: true,
            },
          },
          {
            text: '{name} hinabklettern lassen',
            oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 55 },
            ergebnis: {
              text: '{name} klettert geschmeidig an den Steinen hinab, hebt das Küken sacht am Nacken ins Nest zurück und springt federnd wieder heraus.',
              bindung: 3, stimmung: 2, fundstueck: 'uhufeder', beiname: 'geisterschreck', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  erlenbruch: {
    name: 'Irrlichter im Erlenbruch',
    ziel: 'wald',
    geruecht: 'erlenbruch',
    stationen: [
      {
        id: 'bruch-rand',
        ziel: 'wald',
        titel: 'Am Rand des Bruchs',
        text: 'Nebel liegt zwischen den schwarzen Erlen. Über dem dunklen Wasser schweben blasse Lichtpunkte und wiegen sich lautlos im Abendwind.',
        braucht: ['laterne'],
        passtZu: { wesen: ['vorsichtig', 'gelassen'] },
        wahl: [
          {
            text: 'Den Lichtern nachgehen',
            ergebnis: {
              text: 'Ihr stapft über nasses Moos tiefer in den Bruch. Die Stiefel werden schwer, doch die Lichter führen sicher weiter hinein.',
              bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Am Rand bleiben',
            ergebnis: {
              text: 'Ihr wartet am trockenen Ufer und beobachtet den stillen Tanz über dem Wasser. Ein andermal wagt ihr euch hinein.',
              bindung: 0.5, stimmung: 1,
            },
          },
          {
            text: '{name} prüfen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
            ergebnis: {
              text: '{name} prüft jeden Schritt mit der Vorderpranke und findet unter dem Moos einen alten Knüppeldamm. Trockenen Fußes kommt ihr voran.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'bruch-mitte',
        ziel: 'wald',
        titel: 'Mitten im Bruch',
        text: 'Die Lichter stehen jetzt rings um euch. Die Laterne flackert ohne Wind. Irgendwo zwischen den Erlen weint ein Kind. {name} hebt den Kopf.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'vorsichtig'] },
        wahl: [
          {
            text: 'Auf das Weinen zugehen',
            ergebnis: {
              text: 'Auf einem trockenen Buckel sitzt Till, der Enkel der Pilzsammlerin, mit vollem Korb. Sicher geleitet ihr ihn aus dem Moor nach Hause.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Die Laterne löschen',
            ergebnis: {
              text: 'Im Dunkeln siehst du es klar: Die Lichter stehen dort, wo der Boden trägt – geradewegs bis zu Till, dem Enkel der Pilzsammlerin, auf seinem Buckel.',
              bindung: 2.5, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: '{name} still stehen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: 'Ein Licht setzt sich auf das Horn von {name}, bald sind es zwanzig. Ruhig geht {er} voran, bis der Enkel der Pilzsammlerin lacht: „Ich bin Till!“',
              bindung: 3, stimmung: 2, beiname: 'moorlicht', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'bruch-karren',
        ziel: 'wald',
        titel: 'Großvaters Karren',
        text: 'Am hellen Morgen führt Till euch zu einer gestürzten Erle. Aus dem Torf ragen Rad und Messingschild von Großvaters altem Glashändlerkarren.',
        braucht: ['seil'],
        passtZu: { wesen: ['gelassen', 'mutig'] },
        wahl: [
          {
            text: 'Den Karren herausziehen',
            ergebnis: {
              text: 'Gemeinsam zieht ihr den Karren frei. Keine einzige Scheibe ist gesprungen; die Pilzsammlerin schenkt euch ein funkelndes Prisma.',
              bindung: 2, stimmung: 2, fundstueck: 'glasprisma', erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Nur das Schild abnehmen',
            ergebnis: {
              text: 'Ihr löst das Messingschild für die Pilzsammlerin und lasst den schweren Karren im Torf. Zum Dank gibt sie euch getrocknete Pilze.',
              bindung: 1.5, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: '{name} allein ziehen lassen',
            oeffnetDurch: { art: 'wert', attribut: 'masse', ab: 55 },
            ergebnis: {
              text: '{name} stemmt sich ins Seil und hebt den ganzen Karren mit einem ruhigen Ruck aus dem Torf. Till staunt mit offenem Mund.',
              bindung: 2.5, stimmung: 2, fundstueck: 'glasprisma', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  drachenpost: {
    name: 'Die Drachenpost',
    ziel: 'wald',
    geruecht: 'drachenpost',
    stationen: [
      {
        id: 'post-forsthaus',
        ziel: 'wald',
        titel: 'Der Hund vom Forsthaus',
        text: 'Das Forsthaus liegt hinter einem Lattenzaun. Am Tor hängt ein Schild mit gemaltem Hund; darunter steht der echte und bellt. {name} trägt die Posttasche.',
        passtZu: { wesen: ['gelassen', 'mutig'] },
        wahl: [
          {
            text: 'Den Brief selbst hineintragen',
            ergebnis: {
              text: 'Du kommst bis zur Tür, der Hund bis zu deinem Hosenbein. Der Förster nimmt den Brief und schneidet euch zum Trost dicken Schinken ab.',
              bindung: 1.5, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: '{name} vorangehen lassen',
            ergebnis: {
              text: '{name} schiebt das Tor mit der Schnauze auf. Der Hund verstummt und bellt unter der Bank weiter. Der Förster krault {name} den Hals.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: '{name} ans Tor legen',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: '{name} legt sich vor das Tor und gähnt. Der Hund bellt, bis ihm die Luft ausgeht, und legt sich daneben. Der Förster lacht Tränen.',
              bindung: 2.5, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'post-sennhuette',
        ziel: 'bergsee',
        titel: 'Der Steig zur Sennhütte',
        text: 'Hoch über dem Bergsee klebt die Sennhütte am grünen Hang. Der Steig windet sich in engen Kehren bergauf, während Kühe gemütlich den Weg kreuzen.',
        nebenDerVorigen: true,
        passtZu: { wesen: ['ehrgeizig', 'gelassen'] },
        wahl: [
          {
            text: 'Zu Fuß hinaufsteigen',
            ergebnis: {
              text: 'Oben seid ihr außer Atem, doch die Sennerin strahlt über den Brief und packt euch mehr Bergkäse ein, als ihr tragen könnt.',
              bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Am See rasten',
            ergebnis: {
              text: 'Heute ist der Hang zu steil. Ihr rastet am kühlen Wasser und hebt euch den Brief der Sennerin für das nächste Mal auf.',
              bindung: 0.5, stimmung: 1,
            },
          },
          {
            text: '{name} allein hinaufschicken',
            oeffnetDurch: { art: 'wert', attribut: 'ausdauer', ab: 55 },
            ergebnis: {
              text: '{name} steigt leichtfüßig hinauf, gibt den Brief ab und kommt mit einem Laib Bergkäse in der Tasche wieder herunter.',
              bindung: 2.5, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'post-hafen',
        ziel: 'kueste',
        titel: 'Die Kapitänin legt ab',
        text: 'Im Hafen von Salzhafen löst Kapitänin Wiebke Strand eben die Leinen ihres Kutters. Ihr Brief ist von Postmeister Fritz selbst und liegt noch in der Tasche.',
        nebenDerVorigen: true,
        passtZu: { wesen: ['ehrgeizig', 'mutig'], beschaeftigung: ['fliegen'] },
        wahl: [
          {
            text: 'Vom Steg aus rufen',
            ergebnis: {
              text: 'Die Kapitänin wendet noch einmal an den Steg, liest den Brief und kritzelt gleich eine Antwort für Fritz auf die Rückseite.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Dem Kutter nachfliegen',
            probe: { art: 'disziplin', kulisse: 'brandung', schwierigkeit: 40 },
            ergebnis: {
              text: '{name} schießt über die Brandung und landet punktgenau auf dem Vorschiff! Wiebke lacht, liest den Brief und steckt {name} eine Antwort für Fritz zu.',
              bindung: 2.5, stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Eine steife Böe drückt {name} zurück ans Ufer. Der Kutter läuft aus – doch beim nächsten Mal passt ihr ihn ab.',
              bindung: 0.5, erschoepfung: 0.04,
            },
          },
          {
            text: 'Im Sturmflug einholen',
            oeffnetDurch: { art: 'wert', attribut: 'geschwindigkeit', ab: 55 },
            ergebnis: {
              text: 'Mühelos überholt {name} die Möwen und senkt sich sanft vor das Ruder der Kapitänin. Lachend nimmt sie den Brief und gibt eine Antwort für Fritz mit.',
              bindung: 3, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'post-poststube',
        ziel: 'wald',
        titel: 'Die leere Posttasche',
        text: 'Am Abend ist die Posttasche leer bis auf Wiebkes Antwort. In Wegscheid wartet Postmeister Fritz und will alles hören: vom Hund, vom Steig und von der Kapitänin.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'ehrgeizig'] },
        wahl: [
          {
            text: 'Fritz alles erzählen',
            ergebnis: {
              text: 'Fritz liest Wiebkes Antwort zweimal und wird rot bis unter die Mütze. Nebenbei erzählt er vom Netzdieb in Salzhafen: jede Nacht ein Netz samt Glasschwimmern weg. Die Tasche hängt er {name} um.',
              bindung: 2, stimmung: 2, besonderesFundstueck: 'posttasche', geruecht: 'netzdieb', brief: BRIEF_DRACHENPOST,
              schliesstAb: true,
            },
          },
          {
            text: 'Mit der Antwort vorausfliegen',
            oeffnetDurch: { art: 'wert', attribut: 'geschwindigkeit', ab: 55 },
            ergebnis: {
              text: '{name} landet mit Wiebkes Antwort vor der Poststube, ehe Fritz die Tür aufhat. „Ein Eilbote!“, ruft er. Dann schimpft er über den Netzdieb: jede Nacht ein Netz samt Glasschwimmern weg.',
              bindung: 2.5, stimmung: 2, besonderesFundstueck: 'posttasche', beiname: 'eilbote', geruecht: 'netzdieb', brief: BRIEF_DRACHENPOST,
              schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  netzdieb: {
    name: 'Der Netzdieb von Salzhafen',
    ziel: 'kueste',
    geruecht: 'netzdieb',
    stationen: [
      {
        id: 'netzdieb-steg',
        ziel: 'kueste',
        titel: 'Nachtwache am Steg',
        text: 'Der Mond glitzert auf dem Wasser am Steg von Salzhafen. Reusen, Netze und ein Bündel grüner Glasschwimmer hängen am Geländer. Plötzlich kräuselt sich die Oberfläche.',
        passtZu: { wesen: ['neugierig', 'vorsichtig'], beschaeftigung: ['schwimmen'] },
        wahl: [
          {
            text: 'Einen Glasschwimmer auslegen',
            ergebnis: {
              text: 'Du löst eine der grünen Glaskugeln vom Geländer und rollst sie an den Rand. Sofort schießt ein Schatten durchs Wasser und zieht das nächste Netz mit sich hinaus.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Im Boot warten',
            ergebnis: {
              text: 'Unter dem Steg hört ihr leises Plätschern und ein vergnügtes Pfeifen. Ein Netz rutscht lautlos ins Wasser und treibt davon.',
              bindung: 1.5, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Heimgehen, es wird kalt',
            ergebnis: {
              text: 'Die Nachtluft beißt. Ihr kehrt um – der Dieb wird auch in der nächsten Nacht wiederkommen.',
              bindung: 0.5, stimmung: 1,
            },
          },
          {
            text: '{name} ins Wasser lassen',
            oeffnetDurch: { art: 'beschaeftigung', beschaeftigung: 'schwimmen' },
            ergebnis: {
              text: '{name} gleitet lautlos ins kühle Meer und sieht gerade noch, wie der pfeifende Schatten samt Netz Richtung Klippen abtaucht.',
              bindung: 2, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'netzdieb-brandung',
        ziel: 'kueste',
        titel: 'Über die Brandung',
        text: 'Im Morgengrauen zieht eine nasse Schleifspur über den Sand in die schäumende Brandung. Draußen tanzen grüne Glaskugeln auf eine Klippe zu.',
        amSelbenTag: true,
        passtZu: { wesen: ['neugierig', 'ehrgeizig'] },
        wahl: [
          {
            text: 'Der Schleifspur folgen',
            ergebnis: {
              text: 'Ihr watet am Klippenfuß entlang und entdeckt hinter einer Felsnase den schmalen Eingang einer Gezeitengrotte.',
              bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Über die Brandung nachsetzen',
            probe: { art: 'disziplin', kulisse: 'brandung', schwierigkeit: 38 },
            ergebnis: {
              text: '{name} streicht dicht über die Wellenkämme und sieht genau, in welche Grotte der kleine Dieb mit dem Netz abtaucht.',
              bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Die Gischt nimmt euch die Sicht, und der Schatten verschwindet zwischen den Klippen. Beim nächsten Mal seid ihr schneller.',
              bindung: 0.5, erschoepfung: 0.04,
            },
          },
        ],
      },
      {
        id: 'netzdieb-klippe',
        ziel: 'kueste',
        titel: 'Vor der Gezeitengrotte',
        text: 'Die Flut steigt und verschließt den Eingang der Grotte. Von drinnen pfeift es vergnügt, und eine grüne Glaskugel treibt heraus. Hinein kommt man nur bei Ebbe und mit Licht.',
        amSelbenTag: true,
        passtZu: { wesen: ['vorsichtig', 'neugierig'] },
        wahl: [
          {
            text: 'Den Fischern Bescheid geben',
            ergebnis: {
              text: 'Die Fischerin hört mit offenem Mund zu. „Eine Grotte? Dann nimm eine Laterne mit. Bei Ebbe steht sie offen.“',
              bindung: 1.5, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Die Stelle markieren',
            ergebnis: {
              text: '{name} schichtet drei flache Steine auf den Fels über dem Eingang. Bei Ebbe findet ihr die Grotte sicher wieder.',
              bindung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'netzdieb-grotte',
        ziel: 'kueste',
        titel: 'Die Gezeitengrotte',
        text: 'Bei Ebbe steht die Grotte offen. Im Laternenlicht hängen die gestohlenen Netze voller grüner Glasschwimmer an der Decke. Im Becken spielt ein junger Seedrache mit einer Kugel – es ging ihm nie um die Netze.',
        braucht: ['laterne'],
        passtZu: { wesen: ['neugierig', 'gelassen'] },
        wahl: [
          {
            text: 'Die Netze abnehmen',
            ergebnis: {
              text: 'Du knotest die Netze vorsichtig von den Glasschwimmern los und lässt ihm die Kugeln. Die Fischer zahlen Finderlohn, doch der Kleine faucht euch traurig hinterher.',
              gold: 20, bindung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Einen Tausch anbieten',
            ergebnis: {
              text: 'Für deine blanke Gürtelschnalle schiebt der Kleine drei Netze herüber. Von nun an hängen die Fischer ihm jede Woche eine alte Kugel an den Steg.',
              bindung: 2.5, stimmung: 2, fundstueck: 'glaskugel', schliesstAb: true,
            },
          },
          {
            text: '{name} spielen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: '{name} stupst eine Kugel ins Becken, der Kleine stupst zurück. Zum Abschied schenkt er {name} eine grüne Kugel; am Morgen hängen alle Netze ordentlich am Steg.',
              bindung: 3, stimmung: 2, fundstueck: 'glaskugel', beiname: 'gezeitenfreund', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // L5 Pakete 2 & 3 (Abenteuer-Katalog: im Flug, Werkbank & Winter-Feste):
  gefallenerStern: {
    name: 'Der gefallene Stern',
    ziel: 'wolkenkamm',
    geruecht: 'gefallenerStern',
    stationen: [
      {
        id: 'stern-nacht',
        ziel: 'wolkenkamm',
        titel: 'Die Nacht der Sternschnuppen',
        text: 'Hoch über dem Wolkenmeer ziehen feine Lichtspuren über den klaren Himmel. Plötzlich reißt ein helles Leuchten die Nacht auf und stürzt hinter den nächsten Grat.',
        braucht: ['proviant'],
        passtZu: { eigenheiten: ['sternengucker'], wesen: ['neugierig'] },
        wahl: [
          {
            text: 'Die Richtung merken',
            ergebnis: {
              text: 'Du peilst die Scharte am Horizont an und zeichnest eine Skizze ins Buch. Morgen findet ihr das Firnfeld wieder.',
              bindung: 1.5, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Sich etwas wünschen',
            ergebnis: {
              text: 'Ihr schaut still dem verglühenden Schweif nach. {name} schnaubt leise in die klare Nachtluft und merkt sich den Grat.',
              bindung: 2, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: '{name} die Stelle zeigen',
            oeffnetDurch: { art: 'eigenheit', eigenheit: 'sternengucker' },
            ergebnis: {
              text: '{name} folgt der Bahn mit unverwandtem Blick und deutet genau auf den Grat, hinter dem der Stern niederging.',
              bindung: 2.5, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'stern-schneise',
        ziel: 'wolkenkamm',
        titel: 'Die Schneise im Firn',
        text: 'Quer über das sonnige Schneefeld zieht sich eine schwarze Furche, lang wie die Dorfstraße. An ihrem Ende dampft ein Loch; es riecht nach Schmiede.',
        passtZu: { wesen: ['mutig', 'ehrgeizig'] },
        wahl: [
          {
            text: 'Am Rand landen',
            ergebnis: {
              text: 'Ihr landet auf festem Firn und stapft die glasige Furche entlang bis zum Krater. {name} rutscht zweimal aus und tut, als sei es Absicht.',
              bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Über dem Feld kreisen',
            ergebnis: {
              text: 'Ihr zieht weite Kreise über dem dampfenden Loch und kehrt für heute um. Der Stein läuft nicht weg.',
              bindung: 0.5, stimmung: 1,
            },
          },
          {
            text: 'Im Tiefflug folgen',
            oeffnetDurch: { art: 'wesen', zug: 'mutig' },
            ergebnis: {
              text: '{name} legt die Flügel an, jagt dicht über die schwarze Furche hinweg und zieht direkt am Kraterrand punktgenau hoch!',
              bindung: 2.5, stimmung: 2, beiname: 'sternjaeger', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'stern-krater',
        ziel: 'wolkenkamm',
        titel: 'Der Krater',
        text: 'Im klaren Eis des Kraters liegt ein faustgroßer schwarzer Stein. Als du dein Messer näherst, springt die Klinge mit einem Klacken an das Metall.',
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'neugierig'] },
        wahl: [
          {
            text: 'Das Eis aufhacken',
            ergebnis: {
              text: 'Bis zur Dämmerung hackt ihr den schweren Sternenstein und einen magnetischen Splitter aus dem Eis.',
              bindung: 1.5, erschoepfung: 0.06, schliesstAb: true,
            },
          },
          {
            text: 'Den Firn schmelzen',
            probe: { art: 'disziplin', kulisse: 'firn', schwierigkeit: 40 },
            ergebnis: {
              text: 'Gezielt schmilzt {name} das Eis rund um den Krater, bis der Sternenstein samt Splitter dampfend freiliegt.',
              bindung: 2.5, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Das Eis ist dicker als gedacht, und der Dampf hüllt euch ein. Beim nächsten Mal klappt es besser.',
              bindung: 0.5, erschoepfung: 0.04,
            },
          },
          {
            text: 'Das Eis weghauchen',
            oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 40 },
            ergebnis: {
              text: 'Ein einziger warmer Atemstoß von {name} lässt das klare Eis wie Tau zerfließen. Sternenstein und Splitter liegen frei.',
              bindung: 3, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'stern-abend',
        ziel: 'wolkenkamm',
        titel: 'Der Stein im Abendlicht',
        text: 'Der Sternenstein liegt frei auf dem Eis, schwer wie ein Amboss und noch warm. Daneben glitzert der kleine Splitter, der jede Klinge anzieht. Die Sonne sinkt hinter den Kamm.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Beides gut verschnüren',
            ergebnis: {
              text: 'Du schnürst Stein und Splitter fest in den Rucksack. {name} trägt die schwere Last ohne Murren den Kamm hinab. Ein Fall für die Werkbank!',
              bindung: 2, erschoepfung: 0.03, besonderesFundstueck: 'sternenstein', gegenstand: 'sternsplitter', schliesstAb: true,
            },
          },
          {
            text: 'Auf den ersten Stern warten',
            ergebnis: {
              text: 'Ihr wartet am Kraterrand, bis der erste Stern aufgeht. {name} schaut lange hinauf. Dann tragt ihr Stein und Splitter heim.',
              bindung: 2.5, stimmung: 2, besonderesFundstueck: 'sternenstein', gegenstand: 'sternsplitter', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  meeresleuchten: {
    name: 'Meeresleuchten',
    ziel: 'nebelinseln',
    geruecht: 'meeresleuchten',
    stationen: [
      {
        id: 'leuchten-feuer',
        ziel: 'nebelinseln',
        titel: 'Blaues Feuer',
        text: 'Vor den dunklen Schatten der Nebelinseln bricht sich jede Welle in sanftem, leuchtendem Blau. Der Strand glimmt bei jedem Schritt.',
        passtZu: { wesen: ['ungestuem', 'neugierig'], beschaeftigung: ['schwimmen'] },
        wahl: [
          {
            text: 'Tief übers Wasser gleiten',
            ergebnis: {
              text: 'Die Flügelspitzen von {name} streifen die Wellenkämme und ziehen zwei Bänder aus blauem Licht, bevor ihr am stillen Strand aufsetzt.',
              bindung: 2, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: 'In der Bucht landen',
            ergebnis: {
              text: 'Sanft setzt {name} im feuchten Sand auf. Jede Pranke hinterlässt einen blauen Umriss im Dunkeln.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: '{name} hineinspringen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'ungestuem' },
            ergebnis: {
              text: 'Mit einem gewaltigen Satz wirft sich {name} in die Brandung – eine Fontäne aus blauem Licht regnet über euch beide herab!',
              bindung: 2, stimmung: 3, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'leuchten-schildkroeten',
        ziel: 'nebelinseln',
        titel: 'Die Bucht der Schildkröten',
        text: 'Der Sand bewegt sich: Hunderte winzige Schildkröten schlüpfen und krabbeln auf eure blau glimmenden Spuren statt zum Meer. Oben kreisen Möwen.',
        amSelbenTag: true,
        passtZu: { wesen: ['vorsichtig', 'gelassen'] },
        wahl: [
          {
            text: 'Still sitzen und warten',
            ergebnis: {
              text: 'Ihr rührt euch nicht, bis eure Spuren verlöschen. Eine nach der anderen dreht um und erreicht sicher das blaue Wasser.',
              bindung: 2.5, stimmung: 2, fundstueck: 'leuchtmuschel', schliesstAb: true,
            },
          },
          {
            text: 'Eine Rinne ziehen',
            ergebnis: {
              text: 'Du ziehst eine Rinne im Sand, {name} eine breitere mit dem Schwanz. Die Kleinen purzeln fröhlich dem Meer entgegen.',
              bindung: 2.5, stimmung: 2, fundstueck: 'leuchtmuschel', schliesstAb: true,
            },
          },
          {
            text: '{name} wachen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
            ergebnis: {
              text: '{name} setzt jede Pranke behutsam zwischen die Kleinen und breitet die Flügel schützend aus. Keine Möwe wagt sich herab.',
              bindung: 3.5, stimmung: 2, fundstueck: 'leuchtmuschel', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  geroellEi: {
    name: 'Das Ei unter dem Geröll',
    ziel: 'bergsee',
    geruecht: 'geroellEi',
    stationen: [
      {
        id: 'geroell-rutsch',
        ziel: 'bergsee',
        titel: 'Der frische Rutsch',
        text: 'Am Geröllhang hat die Schneeschmelze einen Bau verschüttet. Zwischen den Blöcken gräbt eine erschöpfte graue wilde Lindwurmmutter unermüdlich weiter.',
        passtZu: { wesen: ['gelassen', 'mutig'], eigenheiten: ['fuersorglich'] },
        wahl: [
          {
            text: 'Abstand halten und mitgraben',
            ergebnis: {
              text: 'Behutsam räumt ihr Stein um Stein beiseite, bis der schmale Eingang der Höhle wieder frei liegt. Die Wilde lässt euch gewähren.',
              bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Erst nur zusehen',
            ergebnis: {
              text: 'Du willst das scheue Tier nicht erschrecken und ziehst dich für heute zurück. Morgen seid ihr wieder da.',
              bindung: 0.5, stimmung: 1,
            },
          },
          {
            text: 'Den Block wegrollen',
            oeffnetDurch: { art: 'wert', attribut: 'staerke', ab: 55 },
            ergebnis: {
              text: '{name} stemmt die Schulter gegen den schwersten Felsblock und rollt ihn mit einem Ruck beiseite. Der Bau ist sofort frei.',
              bindung: 2.5, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: '{name} hinlegen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: '{name} legt sich flach und ruhig in den Kies. Die Wilde verliert ihre Scheu, und gemeinsam räumt ihr den Eingang zur Höhle frei.',
              bindung: 2.5, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'geroell-hoehle',
        ziel: 'bergsee',
        titel: 'Die verschüttete Höhle',
        text: 'Im kühlen Sand der Höhle liegen zwei grau gesprenkelte Eier, das zweite deutlich kleiner. Die erschöpfte Mutter rollt sich zitternd um das größere und sieht euch an.',
        amSelbenTag: true,
        passtZu: { eigenheiten: ['fuersorglich'], wesen: ['gelassen'] },
        wahl: [
          {
            text: 'Das Ei im Mantel wärmen',
            ergebnis: {
              text: 'Bis die Sterne kommen, wärmst du die kalten Schalen unter deinem Mantel. Die Wilde legt den Kopf ruhig neben dein Knie.',
              bindung: 2.5, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: 'Ein Feuer entzünden',
            ergebnis: {
              text: 'Du schichtest trockene Äste vor dem Eingang auf. Der Fels wird warm, und {name} legt sacht Holz nach.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
          {
            text: '{name} den Sand wärmen',
            oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 40 },
            ergebnis: {
              text: '{name} haucht sacht im Kreis in den Sand. Die Wilde atmet im gleichen Takt – unter der Schale klopft es leise!',
              bindung: 3, stimmung: 2, beiname: 'nesthueter', schliesstAb: true,
            },
          },
          {
            text: '{name} dazulegen lassen',
            oeffnetDurch: { art: 'eigenheit', eigenheit: 'fuersorglich' },
            ergebnis: {
              text: 'Behutsam legt sich {name} neben die Wilde und wärmt den ganzen Bau mit eigener Körperwärme, bis beide ruhig schlafen.',
              bindung: 3.5, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'geroell-spuren',
        ziel: 'bergsee',
        titel: 'Spuren bergauf',
        text: 'Im Morgenlicht ist die Höhle leer. Zwei Spuren führen den Hang hinauf – eine große und eine winzige. Im Sand liegen Schalenreste und das kleine, noch ungeschlüpfte zweite Ei.',
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Die Eischale mitnehmen',
            ergebnis: {
              text: 'Du hebst eine sauber gesprenkelte Schalenhälfte für den Hort auf. Auf dem Grat oben raschelt es kurz, dann ist es still.',
              bindung: 2, stimmung: 2, fundstueck: 'eischale', schliesstAb: true,
            },
          },
          {
            text: 'Den Spuren folgen',
            ergebnis: {
              text: 'Auf dem sonnigen Grat erspäht ihr beide noch einmal kurz zwischen den Latschen. {name} schnaubt leise zum Abschied.',
              bindung: 3, stimmung: 2, erschoepfung: 0.03, fundstueck: 'eischale', schliesstAb: true,
            },
          },
          {
            text: 'Das zweite Ei bergen',
            ergebnis: {
              text: 'Die Mutter ist mit dem Erstgeschlüpften weitergezogen. Behutsam bettest du das verwaiste wilde Lindwurm-Ei warm für euer Bruthaus!',
              bindung: 3, stimmung: 2, fundstueck: 'eischale', wildesEi: 'lindwurm', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  lichterfest: {
    name: 'Das Lichterfest am Bergsee',
    ziel: 'bergsee',
    geruecht: 'lichterfest',
    stationen: [
      {
        id: 'lichterfest-eis',
        ziel: 'bergsee',
        titel: 'Die Eisschneider',
        text: 'Der Bergsee ist dick zugefroren. Dorfbewohner sägen klare Eisblöcke für die Laternen der längsten Nacht und laden sie auf einen schweren Holzschlitten.',
        jahreszeit: 'winter',
        passtZu: { wesen: ['gelassen', 'mutig'] },
        wahl: [
          {
            text: 'Mit anpacken und sägen',
            ergebnis: {
              text: 'Mit roten Wangen und warmem Atem sägt ihr Block um Block aus dem See. Der alte Hirte Korbinian nickt zufrieden.',
              bindung: 2, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: '{name} den Schlitten ziehen',
            ergebnis: {
              text: 'Mühelos zieht {name} die volle Fuhre über das knirschende Eis. Die Kinder laufen jubelnd nebenher.',
              bindung: 2.5, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: '{name} Blöcke aushöhlen',
            oeffnetDurch: { art: 'wert', attribut: 'praezision', ab: 55 },
            ergebnis: {
              text: 'Mit feinem, genauem Hauch formt {name} glasglatte Kerzenmulden in jeden Block – schöner als jede Handsäge.',
              bindung: 3, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'lichterfest-spirale',
        ziel: 'bergsee',
        titel: 'Hundert Lichter',
        text: 'In der blauen Winterdämmerung windet sich eine weite Spirale aus Eislaternen über den See. Kinder tragen Kienspäne, und der alte Hirte Korbinian hält zwei Laternen bereit.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Korbinian die Lichter anzünden',
            ergebnis: {
              text: 'Still entzündet ihr seine beiden Laternen. Er erzählt von einem alten Drachen seiner Jugend, und {name} legt den Kopf schief.',
              bindung: 2.5, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: 'Den Kindern helfen',
            ergebnis: {
              text: 'Reihe um Reihe flammen die Kerzen auf, bis die ganze Spirale im Eis wie ein Fluss aus Gold schimmert.',
              bindung: 2, stimmung: 2, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'lichterfest-nacht',
        ziel: 'bergsee',
        titel: 'Die längste Nacht',
        text: 'Alle Lichter brennen; der See sieht aus, als wäre der Sternenhimmel heruntergefallen. Eine letzte Eislaterne hältst du noch in den Händen. {name} wartet still.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Für die vor uns',
            ergebnis: {
              text: 'Du stellst das Licht an den Rand, wo der See zu den Bergen schaut. Ihr bleibt, bis die Kerze still heruntergebrannt ist.',
              bindung: 3.5, stimmung: 2, fundstueck: 'kerzenstumpf', schliesstAb: true,
            },
          },
          {
            text: 'Für die noch kommen',
            ergebnis: {
              text: 'Du stellst das Licht zwischen die der Kinder. {name} stupst die Laterne mit der Schnauze zurecht, bis sie gerade steht.',
              bindung: 3.5, stimmung: 2, fundstueck: 'kerzenstumpf', schliesstAb: true,
            },
          },
          {
            text: 'Für {name}',
            ergebnis: {
              text: 'Du stellst das Licht zwischen die Vorderpranken von {name}. {Er} rührt sich nicht; die Kinder gehen im Bogen um euch herum und flüstern.',
              bindung: 4, stimmung: 2, fundstueck: 'kerzenstumpf', schliesstAb: true,
            },
          },
          {
            text: '{name} selbst wählen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: '{name} sucht lange und haucht ganz am Ende der Spirale eine einsame Laterne an. Für wen sie brennt, behält {er} für sich. Korbinian zieht den Hut.',
              bindung: 4, stimmung: 2, fundstueck: 'kerzenstumpf', beiname: 'lichtbringer', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  schlittenbahn: {
    name: 'Die längste Schlittenbahn der Welt',
    ziel: 'wald',
    geruecht: 'schlittenbahn',
    stationen: [
      {
        id: 'schlitten-hang',
        ziel: 'wald',
        titel: 'Am Waldhang',
        text: 'Am verschneiten Hang stehen zwölf Kinder, sechs Schlitten und Lehrerin Mathilde mit einer dampfenden Teekanne. Die Bahn endet in einer weichen Schneewehe.',
        jahreszeit: 'winter',
        passtZu: { wesen: ['ehrgeizig', 'ungestuem'] },
        wahl: [
          {
            text: 'Die Schlitten hinaufziehen',
            ergebnis: {
              text: 'Sechs Schlitten hintereinander, auf jedem zwei Kinder: {name} zieht sie den Hang hinauf, als wären sie leer. Alle wollen noch einmal!',
              bindung: 2, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: 'Selbst mitfahren',
            ergebnis: {
              text: '{name} passt nicht auf den großen Hörnerschlitten und setzt sich trotzdem. Die Fahrt endet krachend und lachend in der Schneewehe.',
              bindung: 2, stimmung: 3, schliesstAb: true,
            },
          },
          {
            text: 'Um die Wette rutschen',
            oeffnetDurch: { art: 'wesen', zug: 'ehrgeizig' },
            ergebnis: {
              text: '{name} wirft sich auf den Bauch und saust dem schnellsten Jungen von Birkenried um eine Schnauzenlänge davon – drei Revanchen inklusive!',
              bindung: 2.5, stimmung: 3, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'schlitten-drache',
        ziel: 'wald',
        titel: 'Der Schneedrache',
        text: 'Nach dem Rodeln bauen die Kinder einen lebensgroßen Drachen aus Schnee – mit drei Hörnern zu viel und Tannenzapfen als Augen. Mathilde schenkt Tee aus.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'ehrgeizig'], eigenheiten: ['angeber', 'eitel'] },
        wahl: [
          {
            text: '{name} Modell stehen lassen',
            ergebnis: {
              text: 'Stolz hält {name} den Kopf hoch, während die Kinder auf umgedrehten Schlitten die Flügel formen. Zum Abschied bekommst du eine bunte Kinderzeichnung.',
              bindung: 2, stimmung: 2, aufdecken: 0.4, fundstueck: 'kinderzeichnung', schliesstAb: true,
            },
          },
          {
            text: 'Mitbauen',
            ergebnis: {
              text: 'Mit nassen Handschuhen formt ihr zusammen Schwanz und Rücken. Am Ende trinken alle heißen Tee um das stolze Schneemonument.',
              bindung: 2, stimmung: 3, fundstueck: 'kinderzeichnung', schliesstAb: true,
            },
          },
          {
            text: 'Den Schneedrachen anhauchen',
            oeffnetDurch: { art: 'wert', attribut: 'praezision', ab: 55 },
            ergebnis: {
              text: '{name} haucht den Schnee hauchdünn an, bis er in der Winterluft wie klares Glas glänzt – der Schneedrache wird bis zum Frühling stehen!',
              bindung: 2.5, stimmung: 3, fundstueck: 'kinderzeichnung', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // Skelettdrachen-Quest (ADR 0032, Entscheidung 2026-11-29): Abenteuer E–H bis zum Finale mit Grauschwinge.
  erstarrterHandschuh: {
    name: 'Der erstarrte Handschuh',
    ziel: 'bergsee',
    geruecht: 'handschuh',
    stationen: [
      {
        id: 'handschuh-ufer',
        ziel: 'bergsee',
        titel: 'Reif am Nordufer',
        text: 'Am schattigen Nordufer des Bergsees liegt selbst an milden Tagen eine dünne Kruste Reif über dem Geröll. Zwischen den Steinen klafft ein schmaler Felsspalt voll stiller Kälte.',
        passtZu: { wesen: ['vorsichtig', 'neugierig'] },
        wahl: [
          {
            text: 'Der Reifspur folgen',
            ergebnis: {
              text: 'Ihr folgt den vereisten Steinen bis vor eine enge, blau schimmernde Felsspalte, aus der leise Kälte weht.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Den Frostzug prüfen',
            oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
            ergebnis: {
              text: '{name} schnuppert ruhig an den Steinen und zeigt dir die festesten Tritte bis zum Eingang der vereisten Spalte.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'handschuh-spalte',
        ziel: 'bergsee',
        titel: 'Die Kristallspalte',
        text: 'Hinter dem Eingang weitet sich die Felskluft zu einer schmalen, eisglatten Schlucht. Ganz hinten auf einem Felsabsatz schimmert dunkles Leder im blassen Licht.',
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'gelassen'] },
        wahl: [
          {
            text: 'Durch die Felsspalte fliegen',
            probe: { art: 'disziplin', kulisse: 'schlucht', schwierigkeit: 38 },
            ergebnis: {
              text: '{name} windet sich sauber zwischen den vereisten Felsrippen hindurch und erreicht den inneren Absatz ohne einen Kratzer.',
              bindung: 2.5, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Die eisglatten Wände sind heute zu eng. Ihr zieht euch vorsichtig zurück und versucht es ein andermal erneut.',
              bindung: 0.5, erschoepfung: 0.04,
            },
          },
          {
            text: 'Am Sims entlangtasten',
            ergebnis: {
              text: 'Es kostet Zeit und Kraft, doch Schritt für Schritt erreicht ihr den inneren Absatz der Spalte unversehrt.',
              bindung: 1.5, erschoepfung: 0.03, schliesstAb: true,
            },
          },
          {
            text: 'An der Wand entlanggleiten',
            oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 50 },
            ergebnis: {
              text: 'Mit sicherem Gleichgewicht und feinen Drehungen trägt {name} dich mühelos bis zum hinteren Absatz der Spalte.',
              bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'handschuh-fund',
        ziel: 'bergsee',
        titel: 'Der Reiterhandschuh',
        text: 'Auf dem Felsabsatz liegt ein steif gefrorener Reiterhandschuh neben einer kleinen Zinnkruke. Im Futter steckt ein schmaler Pergamentstreifen mit einer Zeichnung: sieben Eichen und ein Namensband.',
        amSelbenTag: true,
        passtZu: { wesen: ['neugierig', 'gelassen'] },
        wahl: [
          {
            text: 'Handschuh und Kruke bergen',
            ergebnis: {
              text: 'Du packst Handschuh und Sattelfett ein. Der Zettel weist zu einem alten Eichenkreis im stillen Wald, wo ein Namensband liegen soll.',
              bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckHandschuh', gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
            },
          },
          {
            text: 'Die Skizze genau prüfen',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: 'Während {name} die Kruke beschnuppert, prägst du dir die Skizze genau ein: sieben Eichen im stillen Wald und darunter ein Namensband. Dann packt ihr Handschuh und Sattelfett ein.',
              bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckHandschuh', gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  nameImMoos: {
    name: 'Der Name im Moos',
    ziel: 'wald',
    geruecht: 'namensband',
    stationen: [
      {
        id: 'namensband-lichtung',
        ziel: 'wald',
        titel: 'Der stumme Baumring',
        text: 'Fernab der Holzfällerwege stehen sieben alte Eichen im Kreis. Kein Vogel singt zwischen den Kronen, und auf dem Moos in der Mitte liegt matter Raureif.',
        passtZu: { wesen: ['gelassen', 'vorsichtig'] },
        wahl: [
          {
            text: 'Zur ältesten Eiche gehen',
            ergebnis: {
              text: 'Unter dem moosigen Wurzelwerk der ältesten Eiche zeichnet sich eine dicht von Dornenranken verschlossene Höhlung ab.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Im Kreis still innehalten',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: '{name} senkt respektvoll den Kopf. In der Stille hörst du ein leises metallisches Klirren tief unter den Dornenwurzeln der größten Eiche.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'namensband-wurzel',
        ziel: 'wald',
        titel: 'Unter der alten Eiche',
        text: 'Ein dichtes Geflecht aus bereiften Dornenranken sperrt den Zugang zur Stammhöhlung. Dahinter schimmert mattes, grün angelaufenes Messing.',
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'ehrgeizig'] },
        wahl: [
          {
            text: 'Die Dornenranken wegbrennen',
            probe: { art: 'disziplin', kulisse: 'ranken', schwierigkeit: 40 },
            ergebnis: {
              text: 'Mit sauber gesetzten Odemstößen löst {name} die gefrorenen Ranken, ohne die alte Eiche zu versengen. Der Weg zur Höhlung ist frei.',
              bindung: 2.5, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Die feuchten Ranken wollen heute nicht weichen. Ihr lasst die Eiche ruhen und kehrt ein andermal wieder.',
              bindung: 0.5, erschoepfung: 0.04,
            },
          },
          {
            text: 'Die Ranken geduldig lösen',
            ergebnis: {
              text: 'Mit ruhiger Hand schneidest du Ranke um Ranke frei, während {name} Wache hält. Nach einiger Mühe liegt die Höhlung offen.',
              bindung: 1.5, erschoepfung: 0.03, schliesstAb: true,
            },
          },
          {
            text: 'Das Wurzelgeflecht beiseite stemmen',
            oeffnetDurch: { art: 'wert', attribut: 'staerke', ab: 48 },
            ergebnis: {
              text: '{name} stemmt die Schulter gegen das verknorzte Geflecht, bis die Ranken nachgeben und die Höhlung offen vor euch liegt.',
              bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'kampf', wert: 1 }, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'namensband-fund',
        ziel: 'wald',
        titel: 'Das Messingschild',
        text: 'Im hohlen Stamm liegt ein altes Lederband mit einem schweren Messingschild und einem Säckchen Polierkreide. Selbst unter dem Grünspan erkennt man geprägte Buchstaben.',
        amSelbenTag: true,
        passtZu: { wesen: ['neugierig', 'gelassen'] },
        wahl: [
          {
            text: 'Namensband und Kreide bergen',
            ergebnis: {
              text: 'Du birgst Namensband und Polierkreide. Auf der Rückseite des Messings sind der Wachgrat am Wolkenkamm, ein Horst und ein Ei eingeritzt.',
              bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckNamensband', gegenstand: 'polierkreide', geruecht: 'steinei', schliesstAb: true,
            },
          },
          {
            text: 'Moos als Dank lassen',
            ergebnis: {
              text: '{name} streift die Rinde sanft mit der Schnauze. Ihr nehmt Namensband und Kreide mit; auf der Rückseite zeigen Ritzungen einen Horst mit Ei am Wachgrat des Wolkenkamms.',
              bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckNamensband', gegenstand: 'polierkreide', geruecht: 'steinei', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  steinernesEi: {
    name: 'Das steinerne Ei',
    ziel: 'wolkenkamm',
    geruecht: 'steinei',
    stationen: [
      {
        id: 'steinei-grat',
        ziel: 'wolkenkamm',
        titel: 'Der Reifgrat',
        text: 'Hoch über dem Nebelmeer ragt ein vergessener Wachposten der alten Drachenreiter aus dem Grat. Eisiger Wind pfeift über eine flache, von Firn überzogene Steinkuhle.',
        passtZu: { wesen: ['mutig', 'gelassen'] },
        wahl: [
          {
            text: 'Auf dem Grat landen',
            ergebnis: {
              text: '{name} setzt mit sicheren Schwingenschlägen auf dem schmalen Grat auf. In der Steinkuhle liegt eine dicke Firndecke über etwas Rundem.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Im Windschatten niedergehen',
            oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
            ergebnis: {
              text: '{name} findet eine geschützte Kante hinter dem Felsen, sodass ihr ruhig bis an die vereiste Steinkuhle treten könnt.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'steinei-firn',
        ziel: 'wolkenkamm',
        titel: 'Das vereiste Nest',
        text: 'Der jahrzehntealte Firn über dem Horst ist hart wie Glas. Darunter schimmert die glatte Rundung eines steinernen Eis.',
        amSelbenTag: true,
        passtZu: { wesen: ['ehrgeizig', 'mutig'] },
        wahl: [
          {
            text: 'Den Firn gezielt schmelzen',
            probe: { art: 'disziplin', kulisse: 'firn', schwierigkeit: 42 },
            ergebnis: {
              text: '{name} taut die harte Eiskruste rund um den Horst sauber auf, bis das steinerne Ei frei in der Asche liegt.',
              bindung: 2.5, erfahrung: { disziplin: 'zielschiessen', wert: 1.5 }, schliesstAb: true,
            },
            misslungen: {
              text: 'Der schneidende Wind trägt die Wärme heute zu rasch fort. Ihr kehrt erst einmal ins Tal zurück.',
              bindung: 0.5, erschoepfung: 0.05,
            },
          },
          {
            text: 'Den Firn vorsichtig abtragen',
            ergebnis: {
              text: 'Mit Geduld und klammen Fingern löst ihr die Eisplatte am Rand, bis sich der gesamte Deckel vom Horst heben lässt.',
              bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
            },
          },
          {
            text: 'Das Eis mit Odem schmelzen',
            oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 45 },
            ergebnis: {
              text: 'Ein einziger, gleichmäßig heißer Odemstoß von {name} lässt den Firn zu silbernen Bächen schmelzen.',
              bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'steinei-fund',
        ziel: 'wolkenkamm',
        titel: 'Das steinerne Ei',
        text: 'Im aufgetauten Horst ruht ein schweres, spiegelglattes Steinei in alter, grauer Herdasche – ein stummes Abbild eines Geleges, das nie geschlüpft ist.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Steinei und Herdasche bergen',
            ergebnis: {
              text: 'Du hebst das Steinei in deine Tasche und füllst die Herdasche ab. Im Rand des Horstes ist das Tor der Burgruine geritzt – dort unten liegt die Gruft des Fahlen.',
              bindung: 3, stimmung: 1, besonderesFundstueck: 'bannstueckSteinei', gegenstand: 'glutasche', geruecht: 'gruft', schliesstAb: true,
            },
          },
          {
            text: 'Das Ei kurz wärmen',
            ergebnis: {
              text: '{name} legt die Schnauze behutsam an den kalten Stein. Ihr nehmt Steinei und Herdasche mit; im Horststein weist eine Ritzung zur Gruft des Fahlen unter den Ruinen.',
              bindung: 3.5, stimmung: 2, besonderesFundstueck: 'bannstueckSteinei', gegenstand: 'glutasche', geruecht: 'gruft', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // Finale (ADR 0032; C12, Auftraggeber 2026-12-04): Grauschwinge lässt sich vor allen Bannstücken stellen. Die Szene
  // warnt dann in der Rolle (Odilas Worte, Kälte, Stille), er ist spürbar stärker (`GRAUSCHWINGE_STAERKE`) und man kann
  // fliehen. Nach dem Sieg kommt er zur Ruhe (Holzkugel), am Abend der Abschied in der Halle des Wächters (Epilog).
  ruheDesFahlen: {
    name: 'Die Ruhe des Fahlen',
    ziel: 'ruinen',
    geruecht: 'gruft',
    stationen: [
      {
        id: 'gruft-abstieg',
        ziel: 'ruinen',
        titel: 'Die Treppe unter dem Burghof',
        text: 'Unter dem verwitterten Gewölbe der Ruinen öffnet sich eine breite Steintreppe. Der Reif auf den Stufen ist dünn geworden. Aus der Tiefe dringt kein Grollen, sondern eine weite, schwere Stille.',
        textJe: [
          {
            wenn: [NICHT_ALLE_BANNSTUECKE],
            text: 'Unter dem Burghof öffnet sich die bereifte Steintreppe. Odilas Worte klingen dir im Ohr: Niemand suche den Fahlen, ehe seine Bannstücke gelöst sind. Aus der Tiefe steigt eine Kälte, die selbst den Atem von {name} gefrieren lässt, und kein Laut dringt herauf.',
          },
        ],
        passtZu: { wesen: ['mutig', 'gelassen'] },
        wahl: [
          {
            text: 'Die Stufen hinabsteigen',
            ergebnis: {
              text: 'Schritt für Schritt steigt ihr in die alte Gewölbehalle hinab. Zwischen den Säulen regt sich ein mächtiger, fahl schimmernder Schatten.',
              bindung: 2, schliesstAb: true,
            },
          },
          {
            text: 'Erst die Bannstücke lösen',
            voraussetzungen: [NICHT_ALLE_BANNSTUECKE],
            ergebnis: {
              text: 'Du legst {name} die Hand auf den Hals, und ihr steigt zurück ins Licht. Erst wenn die Bannstücke an der Werkbank gelöst sind, weicht der Frost, hat Odila gesagt.',
              bindung: 1,
            },
          },
          {
            text: 'Ohne Furcht vorangehen',
            oeffnetDurch: { art: 'wesen', zug: 'mutig' },
            voraussetzungen: [ALLE_BANNSTUECKE],
            ergebnis: {
              text: '{name} schreitet erhobenen Hauptes an deiner Seite hinab. Die Kälte weicht vor {ihm} zurück, als ihr die stille Gewölbehalle betretet.',
              bindung: 2.5, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'gruft-begegnung',
        ziel: 'ruinen',
        titel: 'Grauschwinge, der Fahle',
        text: 'In der weiten Steinhalle erhebt sich Grauschwinge, der uralte Skelettdrache. Seine Knochen schimmern wie Mondlicht, doch der Frost auf ihnen ist brüchig geworden. Er bewacht seinen Hort nicht aus Hass, sondern weil er den Abschied vergessen hat – nur ein würdiger Drache kann ihn lösen.',
        textJe: [
          {
            wenn: [NICHT_ALLE_BANNSTUECKE, { art: 'bannstuecke', mindestens: LOESBARE_BANNSTUECKE - 1 }],
            text: 'In der weiten Steinhalle erhebt sich Grauschwinge, der uralte Skelettdrache. Frost knistert auf seinen Knochen, und in seinen leeren Augenhöhlen glimmt ein kaltes Licht. Ein letztes Bannstück hält ihn noch wach. {name} spürt, wie gewaltig er ist, und weicht keinen Schritt von deiner Seite.',
          },
          {
            wenn: [NICHT_ALLE_BANNSTUECKE],
            text: 'In der weiten Steinhalle erhebt sich Grauschwinge. Frost wächst in dicken Krusten auf seinen Knochen, die Luft klirrt, und jeder Schritt hallt wie in einer Glocke. Seine Bannstücke halten ihn wach und stark. {name} zittert: Das ist kein Kampf, den man heute gewinnt.',
          },
        ],
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'gelassen', 'ehrgeizig'] },
        wahl: [
          {
            text: 'Grauschwinge im Kampf entgegentreten',
            probe: { art: 'disziplin', kulisse: 'gruft' },
            ergebnis: {
              text: 'Nach dem letzten Gang hält Grauschwinge inne. Das Eis fällt als Staub von seinen Schwingen, und er neigt den Kopf vor {name}.',
              bindung: 5, stimmung: 3, erfahrung: { disziplin: 'kampf', wert: 3 }, beiname: 'waechterfreund', schliesstAb: true,
            },
            misslungen: {
              text: 'Die eisige Wucht des Fahlen ist zu gewaltig. Grauschwinge drängt {name} ohne Groll zur Treppe zurück, und ihr entkommt ins Tageslicht.',
              bindung: 1,
              erschoepfung: 0.08,
            },
          },
          {
            text: 'Zur Treppe fliehen',
            ergebnis: {
              text: 'Ihr weicht Stufe um Stufe zurück, bis das Tageslicht euch wieder hat. Grauschwinge folgt euch nicht, doch seine Kälte hängt {name} noch lange in den Schuppen.',
              bindung: 1, erschoepfung: 0.03,
            },
          },
          {
            text: 'Seinem Blick standhalten',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            voraussetzungen: [NICHT_ALLE_BANNSTUECKE],
            ergebnis: {
              text: 'Für einen Atemzug sieht dich der Fahle an, als erkenne er etwas. Dann senkt er den Kopf: noch nicht, scheint er zu sagen. Ihr steigt still hinauf.',
              bindung: 2,
            },
          },
          {
            text: 'Sich still verneigen',
            voraussetzungen: [ALLE_BANNSTUECKE],
            ergebnis: {
              text: '{name} neigt ruhig den Kopf. Grauschwinge erwidert den Gruß mit einem langen, müden Blick, ehe ihr die Stufen hinaufsteigt.',
              bindung: 1,
            },
          },
        ],
      },
      {
        id: 'gruft-ruhe',
        ziel: 'ruinen',
        titel: 'Der Wächter findet Ruhe',
        text: 'Grauschwinge sinkt langsam auf den Steinboden. Zum ersten Mal ist es in der Gruft nicht kalt. Vor {name} rollt eine alte, abgegriffene Holzkugel über die Fliesen.',
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Die Holzkugel aufheben',
            ergebnis: {
              text: 'Du hebst die Kugel auf. Sie ist warm, als hätte eben noch jemand mit ihr gespielt. Grauschwinge schließt die Augen und legt friedlich den Kopf ab.',
              bindung: 2, besonderesFundstueck: 'bannstueckHolzkugel', schliesstAb: true,
            },
          },
          {
            text: 'Wachen, bis er schläft',
            ergebnis: {
              text: 'Ihr bleibt bei dem alten Wächter, bis sein letzter Atemzug wie ein Seufzer durch die Halle geht. Dann nimmst du die Holzkugel, die er {name} hingerollt hat.',
              bindung: 3, stimmung: 1, besonderesFundstueck: 'bannstueckHolzkugel', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'gruft-epilog',
        ziel: 'ruinen',
        titel: 'In der Halle des Wächters',
        text: 'Am Abend steigt ihr in das alte Gewölbe hinter dem Trophäenzimmer hinab. Odila ist mit ihrer Dohle vom Bergsee gekommen. Auf dem Podest ruht Grauschwinges bleiches Gebein, als hätte es den Weg allein gefunden, und davor warten die sieben Sockel.',
        textJe: [
          {
            wenn: [NICHT_ALLE_BANNSTUECKE],
            text: 'Am Abend steigt ihr in das alte Gewölbe hinter dem Trophäenzimmer hinab. Odila ist mit ihrer Dohle vom Bergsee gekommen. Auf dem Podest ruht Grauschwinges bleiches Gebein, als hätte es den Weg allein gefunden. Noch trägt nicht jeder der sieben Sockel ein gelöstes Stück.',
          },
        ],
        amSelbenTag: true,
        passtZu: { wesen: ['gelassen', 'neugierig'] },
        wahl: [
          {
            text: 'Bannstücke auf die Sockel legen',
            voraussetzungen: [ALLE_BANNSTUECKE],
            ergebnis: {
              text: 'Du legst die Bannstücke auf ihre Sockel, zuletzt die Holzkugel. Odila spricht die alten Abschiedsworte der Drachenreiter; ein warmer Luftzug geht durch die Halle, und {name} legt sich ruhig neben das Podest.',
              bindung: 3, stimmung: 2, brief: BRIEF_ODILA_ABSCHIED, schliesstAb: true,
            },
          },
          {
            text: 'Holzkugel auf den Sockel legen',
            voraussetzungen: [NICHT_ALLE_BANNSTUECKE],
            ergebnis: {
              text: 'Du legst die Holzkugel auf den letzten Sockel. „Die anderen finden ihren Platz, wenn es so weit ist“, sagt Odila und spricht die alten Abschiedsworte. {name} legt sich ruhig neben das Podest.',
              bindung: 3, stimmung: 2, brief: BRIEF_ODILA_ABSCHIED, schliesstAb: true,
            },
          },
          {
            text: 'Odila zuhören',
            ergebnis: {
              text: 'Odila erzählt vom Tag, an dem Grauschwinge seinen Reiter verlor. „Nun hat er den Abschied gefunden“, sagt sie und streicht {name} über die Stirn. Dann steigt sie mit ihrer Dohle die Stufen hinauf.',
              bindung: 3, stimmung: 1, brief: BRIEF_ODILA_ABSCHIED, schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
} as const satisfies Readonly<Record<string, AbenteuerDef>>;
export type AbenteuerId = keyof typeof ABENTEUER;
export const ABENTEUER_IDS: readonly AbenteuerId[] = Object.keys(ABENTEUER) as AbenteuerId[];

/**
 * Ein Abenteuer nach Kennung (vorbereitet auch für einen leeren Katalog: `abenteuerDef(id)`).
 */
export function abenteuerDef(id: AbenteuerId): AbenteuerDef {
  return ABENTEUER[id];
}

/**
 * Die Abschnitte eines Abenteuers in ihrer Reihenfolge: je Abschnitt eine Station oder eine ungeordnete Gruppe
 * (`nebenDerVorigen`, C1).
 */
export function abenteuerAbschnitte(def: AbenteuerDef): readonly (readonly AbenteuerStation[])[] {
  const abschnitte: AbenteuerStation[][] = [];
  for (const station of def.stationen) {
    const letzter = abschnitte.at(-1);
    if (station.nebenDerVorigen && letzter) letzter.push(station);
    else abschnitte.push([station]);
  }
  return abschnitte;
}

/**
 * Die Szenen eines Abenteuers: je Station eine Ausflugsszene mit den Voraussetzungen der Kette (Gerücht bzw. alle
 * Stationen des Abschnitts davor abgeschlossen, dazu `braucht`) und Vorrang am Ziel. Folgt der nächste Abschnitt am
 * selben Tag, nennt jede abschließende Wahl ihn als Folgeszene.
 */
export function abenteuerSzenen(def: AbenteuerDef): AusflugSzeneDef[] {
  const abschnitte = abenteuerAbschnitte(def);
  return abschnitte.flatMap((abschnitt, k) => abschnitt.map((station): AusflugSzeneDef => {
    const kette: AusflugVoraussetzung[] = k === 0
      ? [{ art: 'geruecht', geruecht: def.geruecht }]
      : abschnitte[k - 1]!.map((vorige): AusflugVoraussetzung => ({ art: 'abgeschlossen', szene: vorige.id }));
    const naechste = abschnitte[k + 1]?.[0];
    const mitFolge = (w: AusflugWahlDef): AusflugWahlDef => (naechste?.amSelbenTag && w.ergebnis.schliesstAb
      ? { ...w, ergebnis: { ...w.ergebnis, folge: naechste.id } }
      : w);
    return {
      id: station.id, ziel: station.ziel, titel: station.titel, text: station.text, nurUeberSpur: true,
      ...(station.textJe ? { textJe: station.textJe } : {}),
      ...(station.passtZu ? { passtZu: station.passtZu } : {}),
      voraussetzungen: [
        ...kette,
        ...(station.nachStationen ?? []).map((szene): AusflugVoraussetzung => ({ art: 'abgeschlossen', szene })),
        ...(station.braucht ?? []).map((gegenstand): AusflugVoraussetzung => ({ art: 'gegenstand', gegenstand })),
        ...(station.jahreszeit ? [{ art: 'jahreszeit' as const, jahreszeit: station.jahreszeit }] : []),
      ],
      wahl: bildeWahlenAb(station.wahl, mitFolge),
    };
  }));
}
