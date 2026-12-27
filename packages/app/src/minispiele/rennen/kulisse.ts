/**
 * Kulisse und Benennung des Rennens je Rennklasse (ADR 0017, 0044) – rein, ohne DOM. Die Steuerung ist dieselbe
 * (`rennlauf` im Kern); Flugrennen am Himmel durch Tore, Bodenrennen am Geröllhang über Gelände ohne Tore.
 * Eine neue Rennklasse meldet hier einen Typfehler.
 */
import type { Rennklasse, Schrittmacher, Streckenhilfen } from '@drachen/kern';
import type { InfoSchluessel } from '../../lib/katalog.ts';

/**
 * Hindernisse einer Rennklasse: im Flug Tore mit Strafzeit, am Boden Gelände ohne Tore (ADR 0044) – Felsbrocken
 * (stolpern), loses Geröll (bremst), feste Felsplatten (tragen).
 */
export type RennHindernis =
  | {
    readonly art: 'tore'; readonly tor: string; readonly tore: string;
    /** Anleitung, wenn die Strecke keine Tore hat (Renn-Proben im Abenteuer, P1: nur das Durchkommen in der Zeit zählt). */
    readonly ohneTore: string;
  }
  | { readonly art: 'gelaende'; readonly brocken: string; readonly geroell: string; readonly platte: string };

export interface RennKulisse {
  /** Titel des Minispiels. */
  readonly titel: string;
  /** Erklärung im Katalog (Info-Zeichen am Titel). */
  readonly info: InfoSchluessel;
  /** Knöpfe für oben und unten (Steigen/Sinken bzw. hangauf/hangab). */
  readonly hoch: string;
  readonly runter: string;
  readonly sprint: string;
  /** Startknopf einer Renn-Probe. */
  readonly los: string;
  readonly windschatten: string;
  readonly thermik: string;
  /** Was auf der Strecke liegt: Tore im Flug, Gelände am Boden (ADR 0044). */
  readonly hindernis: RennHindernis;
  /** Beschreibung des Bildes für Bildschirmleser, mit und ohne Schrittmacher (Renn-Probe), je mit und ohne Thermik bzw.
   *  Sonnensteine (Nebelschlucht, Q2). */
  readonly bild: Readonly<Record<Schrittmacher, Readonly<Record<Streckenhilfen, string>>>>;
  /** Erklärung der Techniken dieser Rennklasse im Technikfenster, wo es eine eigene gibt. */
  readonly technikInfo: InfoSchluessel | null;
  /** Mit welcher Figur der Drache läuft: Flugfigur (Schlag und Gleiten) oder Standfigur im Gang. */
  readonly figur: 'flug' | 'gang';
}

export const RENN_KULISSE = {
  flug: {
    titel: 'Flugrennen', info: 'flugrennen', hoch: 'Steigen', runter: 'Sinken', sprint: 'Sprint', los: 'Losfliegen', windschatten: 'Windschatten',
    thermik: 'Thermik', hindernis: { art: 'tore', tor: 'Tor', tore: 'Tore', ohneTore: 'Keine Tore: Es zählt nur, ob du in der Zeit durchkommst' }, figur: 'flug', technikInfo: null,
    bild: {
      mit: {
        mit: 'Rennstrecke in Seitenansicht mit Toren aus Wimpelstangen, warmen, aufsteigenden Luftschlieren (Thermik) und dem Schrittmacher.',
        ohne: 'Rennstrecke in Seitenansicht mit Toren aus Wimpelstangen und dem Schrittmacher.',
      },
      ohne: {
        mit: 'Rennstrecke in Seitenansicht mit Toren aus Wimpelstangen und warmen, aufsteigenden Luftschlieren (Thermik).',
        ohne: 'Rennstrecke in Seitenansicht mit Toren aus Wimpelstangen.',
      },
    },
  },
  boden: {
    titel: 'Bodenrennen', info: 'felspfad', hoch: 'Hangauf', runter: 'Hangab', sprint: 'Schnellstoß', los: 'Loslaufen', windschatten: 'Spur',
    thermik: 'Sonnenstein', figur: 'gang', technikInfo: 'bodentechnik',
    hindernis: { art: 'gelaende', brocken: 'Felsbrocken', geroell: 'Geröll', platte: 'Felsplatte' },
    bild: {
      mit: {
        mit: 'Geröllhang in Seitenansicht mit Felsbrocken, Geröllfeldern, festen Felsplatten, warmen Sonnensteinen und dem Schrittmacher.',
        ohne: 'Geröllhang in Seitenansicht mit Felsbrocken, Geröllfeldern, festen Felsplatten und dem Schrittmacher.',
      },
      ohne: {
        mit: 'Geröllhang in Seitenansicht mit Felsbrocken, Geröllfeldern, festen Felsplatten und warmen Sonnensteinen.',
        ohne: 'Geröllhang in Seitenansicht mit Felsbrocken, Geröllfeldern und festen Felsplatten.',
      },
    },
  },
} as const satisfies Readonly<Record<Rennklasse, RennKulisse>>;
