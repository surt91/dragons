/**
 * Der Graph der Abenteuer (ADR 0065), gelesen aus den Spieldaten: Szenen, Gerüchte, Gegenstände, Rezepte und
 * Expeditionen verlangen etwas und bringen etwas. Keine zweite Beschreibung daneben, sondern eine Auswertung derselben
 * Tabellen; das Spiel selbst braucht sie nicht, nur Tests und `werkzeuge/abenteuer/`.
 *
 * - `erreichbar(ohne)`: alles, was vom Spielbeginn aus je eintreten kann, wenn bestimmte Szenen oder Wahlen nie erlebt
 *   werden (Fixpunkt: Jahreszeit, Lebensphase und Zeit gelten als erfüllbar).
 * - `wissensluecken()`: Texte, die etwas nennen, das der Spieler dann noch nicht kennen kann (`ERZAEHLWISSEN`).
 */
import { GEGENSTAENDE, GEGENSTAND_IDS, GERUECHTE, type GegenstandId, type GeruechtId } from './daten/abenteuer.ts';
import { type HinweisFassung, WARTET_AUF } from './daten/abenteuerketten.ts';
import type { AusflugErgebnisDef, AusflugSzeneDef, AusflugVoraussetzung } from './daten/ausfluege.ts';
import { ERZAEHLWISSEN, ERZAEHLWISSEN_IDS, type ErzaehlwissenDef, type ErzaehlwissenId } from './daten/erzaehlwissen.ts';
import { EXPEDITIONEN, EXPEDITION_IDS, type ExpeditionDef, type ExpeditionId } from './daten/expeditionen.ts';
import { HORTSTUECKE, type HortstueckId } from './daten/hortstuecke.ts';
import { AUSFLUG_SZENEN, SZENEN_KETTEN } from './daten/schatzsuchen.ts';
import { BESONDERE_FUNDSTUECKE, type FundstueckDef, type FundstueckId, LOESBARE_BANNSTUECKE } from './daten/trophaeenzimmer.ts';
import { BRIEF_ODILA_AUFBRUCH, REZEPTE, REZEPT_IDS, type RezeptDef, type RezeptId } from './daten/werkbank.ts';

/** Was eintreten kann. */
export interface Erreichbares {
  /** Szenen, die vorkommen können. */
  readonly szenen: ReadonlySet<string>;
  /** Szenen, die sich abschließen lassen. */
  readonly abgeschlossen: ReadonlySet<string>;
  readonly geruechte: ReadonlySet<GeruechtId>;
  readonly gegenstaende: ReadonlySet<GegenstandId>;
  readonly fundstuecke: ReadonlySet<FundstueckId>;
  readonly hortstuecke: ReadonlySet<HortstueckId>;
  readonly rezepte: ReadonlySet<RezeptId>;
  readonly geloest: ReadonlySet<FundstueckId>;
  readonly expeditionen: ReadonlySet<ExpeditionId>;
}
type Veraenderlich = { -readonly [K in keyof Erreichbares]: Erreichbares[K] extends ReadonlySet<infer T> ? Set<T> : never };

/** Szenen, zu denen nur eine Folge am selben Tag führt (Ausklänge der Proben, K9): Sie stehen in keiner Kette. */
const NUR_ALS_FOLGE: ReadonlySet<string> = new Set(AUSFLUG_SZENEN.filter((x) => x.nurUeberSpur && !x.voraussetzungen).map((x) => x.id));

/** Kann die Voraussetzung irgendwann erfüllt sein? */
function erfuellbar(v: AusflugVoraussetzung, t: Erreichbares): boolean {
  switch (v.art) {
    case 'erlebt': return t.szenen.has(v.szene);
    case 'abgeschlossen': return t.abgeschlossen.has(v.szene);
    case 'geruecht': return t.geruechte.has(v.geruecht);
    case 'gegenstand': return t.gegenstaende.has(v.gegenstand);
    case 'bannstuecke': return t.geloest.size >= v.mindestens;
    case 'bannstueckGeloest': return t.geloest.has(v.fundstueck);
    // Zeit vergeht und Drachen wachsen; und was sich ändern kann, war vorher anders.
    case 'jahreszeit': case 'mindestPhase': case 'gegendBekannt': case 'nicht': return true;
    default: {
      const unbekannt: never = v;
      throw new Error(`Unbekannte Voraussetzung ${JSON.stringify(unbekannt)}`);
    }
  }
}
const alleErfuellbar = (liste: readonly AusflugVoraussetzung[] | undefined, t: Erreichbares): boolean => (liste ?? []).every((v) => erfuellbar(v, t));
/** Ist die Fassung immer die gezeigte, weil verneint wird, was nie eintritt? Dann verdeckt sie alles nach ihr. */
const immer = (liste: readonly AusflugVoraussetzung[], t: Erreichbares): boolean => liste.every((v) => v.art === 'nicht' && !erfuellbar(v.voraussetzung, t));

/** Die ersten Fassungen (`wenn`), die zu sehen sein können: alle erfüllbaren bis zur ersten, die immer gilt. */
function sichtbareFassungen<F extends { readonly wenn: readonly AusflugVoraussetzung[] }>(fassungen: readonly F[], t: Erreichbares): { readonly fassungen: readonly F[]; readonly grundfassung: boolean } {
  const verdeckt = fassungen.findIndex((f) => immer(f.wenn, t));
  return {
    fassungen: (verdeckt < 0 ? fassungen : fassungen.slice(0, verdeckt + 1)).filter((f) => alleErfuellbar(f.wenn, t)),
    grundfassung: verdeckt < 0,
  };
}

const wahlOrt = (szene: string, i: number): string => `${szene}/wahl-${i + 1}`;
const ergebnisse = (w: AusflugSzeneDef['wahl'][number]): readonly AusflugErgebnisDef[] => (w.misslungen ? [w.ergebnis, w.misslungen] : [w.ergebnis]);

/** Alles, was vom Spielbeginn aus eintreten kann, ohne die Szenen (`szene`) und Wahlen (`szene/wahl-2`) in `ohne`. */
export function erreichbar(ohne: ReadonlySet<string> = new Set()): Erreichbares {
  const t: Veraenderlich = {
    szenen: new Set(), abgeschlossen: new Set(), geruechte: new Set(), fundstuecke: new Set(), hortstuecke: new Set(),
    gegenstaende: new Set(GEGENSTAND_IDS.filter((g) => GEGENSTAENDE[g].herkunft.art === 'haendler')),
    rezepte: new Set(), geloest: new Set(), expeditionen: new Set(),
  };
  const folgen = new Set<string>();
  const bringt = (e: Pick<AusflugErgebnisDef, 'geruecht' | 'gegenstand' | 'besonderesFundstueck' | 'fundstueck' | 'folge'>): void => {
    if (e.geruecht) t.geruechte.add(e.geruecht);
    if (e.gegenstand) t.gegenstaende.add(e.gegenstand);
    if (e.besonderesFundstueck) t.fundstuecke.add(e.besonderesFundstueck);
    if (e.fundstueck) t.hortstuecke.add(e.fundstueck);
    if (e.folge) folgen.add(e.folge);
  };
  const umfang = (): number => folgen.size + Object.values(t).reduce((n, m) => n + m.size, 0);
  for (let vorher = -1; vorher !== umfang();) {
    vorher = umfang();
    for (const sz of AUSFLUG_SZENEN) {
      if (ohne.has(sz.id) || !alleErfuellbar(sz.voraussetzungen, t) || (NUR_ALS_FOLGE.has(sz.id) && !folgen.has(sz.id))) continue;
      t.szenen.add(sz.id);
      if (sz.erzaehlt) t.geruechte.add(sz.erzaehlt);
      sz.wahl.forEach((w, i) => {
        if (ohne.has(wahlOrt(sz.id, i)) || !alleErfuellbar(w.voraussetzungen, t)) return;
        for (const e of ergebnisse(w)) {
          bringt(e);
          if (e.schliesstAb) t.abgeschlossen.add(sz.id);
        }
      });
    }
    for (const id of REZEPT_IDS) {
      const r: RezeptDef = REZEPTE[id];
      if (r.nachStation && !t.abgeschlossen.has(r.nachStation)) continue;
      if (![...r.zutaten, ...(r.braucht ?? [])].every((g) => t.gegenstaende.has(g))) continue;
      t.rezepte.add(id);
      switch (r.ergebnis.art) {
        case 'gegenstand': t.gegenstaende.add(r.ergebnis.gegenstand); break;
        case 'fundstueck': t.fundstuecke.add(r.ergebnis.fundstueck); break;
        case 'bannstueck': t.geloest.add(r.ergebnis.fundstueck); break;
        default: r.ergebnis satisfies never;
      }
    }
    for (const id of EXPEDITION_IDS) {
      const x: ExpeditionDef = EXPEDITIONEN[id];
      if (!alleErfuellbar(x.bekannt, t) || !x.braucht.every((g) => t.gegenstaende.has(g))) continue;
      t.expeditionen.add(id);
      bringt(x.erfolg);
      for (const g of x.erfolg.gegenstaende ?? []) t.gegenstaende.add(g);
      if (x.glanz.fundstueck) t.hortstuecke.add(x.glanz.fundstueck);
    }
  }
  return t;
}

/** Ein Text der Abenteuer mit dem Ort, an dem er steht. */
export interface Erzaehltext {
  /** `<szene>/text`, `<szene>/text-1`, `<szene>/wahl-2`, `geruecht:…`, `rezept:…` und so weiter. */
  readonly ort: string;
  readonly text: string;
}

/** Alle Texte rund um die Abenteuer, die zu lesen sein können, wenn nur `t` eintritt (ohne die Wahlen in `ohne`). */
export function erzaehltexte(t: Erreichbares, ohne: ReadonlySet<string> = new Set()): Erzaehltext[] {
  const liste: Erzaehltext[] = [];
  const dazu = (ort: string, ...texte: readonly (string | undefined)[]): void => {
    for (const text of texte) if (text !== undefined) liste.push({ ort, text });
  };
  for (const sz of AUSFLUG_SZENEN) {
    if (!t.szenen.has(sz.id)) continue;
    const { fassungen, grundfassung } = sichtbareFassungen(sz.textJe ?? [], t);
    dazu(`${sz.id}/titel`, sz.titel);
    if (grundfassung) dazu(`${sz.id}/text`, sz.text);
    for (const f of fassungen) dazu(`${sz.id}/text-${sz.textJe!.indexOf(f) + 1}`, f.text);
    sz.wahl.forEach((w, i) => {
      if (ohne.has(wahlOrt(sz.id, i)) || !alleErfuellbar(w.voraussetzungen, t)) return;
      dazu(wahlOrt(sz.id, i), w.text, ...ergebnisse(w).flatMap((e) => [e.text, e.brief?.absender, e.brief?.betreff, e.brief?.text]));
    });
  }
  for (const g of t.geruechte) dazu(`geruecht:${g}`, GERUECHTE[g].text);
  for (const k of SZENEN_KETTEN) if (t.geruechte.has(k.geruecht)) dazu(`kette:${k.id}`, k.name);
  for (const g of t.gegenstaende) dazu(`gegenstand:${g}`, GEGENSTAENDE[g].name, GEGENSTAENDE[g].beschreibung);
  for (const f of t.fundstuecke) {
    const def: FundstueckDef = BESONDERE_FUNDSTUECKE[f];
    dazu(`fundstueck:${f}`, def.name, def.beschreibung, ...(t.geloest.has(f) ? [def.bannstueck?.geloestName, def.bannstueck?.geloestBeschreibung] : []));
  }
  for (const h of t.hortstuecke) dazu(`hortstueck:${h}`, HORTSTUECKE[h].text);
  for (const r of t.rezepte) dazu(`rezept:${r}`, REZEPTE[r].name, REZEPTE[r].text, REZEPTE[r].fertigText);
  for (const id of EXPEDITION_IDS) {
    const x: ExpeditionDef = EXPEDITIONEN[id];
    if (alleErfuellbar(x.bekannt, t)) dazu(`expedition:${id}`, x.name, x.beschreibung);
    if (t.expeditionen.has(id)) dazu(`expedition:${id}`, x.unterwegs, x.erfolg.text, x.glanz.text, x.misserfolg);
  }
  // Worauf eine begonnene Kette wartet (Gerücht gehört, die verlangte Station aber noch nicht erlebt).
  for (const [station, hinweise] of Object.entries<readonly HinweisFassung[]>(WARTET_AUF)) {
    const verlangt = (v: AusflugVoraussetzung): boolean => v.art === 'abgeschlossen' && v.szene === station;
    const wartend = SZENEN_KETTEN.some((k) => t.geruechte.has(k.geruecht) && !k.szenen.some((x) => x.id === station)
      && k.szenen.some((x) => x.voraussetzungen?.some(verlangt) && alleErfuellbar(x.voraussetzungen.filter((v) => !verlangt(v)), t)));
    if (wartend) dazu(`wartet:${station}`, ...sichtbareFassungen(hinweise, t).fassungen.map((f) => f.text));
  }
  if (t.geloest.size >= LOESBARE_BANNSTUECKE) dazu('brief:odila-aufbruch', BRIEF_ODILA_AUFBRUCH.betreff, BRIEF_ODILA_AUFBRUCH.text);
  return liste;
}

/** Ein Text nennt etwas, von dem der Spieler dort noch nichts wissen kann. */
export interface Wissensluecke extends Erzaehltext {
  readonly wissen: ErzaehlwissenId;
}

/**
 * Alle Wissenslücken: Je Eintrag in `ERZAEHLWISSEN` wird gerechnet, was ohne die einführenden Stellen eintreten kann.
 * Nennt einer der dann lesbaren Texte es trotzdem, gibt es einen Weg durchs Spiel, auf dem er zu früh kommt.
 */
export function wissensluecken(): Wissensluecke[] {
  return ERZAEHLWISSEN_IDS.flatMap((wissen) => {
    const def: ErzaehlwissenDef = ERZAEHLWISSEN[wissen];
    const ohne = new Set(def.eingefuehrtDurch);
    return erzaehltexte(erreichbar(ohne), ohne)
      .filter((x) => def.merkmal.test(x.text) && !def.vorabGenannt?.includes(x.ort))
      .map((x) => ({ wissen, ...x }));
  });
}

/** Woran zwei Stellen hängen: Was die eine bringt, verlangt die andere. */
export type Verbindungsart = 'geruecht' | 'gegenstand' | 'abgeschlossen' | 'folge' | 'geloest';

/** Eine Kante des Graphen. Knoten sind Szenen (ihre ID), `rezept:<id>` und `expedition:<id>`. */
export interface Verbindung {
  readonly von: string;
  readonly nach: string;
  readonly art: Verbindungsart;
  /** Das Gerücht, der Gegenstand, das Bannstück oder die Station, die verbindet. */
  readonly ueber: string;
}

/** Was eine Voraussetzung an anderen Stellen verlangt; Zeit, Lebensphase und Verneintes verbinden nichts. */
function verlangtes(v: AusflugVoraussetzung): Pick<Verbindung, 'art' | 'ueber'> | null {
  switch (v.art) {
    case 'geruecht': return { art: 'geruecht', ueber: v.geruecht };
    case 'gegenstand': return { art: 'gegenstand', ueber: v.gegenstand };
    case 'erlebt': case 'abgeschlossen': return { art: 'abgeschlossen', ueber: v.szene };
    case 'bannstueckGeloest': return { art: 'geloest', ueber: v.fundstueck };
    case 'bannstuecke': case 'jahreszeit': case 'mindestPhase': case 'gegendBekannt': case 'nicht': return null;
    default: return v satisfies never;
  }
}

/** Alle Kanten des Graphen, jede einmal, in der Reihenfolge der Daten. */
export function verbindungen(): Verbindung[] {
  const quellen = new Map<string, Set<string>>();
  const bringt = (von: string, art: Verbindungsart, ueber: string | undefined): void => {
    if (ueber === undefined) return;
    const schluessel = `${art}:${ueber}`;
    quellen.set(schluessel, (quellen.get(schluessel) ?? new Set()).add(von));
  };
  const braucht: { readonly nach: string; readonly was: Pick<Verbindung, 'art' | 'ueber'> }[] = [];
  const verlangt = (nach: string, liste: readonly AusflugVoraussetzung[] | undefined): void => {
    for (const v of liste ?? []) {
      const was = verlangtes(v);
      if (was) braucht.push({ nach, was });
    }
  };
  for (const sz of AUSFLUG_SZENEN) {
    bringt(sz.id, 'abgeschlossen', sz.id);
    bringt(sz.id, 'geruecht', sz.erzaehlt);
    verlangt(sz.id, sz.voraussetzungen);
    for (const w of sz.wahl) {
      verlangt(sz.id, w.voraussetzungen);
      for (const e of ergebnisse(w)) {
        bringt(sz.id, 'geruecht', e.geruecht);
        bringt(sz.id, 'gegenstand', e.gegenstand);
        if (e.folge) {
          bringt(sz.id, 'folge', e.folge);
          braucht.push({ nach: e.folge, was: { art: 'folge', ueber: e.folge } });
        }
      }
    }
  }
  for (const id of REZEPT_IDS) {
    const r: RezeptDef = REZEPTE[id];
    const knoten = `rezept:${id}`;
    for (const g of [...r.zutaten, ...(r.braucht ?? [])]) braucht.push({ nach: knoten, was: { art: 'gegenstand', ueber: g } });
    if (r.nachStation) braucht.push({ nach: knoten, was: { art: 'abgeschlossen', ueber: r.nachStation } });
    if (r.ergebnis.art === 'gegenstand') bringt(knoten, 'gegenstand', r.ergebnis.gegenstand);
    if (r.ergebnis.art === 'bannstueck') bringt(knoten, 'geloest', r.ergebnis.fundstueck);
  }
  for (const id of EXPEDITION_IDS) {
    const x: ExpeditionDef = EXPEDITIONEN[id];
    const knoten = `expedition:${id}`;
    verlangt(knoten, x.bekannt);
    for (const g of x.braucht) braucht.push({ nach: knoten, was: { art: 'gegenstand', ueber: g } });
    bringt(knoten, 'geruecht', x.erfolg.geruecht);
    for (const g of x.erfolg.gegenstaende ?? []) bringt(knoten, 'gegenstand', g);
  }
  const kanten = new Map<string, Verbindung>();
  for (const { nach, was } of braucht) {
    for (const von of quellen.get(`${was.art}:${was.ueber}`) ?? []) kanten.set([von, nach, was.art, was.ueber].join('|'), { von, nach, ...was });
  }
  return [...kanten.values()];
}
