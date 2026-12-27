/**
 * Vorhaben der Jahreszeit (ADR 0062, drachenleben.md): Zu Beginn jeder Jahreszeit stehen zwei feste Vorhaben und die der
 * Jahreszeit zur Wahl, der Spieler nimmt sich eines vor. Es wirkt jede Woche bis zum Ende der Jahreszeit und schließt
 * mit einem Brief. Ein neues Vorhaben ist ein Eintrag in dieser Tabelle, solange die vorhandenen Wirkungen reichen.
 *
 * Platzhalter in den Texten: `{name}` und `{er}`/`{ihn}`/`{ihm}` des Drachen (`fuelleText`), beim Winterbesuch `{halter}`. Hinter `|`
 * steht, was die Aufnahme sagt (`SPRECHWORTE`).
 * Zahlen: Startwerte, abgestimmt mit der Langzeit-Probe.
 */
import type { Beschaeftigung, Jahreszeit } from '../typen.ts';

export type VorhabenId =
  | 'kennenlernen' | 'wanderzeit'
  | 'jungenzeit' | 'fruehjahrsputz'
  | 'badetage' | 'flugsommer'
  | 'grosseSchau' | 'spurensuche'
  | 'feuergeschichten' | 'winterbesuch';

/**
 * Für wen ein Vorhaben ist. Der Spieler wählt einen Drachen bei `drache` (jeder eigene), `startbereiter` (alt genug für
 * Starts, nicht im Ruhestand), `flieger` (startbereit und flugfähig) und `vermittelter` (lebt bei einem Halter);
 * `alle`, `junge` und `gestuet` (niemand Bestimmtes) brauchen keine Wahl.
 */
export type VorhabenFuer = 'drache' | 'startbereiter' | 'flieger' | 'vermittelter' | 'alle' | 'junge' | 'gestuet';

/** Was ein Vorhaben jede Woche mit jedem Drachen tut, dem es gilt. */
export interface VorhabenWochenwirkung {
  /** Bindung (Grundwert vor Phasen- und Dämpfungsfaktor). */
  readonly bindung?: number;
  /** Glanz; `bis` über 1 ist Hochglanz: mehr, als Futter und Pflege schaffen, danach klingt er in wenigen Wochen ab. */
  readonly glanz?: { readonly zuwachs: number; readonly bis: number };
  readonly praesentation?: number;
  readonly stimmung?: number;
  /** Zusätzliche Prägung durch Zuwendung in der Jugend. */
  readonly praegung?: number;
}

export interface VorhabenDef {
  readonly id: VorhabenId;
  readonly name: string;
  /** Ein Satz, höchstens 20 Wörter: was man tut und was es bringt. */
  readonly beschreibung: string;
  /** Jahreszeit, in der es zur Wahl steht; `null`: in jeder. */
  readonly jahreszeit: Jahreszeit | null;
  readonly fuer: VorhabenFuer;
  readonly jeWoche: VorhabenWochenwirkung;
  /** Zuschlag auf die Wirkung des Trainings (0,3 = 30 % mehr). */
  readonly training?: number;
  /** Solange es läuft, führt der Drache auf freien Ausflügen zu einer Szene, die das Gestüt noch nicht erlebt hat. */
  readonly spur?: true;
  /** Ruf am Ende der Jahreszeit. */
  readonly ruf?: number;
  /** Zusätzliche besondere Tage in dieser Jahreszeit. */
  readonly besondereTage?: number;
  /** Am Ende zeigt der Drache sicher eine unbekannte Eigenheit oder Vorliebe. */
  readonly deckAuf?: true;
  /** Mit dieser Lieblingsbeschäftigung wirkt es stärker (Faktor auf `jeWoche.bindung` und `training`), und sie kommt dabei heraus. */
  readonly vorliebe?: { readonly beschaeftigung: Beschaeftigung; readonly faktor: number };
  /** Brief am Ende der Jahreszeit; `folgen` stehen darunter. */
  readonly abschluss: { readonly betreff: string; readonly text: string; readonly folgen: readonly string[] };
}

export const VORHABEN: Readonly<Record<VorhabenId, VorhabenDef>> = {
  kennenlernen: {
    id: 'kennenlernen', name: 'Kennenlernen', jahreszeit: null, fuer: 'drache',
    beschreibung: 'Verbringe viel Zeit mit einem Drachen, und am Ende kennst du eine Eigenheit oder Vorliebe mehr.',
    jeWoche: { bindung: 6, stimmung: 1 }, deckAuf: true,
    abschluss: {
      betreff: 'Zeit mit {name}',
      text: 'Du hast {name|deinen Drachen} in den letzten Wochen oft besucht, manchmal nur, um zuzusehen. Jetzt merkt {er} schon am Schritt, dass du kommst.',
      folgen: ['Mehr Bindung mit {name}'],
    },
  },
  wanderzeit: {
    id: 'wanderzeit', name: 'Wanderzeit', jahreszeit: null, fuer: 'gestuet',
    beschreibung: 'Halte dir Zeit für unterwegs frei und gewinne einen besonderen Tag.',
    jeWoche: {}, besondereTage: 1,
    abschluss: {
      betreff: 'Die Wanderstiefel stehen wieder im Flur',
      text: 'Deine Stiefel sind durchgelaufen, und in den Satteltaschen fand ich noch Tannennadeln. Ich habe alles geputzt und eingefettet.',
      folgen: [],
    },
  },
  jungenzeit: {
    id: 'jungenzeit', name: 'Zeit für die Jungen', jahreszeit: 'fruehling', fuer: 'junge',
    beschreibung: 'Kümmere dich um alle Jungtiere, um sie an dich zu binden und ihr Wesen zu prägen.',
    jeWoche: { bindung: 5, stimmung: 1, praegung: 1.2 },
    abschluss: {
      betreff: 'Die Jungen laufen dir nach',
      text: 'Seit du so viel Zeit mit den Jungen verbringst, laufen sie dir über den ganzen Hof nach. Neulich saß eines in der Futterkammer und wartete auf dich.',
      folgen: ['Mehr Bindung mit den Jungtieren'],
    },
  },
  fruehjahrsputz: {
    id: 'fruehjahrsputz', name: 'Frühjahrsputz', jahreszeit: 'fruehling', fuer: 'alle',
    beschreibung: 'Bring den ganzen Stall auf Hochglanz, damit sich alle Drachen wohlfühlen und besser zeigen.',
    jeWoche: { bindung: 2, stimmung: 1, glanz: { zuwachs: 0.03, bis: 1.05 }, praesentation: 0.01 },
    abschluss: {
      betreff: 'Der Stall ist sauber',
      text: 'Kein Spinnennetz hängt mehr im Stall, und jede Kralle ist gefeilt. Ein paar Drachen haben beim Schrubben mitgeholfen, die anderen haben im Eimer gebadet.',
      folgen: ['Hochglanz für ein paar Wochen', 'Mehr Präsentation für alle Drachen'],
    },
  },
  badetage: {
    id: 'badetage', name: 'Badetage', jahreszeit: 'sommer', fuer: 'drache',
    beschreibung: 'Geh oft mit einem Drachen an den See für viel Bindung, besonders wenn er gern schwimmt.',
    jeWoche: { bindung: 13, stimmung: 1 }, vorliebe: { beschaeftigung: 'schwimmen', faktor: 1.5 },
    abschluss: {
      betreff: 'Ein Sommer am See mit {name}',
      text: 'Den ganzen Sommer kamt ihr nass vom See zurück, du und {name}. Der Steg hat gelitten, aber den repariere ich gern.',
      folgen: ['Viel mehr Bindung mit {name}'],
    },
  },
  flugsommer: {
    id: 'flugsommer', name: 'Flugsommer', jahreszeit: 'sommer', fuer: 'flieger',
    beschreibung: 'Flieg oft mit einem Drachen für stärkeres Training, besonders wenn er gern fliegt.',
    jeWoche: { bindung: 5, stimmung: 1 }, training: 0.3, vorliebe: { beschaeftigung: 'fliegen', faktor: 1.5 },
    abschluss: {
      betreff: 'Ein Sommer über den Feldern',
      text: 'Die Bauern grüßen schon, wenn dein Schatten und der von {name|deinem Drachen} über die Felder ziehen. {Er} ist in diesem Sommer kräftiger geworden.',
      folgen: ['Mehr Fortschritt im Training für {name}'],
    },
  },
  grosseSchau: {
    id: 'grosseSchau', name: 'Große Schau', jahreszeit: 'herbst', fuer: 'startbereiter',
    beschreibung: 'Bereite einen Drachen auf die Schau vor, damit er glänzt und sich besser zeigt.',
    jeWoche: { bindung: 5, stimmung: 1, glanz: { zuwachs: 0.08, bis: 1.15 }, praesentation: 0.02 },
    abschluss: {
      betreff: '{name} glänzt',
      text: 'Wir haben {name|deinen Drachen} so oft poliert, dass sich die Hühner in den Schuppen spiegeln. {Er} hält inzwischen von selbst still, sobald ich mit der Bürste komme.',
      folgen: ['Hochglanz für ein paar Wochen', 'Mehr Präsentation für {name}'],
    },
  },
  spurensuche: {
    id: 'spurensuche', name: 'Spurensuche', jahreszeit: 'herbst', fuer: 'drache',
    beschreibung: 'Lass dich auf Ausflügen von einem Drachen führen und erlebe mit ihm Neues.',
    jeWoche: { bindung: 4, stimmung: 1 }, spur: true, vorliebe: { beschaeftigung: 'graben', faktor: 1.5 },
    abschluss: {
      betreff: 'Immer der Nase nach',
      text: '{name} hat dich in diesem Herbst auf Wege geführt, die ich noch nie gesehen habe. Eure Spuren reichen bis hinter den Wald.',
      folgen: ['Mehr Bindung mit {name}'],
    },
  },
  feuergeschichten: {
    id: 'feuergeschichten', name: 'Geschichten am Feuer', jahreszeit: 'winter', fuer: 'alle',
    beschreibung: 'Erzähle abends am Feuer, und alle Drachen kommen dir etwas näher.',
    jeWoche: { bindung: 5, stimmung: 1 },
    abschluss: {
      betreff: 'Der Winter am Feuer',
      text: 'Jeden Abend lagen sie um das Feuer und hörten dir zu. Als du gestern nicht kamst, haben sie noch lange zur Tür gesehen.',
      folgen: ['Etwas mehr Bindung mit allen Drachen'],
    },
  },
  winterbesuch: {
    id: 'winterbesuch', name: 'Winterbesuch', jahreszeit: 'winter', fuer: 'vermittelter',
    beschreibung: 'Besuche einen Drachen bei einem Halter und mach dir damit einen Namen.',
    jeWoche: {}, ruf: 1,
    abschluss: {
      betreff: 'Wiedersehen mit {name}',
      text: '{name} hat dich schon am Tor erkannt und wollte dich gar nicht mehr gehen lassen. {halter|Sein Halter} lässt dich grüßen und hat dir diesen Brief mitgegeben, damit du an den Tag denkst.',
      folgen: [],
    },
  },
};

export const VORHABEN_TEXTE = {
  /** Zusatz im Brief, wenn die Lieblingsbeschäftigung zum Vorhaben passt. */
  entdeckt: 'Dabei hast du etwas entdeckt: {entdeckung}',
  nichtsNeues: 'Ein Geheimnis hat {name} nicht mehr vor dir.',
  /** Eintrag im Lebensbuch des besuchten Drachen. */
  besuchLebensbuch: 'Bekommt im Winter Besuch vom {gestuet}.',
  hoert: 'Dein Vorhaben endet damit.',
} as const;
