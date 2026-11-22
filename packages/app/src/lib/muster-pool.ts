/**
 * Worker-Pool für Turing-Muster: rechnet Muster vorab und im Leerlauf in Hintergrund-Workern (`musterwerk.ts`),
 * damit die Oberfläche beim Aufbau von Fenstern und Räumen flüssig bleibt.
 */
import type { Aussehen } from '@drachen/kern';
import { MUSTER_CACHE_GROESSE, musterEintragen } from '@drachen/darstellung';
import { type Vorrang, Vorrangschlange } from './zeitplan.ts';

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
export function musterVorab(a: Aussehen, vorrang: Vorrang): Promise<void> {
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
