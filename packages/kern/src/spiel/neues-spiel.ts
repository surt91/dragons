/**
 * Neues Spiel (ADR 0007, ADR 0031 mit Nachtrag Startgebäude): die Gebäude mit ihrer Startstufe (`GEBAEUDE[g].start`: Holzstall mit 3
 * Boxen, Brutschuppen mit 2 Nestern, Stube, Sonnenwiese; Labor und alles Weitere wird erst gebaut), Startgeld, Stallbursche, ein Willkommensbrief und die Gründer – je nach Startweg:
 *
 * - **klassisch** (ohne Angabe): ein Paar Funkendrachen und ihr erstes Ei im Nest. Lehrgen (ADR 0012, `GRUENDERPAAR`):
 *   Beide Funkendrachen sind mischerbig am Grundton (Bernstein/Zitrin, intermediär) – der Nachwuchs spaltet 1 : 2 : 1 in
 *   Bernstein, Gold und Zitrin auf, jedes Ei ist informativ. Als zweite Lektion tragen beide verdeckt Albino (A/a): Etwa
 *   jedes vierte Ei ergibt einen Albino, schon das erste kann einer sein; das Zuchtnotizbuch erschließt daraus den
 *   Trägerstatus der Eltern. Die Gründer unterscheiden sich sichtbar in Musterung, Kopfkamm und Helligkeit, und ihnen
 *   fehlen die Ideal-Allele Quaste und Streifen. Ohne weitere Angaben ist dieser Start Zug für Zug derselbe wie vor der
 *   Gründungsurkunde (Durchspieltest, Langzeit-Probe).
 * - **werkstatt**: das selbst entworfene Gründerpaar (`gruendung.ts`), ohne Ei (`GRUENDUNG_START_EI`), aber sofort
 *   verpaarbar.
 * - **markt**: zwei oder drei Tiere vom Gründungsmarkt, ebenfalls ohne Ei.
 * - **szenario** (ADR 0056): Gründer, Gold, Ruf und Gebäude aus dem Katalog (`SZENARIEN`), ohne Ei.
 */
import { leererStammbaum, trageEin } from '../abstammung.ts';
import { BRUT } from './daten/aufzucht.ts';
import { GEBAEUDE, START, STALLBURSCHE } from './daten/wirtschaft.ts';
import { GRUENDERPAAR, GRUENDER_START } from './daten/zucht.ts';
import { drachAusIndividuum, erzeugeWildDrache } from './erzeugung.ts';
import { personalAusKandidat } from './gestuet.ts';
import {
  type GruenderEntwurf, type GruenderPaar, entwurfIndividuum, gruendungsmarkt, pruefeGruenderpaar, pruefeMarktwahl, pruefeUrkunde,
} from './gruendung.ts';
import { bereinigeRufname, fuelleText, hauptart, idNummer, mitDrache, zufallsname, zufallsstrom } from './grundlagen.ts';
import { frischesAngebot } from './markt.ts';
import { ABSENDER, briefschluss, schreibeBrief } from './post.ts';
import { JOST_BRIEF } from './daten/post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichWillkommen } from './sprechtexte.ts';
import { startgeld, stellwerte } from './stellwerte.ts';
import {
  type Drache, type GebaeudeId, type Lebensphase, type Plan, type Schwierigkeit, SPIELSTAND_VERSION, Spielfehler, type Spielstand, type Wappen,
  type Zertifikat,
} from './typen.ts';
import type { Zufall } from '../zufall.ts';
import { brutdauer, legeEier } from './zucht.ts';
import { leererZeitraum, starteZeit } from './zeit.ts';
import { SCHWIERIGKEIT_OHNE_WAHL } from './daten/schwierigkeit.ts';
import { GRUENDUNG_START_EI, WAPPEN_VORGABE } from './daten/gruendung.ts';
import { LEERES_TROPHAEENZIMMER } from './fundstuecke.ts';
import { LEERE_WERKBANK } from './werkbank.ts';
import { KEINE_EXPEDITIONEN } from './unterwegs.ts';
import { KEINE_AUFTRAEGE } from './auftraege.ts';
import { szenarioInfo } from './szenario.ts';
import { SZENARIEN, SZENARIO_TEXTE, type SzenarioDef, type SzenarioId } from './daten/szenarien.ts';

/** Wie das Gestüt zu seinen Gründern kommt (`weg` wie `Gruendungsweg`). */
export type Gruenderwahl =
  | { readonly weg: 'klassisch' }
  /**
   * IDs der gewählten Angebote des Gründungsmarkts zum Weltsamen (`gruendungsmarkt(seed, schwierigkeit, wuerfe)`);
   * `wuerfe` wie dort, ohne Angabe ungewürfelt.
   */
  | { readonly weg: 'markt'; readonly angebote: readonly string[]; readonly wuerfe?: readonly number[] }
  | { readonly weg: 'werkstatt'; readonly paar: GruenderPaar }
  /**
   * Ein Szenario; der Grad ist immer Normal. Zu ihm gehört sein Weltsamen (`SZENARIEN[id].weltsamen`): Die App gründet
   * nur damit, Proben spielen es auch mit anderen.
   */
  | { readonly weg: 'szenario'; readonly szenario: SzenarioId };

export interface NeuesSpielOptionen {
  /** Zwingername des Gestüts. */
  readonly gestuetName?: string;
  /** Schwierigkeitsgrad; ohne Angabe bleibt das Feld leer und es gilt „Normal“ (`stellwerte`). */
  readonly schwierigkeit?: Schwierigkeit;
  /** Kürzel der Kennzeichen; ohne Angabe aus dem Namen (`gestuetKuerzel`). */
  readonly kuerzel?: string;
  /** Name des Züchters (Gründungsurkunde); leer oder ohne Angabe steht keiner im Stand. */
  readonly zuechter?: string;
  /** Wappen (Gründungsurkunde); ohne Angabe bleibt das Feld leer und es gilt `WAPPEN_VORGABE`. */
  readonly wappen?: Wappen;
  /** Startweg mit Gründern; ohne Angabe klassisch, und das Feld `gruendung` bleibt leer. */
  readonly gruender?: Gruenderwahl;
  /** Spielmodus ohne Abschied (Entscheidung 2026-11-25); ohne Angabe `false`. */
  readonly ohneAbschied?: boolean;
}

/**
 * Vorgefertigte Futterpläne (ADR 0039: ohne Training): Aufzucht für Jungtiere, „Ausgewogen“ für Erwachsene, dazu zwei
 * Kostpläne für Drachen im Training. Jeder Nährstoff wirkt nur bis zur vollen Deckung; darüber machen Eiweiß und Fett dick
 * (`AUFZUCHT.ueberschussAb`) und Elementarstoff Bauchweh (`AUFZUCHT.elementGrenze`). Die Kostpläne decken deshalb genau
 * den Mehrbedarf im Training und bleiben unter beiden Grenzen (Befund 2026-12-04).
 */
export const START_PLAENE: readonly Plan[] = [
  { id: 'plan-aufzucht', name: 'Aufzucht', futter: { hammel: 2, fisch: 1, erz: 1, beeren: 1 } },
  { id: 'plan-ausgewogen', name: 'Ausgewogen', futter: { hammel: 2, fisch: 1, erz: 1 } },
  // Ein halber Hammel mehr schließt die Eiweißlücke im Training.
  { id: 'plan-kraft', name: 'Kraftfutter', futter: { hammel: 2.5, fisch: 1, erz: 1 } },
  // Dazu eine halbe Portion Kohle: Odem-Kraft und -Reichweite wachsen nur mit Elementarstoff.
  { id: 'plan-feuer', name: 'Feuerfutter', futter: { hammel: 2.5, fisch: 1, erz: 1, kohle: 0.5 } },
];

const STANDARDPLAENE: Readonly<Record<Lebensphase, string>> = {
  schluepfling: 'plan-aufzucht', jungdrache: 'plan-aufzucht', halbstarker: 'plan-aufzucht', adult: 'plan-ausgewogen', alt: 'plan-ausgewogen',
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

/**
 * Prüft die Angaben der Gründung: Urkunde (sofern Kürzel, Züchter oder Wappen angegeben sind), Werkstatt-Paar bzw.
 * Wahl auf dem Gründungsmarkt gegen die Voreinstellung.
 */
export function pruefeNeuesSpiel(seed: number, optionen: NeuesSpielOptionen): string | null {
  const name = optionen.gestuetName ?? START.gestuetName;
  if (optionen.kuerzel !== undefined || optionen.zuechter !== undefined || optionen.wappen !== undefined) {
    const grund = pruefeUrkunde({
      name, zuechter: optionen.zuechter ?? '', kuerzel: optionen.kuerzel ?? gestuetKuerzel(name), wappen: optionen.wappen ?? WAPPEN_VORGABE,
    });
    if (grund) return grund;
  }
  const grad = optionen.schwierigkeit ?? SCHWIERIGKEIT_OHNE_WAHL;
  const g = optionen.gruender;
  if (!g) return null;
  switch (g.weg) {
    case 'klassisch': return null;
    case 'werkstatt': return pruefeGruenderpaar(g.paar, grad);
    case 'markt': return pruefeMarktwahl(gruendungsmarkt(seed, grad, g.wuerfe), g.angebote, grad);
    case 'szenario':
      if (!Object.hasOwn(SZENARIEN, g.szenario)) return 'Dieses Szenario gibt es nicht.';
      return grad === SCHWIERIGKEIT_OHNE_WAHL ? null : 'Ein Szenario hat seine feste Voreinstellung.';
    default: return g satisfies never;
  }
}

/** Ein Gründer aus einem Entwurf (Werkstatt, Gründungsmarkt), mit den Startwerten der Gründer. */
interface GruenderVorlage {
  readonly entwurf: GruenderEntwurf;
  readonly rufname: string | null;
  readonly alter: number | null;
  readonly zertifikate: readonly Zertifikat[];
  readonly ankunft: string;
}

export function neuesSpiel(seed: number, optionen: NeuesSpielOptionen = {}): Spielstand {
  const fehler = pruefeNeuesSpiel(seed, optionen);
  if (fehler) throw new Spielfehler('gruendung', fehler);
  const name = optionen.gestuetName ?? START.gestuetName;
  const schwierigkeit = optionen.schwierigkeit ?? SCHWIERIGKEIT_OHNE_WAHL;
  const w = stellwerte({ schwierigkeit });
  const vorgabe: SzenarioDef | null = optionen.gruender?.weg === 'szenario' ? SZENARIEN[optionen.gruender.szenario] : null;
  const geld = vorgabe?.geld ?? startgeld(w);
  const zuechter = optionen.zuechter?.trim() ? { zuechter: optionen.zuechter.trim() } : {};
  let stand: Spielstand = {
    version: SPIELSTAND_VERSION,
    zufall: { seed: seed >>> 0, zaehler: 0 },
    woche: 0,
    gestuet: { name, kuerzel: optionen.kuerzel ?? gestuetKuerzel(name), geld, ruf: vorgabe?.ruf ?? START.ruf, goennerHilfen: 0, ...zuechter, wappen: optionen.wappen ?? WAPPEN_VORGABE },
    gebaeude: Object.fromEntries((Object.keys(GEBAEUDE) as GebaeudeId[]).map((g) => [g, vorgabe?.gebaeude[g] ?? GEBAEUDE[g].start])) as Record<GebaeudeId, number>,
    drachen: {},
    eier: {},
    stammbaum: leererStammbaum(),
    bruthaus: { modus: BRUT.standardModus },
    plaene: Object.fromEntries(START_PLAENE.map((p) => [p.id, p])),
    standardPlaene: STANDARDPLAENE,
    personal: [personalAusKandidat(w, STALLBURSCHE)],
    geraete: [],
    markt: { angebot: [], saettigung: {}, aufgefrischt: 0 },
    wettbewerb: { offeneStarts: [], ergebnisse: [], begegnungen: {}, ehrungen: [] },
    zuwendung: {
      schwerpunkte: [null, null, null, null, null], bestaetigt: null, frei: [], tage: { saison: '1-fruehling', genutzt: [] },
      ausflug: null, szenen: [], stimmung: {},
    },
    zeit: { gesehen: {}, halte: [], zeitraum: leererZeitraum(0, geld) },
    ausfluege: { erlebt: {}, geruechte: [], gegenstaende: [] },
    trophaeenzimmer: LEERES_TROPHAEENZIMMER,
    pinnwand: { gesehen: {} },
    werkbank: LEERE_WERKBANK,
    expeditionen: KEINE_EXPEDITIONEN,
    rivalen: { begegnet: {} },
    auftraege: KEINE_AUFTRAEGE,
    atelier: { deko: {} },
    post: [],
    ahnengalerie: [],
    zucht: { halterEier: [], zuchtbuch: [], deckakte: [], farbschlaege: [] },
    einstellungen: { assistenzmodus: false, ...(optionen.ohneAbschied ? { ohneAbschied: true } : {}) },
    schwierigkeit,
    gruendung: { weg: optionen.gruender?.weg ?? 'klassisch' },
    ...(optionen.gruender?.weg === 'szenario' ? { szenario: { id: optionen.gruender.szenario } } : {}),
    naechsteNummer: 1,
  };

  const strom = zufallsstrom(stand);
  stand = strom.stand;
  const z = strom.zufall;
  const wahl = optionen.gruender ?? { weg: 'klassisch' as const };
  let ids: string[];
  switch (wahl.weg) {
    case 'klassisch': {
      ids = [];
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
      break;
    }
    case 'werkstatt': {
      const vorlagen = wahl.paar.map((entwurf): GruenderVorlage => ({
        entwurf, rufname: entwurf.name !== undefined ? bereinigeRufname(entwurf.name) : null, alter: null, zertifikate: [], ankunft: 'Gründer des Gestüts, nach eigenem Entwurf gezüchtet.',
      }));
      ({ stand, ids } = setzeGruender(stand, vorlagen, z));
      break;
    }
    case 'markt': {
      const angebote = gruendungsmarkt(seed, schwierigkeit, wahl.wuerfe);
      const vorlagen = wahl.angebote.map((id): GruenderVorlage => {
        const a = angebote.find((x) => x.id === id)!;
        return { entwurf: a.entwurf, rufname: a.name, alter: a.alterWochen, zertifikate: a.zertifikate, ankunft: `Gründer des Gestüts, vom Gründungsmarkt. ${a.herkunft}` };
      });
      ({ stand, ids } = setzeGruender(stand, vorlagen, z));
      break;
    }
    case 'szenario': {
      const vorlagen = SZENARIEN[wahl.szenario].gruender.map((entwurf): GruenderVorlage => ({
        entwurf, rufname: entwurf.name, alter: null, zertifikate: [], ankunft: 'Gründer des Gestüts.',
      }));
      ({ stand, ids } = setzeGruender(stand, vorlagen, z));
      break;
    }
    default: return wahl satisfies never;
  }

  // Das erste Ei liegt schon im Nest und schlüpft sicher – nur auf Startwegen mit Start-Ei (`GRUENDUNG_START_EI`) und
  // wenn es ein Paar derselben Art gibt. Sonst kann der Spieler das Paar gleich in der ersten Woche verpaaren.
  const paar = erstesPaar(stand, ids);
  const mitEi = paar !== null && GRUENDUNG_START_EI[wahl.weg];
  if (paar) {
    const [mutter, vater] = paar;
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
  }
  if (paar && mitEi) {
    const [mutter, vater] = paar;
    const gelege = legeEier(stand, mutter, vater, 1, z);
    stand = gelege.stand;
    const ei = gelege.eier[0]!;
    const modus = stand.bruthaus.modus;
    stand = {
      ...stand,
      eier: { [ei.id]: { ...ei, zustand: 'nest', brutBeginn: 0, schlupfWoche: brutdauer(modus), brutmodus: modus, schlupfSicher: true } },
    };
  }

  stand = schreibeBrief(stand, { art: 'mitteilung', absender: ABSENDER.stallbursche, betreff: 'Willkommen im Gestüt', text: willkommen(stand, wahl.weg, ids, paar !== null, mitEi),
    aufnahmen: aufnahmen(sprichWillkommen(wahl.weg, mitEi ? 'ei' : paar !== null ? 'paar' : 'leer')),
  });

  const marktStrom = zufallsstrom(stand);
  return starteZeit(frischesAngebot(marktStrom.stand, marktStrom.zufall));
}

/** Gründer aus Entwürfen in den Stall: IDs, Namen und Startwerte wie im klassischen Start, Genom und Muster vom Entwurf. */
function setzeGruender(stand0: Spielstand, vorlagen: readonly GruenderVorlage[], z: Zufall): { stand: Spielstand; ids: string[] } {
  let stand = stand0;
  const ids: string[] = [];
  for (const v of vorlagen) {
    const id = `D${stand.naechsteNummer}`;
    stand = { ...stand, naechsteNummer: stand.naechsteNummer + 1 };
    const rufname = v.rufname ?? zufallsname(z);
    const d: Drache = drachAusIndividuum(v.entwurf.art, entwurfIndividuum(v.entwurf, id), z, {
      id, name: `${rufname} vom ${stand.gestuet.name}`, rufname, kennzeichen: `${stand.gestuet.kuerzel}-${idNummer(id)}`,
      woche: 0, alter: v.alter ?? z.ganzzahl(...GRUENDER_START.alterWochen), herkunft: 'start',
      bindung: z.ganzzahl(...GRUENDER_START.bindung), trainiert: GRUENDER_START.trainiert, erfahrung: z.ganzzahl(...GRUENDER_START.erfahrung),
      zertifikate: v.zertifikate, lebensbuch: [{ woche: 0, art: 'ankunft', text: v.ankunft }],
    });
    stand = mitDrache({ ...stand, stammbaum: trageEin(stand.stammbaum, id) }, d);
    ids.push(id);
  }
  return { stand, ids };
}

/** Erstes Weibchen und erstes Männchen derselben Art unter den Gründern (Mutter, Vater) oder `null`. */
function erstesPaar(stand: Spielstand, ids: readonly string[]): readonly [string, string] | null {
  const tiere = ids.map((id) => stand.drachen[id]!);
  for (const m of tiere.filter((d) => d.geschlecht === 'weiblich')) {
    const v = tiere.find((d) => d.geschlecht === 'maennlich' && hauptart(d.artanteile) === hauptart(m.artanteile));
    if (v) return [m.id, v.id];
  }
  return null;
}

/** Willkommensbrief des Stallburschen (Erzählung). Der klassische Start erzählt vom Lehrgen. */
function willkommen(stand: Spielstand, weg: Gruenderwahl['weg'], ids: readonly string[], mitPaar: boolean, mitEi: boolean): string {
  const name = stand.gestuet.name;
  const namen = ids.map((id) => stand.drachen[id]!.rufname);
  const aufzaehlung = namen.length > 1 ? `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}` : (namen[0] ?? '');
  const jostSchluss = briefschluss(JOST_BRIEF.gruss, JOST_BRIEF.name);
  const wochen = brutdauer(stand.bruthaus.modus);
  const dauerText = wochen === 1 ? 'einer Woche' : `etwa ${wochen} Wochen`;
  const ei = mitEi ? `Im Bruthaus liegt ihr erstes Ei, in ${dauerText} schlüpft es.\n\n`
    : mitPaar ? 'Das Bruthaus ist noch leer, doch die Gründer sind zuchtreif: Wenn du magst, verpaarst du gleich diese Woche ein Paar.\n\n' : '';
  switch (weg) {
    case 'klassisch': {
      const [m, v] = namen;
      return `Willkommen auf dem ${name}! ${m} und ${v}, unsere beiden Funkendrachen, stehen schon im Stall. `
        + `Im Bruthaus liegt ihr erstes Ei, in ${dauerText} schlüpft es.\n\n`
        + 'Die beiden sind golden, ihre Eltern waren es nicht. Welche Farbe die Jungen wohl bekommen? '
        + 'Der Händler meint, in der Linie gab es einmal einen weißen Drachen.\n\n'
        + jostSchluss;
    }
    case 'werkstatt':
      return `Willkommen auf dem ${name}! ${aufzaehlung} stehen schon im Stall, genau so, wie du sie dir gedacht hast. ${ei}`
        + `Ich habe frisches Stroh eingestreut. Sag mir, womit wir anfangen.\n\n${jostSchluss}`;
    case 'markt':
      return `Willkommen auf dem ${name}! ${aufzaehlung} sind vom Gründungsmarkt gut angekommen und stehen im Stall. ${ei}`
        + `Ich habe frisches Stroh eingestreut. Sag mir, womit wir anfangen.\n\n${jostSchluss}`;
    case 'szenario': {
      const s = szenarioInfo(stand)!;
      return `${fuelleText(SZENARIO_TEXTE.brief, null, { gestuet: name, gruender: aufzaehlung, lage: s.lage })}\n\n`
        + `${fuelleText(SZENARIO_TEXTE.briefZiel, null, { ziel: s.ziel, jahr: String(s.jahre) })}\n\n${jostSchluss}`;
    }
    default: return weg satisfies never;
  }
}
