/**
 * Entwürfe für die Formen von Himmelsdrache und Lindwurm: der Stand vor der Überarbeitung vom 2026-11-11 zum
 * Vergleich und je eine Alternative zur umgesetzten Form. Im Spiel gelten der schlanke Himmelsdrache in drei Bögen und
 * der lange Lindwurm in zwei Bögen (Wahl des Auftraggebers).
 *
 * Ein Entwurf ändert nur Zahlen, die es im Spiel schon gibt:
 * - Werte des Aussehens – im Kern die Leib- und Kopfformen der Art (`LEIBFORMEN`, `KOPFFORMEN` in
 *   packages/kern/src/daten/loci.ts) und das Referenz-Aussehen (referenz-aussehen.ts),
 * - Werte des Haltungsprofils der Art (packages/darstellung/src/geometrie/profil.ts).
 * Der Spike überschreibt das Aussehen vor dem Zeichnen; das Haltungsprofil ersetzt er nur im Speicher dieser Seite
 * für die Dauer eines Aufbaus (`mitEntwurf`). Soll eine Alternative gelten, wandern ihre Zahlen an die genannten
 * Stellen; die Tests (Haltung, Darstellungsmaßstab der App) zeigen dann, was nachzuziehen ist.
 */
import type { Aussehen } from '@drachen/kern';
import { HALTUNGSPROFILE, type Haltungsprofil, type Posenprofil } from '../../../packages/darstellung/src/geometrie/profil.ts';

type Teilweise<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };

export interface Entwurf {
  id: string;
  name: string;
  art: 'himmelsdrache' | 'lindwurm';
  /** Was der Entwurf erreichen soll, in einem Satz. */
  absicht: string;
  /** Geänderte Werte des Aussehens. */
  aussehen: Partial<Aussehen>;
  /** Geänderte Werte des Haltungsprofils: Grundstand, Rollung der Schwanzspitze, Schwanzverjüngung, Pose „stehend“. */
  stand?: Partial<Haltungsprofil['stand']>;
  rollung?: Partial<Haltungsprofil['rollung']>;
  verjuengung?: number;
  stehend?: Teilweise<Posenprofil>;
}

export const ENTWUERFE: Entwurf[] = [
  {
    id: 'himmel-bisher', name: 'Himmelsdrache, bisherige Form', art: 'himmelsdrache',
    absicht: 'Stand vor der Überarbeitung: kräftiger Leib in einem Bogen, gerader Schwanz mit engem Haken.',
    aussehen: {
      rumpfLaenge: 300, rumpfDicke: 24, rumpfNeigung: -4, rumpfWelle: 34, rumpfFrequenz: 2, beinDicke: 0.75,
      halsLaenge: 70, halsDicke: 16, halsS: 34, schwanzLaenge: 220, schwanzDicke: 16, schwanzSenkung: 40, schwanzFrequenz: 1.7,
      schwanzRollung: 0.7, rueckenGroesse: 16, spitzenGroesse: 46,
    },
    verjuengung: 0.95,
  },
  {
    id: 'himmel-band', name: 'Himmelsdrache, noch schlanker („Band“)', art: 'himmelsdrache',
    absicht: 'Alternative: der Leib dünn wie ein Band, länger und mit stärkerem Schwung; wirkt zerbrechlicher.',
    aussehen: {
      rumpfLaenge: 340, rumpfDicke: 13.5, rumpfWelle: 45, halsLaenge: 88, halsDicke: 9.5, halsS: 54, schwanzLaenge: 270,
      schwanzDicke: 12.5, beinDicke: 0.55, rueckenGroesse: 10, spitzenGroesse: 38,
    },
  },
  {
    id: 'lindwurm-bisher', name: 'Lindwurm, bisherige Form', art: 'lindwurm',
    absicht: 'Stand vor der Überarbeitung: kleiner Kopf, kleine Platten, kurze Vorderbeine, ein Bogen, stark eingerollter Schwanz.',
    aussehen: {
      rumpfLaenge: 120, rumpfDicke: 34, beinHoehe: 32, beinDicke: 1.2, halsLaenge: 62, halsDicke: 27, kopfLaenge: 66,
      kopfHoehe: 40, schwanzLaenge: 360, schwanzDicke: 31, schwanzRollung: 0.8, rueckenGroesse: 12,
    },
    stand: { rumpf: 0.6 },
    stehend: { welle: { faktor: 1, mindest: 1.5, boegen: 1, wandert: false } },
  },
  {
    id: 'lindwurm-ein-bogen', name: 'Lindwurm, massig mit einem hohen Bogen', art: 'lindwurm',
    absicht: 'Alternative (erster Vorschlag der Überarbeitung): kürzer und dicker, der Leib in einem hohen Bogen; wirkt schwerer.',
    aussehen: { rumpfDicke: 36, halsDicke: 29, schwanzLaenge: 360, schwanzDicke: 30, rueckenGroesse: 19 },
    stehend: { welle: { faktor: 1, mindest: 1.5, boegen: 1, wandert: false } },
  },
];

/** Aussehen der Art mit den Werten des Entwurfs. */
export function aussehenMit(basis: Aussehen, e: Entwurf): Aussehen {
  return { ...basis, ...e.aussehen };
}

/** Führt `tun` aus, während das Haltungsprofil der Art die Werte des Entwurfs trägt; danach gilt wieder das Original. */
export function mitEntwurf<T>(a: Aussehen, e: Entwurf | undefined, tun: () => T): T {
  if (!e || (!e.stand && !e.rollung && !e.stehend && e.verjuengung === undefined)) return tun();
  const tabelle = HALTUNGSPROFILE as Record<string, Haltungsprofil>;
  const original = tabelle[a.bauplan]!;
  const st = original.posen.stehend, neu = e.stehend ?? {};
  const stehend = { ...st, ...neu } as Posenprofil;
  // verschachtelte Felder einzeln mischen (Welle, Rumpf, Hals, Schwanz, Kopf)
  for (const feld of ['welle', 'rumpf', 'hals', 'schwanz', 'kopf'] as const) {
    const alt = st[feld], dazu = neu[feld];
    if (dazu) (stehend as unknown as Record<string, unknown>)[feld] = alt ? { ...alt, ...dazu } : dazu;
  }
  tabelle[a.bauplan] = {
    ...original, stand: { ...original.stand, ...e.stand }, rollung: { ...original.rollung, ...e.rollung },
    verjuengung: e.verjuengung ?? original.verjuengung, posen: { ...original.posen, stehend },
  };
  try {
    return tun();
  } finally {
    tabelle[a.bauplan] = original;
  }
}
