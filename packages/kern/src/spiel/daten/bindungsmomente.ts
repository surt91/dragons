/**
 * Bindungsmomente (ADR 0013, drachenleben.md): Beim ersten Erreichen von „Verbunden“ und „Seelenband“ gibt es eine
 * kurze Szene und eine neue Möglichkeit – Reiten (weitere Ausflugsziele) bzw. Begleiten auf dem Hof.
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
      mutig: 'Als du am Abend die Stalltür schließen willst, stellt sich {name} dir in den Weg und stupst dich mit der Schnauze an. '
        + 'Erst als du dich neben {ihn} ins Stroh setzt, gibt {er} Ruhe. Mutig war {name} schon immer – jetzt will {er} es mit dir zusammen sein.',
      vorsichtig: '{name} hat sich lange Zeit gelassen. Heute kommt {er} zum ersten Mal von selbst zu dir, als du den Stall betrittst, '
        + 'und legt den Kopf ganz vorsichtig in deine Hände. Du hältst still, bis {er} die Augen schließt.',
      gelassen: 'Beim Abendfüttern bleibt {name} einfach neben dir liegen, statt zum Trog zu gehen. '
        + 'Ihr schaut gemeinsam zu, wie die Sonne hinter den Hügeln versinkt. Mehr braucht es nicht.',
      ungestuem: '{name} stürmt über die Koppel auf dich zu, bremst im letzten Moment und wirft dich trotzdem fast um. '
        + 'Dann schiebt {er} dir den Kopf unter den Arm und brummt. So stürmisch hat noch keiner Freundschaft geschlossen.',
      ehrgeizig: 'Nach dem Training wartet {name} am Gatter und schaut dich an, als wolle {er} fragen: Und, war das gut? '
        + 'Du lobst {ihn}, und {er} reckt stolz den Hals. Von jetzt an trainiert ihr füreinander.',
      neugierig: '{name} hat dir die Mütze stibitzt und bringt sie zurück – mit einem Tannenzapfen darin. Ein Geschenk! '
        + 'Du stellst den Zapfen aufs Fensterbrett im Kontor, und {name} schaut jeden Tag nach, ob er noch da ist.',
      freundlich: 'Heute Morgen wartet {name} schon am Gatter, bevor du überhaupt den Hof betrittst. '
        + 'Als du näher kommst, brummt {er} leise und legt dir den Kopf auf die Schulter.',
    },
  },
  seelenband: {
    titel: '{name} und du: Seelenband',
    szenen: {
      mutig: 'In der Nacht weckt dich ein Geräusch: {name} hat die Stalltür aufgeschoben und sich unter deinem Fenster zusammengerollt. '
        + 'Am Morgen folgt {er} dir zum Brunnen, zum Kontor und wieder zurück. Wo du bist, will {name} jetzt auch sein.',
      vorsichtig: 'Ein kalter Wind fegt über den Hof, und {name} legt einen Flügel um dich. '
        + 'Der scheue Drache, der sich früher hinter der Boxwand versteckt hat, beschützt jetzt dich.',
      gelassen: '{name} hat sich einen Platz neben der Bank vor dem Haus gesucht und liegt dort jeden Abend, wenn du den Tag beschließt. '
        + 'Worte braucht ihr keine mehr.',
      ungestuem: '{name} trägt dich heute über den ganzen Hof, ohne dass du darum gebeten hast, und setzt dich vor der Haustür ab. '
        + 'Seitdem begleitet {er} dich auf Schritt und Tritt – stürmisch wie eh und je, aber nie mehr ohne dich.',
      ehrgeizig: 'Nach dem Festtag lässt {name} den Pokal links liegen und kommt zuerst zu dir. '
        + 'Gewinnen will {er} nicht mehr den Preis, sondern dein Lächeln. Seit heute weicht {er} dir auf dem Hof nicht mehr von der Seite.',
      neugierig: '{name} hat herausgefunden, wie man die Kontortür öffnet, und sitzt jetzt jeden Morgen neben dir, während du die Post liest. '
        + 'Manchmal schnuppert {er} an einem Brief, als wolle {er} mitlesen.',
      freundlich: 'Wohin du auch gehst, {name} geht mit: zum Bruthaus, zum Brunnen, zum Tor. '
        + 'Die Leute im Dorf sagen, so ein Band gebe es nur einmal im Leben eines Züchters.',
    },
  },
};

/** Die neue Möglichkeit nach dem Moment (an die Szene angehängt). */
export const BINDUNGSMOMENT_MOEGLICHKEIT = {
  reiten: 'Neu: Du kannst {name} jetzt reiten. Auf Ausflügen erreicht ihr so weitere Ziele: {ziele}.',
  reitenSpaeter: 'Neu: Sobald {name} erwachsen ist, kannst du {ihn} reiten und auf Ausflügen weitere Ziele erreichen: {ziele}.',
  begleiten: 'Neu: {name} begleitet dich auf dem Hof.',
} as const;

/** Absender des Briefs mit der Szene. */
export const BINDUNGSMOMENT_ABSENDER = 'Aus dem Lebensbuch';
