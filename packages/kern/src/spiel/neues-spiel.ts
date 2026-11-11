/**
 * Neues Spiel (ADR 0007): ein Paar Funkendrachen und ihr erstes Ei im Nest, Gebäude in Stufe 1
 * (Holzstall mit 3 Boxen, Brutschuppen mit 2 Nestern, Laborkammer, Stube, Sonnenwiese), Startgeld,
 * Stallbursche und ein Willkommensbrief.
 *
 * Lehrgen (ADR 0012, `GRUENDERPAAR`): Beide Funkendrachen sind mischerbig am Grundton (Bernstein/Zitrin,
 * intermediär) – der Nachwuchs spaltet 1 : 2 : 1 in Bernstein, Gold und Zitrin auf, jedes Ei ist informativ. Als
 * zweite Lektion tragen beide verdeckt Albino (A/a): Etwa jedes vierte Ei ergibt einen Albino, schon das erste kann
 * einer sein; das Zuchtnotizbuch erschließt daraus den Trägerstatus der Eltern. Die Gründer unterscheiden sich
 * sichtbar in Musterung, Kopfkamm und Helligkeit, und ihnen fehlen die Ideal-Allele Quaste und Streifen.
 */
import { leererStammbaum, trageEin } from '../abstammung.ts';
import { BRUT } from './daten/aufzucht.ts';
import { GEBAEUDE, START, STALLBURSCHE } from './daten/wirtschaft.ts';
import { GRUENDERPAAR, GRUENDER_START } from './daten/zucht.ts';
import { erzeugeWildDrache } from './erzeugung.ts';
import { personalAusKandidat } from './gestuet.ts';
import { idNummer, mitDrache, zufallsname, zufallsstrom } from './grundlagen.ts';
import { frischesAngebot } from './markt.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { type GebaeudeId, type Lebensphase, type Plan, SPIELSTAND_VERSION, type Spielstand } from './typen.ts';
import { brutdauer, legeEier } from './zucht.ts';
import { leererZeitraum, starteZeit } from './zeit.ts';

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
    wettbewerb: { offeneStarts: [], ergebnisse: [], begegnungen: {}, ehrungen: [] },
    zuwendung: {
      schwerpunkte: [null, null, null, null, null], bestaetigt: null, frei: [], tage: { saison: '1-fruehling', genutzt: [] },
      ausflug: null, szenen: [], stimmung: {},
    },
    zeit: { gesehen: {}, halte: [], zeitraum: leererZeitraum(0, START.geld) },
    post: [],
    ahnengalerie: [],
    zucht: { halterEier: [], zuchtbuch: [], deckakte: [], farbschlaege: [] },
    einstellungen: { assistenzmodus: false },
    naechsteNummer: 1,
  };

  const strom = zufallsstrom(stand);
  stand = strom.stand;
  const z = strom.zufall;
  const ids: string[] = [];
  for (const g of GRUENDERPAAR) {
    const id = `D${stand.naechsteNummer}`;
    stand = { ...stand, naechsteNummer: stand.naechsteNummer + 1 };
    const rufname = zufallsname(z);
    const d = erzeugeWildDrache('funkendrache', z, {
      id, name: `${rufname} vom ${name}`, rufname, kennzeichen: `${stand.gestuet.kuerzel}-${idNummer(id)}`,
      woche: 0, alter: z.ganzzahl(...GRUENDER_START.alterWochen), herkunft: 'start', geschlecht: g.geschlecht, genotypen: g.genotypen,
      bindung: z.ganzzahl(...GRUENDER_START.bindung), trainiert: GRUENDER_START.trainiert, erfahrung: z.ganzzahl(...GRUENDER_START.erfahrung),
      lebensbuch: [{ woche: 0, art: 'ankunft', text: 'Gründer des Gestüts.' }],
    });
    stand = mitDrache({ ...stand, stammbaum: trageEin(stand.stammbaum, id) }, d);
    ids.push(id);
  }

  // Das erste Ei der beiden liegt schon im Nest und schlüpft sicher.
  const [mutter, vater] = ids as [string, string];
  // Vorschlag für die erste Jahreszeit: beide spielen und pflegen; ein Platz bleibt für den Schlüpfling frei.
  stand = {
    ...stand,
    zuwendung: {
      ...stand.zuwendung,
      schwerpunkte: [
        { taetigkeit: 'spielen', ziel: mutter }, { taetigkeit: 'spielen', ziel: vater },
        { taetigkeit: 'pflegen', ziel: mutter }, { taetigkeit: 'pflegen', ziel: vater }, null,
      ],
    },
  };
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
      + 'In jeder Jahreszeit verteilst du fünf Schwerpunkte auf die Drachen – trainieren, pflegen oder spielen –, und sie wirken '
      + 'jede Woche, bis du sie umstellst. Dazu hast du drei besondere Tage: für einen Ausflug, zum Üben einer Technik, '
      + 'zur Schauvorbereitung oder für die Brutpflege. Um Futter und Stall kümmere ich mich.\n\n'
      + 'Drück einfach auf „Weiter“: Die Zeit läuft, bis etwas deine Entscheidung braucht.\n\nAm Anschlagbrett hängen die Festtage: acht im Jahr, das erste schon nächste Woche. '
      + 'In der Dorfliga können unsere beiden gut mithalten; in die Regionalliga kommen wir, wenn sich unser Name herumspricht.\n\n'
      + 'Eier, die wir nicht selbst ausbrüten, nehmen gern Halter aus der Gegend – sie schreiben, wenn etwas schlüpft.\n\n'
      + `Schau dir die Farbe der beiden an: ${m.rufname} und ${v.rufname} sind golden, aber ihre Eltern waren bernsteinfarben und zitronengelb. `
      + 'Mal sehen, welche Farbe ihre Kinder bekommen. Und der Händler meinte, in der Linie habe es einmal einen weißen Drachen gegeben.',
  });

  const marktStrom = zufallsstrom(stand);
  return starteZeit(frischesAngebot(marktStrom.stand, marktStrom.zufall));
}
