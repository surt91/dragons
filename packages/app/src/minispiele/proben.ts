/**
 * Ansicht der kurzen Proben im Abenteuer (`PROBEN_KULISSEN` im Kern: Name und Aufgabe) – rein, ohne DOM. Die Proben
 * laufen in den vorhandenen Minispielen; eine eigene Kulisse (Schlucht, Dornenranken) ist noch nicht gezeichnet, sie
 * nutzen die Kulisse ihres Spiels. Das steht als Vermerk im Spiel (App-Regel 10) und in
 * design/beobachtungen/raeume-und-bilder.md. Eine neue Kulisse meldet hier einen Typfehler.
 */
import type { ProbenDisziplin, ProbenErgebnis, ProbenKulisse } from '@drachen/kern';
import type { InfoSchluessel } from '../lib/katalog.ts';
import type { BildId } from '../raeume/typen.ts';
import { STAND_AUSSTATTUNG, type ZielAusstattung, type ZielGestalt } from './zielschiessen/kulisse.ts';

export interface ProbenAnsicht {
  /** Vermerk im Spiel, solange die eigene Kulisse fehlt (`null`, sobald sie gezeichnet ist). */
  readonly platzhalter: string | null;
  /** Gemalte 16:9-Kulisse im Manifest (`null`, solange das Spiel seinen eigenen Hintergrund nutzt). */
  readonly bild: BildId | null;
  /** Wie die Ziele eines Zielschießens aussehen (für Rennen und Kampf ohne Bedeutung: `bahn`). */
  readonly ziele: ZielGestalt;
  /** Was vom Schießstand in der Kulisse steht (für Rennen und Kampf ohne Bedeutung). Proben haben keine Wimpel. */
  readonly ausstattung: ZielAusstattung;
}

/** Proben im Freien: Wind und Brüstung wie am Stand, aber ohne Festtags-Wimpel. */
const DRAUSSEN: ZielAusstattung = { ...STAND_AUSSTATTUNG, wimpel: false };

/** Proben drinnen (Burgkeller, Leuchtturm): kein Wind, keine Brüstung, der Drache steht auf dem Boden. */
const DRINNEN: ZielAusstattung = { wimpel: false, wind: false, bruestung: false };

export const PROBEN_ANSICHT: Readonly<Record<ProbenKulisse, ProbenAnsicht>> = {
  schlucht: { platzhalter: null, bild: 'minispiele/kulisse-probe-schlucht', ziele: 'bahn', ausstattung: DRAUSSEN },
  ranken: { platzhalter: null, bild: 'minispiele/kulisse-probe-ranken', ziele: 'ranke', ausstattung: DRINNEN },
  // Platzhalter (K10): eigene Kulisse der Laternen-Galerie fehlt noch, vorläufig der Burgkeller der Ranken-Probe
  laterne: { platzhalter: 'Vorläufig in der Kulisse des Burgkellers.', bild: 'minispiele/kulisse-probe-ranken', ziele: 'laterne', ausstattung: DRINNEN },
  steinkreis: { platzhalter: null, bild: 'minispiele/kulisse-probe-steinkreis', ziele: 'bahn', ausstattung: DRAUSSEN },
  brandung: { platzhalter: null, bild: 'minispiele/kulisse-probe-brandung', ziele: 'bahn', ausstattung: DRAUSSEN },
  firn: { platzhalter: null, bild: 'minispiele/kulisse-probe-firn', ziele: 'bahn', ausstattung: DRAUSSEN },
  gruft: { platzhalter: null, bild: 'minispiele/kulisse-probe-gruft', ziele: 'bahn', ausstattung: DRAUSSEN },
};

/** Art einer Probe, wie die Wahl im Ausflug sie nennt: ein Wettbewerbsspiel oder „Karte lesen“. */
export type ProbenArt = ProbenDisziplin | 'karte';

/** Erklärung im Katalog und Beschriftung des Knopfs „selbst“ je Art der Probe. */
export const PROBEN_ART: Readonly<Record<ProbenArt, { readonly info: InfoSchluessel; readonly selbst: string }>> = {
  rennen: { info: 'probe', selbst: 'Selbst spielen' },
  zielschiessen: { info: 'probe', selbst: 'Selbst spielen' },
  kampf: { info: 'probe', selbst: 'Selbst kämpfen' },
  karte: { info: 'karteLesen', selbst: 'Selbst lesen' },
};

/** Art der Probe zu ihrem Ergebnis. */
export function probenArt(p: ProbenErgebnis): ProbenArt {
  switch (p.art) {
    case 'disziplin': return p.disziplin;
    case 'karte': return 'karte';
    default: return p satisfies never;
  }
}
