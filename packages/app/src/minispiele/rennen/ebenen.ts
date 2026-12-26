/**
 * Gemalte, nahtlos kachelbare Parallax-Ebenen der Rennen als Daten (P8): ein Ebenen-Satz je Strecke. Die Festtagsrennen
 * haben je Rennklasse und Jahreszeit einen Satz (`FESTTAG_EBENEN`), die Renn-Proben wählen ihren Satz je Ort (`PROBEN_STRECKE` in
 * `../proben.ts`). Bilder entstehen in `werkzeuge/raeume/boden_parallax.py`, die Winterbilder daraus in
 * `rennen_winter.py`; geladen wird nur der gebrauchte Satz (`ladeSatz` in `zeichnen.ts`).
 * Rein, ohne DOM: Gezeichnet wird in `zeichnen.ts` (Flug) und `felspfad.ts` (Boden) mit `kachelEbenen` und
 * `zeichneStreckenStuecke`.
 */
import type { Jahreszeit, Rennklasse } from '@drachen/kern';
import type { BildId } from '../../raeume/typen.ts';

/** Eine Ebene: Bild, Parallax-Faktor zur Kamera, Lage und Größe im Spielfeld (960 × 540), Eigenbewegung in px/s. */
export interface ParallaxEbene {
  readonly bild: BildId;
  readonly faktor: number;
  readonly y: number;
  readonly b: number;
  readonly h: number;
  /** Eigenbewegung unabhängig von der Kamera (ziehende Wolken), px je Sekunde. */
  readonly drift?: number;
  /** Vor Start- und Zielstück (und im Flugrennen vor den Thermiksäulen) gezeichnet: der nahe Boden. */
  readonly vorne?: boolean;
  /**
   * Einmaliges Anfangsstück vor der gekachelten Ebene (Q9): beginnt bei `ab` (Ebenen-Weltkoordinaten) und endet bei
   * `ab + b`; ab dort schließt `bild` nahtlos gekachelt an.
   */
  readonly anfang?: {
    readonly bild: BildId;
    readonly b: number;
    readonly ab: number;
  };
}

/**
 * Ein Einzelbild am Start oder am Ziel der Strecke (Q5/Q6): der Ort, von dem aus man startet, bzw. das, worauf es
 * zugeht (der Kutter der Hafenausfahrt). Es wird nicht gekachelt, sondern steht einmal da: Das Startstück zieht nach
 * dem Start nach links aus dem Bild, das Zielstück zieht in den letzten Sekunden ins Bild. Gezeichnet hinter den
 * vorderen Ebenen, mit `vorne` vor dem Drachen (der vordere Pfeiler des Torbogens, durch den der Drache läuft, Q9).
 */
export interface StreckenStueck {
  readonly bild: BildId;
  /** Parallax-Faktor zur Kamera wie bei den Ebenen: 1 fährt mit der Strecke, kleiner steht ferner und zieht langsamer. */
  readonly faktor: number;
  /** Waagrechte Mitte, px, relativ zum Drachen in dem Augenblick, in dem er die Start- bzw. Ziellinie kreuzt. */
  readonly versatz: number;
  readonly y: number;
  readonly b: number;
  readonly h: number;
  /** Vor dem Drachen gezeichnet: der Teil eines zerschnittenen Stücks, der näher an der Kamera steht als er. */
  readonly vorne?: boolean;
}

/**
 * Gelände-Sprites eines Bodenrennens (Q3): Was auf dem Hang liegt, passt in Farbe und Licht zu dessen Grund. Bilder aus
 * `werkzeuge/raeume/schaustuecke.py` (`GELAENDE_TEILE`), gezeichnet von `gelaende` in `felspfad.ts`.
 */
export interface GelaendeSprites {
  /** Zwei Felsbrocken im Wechsel. */
  readonly brocken: readonly [BildId, BildId];
  readonly geroell: BildId;
  readonly platte: BildId;
  readonly sonnenstein: BildId;
}

/**
 * Strich von Windschatten und Sprint vor diesem Hintergrund: weiße Luftlinien, auf Schnee Tusche, weil Weiß dort
 * verschwindet.
 */
export type Luftstrich = 'weiss' | 'tusche';

interface SatzGrund {
  readonly luftstrich: Luftstrich;
  /** Von hinten nach vorn. */
  readonly ebenen: readonly ParallaxEbene[];
  /** Wovon man startet: ein Stück oder die Teile eines zerschnittenen (hinten/vorne), alle an der Startlinie. */
  readonly start?: readonly StreckenStueck[];
  /** Was am Ziel steht, ebenso an der Ziellinie. */
  readonly ziel?: readonly StreckenStueck[];
}

/** Satz eines Flugrennens: nur Ebenen und Strecken-Stücke. */
export interface FlugSatz extends SatzGrund {
  readonly klasse: 'flug';
}

/** Satz eines Bodenrennens: dazu das Gelände, das auf dem begehbaren Grund liegt (Q3). */
export interface BodenSatz extends SatzGrund {
  readonly klasse: 'boden';
  readonly gelaende: GelaendeSprites;
}

/** Satz-Art je Rennklasse; eine neue Rennklasse braucht hier ihre Art (sonst Typfehler bei `EbenenSatz`). */
export interface SatzJeKlasse {
  readonly flug: FlugSatz;
  readonly boden: BodenSatz;
}

export type EbenenSatz = SatzJeKlasse[Rennklasse];

/** Sonnenstein des Festtags: liegt warm und schneefrei da, in jeder Jahreszeit derselbe. */
const SONNENSTEIN: BildId = 'minispiele/boden-sonnenstein';

/** Gelände des Festtags-Geröllhangs: warmes Licht auf gelbgrüner Bergwiese. */
const FESTTAG_GELAENDE: GelaendeSprites = {
  brocken: ['minispiele/boden-brocken-1', 'minispiele/boden-brocken-2'],
  geroell: 'minispiele/boden-geroell',
  platte: 'minispiele/boden-felsplatte',
  sonnenstein: SONNENSTEIN,
};

/** Dasselbe Gelände im Winter: Schneehauben auf den Brocken, freigewehte Platte (gleiche Umrisse). */
const FESTTAG_GELAENDE_WINTER: GelaendeSprites = {
  brocken: ['minispiele/boden-brocken-1-winter', 'minispiele/boden-brocken-2-winter'],
  geroell: 'minispiele/boden-geroell-winter',
  platte: 'minispiele/boden-felsplatte-winter',
  sonnenstein: SONNENSTEIN,
};

/** Was sich am Festtags-Flugrennen mit der Jahreszeit ändert; Himmel und ferne Schneeberge bleiben. */
interface FlugJahreszeit {
  readonly luftstrich: Luftstrich;
  readonly huegel: BildId;
  readonly wiese: BildId;
}

/** Was sich am Festtags-Bodenrennen mit der Jahreszeit ändert; der Himmel bleibt. */
interface BodenJahreszeit {
  readonly luftstrich: Luftstrich;
  readonly gelaende: GelaendeSprites;
  readonly grate: BildId;
  readonly hang: BildId;
  readonly rand: BildId;
}

/** Festtags-Flugrennen: Himmel, ferne Berge, Hügel, Wiese (Qwen-Image 2.1). Alle Jahreszeiten sind deckungsgleich. */
const festtagFlug = (j: FlugJahreszeit): FlugSatz => ({
  klasse: 'flug',
  luftstrich: j.luftstrich,
  ebenen: [
    { bild: 'minispiele/flug-himmel', faktor: 0.05, y: 0, b: 960, h: 540, drift: 4 },
    { bild: 'minispiele/flug-berge-fern', faktor: 0.16, y: 270, b: 1280, h: 220 },
    { bild: j.huegel, faktor: 0.4, y: 345, b: 1280, h: 175 },
    { bild: j.wiese, faktor: 0.85, y: 435, b: 1280, h: 105, vorne: true },
  ],
});

/** Festtags-Bodenrennen: Himmel, ferne Grate, Hang, naher Rand. Alle Jahreszeiten sind deckungsgleich. */
const festtagBoden = (j: BodenJahreszeit): BodenSatz => ({
  klasse: 'boden',
  luftstrich: j.luftstrich,
  gelaende: j.gelaende,
  ebenen: [
    { bild: 'minispiele/boden-himmel', faktor: 0.03, y: 0, b: 960, h: 540 },
    { bild: j.grate, faktor: 0.15, y: -20, b: 1280, h: 173 },
    { bild: j.hang, faktor: 1, y: 30, b: 1500, h: 500 },
    { bild: j.rand, faktor: 1.15, y: 478, b: 1100, h: 80, vorne: true },
  ],
});

const FLUG_GRUEN = festtagFlug({ luftstrich: 'weiss', huegel: 'minispiele/flug-huegel-mittel', wiese: 'minispiele/flug-wiese-nah' });
const BODEN_GRUEN = festtagBoden({
  luftstrich: 'weiss', gelaende: FESTTAG_GELAENDE,
  grate: 'minispiele/boden-grate-fern', hang: 'minispiele/boden-hang', rand: 'minispiele/boden-rand-nah',
});

/**
 * Festtags-Satz je Rennklasse und Jahreszeit. Eigene Bilder hat nur der Winter; Frühling, Sommer und Herbst teilen sich
 * ausdrücklich die grünen (Auftraggeber 2026-12-26).
 */
export const FESTTAG_EBENEN = {
  flug: {
    fruehling: FLUG_GRUEN,
    sommer: FLUG_GRUEN,
    herbst: FLUG_GRUEN,
    winter: festtagFlug({
      luftstrich: 'tusche', huegel: 'minispiele/flug-huegel-mittel-winter', wiese: 'minispiele/flug-wiese-nah-winter',
    }),
  },
  boden: {
    fruehling: BODEN_GRUEN,
    sommer: BODEN_GRUEN,
    herbst: BODEN_GRUEN,
    winter: festtagBoden({
      luftstrich: 'tusche', gelaende: FESTTAG_GELAENDE_WINTER,
      grate: 'minispiele/boden-grate-fern-winter', hang: 'minispiele/boden-hang-winter', rand: 'minispiele/boden-rand-nah-winter',
    }),
  },
} as const satisfies { readonly [K in Rennklasse]: Readonly<Record<Jahreszeit, SatzJeKlasse[K]>> };

/**
 * Kristallspalte (P8a): Tiefe mit hellem Lichtband, ferne Eisrippen, Felsdecke mit Zapfen, naher Eisgrund. Am Ziel der
 * vereiste Felsabsatz, auf dem der erstarrte Handschuh liegt (Q6).
 */
export const KRISTALLSPALTE: FlugSatz = {
  klasse: 'flug',
  luftstrich: 'weiss',
  ebenen: [
    { bild: 'minispiele/spalte-tiefe', faktor: 0.05, y: 0, b: 960, h: 540 },
    { bild: 'minispiele/spalte-rippen-fern', faktor: 0.2, y: 300, b: 1280, h: 251 },
    { bild: 'minispiele/spalte-decke', faktor: 0.45, y: 0, b: 1100, h: 154 },
    { bild: 'minispiele/spalte-grund-nah', faktor: 0.85, y: 460, b: 1280, h: 80, vorne: true },
  ],
  ziel: [{ bild: 'minispiele/spalte-absatz', faktor: 1, versatz: 100, y: 315, b: 220, h: 200 }],
};

/**
 * Windscharte (P8b): Himmel mit ziehendem Wolkenmeer (Luftstrom), ferne Gipfel, steile Felsflanken, die von unten im
 * Wechsel hoch und tief aufragen (Q7: nichts hängt von oben), nahe Felszacken. Am Ziel der stille, sonnige Kessel hinter
 * der Scharte (Q6).
 */
export const WINDSCHARTE: FlugSatz = {
  klasse: 'flug',
  luftstrich: 'weiss',
  ebenen: [
    { bild: 'minispiele/scharte-himmel', faktor: 0.03, y: 0, b: 960, h: 540, drift: 14 },
    { bild: 'minispiele/scharte-gipfel-fern', faktor: 0.12, y: 358, b: 1280, h: 182 },
    { bild: 'minispiele/scharte-flanken', faktor: 0.45, y: 188, b: 1100, h: 352 },
    { bild: 'minispiele/scharte-zacken-nah', faktor: 0.85, y: 463, b: 1280, h: 77, vorne: true },
  ],
  ziel: [{ bild: 'minispiele/scharte-kessel', faktor: 0.45, versatz: 150, y: 259, b: 560, h: 281 }],
};

/**
 * Klamm am Wolkenkamm (P8b): kühle Felswand mit Windnebel, ferne Felspfeiler, Felskante mit Moos, naher Grund. Am
 * Start der Wolkenkamm, hinter dem der Drache einfliegt; am Ziel der alte Horst auf einer Felsnadel (Q6).
 */
export const KLAMM: FlugSatz = {
  klasse: 'flug',
  luftstrich: 'weiss',
  ebenen: [
    { bild: 'minispiele/klamm-tiefe', faktor: 0.05, y: 0, b: 960, h: 540 },
    { bild: 'minispiele/klamm-pfeiler-fern', faktor: 0.2, y: 355, b: 1280, h: 185 },
    { bild: 'minispiele/klamm-decke', faktor: 0.45, y: 0, b: 1100, h: 210 },
    { bild: 'minispiele/klamm-grund-nah', faktor: 0.85, y: 455, b: 1280, h: 85, vorne: true },
  ],
  start: [{ bild: 'minispiele/klamm-einflug', faktor: 0.45, versatz: -40, y: -20, b: 360, h: 600 }],
  ziel: [{ bild: 'minispiele/klamm-horst', faktor: 1, versatz: 100, y: 220, b: 188, h: 340 }],
};

/**
 * Nebelschlucht (P8b, Bodenrennen der Glocke): ferne bereifte Sandsteinwände im Nebel, darüber eine Wandreihe, der
 * begehbare bereifte Grund (Hang wie im Festtags-Bodenrennen, das Gelände liegt darauf), ziehende Nebelschwaden, naher Rand.
 * Am Start der alte Torbogen, am Ziel der Ausgang der Schlucht ins helle Licht der Wiesen (Q6).
 */
export const NEBELSCHLUCHT: BodenSatz = {
  klasse: 'boden',
  luftstrich: 'weiss',
  // Bereifter Sandstein in kühlem Nebellicht (Q3). Sonnensteine hat die Probe nicht (Q2, `hilfen: 'ohne'` im Kern);
  // der Eintrag ist der des Festtags, damit der Satz vollständig bleibt.
  gelaende: {
    brocken: ['minispiele/nebel-brocken-1', 'minispiele/nebel-brocken-2'],
    geroell: 'minispiele/nebel-geroell',
    platte: 'minispiele/nebel-felsplatte',
    sonnenstein: SONNENSTEIN,
  },
  ebenen: [
    { bild: 'minispiele/nebel-tiefe', faktor: 0.03, y: 0, b: 960, h: 540, drift: 5 },
    { bild: 'minispiele/nebel-waende-fern', faktor: 0.15, y: -40, b: 1280, h: 207 },
    { bild: 'minispiele/nebel-hang', faktor: 1, y: 36, b: 1500, h: 493 },
    { bild: 'minispiele/nebel-schwaden', faktor: 0.6, y: 10, b: 1280, h: 247, drift: 12 },
    { bild: 'minispiele/nebel-rand-nah', faktor: 1.15, y: 466, b: 1100, h: 84, vorne: true },
  ],
  start: [
    { bild: 'minispiele/nebel-torbogen', faktor: 1, versatz: 40, y: -20, b: 291, h: 380 },
    { bild: 'minispiele/nebel-torbogen-vorne', faktor: 1, versatz: 40, y: -20, b: 291, h: 380, vorne: true },
  ],
  // Das Ausgangsbild beginnt an der Ziellinie (linker Rand knapp unter ihr): Davor bleibt der Hang sichtbar, sodass
  // Gelände und Drache nie vor der Felswand des Ausgangs schweben.
  ziel: [{ bild: 'minispiele/nebel-ausgang', faktor: 1, versatz: 515, y: -40, b: 1050, h: 600 }],
};

/**
 * Brandung (P8b, Netzdieb): Himmel über offener See, ferne Klippen, ziehende Gischt; vorn zuerst Strand (Anfangsstück
 * bis das Startstück das Bild verlassen hat, Q9), dann nahtlos reines Wasser. Am Start der Strand mit der nassen
 * Schleifspur, am Ziel die Klippe mit der Gezeitengrotte und den grünen Glaskugeln (Q6).
 */
export const BRANDUNG: FlugSatz = {
  klasse: 'flug',
  luftstrich: 'weiss',
  ebenen: [
    { bild: 'minispiele/brandung-himmel', faktor: 0.03, y: 0, b: 960, h: 540, drift: 4 },
    { bild: 'minispiele/brandung-klippen-fern', faktor: 0.12, y: 188, b: 1280, h: 115 },
    { bild: 'minispiele/brandung-gischt', faktor: 0.6, y: 330, b: 1280, h: 221, drift: 22 },
    {
      bild: 'minispiele/brandung-wasser-nah',
      faktor: 0.85,
      y: 432,
      b: 400,
      h: 108,
      vorne: true,
      // Der Sand in `brandung-strand` (faktor 0,4, versatz 200, b 960; Sand endet bei ca. 60 % Breite) verlässt den
      // Bildschirm nach ca. 1425 px Flugstrecke (~5 s); die Ufer-Übergangszone des Anfangsstücks beginnt erst ab
      // ~1738 px Ebenen-Weltkoordinate (rechte Bildschirmkante erst ab ~1560 px Flugstrecke) und schließt bei 2050 px
      // nahtlos an die reine Wasserkachel an.
      anfang: { bild: 'minispiele/brandung-vorne-start', b: 2300, ab: -250 },
    },
  ],
  start: [{ bild: 'minispiele/brandung-strand', faktor: 0.4, versatz: 200, y: 205, b: 960, h: 338 }],
  ziel: [{ bild: 'minispiele/brandung-grotte', faktor: 1, versatz: 110, y: 175, b: 260, h: 281 }],
};

/**
 * Hafenausfahrt von Salzhafen (P8b, Drachenpost, P5): ruhige See, die Hafenmole vorn. Am Start liegt Salzhafen mit
 * Leuchtturm in der Ferne und bleibt zurück (Q5), danach offenes Meer; am Ziel liegt der Kutter der Kapitänin, auf
 * dessen Vorschiff der Drache landet.
 */
export const HAFENAUSFAHRT: FlugSatz = {
  klasse: 'flug',
  luftstrich: 'weiss',
  ebenen: [
    { bild: 'minispiele/hafen-himmel', faktor: 0.03, y: 0, b: 960, h: 540, drift: 3 },
    { bild: 'minispiele/hafen-mole-nah', faktor: 0.85, y: 444, b: 1280, h: 96, vorne: true },
  ],
  start: [{ bild: 'minispiele/hafen-stadt-fern', faktor: 0.4, versatz: 130, y: 176, b: 1000, h: 120 }],
  ziel: [{ bild: 'minispiele/hafen-kutter', faktor: 1, versatz: 130, y: 182, b: 240, h: 285 }],
};

/** Wo Start- und Ziellinie gerade auf dem Bildschirm liegen und wo der Drache fliegt bzw. läuft, px. */
export interface Linien {
  readonly start: number;
  readonly ziel: number;
  readonly drache: number;
}

/** Zeichnet Start- und Zielstücke eines Satzes, soweit sie im Bild sind: die hinteren bzw. (`vorne`) die vor dem Drachen. */
export function zeichneStreckenStuecke(
  ctx: CanvasRenderingContext2D, satz: EbenenSatz, linien: Linien, breite: number,
  laden: (id: BildId) => HTMLImageElement | null, vorne = false,
): void {
  const passt = (st: StreckenStueck): boolean => (st.vorne ?? false) === vorne;
  for (const st of (satz.start ?? []).filter(passt)) zeichneStueck(ctx, st, linien.start, linien.drache, breite, laden);
  for (const st of (satz.ziel ?? []).filter(passt)) zeichneStueck(ctx, st, linien.ziel, linien.drache, breite, laden);
}

/** Ein Stück an seiner Linie `linieX`: Deren Abstand zum Drachen schrumpft bzw. wächst mit dem Parallax-Faktor. */
function zeichneStueck(
  ctx: CanvasRenderingContext2D, st: StreckenStueck, linieX: number, dracheX: number, breite: number,
  laden: (id: BildId) => HTMLImageElement | null,
): void {
  const x = dracheX + (linieX - dracheX) * st.faktor + st.versatz - st.b / 2;
  if (x > breite || x + st.b < 0) return;
  const bild = laden(st.bild);
  if (bild) ctx.drawImage(bild, x, st.y, st.b, st.h);
}

/** Alle Bilder eines Satzes: Ebenen, Start- und Zielstücke, am Boden das Gelände. */
export function satzBilder(satz: EbenenSatz): readonly BildId[] {
  return [
    ...satz.ebenen.flatMap((e) => (e.anfang ? [e.bild, e.anfang.bild] : [e.bild])),
    ...[...(satz.start ?? []), ...(satz.ziel ?? [])].map((st) => st.bild),
    ...(satz.klasse === 'boden' ? Object.values(satz.gelaende).flat() : []),
  ];
}

/** Geladene Bilder einer Ebene: die Kachel und optional ihr einmaliges Anfangsstück. */
export interface EbenenBild {
  readonly bild: HTMLImageElement;
  readonly anfang?: HTMLImageElement;
}

/** Die Bilder eines Satzes; `null`, solange eines noch lädt (dann zeichnet das Rennen seinen Rückfall). */
export function ebenenBilder(satz: EbenenSatz, laden: (id: BildId) => HTMLImageElement | null): readonly EbenenBild[] | null {
  const ergebnis: EbenenBild[] = [];
  for (const e of satz.ebenen) {
    const bild = laden(e.bild);
    if (!bild) return null;
    if (e.anfang) {
      const anfang = laden(e.anfang.bild);
      if (!anfang) return null;
      ergebnis.push({ bild, anfang });
    } else {
      ergebnis.push({ bild });
    }
  }
  return ergebnis;
}

/**
 * Kachelt die Ebenen eines Satzes (`auswahl` filtert, etwa nur die vorderen) über die Breite. Jede Kachel beginnt und
 * endet auf einem ganzen Bildpunkt der Leinwand: Sonst wären beide Kanten an der Naht halb durchsichtig, und der
 * Hintergrund schiene als feine senkrechte Linie durch.
 */
export function kachelEbenen(
  ctx: CanvasRenderingContext2D, satz: EbenenSatz, bilder: readonly EbenenBild[], kameraX: number, zeit: number,
  breite: number, auswahl: (e: ParallaxEbene) => boolean = () => true,
): void {
  const massstab = ctx.getTransform().a;
  const ganz = (x: number): number => Math.round(x * massstab) / massstab;
  const kachel = (bild: HTMLImageElement, x: number, b: number, y: number, h: number): void => {
    ctx.drawImage(bild, ganz(x), y, ganz(x + b) - ganz(x), h);
  };
  satz.ebenen.forEach((e, i) => {
    if (!auswahl(e)) return;
    const eintrag = bilder[i]!;
    const versatz = kameraX * e.faktor + zeit * (e.drift ?? 0);
    if (e.anfang && eintrag.anfang) {
      const anfangX = e.anfang.ab - versatz;
      const endeX = anfangX + e.anfang.b;
      if (endeX > 0 && anfangX < breite) kachel(eintrag.anfang, anfangX, e.anfang.b, e.y, e.h);
      const startKachel = endeX < 0 ? endeX + Math.floor(-endeX / e.b) * e.b : endeX;
      for (let x = startKachel; x < breite; x += e.b) kachel(eintrag.bild, x, e.b, e.y, e.h);
      return;
    }
    const x0 = -(((versatz % e.b) + e.b) % e.b);
    for (let x = x0; x < breite; x += e.b) kachel(eintrag.bild, x, e.b, e.y, e.h);
  });
}
