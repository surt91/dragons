/**
 * Drachenbilder: ein geteilter WebGL-Renderer für die ganze App, eine Warteschlange und ein Ergebnis-Cache.
 *
 * - Es gibt genau einen WebGL2-Kontext (`standardRenderer()` der Darstellung); Browser erlauben nur wenige.
 * - Aufträge werden nacheinander in Zeitscheiben abgearbeitet (zeitplan.ts), damit die Oberfläche flüssig bleibt, auch
 *   wenn eine Seite viele Drachen zeigt. Bilder in Fenstern und Minispielen haben Vorrang vor den Figuren im Raum
 *   dahinter, beim Renderer wie beim Muster-Worker: Sonst warten die Bildchen eines Fensters, bis der Raum fertig ist.
 * - Das Rendern ist deterministisch (gleiches Aussehen → gleiches Bild). Deshalb lässt sich das
 *   Ergebnis über einen Schlüssel aus Aussehen und Größe zwischenspeichern.
 * - Drachen in Räumen und Minispielen sind Papierfiguren (ADR 0015): Die Teile werden je Drache, Haltung und Auflösung
 *   einmal gezeichnet (`papierfigur`, zwischengespeichert); Standbilder und laufende Bewegung setzen sie in 2D zusammen.
 *   Porträt, Boxtür und Eier bleiben gerenderte Bilder.
 * - Der Renderer lädt die Teile nach Bedarf: Vor jedem Auftrag stehen die Teile seines Drachen bzw. Eis bereit
 *   (`teileBereit`). Meist hat das Vorladen sie schon geholt; sonst wartet das Bild kurz und erscheint dann ganz.
 * - Verliert der Renderer seinen WebGL-Kontext, beginnt ein Auftrag nach der Rückkehr samt Laden der Teile von vorn
 *   (`mitGrafik`, grafik.ts). Fertige Ergebnisse (Bild-URLs, 2D-Leinwände der Papierfiguren) überstehen den Verlust und
 *   bleiben im Cache; ein Ergebnis, das ohne Kontext entstünde, liefert der Renderer gar nicht erst.
 */
import type { Aussehen, EiAussehen, Pose } from '@drachen/kern';
import {
  type BandSeite, type Bewegung, type DrachenRenderer, type Figurhaltung, type Papierfigur, type RaumBild, type Rechteck,
  BOXTUER_MAUL, KAU_TAKT, MUSTER_CACHE_GROESSE, SCHATTEN_LEICHT, auf, bewegungsGrenzen, figurBild, flammenUmrisse, gangWeite, loese, musterEintragen, papierfigurSchritte, posenFigur, skaliert, standStellung,
  standardRenderer, stellung, teilDateienFuer, teilDateienFuerEi, zeichenplan, zeichneFigur,
} from '@drachen/darstellung';
import type { Alphamaske } from '../raeume/geometrie.ts';
import type { BoxtuerVariante } from '../raeume/typen.ts';
import { mitGrafik } from './grafik.ts';
import { type Schritte, type Vorrang, Vorrangschlange, Zeitplaner, einSchritt } from './zeitplan.ts';

export interface BildOptionen {
  /** Breite in CSS-Pixeln. */
  breite: number;
  /** Höhe in CSS-Pixeln. */
  hoehe: number;
  /** Bodenschatten zeichnen (Standard: ja). */
  bodenschatten?: boolean;
  /** Rand in CSS-Pixeln (Standard: 6 % der kleineren Seite). */
  rand?: number;
  /** Pixeldichte; Standard: Gerätedichte, höchstens 2. */
  dichte?: number;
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

/** Stabile Zeichenkette aus einem Wert (Schlüssel sortiert), als Cache-Schlüssel. */
export function stabilerSchluessel(wert: unknown): string {
  if (wert === null || typeof wert !== 'object') return JSON.stringify(wert) ?? 'undefined';
  if (Array.isArray(wert)) return `[${wert.map(stabilerSchluessel).join(',')}]`;
  const o = wert as Record<string, unknown>;
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stabilerSchluessel(o[k])}`)
    .join(',')}}`;
}

function aufgeloest(o: BildOptionen): Required<BildOptionen> {
  const dichte = o.dichte ?? Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  return {
    breite: Math.round(o.breite),
    hoehe: Math.round(o.hoehe),
    bodenschatten: o.bodenschatten ?? true,
    rand: o.rand ?? Math.round(Math.min(o.breite, o.hoehe) * 0.06),
    dichte,
  };
}

// ------------------------------------------------------------------ Muster im Worker

interface MusterAuftrag {
  typ: Aussehen['muster']['typ'];
  seed: number;
  fertig: () => void;
}

const KERNE = globalThis.navigator?.hardwareConcurrency ?? 2;

/**
 * So viele Worker rechnen Muster gleichzeitig: Ein Fenster oder Raum mit vielen fremden Drachen (Zuchtbuch,
 * Paarungsbuch) wartete sonst Muster für Muster (je rund 0,3 s). Einen Kern lässt der Pool der Oberfläche.
 */
const MUSTER_WERKE = Math.max(1, Math.min(4, KERNE - 1));

/**
 * So viele Worker rechnen höchstens zugleich im Leerlauf vor: mindestens ein Worker bleibt für Sichtbares frei, und
 * neben der Oberfläche bleibt ein weiterer Kern frei (mit zwei Kernen rechnet der Leerlauf nichts vor).
 */
const LEERLAUF_WERKE = Math.max(0, Math.min(2, MUSTER_WERKE - 1, KERNE - 2));

/**
 * Obergrenze des Vorrats: So viele Muster rechnet der Leerlauf je Spielstand höchstens vor. Der Muster-Cache der
 * Darstellung hält mehr (`MUSTER_CACHE_GROESSE`), damit Sichtbares daneben Platz hat und Vorgerechnetes nicht gleich
 * wieder verdrängt.
 */
export const MUSTER_VORRAT = 64;
/** So viele gerechnete Muster merkt sich die App (etwas weniger, als der Cache der Darstellung hält). */
const MUSTER_GEMERKT = MUSTER_CACHE_GROESSE - 8;

interface Musterwerk {
  readonly worker: Worker;
  /** Das Muster, an dem er rechnet; jeder bekommt immer nur eines, damit der Vorrang greift. */
  auftrag: MusterAuftrag | null;
  /** Der Auftrag kommt aus dem Vorrat (Leerlauf). */
  leerlauf: boolean;
}

let werke: Musterwerk[] | null | undefined;
/** Muster, die auf einen Worker warten (nach Vorrang). */
const musterSchlange = new Vorrangschlange<MusterAuftrag>();
const musterFertig = new Map<string, { versprechen: Promise<void>; auftrag: MusterAuftrag }>();
/** Muster, die der Spieler wahrscheinlich bald sieht und die der Leerlauf vorrechnet (`musterVorrat`). */
let vorrat: { typ: MusterAuftrag['typ']; seed: number }[] = [];
let leerlaufErlaubt = false;
let leerlaufGeplant = false;

function musterWerkeStarten(): Musterwerk[] | null {
  if (werke !== undefined) return werke;
  try {
    werke = Array.from({ length: MUSTER_WERKE }, () => {
      const w: Musterwerk = { worker: new Worker(new URL('./musterwerk.ts', import.meta.url), { type: 'module' }), auftrag: null, leerlauf: false };
      w.worker.onmessage = (e: MessageEvent<{ daten: Float32Array; breite: number; hoehe: number }>) => {
        const a = w.auftrag;
        w.auftrag = null;
        w.leerlauf = false;
        if (a) {
          musterEintragen(a.typ, a.seed, e.data);
          a.fertig();
        }
        musterWeiter();
      };
      w.worker.onerror = musterWerkeAufgeben;
      return w;
    });
  } catch {
    musterWerkeAufgeben();
  }
  return werke ?? null;
}

/** Worker nicht verfügbar: alle Wartenden freigeben, der Renderer rechnet selbst. */
function musterWerkeAufgeben(): void {
  const alle = werke ?? [];
  werke = null;
  for (const w of alle) {
    w.auftrag?.fertig();
    w.auftrag = null;
    w.worker.terminate();
  }
  for (let a = musterSchlange.naechster(); a; a = musterSchlange.naechster()) a.fertig();
  vorrat = [];
}

function vergeben(w: Musterwerk, a: MusterAuftrag, leerlauf: boolean): void {
  w.auftrag = a;
  w.leerlauf = leerlauf;
  w.worker.postMessage({ typ: a.typ, seed: a.seed });
}

function musterWeiter(): void {
  for (const w of werke ?? []) {
    if (w.auftrag) continue;
    const a = musterSchlange.naechster();
    if (!a) break;
    vergeben(w, a, false);
  }
  leerlaufPlanen();
}

/** Ein Muster eintragen, auf das spätere Aufträge warten; die App merkt sich höchstens `MUSTER_GEMERKT`. */
function musterMerken(typ: MusterAuftrag['typ'], seed: number): { versprechen: Promise<void>; auftrag: MusterAuftrag } {
  let fertig = (): void => {};
  const versprechen = new Promise<void>((ok) => (fertig = ok));
  const eintrag = { versprechen, auftrag: { typ, seed, fertig } };
  musterFertig.set(`${typ}:${seed}`, eintrag);
  if (musterFertig.size > MUSTER_GEMERKT) musterFertig.delete(musterFertig.keys().next().value!);
  return eintrag;
}

// ------------------------------------------------------------------ Vorrat im Leerlauf

/**
 * Sichtbares geht vor: Der Vorrat kommt erst an die Reihe, wenn kein Muster mit Vorrang wartet, höchstens
 * `LEERLAUF_WERKE` Worker zugleich, und erst, wenn der Hauptthread ruht (`requestIdleCallback`). Ein Muster, das der
 * Spieler anfordert, während es im Vorrat gerechnet wird, wartet auf dieses Ergebnis statt neu zu rechnen.
 */
function leerlaufPlanen(): void {
  if (leerlaufGeplant || !leerlaufErlaubt || vorrat.length === 0 || musterSchlange.laenge > 0 || !werke) return;
  if (werke.filter((w) => w.leerlauf).length >= LEERLAUF_WERKE || !werke.some((w) => !w.auftrag)) return;
  leerlaufGeplant = true;
  const dann = (): void => {
    leerlaufGeplant = false;
    leerlaufVergeben();
  };
  if ('requestIdleCallback' in globalThis) requestIdleCallback(dann);
  else setTimeout(dann, 200);
}

function leerlaufVergeben(): void {
  if (!leerlaufErlaubt || musterSchlange.laenge > 0) return;
  let frei = LEERLAUF_WERKE - (werke ?? []).filter((w) => w.leerlauf).length;
  for (const w of werke ?? []) {
    if (frei <= 0) break;
    if (w.auftrag) continue;
    let m = vorrat.shift();
    while (m && musterFertig.has(`${m.typ}:${m.seed}`)) m = vorrat.shift();
    if (!m) return;
    vergeben(w, musterMerken(m.typ, m.seed).auftrag, true);
    frei--;
  }
}

/**
 * Muster, die der Spieler wahrscheinlich bald sieht (Drachen des Spielstands, Zuchtbuch, Deckrüden), im Leerlauf
 * vorrechnen: ersetzt den bisherigen Vorrat; die ersten `MUSTER_VORRAT` zählen, schon gerechnete fallen weg.
 */
export function musterVorrat(aussehen: Iterable<Aussehen>): void {
  const neu = new Map<string, { typ: MusterAuftrag['typ']; seed: number }>();
  for (const a of aussehen) {
    const s = `${a.muster.typ}:${a.muster.seed}`;
    if (!musterFertig.has(s) && !neu.has(s)) neu.set(s, { typ: a.muster.typ, seed: a.muster.seed });
    if (neu.size >= MUSTER_VORRAT) break;
  }
  vorrat = LEERLAUF_WERKE > 0 ? [...neu.values()] : [];
  if (vorrat.length > 0) musterWerkeStarten();
  leerlaufPlanen();
}

/** Darf der Leerlauf vorrechnen? Nicht während eines Minispiels und während „Weiter“ läuft. */
export function musterLeerlauf(erlaubt: boolean): void {
  leerlaufErlaubt = erlaubt;
  leerlaufPlanen();
}

/**
 * Rechnet das Turing-Muster eines Drachen vorab im Worker (musterwerk.ts) und legt es in den Muster-Cache der
 * Darstellung; der folgende Renderauftrag findet es dort. Ohne Worker (oder bei einem Fehler) rechnet der Renderer wie
 * bisher selbst. Ein Muster mit Vorrang überholt wartende Muster der Raumfiguren; wartet dasselbe Muster schon hinten,
 * rückt es nach vorn.
 */
function musterVorab(a: Aussehen, vorrang: Vorrang): Promise<void> {
  const { typ, seed } = a.muster;
  const schluessel = `${typ}:${seed}`;
  const vorhanden = musterFertig.get(schluessel);
  if (vorhanden) {
    if (vorrang === 'vorn') musterSchlange.hochstufen(vorhanden.auftrag);
    return vorhanden.versprechen;
  }
  if (!musterWerkeStarten()) return Promise.resolve();
  const { versprechen, auftrag } = musterMerken(typ, seed);
  musterSchlange.einreihen(auftrag, vorrang);
  musterWeiter();
  return versprechen;
}
// ------------------------------------------------------------------ Teile nach Bedarf

/** Dateien der Teile je Aussehen (ihr Zeichenplan kostet einige Millisekunden); so viele Aussehen bleiben gemerkt. */
const TEILBEDARF_GRENZE = 200;
const teilBedarf = new Map<string, readonly string[]>();

/** Lädt die Teile, die ein Bild dieses Drachen braucht; schon geladene kosten nichts. */
function teileBereit(a: Aussehen): Promise<void> {
  const s = stabilerSchluessel(a);
  let dateien = teilBedarf.get(s);
  if (!dateien) {
    dateien = teilDateienFuer(a);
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
function drachenVorbereitet(a: Aussehen, vorrang: Vorrang): Promise<void> {
  return Promise.all([musterVorab(a, vorrang), teileBereit(a)]).then(() => undefined);
}

// ------------------------------------------------------------------ Warteschlange

/** Alle Aufträge an den gemeinsamen Renderer; Zeitscheiben von höchstens 12 ms. */
const planer = new Zeitplaner<DrachenRenderer>({ kontext: standardRenderer, scheibeMs: 12 });

/**
 * Auftrag für einen Drachen: Sein Muster wird vorher im Worker gerechnet (der Auftrag bleibt kurz), seine Teile geladen.
 * Geht der Kontext unterwegs verloren, beginnt alles nach seiner Rückkehr von vorn.
 */
function schritteFuerDrachen<T>(vorrang: Vorrang, aussehen: Aussehen, schritte: Schritte<DrachenRenderer, T>): Promise<T> {
  return mitGrafik(() => drachenVorbereitet(aussehen, vorrang).then(() => planer.einreihen(vorrang, schritte)));
}

/** Ein Renderaufruf für einen Drachen, in einem Schritt. */
function einreihenFuerDrachen<T>(vorrang: Vorrang, aussehen: Aussehen, auftrag: (r: DrachenRenderer) => T): Promise<T> {
  return schritteFuerDrachen(vorrang, aussehen, (r) => einSchritt(() => auftrag(r)));
}

/** Ein Renderaufruf für ein Ei, in einem Schritt; seine Teile vorher geladen, wie beim Drachen. */
function einreihenFuerEi<T>(vorrang: Vorrang, ei: EiAussehen, auftrag: (r: DrachenRenderer) => T): Promise<T> {
  return mitGrafik(() => eiVorbereitet(ei).then(() => planer.einreihen(vorrang, (r) => einSchritt(() => auftrag(r)))));
}

function zeichne(r: DrachenRenderer, aussehen: Aussehen, o: Required<BildOptionen>): HTMLCanvasElement {
  return r.zeichne(aussehen, {
    breite: o.breite * o.dichte,
    hoehe: o.hoehe * o.dichte,
    rand: o.rand * o.dichte,
    bodenschatten: o.bodenschatten,
  });
}

// ------------------------------------------------------------------ Cache

interface Eintrag<T> {
  versprechen: Promise<T>;
  /** Gesetzt, sobald das Ergebnis vorliegt. */
  wert?: T;
}

/** Einfacher LRU-Cache für asynchrone Ergebnisse; beim Verdrängen wird `freigeben` aufgerufen. */
class Cache<T> {
  private readonly eintraege = new Map<string, Eintrag<T>>();
  private readonly grenze: number;
  private readonly freigeben: (wert: T) => void;

  constructor(grenze: number, freigeben: (wert: T) => void = () => {}) {
    this.grenze = grenze;
    this.freigeben = freigeben;
  }

  holen(schluessel: string, erzeugen: () => Promise<T>): Promise<T> {
    const vorhanden = this.eintraege.get(schluessel);
    if (vorhanden) {
      // als zuletzt benutzt markieren
      this.eintraege.delete(schluessel);
      this.eintraege.set(schluessel, vorhanden);
      return vorhanden.versprechen;
    }
    const eintrag: Eintrag<T> = { versprechen: erzeugen() };
    eintrag.versprechen.then(
      (wert) => (eintrag.wert = wert),
      () => this.eintraege.delete(schluessel),
    );
    this.eintraege.set(schluessel, eintrag);
    while (this.eintraege.size > this.grenze) {
      const [alt, verdraengt] = this.eintraege.entries().next().value!;
      this.eintraege.delete(alt);
      verdraengt.versprechen.then(this.freigeben, () => {});
    }
    return eintrag.versprechen;
  }

  /** Bereits fertiges Ergebnis oder `undefined`. */
  sofort(schluessel: string): T | undefined {
    return this.eintraege.get(schluessel)?.wert;
  }
}

const bilder = new Cache<string>(120, (url) => URL.revokeObjectURL(url));
const sprites = new Cache<HTMLCanvasElement>(24);

function schluessel(aussehen: Aussehen, o: Required<BildOptionen>): string {
  return `${o.breite}x${o.hoehe}@${o.dichte}|${o.rand}|${o.bodenschatten ? 1 : 0}|${stabilerSchluessel(aussehen)}`;
}

/**
 * Reine Datenkopie. Eingaben können Svelte-Proxys aus `$state` sein; die Kopie entkoppelt den
 * Auftrag außerdem von späteren Änderungen. JSON genügt, `Aussehen` besteht nur aus Daten.
 */
function datenKopie<T>(wert: T): T {
  return JSON.parse(JSON.stringify(wert)) as T;
}

function alsBlobUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((ok, fehler) => {
    canvas.toBlob((blob) => (blob ? ok(URL.createObjectURL(blob)) : fehler(new Error('Bild konnte nicht erzeugt werden'))), 'image/png');
  });
}

/**
 * Liefert eine Bild-URL (Blob) des gerenderten Drachens. Gleiches Aussehen und gleiche Größe
 * werden nur einmal gerendert.
 */
export function drachenBildUrl(aussehen: Aussehen, optionen: BildOptionen): Promise<string> {
  const o = aufgeloest(optionen);
  const kopie = datenKopie(aussehen);
  return bilder.holen(schluessel(kopie, o), async () => alsBlobUrl(await einreihenFuerDrachen('vorn', kopie, (r) => zeichne(r, kopie, o))));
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
  return sprites.holen(schluessel(kopie, o), () => einreihenFuerDrachen('vorn', kopie, (r) => zeichne(r, kopie, o)));
}

// ------------------------------------------------------------------ Papierfiguren

const figuren = new Cache<Papierfigur>(48);

/**
 * Papierfigur eines Drachen: Teile in einer Haltung (Stand- oder Flugfigur) einmal gezeichnet, mit `aufloesung` Pixeln je
 * Welt-Einheit (Maßstab · Pixeldichte). Wird geteilt und darf nicht verändert werden.
 */
function figurHolen(kopie: Aussehen, haltung: Figurhaltung, aufloesung: number, vorrang: Vorrang): Promise<Papierfigur> {
  const a = Math.max(0.05, Math.round(aufloesung * 100) / 100);
  return figuren.holen(`${haltung}|${a}|${stabilerSchluessel(kopie)}`, () =>
    schritteFuerDrachen(vorrang, kopie, (r) => papierfigurSchritte(r, kopie, { haltung, aufloesung: a })));
}

/** Abbildung Welt → Pixel eines Bildes mit Weltausschnitt `welt` und `massstab` Pixeln je Welt-Einheit. */
const bildAbbildung = (welt: Pick<Rechteck, 'minX' | 'maxY'>, massstab: number): [number, number, number, number, number, number] =>
  [massstab, 0, 0, -massstab, -welt.minX * massstab, welt.maxY * massstab];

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

const spielFiguren = new Cache<SpielFigur>(8);

/** Papierfigur für ein Minispiel (Flugrennen: Flugfigur, Ringvorführung: Standfigur). Wird je Drache einmal gebaut. */
export function drachenSpielFigur(aussehen: Aussehen, o: SpielFigurOptionen): Promise<SpielFigur> {
  const dichte = o.dichte ?? Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  const kopie = datenKopie(aussehen);
  const haltung: Figurhaltung = o.bewegungen.some((b) => b === 'fliegen' || b === 'gleiten') ? 'fliegend' : 'stehend';
  const s = `${haltung}|${o.bewegungen.join(',')}|${o.stand.bewegung}@${o.stand.t}|${o.passend.breite}x${o.passend.hoehe}@${dichte}|${stabilerSchluessel(kopie)}`;
  return spielFiguren.holen(s, async () => {
    // Auflösung der Teile vorab aus dem Umriss der Figur geschätzt; der Rahmen der Bewegung ist etwas größer, die
    // Teile werden also höchstens leicht verkleinert gezeichnet
    const rand = 8;
    const bb = zeichenplan(kopie, { pose: haltung }).bbox;
    const grob = Math.min((o.passend.breite - 2 * rand) / Math.max(1, bb.maxX - bb.minX), (o.passend.hoehe - 2 * rand) / Math.max(1, bb.maxY - bb.minY));
    const figur = await figurHolen(kopie, haltung, grob * dichte, 'vorn');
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

// ------------------------------------------------------------------ Bitmaps für Raumansichten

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

export interface RaumBildOptionen {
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
    pose: 'boxtuer', variante: o.boxtuer, massstab: o.massstab, dichte: o.dichte, rand: 2, kauStufe,
    ...(o.tuerHoehe !== undefined ? { tuerHoehe: o.tuerHoehe } : {}),
  });
  if (echt.tuerkante) return echt;
  return r.bild(aussehen, { ausschnitt: 'portraet', pose: 'stehend', massstab: o.massstab, dichte: o.dichte, rand: 0 });
}

const raumBilder = new Cache<RaumBitmap>(160, (b) => URL.revokeObjectURL(b.url));

function raumSchluessel(art: string, daten: unknown, o: RaumBildOptionen): string {
  const p = o.portraet ? `${Math.round(o.portraet.breite)}x${Math.round(o.portraet.hoehe)}` : '';
  const pose = o.boxtuer ? `boxtuer-${o.boxtuer}${o.tuerHoehe !== undefined ? `-${o.tuerHoehe.toFixed(1)}` : ''}` : (o.pose ?? 'stehend');
  return `${art}|${pose}|${o.massstab.toFixed(4)}|${o.dichte}|${p}|${stabilerSchluessel(daten)}`;
}

/** Papierfigur einer Pose im Raum: Figur, Bewegung und Stellung des Standbilds (null: Porträt, Boxtür). */
function raumFigur(o: RaumBildOptionen): ReturnType<typeof posenFigur> {
  return o.portraet || o.boxtuer ? null : posenFigur(o.pose ?? 'stehend');
}

/**
 * Drache als Bitmap für einen Raum; gleiche Eingaben werden nur einmal gezeichnet. Ganze Drachen (stehend, liegend,
 * schlafend, fressend, laufend, fliegend) sind Standbilder der Papierfigur in einer festen Stellung, mit denselben
 * Platzierungsdaten wie gerenderte Bilder (Bodenpunkt, Auflage, Auge); Porträt und Boxtür rendert der Renderer.
 */
export function drachenRaumBild(aussehen: Aussehen, o: RaumBildOptionen): Promise<RaumBitmap> {
  const kopie = datenKopie(aussehen);
  const pf = raumFigur(o);
  return raumBilder.holen(raumSchluessel('drache', kopie, o), async () => {
    if (pf) {
      const figur = await figurHolen(kopie, pf.haltung, o.massstab * o.dichte, 'hinten');
      return alsRaumBitmap(figurBild(figur, loese(figur.glieder, standStellung(figur.glieder, pf)), { massstab: o.massstab, dichte: o.dichte }));
    }
    // Porträts stehen in Fenstern (Kopf im Steckbrief, in Listen) und vorn im Raum: Vorrang; die Boxtür gehört zum Raum
    return alsRaumBitmap(await einreihenFuerDrachen(o.portraet ? 'vorn' : 'hinten', kopie, (r) => (o.portraet
      ? r.bild(kopie, { ausschnitt: 'portraet', passend: o.portraet, fest: true, dichte: o.dichte, rand: 0 })
      : boxtuerBild(r, kopie, o))), o.boxtuer);
  });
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
  /** Zeichnet die Figur zur Zeit t (Sekunden) in ein Canvas dieser Größe (Kontext ohne Transformation). */
  zeichne(ctx: CanvasRenderingContext2D, t: number): void;
}

const raumBewegungen = new Cache<RaumBewegung | null>(64);

/** Welche Bewegung ein Drache im Raum hat (zugleich Teil des Cache-Schlüssels): Kauen an der Boxtür, Papierfigur oder keine (Porträt). */
function bewegungsArt(o: RaumBildOptionen): 'kauen' | 'bewegung' | null {
  if (o.portraet) return null;
  return o.boxtuer ? 'kauen' : raumFigur(o) ? 'bewegung' : null;
}

/**
 * Bewegung für einen Drachen im Raum; null für Porträt und Boxtür ohne Bewegung (dort bleibt das Standbild). An der
 * Boxtür kaut der fressende Drache (`kauBewegung`).
 */
export function drachenBewegung(aussehen: Aussehen, o: RaumBildOptionen): Promise<RaumBewegung | null> {
  const art = bewegungsArt(o);
  if (art === 'kauen' && o.boxtuer) return kauBewegung(aussehen, { ...o, boxtuer: o.boxtuer });
  const pf = raumFigur(o);
  if (art !== 'bewegung' || !pf) return Promise.resolve(null);
  const kopie = datenKopie(aussehen);
  return raumBewegungen.holen(raumSchluessel('bewegung', kopie, o), async () => {
    const [figur, stand] = await Promise.all([figurHolen(kopie, pf.haltung, o.massstab * o.dichte, 'hinten'), drachenRaumBild(kopie, o)]);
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
      zeichne(ctx, t) {
        ctx.clearRect(0, 0, pxB, pxH);
        zeichneFigur(ctx, figur, loese(f, stellung(f, pf.bewegung, t)), { abbildung, schatten });
      },
    };
  });
}

/**
 * Kauen an der Boxtür: Die Darstellung rendert je Stufe der Maulöffnung ein Bild (`BOXTUER_MAUL`, Stufe 0 ist das
 * Standbild); sie laufen hin und zurück im `KAU_TAKT`. Die Bilder sind verschieden eng zugeschnitten und werden über
 * ihren Weltausschnitt deckungsgleich gelegt. null, wenn die Variante nicht kaut oder nur der Platzhalter da ist.
 */
function kauBewegung(aussehen: Aussehen, o: RaumBildOptionen & { boxtuer: BoxtuerVariante }): Promise<RaumBewegung | null> {
  const stufen = BOXTUER_MAUL[o.boxtuer].length;
  if (stufen < 2) return Promise.resolve(null);
  const kopie = datenKopie(aussehen);
  return raumBewegungen.holen(raumSchluessel('kauen', kopie, o), async () => {
    const stand = await drachenRaumBild(kopie, o);
    if (stand.halsBreite === null) return null;
    const bilder: RaumBild[] = [];
    for (let i = 0; i < stufen; i++) bilder.push(await einreihenFuerDrachen('hinten', kopie, (r) => boxtuerBild(r, kopie, o, i)));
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

/** Bereits fertige Bewegung ohne Warten (kein Wechsel zum Standbild, wenn die Szene neu aufgebaut wird). */
export function drachenBewegungSofort(aussehen: Aussehen, o: RaumBildOptionen): RaumBewegung | undefined {
  const art = bewegungsArt(o);
  return art ? (raumBewegungen.sofort(raumSchluessel(art, aussehen, o)) ?? undefined) : undefined;
}

export function drachenRaumBildSofort(aussehen: Aussehen, o: RaumBildOptionen): RaumBitmap | undefined {
  return raumBilder.sofort(raumSchluessel('drache', aussehen, o));
}

/** Ei als Bitmap für einen Raum (`vorrang`: 'vorn' für Eier in Fenstern). */
export function eiRaumBild(ei: EiAussehen, o: Omit<RaumBildOptionen, 'pose' | 'portraet'>, vorrang: Vorrang = 'hinten'): Promise<RaumBitmap> {
  const kopie = datenKopie(ei);
  return raumBilder.holen(raumSchluessel('ei', kopie, o), async () =>
    alsRaumBitmap(await einreihenFuerEi(vorrang, kopie, (r) => r.eiBild(kopie, { massstab: o.massstab, dichte: o.dichte, rand: 2 }))));
}

export function eiRaumBildSofort(ei: EiAussehen, o: Omit<RaumBildOptionen, 'pose' | 'portraet'>): RaumBitmap | undefined {
  return raumBilder.sofort(raumSchluessel('ei', ei, o));
}

/** Ei-Bild als URL für Fenster (fest eingepasst). */
export function eiBildUrl(ei: EiAussehen, hoehe: number): Promise<string> {
  return eiRaumBild(ei, { massstab: hoehe / Math.max(20, ei.groesse * 1.25), dichte: Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1)) }, 'vorn').then((b) => b.url);
}

