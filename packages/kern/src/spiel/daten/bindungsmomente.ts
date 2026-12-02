/**
 * Bindungsmomente (ADR 0013, drachenleben.md): Beim ersten Erreichen von „Verbunden“ und „Seelenband“ gibt es eine
 * kurze Szene (Erzählung, höchstens etwa 60 Wörter, ADR 0016) und eine neue Möglichkeit – Reiten (weitere
 * Ausflugsziele) bzw. Begleiten auf dem Hof. Die Möglichkeit steht als Folge unter dem Brief, nicht in der Szene.
 * Die Szene passt zum Wesen des Drachen (stärkster Wesenszug, sonst `freundlich`). Platzhalter wie bei den Ausflügen.
 */
import type { WesenZug } from './ausfluege.ts';

export type MomentWesen = WesenZug | 'freundlich';

export interface BindungsmomentDef {
  readonly titel: string;
  readonly szenen: Readonly<Record<MomentWesen, string>>;
}

export const BINDUNGSMOMENTE: Readonly<Record<'verbunden' | 'seelenband', BindungsmomentDef>> = {
  verbunden: {
    titel: '{name} und du: Verbunden',
    szenen: {
      mutig: 'Am Abend willst du die Stalltür schließen. Da stellt sich {name} dir in den Weg und stupst dich an. '
        + 'Erst als du dich neben {ihn} ins Stroh setzt, gibt {er} Ruhe. Mutig war {name} schon immer. Jetzt will {er} es mit dir zusammen sein.',
      vorsichtig: '{name} hat sich lange Zeit gelassen. Heute kommt {er} zum ersten Mal von selbst zu dir. '
        + 'Ganz vorsichtig legt {er} den Kopf in deine Hände. Du hältst still, bis {er} die Augen schließt.',
      gelassen: 'Beim Abendfüttern bleibt {name} einfach neben dir liegen, statt zum Trog zu gehen. '
        + 'Ihr schaut zu, wie die Sonne hinter den Hügeln versinkt. Mehr braucht es nicht.',
      ungestuem: '{name} stürmt über die Koppel auf dich zu. Im letzten Moment bremst {er} und wirft dich trotzdem fast um. '
        + 'Dann schiebt {er} dir den Kopf unter den Arm und brummt. So stürmisch hat noch keiner Freundschaft geschlossen.',
      ehrgeizig: 'Nach dem Training wartet {name} am Gatter. {Er} schaut dich an, als wolle {er} fragen: Und, war das gut? '
        + 'Du lobst {ihn}, und {er} reckt stolz den Hals. Von jetzt an trainiert ihr füreinander.',
      neugierig: '{name} hat dir heimlich die Mütze genommen und bringt sie zurück. Darin liegt ein Tannenzapfen. Ein Geschenk! '
        + 'Du stellst ihn aufs Fensterbrett im Kontor. Seitdem schaut {name} jeden Tag nach, ob er noch da ist.',
      freundlich: 'Heute Morgen wartet {name} schon am Gatter, bevor du den Hof betrittst. '
        + 'Als du näher kommst, brummt {er} leise. Dann legt {er} dir den Kopf auf die Schulter.',
    },
  },
  seelenband: {
    titel: '{name} und du: Seelenband',
    szenen: {
      mutig: 'In der Nacht weckt dich ein Geräusch. {name} hat die Stalltür aufgeschoben und schläft unter deinem Fenster. '
        + 'Am Morgen folgt {er} dir zum Brunnen, zum Kontor und zurück. Wo du bist, will {name} jetzt auch sein.',
      vorsichtig: 'Ein kalter Wind fegt über den Hof. Da legt {name} einen Flügel um dich. '
        + 'Früher hat {er} sich hinter der Boxwand versteckt. Heute beschützt {er} dich.',
      gelassen: '{name} hat sich einen Platz neben der Bank vor dem Haus gesucht. '
        + 'Dort liegt {er} jeden Abend, wenn du den Tag beschließt. Worte braucht ihr keine mehr.',
      ungestuem: 'Heute trägt dich {name} über den ganzen Hof, ohne dass du darum bittest. Vor der Haustür setzt {er} dich ab. '
        + 'Seitdem folgt {er} dir auf Schritt und Tritt. Stürmisch wie eh und je, aber nie mehr ohne dich.',
      ehrgeizig: 'Nach dem Festtag lässt {name} den Pokal links liegen und kommt zuerst zu dir. '
        + '{Er} will nicht mehr den Preis gewinnen, sondern dein Lächeln. Seit heute weicht {er} dir nicht mehr von der Seite.',
      neugierig: '{name} weiß jetzt, wie man die Kontortür öffnet. Jeden Morgen sitzt {er} neben dir, während du die Post liest. '
        + 'Manchmal schnuppert {er} an einem Brief, als wolle {er} mitlesen.',
      freundlich: 'Wohin du auch gehst, {name} geht mit: zum Bruthaus, zum Brunnen, zum Tor. '
        + 'Die Leute im Dorf sagen, so ein Band gibt es nur einmal im Leben.',
    },
  },
};

/**
 * Die neue Möglichkeit nach dem Moment: kurze Zeilen für `Brief.folgen` (nicht im Brieftext). `reiten` bzw.
 * `reitenSpaeter` stehen zusammen mit `ziele`, `begleiten` allein.
 */
export const BINDUNGSMOMENT_MOEGLICHKEIT = {
  reiten: 'Reiten möglich',
  reitenSpaeter: 'Reiten, sobald {name} erwachsen ist',
  ziele: 'Neue Ausflugsziele: {ziele}',
  begleiten: '{name} begleitet dich auf dem Hof',
} as const;

/** Absender des Briefs mit der Szene. */
export const BINDUNGSMOMENT_ABSENDER = 'Aus dem Lebensbuch';
