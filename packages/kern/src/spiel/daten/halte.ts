/**
 * Halte für „Weiter“ (ADR 0013): Reihenfolge, Schwellen und Texte. Startwerte fürs Balancing.
 * Texte nach ADR 0016: ein Satz, höchstens zwölf Wörter, sagt, was ansteht.
 * Platzhalter in den Texten: `{name}`, `{festtag}`, `{meisterschaft}`, `{jahreszeit}`, `{jahr}`, `{geld}`, `{stufe}`.
 */
import type { HaltArt } from '../typen.ts';

export const HALTE = {
  /** Reihenfolge, wenn mehrere Anlässe zugleich halten (kleiner = zuerst gezeigt). */
  rang: {
    abschied: 0, bindungsmoment: 1, warnung: 2, schlupf: 3, kinderstube: 4, gelege: 6, namenGeben: 7, brief: 8,
    rivalenBegegnung: 8, verpaarung: 9, farbschlag: 12, festtag: 13, jahreszeit: 14, rueckkehr: 8, szenario: -1,
  } satisfies Readonly<Record<HaltArt, number>>,
  /** Warnung „Geld“: wenn die Truhe weniger als so viele Wochen der laufenden Kosten deckt (einmal je Jahreszeit). */
  geldWochen: 3,
  /** Gesehene Anlässe, die nicht mehr bestehen, vergisst das Spiel nach so vielen Wochen. */
  gedaechtnisWochen: 24,
  /** „Weiter“ läuft höchstens so viele Wochen am Stück (Sicherheitsgrenze; spätestens die Jahreszeit hält). */
  maxWochen: 24,
} as const;

export const HALT_TEXTE = {
  festtag: 'Festtag {festtag}: Wen meldest du an, wen führst du selbst?',
  meisterschaft: '{festtag} mit {meisterschaft}: Wer holt den Meistertitel?',
  jahreszeit: 'Der {jahreszeit} beginnt: Was nimmst du dir vor?',
  neuesJahr: 'Jahr {jahr} beginnt: Was nimmst du dir vor?',
  geld: 'Die Truhe wird leer: nur noch {geld} Gold.',
  notunterbringung: '{name} hat keine Box und steht in der Notunterbringung.',
  bindungsmoment: '{name} und du: {stufe}.',
  keinVorhaben: 'Für diese Jahreszeit hast du dir noch nichts vorgenommen.',
  abschied: '{name} ist zur Drachenruh geflogen.',
  rueckkehr: '{name} ist von der Expedition zurück.',
  rivalenBegegnung: 'Du bist {zuechter} aus {gestuet} begegnet.',
} as const;
