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
              bindung: 5, stimmung: 2, besonderesFundstueck: 'wilddrachenhorn', schliesstAb: true,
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
      id: station.id, ziel: station.ziel, titel: station.titel, text: station.text, vorrang: true,
      ...(station.passtZu ? { passtZu: station.passtZu } : {}),
      voraussetzungen: [kette, ...(station.braucht ?? []).map((gegenstand): AusflugVoraussetzung => ({ art: 'gegenstand', gegenstand }))],
      wahl: bildeWahlenAb(station.wahl, mitFolge),
    };
  });
}
