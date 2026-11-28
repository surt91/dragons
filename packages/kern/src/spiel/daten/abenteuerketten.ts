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
 * - Wahlen können der Drache öffnen (`oeffnetDurch`), einen Beinamen vergeben (`beiname`) und ein besonderes Fundstück
 *   bringen, alles über die Felder der Ausflugsszenen.
 */
import type { GegenstandId, GeruechtId } from './abenteuer.ts';
import {
  type AusflugSzeneDef, type AusflugVoraussetzung, type AusflugWahlDef, type AusflugWahlen, type AusflugszielId, bildeWahlenAb,
} from './ausfluege.ts';

/** Eine Station eines Abenteuers; ihre `id` ist die ID der Szene (gespeichert in `stand.ausfluege.erlebt`). */
export interface AbenteuerStation {
  readonly id: string;
  readonly ziel: AusflugszielId;
  readonly titel: string;
  readonly text: string;
  /** Gegenstände, ohne die die Station nicht vorkommt (das Abenteuerbuch nennt sie). */
  readonly braucht?: readonly GegenstandId[];
  readonly passtZu?: AusflugSzeneDef['passtZu'];
  /** Folgt am selben Tag auf die vorige Station; fehlt = beginnt einen neuen Ausflugstag. */
  readonly amSelbenTag?: true;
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
            text: 'Dem Gipfelsturm standhalten',
            ergebnis: {
              text: '{name} stemmt die Krallen in den Fels und hält dem eiskalten Wind stand, ohne einen Schritt zu weichen.',
              bindung: 2, erschoepfung: 0.05, schliesstAb: true,
            },
          },
          {
            text: 'Dem Eissturm unbeirrt trotzen',
            oeffnetDurch: { art: 'wert', attribut: 'konstitution', ab: 42 },
            ergebnis: {
              text: 'Schneewind peitscht über den Grat, doch {name} steht ungerührt wie ein Felsblock. Der Alte neigt anerkennend die Hörner.',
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
              text: 'Du legst Brot und Trockenfleisch auf den Stein. Der Alte schnuppert und blickt hinüber zu den stillen fernen Burgruinen ohne Vögel, ehe ihr das Horn mitnehmt.',
              bindung: 5, stimmung: 2, besonderesFundstueck: 'wilddrachenhorn', geruecht: 'glocke', schliesstAb: true,
            },
          },
        ],
      },
    ],
  },
  // L4 Abenteuer A (ADR 0032, vorläufig, abzunehmen): Bannstück 1, Sichtung des Fahlen und Flucht.
  stummeGlocke: {
    name: 'Die stumme Glocke',
    ziel: 'ruinen',
    geruecht: 'glocke',
    stationen: [
      {
        id: 'glocke-kapelle',
        ziel: 'ruinen',
        titel: 'Die Burgkapelle',
        text: 'Kein Vogel singt in den alten Mauern. Unter dem hölzernen Balken hängt die grüne Bronzeglocke ohne Klöppel, und feiner Reif überzieht den Stein. {name} schnaubt leise in die Stille.',
        passtZu: { wesen: ['vorsichtig', 'neugierig'] },
        wahl: [
          {
            text: 'Die Glocke vom Balken lösen',
            ergebnis: {
              text: 'Das alte Eisen gibt mit einem dumpfen Knacken nach. Ihr hebt die schwere Glocke herunter und findet daneben ein Stück Glockenspeise. Da fällt ein bleicher Schatten in den Hof.',
              bindung: 1.5, gegenstand: 'glockenbronze', schliesstAb: true,
            },
          },
          {
            text: 'Die Inschrift am Rand prüfen',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: 'Zwischen dem Frost schimmern alte Zeichen der Drachenreiter. {name} stößt einen Bronzespan frei, ehe ihr die Glocke löst – da wird es eisig still.',
              bindung: 2, stimmung: 1, gegenstand: 'glockenbronze', schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'glocke-sichtung',
        ziel: 'ruinen',
        titel: 'Der Fahle auf der Mauer',
        text: 'Draußen im Burghof steht dünner Nebel über dem Kopfsteinpflaster. Oben auf der geborstenen Mauer ruht still ein bleicher Skelettdrache und sieht schweigend herab. {name} presst sich dicht an dich.',
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'gelassen'] },
        wahl: [
          {
            text: 'Schnell in die Schlucht fliehen',
            ergebnis: {
              text: 'Ihr weicht rückwärts zum Torbogen zurück. Der Fahle rührt sich nicht, doch die Kälte folgt euch bis an den Rand der Schlucht.',
              bindung: 1.5, erschoepfung: 0.03, schliesstAb: true,
            },
          },
          {
            text: 'Ruhig stehen bleiben',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: '{name} senkt ruhig den Kopf. Für einen Atemzug wirkt der Fahle nicht drohend, sondern bloß unendlich müde. Dann zieht ihr still hinaus.',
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
              text: '{name} trägt die schwere Glocke sicher ins Sonnenlicht. Ein erstes Bannstück ist geborgen – an der Werkbank lässt sich ein neuer Klöppel schmieden.',
              bindung: 2.5, erfahrung: { disziplin: 'rennen', wert: 1 }, besonderesFundstueck: 'bannstueckGlocke', schliesstAb: true,
            },
            misslungen: {
              text: 'Der Nebel nimmt euch die Sicht. Ihr entkommt sicher, doch die Glocke müsst ihr beim nächsten Ausflug noch einmal holen.',
              bindung: 0.5, erschoepfung: 0.04,
            },
          },
          {
            text: 'Den sicheren Randpfad nehmen',
            ergebnis: {
              text: 'Langsam, aber sicher führt {name} dich aus dem Nebel hinaus. Die stumme Glocke nehmt ihr mit – an der Werkbank braucht sie einen Klöppel.',
              bindung: 1.5, erschoepfung: 0.04, besonderesFundstueck: 'bannstueckGlocke', schliesstAb: true,
            },
          },
          {
            text: 'Über die Felsbänder gleiten',
            oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 50 },
            ergebnis: {
              text: '{name} nutzt jeden Vorsprung mühelos und schwebt mit der Glocke ins Warme. An der Werkbank lässt sich nun ein Klöppel schmieden.',
              bindung: 3, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, besonderesFundstueck: 'bannstueckGlocke', schliesstAb: true,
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
              text: 'Der Griff ist kalt wie Wintereisen. {name} trägt die Laterne behutsam die letzten Stufen hinauf in die helle Laternenkammer.',
              bindung: 1.5, gegenstand: 'laternenkappe', schliesstAb: true,
            },
          },
          {
            text: 'Die Laterne vorsichtig anhauchen',
            ergebnis: {
              text: 'Ein kleiner warmer Hauch von {name} lässt ein paar Tropfen vom Glas perlen. Oben in der Galerie lässt sich das Eis lösen.',
              bindung: 2, stimmung: 1, gegenstand: 'laternenkappe', schliesstAb: true,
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
              text: 'Ihr packt die Laterne sorgsam ein und steigt hinab. An der Werkbank kann {name} sie in Ruhe mit warmem Odem entzünden.',
              bindung: 2, besonderesFundstueck: 'bannstueckLaterne', schliesstAb: true,
            },
          },
          {
            text: 'Mit einem Funken wärmen',
            probe: { art: 'disziplin', kulisse: 'ranken', schwierigkeit: 36 },
            ergebnis: {
              text: '{name} setzt einen feinen Funken an den Docht. Ein erster warmer Schimmer flackert auf – an der Werkbank vollendet ihr das Werk.',
              bindung: 3, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, besonderesFundstueck: 'bannstueckLaterne', schliesstAb: true,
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
              text: 'Ein ruhiger, warmer Atemzug von {name} lässt den Frost perlen. An der Werkbank gebt ihr der Laterne endgültig ihr warmes Licht zurück.',
              bindung: 3, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, besonderesFundstueck: 'bannstueckLaterne', schliesstAb: true,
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
              text: 'Die Dohle hüpft von Stein zu Stein voran, bis die niedrige Holztür der Einsiedelei sich öffnet und Odila euch hereinwinkt.',
              bindung: 1.5, schliesstAb: true,
            },
          },
          {
            text: 'Der Dohle etwas zuraunen',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: '{name} legt den Kopf schief und brummt leise. Die Dohle flattert zutraulich voran, und Odila empfängt euch lächelnd an der Schwelle.',
              bindung: 2, stimmung: 1, schliesstAb: true,
            },
          },
        ],
      },
      {
        id: 'odila-stube',
        ziel: 'bergsee',
        titel: 'Odilas Steinstube',
        text: 'In der schlichten Stube liegen alte Pergamentrollen, Glockenguss-Skizzen und ein geschliffener Bergkristall. Odila erzählt leise von Grauschwinge, dem fahlen Wächter, und seinen sieben Bannstücken.',
        amSelbenTag: true,
        passtZu: { wesen: ['neugierig', 'gelassen'] },
        wahl: [
          {
            text: 'Nach dem Fahlen fragen',
            ergebnis: {
              text: '»Er ist kein Feind«, sagt Odila leise, »er kann nur nicht Abschied nehmen. Jedes Bannstück, das seinen Zweck wiederfindet, bringt ihn zur Ruhe. Auf den Nebelinseln liegt noch eine Windharfe.«',
              bindung: 2, stimmung: 1, fundstueck: 'eine Abschrift aus Odilas Chronik', geruecht: 'windharfe', schliesstAb: true,
            },
          },
          {
            text: 'Die Glockenguss-Skizzen studieren',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: '{name} stupst neugierig an die Zeichnungen. Odila nickt anerkennend und gibt euch eine Skizze mit – und den Hinweis auf eine Windharfe im Steinkreis der Nebelinseln.',
              bindung: 2.5, stimmung: 2, fundstueck: 'Odilas Zeichnung der sieben Bannstücke', geruecht: 'windharfe', schliesstAb: true,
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
              text: 'Ihr hebt das dritte Bannstück vorsichtig aus dem Kreis. Noch bleiben seine Saiten kalt – Odila wird wissen, wie auch dieser Bann einst gelöst wird.',
              bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckWindharfe', schliesstAb: true,
            },
          },
          {
            text: 'Den letzten Ton abwarten',
            ergebnis: {
              text: 'Ein stiller Windstoß lässt die Saiten noch einmal klar aufklingen. Dann nehmt ihr die Windharfe mit ins Gestüt für eure Sammlung.',
              bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckWindharfe', schliesstAb: true,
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
 * Die Szenen eines Abenteuers: je Station eine Ausflugsszene mit den Voraussetzungen der Kette (Gerücht bzw. vorige
 * Station abgeschlossen, dazu `braucht`) und Vorrang am Ziel. Folgt die nächste Station am selben Tag, nennt jede
 * abschließende Wahl sie als Folgeszene.
 */
export function abenteuerSzenen(def: AbenteuerDef): AusflugSzeneDef[] {
  return def.stationen.map((station, i): AusflugSzeneDef => {
    const kette: AusflugVoraussetzung = i === 0
      ? { art: 'geruecht', geruecht: def.geruecht }
      : { art: 'abgeschlossen', szene: def.stationen[i - 1]!.id };
    const naechste = def.stationen[i + 1];
    const mitFolge = (w: AusflugWahlDef): AusflugWahlDef => (naechste?.amSelbenTag && w.ergebnis.schliesstAb
      ? { ...w, ergebnis: { ...w.ergebnis, folge: naechste.id } }
      : w);
    return {
      id: station.id, ziel: station.ziel, titel: station.titel, text: station.text, nurUeberSpur: true,
      ...(station.passtZu ? { passtZu: station.passtZu } : {}),
      voraussetzungen: [kette, ...(station.braucht ?? []).map((gegenstand): AusflugVoraussetzung => ({ art: 'gegenstand', gegenstand }))],
      wahl: bildeWahlenAb(station.wahl, mitFolge),
    };
  });
}
