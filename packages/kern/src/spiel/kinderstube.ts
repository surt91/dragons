/**
 * Kinderstube (ADR 0012): Ein zu Hause geschlüpftes Jungtier wächst dort vom Verlassen des Nests bis zum
 * Erwachsenwerden (zwölf Wochen nach dem Schlupf) auf, ohne eine Box zu belegen. Ein Platz, ein zweiter mit der
 * dritten Stufe des Bruthauses. Wird es erwachsen, verlangt das Spiel die Entscheidung: behalten (braucht eine Box,
 * sonst Notunterbringung), an einen Halter vermitteln (`vermittleDrache`) oder beim Händler verkaufen
 * (`verkaufeDrache`). Wer nicht entscheidet, dessen Jungtier zieht nach der Bedenkzeit in den Stall.
 *
 * Einzug und Bedenkzeit regelt `beendeWoche` (über `kinderstubeImWochenwechsel`).
 */
import { LEBENSPHASEN } from './daten/aufzucht.ts';
import { type HalterDef, KINDERSTUBE } from './daten/zucht.ts';
import { mitLebensbuch } from './drachenleben.ts';
import {
  alterInWochen, freieBoxen, freieKinderstubenPlaetze, kinderstubenPlaetze, kinderstubenTiere, lebensphase, mitDrache,
} from './grundlagen.ts';
import { halterFuerVermittlung, pruefeVermittlung, vermittlungspreis } from './halter.ts';
import { verkaufspreis } from './markt.ts';
import { type Drache, type Ereignis, type Lebensphase, type Spielstand, Spielfehler } from './typen.ts';

/** Ab diesem Alter (Wochen seit dem Schlupf) ist ein Jungtier erwachsen. */
export const ERWACHSEN_AB_WOCHE = LEBENSPHASEN.find((p) => p.phase === 'adult')!.abWoche;

/** Erste Woche, in der das Jungtier ohne Entscheidung in den Stall zieht. */
export function kinderstubeEntscheidungBis(d: Pick<Drache, 'geschluepft'>): number {
  return d.geschluepft + ERWACHSEN_AB_WOCHE + KINDERSTUBE.bedenkzeitWochen;
}

/** Prüft, ob ein Jungtier aus der Kinderstube in den Stall zieht (behalten); liefert den Grund oder `null`. */
export function pruefeBehalten(stand: Spielstand, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || d.status !== 'stall' || !d.kinderstube) return 'Der Drache ist nicht in der Kinderstube.';
  return null;
}

/**
 * Behält ein Jungtier: Es zieht aus der Kinderstube in den Stall und braucht eine Box (ohne freie Box gilt die
 * Notunterbringung). Geht auch vor dem Erwachsenwerden, etwa um den Platz frei zu machen.
 */
export function behalteJungtier(stand: Spielstand, drachenId: string): Spielstand {
  const grund = pruefeBehalten(stand, drachenId);
  if (grund) throw new Spielfehler('behaltenNichtMoeglich', grund);
  return ziehtInDenStall(stand, stand.drachen[drachenId]!, 'Zieht aus der Kinderstube in den Stall.');
}

function ziehtInDenStall(stand: Spielstand, d: Drache, text: string): Spielstand {
  const { kinderstube: _, ...rest } = d;
  return mitDrache(stand, mitLebensbuch(rest, { woche: stand.woche, art: 'kinderstube', text }));
}

export interface KinderstubenPlatz {
  readonly drachenId: string;
  readonly name: string;
  readonly lebensphase: Lebensphase;
  readonly alterWochen: number;
  /** Wochen bis zum Erwachsenwerden (0 = erwachsen). */
  readonly wochenBisErwachsen: number;
  /** Erwachsen: Jetzt ist zu entscheiden (behalten, vermitteln, verkaufen). */
  readonly entscheidungFaellig: boolean;
  /** Woche, in der es ohne Entscheidung in den Stall zieht. */
  readonly entscheidungBis: number;
  /** Erlöse der beiden Abgaben (Vermittlung ≈ 80 % des Händlerpreises). */
  readonly vermittlungspreis: number;
  readonly verkaufspreis: number;
  /** Behalten braucht eine Box: Ist eine frei? */
  readonly boxFrei: boolean;
  readonly vermittlungGrund: string | null;
  /** Halter, zu dem es bei einer Vermittlung zöge (steht schon vor der Entscheidung fest). */
  readonly halter: HalterDef;
}

export interface KinderstubeInfo {
  readonly plaetze: number;
  readonly frei: number;
  readonly tiere: readonly KinderstubenPlatz[];
}

/** Kinderstube für die App: Plätze, Jungtiere und die anstehende Entscheidung. */
export function kinderstubeInfo(stand: Spielstand): KinderstubeInfo {
  return {
    plaetze: kinderstubenPlaetze(stand),
    frei: freieKinderstubenPlaetze(stand),
    tiere: kinderstubenTiere(stand).map((d) => {
      const alter = alterInWochen(d, stand.woche);
      return {
        drachenId: d.id, name: d.name, lebensphase: lebensphase(d, stand.woche), alterWochen: alter,
        wochenBisErwachsen: Math.max(0, ERWACHSEN_AB_WOCHE - alter), entscheidungFaellig: alter >= ERWACHSEN_AB_WOCHE,
        entscheidungBis: kinderstubeEntscheidungBis(d), vermittlungspreis: vermittlungspreis(stand, d.id),
        verkaufspreis: verkaufspreis(stand, d.id), boxFrei: freieBoxen(stand) > 0, vermittlungGrund: pruefeVermittlung(stand, d.id),
        halter: halterFuerVermittlung(stand, d.id),
      };
    }),
  };
}

/**
 * Kinderstube beim Wochenwechsel für einen Drachen (Phase vorher → nachher, `woche` = neue Woche): Verlässt ein
 * Schlüpfling das Nest und ist ein Platz frei, zieht er in die Kinderstube. Wird ein Jungtier dort erwachsen, steht
 * die Entscheidung an; nach der Bedenkzeit zieht es in den Stall.
 */
export function kinderstubeImWochenwechsel(
  stand: Spielstand, d: Drache, vorher: Lebensphase, nachher: Lebensphase, woche: number,
): { drache: Drache; ereignis: Ereignis | null; lebensbuchText: string | null } {
  if (d.status !== 'stall') return { drache: d, ereignis: null, lebensbuchText: null };
  if (vorher === 'schluepfling' && nachher === 'jungdrache' && !d.kinderstube && freieKinderstubenPlaetze(stand) > 0) {
    return {
      drache: { ...d, kinderstube: true },
      ereignis: { art: 'kinderstube', text: `${d.rufname} verlässt das Nest und zieht in die Kinderstube.`, drachenId: d.id },
      lebensbuchText: 'Verlässt das Nest und zieht in die Kinderstube.',
    };
  }
  if (!d.kinderstube) return { drache: d, ereignis: null, lebensbuchText: null };
  const alter = alterInWochen(d, woche);
  if (alter === ERWACHSEN_AB_WOCHE) {
    return {
      drache: d,
      ereignis: { art: 'kinderstube', text: `${d.rufname} wartet in der Kinderstube auf deine Entscheidung.`, drachenId: d.id },
      lebensbuchText: null,
    };
  }
  if (woche >= kinderstubeEntscheidungBis(d)) {
    const { kinderstube: _, ...rest } = d;
    return {
      drache: mitLebensbuch(rest, { woche, art: 'kinderstube', text: 'Zieht aus der Kinderstube in den Stall.' }),
      ereignis: { art: 'kinderstube', text: `${d.rufname} ist aus der Kinderstube in den Stall gezogen.`, drachenId: d.id },
      lebensbuchText: null,
    };
  }
  return { drache: d, ereignis: null, lebensbuchText: null };
}
