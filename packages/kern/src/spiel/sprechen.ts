/**
 * Sprachausgabe (ADR 0059): Zu einem Text gehört eine feste Aufnahme, gesprochen von einer Stimme. Der Kern sagt nur,
 * welche Aufnahme zu einem Text gehört (`aufnahmeId`); Dateien und Abspielen sind Sache der App.
 *
 * Die Kennung ist eine Prüfsumme aus Stimme und Sprechfassung. Ändert sich ein Text, passt die alte Aufnahme nicht
 * mehr dazu: Das Spiel bleibt dort still, und ein Test der App nennt die fehlende und die überzählige Aufnahme.
 */
import { SPRECHWORTE, type StimmeId } from './daten/stimmen.ts';

/** Ein Text, wie er in den Daten steht (mit Platzhaltern), und wer ihn spricht. */
export interface Sprechtext {
  readonly stimme: StimmeId;
  readonly text: string;
}

/** Aufnahmen eines Texts in der Reihenfolge, in der sie gesprochen werden. */
export type Aufnahmen = readonly string[];

/**
 * Die Sprechfassung einer Vorlage: Platzhalter werden zu dem, was im Platzhalter hinter `|` steht, sonst zum Wort aus
 * `SPRECHWORTE`, am Satzanfang groß. Wirft bei einem Platzhalter ohne Sprechwort.
 */
export function sprechfassung(text: string): string {
  return text.replace(/\{(\w+)(?:\|([^}]*))?\}/g, (ganz, k: string, wort: string | undefined, stelle: number) => {
    const w = wort ?? SPRECHWORTE[k];
    if (w === undefined) throw new Error(`Kein Sprechwort für ${ganz}`);
    return /(^|[.!?…]“?\s+|„|\n)$/.test(text.slice(0, stelle)) ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  });
}

/** Kennung der Aufnahme zu einem Text (Prüfsumme, 53 Bit). */
export function aufnahmeId(s: Sprechtext): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const z of `${s.stimme}\n${sprechfassung(s.text)}`) {
    const c = z.codePointAt(0)!;
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, '0');
}

/** Kennungen mehrerer Texte hintereinander. */
export function aufnahmen(texte: readonly Sprechtext[]): Aufnahmen {
  return texte.map(aufnahmeId);
}
