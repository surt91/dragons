/**
 * Trophäen (Spieltest 2026-11-13, „Trophäen und Hort“, Schritt 1 und 2): Gleiche Pokale und Rosetten bilden einen
 * Stapel mit Anzahl, besondere Erfolge sind Einzelstücke. Ausgestellt werden sie im Pokalschrank des Trophäenzimmers
 * (trophaeenzimmer.ts); das frühere Regal im Kontor ist abgelöst, seine gespeicherte Wahl liest nur noch der
 * automatische Pokalschrank.
 *
 * - **Stapel:** Platz 1–3 eines Starts, je Liga × Disziplin × Platz ein Stück (Platz 1 Pokal, 2 und 3 Rosette).
 * - **Einzelstücke:** der Sieg einer Meisterschaft (Meistertitel, statt eines Pokals im Stapel; je Disziplin eine eigene
 *   Trophäe: Turnierpokal, Rennpokal, ADR 0042, Ehrenrosette und Schützenpokal, ADR 0043), jeder Championtitel
 *   eines Drachen (`CHAMPION_SIEGE` Siege in einer Disziplin), jede Ehrung der Jahreswertung (Rang 1 ist „Gestüt des
 *   Jahres“, in der Kampfliga der Ligapokal, ADR 0033) und jeder anerkannte Farbschlag. Ein Ligakampf allein bringt kein Stück.
 */
import { absoluteWoche, festerZufall, kalender } from './grundlagen.ts';
import { naechsteMeisterschaft } from './festtage.ts';
import { DISZIPLIN_NAMEN, JAHRESWERTUNG, LIGA_REIHENFOLGE, LIGEN } from './daten/wettbewerb.ts';
import { type Groesse, PREISANSAGE, TROPHAEEN_FORM, TROPHAEEN_GROESSE, type TrophaeenArt } from './daten/trophaeenzimmer.ts';
import { type EhrenSieg, ehrenSiege, wertungsTitel } from './jahreswertung.ts';
import { wertetAlsLiga } from './kampfliga-plan.ts';
import { type Disziplin, type Ehrung, type Liga, type Spielstand } from './typen.ts';
import { CHAMPION_SIEGE, championName, istChampion, istMeistersieg, meistertitel } from './wettbewerb.ts';
import { ehrenplatz } from './wettbewerb-einheit.ts';
import { stammkaempfer } from './kampfliga.ts';
import { type Pokal, pokale } from './wettbewerb-anzeige.ts';

export type { TrophaeenArt };

export interface Trophaee {
  /**
   * Stabiler Schlüssel für die Auswahl, z. B. `stapel:dorf:schau:1`, `meister:<veranstaltungId>`, `champion:<drachenId>:schau`,
   * `ehrung:1:dorf:rennen`, `farbschlag:<id>`. Gespeichert (Regal, Pokalschrank): Sein Aufbau ändert sich nur mit einer Migration.
   */
  readonly schluessel: string;
  readonly art: TrophaeenArt;
  /** Kurzer Name, z. B. „Dorfschau, Platz 1“ oder „Gestüt des Jahres – Dorfliga Schau, Jahr 1“. */
  readonly name: string;
  /** Liga und Disziplin (beim Farbschlag `null`; beim Championtitel die niedrigste Liga seiner Siege). */
  readonly liga: Liga | null;
  readonly disziplin: Disziplin | null;
  /** Platz bzw. Rang der Jahreswertung (beim Farbschlag und Championtitel `null`). */
  readonly platz: 1 | 2 | 3 | null;
  /** Metall bzw. Rosette: Gold für Platz 1, Einzelstücke ohne Platz in Gold. */
  readonly stufe: 'gold' | 'silber' | 'bronze';
  /** Wie oft gewonnen (Einzelstücke: 1). */
  readonly anzahl: number;
  readonly einzelstueck: boolean;
  /** Woche des jüngsten Gewinns. */
  readonly woche: number;
  /** Namen der Drachen, die das Stück gewonnen haben (ohne Doppelte, neueste zuerst; Ehrung und Farbschlag: leer). */
  readonly drachen: readonly string[];
}

const STUFE = { 1: 'gold', 2: 'silber', 3: 'bronze' } as const;
const LIGA_WERT: Readonly<Record<Liga, number>> = { dorf: 1, regional: 2, koeniglich: 3 };
const ART_FOLGE: Readonly<Record<TrophaeenArt, number>> = {
  turnierpokal: 0, rennpokal: 1, ehrenrosette: 2, schuetzenpokal: 3, championpokal: 4, ligapokal: 5, ehrenteller: 6, urkunde: 7, pokal: 8, rosette: 9,
};

/** Ein Sieg im Feldrennen der Rennmeisterschaft bringt den eigenen Rennpokal (C8, ADR 0042). */
function istRennpokal(p: Pick<Pokal, 'disziplin' | 'meisterschaft' | 'platz'>): boolean {
  return p.disziplin === 'rennen' && p.meisterschaft && p.platz === 1;
}

/** Ein Sieg in der Großen Kür der Schaumeisterschaft bringt die eigene Ehrenrosette (C10, ADR 0043). */
function istEhrenrosette(p: Pick<Pokal, 'disziplin' | 'meisterschaft' | 'platz'>): boolean {
  return p.disziplin === 'schau' && p.meisterschaft && p.platz === 1;
}

/** Ein Sieg in der Zielschieß-Meisterschaft bringt den eigenen Schützenpokal (C10, ADR 0043). */
function istSchuetzenpokal(p: Pick<Pokal, 'disziplin' | 'meisterschaft' | 'platz'>): boolean {
  return p.disziplin === 'zielschiessen' && p.meisterschaft && p.platz === 1;
}

/** Eigene Stücke für den Sieg in einer Meisterschaft. */
type Meisterstueck = Extract<TrophaeenArt, 'turnierpokal' | 'rennpokal' | 'ehrenrosette' | 'schuetzenpokal'>;

/** Name des Meisterstücks in der Liga. */
const MEISTERSTUECK_NAME = {
  turnierpokal: 'kampfturnier', rennpokal: 'rennpokal', ehrenrosette: 'ehrenrosette', schuetzenpokal: 'schuetzenpokal',
} as const satisfies Record<Meisterstueck, keyof (typeof LIGEN)[Liga]>;

/** Das eigene Stück, das dieser Sieg bringt; `null`: Er zählt im Stapel. */
function meisterstueck(p: Pick<Pokal, 'disziplin' | 'meisterschaft' | 'platz' | 'turnier'>): Meisterstueck | null {
  if (p.turnier && p.platz === 1) return 'turnierpokal';
  if (istRennpokal(p)) return 'rennpokal';
  if (istEhrenrosette(p)) return 'ehrenrosette';
  return istSchuetzenpokal(p) ? 'schuetzenpokal' : null;
}

/** Wertvollere zuerst: Einzelstücke, dann Königlich vor Regional vor Dorf, Platz 1 vor 2 vor 3, dann das jüngere. */
function vergleiche(a: Trophaee, b: Trophaee): number {
  return Number(b.einzelstueck) - Number(a.einzelstueck)
    || (b.liga ? LIGA_WERT[b.liga] : 0) - (a.liga ? LIGA_WERT[a.liga] : 0)
    || (a.platz ?? 4) - (b.platz ?? 4)
    || ART_FOLGE[a.art] - ART_FOLGE[b.art]
    || b.woche - a.woche
    || (a.schluessel < b.schluessel ? -1 : a.schluessel > b.schluessel ? 1 : 0);
}

/** Alle Trophäen des Gestüts, Stapel zusammengefasst, die wertvollsten zuerst. */
export function trophaeen(stand: Spielstand): Trophaee[] {
  const stuecke: Trophaee[] = [];
  const einzeln = new Map<string, Trophaee>();
  const stapel = new Map<string, { t: Trophaee; drachen: { name: string; woche: number }[] }>();
  for (const p of pokale(stand)) {
    const meister = meisterstueck(p);
    if (meister) {
      const schluessel = pokalSchluessel(p);
      const da = einzeln.get(schluessel);
      // Mehrere eigene Drachen können dieselbe Meisterschaft gewinnen: ein Stück, das alle nennt
      einzeln.set(schluessel, da ? { ...da, drachen: [...new Set([...da.drachen, p.drache])] } : {
        schluessel, art: meister, name: `${LIGEN[p.liga][MEISTERSTUECK_NAME[meister]]}, Jahr ${kalender(p.woche).jahr}`,
        liga: p.liga, disziplin: p.disziplin, platz: 1, stufe: 'gold', anzahl: 1, einzelstueck: true, woche: p.woche, drachen: [p.drache],
      });
      continue;
    }
    const schluessel = pokalSchluessel(p);
    const da = stapel.get(schluessel);
    if (da) {
      da.t = { ...da.t, anzahl: da.t.anzahl + 1, woche: Math.max(da.t.woche, p.woche) };
      da.drachen.push({ name: p.drache, woche: p.woche });
    } else {
      stapel.set(schluessel, {
        t: {
          schluessel, art: p.platz === 1 ? 'pokal' : 'rosette', name: `${LIGEN[p.liga][p.disziplin]}, Platz ${p.platz}`,
          liga: p.liga, disziplin: p.disziplin, platz: p.platz, stufe: STUFE[p.platz], anzahl: 1, einzelstueck: false, woche: p.woche, drachen: [],
        },
        drachen: [{ name: p.drache, woche: p.woche }],
      });
    }
  }
  stuecke.push(...einzeln.values());
  for (const { t, drachen } of stapel.values()) {
    const namen = [...drachen].sort((a, b) => b.woche - a.woche).map((d) => d.name);
    stuecke.push({ ...t, drachen: [...new Set(namen)] });
  }
  for (const c of championtitel(stand)) {
    const drache = stand.drachen[c.drachenId]?.name ?? c.drachenId;
    stuecke.push({
      schluessel: championSchluessel(c), art: 'championpokal', name: `Champion ${DISZIPLIN_NAMEN[c.disziplin]}: ${drache}`,
      liga: c.liga, disziplin: c.disziplin, platz: null, stufe: 'gold', anzahl: 1, einzelstueck: true, woche: c.woche, drachen: [drache],
    });
  }
  for (const e of stand.wettbewerb.ehrungen ?? []) {
    const rang = Math.min(3, Math.max(1, e.rang)) as 1 | 2 | 3;
    const name = rang === 1 ? `${wertungsTitel(e.liga, e.disziplin)}, Jahr ${e.jahr}` : `Jahreswertung ${LIGEN[e.liga].bezeichnung} ${DISZIPLIN_NAMEN[e.disziplin]}, Platz ${rang}, Jahr ${e.jahr}`;
    // Der Erste der Kampfliga bekommt den Ligapokal statt des Ehrentellers (ADR 0033); Zweiter und Dritter den Teller.
    const art: TrophaeenArt = bringtLigapokal(e) ? 'ligapokal' : 'ehrenteller';
    stuecke.push({
      schluessel: ehrungSchluessel(e), art, name, liga: e.liga, disziplin: e.disziplin, platz: rang,
      stufe: STUFE[rang], anzahl: 1, einzelstueck: true, woche: absoluteWoche(e.jahr, JAHRESWERTUNG.ehrungWoche), drachen: [],
    });
  }
  for (const f of stand.zucht?.farbschlaege ?? []) {
    stuecke.push({
      schluessel: farbschlagSchluessel(f), art: 'urkunde', name: `Farbschlag „${f.name}“`, liga: null, disziplin: null, platz: null,
      stufe: 'gold', anzahl: 1, einzelstueck: true, woche: f.woche, drachen: [],
    });
  }
  return stuecke.sort(vergleiche);
}

/** Ein Championtitel: Drache, Disziplin, die Siege, die ihn gebracht haben, und deren niedrigste Liga. */
export interface Championtitel {
  readonly drachenId: string;
  readonly disziplin: Disziplin;
  /** Woche des entscheidenden Siegs. */
  readonly woche: number;
  /** Die zählenden Siege bis zum Titel, ältester zuerst (`CHAMPION_SIEGE` Stück). */
  readonly siege: readonly EhrenSieg[];
  /** Niedrigste Liga dieser Siege: Aus Dorfsiegen wird ein kleiner Pokal (Auftraggeber, 2026-12-11). */
  readonly liga: Liga;
}

/**
 * Championtitel aus den Ergebnissen: Ein Drache trägt ihn in einer Disziplin ab dem Sieg, mit dem `istChampion` gilt
 * (`woche` = Woche dieses Siegs; Siege nach `ehrenSiege`, mit dem Ligapokal). Abgeleitet, nicht aus dem Titeltext.
 */
export function championtitel(stand: Spielstand): Championtitel[] {
  const siege = new Map<string, EhrenSieg[]>();
  const titel: Championtitel[] = [];
  for (const e of ehrenSiege(stand)) {
    const k = `${e.drachenId}:${e.disziplin}`;
    const bisher = [...(siege.get(k) ?? []), e];
    siege.set(k, bisher);
    if (istChampion(bisher.length) && !istChampion(bisher.length - 1)) {
      const liga = bisher.reduce((m, x) => (LIGA_REIHENFOLGE.indexOf(x.liga) < LIGA_REIHENFOLGE.indexOf(m) ? x.liga : m), e.liga);
      titel.push({ drachenId: e.drachenId, disziplin: e.disziplin, woche: e.woche, siege: bisher, liga });
    }
  }
  return titel;
}

/**
 * Platzbedarf einer Trophäe im Pokalschrank und ob sie nur ins oberste Fach passt: groß ist ein Stück ab der Liga seiner
 * Art (`TROPHAEEN_FORM.grossAb`) – Championtitel (niedrigste Liga seiner Siege) und Meistertitel ab der Regionalliga, alles andere in der
 * Königlichen Liga.
 */
export function trophaeenGroesse(t: Pick<Trophaee, 'art' | 'liga'>): { readonly groesse: Groesse; readonly nurOben: boolean } {
  const ab = TROPHAEEN_FORM[t.art].grossAb;
  const gross = t.liga !== null && LIGA_REIHENFOLGE.indexOf(t.liga) >= LIGA_REIHENFOLGE.indexOf(ab);
  return gross ? { groesse: TROPHAEEN_GROESSE.gross, nurOben: true } : { groesse: TROPHAEEN_GROESSE.klein, nurOben: false };
}

// ---------------------------------------------------------------- Schlüssel, Herkunft und Preisverleihung

/** Schlüssel des Stücks, das ein Platz 1–3 bringt: der Turnierpokal bzw. Meistertitel ein eigenes Stück, sonst der Stapel. */
function pokalSchluessel(p: Pick<Pokal, 'veranstaltungId' | 'liga' | 'disziplin' | 'platz' | 'meisterschaft' | 'turnier'>): string {
  if (p.turnier && p.platz === 1) return `turnier:${p.veranstaltungId}`;
  if (istRennpokal(p)) return `rennpokal:${p.veranstaltungId}`;
  return istMeistersieg(p) ? `meister:${p.veranstaltungId}` : `stapel:${p.liga}:${p.disziplin}:${p.platz}`;
}

function championSchluessel(c: { readonly drachenId: string; readonly disziplin: Disziplin }): string {
  return `champion:${c.drachenId}:${c.disziplin}`;
}

function ehrungSchluessel(e: Pick<Ehrung, 'jahr' | 'liga' | 'disziplin'>): string {
  return `ehrung:${e.jahr}:${e.liga}:${e.disziplin}`;
}

function farbschlagSchluessel(f: { readonly id: string }): string {
  return `farbschlag:${f.id}`;
}

/** Bringt diese Ehrung den Ligapokal (Erster der Kampfliga, ADR 0033) – und damit dem Stammkämpfer einen Sieg? */
function bringtLigapokal(e: Pick<Ehrung, 'rang' | 'disziplin'>): boolean {
  return e.rang === 1 && wertetAlsLiga(e.disziplin);
}

/** Ein Gewinn, der zu einer Trophäe gehört: wann, wo (Veranstaltung bzw. Wertung), mit welchem Drachen, welcher Platz. */
export interface TrophaeenGewinn {
  readonly woche: number;
  /** Veranstaltung („Frühlingsfest: Dorfschau“), Wertung oder Anlass. */
  readonly anlass: string;
  /** Der Drache (ID und Name); `null` bei Ehrungen ohne Stammkämpfer und beim Farbschlag. */
  readonly drachenId: string | null;
  readonly drache: string | null;
  /** Platz bzw. Rang der Jahreswertung; `null` beim Championtitel und Farbschlag. */
  readonly platz: number | null;
}

/**
 * Herkunft einer Trophäe (Schlüssel aus `trophaeen`), jüngster Gewinn zuerst: bei einem Stapel jeder Sieg bzw. Platz,
 * sonst der eine Gewinn. Leer, wenn es die Trophäe nicht gibt.
 */
export function trophaeenHerkunft(stand: Spielstand, schluessel: string): TrophaeenGewinn[] {
  const gewinne: TrophaeenGewinn[] = [];
  for (const p of pokale(stand)) {
    if (pokalSchluessel(p) === schluessel) gewinne.push({ woche: p.woche, anlass: p.veranstaltung, drachenId: p.drachenId, drache: p.drache, platz: p.platz });
  }
  for (const c of championtitel(stand)) {
    if (championSchluessel(c) !== schluessel) continue;
    // Alle Siege, die den Titel gebracht haben, damit klar ist, wofür er steht
    const drache = stand.drachen[c.drachenId]?.name ?? c.drachenId;
    c.siege.forEach((x, i) => gewinne.push({ woche: x.woche, anlass: `${x.anlass} · ${i + 1}. Sieg`, drachenId: c.drachenId, drache, platz: null }));
  }
  for (const e of stand.wettbewerb.ehrungen ?? []) {
    if (ehrungSchluessel(e) !== schluessel) continue;
    const id = bringtLigapokal(e) ? stammkaempfer(stand, e.liga, e.jahr) : null;
    gewinne.push({
      woche: absoluteWoche(e.jahr, JAHRESWERTUNG.ehrungWoche), anlass: `Jahreswertung ${LIGEN[e.liga].bezeichnung} ${DISZIPLIN_NAMEN[e.disziplin]}`,
      drachenId: id, drache: id ? stand.drachen[id]?.name ?? id : null, platz: e.rang,
    });
  }
  for (const f of stand.zucht?.farbschlaege ?? []) {
    if (farbschlagSchluessel(f) === schluessel) gewinne.push({ woche: f.woche, anlass: 'Farbschlag anerkannt', drachenId: null, drache: null, platz: null });
  }
  return gewinne.sort((a, b) => b.woche - a.woche);
}

/**
 * Wofür eine Trophäe steht, kurz für Statuszeile und Listen (Spieltest 10, Punkt 13): Veranstaltung, Jahr und Drache des
 * jüngsten Gewinns – ohne zu wiederholen, was der Name schon sagt (Jahr bei Meister-, Turnierpokal und Ehrung, Drache beim
 * Championpokal). `null`, wenn es nichts zu ergänzen gibt.
 */
export function trophaeenAnlass(stand: Spielstand, t: Trophaee): string | null {
  const g = trophaeenHerkunft(stand, t.schluessel)[0];
  if (!g) return null;
  const jahr = `Jahr ${kalender(g.woche).jahr}`;
  const mitDrache = (text: string): string => (g.drache ? `${text} · ${g.drache}` : text);
  switch (t.art) {
    case 'pokal':
    case 'rosette': return mitDrache(`${t.anzahl > 1 ? 'zuletzt ' : ''}${g.anlass}, ${jahr}`);
    case 'turnierpokal':
    case 'rennpokal':
    case 'ehrenrosette':
    case 'schuetzenpokal': return mitDrache(g.anlass);
    case 'championpokal': {
      const c = championtitel(stand).find((x) => championSchluessel(x) === t.schluessel);
      const letzter = c?.siege.at(-1);
      return letzter ? `${CHAMPION_SIEGE}. Sieg: ${letzter.anlass}, ${jahr}` : null;
    }
    case 'ehrenteller':
    case 'ligapokal': return g.drache;
    case 'urkunde': return `anerkannt im ${jahr}`;
    default: return t.art satisfies never;
  }
}

/** Ein Preis der Preisverleihung: die Trophäe, wie sie im Trophäenzimmer steht, und der Gewinn, der sie gebracht hat. */
export interface Preis {
  readonly trophaee: Trophaee;
  readonly gewinn: TrophaeenGewinn;
}

/** Der erzählte Satz zur Preisverleihung: je Festtag (Kennung) oder Ehrung (Jahr) bleibt es derselbe. */
export function preisansage(stand: Spielstand, art: keyof typeof PREISANSAGE, anlass: string): string {
  return festerZufall(stand.zufall.seed, `preisansage:${anlass}`).auswahl<string>(PREISANSAGE[art]);
}

/**
 * Preise eines Festtags für die Preisverleihung: je eigenem Sieg (`ehrenplatz` 1, selbst oder vom Personal geführt) die
 * Trophäe, die er ins Trophäenzimmer bringt – der Pokal seines Stapels bzw. der Meisterpokal –, und ein Championtitel,
 * den der Sieg vollendet. Ein Ligakampf bringt keinen Pokal (ADR 0033); sein Preis ist der Ligapokal (`preiseDerEhrung`).
 */
export function preiseAmFesttag(stand: Spielstand, festtagId: string): Preis[] {
  const alle = new Map(trophaeen(stand).map((t) => [t.schluessel, t]));
  const champions = championtitel(stand);
  const preise: Preis[] = [];
  for (const e of stand.wettbewerb.ergebnisse) {
    if (e.festtag !== festtagId || ehrenplatz(e) !== 1) continue;
    const drache = stand.drachen[e.drachenId]?.name ?? e.drachenId;
    const gewinn: TrophaeenGewinn = { woche: e.woche, anlass: e.veranstaltung, drachenId: e.drachenId, drache, platz: 1 };
    const pokal = alle.get(pokalSchluessel({
      veranstaltungId: e.veranstaltungId, liga: e.liga, disziplin: e.disziplin, platz: 1,
      meisterschaft: e.meisterschaft, ...(e.turnier ? { turnier: true as const } : {}),
    }));
    if (pokal) preise.push({ trophaee: pokal, gewinn });
    const c = champions.find((x) => x.drachenId === e.drachenId && x.disziplin === e.disziplin && x.woche === e.woche);
    const champion = c ? alle.get(championSchluessel(c)) : undefined;
    if (champion && !preise.some((x) => x.trophaee.schluessel === champion.schluessel)) preise.push({ trophaee: champion, gewinn: { ...gewinn, platz: null } });
  }
  return preise;
}

/**
 * Preise der Jahreswertung eines Jahres (Ehrung in Woche 24): je Ehrung des eigenen Gestüts der Ehrenteller bzw. der
 * Ligapokal, dazu ein Championtitel, den der Ligapokal dem Stammkämpfer vollendet.
 */
export function preiseDerEhrung(stand: Spielstand, jahr: number): Preis[] {
  const alle = new Map(trophaeen(stand).map((t) => [t.schluessel, t]));
  const woche = absoluteWoche(jahr, JAHRESWERTUNG.ehrungWoche);
  const preise: Preis[] = [];
  for (const e of stand.wettbewerb.ehrungen ?? []) {
    if (e.jahr !== jahr) continue;
    const schluessel = ehrungSchluessel(e);
    const t = alle.get(schluessel);
    const gewinn = trophaeenHerkunft(stand, schluessel)[0];
    if (t && gewinn) preise.push({ trophaee: t, gewinn });
  }
  for (const c of championtitel(stand)) {
    // Ein Championtitel aus der Woche der Ehrung kommt vom Ligapokal: In Woche 24 liegt kein Festtag (`FESTTAGE`).
    if (c.woche !== woche) continue;
    const t = alle.get(championSchluessel(c));
    const gewinn = t ? trophaeenHerkunft(stand, t.schluessel)[0] : undefined;
    if (t && gewinn) preise.push({ trophaee: t, gewinn });
  }
  return preise;
}

/**
 * Titel, die ein Drache heute trägt (Spieltest 2, Nr. 20), der wichtigste zuerst: ein Meistertitel gilt ab dem Sieg
 * bis zur nächsten Meisterschaft derselben Disziplin und Liga (höhere Liga zuerst), dann jeder Championtitel (bleibt).
 * Abgeleitet aus den Ergebnissen (`istMeistersieg`, `championtitel`), nicht aus den gespeicherten Titeltexten; ohne Jahreszahl.
 */
export function ehrentitel(stand: Spielstand, drachenId: string): string[] {
  const ergebnisse = stand.wettbewerb.ergebnisse;
  const aktiv = (e: Spielstand['wettbewerb']['ergebnisse'][number]): boolean =>
    stand.woche <= naechsteMeisterschaft(e.disziplin, e.woche) &&
    !ergebnisse.some((x) => x.meisterschaft && x.liga === e.liga && x.disziplin === e.disziplin && x.woche > e.woche && x.woche <= stand.woche);
  const meister = ergebnisse
    .filter((e) => e.drachenId === drachenId && istMeistersieg(e) && aktiv(e))
    .sort((a, b) => LIGA_REIHENFOLGE.indexOf(b.liga) - LIGA_REIHENFOLGE.indexOf(a.liga) || b.woche - a.woche)
    .map((e) => meistertitel(e.liga, e.disziplin));
  const champion = championtitel(stand).filter((c) => c.drachenId === drachenId).map((c) => championName(c.disziplin));
  return [...new Set([...meister, ...champion])];
}
