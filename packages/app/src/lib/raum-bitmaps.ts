/**
 * Raum-Bitmaps, Alphamasken, Boxtür-Posen und laufende Bewegungen für die Bühne.
 *
 * Wird von `drachenbilder.ts` mit dem gemeinsamen Renderer-Planer verbunden und unverändert weitergereicht.
 */
import type { Aussehen, EiAussehen, Pose } from '@drachen/kern';
import {
  type DrachenRenderer, type Figurhaltung, type Papierfigur, type RaumBild, type Rechteck, type SchnappschussOptionen,
  BOXTUER_MAUL, KAU_TAKT, SCHATTEN_LEICHT, bewegungsGrenzen, figurAufloesung, figurBild, loese, posenFigur, raumStellung, skaliert, standStellung, zeichneFigur,
} from '@drachen/darstellung';
import type { Alphamaske } from '../raeume/geometrie.ts';
import type { BoxtuerVariante } from '../raeume/typen.ts';
import { BildCache, alsBlobUrl, bildAbbildung, datenKopie, stabilerSchluessel } from './bild-cache.ts';
import type { Vorrang } from './zeitplan.ts';

/** Drache oder Ei für die Bühne: Bild-URL, Größe und Bodenpunkt in Bühnenpixeln, Alphamaske für den Treffertest. */
export interface RaumBitmap {
  readonly url: string;
  readonly breite: number;
  readonly hoehe: number;
  /** Bodenpunkt (Auflage) im Bild. */
  readonly boden: readonly [number, number];
  /** Waagrechter Bereich, in dem der Drache den Boden berührt. */
  readonly auflage: readonly [number, number];
  /** Schwerpunkt der Silhouette (waagrecht) im Bild. */
  readonly mitteX: number;
  /** Augenmitte im Bild (Drachen), bei Eiern `null`. */
  readonly auge: readonly [number, number] | null;
  readonly maske: Alphamaske;
  /** Boxtür-Pose: Punkt, an dem der Hals die Türkante kreuzt (Bildpixel), sonst `null`. */
  readonly tuerkante: readonly [number, number] | null;
  /** Boxtür-Pose: Breite des Halses an der Türkante (Bildpixel); `null` beim Platzhalter (verdeckt die ganze Tür). */
  readonly halsBreite: number | null;
  /**
   * Boxtür beim Fressen: Schnauzenspitze (Bildpixel), die tiefste Stelle des Kopfes vor der Tür – der Bezugspunkt für
   * den Trog (vordere Ebene: nur der Trogrand verdeckt die Spitze). Sonst `null`.
   */
  readonly schnauze: readonly [number, number] | null;
  /** Weltausschnitt des Bildes (Welt-Einheiten, y nach oben). */
  readonly welt: Rechteck;
}

/**
 * Welcher Teilesatz einen Drachen zeichnet: lebende Drachentexturen oder das Skelett (Grauschwinge, ADR 0032). Bei jedem
 * Bild Pflicht, damit kein Bild still auf die Haut zurückfällt.
 */
export type Teilesatz = 'lebend' | 'skelett';

/** Ob der Teilesatz das Skelett ist (für die Optionen der Darstellung). */
export function istSkelett(t: Teilesatz): boolean {
  switch (t) {
    case 'lebend': return false;
    case 'skelett': return true;
    default: { const nie: never = t; return nie; }
  }
}

export interface RaumBildOptionen {
  teilesatz: Teilesatz;
  /** Bühnenpixel je Welteinheit. */
  massstab: number;
  pose?: Pose;
  /** Pixeldichte der Bitmap (Bühnenskala · Gerätedichte, gerundet). */
  dichte: number;
  /** Porträt-Ausschnitt in fester Größe (Bühnenpixel). */
  portraet?: { breite: number; hoehe: number };
  /** Boxtür-Pose (Stall von vorn) in dieser Variante; hat Vorrang vor `pose`. */
  boxtuer?: BoxtuerVariante;
  /** Boxtür-Pose: Höhe der Türkante über dem Boden (Welt-Einheiten); Standard der Darstellung, wenn leer. */
  tuerHoehe?: number;
}

/**
 * Laufende Bewegung eines Drachen im Raum (Papierfigur, Bild für Bild in 2D gezeichnet). Der Zeichenbereich umfasst die
 * ganze Bewegung; seine Lage ist relativ zum Standbild (`drachenRaumBild`) angegeben, Bodenpunkt und Anker stimmen
 * überein.
 */
export interface RaumBewegung {
  /** Größe des Zeichenbereichs in Bühnenpixeln. */
  readonly breite: number;
  readonly hoehe: number;
  /** Linke obere Ecke des Zeichenbereichs relativ zur linken oberen Ecke des Standbilds (Bühnenpixel). */
  readonly x: number;
  readonly y: number;
  /** Pixeldichte: Das Canvas hat `breite · dichte × hoehe · dichte` Pixel. */
  readonly dichte: number;
  /**
   * Zeichnet die Figur zur Zeit t (Sekunden) in ein Canvas dieser Größe (Kontext ohne Transformation). `seit`: Sekunden,
   * seit die Bewegung das Standbild abgelöst hat – sie beginnt im Standbild und blendet weich in ihren Lauf über.
   */
  zeichne(ctx: CanvasRenderingContext2D, t: number, seit: number): void;
}

/** Alphamaske in etwa einem Drittel der Auflösung und Schwerpunkt der Silhouette. */
function maskeAus(canvas: HTMLCanvasElement, breite: number): { maske: Alphamaske; mitteX: number } {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = Math.max(1, Math.round(canvas.width / 3)), h = Math.max(1, Math.round(canvas.height / 3));
  const a = new Uint8Array(w * h);
  if (!ctx) return { maske: { w, h, a: a.fill(255) }, mitteX: breite / 2 };
  const daten = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let summe = 0, gewichtet = 0;
  for (let y = 0; y < h; y++) {
    const sy = Math.min(canvas.height - 1, Math.floor((y + 0.5) * 3));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(canvas.width - 1, Math.floor((x + 0.5) * 3));
      const alpha = daten[(sy * canvas.width + sx) * 4 + 3] ?? 0;
      a[y * w + x] = alpha;
      summe += alpha;
      gewichtet += alpha * (x + 0.5);
    }
  }
  return { maske: { w, h, a }, mitteX: summe > 0 ? (gewichtet / summe / w) * breite : breite / 2 };
}

/**
 * Platzhalter für die Boxtür-Pose (falls die Darstellung für ein Aussehen keine Türkante liefert): Waagrechte Mitte und
 * Breite des Halses in der untersten Zeile des Porträt-Ausschnitts (Kopf und oberer Hals). Gewählt wird der deckende
 * Abschnitt, der dem Auge am nächsten liegt (unten können auch Flügel oder Rücken ins Bild ragen).
 */
export function halsAmUnterrand(maske: Alphamaske, breite: number, augeX: number | null): { x: number; breite: number } | null {
  const zeile = maske.h - 1;
  const abschnitte: [number, number][] = [];
  let start = -1;
  for (let x = 0; x <= maske.w; x++) {
    const deckend = x < maske.w && (maske.a[zeile * maske.w + x] ?? 0) > 128;
    if (deckend && start < 0) start = x;
    if (!deckend && start >= 0) {
      abschnitte.push([start, x]);
      start = -1;
    }
  }
  if (!abschnitte.length) return null;
  const skala = breite / maske.w;
  const ziel = augeX ?? breite / 2;
  const [a, b] = abschnitte.reduce((best, s) => (Math.abs(((s[0] + s[1]) / 2) * skala - ziel) < Math.abs(((best[0] + best[1]) / 2) * skala - ziel) ? s : best));
  return { x: ((a + b) / 2) * skala, breite: (b - a) * skala };
}

/**
 * Tiefste deckende Stelle einer Alphamaske (Bildpixel; waagrecht die Mitte der deckenden Punkte in der untersten
 * Zeile), z. B. die Schnauzenspitze des fressenden Drachen an der Boxtür; null, wenn nichts deckt. `ausser`: ein
 * waagrechter Bereich [x0, x1] in Bildpixeln, der nicht zählt – an der Boxtür der Hals, der ebenfalls bis an die
 * Türkante reicht (sonst läge der Punkt zwischen Hals und Schnauze).
 */
export function tiefsterPunkt(
  maske: Alphamaske, breite: number, hoehe: number, schwelle = 128, ausser?: readonly [number, number],
): [number, number] | null {
  const skala = breite / maske.w;
  for (let y = maske.h - 1; y >= 0; y--) {
    let summe = 0, n = 0;
    for (let x = 0; x < maske.w; x++) {
      if (ausser && (x + 0.5) * skala >= ausser[0] && (x + 0.5) * skala <= ausser[1]) continue;
      if ((maske.a[y * maske.w + x] ?? 0) > schwelle) {
        summe += x + 0.5;
        n++;
      }
    }
    if (n > 0) return [(summe / n / maske.w) * breite, ((y + 1) / maske.h) * hoehe];
  }
  return null;
}

async function alsRaumBitmap(bild: RaumBild, boxtuer?: BoxtuerVariante): Promise<RaumBitmap> {
  const { maske, mitteX } = maskeAus(bild.canvas, bild.breite);
  const url = await alsBlobUrl(bild.canvas);
  let tuerkante: readonly [number, number] | null = null, halsBreite: number | null = null, schnauze: [number, number] | null = null;
  if (boxtuer && bild.tuerkante) {
    tuerkante = [bild.tuerkante[0], bild.tuerkante[1]];
    halsBreite = bild.halsBreite ?? null;
    // beim Fressen hängt der Kopf vor der Tür; sein tiefster Punkt neben dem Hals ist die Schnauzenspitze
    if (boxtuer === 'fressen') {
      const halb = 0.75 * (halsBreite ?? 0);
      schnauze = tiefsterPunkt(maske, bild.breite, bild.hoehe, 128, [tuerkante[0] - halb, tuerkante[0] + halb]);
    }
  } else if (boxtuer) {
    const hals = halsAmUnterrand(maske, bild.breite, bild.auge?.[0] ?? null);
    tuerkante = [hals?.x ?? mitteX, bild.hoehe];
  }
  return {
    url, breite: bild.breite, hoehe: bild.hoehe, boden: [bild.boden[0], bild.boden[1]], auflage: [bild.auflage[0], bild.auflage[1]],
    mitteX, maske, auge: bild.auge ? [bild.auge[0], bild.auge[1]] : null, tuerkante, halsBreite, schnauze, welt: { ...bild.welt },
  };
}

/**
 * Drache in der Boxtür-Pose der Darstellung: Hals und Kopf über der Halbtür, unten an der Türkante abgeschnitten
 * (`tuerkante`, `halsBreite`). Liefert sie keine Türkante, gilt der Porträt-Ausschnitt als Platzhalter.
 */
function boxtuerBild(r: DrachenRenderer, aussehen: Aussehen, o: RaumBildOptionen, kauStufe = 0): RaumBild {
  const echt = r.bild(aussehen, {
    pose: 'boxtuer', variante: o.boxtuer, massstab: o.massstab, dichte: o.dichte, rand: 2, kauStufe, skelett: istSkelett(o.teilesatz),
    ...(o.tuerHoehe !== undefined ? { tuerHoehe: o.tuerHoehe } : {}),
  });
  if (echt.tuerkante) return echt;
  return r.bild(aussehen, { ausschnitt: 'portraet', pose: 'stehend', massstab: o.massstab, dichte: o.dichte, rand: 0, skelett: istSkelett(o.teilesatz) });
}

function raumSchluessel(art: string, daten: unknown, o: RaumBildOptionen): string {
  const p = o.portraet ? `${Math.round(o.portraet.breite)}x${Math.round(o.portraet.hoehe)}` : '';
  const pose = o.boxtuer ? `boxtuer-${o.boxtuer}${o.tuerHoehe !== undefined ? `-${o.tuerHoehe.toFixed(1)}` : ''}` : (o.pose ?? 'stehend');
  return `${art}|${pose}|${o.massstab.toFixed(4)}|${o.dichte}|${p}|${o.teilesatz}|${stabilerSchluessel(daten)}`;
}

/** Papierfigur einer Pose im Raum: Figur, Bewegung und Stellung des Standbilds (null: Porträt, Boxtür). */
function raumFigur(o: RaumBildOptionen): ReturnType<typeof posenFigur> {
  return o.portraet || o.boxtuer ? null : posenFigur(o.pose ?? 'stehend');
}

/** Welche Bewegung ein Drache im Raum hat (zugleich Teil des Cache-Schlüssels): Kauen an der Boxtür, Papierfigur oder keine (Porträt). */
function bewegungsArt(o: RaumBildOptionen): 'kauen' | 'bewegung' | null {
  if (o.portraet) return null;
  return o.boxtuer ? 'kauen' : raumFigur(o) ? 'bewegung' : null;
}

/** Renderer-Aufträge, über die `erstelleRaumBitmaps` den gemeinsamen WebGL-Planer anspricht. */
export interface RaumRenderDienst {
  /** `aufloesung`: Stufe der Teile aus `figurAufloesung`. */
  figurHolen(kopie: Aussehen, haltung: Figurhaltung, aufloesung: number, vorrang: Vorrang, teilesatz: Teilesatz): Promise<Papierfigur>;
  /** Festes Bild der Figur in Ruhestellung (Ganzbild oder Porträt). */
  schnappschuss(kopie: Aussehen, o: SchnappschussOptionen, vorrang: Vorrang, teilesatz: Teilesatz): Promise<RaumBild>;
  einreihenFuerDrachen<T>(vorrang: Vorrang, aussehen: Aussehen, auftrag: (r: DrachenRenderer) => T, teilesatz: Teilesatz): Promise<T>;
  einreihenFuerEi<T>(vorrang: Vorrang, ei: EiAussehen, auftrag: (r: DrachenRenderer) => T): Promise<T>;
}

/** Baut die gecachten Raum-Bitmap- und Bewegungsfunktionen für einen Render-Dienst. */
export function erstelleRaumBitmaps(dienst: RaumRenderDienst) {
  const raumBilder = new BildCache<RaumBitmap>(160, (b) => URL.revokeObjectURL(b.url));
  const raumBewegungen = new BildCache<RaumBewegung | null>(64);

  function drachenRaumBild(aussehen: Aussehen, o: RaumBildOptionen): Promise<RaumBitmap> {
    const kopie = datenKopie(aussehen);
    const pf = raumFigur(o);
    return raumBilder.holen(raumSchluessel('drache', kopie, o), async () => {
      if (pf) {
        const figur = await dienst.figurHolen(kopie, pf.haltung, figurAufloesung(o.massstab, o.dichte, 'bild'), 'hinten', o.teilesatz);
        return alsRaumBitmap(figurBild(figur, loese(figur.glieder, standStellung(figur.glieder, pf)), { massstab: o.massstab, dichte: o.dichte }));
      }
      // Porträts stehen in Fenstern (Kopf im Steckbrief, in Listen) und vorn im Raum: Vorrang; die Boxtür gehört zum Raum
      if (o.portraet) return alsRaumBitmap(await dienst.schnappschuss(kopie, { ausschnitt: 'portraet', passend: o.portraet, dichte: o.dichte }, 'vorn', o.teilesatz));
      return alsRaumBitmap(await dienst.einreihenFuerDrachen('hinten', kopie, (r) => boxtuerBild(r, kopie, o), o.teilesatz), o.boxtuer);
    });
  }

  function kauBewegung(aussehen: Aussehen, o: RaumBildOptionen & { boxtuer: BoxtuerVariante }): Promise<RaumBewegung | null> {
    const stufen = BOXTUER_MAUL[o.boxtuer].length;
    if (stufen < 2) return Promise.resolve(null);
    const kopie = datenKopie(aussehen);
    return raumBewegungen.holen(raumSchluessel('kauen', kopie, o), async () => {
      const stand = await drachenRaumBild(kopie, o);
      if (stand.halsBreite === null) return null;
      const bilder: RaumBild[] = [];
      for (let i = 0; i < stufen; i++) bilder.push(await dienst.einreihenFuerDrachen('hinten', kopie, (r) => boxtuerBild(r, kopie, o, i), o.teilesatz));
      const m = o.massstab, d = bilder[0]!.dichte;
      const welt = {
        minX: Math.min(...bilder.map((b) => b.welt.minX)), maxX: Math.max(...bilder.map((b) => b.welt.maxX)),
        minY: Math.min(...bilder.map((b) => b.welt.minY)), maxY: Math.max(...bilder.map((b) => b.welt.maxY)),
      };
      const pxB = Math.ceil((welt.maxX - welt.minX) * m * d), pxH = Math.ceil((welt.maxY - welt.minY) * m * d);
      // hin und zurück: 0, 1, …, n−1, …, 1
      const folge = [...bilder.keys(), ...[...bilder.keys()].slice(1, -1).reverse()];
      return {
        breite: pxB / d, hoehe: pxH / d, dichte: d,
        x: (welt.minX - stand.welt.minX) * m, y: (stand.welt.maxY - welt.maxY) * m,
        zeichne(ctx, t) {
          const b = bilder[folge[Math.floor(Math.max(0, t) / KAU_TAKT) % folge.length]!]!;
          ctx.clearRect(0, 0, pxB, pxH);
          ctx.drawImage(b.canvas, Math.round((b.welt.minX - welt.minX) * m * d), Math.round((welt.maxY - b.welt.maxY) * m * d));
        },
      };
    });
  }

  function drachenBewegung(aussehen: Aussehen, o: RaumBildOptionen): Promise<RaumBewegung | null> {
    const art = bewegungsArt(o);
    if (art === 'kauen' && o.boxtuer) return kauBewegung(aussehen, { ...o, boxtuer: o.boxtuer });
    const pf = raumFigur(o);
    if (art !== 'bewegung' || !pf) return Promise.resolve(null);
    const kopie = datenKopie(aussehen);
    return raumBewegungen.holen(raumSchluessel('bewegung', kopie, o), async () => {
      // eigene Figur in der Stufe „bewegt“: Die Teile der Stufe „bild“ wären je Bild 2–2,8-fach zu verkleinern (körnig)
      const [figur, stand] = await Promise.all([dienst.figurHolen(kopie, pf.haltung, figurAufloesung(o.massstab, o.dichte, 'bewegt'), 'hinten', o.teilesatz), drachenRaumBild(kopie, o)]);
      const f = figur.glieder, m = o.massstab, d = Math.max(0.25, Math.min(4, o.dichte));
      const rand = 8 / m;
      const g = bewegungsGrenzen(figur, pf.bewegung, [loese(f, standStellung(f, pf))]);
      const pxB = Math.ceil((g.maxX - g.minX + 2 * rand) * m * d), pxH = Math.ceil((g.maxY - g.minY + 2 * rand) * m * d);
      const welt = { minX: g.minX - rand, maxY: g.maxY + rand };
      const abbildung = bildAbbildung(welt, m * d);
      const schatten = skaliert(SCHATTEN_LEICHT, d);
      return {
        breite: pxB / d, hoehe: pxH / d, dichte: d,
        x: (welt.minX - stand.welt.minX) * m, y: (stand.welt.maxY - welt.maxY) * m,
        zeichne(ctx, t, seit) {
          ctx.clearRect(0, 0, pxB, pxH);
          zeichneFigur(ctx, figur, loese(f, raumStellung(f, pf, t, seit)), { abbildung, schatten });
        },
      };
    });
  }

  function drachenBewegungSofort(aussehen: Aussehen, o: RaumBildOptionen): RaumBewegung | undefined {
    const art = bewegungsArt(o);
    return art ? (raumBewegungen.sofort(raumSchluessel(art, aussehen, o)) ?? undefined) : undefined;
  }

  function drachenRaumBildSofort(aussehen: Aussehen, o: RaumBildOptionen): RaumBitmap | undefined {
    return raumBilder.sofort(raumSchluessel('drache', aussehen, o));
  }

  function eiRaumBild(ei: EiAussehen, o: Omit<RaumBildOptionen, 'pose' | 'portraet' | 'teilesatz'>, vorrang: Vorrang = 'hinten'): Promise<RaumBitmap> {
    const kopie = datenKopie(ei);
    return raumBilder.holen(raumSchluessel('ei', kopie, { ...o, teilesatz: 'lebend' }), async () =>
      alsRaumBitmap(await dienst.einreihenFuerEi(vorrang, kopie, (r) => r.eiBild(kopie, { massstab: o.massstab, dichte: o.dichte, rand: 2 }))));
  }

  function eiRaumBildSofort(ei: EiAussehen, o: Omit<RaumBildOptionen, 'pose' | 'portraet' | 'teilesatz'>): RaumBitmap | undefined {
    return raumBilder.sofort(raumSchluessel('ei', ei, { ...o, teilesatz: 'lebend' }));
  }

  function eiBildUrl(ei: EiAussehen, hoehe: number): Promise<string> {
    return eiRaumBild(ei, { massstab: hoehe / Math.max(20, ei.groesse * 1.25), dichte: Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1)) }, 'vorn').then((b) => b.url);
  }

  return {
    drachenRaumBild,
    drachenRaumBildSofort,
    drachenBewegung,
    drachenBewegungSofort,
    eiRaumBild,
    eiRaumBildSofort,
    eiBildUrl,
  };
}
