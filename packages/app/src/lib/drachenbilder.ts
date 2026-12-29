/**
 * Drachenbilder: ein geteilter WebGL-Renderer für die ganze App, eine Warteschlange und ein Ergebnis-Cache.
 *
 * Fassade über die internen Module:
 * - `muster-pool.ts`: Worker-Pool und Leerlauf-Vorrechnen für Turing-Muster.
 * - `bild-cache.ts`: LRU-Cache, stabile Schlüssel und Canvas-Hilfen.
 * - `raum-bitmaps.ts`: Raum-Bitmaps, Alphamasken, Boxtür-Posen und laufende Bewegungen.
 *
 * Alle öffentlichen Exporte bleiben hier gebündelt, sodass Komponenten und Minispiele nur diesen Eingang nutzen.
 */
import type { Aussehen, EiAussehen } from '@drachen/kern';
import {
  type BandSeite, type Bewegung, type BoxtuerBild, type BoxtuerOptionen, type BoxtuerVariante, type DrachenRenderer, type Figurhaltung, type GliederOptionen, type Gliederfigur, type Papierfigur, type PapierfigurOptionen, type RaumBild, type SchnappschussOptionen,
  SCHATTEN_LEICHT, auf, bewegungsGrenzen, figurAufloesung, figurBild, figurSchnappschuss, flammenUmrisse, gangWeite, gliederfigur, loese, papierfigurSchritte,
  BOXTUER_OHNE, figurBoxtuerSchritte, posenFigur, schnappschussMassstab, skaliert, standStellung, standardRenderer, stellung, teilDateienFuer, teilDateienFuerEi, umrissGeschaetzt, zeichneFigur,
} from '@drachen/darstellung';
import { BildCache, alsBlobUrl, bildAbbildung, datenKopie, stabilerSchluessel } from './bild-cache.ts';
import { mitGrafik } from './grafik.ts';
import { MUSTER_VORRAT, musterLeerlauf, musterVorab, musterVorrat } from './muster-pool.ts';
import {
  type RaumBewegung, type RaumBildOptionen, type RaumBitmap, type Teilesatz, erstelleRaumBitmaps, istSkelett, portraetOptionen,
} from './raum-bitmaps.ts';
import { type Schritte, type Vorrang, Zeitplaner, einSchritt } from './zeitplan.ts';

export { musterLeerlauf, musterVorrat, portraetOptionen, stabilerSchluessel };
export type { RaumBewegung, RaumBildOptionen, RaumBitmap, Teilesatz };

export interface BildOptionen {
  /** Breite in CSS-Pixeln. */
  breite: number;
  /** Höhe in CSS-Pixeln. */
  hoehe: number;
  /** Bodenschatten zeichnen (Standard: ja). */
  bodenschatten?: boolean;
  /** Auf der Unterkante stehend statt mittig eingepasst (Standard: nein), etwa vor dem Boden einer Kulisse. */
  aufBoden?: boolean;
  /** Rand in CSS-Pixeln (Standard: 6 % der kleineren Seite). */
  rand?: number;
  /** Pixeldichte; Standard: Gerätedichte, höchstens 2. */
  dichte?: number;
  teilesatz: Teilesatz;
}

export type Groesse = 'mini' | 'klein' | 'mittel' | 'gross' | 'buehne';

/** Vorgegebene Bildgrößen in CSS-Pixeln (Seitenverhältnis wie in der Darstellungs-Demo). */
export const GROESSEN: Readonly<Record<Groesse, { breite: number; hoehe: number }>> = {
  mini: { breite: 150, hoehe: 96 },
  klein: { breite: 260, hoehe: 168 },
  mittel: { breite: 420, hoehe: 270 },
  gross: { breite: 680, hoehe: 436 },
  buehne: { breite: 940, hoehe: 600 },
};

function aufgeloest(o: BildOptionen): Required<BildOptionen> {
  const dichte = o.dichte ?? Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  return {
    breite: Math.round(o.breite),
    hoehe: Math.round(o.hoehe),
    bodenschatten: o.bodenschatten ?? true,
    aufBoden: o.aufBoden ?? false,
    rand: o.rand ?? Math.round(Math.min(o.breite, o.hoehe) * 0.06),
    dichte,
    teilesatz: o.teilesatz,
  };
}

// ------------------------------------------------------------------ Teile nach Bedarf

/** Dateien der Teile je Aussehen (ihr Zeichenplan kostet einige Millisekunden); so viele Aussehen bleiben gemerkt. */
const TEILBEDARF_GRENZE = 200;
const teilBedarf = new Map<string, readonly string[]>();

/** Lädt die Teile, die ein Bild dieses Drachen braucht; schon geladene kosten nichts. */
function teileBereit(a: Aussehen, teilesatz: Teilesatz): Promise<void> {
  const skelett = istSkelett(teilesatz);
  const s = `${teilesatz}|${stabilerSchluessel(a)}`;
  let dateien = teilBedarf.get(s);
  if (!dateien) {
    dateien = teilDateienFuer(a, { skelett });
    teilBedarf.set(s, dateien);
    if (teilBedarf.size > TEILBEDARF_GRENZE) teilBedarf.delete(teilBedarf.keys().next().value!);
  }
  const d = dateien;
  return standardRenderer().then((r) => r.laden(d));
}

/** Vor dem Zeichnen eines Eis: seine Teile im Renderer. */
function eiVorbereitet(ei: EiAussehen): Promise<void> {
  return standardRenderer().then((r) => r.laden(teilDateienFuerEi(ei)));
}

/** Vor dem Zeichnen eines Drachen: Muster im Worker und Teile im Renderer. */
function drachenVorbereitet(a: Aussehen, vorrang: Vorrang, teilesatz: Teilesatz): Promise<void> {
  return Promise.all([musterVorab(a, vorrang), teileBereit(a, teilesatz)]).then(() => undefined);
}

// ------------------------------------------------------------------ Warteschlange

/** Alle Aufträge an den gemeinsamen Renderer; Zeitscheiben von höchstens 12 ms. */
const planer = new Zeitplaner<DrachenRenderer>({ kontext: standardRenderer, scheibeMs: 12 });

/** Ob gerade Drachenbilder entstehen oder darauf warten. */
export const drachenbilderInArbeit = (): boolean => planer.offen > 0;

/**
 * Auftrag für einen Drachen: Sein Muster wird vorher im Worker gerechnet (der Auftrag bleibt kurz), seine Teile geladen.
 * Geht der Kontext unterwegs verloren, beginnt alles nach seiner Rückkehr von vorn.
 */
function schritteFuerDrachen<T>(vorrang: Vorrang, aussehen: Aussehen, schritte: Schritte<DrachenRenderer, T>, teilesatz: Teilesatz): Promise<T> {
  return mitGrafik(() => drachenVorbereitet(aussehen, vorrang, teilesatz).then(() => planer.einreihen(vorrang, schritte)));
}

/** Ein Renderaufruf für einen Drachen, in einem Schritt. */
function einreihenFuerDrachen<T>(vorrang: Vorrang, aussehen: Aussehen, auftrag: (r: DrachenRenderer) => T, teilesatz: Teilesatz): Promise<T> {
  return schritteFuerDrachen(vorrang, aussehen, (r) => einSchritt(() => auftrag(r)), teilesatz);
}

/** Ein Renderaufruf für ein Ei, in einem Schritt; seine Teile vorher geladen, wie beim Drachen. */
function einreihenFuerEi<T>(vorrang: Vorrang, ei: EiAussehen, auftrag: (r: DrachenRenderer) => T): Promise<T> {
  return mitGrafik(() => eiVorbereitet(ei).then(() => planer.einreihen(vorrang, (r) => einSchritt(() => auftrag(r)))));
}

// ------------------------------------------------------------------ Bilder & Sprites

const bilder = new BildCache<string>(120, (url) => URL.revokeObjectURL(url));
const sprites = new BildCache<HTMLCanvasElement>(24);

function schluessel(aussehen: Aussehen, o: Required<BildOptionen>): string {
  return `${o.breite}x${o.hoehe}@${o.dichte}|${o.rand}|${o.bodenschatten ? 1 : 0}|${o.aufBoden ? 'u' : 'm'}|${o.teilesatz}|${stabilerSchluessel(aussehen)}`;
}

/**
 * Liefert eine Bild-URL (Blob) des gerenderten Drachens. Gleiches Aussehen und gleiche Größe
 * werden nur einmal gerendert.
 */
export function drachenBildUrl(aussehen: Aussehen, optionen: BildOptionen): Promise<string> {
  const o = aufgeloest(optionen);
  const kopie = datenKopie(aussehen);
  return bilder.holen(schluessel(kopie, o), async () => alsBlobUrl((await schnappschuss(kopie, ganzbild(o), 'vorn', o.teilesatz)).canvas));
}

/** Bereits fertiges Bild ohne Warten (verhindert Flackern beim erneuten Anzeigen). */
export function drachenBildSofort(aussehen: Aussehen, optionen: BildOptionen): string | undefined {
  return bilder.sofort(schluessel(aussehen, aufgeloest(optionen)));
}

/**
 * Sprite für Canvas-Spiele: ein Canvas mit transparentem Hintergrund, ohne Bodenschatten.
 * Das Ergebnis wird geteilt und darf nicht verändert werden.
 */
export function drachenSprite(aussehen: Aussehen, optionen: BildOptionen): Promise<HTMLCanvasElement> {
  const o = aufgeloest({ bodenschatten: false, rand: 4, ...optionen });
  const kopie = datenKopie(aussehen);
  return sprites.holen(schluessel(kopie, o), async () => (await schnappschuss(kopie, ganzbild(o), 'vorn', o.teilesatz)).canvas);
}

// ------------------------------------------------------------------ Papierfiguren & Minispiele

/** Klein, weil jede Figur mehrere MB Leinwand hält (lange Sitzungen auf Handys). */
const figuren = new BildCache<Papierfigur>(24);

/** Was eine Gliederfigur bestimmt (außer dem Aussehen): Sie ist rein geometrisch und hängt nicht an der Auflösung. */
type GliederWahl = Required<Pick<GliederOptionen, 'haltung' | 'skelett'>>;

/** Eine Gliederfigur, die im Leerlauf vorab entsteht oder spätestens, wenn sie gebraucht wird. */
interface GliederVorrat {
  holen(): Gliederfigur;
}

/**
 * Gliederfiguren je Aussehen und `GliederWahl`, geteilt von Raumfigur, Standbild und den Boxtür-Varianten (alle
 * Stufen). Der Schlüssel ist genau die Wahl, mit der gebaut wird.
 */
const gliederfiguren = new BildCache<GliederVorrat>(24);

/**
 * Gliederfigur eines Drachen: Sie entsteht im Leerlauf, während der Drache auf Muster und Teile wartet, sonst in seinem
 * Auftrag der Warteschlange (F8).
 */
function gliederVorrat(kopie: Aussehen, wahl: GliederWahl): Promise<GliederVorrat> {
  return gliederfiguren.holen(`${stabilerSchluessel(wahl)}|${stabilerSchluessel(kopie)}`, () => {
    let g: Gliederfigur | null = null;
    const vorrat: GliederVorrat = { holen: () => (g ??= gliederfigur(kopie, wahl)) };
    if ('requestIdleCallback' in globalThis) requestIdleCallback(() => vorrat.holen());
    return Promise.resolve(vorrat);
  });
}

/** Papierfigur eines Drachen aus seiner geteilten Gliederfigur, schrittweise in der Warteschlange. */
function papierfigurFuerDrachen(
  vorrang: Vorrang, kopie: Aussehen, haltung: Figurhaltung, teilesatz: Teilesatz,
  optionen: Omit<PapierfigurOptionen, keyof GliederOptionen>,
): Promise<Papierfigur> {
  const wahl: GliederWahl = { haltung, skelett: istSkelett(teilesatz) };
  const glieder = gliederVorrat(kopie, wahl);
  return mitGrafik(() => Promise.all([glieder, drachenVorbereitet(kopie, vorrang, teilesatz)])
    .then(([g]) => planer.einreihen(vorrang, (r) => papierfigurSchritte(r, g.holen(), { ...wahl, ...optionen }))));
}

/** Feste Bilder sind Schnappschüsse der Standfigur in ihrer Ruhestellung (Standbild „stehend“). */
const RUHE = posenFigur('stehend')!;

/** Ganzbild in fester Größe (Gerätepixel aus `dichte`), mittig eingepasst oder auf der Unterkante stehend. */
function ganzbild(o: Required<BildOptionen>): SchnappschussOptionen {
  return { ausschnitt: 'ganz', passend: { breite: o.breite, hoehe: o.hoehe }, rand: o.rand, dichte: o.dichte, bodenschatten: o.bodenschatten, aufBoden: o.aufBoden };
}

/**
 * Schnappschuss der Figur in Ruhestellung: Die Figur entsteht in der Stufe „bild“ zum geschätzten Maßstab und wird mit
 * allen Bildern dieser Stufe geteilt (schrittweise gebaut); das Bild selbst ist ein Auftrag der Warteschlange.
 */
function schnappschuss(kopie: Aussehen, o: SchnappschussOptionen, vorrang: Vorrang, teilesatz: Teilesatz): Promise<RaumBild> {
  const dichte = o.dichte ?? 1;
  const aufloesung = figurAufloesung(schnappschussMassstab(kopie, o), dichte, 'bild');
  return standbildFigur(kopie, aufloesung, o.ausschnitt === 'portraet', vorrang, teilesatz).then((figur) => {
    const f = figur.glieder;
    return mitGrafik(() => planer.einreihen(vorrang, () => einSchritt(() => figurSchnappschuss(figur, loese(f, standStellung(f, RUHE)), o))));
  });
}

/**
 * Papierfigur eines Drachen: Teile in einer Haltung (Stand- oder Flugfigur) einmal gezeichnet, in der Auflösungsstufe
 * `aufloesung` (aus `figurAufloesung`; Ruhebild und Bewegung eines Raums teilen sich eine Figur) Pixeln je
 * Welt-Einheit (Maßstab · Pixeldichte). Wird geteilt und darf nicht verändert werden.
 */
function figurHolen(kopie: Aussehen, haltung: Figurhaltung, aufloesung: number, vorrang: Vorrang, teilesatz: Teilesatz): Promise<Papierfigur> {
  return figuren.holen(`${haltung}|${aufloesung.toFixed(4)}|${teilesatz}|${stabilerSchluessel(kopie)}`, () =>
    papierfigurFuerDrachen(vorrang, kopie, haltung, teilesatz, { aufloesung }));
}

/**
 * Figur nur für feste Bilder in Ruhestellung: ohne Kiefergelenk und geschlossene Augen, im Porträt auch ohne ferne
 * Beine und Flügel (das Porträt blendet sie aus); spart beim Aufbau ein Drittel bis die Hälfte der Ebenen.
 */
function standbildFigur(kopie: Aussehen, aufloesung: number, portraet: boolean, vorrang: Vorrang, teilesatz: Teilesatz): Promise<Papierfigur> {
  return figuren.holen(`standbild|${portraet ? 'portraet' : 'ganz'}|${aufloesung.toFixed(4)}|${teilesatz}|${stabilerSchluessel(kopie)}`, () =>
    papierfigurFuerDrachen(vorrang, kopie, 'stehend', teilesatz, { aufloesung, standbild: { ohneFerne: portraet } }));
}

/**
 * Figur der Boxtür: Standfigur ohne Bilder für Beine und Flügel (sie stehen ganz hinter der Tür), halber Aufbau. Nur
 * das Fressen braucht das Kiefergelenk, nur das Dösen den Kopf mit geschlossenen Augen; die Varianten haben darum
 * je eine eigene Papierfigur, aber dieselbe Gliederfigur.
 */
function boxtuerFigur(kopie: Aussehen, variante: BoxtuerVariante, aufloesung: number, vorrang: Vorrang, teilesatz: Teilesatz): Promise<Papierfigur> {
  const standbild = boxtuerStandbild(variante);
  return figuren.holen(`boxtuer|${variante}|${aufloesung.toFixed(4)}|${teilesatz}|${stabilerSchluessel(kopie)}`, () =>
    papierfigurFuerDrachen(vorrang, kopie, 'stehend', teilesatz, { aufloesung, ohneGruppen: BOXTUER_OHNE, ...(standbild ? { standbild } : {}) }));
}

/** Was die Figur einer Boxtür-Variante vom Kopf braucht: Standbild ohne Kiefer (mit oder ohne geschlossene Augen) oder alles. */
function boxtuerStandbild(variante: BoxtuerVariante): { ohneFerne: false; augenZu: boolean } | null {
  switch (variante) {
    case 'wach': return { ohneFerne: false, augenZu: false };
    case 'doesen': return { ohneFerne: false, augenZu: true };
    case 'fressen': return null;
    default: { const nie: never = variante; return nie; }
  }
}

/** Gerätepixel je Einheit des Kontexts (aus seiner Transformation), für den Schatten der Teile. */
function kontextSkala(ctx: CanvasRenderingContext2D): number {
  const m = ctx.getTransform();
  return Math.hypot(m.a, m.b) || 1;
}

export interface SpielFigurOptionen {
  /** Alle Bewegungen, die gezeigt werden; sie teilen einen Rahmen (fliegen und gleiten brauchen die Flugfigur). */
  bewegungen: readonly Bewegung[];
  /** Feste Stellung des Standbilds (bei reduzierter Bewegung). */
  stand: { bewegung: Bewegung; t: number };
  /** Größe in CSS-Pixeln, in die der Drache über alle Bewegungen eingepasst wird. */
  passend: { breite: number; hoehe: number };
  /** Pixeldichte; Standard: Gerätedichte, höchstens 2. */
  dichte?: number;
  /**
   * Anteil der Rahmengröße, in dem das Spiel die Figur tatsächlich zeichnet (Standard 1). Bestimmt die Auflösung der
   * Teile: Wer den Rahmen verkleinert zeichnet, hält sonst unnötig große Teile im Speicher.
   */
  anzeige?: number;
  teilesatz: Teilesatz;
}

/** Drache als Papierfigur für Minispiele: ein fester Rahmen für alle Bewegungen, darin Standbild und Bild für Bild. */
export interface SpielFigur {
  readonly figur: Papierfigur;
  /** Standbild im gemeinsamen Rahmen: Größe, Bodenpunkt und Anker (Rumpfmitte) in CSS-Pixeln des Rahmens. */
  readonly bild: RaumBild;
  /** Strecke je Gangzyklus in CSS-Pixeln des Rahmens (so weit kommt der Drache beim Gehen, ohne dass die Füße rutschen). */
  readonly gangWeite: number;
  /** Stellung in einer Bewegung zur Zeit t (Sekunden). */
  stellung(bewegung: Bewegung, t: number): ReturnType<typeof stellung>;
  /**
   * Zeichnet die Figur in einer Stellung in den Rahmen: Der Kontext ist so transformiert, dass (0, 0) die linke obere
   * Ecke des Rahmens ist und eine Einheit ein CSS-Pixel des Rahmens. `baender`: die Bänder des Kampfs in der Farbe dieser
   * Seite (welche hängen, steht in der Stellung).
   */
  zeichne(ctx: CanvasRenderingContext2D, p: ReturnType<typeof stellung>, baender?: BandSeite | null): void;
  /**
   * Wo in einer Stellung die Flamme ansetzt und wohin sie zeigt (CSS-Pixel des Rahmens): Wurzel am Maul und Spitze der
   * Flamme bei voller Stärke; `null` ohne Kiefer (Drachen ohne geteilten Kopf). Für den Odem im Zielschießen.
   */
  flamme(p: ReturnType<typeof stellung>): { mund: readonly [number, number]; spitze: readonly [number, number] } | null;
}

const spielFiguren = new BildCache<SpielFigur>(8);

/** Papierfigur für ein Minispiel (Flugrennen: Flugfigur, Ringvorführung: Standfigur). Wird je Drache einmal gebaut. */
export function drachenSpielFigur(aussehen: Aussehen, o: SpielFigurOptionen): Promise<SpielFigur> {
  const dichte = o.dichte ?? Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  const { teilesatz } = o;
  const kopie = datenKopie(aussehen);
  const haltung: Figurhaltung = o.bewegungen.some((b) => b === 'fliegen' || b === 'gleiten') ? 'fliegend' : 'stehend';
  const anzeige = o.anzeige ?? 1;
  const s = `${haltung}|${o.bewegungen.join(',')}|${o.stand.bewegung}@${o.stand.t}|${o.passend.breite}x${o.passend.hoehe}@${dichte}×${anzeige}|${teilesatz}|${stabilerSchluessel(kopie)}`;
  return spielFiguren.holen(s, async () => {
    // Auflösung der Teile vorab aus dem Umriss der Figur geschätzt (Stufe darüber); der Rahmen der Bewegung ist etwas
    // größer, beim Zeichnen wählt die Figur die passende Mip-Stufe
    const rand = 8;
    const bb = umrissGeschaetzt(kopie, { haltung });
    const grob = Math.min((o.passend.breite - 2 * rand) / Math.max(1, bb.maxX - bb.minX), (o.passend.hoehe - 2 * rand) / Math.max(1, bb.maxY - bb.minY));
    const figur = await figurHolen(kopie, haltung, figurAufloesung(grob, dichte * anzeige, 'bewegt'), 'vorn', teilesatz);
    const f = figur.glieder;
    const standbild = loese(f, stellung(f, o.stand.bewegung, o.stand.t));
    const g = o.bewegungen.map((b) => bewegungsGrenzen(figur, b, [standbild])).reduce((a, b) => ({
      minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY),
    }));
    const massstab = Math.max(1e-3, Math.min((o.passend.breite - 2 * rand) / (g.maxX - g.minX), (o.passend.hoehe - 2 * rand) / (g.maxY - g.minY)));
    const bild = figurBild(figur, standbild, { massstab, dichte, grenzen: g, rand });
    const abbildung = bildAbbildung(bild.welt, massstab);
    return {
      figur, bild, gangWeite: gangWeite(f) * massstab,
      stellung: (b, t) => stellung(f, b, t),
      zeichne: (ctx, p, baender) => zeichneFigur(ctx, figur, loese(f, p), { abbildung, schatten: skaliert(SCHATTEN_LEICHT, kontextSkala(ctx)), baender: baender ?? null }),
      flamme: (p) => {
        const aussen = flammenUmrisse(f, loese(f, { ...p, feuer: 1 }))[0];
        if (!aussen || aussen.length < 3) return null;
        // die Zunge läuft von der Wurzel am Maul zur Spitze und zurück: Wurzel ist der erste Punkt, Spitze der fernste
        const wurzel = aussen[0]!;
        const spitze = aussen.reduce((a, q) => (Math.hypot(q[0] - wurzel[0], q[1] - wurzel[1]) > Math.hypot(a[0] - wurzel[0], a[1] - wurzel[1]) ? q : a));
        return { mund: auf(abbildung, wurzel), spitze: auf(abbildung, spitze) };
      },
    };
  });
}

// ------------------------------------------------------------------ Raum-Bitmaps & Eier (Fassade)

/** Boxtür aus der Figur in Ruhestellung (Stufe nach dem Maßstab des Stalls). */
function boxtuer(kopie: Aussehen, o: BoxtuerOptionen, vorrang: Vorrang, teilesatz: Teilesatz): Promise<BoxtuerBild> {
  return boxtuerFigur(kopie, o.variante, figurAufloesung(o.massstab, o.dichte ?? 1, 'bild'), vorrang, teilesatz)
    .then((figur) => mitGrafik(() => planer.einreihen(vorrang, () => figurBoxtuerSchritte(figur, o))));
}

const raum = erstelleRaumBitmaps({ figurHolen, schnappschuss, boxtuer, einreihenFuerDrachen, einreihenFuerEi });

export const {
  drachenRaumBild,
  drachenRaumBildSofort,
  drachenBewegung,
  drachenBewegungSofort,
  eiRaumBild,
  eiRaumBildSofort,
  eiBildUrl,
} = raum;
