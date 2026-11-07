/**
 * Neues Spiel (ADR 0007): ein Paar Funkendrachen und ihr erstes Ei im Nest, Gebäude in Stufe 1
 * (Holzstall mit 3 Boxen, Brutschuppen mit 2 Nestern, Laborkammer, Stube, Sonnenwiese), Startgeld,
 * Stallbursche und ein Willkommensbrief.
 *
 * Lehrgen: Beide Funkendrachen tragen verdeckt Albino (A/a). Etwa jedes vierte Ei ergibt einen Albino –
 * schon das erste kann einer sein; das Zuchtnotizbuch erschließt daraus den Trägerstatus der Eltern.
 */
import { leererStammbaum, trageEin } from '../abstammung.ts';
import type { AllelId, Geschlecht, LocusId } from '../genetik/typen.ts';
import { BRUT } from './daten/aufzucht.ts';
import { GEBAEUDE, START, STALLBURSCHE } from './daten/wirtschaft.ts';
import { erzeugeWildDrache } from './erzeugung.ts';
import { personalAusKandidat } from './gestuet.ts';
import { idNummer, mitDrache, zufallsname, zufallsstrom } from './grundlagen.ts';
import { frischesAngebot } from './markt.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { type GebaeudeId, type Lebensphase, type Plan, SPIELSTAND_VERSION, type Spielstand } from './typen.ts';
import { brutdauer, legeEier } from './zucht.ts';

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

const GRUENDER: readonly { geschlecht: Geschlecht; genotypen: Record<LocusId, AllelId[]> }[] = [
  { geschlecht: 'weiblich', genotypen: { ALB: ['A', 'a'] } },
  { geschlecht: 'maennlich', genotypen: { ALB: ['A', 'a'] } },
];

/** Kürzel für Verbandskennzeichen: Anfangsbuchstaben mehrerer Wörter oder die ersten zwei Buchstaben. */
export function gestuetKuerzel(name: string): string {
  const woerter = name
    .replace(/^(Gestüt|Hof|Zwinger|Zucht|Haus)\s+/i, '')
    .split(/[\s-]+/)
    .filter((w) => /\p{L}/u.test(w));
  const k = woerter.length >= 2 ? woerter[0]![0]! + woerter[1]![0]! : (woerter[0] ?? 'GD').slice(0, 2);
  return k.toLocaleUpperCase('de').replace(/Ä/g, 'A').replace(/Ö/g, 'O').replace(/Ü/g, 'U');
}

export function neuesSpiel(seed: number, optionen: NeuesSpielOptionen = {}): Spielstand {
  const name = optionen.gestuetName ?? START.gestuetName;
  let stand: Spielstand = {
    version: SPIELSTAND_VERSION,
    zufall: { seed: seed >>> 0, zaehler: 0 },
    woche: 0,
    gestuet: { name, kuerzel: gestuetKuerzel(name), geld: START.geld, ruf: START.ruf, goennerHilfen: 0 },
    gebaeude: Object.fromEntries((Object.keys(GEBAEUDE) as GebaeudeId[]).map((g) => [g, GEBAEUDE[g].start])) as Record<GebaeudeId, number>,
    drachen: {},
    eier: {},
    stammbaum: leererStammbaum(),
    bruthaus: { temperatur: BRUT.standardTemperatur },
    plaene: Object.fromEntries(START_PLAENE.map((p) => [p.id, p])),
    standardPlaene: STANDARDPLAENE,
    personal: [personalAusKandidat(STALLBURSCHE)],
    geraete: [],
    markt: { angebot: [], saettigung: {}, aufgefrischt: 0 },
    wettbewerb: { offeneStarts: [], ergebnisse: [] },
    tagewerke: { geplant: [], vorwoche: [] },
    post: [],
    ahnengalerie: [],
    einstellungen: { assistenzmodus: false },
    naechsteNummer: 1,
  };

  const strom = zufallsstrom(stand);
  stand = strom.stand;
  const z = strom.zufall;
  const ids: string[] = [];
  for (const g of GRUENDER) {
    const id = `D${stand.naechsteNummer}`;
    stand = { ...stand, naechsteNummer: stand.naechsteNummer + 1 };
    const rufname = zufallsname(z);
    const d = erzeugeWildDrache('funkendrache', z, {
      id, name: `${rufname} vom ${name}`, rufname, kennzeichen: `${stand.gestuet.kuerzel}-${idNummer(id)}`,
      woche: 0, alter: 48 + z.ganzzahl(0, 30), herkunft: 'start', geschlecht: g.geschlecht, genotypen: g.genotypen,
      bindung: 30 + z.ganzzahl(0, 12), trainiert: 0.1, erfahrung: 8 + z.ganzzahl(0, 10),
      lebensbuch: [{ woche: 0, art: 'ankunft', text: 'Gründer des Gestüts.' }],
    });
    stand = mitDrache({ ...stand, stammbaum: trageEin(stand.stammbaum, id) }, d);
    ids.push(id);
  }

  // Das erste Ei der beiden liegt schon im Nest und schlüpft sicher.
  const [mutter, vater] = ids as [string, string];
  const gelege = legeEier(stand, mutter, vater, 1, z);
  stand = gelege.stand;
  const ei = gelege.eier[0]!;
  const t = stand.bruthaus.temperatur;
  stand = {
    ...stand,
    eier: { [ei.id]: { ...ei, zustand: 'nest', brutBeginn: 0, schlupfWoche: brutdauer(t), bruttemperatur: t, schlupfSicher: true } },
  };

  const m = stand.drachen[mutter]!;
  const v = stand.drachen[vater]!;
  stand = schreibeBrief(stand, {
    art: 'mitteilung', absender: ABSENDER.stallbursche, betreff: 'Willkommen im Gestüt',
    text: `Willkommen auf dem ${name}! ${m.rufname} und ${v.rufname}, unsere beiden Funkendrachen, stehen im Stall, `
      + `und im Bruthaus liegt ihr erstes Ei im Nest. In etwa ${brutdauer(t)} Wochen schlüpft es – dann braucht der Kleine einen Namen.\n\n`
      + 'Fünf Tagewerke hast du jede Woche für die Drachen: trainieren, pflegen, spielen oder das Ei wenden. '
      + 'Um Futter und Stall kümmere ich mich.\n\nÜbrigens: Der Händler meinte, in der Linie der beiden habe es einmal einen weißen Drachen gegeben.',
  });

  const marktStrom = zufallsstrom(stand);
  return frischesAngebot(marktStrom.stand, marktStrom.zufall);
}
