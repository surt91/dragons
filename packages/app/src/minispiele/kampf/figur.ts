/**
 * Die Kampffigur: die schmale Schicht zwischen dem Kampf und der Darstellung. Das Spiel sagt je Zustand, welche Bewegung
 * es braucht (`Bewegungswunsch`: Ansage mit grobem und feinem Zeichen, Ausführung eines Kommandos, Konter, getroffen,
 * Jubel, Verbeugen), und die Figur zeichnet sie samt den Bändern, die noch hängen, und dem, das gerade abreißt. Nur diese
 * Datei kennt die Bewegungen der Darstellung (`kampfStellung`, `kampfMasse`, Bänder an der Figur).
 */
import type { Aussehen, FeinesZeichen, Kommando, Zeichen } from '@drachen/kern';
import { BAND_FALL, type BandSeite, type KampfBewegung, kampfMasse, kampfStellung, mische } from '@drachen/darstellung';
import { type SpielFigur, drachenSpielFigur } from '../../lib/drachenbilder.ts';
import { BAND_REIHENFOLGE, type Band } from './texte.ts';

/** Was das Spiel von der Figur gerade sehen will. `t` (beim Zeichnen) zählt ab dem Beginn des Wunschs. */
export type Bewegungswunsch =
  | { readonly art: 'bereit' }
  /** Ansage: Haltung des groben Zeichens; das feine Zeichen kommt nach dem Anlauf dazu. */
  | { readonly art: 'ansage'; readonly zeichen: Zeichen; readonly fein: FeinesZeichen | null }
  /** Ausführung; `luecke`: Abstand (logische Pixel) bis zur Vorderseite des Gegners, so weit reicht der Vorstoß. */
  | { readonly art: 'ausfuehrung'; readonly kommando: Kommando; readonly luecke: number }
  /** Nach gelungenem Ausweichen: der Schweifhieb, der das Band holt. */
  | { readonly art: 'konter' }
  | { readonly art: 'getroffen' }
  | { readonly art: 'jubel' }
  | { readonly art: 'verbeugen' };

/** Ein Band, das gerade abreißt: welches und seit wie vielen Sekunden. */
export interface Abriss {
  readonly band: Band;
  readonly seit: number;
}

export interface Kampffigur {
  /** Größe des Rahmens (logische Pixel); die Figur blickt nach rechts. */
  readonly breite: number;
  readonly hoehe: number;
  /** Bodenpunkt im Rahmen (Mitte zwischen den Füßen). */
  readonly boden: readonly [number, number];
  /** Vorderster Punkt in der Grundstellung, waagrecht vom Bodenpunkt aus (logische Pixel). */
  readonly vorn: number;
  /**
   * Zeichnet die Figur in ihren Rahmen (0, 0)–(breite, hoehe). `t`: Sekunden seit Beginn des Wunschs, `baender`: die
   * noch hängen, `seite`: Farbe der Bänder, `abriss`: ein Band, das gerade fällt.
   */
  zeichne(ctx: CanvasRenderingContext2D, wunsch: Bewegungswunsch, t: number, baender: readonly Band[], seite: BandSeite, abriss: Abriss | null): void;
}

/** In diese Größe wird die Figur gemalt (logische Pixel der Bühne). */
export const KAMPFFIGUR_GROESSE = { breite: 380, hoehe: 230 } as const;

/** So lange fliegt und fällt ein abgerissenes Band an der Figur; danach liegt es im Sand. */
export const BAND_FAELLT = BAND_FALL;

/** Bewegung der Darstellung je Wunsch. */
function bewegungFuer(w: Bewegungswunsch): KampfBewegung {
  switch (w.art) {
    case 'bereit': return 'kampfstand';
    case 'ansage': return w.zeichen;
    case 'ausfuehrung': return w.kommando;
    case 'konter': return 'schweifhieb';
    case 'getroffen': return 'getroffen';
    case 'jubel': return 'jubel';
    case 'verbeugen': return 'aufgeben';
    default: return w satisfies never;
  }
}

/** Bänder in der Stellung: 0 = fest, sonst seit so vielen Sekunden abgerissen (lange her: weg). */
function bandZustand(haengen: readonly Band[], abriss: Abriss | null): Record<Band, number> {
  const z = {} as Record<Band, number>;
  for (const b of BAND_REIHENFOLGE) z[b] = haengen.includes(b) ? 0 : abriss?.band === b ? Math.max(1e-3, abriss.seit) : 1e6;
  return z;
}

/** Übergang aus der Ansage in eine Ausführung (Sekunden), damit die Figur nicht springt. */
const UEBERGANG = 0.18;

function alsKampffigur(sf: SpielFigur): Kampffigur {
  const { breite, hoehe, massstab } = sf.bild;
  const f = sf.figur.glieder;
  const boden: readonly [number, number] = [sf.bild.boden[0], sf.bild.boden[1]];
  const m = kampfMasse(f);
  // Der Bodenpunkt liegt in der Mitte der Standfläche (Welt), von dort zählt die Vorderseite.
  const vorn = (m.vorn - (m.stand[0] + m.stand[1]) / 2) * massstab;
  return {
    breite, hoehe, boden, vorn,
    zeichne(ctx, w, t, haengen, seite, abriss) {
      const weite = w.art === 'ausfuehrung' ? Math.max(0, m.vorn + w.luecke / massstab - m.stossOhneWeite) : undefined;
      const fein = w.art === 'ansage' ? w.fein : null;
      let p = kampfStellung(f, bewegungFuer(w), t, { weite, fein });
      if (w.art !== 'ansage' && w.art !== 'bereit' && t < UEBERGANG) p = mische(kampfStellung(f, 'kampfstand', t), p, t / UEBERGANG);
      p.band = bandZustand(haengen, abriss);
      sf.zeichne(ctx, p, seite);
    },
  };
}

/** Lädt die Kampffigur eines Drachen (Papierfigur der Darstellung in den Bewegungen des Kampfs). */
export function ladeKampffigur(aussehen: Aussehen): Promise<Kampffigur> {
  return drachenSpielFigur(aussehen, {
    // Der Rahmen umfasst Grundstellung und Ansagen; Vorstoß und Odem dürfen über ihn hinaus (gezeichnet wird ohne Zuschnitt).
    bewegungen: ['kampfstand', 'ducken', 'zurueckweichen', 'schweifHeben', 'luftholen'],
    stand: { bewegung: 'kampfstand', t: 0 }, passend: KAMPFFIGUR_GROESSE, dichte: 2,
  }).then(alsKampffigur);
}
