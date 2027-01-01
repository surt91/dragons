/**
 * Womit das Spiel entstanden ist: die eine Liste hinter dem Menü-Reiter „Über das Spiel“ (fenster/UeberTeil.svelte).
 * Nur was im fertigen Spiel steckt, keine Hilfsmittel der Pipeline. `test/mitwirkung.test.ts` gleicht sie mit den
 * Herkunftsdateien der Bilder, den Schriften und den Bibliotheken ab.
 */
import mit from '../lizenzen/mit.txt?raw';
import ofl from '../lizenzen/ofl-1.1.txt?raw';

export interface Beitrag {
  bereich: string;
  /** Wer oder was es gemacht hat */
  womit: string;
  /** Ein Satz dazu, falls er etwas sagt, das der Name nicht verrät */
  dazu?: string;
}

export const BEITRAEGE: readonly Beitrag[] = [
  { bereich: 'Idee und Auswahl', womit: 'von Menschenhand' },
  { bereich: 'Bilder', womit: 'Nano Banana (Google Gemini), Qwen-Image 2.1', dazu: 'Qwen-Image ist nur für nicht kommerzielle Nutzung frei.' },
  { bereich: 'Drachen und Eier', womit: 'das Spiel selbst', dazu: 'Es setzt jeden Drachen nach seinen Genen aus gemalten Teilen zusammen.' },
  { bereich: 'Stimmen', womit: 'Qwen3-TTS', dazu: 'Alle Stimmen sind künstlich, dahinter stehen keine echten Sprecher.' },
  { bereich: 'Geräusche', womit: 'Stable Audio 3', dazu: 'Powered by Stability AI. Raumklang, Klicks und Kampftöne erzeugt das Spiel selbst.' },
  { bereich: 'Musik', womit: 'Google Lyria (über Gemini)' },
  { bereich: 'Programm und Texte', womit: 'mit Hilfe von Claude Code und Antigravity' },
];

/** Das Spiel selbst: Lizenz des Codes und wo er steht (LIZENZEN.md im Wurzelordner). Die AGPL verlangt, dass Spieler ihn finden. */
export const QUELLTEXT = {
  lizenz: 'GNU AGPL, Version 3',
  adresse: 'https://github.com/surt91/dragons',
  ausnahme: 'Bilder, Stimmen, Geräusche und Musik sind davon ausgenommen und nicht zur Weiterverwendung freigegeben.',
} as const;

export interface Lizenz {
  name: string;
  /** Wofür sie gilt, mit Namen, wie sie im Lizenztext stehen */
  gilt: readonly string[];
  text: string;
}

export const LIZENZEN = {
  schriften: {
    name: 'SIL Open Font License 1.1',
    gilt: ['EB Garamond', 'IM Fell English', 'IM Fell English SC', 'Fraunces', 'Atkinson Hyperlegible Next'],
    text: ofl,
  },
  technik: { name: 'MIT-Lizenz', gilt: ['Svelte', 'clsx'], text: mit },
} as const satisfies Record<string, Lizenz>;
