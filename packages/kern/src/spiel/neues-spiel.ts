/**
 * Neues Spiel: Start-Gestüt mit Gründern der Slice-Arten, Lehrgen, Startgeld, 6 Stallplätzen
 * und dem Stallburschen.
 *
 * Lehrgen: Das Funkendrachen-Paar trägt beide verdeckt Albino (A/a). Etwa jedes vierte Ei
 * ergibt einen Albino; das Zuchtnotizbuch erschließt daraus den Trägerstatus der Eltern.
 */
import { leererStammbaum, trageEin } from '../abstammung.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import type { AllelId, Geschlecht, LocusId } from '../genetik/typen.ts';
import { BRUT } from './daten/aufzucht.ts';
import { START, STALLBURSCHE } from './daten/wirtschaft.ts';
import { erzeugeWildDrache } from './erzeugung.ts';
import { personalAusKandidat } from './gestuet.ts';
import { mitDrache, zufallsname, zufallsstrom } from './grundlagen.ts';
import { frischesAngebot } from './markt.ts';
import { type Lebensphase, type Plan, SPIELSTAND_VERSION, type Spielstand } from './typen.ts';

export interface NeuesSpielOptionen {
  /** Zwingername des Gestüts. */
  readonly gestuetName?: string;
}

/** Vorgefertigte Pläne: Aufzucht für Jungtiere, Erhaltung für Erwachsene, dazu je ein Trainingsplan. */
export const START_PLAENE: readonly Plan[] = [
  { id: 'plan-aufzucht', name: 'Aufzucht', futter: { hammel: 2, fisch: 1, erz: 1, beeren: 1 }, training: null },
  { id: 'plan-erhaltung', name: 'Erhaltung', futter: { hammel: 2, fisch: 1, erz: 1 }, training: null },
  { id: 'plan-rennen', name: 'Renntraining', futter: { hammel: 3, fisch: 1, erz: 1 }, training: 'rennen' },
  { id: 'plan-schau', name: 'Schautraining', futter: { hammel: 3, fisch: 1, erz: 1, beeren: 2 }, training: 'schau' },
];

const STANDARDPLAENE: Readonly<Record<Lebensphase, string>> = {
  schluepfling: 'plan-aufzucht', jungdrache: 'plan-aufzucht', halbstarker: 'plan-aufzucht', adult: 'plan-erhaltung', alt: 'plan-erhaltung',
};

const GRUENDER: readonly { art: ArtId; geschlecht: Geschlecht; genotypen?: Record<LocusId, AllelId[]> }[] = [
  { art: 'glutdrache', geschlecht: 'weiblich' },
  { art: 'glutdrache', geschlecht: 'maennlich' },
  { art: 'wyvern', geschlecht: 'maennlich' },
  { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { ALB: ['A', 'a'] } },
  { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { ALB: ['A', 'a'] } },
];

export function neuesSpiel(seed: number, optionen: NeuesSpielOptionen = {}): Spielstand {
  let stand: Spielstand = {
    version: SPIELSTAND_VERSION,
    zufall: { seed: seed >>> 0, zaehler: 0 },
    woche: 0,
    gestuet: { name: optionen.gestuetName ?? START.gestuetName, geld: START.geld, ruf: START.ruf, stallplaetze: START.stallplaetze, goennerHilfen: 0 },
    drachen: {},
    eier: {},
    stammbaum: leererStammbaum(),
    brutkammer: { temperatur: BRUT.standardTemperatur },
    plaene: Object.fromEntries(START_PLAENE.map((p) => [p.id, p])),
    standardPlaene: STANDARDPLAENE,
    personal: [personalAusKandidat(STALLBURSCHE)],
    geraete: [],
    markt: { angebot: [], saettigung: {}, aufgefrischt: 0 },
    wettbewerb: { offeneStarts: [], ergebnisse: [] },
    einstellungen: { assistenzmodus: false },
    naechsteNummer: 1,
  };

  const strom = zufallsstrom(stand);
  stand = strom.stand;
  const z = strom.zufall;
  for (const g of GRUENDER) {
    const id = `D${stand.naechsteNummer}`;
    stand = { ...stand, naechsteNummer: stand.naechsteNummer + 1 };
    const d = erzeugeWildDrache(g.art, z, {
      id, name: `${zufallsname(z)} vom ${stand.gestuet.name}`, woche: 0, alter: 30 + z.ganzzahl(0, 40),
      herkunft: 'start', geschlecht: g.geschlecht, genotypen: g.genotypen, bindung: 40 + z.ganzzahl(0, 20), trainiert: 0.1,
    });
    stand = mitDrache({ ...stand, stammbaum: trageEin(stand.stammbaum, id) }, d);
  }

  const marktStrom = zufallsstrom(stand);
  return frischesAngebot(marktStrom.stand, marktStrom.zufall);
}
