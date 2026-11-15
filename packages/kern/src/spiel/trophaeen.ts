/**
 * Trophäen im Kontor (Spieltest 2026-11-13, „Trophäen und Hort“, Schritt 1 und 2): Gleiche Pokale und Rosetten
 * bilden einen Stapel mit Anzahl, besondere Erfolge sind Einzelstücke. Das Regal zeigt höchstens
 * `TROPHAEEN.regalPlaetze` Stücke; der Spieler wählt sie aus, sonst stehen dort die wertvollsten.
 *
 * - **Stapel:** Platz 1–3 eines Starts, je Liga × Disziplin × Platz ein Stück (Platz 1 Pokal, 2 und 3 Rosette).
 * - **Einzelstücke:** der Sieg einer Meisterschaft (Meistertitel, statt eines Pokals im Stapel), jeder Championtitel
 *   eines Drachen (`CHAMPION_SIEGE` Siege in einer Disziplin), jede Ehrung der Jahreswertung (Rang 1 ist „Gestüt des
 *   Jahres“) und jeder anerkannte Farbschlag.
 */
import { absoluteWoche, kalender } from './grundlagen.ts';
import { DISZIPLIN_NAMEN, JAHRESWERTUNG, LIGEN, TROPHAEEN } from './daten/wettbewerb.ts';
import { GROSS_IN_LIGA, type Groesse, TROPHAEEN_FORM, TROPHAEEN_GROESSE, type TrophaeenArt } from './daten/trophaeenzimmer.ts';
import { wertungsTitel } from './jahreswertung.ts';
import { type Disziplin, type Liga, type Spielstand, Spielfehler } from './typen.ts';
import { istChampion, istMeistersieg, meistertitel } from './wettbewerb.ts';
import { pokale } from './wettbewerb-anzeige.ts';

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
  /** Liga und Disziplin (beim Farbschlag `null`, beim Championtitel ohne Liga). */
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
const ART_FOLGE: Readonly<Record<TrophaeenArt, number>> = { meisterpokal: 0, championpokal: 1, ehrenteller: 2, urkunde: 3, pokal: 4, rosette: 5 };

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
  const stapel = new Map<string, { t: Trophaee; drachen: { name: string; woche: number }[] }>();
  for (const p of pokale(stand)) {
    if (istMeistersieg(p)) {
      stuecke.push({
        schluessel: `meister:${p.veranstaltungId}`, art: 'meisterpokal', name: `${meistertitel(p.liga, p.disziplin)}, Jahr ${kalender(p.woche).jahr}`,
        liga: p.liga, disziplin: p.disziplin, platz: 1, stufe: 'gold', anzahl: 1, einzelstueck: true, woche: p.woche, drachen: [p.drache],
      });
      continue;
    }
    const schluessel = `stapel:${p.liga}:${p.disziplin}:${p.platz}`;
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
  for (const { t, drachen } of stapel.values()) {
    const namen = [...drachen].sort((a, b) => b.woche - a.woche).map((d) => d.name);
    stuecke.push({ ...t, drachen: [...new Set(namen)] });
  }
  for (const c of championtitel(stand)) {
    const drache = stand.drachen[c.drachenId]?.name ?? c.drachenId;
    stuecke.push({
      schluessel: `champion:${c.drachenId}:${c.disziplin}`, art: 'championpokal', name: `Champion ${DISZIPLIN_NAMEN[c.disziplin]}: ${drache}`,
      liga: null, disziplin: c.disziplin, platz: null, stufe: 'gold', anzahl: 1, einzelstueck: true, woche: c.woche, drachen: [drache],
    });
  }
  for (const e of stand.wettbewerb.ehrungen ?? []) {
    const rang = Math.min(3, Math.max(1, e.rang)) as 1 | 2 | 3;
    const name = rang === 1 ? `${wertungsTitel(e.liga, e.disziplin)}, Jahr ${e.jahr}` : `Jahreswertung ${LIGEN[e.liga].bezeichnung} ${DISZIPLIN_NAMEN[e.disziplin]}, Platz ${rang}, Jahr ${e.jahr}`;
    stuecke.push({
      schluessel: `ehrung:${e.jahr}:${e.liga}:${e.disziplin}`, art: 'ehrenteller', name, liga: e.liga, disziplin: e.disziplin, platz: rang,
      stufe: STUFE[rang], anzahl: 1, einzelstueck: true, woche: absoluteWoche(e.jahr, JAHRESWERTUNG.ehrungWoche), drachen: [],
    });
  }
  for (const f of stand.zucht?.farbschlaege ?? []) {
    stuecke.push({
      schluessel: `farbschlag:${f.id}`, art: 'urkunde', name: `Farbschlag „${f.name}“`, liga: null, disziplin: null, platz: null,
      stufe: 'gold', anzahl: 1, einzelstueck: true, woche: f.woche, drachen: [],
    });
  }
  return stuecke.sort(vergleiche);
}

/**
 * Championtitel aus den Ergebnissen: Ein Drache trägt ihn in einer Disziplin ab dem Sieg, mit dem `istChampion` gilt
 * (`woche` = Woche dieses Siegs). Abgeleitet, nicht aus dem Titeltext.
 */
export function championtitel(stand: Spielstand): { readonly drachenId: string; readonly disziplin: Disziplin; readonly woche: number }[] {
  const siege = new Map<string, number>();
  const titel: { drachenId: string; disziplin: Disziplin; woche: number }[] = [];
  const ergebnisse = [...stand.wettbewerb.ergebnisse].filter((e) => e.platz === 1).sort((a, b) => a.woche - b.woche);
  for (const e of ergebnisse) {
    const k = `${e.drachenId}:${e.disziplin}`;
    const n = (siege.get(k) ?? 0) + 1;
    siege.set(k, n);
    if (istChampion(n) && !istChampion(n - 1)) titel.push({ drachenId: e.drachenId, disziplin: e.disziplin, woche: e.woche });
  }
  return titel;
}

/**
 * Platzbedarf einer Trophäe im Pokalschrank und ob sie nur ins oberste Fach passt: groß sind Meister- und
 * Championtitel und alles aus der Königlichen Liga (`TROPHAEEN_FORM`, `GROSS_IN_LIGA`).
 */
export function trophaeenGroesse(t: Pick<Trophaee, 'art' | 'liga'>): { readonly groesse: Groesse; readonly nurOben: boolean } {
  const gross = TROPHAEEN_FORM[t.art].gross || (t.liga !== null && GROSS_IN_LIGA[t.liga]);
  return gross ? { groesse: TROPHAEEN_GROESSE.gross, nurOben: true } : { groesse: TROPHAEEN_GROESSE.klein, nurOben: false };
}

/** Ob der Spieler das Regal selbst bestückt hat (sonst stehen dort automatisch die wertvollsten Stücke). */
export function trophaeenGewaehlt(stand: Spielstand): boolean {
  return Array.isArray(stand.wettbewerb.ausgestellt);
}

/**
 * Die Stücke im Regal, die wertvollsten zuerst: die Wahl des Spielers (`stand.wettbewerb.ausgestellt`), sonst die
 * ersten `TROPHAEEN.regalPlaetze` aus `trophaeen`.
 */
export function ausgestellteTrophaeen(stand: Spielstand): Trophaee[] {
  const alle = trophaeen(stand);
  const wahl = stand.wettbewerb.ausgestellt;
  if (!Array.isArray(wahl)) return alle.slice(0, TROPHAEEN.regalPlaetze);
  const gewaehlt = new Set(wahl);
  return alle.filter((t) => gewaehlt.has(t.schluessel)).slice(0, TROPHAEEN.regalPlaetze);
}

/** Prüft eine Auswahl fürs Regal; liefert den Grund oder `null`. */
export function pruefeTrophaeenAuswahl(stand: Spielstand, schluessel: readonly string[]): string | null {
  if (schluessel.length > TROPHAEEN.regalPlaetze) return `Im Regal sind nur ${TROPHAEEN.regalPlaetze} Plätze.`;
  if (new Set(schluessel).size !== schluessel.length) return 'Jedes Stück steht nur einmal im Regal.';
  const vorhanden = new Set(trophaeen(stand).map((t) => t.schluessel));
  const fremd = schluessel.find((k) => !vorhanden.has(k));
  return fremd === undefined ? null : `Die Trophäe ${fremd} gibt es nicht.`;
}

/**
 * Bestückt das Regal mit diesen Stücken (Schlüssel aus `trophaeen`); `null` stellt wieder automatisch die
 * wertvollsten aus. Wirft `Spielfehler` `trophaeenAuswahl`, wenn `pruefeTrophaeenAuswahl` einen Grund nennt.
 */
export function stelleTrophaeenAus(stand: Spielstand, schluessel: readonly string[] | null): Spielstand {
  if (schluessel === null) {
    if (!trophaeenGewaehlt(stand)) return stand;
    const { ausgestellt: _, ...wettbewerb } = stand.wettbewerb;
    return { ...stand, wettbewerb };
  }
  const grund = pruefeTrophaeenAuswahl(stand, schluessel);
  if (grund) throw new Spielfehler('trophaeenAuswahl', grund);
  return { ...stand, wettbewerb: { ...stand.wettbewerb, ausgestellt: [...schluessel] } };
}
