/**
 * Ansicht der kurzen Proben im Abenteuer (`PROBEN_KULISSEN` im Kern: Name und Aufgabe) – rein, ohne DOM. Die Proben
 * laufen in den vorhandenen Minispielen vor einer eigenen gemalten Kulisse (`bild`). Fehlt sie noch, nutzt die Probe die
 * Kulisse ihres Spiels mit Vermerk (`platzhalter`, App-Regel 10, design/beobachtungen/raeume-und-bilder.md). Eine neue
 * Kulisse meldet hier einen Typfehler.
 */
import type { Jahreszeit, ProbenDisziplin, ProbenErgebnis, ProbenKulisse, Rennklasse } from '@drachen/kern';
import type { InfoSchluessel } from '../lib/katalog.ts';
import type { BildId } from '../raeume/typen.ts';
import { BRANDUNG, type EbenenSatz, FESTTAG_EBENEN, HAFENAUSFAHRT, KLAMM, KRISTALLSPALTE, NEBELSCHLUCHT, WINDSCHARTE } from './rennen/ebenen.ts';
import { STAND_AUSSTATTUNG, type ZielAusstattung, type ZielGestalt } from './zielschiessen/kulisse.ts';

export interface ProbenAnsicht {
  /** Vermerk im Spiel, solange die eigene Kulisse fehlt (`null`, sobald sie gezeichnet ist). */
  readonly platzhalter: string | null;
  /** Gemalte 16:9-Kulisse im Manifest (`null`, solange das Spiel seinen eigenen Hintergrund nutzt oder die Renn-Probe
   *  eine Parallax-Strecke hat, `PROBEN_STRECKE`). */
  readonly bild: BildId | null;
  /** Wie die Ziele eines Zielschießens aussehen (für Rennen und Kampf ohne Bedeutung: `bahn`). */
  readonly ziele: ZielGestalt;
  /** Was vom Schießstand in der Kulisse steht (für Rennen und Kampf ohne Bedeutung). Proben haben keine Wimpel. */
  readonly ausstattung: ZielAusstattung;
}

/** Proben im Freien: Wind und Brüstung wie am Stand, aber ohne Festtags-Wimpel. */
const DRAUSSEN: ZielAusstattung = { ...STAND_AUSSTATTUNG, wimpel: false };

/** Proben ohne Schießstand (Burgkeller, Leuchtturm, Kraterfirn): kein Wind, keine Brüstung, der Drache steht auf dem Boden. */
const OHNE_STAND: ZielAusstattung = { wimpel: false, wind: false, bruestung: false };

export const PROBEN_ANSICHT: Readonly<Record<ProbenKulisse, ProbenAnsicht>> = {
  schlucht: { platzhalter: null, bild: null, ziele: 'bahn', ausstattung: DRAUSSEN },
  kristallspalte: { platzhalter: null, bild: null, ziele: 'bahn', ausstattung: DRAUSSEN },
  windscharte: { platzhalter: null, bild: null, ziele: 'bahn', ausstattung: DRAUSSEN },
  nebelschlucht: { platzhalter: null, bild: null, ziele: 'bahn', ausstattung: DRAUSSEN },
  ranken: { platzhalter: null, bild: 'minispiele/kulisse-probe-ranken', ziele: 'ranke', ausstattung: OHNE_STAND },
  eiche: { platzhalter: null, bild: 'minispiele/kulisse-probe-eiche', ziele: 'eichenranke', ausstattung: OHNE_STAND },
  laterne: { platzhalter: null, bild: 'minispiele/kulisse-probe-laterne', ziele: 'laterne', ausstattung: OHNE_STAND },
  steinkreis: { platzhalter: null, bild: 'minispiele/kulisse-probe-steinkreis', ziele: 'bahn', ausstattung: DRAUSSEN },
  brandung: { platzhalter: null, bild: null, ziele: 'bahn', ausstattung: DRAUSSEN },
  hafenausfahrt: { platzhalter: null, bild: null, ziele: 'bahn', ausstattung: DRAUSSEN },
  firn: { platzhalter: null, bild: 'minispiele/kulisse-probe-firn', ziele: 'eis', ausstattung: OHNE_STAND },
  gruft: { platzhalter: null, bild: 'minispiele/kulisse-probe-gruft', ziele: 'bahn', ausstattung: DRAUSSEN },
};

/**
 * Strecke einer Renn-Probe (P8): gemalte Parallax-Ebenen je Ort, je Ort ein Satz (Flugproben nur mit Fliegern, Q1). `null`: Der Ort
 * hat noch keinen Satz und zeigt sein stehendes Bild aus `PROBEN_ANSICHT` (Übergang bis P8b, vermerkt in
 * design/beobachtungen/raeume-und-bilder.md) – oder die Probe ist kein Rennen.
 */
export const PROBEN_STRECKE = {
  schlucht: KLAMM,
  kristallspalte: KRISTALLSPALTE,
  windscharte: WINDSCHARTE,
  nebelschlucht: NEBELSCHLUCHT,
  ranken: null,
  eiche: null,
  laterne: null,
  steinkreis: null,
  brandung: BRANDUNG,
  hafenausfahrt: HAFENAUSFAHRT,
  firn: null,
  gruft: null,
} as const satisfies Readonly<Record<ProbenKulisse, EbenenSatz | null>>;

/**
 * Was ein Rennen hinter die Strecke malt: Ebenen (Ort der Probe, sonst Festtag in seiner Jahreszeit) und ggf. ein
 * stehendes Bild. Der Satz des Orts gilt nur, wenn er zur Rennklasse passt (ein Flug-Satz hat kein Gelände für ein
 * Bodenrennen); die Proben legen ihre Rennklasse im Kern fest, der Test `rennen-ebenen.test.ts` gleicht beides ab.
 */
export function rennHintergrund(kulisse: ProbenKulisse | null, rennklasse: Rennklasse, jahreszeit: Jahreszeit): { readonly ebenen: EbenenSatz; readonly bild: BildId | null } {
  if (kulisse === null) return { ebenen: FESTTAG_EBENEN[rennklasse][jahreszeit], bild: null };
  const satz: EbenenSatz | null = PROBEN_STRECKE[kulisse];
  if (satz?.klasse === rennklasse) return { ebenen: satz, bild: null };
  // Das stehende Bild des Orts kennt keine Jahreszeit: grünes Gelände
  return { ebenen: FESTTAG_EBENEN[rennklasse].fruehling, bild: PROBEN_ANSICHT[kulisse].bild };
}

/** Art einer Probe, wie die Wahl im Ausflug sie nennt: ein Wettbewerbsspiel oder „Karte lesen“. */
export type ProbenArt = ProbenDisziplin | 'karte';

/** Erklärung im Katalog und Beschriftung des Knopfs „selbst“ je Art der Probe. */
export const PROBEN_ART: Readonly<Record<ProbenArt, { readonly info: InfoSchluessel; readonly selbst: string }>> = {
  rennen: { info: 'probe', selbst: 'Selbst spielen' },
  zielschiessen: { info: 'probe', selbst: 'Selbst spielen' },
  kampf: { info: 'probe', selbst: 'Selbst kämpfen' },
  karte: { info: 'karteLesen', selbst: 'Selbst lesen' },
};

/** Erklärung zum Ergebnis einer Probe: ihre Art, nach dem Aufgeben die Regel dazu. */
export function probenInfo(p: ProbenErgebnis): InfoSchluessel {
  switch (p.art) {
    case 'disziplin': return PROBEN_ART[p.disziplin].info;
    case 'karte': return PROBEN_ART.karte.info;
    case 'aufgegeben': return 'abgebrochen';
    default: return p satisfies never;
  }
}
