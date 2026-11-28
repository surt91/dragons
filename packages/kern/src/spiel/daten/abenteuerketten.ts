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
        text: 'Auf dem Sims im Schacht sitzt das kleine Uhuküken und sträubt seine Daunen. Der alte Uhu auf dem Brunnenrand verfolgt jede Bewegung.',
        amSelbenTag: true,
        passtZu: { wesen: ['mutig', 'gelassen'] },
        wahl: [
          {
            text: 'Den Brunneneimer hinablassen',
            ergebnis: {
              text: 'Ihr kurbelt den Eimer hinab und lockt das Junge hinein. Oben flattert es ins Nestloch zurück. Die Ziegenhirtin glaubt kein Wort, schenkt aber Ziegenkäse.',
              bindung: 2, stimmung: 2, fundstueck: 'eine Uhufeder aus dem Burgbrunnen', schliesstAb: true,
            },
          },
          {
            text: 'Selbst hinabsteigen',
            voraussetzungen: [{ art: 'gegenstand', gegenstand: 'seil' }],
            ergebnis: {
              text: 'Am Seil steigst du kurz auf den Sims und setzt das Küken behutsam ins Nestloch zurück. Der Uhu schnappt leise mit dem Schnabel.',
              bindung: 2.5, stimmung: 1, fundstueck: 'eine Uhufeder aus dem Burgbrunnen', schliesstAb: true,
            },
          },
          {
            text: '{name} hinabklettern lassen',
            oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 55 },
            ergebnis: {
              text: '{name} klettert geschmeidig an den Steinen hinab, hebt das Küken sacht am Nacken ins Nest zurück und springt federnd wieder heraus.',
              bindung: 3, stimmung: 2, fundstueck: 'eine Uhufeder aus dem Burgbrunnen', beiname: 'geisterschreck', schliesstAb: true,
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
              text: 'Im Dunkeln siehst du es klar: Die Lichter stehen wie eine Kette dort, wo der Boden trägt – geradewegs bis zu Till auf dem Buckel.',
              bindung: 2.5, stimmung: 2, schliesstAb: true,
            },
          },
          {
            text: '{name} still stehen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
            ergebnis: {
              text: 'Ein Licht setzt sich auf das Horn von {name}, bald sind es zwanzig. Ruhig geht {er} voran, und Till fängt auf seinem Buckel an zu lachen.',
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
              bindung: 2, stimmung: 2, fundstueck: 'ein Glasprisma aus Großvaters Karren', erschoepfung: 0.04, schliesstAb: true,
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
              bindung: 2.5, stimmung: 2, fundstueck: 'ein Glasprisma aus Großvaters Karren', schliesstAb: true,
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
              text: 'Heute ist der Hang zu steil. Ihr rastet am kühlen Wasser und hebt euch den zweiten Brief für das nächste Mal auf.',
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
        text: 'Im Hafen von Salzhafen löst Kapitänin Wiebke Strand eben die Leinen ihres Kutters. Der dritte Brief – von Postmeister Fritz selbst – liegt noch in der Tasche.',
        passtZu: { wesen: ['ehrgeizig', 'mutig'], beschaeftigung: ['fliegen'] },
        wahl: [
          {
            text: 'Vom Steg aus rufen',
            ergebnis: {
              text: 'Die Kapitänin wendet noch einmal an den Steg, liest den Brief und schimpft nebenbei über den Netzdieb. Postmeister Fritz schenkt euch die Tasche.',
              bindung: 2, stimmung: 1, besonderesFundstueck: 'posttasche', geruecht: 'netzdieb',
              brief: {
                absender: 'Postmeister Fritz, Wegscheid', betreff: 'Die erste Drachenpost',
                text: 'Der Brief ist angekommen, und die Antwort auch. Sie hat Ja gesagt – zum Tanz jedenfalls. Dreißig Jahre lang habe ich gesagt, ein Drache trägt die Post besser als jedes Maultier. Die Tasche gehört deinem Drachen.',
              },
              schliesstAb: true,
            },
          },
          {
            text: 'Dem Kutter nachfliegen',
            probe: { art: 'disziplin', kulisse: 'brandung', schwierigkeit: 40 },
            ergebnis: {
              text: '{name} schießt über die Brandung und landet punktgenau auf dem Vorschiff! Wiebke lacht, schimpft über den Netzdieb und winkt zum Steg.',
              bindung: 2.5, stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 1 },
              besonderesFundstueck: 'posttasche', beiname: 'eilbote', geruecht: 'netzdieb',
              brief: {
                absender: 'Postmeister Fritz, Wegscheid', betreff: 'Die erste Drachenpost',
                text: 'Der Brief ist angekommen, und die Antwort auch. Sie hat Ja gesagt – zum Tanz jedenfalls. Dreißig Jahre lang habe ich gesagt, ein Drache trägt die Post besser als jedes Maultier. Die Tasche gehört deinem Drachen.',
              },
              schliesstAb: true,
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
              text: 'Mühelos überholt {name} die Möwen und senkt sich sanft vor das Ruder der Kapitänin. Zwischen Lachen und Schimpfen über den Netzdieb nimmt sie den Brief.',
              bindung: 3, stimmung: 2, besonderesFundstueck: 'posttasche', beiname: 'eilbote', geruecht: 'netzdieb',
              brief: {
                absender: 'Postmeister Fritz, Wegscheid', betreff: 'Die erste Drachenpost',
                text: 'Der Brief ist angekommen, und die Antwort auch. Sie hat Ja gesagt – zum Tanz jedenfalls. Dreißig Jahre lang habe ich gesagt, ein Drache trägt die Post besser als jedes Maultier. Die Tasche gehört deinem Drachen.',
              },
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
        text: 'Der Mond glitzert auf dem stillen Wasser am Steg von Salzhafen. Reusen und Netze hängen am Geländer. Plötzlich kräuselt sich die Oberfläche.',
        passtZu: { wesen: ['neugierig', 'vorsichtig'], beschaeftigung: ['schwimmen'] },
        wahl: [
          {
            text: 'Eine Glaskugel auslegen',
            ergebnis: {
              text: 'Kaum rollt die grüne Kugel am Stegrand, schießt ein schmaler Schatten durchs Wasser und zieht das nächste Netz mit sich hinaus.',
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
              text: '{name} gleitet lautlos ins kühle Meer und folgt dem pfeifenden Schatten bis an die Brandung der Klippen.',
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
        id: 'netzdieb-grotte',
        ziel: 'kueste',
        titel: 'Die Gezeitengrotte',
        text: 'Bei Ebbe steht die Grotte offen. Im Laternenlicht hängt die Decke voller Glaskugeln in gestohlenen Netzen. Im Becken liegt ein junger Seedrache mit Flossen und faucht Blasen.',
        braucht: ['laterne'],
        passtZu: { wesen: ['neugierig', 'gelassen'] },
        wahl: [
          {
            text: 'Die Netze abnehmen',
            ergebnis: {
              text: 'Du schneidest die Netze los und lässt ihm die Kugeln. Die Fischer zahlen Finderlohn – ganz froh macht er dich nicht.',
              gold: 20, bindung: 1, schliesstAb: true,
            },
          },
          {
            text: 'Einen Tausch anbieten',
            ergebnis: {
              text: 'Für deine blanke Gürtelschnalle schiebt der Kleine drei Netze herüber. Von nun an hängen die Fischer ihm jede Woche eine alte Kugel an den Steg.',
              bindung: 2.5, stimmung: 2, fundstueck: 'eine grüne Glaskugel aus der Gezeitengrotte', schliesstAb: true,
            },
          },
          {
            text: '{name} spielen lassen',
            oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
            ergebnis: {
              text: '{name} stupst eine Kugel ins Becken, der Kleine stupst zurück. Zum Abschied schenkt er {name} eine grüne Kugel; am Morgen hängen alle Netze ordentlich am Steg.',
              bindung: 3, stimmung: 2, fundstueck: 'eine grüne Glaskugel aus der Gezeitengrotte', beiname: 'gezeitenfreund', schliesstAb: true,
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
