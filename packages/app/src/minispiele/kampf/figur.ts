/**
 * Die Kampffiguren: die schmale Schicht zwischen dem Kampf und der Darstellung. Das Spiel sagt je Zustand, welche
 * Bewegung es braucht (`Bewegungswunsch`: Ansage mit grobem und feinem Zeichen, Ausführung eines Kommandos, Konter,
 * getroffen, Jubel, Verbeugen), und die Figur zeichnet sie samt den Bändern, die noch hängen, und dem, das gerade
 * abreißt. Nur diese Datei kennt die Bewegungen der Darstellung (`kampfStellung`, `kampfPaar`, Bänder an der Figur).
 *
 * Beide Drachen stehen im selben Maßstab (ein Funkendrache ist kleiner als ein Glutdrache) und so weit auseinander, wie
 * `kampfPaar` sagt: Der Odem des kürzeren reicht hinüber, jeder Vorstoß bis an den Gegner.
 */
import type { Aussehen, FeinesZeichen, Kommando, Zeichen } from '@drachen/kern';
import { BAND_FALL, type BandSeite, KAMPF_BEWEGUNG, KAMPF_ZEICHEN, type KampfBewegung, kampfMasse, kampfPaar, kampfStellung, mische, weich } from '@drachen/darstellung';
import { type SpielFigur, type Teilesatz, drachenSpielFigur } from '../../lib/drachenbilder.ts';
import type { KampfGegner } from './gegner.ts';
import { BAND_REIHENFOLGE, type Band } from './texte.ts';

/** Was das Spiel von der Figur gerade sehen will. `t` (beim Zeichnen) zählt ab dem Beginn des Wunschs. */
export type Bewegungswunsch =
  | { readonly art: 'bereit' }
  /** Ansage: Haltung des groben Zeichens; das feine Zeichen kommt nach dem Anlauf dazu. */
  | { readonly art: 'ansage'; readonly zeichen: Zeichen; readonly fein: FeinesZeichen | null; /** Finte im Echtzeit-Kampf: die Haltung, aus der er umschwenkt. */ readonly aus?: Zeichen }
  | { readonly art: 'ausfuehrung'; readonly kommando: Kommando }
  /** Nach gelungenem Ausweichen: der Schweifhieb, der das Band holt. */
  | { readonly art: 'konter' }
  | { readonly art: 'getroffen' }
  | { readonly art: 'jubel' }
  | { readonly art: 'verbeugen' }
  /** K.-o.-Endhaltung (ADR 0036): erschöpft zu Boden gesunken. */
  | { readonly art: 'niedergesunken' };

/** Ein Band, das gerade abreißt: welches und seit wie vielen Sekunden. */
export interface Abriss {
  readonly band: Band;
  readonly seit: number;
}

export interface Kampffigur {
  /**
   * Rahmen der Figur in Ruhe und Ansage (logische Pixel, relativ zum Bodenpunkt, Blick nach rechts): für kleine Bilder
   * (Spickzettel). Vorstoß und Odem reichen darüber hinaus.
   */
  readonly rahmen: { readonly x: number; readonly y: number; readonly breite: number; readonly hoehe: number };
  /** Maul in der Grundstellung (logische Pixel, relativ zum Bodenpunkt, Blick nach rechts): dort keucht er. */
  readonly maul: readonly [number, number];
  /**
   * Zeichnet die Figur mit dem Bodenpunkt im Ursprung des Kontexts (Blick nach rechts; der Gegner wird vom Aufrufer
   * gespiegelt). `t`: Sekunden seit Beginn des Wunschs, `baender`: die noch hängen, `seite`: Farbe der Bänder,
   * `abriss`: ein Band, das gerade fällt.
   */
  zeichne(ctx: CanvasRenderingContext2D, wunsch: Bewegungswunsch, t: number, baender: readonly Band[], seite: BandSeite | null, abriss: Abriss | null): void;
}

export interface Kampfpaar {
  readonly eigen: Kampffigur;
  readonly gegner: Kampffigur;
  /** Abstand der Bodenpunkte (logische Pixel): links der eigene, rechts der Gegner. */
  readonly abstand: number;
  /**
   * So weit liegt die Mitte zwischen den Bodenpunkten rechts der Mitte des Paars (logische Pixel): Mit ihr steht das
   * Paar samt Schwänzen mittig, auch wenn ein Drache viel länger ist als der andere.
   */
  readonly versatz: number;
}

/** Platz des Paars auf der Bühne (logische Pixel): Breite beider Rahmen samt Abstand, Höhe über dem Boden. */
export interface FigurenPlatz {
  readonly breite: number;
  readonly hoehe: number;
}

/**
 * In diese Größe wird der größere Drache gemalt (logische Pixel der Bühne); der kleinere im selben Maßstab. Reicht der
 * Platz der Bühne für das Paar nicht, wird es verkleinert (`ladeKampfpaar`), nie vergrößert, damit die Figur scharf bleibt.
 */
const KAMPFFIGUR_GROESSE = { breite: 720, hoehe: 440 } as const;

/** So lange fliegt und fällt ein abgerissenes Band an der Figur; danach liegt es im Sand. */
export const BAND_FAELLT = BAND_FALL;

/** Wann eine Ausführung trifft (s ab ihrem Beginn): Der Echtzeit-Kampf streckt sie auf die Länge des Anlaufs. */
export const HOEHEPUNKT: Readonly<Record<Kommando, number>> = {
  vorstoss: KAMPF_BEWEGUNG.vorstoss.hoehepunkt, abwehr: KAMPF_BEWEGUNG.abwehr.hoehepunkt,
  ausweichen: KAMPF_BEWEGUNG.ausweichen.hoehepunkt, odem: KAMPF_BEWEGUNG.odem.hoehepunkt,
};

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
    case 'niedergesunken': return 'niedergesunken';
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
/** Übergang von einer Ansage in die andere, wenn eine Finte umschwenkt (Zeit der Bewegung). */
const UMSCHWENKEN = 0.3;

/** Eine Figur im gemeinsamen Maßstab `m` (logische Pixel je Welt-Einheit) mit der Weite ihres Vorstoßes (Welt). */
function alsKampffigur(sf: SpielFigur, m: number, weite: number): Kampffigur {
  const f = sf.figur.glieder;
  const b = sf.bild;
  // Die Figur ist in ihrem Rahmen mit ihrem eigenen Maßstab gemalt; hier auf den gemeinsamen gebracht.
  const s = m / b.massstab;
  // Weltursprung (Bodenpunkt) im Rahmen
  const ox = -b.welt.minX * b.massstab, oy = b.welt.maxY * b.massstab;
  const maul = kampfMasse(f).maul;
  return {
    rahmen: { x: -ox * s, y: -oy * s, breite: b.breite * s, hoehe: b.hoehe * s },
    maul: [maul[0] * m, -maul[1] * m],
    zeichne(ctx, w, t, haengen, seite, abriss) {
      let p = kampfStellung(f, bewegungFuer(w), t, { weite, fein: w.art === 'ansage' ? w.fein : null });
      if (w.art !== 'ansage' && w.art !== 'bereit' && t < UEBERGANG) p = mische(kampfStellung(f, 'kampfstand', t), p, weich(t / UEBERGANG));
      if (w.art === 'ansage' && w.aus && t < UMSCHWENKEN) p = mische(kampfStellung(f, w.aus, 1), p, weich(t / UMSCHWENKEN));
      p.band = bandZustand(haengen, abriss);
      ctx.save();
      ctx.scale(s, s);
      ctx.translate(-ox, -oy);
      sf.zeichne(ctx, p, seite ?? undefined);
      ctx.restore();
    },
  };
}

function ladeFigur(aussehen: Aussehen, teilesatz: Teilesatz): Promise<SpielFigur> {
  // Der Rahmen umfasst Grundstellung und Ansagen; Vorstoß und Odem dürfen über ihn hinaus (gezeichnet wird ohne Zuschnitt).
  return drachenSpielFigur(aussehen, {
    bewegungen: ['kampfstand', ...KAMPF_ZEICHEN],
    stand: { bewegung: 'kampfstand', t: 0 }, passend: KAMPFFIGUR_GROESSE, dichte: 2, teilesatz,
  });
}

/**
 * Lädt beide Kampffiguren und stellt sie im selben Maßstab auf (`kampfPaar`). Ein größerer Gegner (`massstab` > 1)
 * wird um diesen Faktor vergrößert; der Abstand wächst um die halbe Mehrgröße, damit beide sich weiter treffen. Passt
 * das Paar (beide Rahmen samt Abstand) nicht in den `platz`, wird es als Ganzes verkleinert.
 */
export async function ladeKampfpaar(eigen: Aussehen, gegner: Pick<KampfGegner, 'aussehen' | 'teilesatz' | 'massstab'>, platz: FigurenPlatz): Promise<Kampfpaar> {
  const [a, b] = await Promise.all([ladeFigur(eigen, 'lebend'), ladeFigur(gegner.aussehen, gegner.teilesatz)]);
  const paar = kampfPaar(a.figur.glieder, b.figur.glieder);
  const f = gegner.massstab;
  const aufstellen = (m: number) => {
    const e = alsKampffigur(a, m, paar.weite[0]), g = alsKampffigur(b, m * f, paar.weite[1]);
    const abstand = paar.abstand * m * (1 + f) / 2;
    // Der Gegner steht gespiegelt bei x = abstand.
    const links = Math.min(e.rahmen.x, abstand - g.rahmen.x - g.rahmen.breite);
    const rechts = Math.max(e.rahmen.x + e.rahmen.breite, abstand - g.rahmen.x);
    const hoehe = Math.max(-e.rahmen.y, -g.rahmen.y);
    return { eigen: e, gegner: g, abstand, versatz: abstand / 2 - (links + rechts) / 2, breite: rechts - links, hoehe };
  };
  const m = Math.min(a.bild.massstab, b.bild.massstab);
  const probe = aufstellen(m);
  const passt = Math.min(1, platz.breite / probe.breite, platz.hoehe / probe.hoehe);
  const { eigen: e, gegner: g, abstand, versatz } = passt < 1 ? aufstellen(m * passt) : probe;
  return { eigen: e, gegner: g, abstand, versatz };
}
