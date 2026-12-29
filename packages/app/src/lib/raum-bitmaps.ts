/**
 * Raum-Bitmaps, Alphamasken, Boxtür-Posen und laufende Bewegungen für die Bühne.
 *
 * Wird von `drachenbilder.ts` mit dem gemeinsamen Renderer-Planer verbunden und unverändert weitergereicht.
 */
import type { Aussehen, EiAussehen, Pose } from '@drachen/kern';
import {
  type BoxtuerBild, type BoxtuerOptionen, type DrachenRenderer, type Figurhaltung, type Papierfigur, type RaumBild, type Rechteck, type SchnappschussOptionen,
  BOXTUER_MAUL, KAU_TAKT, SCHATTEN_LEICHT, bewegungsGrenzen, figurAufloesung, figurBild, loese, posenFigur, raumStellung, innenschattenDeckung, skaliert, standStellung, zeichneFigurEinblendend,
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
  /** Boxtür-Pose: Breite des Halses an der Türkante (Bildpixel), sonst `null`. */
  readonly halsBreite: number | null;
  /**
   * Boxtür beim Fressen: Schnauzenspitze (Bildpixel), die tiefste Stelle des Kopfes vor der Tür – der Bezugspunkt für
   * den Trog (vordere Ebene: nur der Trogrand verdeckt die Spitze). Sonst `null`.
   */
  readonly schnauze: readonly [number, number] | null;
  /**
   * Boxtür beim Fressen: Umriss des Kopfes aller Kaustufen als Bild-URL, deckungsgleich mit dem Bild – die Maske der
   * Kopfebene (`BoxtuerAngabe.kopfZ`). Sonst `null`.
   */
  readonly kopf: string | null;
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
 * Linke obere Ecke eines Zeichenbereichs (Welt), so nach links oben verschoben, dass ihr Abstand zur Ecke des
 * Standbilds ganze Gerätepixel beträgt (`pxJeWelt` = Maßstab · Dichte). Sonst läge das Bewegungs-Canvas um
 * Bruchteile eines Pixels neben dem Standbild und würde bei jedem Bild neu abgetastet (unscharf).
 */
export function aufGeraetepixel(stand: { readonly minX: number; readonly maxY: number }, minX: number, maxY: number, pxJeWelt: number): { minX: number; maxY: number } {
  return {
    minX: stand.minX + Math.floor((minX - stand.minX) * pxJeWelt + 1e-6) / pxJeWelt,
    maxY: stand.maxY - Math.floor((stand.maxY - maxY) * pxJeWelt + 1e-6) / pxJeWelt,
  };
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

/** Raumbild als Bitmap; an der Boxtür mit Türkante, Halsbreite und beim Fressen der Schnauzenspitze. */
async function alsRaumBitmap(bild: RaumBild, boxtuer?: { variante: BoxtuerVariante; bild: BoxtuerBild }): Promise<RaumBitmap> {
  const { maske, mitteX } = maskeAus(bild.canvas, bild.breite);
  const url = await alsBlobUrl(bild.canvas);
  const t = boxtuer?.bild;
  const tuerkante: readonly [number, number] | null = t ? [t.tuerkante[0], t.tuerkante[1]] : null;
  const halsBreite = t ? t.halsBreite : null;
  // beim Fressen hängt der Kopf vor der Tür; sein tiefster Punkt neben dem Hals ist die Schnauzenspitze
  const schnauze: [number, number] | null = boxtuer?.variante === 'fressen' && t?.schnauze ? [t.schnauze[0], t.schnauze[1]] : null;
  const kopf = t?.kopf ? await alsBlobUrl(t.kopf) : null;
  return {
    url, breite: bild.breite, hoehe: bild.hoehe, boden: [bild.boden[0], bild.boden[1]], auflage: [bild.auflage[0], bild.auflage[1]],
    mitteX, maske, auge: bild.auge ? [bild.auge[0], bild.auge[1]] : null, tuerkante, halsBreite, schnauze, kopf, welt: { ...bild.welt },
  };
}

/** Welche Varianten der Boxtür den Umriss des Kopfes mitliefern: beim Fressen liegt der Kopf in eigener Ebene über dem Trog. */
const KOPF_MASKE = { wach: false, doesen: false, fressen: true } as const satisfies Record<BoxtuerVariante, boolean>;

/** Optionen der Darstellung für die Boxtür in dieser Variante und Kaustufe. */
function boxtuerOptionen(o: RaumBildOptionen & { boxtuer: BoxtuerVariante }, kauStufe = 0, kopfMaske = false): BoxtuerOptionen {
  return {
    variante: o.boxtuer, massstab: o.massstab, dichte: o.dichte, kauStufe, ...(o.tuerHoehe !== undefined ? { tuerHoehe: o.tuerHoehe } : {}),
    ...(kopfMaske ? { kopfMaske } : {}),
  };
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

/** Optionen eines Porträts (Kopf im Medaillon): eine Stelle für Anzeige und Vorrat, damit beide dasselbe Bild meinen. */
export function portraetOptionen(groesse: number, teilesatz: Teilesatz = 'lebend'): RaumBildOptionen {
  const dichte = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  return { massstab: 1, dichte, portraet: { breite: groesse, hoehe: groesse }, teilesatz };
}

/** Renderer-Aufträge, über die `erstelleRaumBitmaps` den gemeinsamen WebGL-Planer anspricht. */
export interface RaumRenderDienst {
  /** `aufloesung`: Stufe der Teile aus `figurAufloesung`. */
  figurHolen(kopie: Aussehen, haltung: Figurhaltung, aufloesung: number, vorrang: Vorrang, teilesatz: Teilesatz): Promise<Papierfigur>;
  /** Festes Bild der Figur in Ruhestellung (Ganzbild oder Porträt). */
  schnappschuss(kopie: Aussehen, o: SchnappschussOptionen, vorrang: Vorrang, teilesatz: Teilesatz): Promise<RaumBild>;
  /** Bild der Figur über der Boxtür (Kaustufe in den Optionen). */
  boxtuer(kopie: Aussehen, o: BoxtuerOptionen, vorrang: Vorrang, teilesatz: Teilesatz): Promise<BoxtuerBild>;
  einreihenFuerDrachen<T>(vorrang: Vorrang, aussehen: Aussehen, auftrag: (r: DrachenRenderer) => T, teilesatz: Teilesatz): Promise<T>;
  einreihenFuerEi<T>(vorrang: Vorrang, ei: EiAussehen, auftrag: (r: DrachenRenderer) => T): Promise<T>;
}

/** Baut die gecachten Raum-Bitmap- und Bewegungsfunktionen für einen Render-Dienst. */
export function erstelleRaumBitmaps(dienst: RaumRenderDienst) {
  const raumBilder = new BildCache<RaumBitmap>(160, (b) => {
    URL.revokeObjectURL(b.url);
    if (b.kopf) URL.revokeObjectURL(b.kopf);
  });
  // Jede hält ihre Figur samt Hautstücken (5–10 MB Leinwand). Angezeigte Drachen halten ihre Bewegung selbst; der Vorrat
  // dient nur dem Wiederkommen in einen Raum. Safari auf Handys begrenzt den Speicher aller Leinwände.
  const raumBewegungen = new BildCache<RaumBewegung | null>(16);

  /** `portraetVorrang`: `hinten` nur für Porträts, die im Leerlauf auf Vorrat entstehen. */
  function drachenRaumBild(aussehen: Aussehen, o: RaumBildOptionen, portraetVorrang: Vorrang = 'vorn'): Promise<RaumBitmap> {
    const kopie = datenKopie(aussehen);
    const pf = raumFigur(o);
    return raumBilder.holen(raumSchluessel('drache', kopie, o), async () => {
      if (pf) {
        const figur = await dienst.figurHolen(kopie, pf.haltung, figurAufloesung(o.massstab, o.dichte, 'bild'), 'hinten', o.teilesatz);
        return alsRaumBitmap(figurBild(figur, loese(figur.glieder, standStellung(figur.glieder, pf)), { massstab: o.massstab, dichte: o.dichte }));
      }
      // Porträts stehen in Fenstern (Kopf im Steckbrief, in Listen) und vorn im Raum: Vorrang; die Boxtür gehört zum Raum
      if (o.portraet) return alsRaumBitmap(await dienst.schnappschuss(kopie, { ausschnitt: 'portraet', passend: o.portraet, dichte: o.dichte }, portraetVorrang, o.teilesatz));
      // sonst die Boxtür (auch `pose: 'boxtuer'` ohne Variante: wach)
      const variante = o.boxtuer ?? 'wach';
      const bild = await dienst.boxtuer(kopie, boxtuerOptionen({ ...o, boxtuer: variante }, 0, KOPF_MASKE[variante]), 'hinten', o.teilesatz);
      return alsRaumBitmap(bild, { variante, bild });
    });
  }

  function kauBewegung(aussehen: Aussehen, o: RaumBildOptionen & { boxtuer: BoxtuerVariante }): Promise<RaumBewegung | null> {
    const stufen = BOXTUER_MAUL[o.boxtuer].length;
    if (stufen < 2) return Promise.resolve(null);
    const kopie = datenKopie(aussehen);
    return raumBewegungen.holen(raumSchluessel('kauen', kopie, o), async () => {
      const stand = await drachenRaumBild(kopie, o);
      const bilder: RaumBild[] = [];
      for (let i = 0; i < stufen; i++) bilder.push(await dienst.boxtuer(kopie, boxtuerOptionen(o, i), 'hinten', o.teilesatz));
      const m = o.massstab, d = bilder[0]!.dichte;
      const ecke = aufGeraetepixel(stand.welt, Math.min(...bilder.map((b) => b.welt.minX)), Math.max(...bilder.map((b) => b.welt.maxY)), m * d);
      const welt = {
        ...ecke, maxX: Math.max(...bilder.map((b) => b.welt.maxX)), minY: Math.min(...bilder.map((b) => b.welt.minY)),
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
      const welt = aufGeraetepixel(stand.welt, g.minX - rand, g.maxY + rand, m * d);
      const pxB = Math.ceil((g.maxX + rand - welt.minX) * m * d), pxH = Math.ceil((welt.maxY - g.minY + rand) * m * d);
      const abbildung = bildAbbildung(welt, m * d);
      const schatten = skaliert(SCHATTEN_LEICHT, d);
      return {
        breite: pxB / d, hoehe: pxH / d, dichte: d,
        x: (welt.minX - stand.welt.minX) * m, y: (stand.welt.maxY - welt.maxY) * m,
        zeichne(ctx, t, seit) {
          ctx.clearRect(0, 0, pxB, pxH);
          // die Schatten je Teil lösen den Gesamtschatten des Standbilds weich ab
          zeichneFigurEinblendend(ctx, figur, loese(f, raumStellung(f, pf, t, seit)), { abbildung, schatten }, innenschattenDeckung(seit));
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
