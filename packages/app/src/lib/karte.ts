/**
 * Wandkarte im Kontor (design/systeme/abenteuer.md, „Karte im Kontor“): wo die Ausflugsziele auf dem Kartenbild liegen
 * (rein, ohne DOM). Was auf der Karte steht, sagt der Kern (`karte(stand)`: je Ziel unbekannt, besucht, abgeschlossen,
 * ob die Reisekarte es anbietet, die gehobenen Schätze und ob eine bekannte Schatzsuche dort offen ist); hier steht nur
 * die Lage im Bild.
 *
 * Das Kartenbild `kontor/karte` ist gemalt (alte Landkarte, 1200 × 900, Skizze nach `werkzeuge/raeume/layout.py`
 * `KARTE` mit denselben Lagen; test/abenteuer.test.ts gleicht ab), mit der Landschaft aller Ziele, Gestüt und Stadt,
 * aber ohne Schrift: Die Namen setzt die App darüber, auch die der Ausflugsziele vor dem ersten Besuch. Ein neues Ziel
 * im Kern meldet hier einen Typfehler – und braucht seine Landschaft im Kartenbild.
 */
import type { AusflugszielId, KartenOrt } from '@drachen/kern';

/** Schlüssel des Kartenbilds im Manifest. */
export const KARTE_BILD = 'kontor/karte';

/** Lage im Kartenbild als Anteil von Breite und Höhe (0…1, Norden oben). */
export interface KartenLage {
  readonly u: number;
  readonly v: number;
}

/** Gestüt und Stadt, von Spielbeginn an auf der Karte. */
export const GESTUET_LAGE: KartenLage = { u: 0.46, v: 0.51 };
export const STADT_LAGE: KartenLage = { u: 0.76, v: 0.68 };

/** Lage der Ausflugsziele auf der Karte (Mitte des Ziels, G2). */
export const ZIEL_LAGE: Readonly<Record<AusflugszielId, KartenLage>> = {
  gestuet: GESTUET_LAGE,
  wald: { u: 0.2, v: 0.34 },
  kueste: { u: 0.19, v: 0.67 },
  bergsee: { u: 0.49, v: 0.24 },
  ruinen: { u: 0.68, v: 0.44 },
  wolkenkamm: { u: 0.85, v: 0.17 },
  nebelinseln: { u: 0.53, v: 0.8 },
};

/**
 * Wie ein Ziel auf der Karte steht: gar nicht, noch nicht besucht (die Reisekarte bietet es an), nur gehört (eine
 * Schatzsuche oder Expedition dort ist bekannt), besucht, abgeschlossen (ein Schatz gehoben oder eine Expedition gelungen).
 */
export type KartenAnsicht = 'verborgen' | 'unbesucht' | 'gehoert' | 'besucht' | 'abgeschlossen';

/** Ansicht eines Ziels aus dem Stand des Kerns: Unbekanntes bleibt verborgen, außer das Buch nennt es schon oder die Reisekarte bietet es an. */
export function kartenAnsicht(o: KartenOrt): KartenAnsicht {
  switch (o.zustand) {
    case 'unbekannt':
      if (o.offen || o.expeditionen.length > 0) return 'gehoert';
      return o.angeboten ? 'unbesucht' : 'verborgen';
    case 'besucht': return 'besucht';
    case 'abgeschlossen': return 'abgeschlossen';
    default: return o.zustand satisfies never;
  }
}

/** Zustand in Worten (für Bildschirmleser; „noch nicht besucht“ steht auch auf dem Etikett). */
export const KARTEN_ANSICHT_TEXT = {
  verborgen: '',
  unbesucht: 'noch nicht besucht',
  gehoert: 'nur gehört',
  besucht: 'besucht',
  abgeschlossen: 'erkundet',
} as const satisfies Record<KartenAnsicht, string>;
