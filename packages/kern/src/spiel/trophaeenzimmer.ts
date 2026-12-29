/**
 * Das Trophäenzimmer (design/systeme/trophaeenzimmer.md, ADR 0023 und 0026): Pokalschrank und Vitrine (Raster, frei
 * eingeräumt), Ehrenplätze (Podeste, je Kontor-Stufe mehr), Truhe und Schubladenschrank als Lager, Erinnerungswand mit
 * gleich großen Rahmen, Wandstücke mit festem Platz.
 *
 * Grundsätze:
 * - **Verweise statt Kopien:** Ein Stück zeigt auf Vorhandenes (Trophäe, Fundstück, Drache, Ergebnis, Farbschlag, Brief,
 *   Jahr). Name, Bild und Erfolge kommen beim Lesen aus diesen Daten.
 * - **Das Lager wird abgeleitet:** Was das Gestüt besitzt und nicht ausgestellt bzw. aufgehängt ist, liegt in der Truhe
 *   (Gegenständliches) oder im Schubladenschrank (Flaches). Neue Fundstücke
 *   kommen gleich in die Vitrine, solange dort Platz ist (`nimmFundstueckAuf`).
 * - **Nichts geht verloren:** Passt eine gespeicherte Stelle nicht mehr (Größe, Raster, unbekanntes Stück), zählt sie beim
 *   Lesen nicht, und das Stück liegt im Lager. Die Raster wachsen mit dem Kontor nur nach rechts und unten.
 */
import { bindungsmomentSzene } from './bindungsmomente.ts';
import { BINDUNGSSTUFEN } from './daten/drachenleben.ts';
import { AUSFLUGSZIELE } from './daten/ausfluege.ts';
import { AUSFLUG_SZENEN } from './daten/schatzsuchen.ts';
import {
  AUSSTELLORT, type Ausstellort, BESONDERE_FUNDSTUECKE, ERINNERUNGSART, ERINNERUNGSARTEN, type ErinnerungsArt,
  ERINNERUNGSWAND, ERINNERUNGSWUERDIGER_BRIEF, type FundstueckDef, type FundstueckHerkunft, type FundstueckId, type Groesse, type Rastermass,
  type Rasterort, SELTENHEIT, type Seltenheit, TROPHAEENZIMMER_GRUENDE as GRUND, TROPHAEEN_FORM, WANDSTUECKE,
  type WandstueckBedingung, type WandstueckId, type Wandtauglich,
} from './daten/trophaeenzimmer.ts';
import { DISZIPLIN_NAMEN, JAHRESWERTUNG, LIGA_REIHENFOLGE } from './daten/wettbewerb.ts';
import { mitZimmer, zimmerMasse, zimmerVon } from './fundstuecke.ts';
import { AUFZUCHT } from './daten/aufzucht.ts';
import { absoluteWoche, fuelleText, gebaeudeStufe, hauptart, phaenotypVon } from './grundlagen.ts';
import { eigenerLigaausgang } from './kampfliga.ts';
import { standardtreue } from './standard.ts';
import { type Belegung, type RasterGrund, freieLagen, gueltigeBelegung, pruefeLage } from './raster.ts';
import { type Trophaee, championtitel, trophaeen, trophaeenGroesse } from './trophaeen.ts';
import { istMeistersieg, meistertitel } from './wettbewerb.ts';
import { type Pokal, pokale } from './wettbewerb-anzeige.ts';
import { ehrenplatz } from './wettbewerb-einheit.ts';
import {
  type Aufstellung, type Ausstellstueck, type Disziplin, type Drache, type Ereignis, type Erinnerung, type Liga, type Rasterlage,
  type Spielstand, Spielfehler, type StartErgebnis, type TrophaeenzimmerStand, type Wappen,
} from './typen.ts';

// ---------------------------------------------------------------- Schlüssel

/** Stabiler Schlüssel eines Stücks, z. B. für die Anzeige und zum Vergleichen; enthält keine Bedeutung. */
export function stueckSchluessel(s: Ausstellstueck): string {
  switch (s.art) {
    case 'trophaee': return `trophaee:${s.schluessel}`;
    case 'fundstueck': return `fundstueck:${s.id}`;
    default: return unbekannt(s);
  }
}

/** Stabiler Schlüssel einer Erinnerung; zum Vergleichen und für die Anzeige. */
export function erinnerungsSchluessel(e: Erinnerung): string {
  switch (e.art) {
    case 'bildnis': return `bildnis:${e.drachenId}`;
    case 'moment':
      switch (e.herkunft) {
        case 'bindung': return `moment:bindung:${e.drachenId}:${e.stufe}`;
        case 'ausflug': return `moment:ausflug:${e.drachenId}:${e.woche}:${e.szene}`;
        default: return unbekannt(e);
      }
    case 'schleife': return `schleife:${e.startId}`;
    case 'zuchterfolg':
      switch (e.erfolg) {
        case 'farbschlag': return `zuchterfolg:${e.farbschlagId}`;
        case 'ahnentafel': return 'zuchterfolg:ahnentafel';
        default: return unbekannt(e);
      }
    case 'brief': return `brief:${e.briefId}`;
    case 'jahresbild': return `jahresbild:${e.jahr}`;
    default: return unbekannt(e);
  }
}

function unbekannt(x: never): never {
  throw new Error(`Unbekannte Art: ${JSON.stringify(x)}`);
}

// ---------------------------------------------------------------- Stücke

export interface FundstueckInfo {
  readonly id: FundstueckId;
  readonly name: string;
  readonly seltenheit: Seltenheit;
  readonly seltenheitName: string;
  readonly beschreibung: string;
  readonly herkunft: FundstueckHerkunft;
  /** Woche des Fundes und der Drache, der es gefunden hat (Name, ID). */
  readonly woche: number;
  readonly drachenId: string;
  readonly drache: string;
  /** Nur bei Bannstücken (ADR 0032): `true`, sobald über die Werkbank gelöst, sonst `false`. */
  readonly geloest?: boolean;
}

/** Wo ein ausstellbares Stück gerade ist: im Raster mit Lage, auf einem Ehrenplatz oder `null` = im Lager (Truhe). */
export type StueckOrt = Ausstellplatz | null;

/** Ein Stück im Besitz des Gestüts, ohne Ort. */
export type Besitzstueck = {
  readonly stueck: Ausstellstueck;
  readonly schluessel: string;
  readonly name: string;
  /**
   * Platzbedarf im Raster seines Möbels; `nurOben`: ein großes Stück, das im Pokalschrank nur ins oberste, hohe Fach
   * passt (große Trophäen). Auf einen Ehrenplatz passt jedes Stück.
   */
  readonly groesse: Groesse;
  readonly nurOben: boolean;
  readonly wand: Wandtauglich;
} & ({ readonly art: 'trophaee'; readonly trophaee: Trophaee } | { readonly art: 'fundstueck'; readonly fundstueck: FundstueckInfo });

/** Ein ausstellbares Stück mit allem, was die Anzeige braucht, und seinem Ort. */
export type AusstellstueckInfo = Besitzstueck & { readonly ort: StueckOrt };

function fundstueckInfo(stand: Spielstand, f: TrophaeenzimmerStand['fundstuecke'][number]): FundstueckInfo {
  const def: FundstueckDef = BESONDERE_FUNDSTUECKE[f.id];
  const bann = def.bannstueck;
  const geloest = bann
    ? Boolean(bann.immerGeloest || (bann.loesungRezept && stand.werkbank.gefertigt[bann.loesungRezept]))
    : undefined;
  return {
    id: f.id,
    name: geloest && bann?.geloestName ? bann.geloestName : def.name,
    seltenheit: def.seltenheit,
    seltenheitName: SELTENHEIT[def.seltenheit].name,
    beschreibung: geloest && bann?.geloestBeschreibung ? bann.geloestBeschreibung : def.beschreibung,
    herkunft: def.herkunft,
    woche: f.woche,
    drachenId: f.drachenId,
    drache: stand.drachen[f.drachenId]?.name ?? f.drachenId,
    ...(geloest !== undefined ? { geloest } : {}),
  };
}

/** Hat Grauschwinge seine Ruhe gefunden (Finale abgeschlossen / Holzkugel im Besitz → Halle des Wächters)? */
export function grauschwingeZurRuhe(stand: Spielstand): boolean {
  return zimmerVon(stand).fundstuecke.some((f) => f.id === 'bannstueckHolzkugel');
}

/** Ist die Pforte zur Halle des Wächters im Trophäenzimmer geöffnet (Quest „Das vergessene Gewölbe“ abgeschlossen)? */
export function waechterhalleOffen(stand: Spielstand): boolean {
  return Boolean(stand.ausfluege.erlebt['gewoelbe-halle']?.abgeschlossen) || grauschwingeZurRuhe(stand);
}

/** Alles Ausstellbare, das das Gestüt besitzt, ohne Ort: Trophäen (ohne flache) und besondere Fundstücke. */
function besitz(stand: Spielstand): Besitzstueck[] {
  const stuecke: Besitzstueck[] = [];
  for (const t of trophaeen(stand)) {
    const form = TROPHAEEN_FORM[t.art];
    if (form.flach) continue;
    const stueck: Ausstellstueck = { art: 'trophaee', schluessel: t.schluessel };
    stuecke.push({ art: 'trophaee', stueck, schluessel: stueckSchluessel(stueck), name: t.name, ...trophaeenGroesse(t), wand: form.wand, trophaee: t });
  }
  const gesehen = new Set<string>();
  for (const f of zimmerVon(stand).fundstuecke) {
    if (!(f.id in BESONDERE_FUNDSTUECKE) || gesehen.has(f.id)) continue;
    gesehen.add(f.id);
    const info = fundstueckInfo(stand, f);
    const def: FundstueckDef = BESONDERE_FUNDSTUECKE[f.id];
    const stueck: Ausstellstueck = { art: 'fundstueck', id: f.id };
    stuecke.push({
      art: 'fundstueck', stueck, schluessel: stueckSchluessel(stueck), name: info.name, groesse: SELTENHEIT[info.seltenheit].groesse,
      nurOben: false, wand: def.wand ?? 'nein', fundstueck: info,
    });
  }
  return stuecke;
}

/** Ob dieses Stück an diesen Ort gehört; Sperrgrund oder `null`. */
function darfAnOrtGrund(stueck: Pick<Besitzstueck, 'art' | 'wand'>, ort: Ausstellort): string | null {
  switch (ort) {
    case 'wandplatz': return stueck.wand === 'nein' ? GRUND.nichtFuerWand : null;
    case 'pokalschrank':
    case 'vitrine':
    case 'ehrenplatz':
      if (!AUSSTELLORT[ort].nimmt[stueck.art]) return GRUND.falscherOrt;
      return stueck.wand === 'nur' ? GRUND.nurWand : null;
    default: return unbekannt(ort);
  }
}

/** Ob dieses Stück grundsätzlich an diesen Ort passt (ohne Platzprüfung; eine Wahrheit für Kern und App). */
export function darfAnOrt(stueck: Pick<Besitzstueck, 'art' | 'wand'>, ort: Ausstellort): boolean {
  return darfAnOrtGrund(stueck, ort) === null;
}

/**
 * Die automatische Belegung, solange der Spieler keine Trophäe selbst eingeräumt hat: Auf die freien Ehrenplätze kommen
 * die wertvollsten großen Trophäen, in den Pokalschrank die übrigen, große zuerst ins oberste Fach, dann die anderen,
 * wertvollste zuerst. `kandidaten` sind nach Wert geordnet (`trophaeen`).
 */
function automatischeBelegung(
  stand: Spielstand, kandidaten: readonly Besitzstueck[], mass: Rastermass, freiePodeste: readonly number[],
): { pokalschrank: Belegung[]; podeste: Map<number, string> } {
  const trophaeen = kandidaten.filter((k) => k.art === 'trophaee' && darfAnOrt(k, 'pokalschrank'));
  const podeste = new Map<number, string>();
  const grosse = trophaeen.filter((t) => t.nurOben);
  freiePodeste.forEach((p, i) => {
    const t = grosse[i];
    if (t) podeste.set(p, t.schluessel);
  });
  const aufPodest = new Set(podeste.values());
  const rest = trophaeen.filter((t) => !aufPodest.has(t.schluessel));
  const belegt: Belegung[] = [];
  for (const k of [...rest.filter((t) => t.nurOben), ...rest.filter((t) => !t.nurOben)]) {
    const lage = freieLagen(mass, belegt, k.groesse, { nurOben: k.nurOben })[0];
    if (lage) belegt.push({ schluessel: k.schluessel, lage, groesse: k.groesse });
  }
  return { pokalschrank: belegt, podeste };
}

/** Was wo steht: die gelesene, gültige Einrichtung. */
interface Einrichtung {
  readonly stuecke: readonly AusstellstueckInfo[];
  readonly pokalschrank: readonly Belegung[];
  readonly vitrine: readonly Belegung[];
  /** Je Ehrenplatz (Platz 0 …) der Schlüssel des Stücks oder `null`. */
  readonly ehrenplaetze: readonly (string | null)[];
  /** Je Wandplatz (Platz 0 …) der Schlüssel des Stücks oder `null`. */
  readonly wandplaetze: readonly (string | null)[];
  /** Ehrenplätze, die die Automatik belegt hat (nicht gespeichert, solange der Pokalschrank automatisch bleibt). */
  readonly vonSelbst: ReadonlySet<number>;
  readonly automatisch: boolean;
}

function einrichtung(stand: Spielstand): Einrichtung {
  const z = zimmerVon(stand);
  const masse = zimmerMasse(stand);
  const alle = besitz(stand);
  const nach = new Map(alle.map((s) => [s.schluessel, s]));
  const belegt = new Set<string>();
  // Wandplätze zuerst (einzelne Wandstücke/Stücke an der Wand): gültiger Platz, wandtauglich, höchstens einmal
  const wandplaetze: (string | null)[] = Array.from({ length: masse.wandplaetze }, () => null);
  for (const w of z.wandplaetze) {
    const k = stueckSchluessel(w.stueck);
    const s = nach.get(k);
    if (!Number.isInteger(w.platz) || w.platz < 0 || w.platz >= masse.wandplaetze || wandplaetze[w.platz] !== null || !s || !darfAnOrt(s, 'wandplatz') || belegt.has(k)) continue;
    wandplaetze[w.platz] = k;
    belegt.add(k);
  }
  // Ehrenplätze: gültiger Platz, vorhandenes Stück, darf aufs Podest, je Platz und je Stück höchstens einmal
  const ehrenplaetze: (string | null)[] = Array.from({ length: masse.ehrenplaetze }, () => null);
  for (const e of z.ehrenplaetze) {
    const k = stueckSchluessel(e.stueck);
    const s = nach.get(k);
    if (!Number.isInteger(e.platz) || e.platz < 0 || e.platz >= masse.ehrenplaetze || ehrenplaetze[e.platz] !== null || !s || !darfAnOrt(s, 'ehrenplatz') || belegt.has(k)) continue;
    ehrenplaetze[e.platz] = k;
    belegt.add(k);
  }
  const frei = alle.filter((s) => !belegt.has(s.schluessel));
  const gelesen = (eintraege: readonly { schluessel: string; lage: Rasterlage }[], ort: Rasterort, mass: Rastermass) =>
    gueltigeBelegung(mass, eintraege.flatMap((e) => {
      const s = nach.get(e.schluessel);
      return s && darfAnOrt(s, ort) && !belegt.has(s.schluessel)
        ? [{ schluessel: s.schluessel, lage: e.lage, groesse: s.groesse, nurOben: s.nurOben }]
        : [];
    })).drin;
  const vonSelbst = new Set<number>();
  let pokalschrank: Belegung[];
  if (z.pokalschrank === null) {
    const auto = automatischeBelegung(stand, frei, masse.pokalschrank, ehrenplaetze.flatMap((k, p) => (k === null ? [p] : [])));
    for (const [p, k] of auto.podeste) {
      ehrenplaetze[p] = k;
      vonSelbst.add(p);
    }
    pokalschrank = auto.pokalschrank;
  } else {
    pokalschrank = gelesen(z.pokalschrank.map((a) => ({ schluessel: stueckSchluessel({ art: 'trophaee', schluessel: a.stueck }), lage: a.lage })), 'pokalschrank', masse.pokalschrank);
  }
  const vitrine = gelesen(z.vitrine.map((a) => ({ schluessel: stueckSchluessel({ art: 'fundstueck', id: a.stueck }), lage: a.lage })), 'vitrine', masse.vitrine);
  const orte = new Map<string, StueckOrt>([
    ...pokalschrank.map((b) => [b.schluessel, { ort: 'pokalschrank', lage: b.lage }] as const),
    ...vitrine.map((b) => [b.schluessel, { ort: 'vitrine', lage: b.lage }] as const),
    ...ehrenplaetze.flatMap((k, platz) => (k === null ? [] : [[k, { ort: 'ehrenplatz', platz }] as const])),
    ...wandplaetze.flatMap((k, platz) => (k === null ? [] : [[k, { ort: 'wandplatz', platz }] as const])),
  ]);
  return {
    stuecke: alle.map((s) => ({ ...s, ort: orte.get(s.schluessel) ?? null })),
    pokalschrank, vitrine, ehrenplaetze, wandplaetze, vonSelbst, automatisch: z.pokalschrank === null,
  };
}

/** Alle ausstellbaren Stücke des Gestüts mit ihrem Ort (`ort: null` = in der Truhe): Trophäen, wertvollste zuerst, dann Fundstücke. */
export function ausstellbareStuecke(stand: Spielstand): AusstellstueckInfo[] {
  return [...einrichtung(stand).stuecke];
}

// ---------------------------------------------------------------- Erinnerungen

/** Wofür eine Schleife die erste war. */
export type SchleifenAnlass = 'gestuet' | 'drache' | 'disziplin';

export interface ErinnerungInfo {
  readonly erinnerung: Erinnerung;
  readonly schluessel: string;
  readonly art: ErinnerungsArt;
  /** Name der Art („Bildnis“, „Gedenktafel“, „Moment“ …). */
  readonly artName: string;
  /** Kurzer Titel fürs Schildchen. */
  readonly titel: string;
  /**
   * Was zur Erinnerung erzählt wird, wenn man sie groß ansieht: die Szene eines Bindungsmoments, der Eintrag eines
   * Ausflugs im Lebensbuch, der Brief, wofür eine Schleife die erste war; `null`, wo es nur Bild und Titel gibt. Wird
   * aus den Daten gelesen, auf die die Erinnerung zeigt (der Moment braucht dafür seinen Brief nicht mehr).
   */
  readonly text: string | null;
  /** Woche, aus der die Erinnerung stammt (Bildnis eines lebenden Drachen: `null`). */
  readonly woche: number | null;
  /** Der Drache, um den es geht (für Bild, Karte mit den größten Erfolgen und den Verweis ins Zuchtbuch). */
  readonly drachenId: string | null;
  /** Bildnis eines verstorbenen Drachen. */
  readonly gedenktafel: boolean;
  /** Schleife: wofür sie die erste war; sonst leer. */
  readonly anlaesse: readonly SchleifenAnlass[];
  /** Die Malerin hat ein Gemälde gemalt, das statt des gezeichneten Bildes hängt. */
  readonly gemalt: boolean;
  /** Rahmen, in dem sie hängt; `null` = im Schubladenschrank. */
  readonly platz: number | null;
}

/** Drachen mit Meister- oder Championtitel (aus den Ergebnissen abgeleitet). */
function ehrentitelTraeger(stand: Spielstand): ReadonlySet<string> {
  return new Set([
    ...stand.wettbewerb.ergebnisse.filter(istMeistersieg).map((e) => e.drachenId),
    ...championtitel(stand).map((c) => c.drachenId),
  ]);
}

/** Hat der Drache einen Meister- oder Championtitel (aus den Ergebnissen abgeleitet)? */
export function hatEhrentitel(stand: Spielstand, drachenId: string): boolean {
  return ehrentitelTraeger(stand).has(drachenId);
}

/** Ein eigener Drache, der Abschied genommen hat (er steht in der Ahnengalerie). */
function istVerstorbenerEigener(stand: Spielstand, drachenId: string): boolean {
  return stand.drachen[drachenId]?.status === 'verabschiedet' && stand.ahnengalerie.some((a) => a.drachenId === drachenId);
}

/** Ob ein Drache im Gestüt gelebt hat und nicht verstorben ist (Bildnis eines lebenden Drachen). */
function lebtOderLebteHier(d: Drache): boolean {
  switch (d.status) {
    case 'stall': case 'ruhestand': case 'verkauft': return d.benannt;
    case 'halter': return d.benannt && d.beiHalter?.weg === 'vermittelt';
    case 'verabschiedet': case 'fremd': return false;
    default: return unbekannt(d.status);
  }
}

/** Siege, die ein erster waren, mit ihren Anlässen; älteste zuerst. */
function ersteSchleifen(stand: Spielstand): { ergebnis: StartErgebnis; anlaesse: SchleifenAnlass[] }[] {
  const siege = stand.wettbewerb.ergebnisse.filter((e) => ehrenplatz(e) === 1).map((e, i) => ({ e, i })).sort((a, b) => a.e.woche - b.e.woche || a.i - b.i);
  const drachen = new Set<string>();
  const disziplinen = new Set<Disziplin>();
  const liste: { ergebnis: StartErgebnis; anlaesse: SchleifenAnlass[] }[] = [];
  for (const [n, { e }] of siege.entries()) {
    const anlaesse: SchleifenAnlass[] = [];
    if (n === 0) anlaesse.push('gestuet');
    if (!drachen.has(e.drachenId)) anlaesse.push('drache');
    if (!disziplinen.has(e.disziplin)) anlaesse.push('disziplin');
    drachen.add(e.drachenId);
    disziplinen.add(e.disziplin);
    if (anlaesse.length > 0) liste.push({ ergebnis: e, anlaesse });
  }
  return liste;
}

/** Wofür die Schleife die erste war, ohne die Veranstaltung („Erster Sieg von Funkel“). */
function schleifenAnlass(stand: Spielstand, e: StartErgebnis, anlass: SchleifenAnlass): string {
  switch (anlass) {
    case 'gestuet': return 'Erster Sieg des Gestüts';
    case 'drache': return `Erster Sieg von ${stand.drachen[e.drachenId]?.rufname ?? e.drachenId}`;
    case 'disziplin': return `Erster Sieg ${DISZIPLIN_NAMEN[e.disziplin]}`;
    default: return unbekannt(anlass);
  }
}

function schleifenTitel(stand: Spielstand, e: StartErgebnis, anlass: SchleifenAnlass): string {
  return `${schleifenAnlass(stand, e, anlass)}: ${e.veranstaltung}`;
}

/** Jahre, deren Ehrung vorbei ist: für jedes gibt es ein Jahresbild. */
function jahresbildJahre(stand: Spielstand): number[] {
  const jahre: number[] = [];
  for (let j = 1; absoluteWoche(j, JAHRESWERTUNG.ehrungWoche) < stand.woche; j++) jahre.push(j);
  return jahre;
}

/** Gedenktafeln: eigene verstorbene Drachen mit Meister- oder Championtitel, gewidmete und als Bildnis aufgehängte. */
function hatGedenktafel(
  stand: Spielstand, drachenId: string, z: TrophaeenzimmerStand, ehrentitel: ReadonlySet<string> = ehrentitelTraeger(stand),
): boolean {
  if (!istVerstorbenerEigener(stand, drachenId)) return false;
  return ehrentitel.has(drachenId) || z.gedenktafeln.includes(drachenId)
    || z.rahmen.some((r) => r.erinnerung.art === 'bildnis' && r.erinnerung.drachenId === drachenId);
}

/** Alle Erinnerungen, die es gibt, ohne Ort (die Reihenfolge der Arten nach `ERINNERUNGSARTEN`, darin älteste zuerst). */
function vorhandeneErinnerungen(stand: Spielstand): Omit<ErinnerungInfo, 'platz' | 'gemalt'>[] {
  const z = zimmerVon(stand);
  const liste: Omit<ErinnerungInfo, 'platz' | 'gemalt'>[] = [];
  const dazu = (erinnerung: Erinnerung, x: {
    titel: string; text?: string; woche: number | null; drachenId: string | null; gedenktafel?: boolean; anlaesse?: SchleifenAnlass[];
  }) => {
    const gedenktafel = x.gedenktafel ?? false;
    liste.push({
      erinnerung, schluessel: erinnerungsSchluessel(erinnerung), art: erinnerung.art,
      artName: gedenktafel ? 'Gedenktafel' : ERINNERUNGSART[erinnerung.art].name, titel: x.titel, text: x.text ?? null, woche: x.woche, drachenId: x.drachenId,
      gedenktafel, anlaesse: x.anlaesse ?? [],
    });
  };
  const drachen = Object.values(stand.drachen);
  const ehrentitel = ehrentitelTraeger(stand);
  for (const art of ERINNERUNGSARTEN) {
    switch (art) {
      case 'bildnis':
        for (const d of drachen) {
          if (lebtOderLebteHier(d)) dazu({ art: 'bildnis', drachenId: d.id }, { titel: d.name, woche: null, drachenId: d.id });
          else if (hatGedenktafel(stand, d.id, z, ehrentitel)) {
            const a = stand.ahnengalerie.find((x) => x.drachenId === d.id)!;
            dazu({ art: 'bildnis', drachenId: d.id }, { titel: d.name, woche: a.verabschiedet, drachenId: d.id, gedenktafel: true });
          }
        }
        break;
      case 'moment': {
        const momente: { e: Erinnerung; titel: string; text: string; woche: number; drachenId: string }[] = [];
        for (const d of drachen) {
          for (const m of d.bindungsmomente ?? []) {
            const stufe = BINDUNGSSTUFEN.find((b) => b.stufe === m.stufe)!.name;
            momente.push({
              e: { art: 'moment', herkunft: 'bindung', drachenId: d.id, stufe: m.stufe }, titel: `${d.rufname}: ${stufe}`,
              text: bindungsmomentSzene(d, m.stufe).text, woche: m.woche, drachenId: d.id,
            });
          }
          for (const l of d.lebensbuch) {
            if (l.art !== 'ausflug' || l.bezug === undefined) continue;
            const szene = AUSFLUG_SZENEN.find((x) => x.id === l.bezug);
            if (!szene) continue;
            momente.push({
              e: { art: 'moment', herkunft: 'ausflug', drachenId: d.id, woche: l.woche, szene: szene.id, ...(l.bild ? { bild: l.bild } : {}) },
              titel: `${AUSFLUGSZIELE[szene.ziel].name}: ${fuelleText(szene.titel, d)}`, text: l.text, woche: l.woche, drachenId: d.id,
            });
          }
        }
        // Derselbe Drache kann in einer Woche zweimal losziehen und dieselbe Szene erleben: eine Erinnerung
        const gesehen = new Set<string>();
        for (const m of momente.sort((a, b) => a.woche - b.woche)) {
          const schluessel = erinnerungsSchluessel(m.e);
          if (gesehen.has(schluessel)) continue;
          gesehen.add(schluessel);
          dazu(m.e, { titel: m.titel, text: m.text, woche: m.woche, drachenId: m.drachenId });
        }
        break;
      }
      case 'schleife':
        for (const { ergebnis: e, anlaesse } of ersteSchleifen(stand)) {
          dazu({ art: 'schleife', startId: e.startId }, {
            titel: schleifenTitel(stand, e, anlaesse[0]!), text: anlaesse.map((a) => `${schleifenAnlass(stand, e, a)}.`).join(' '),
            woche: e.woche, drachenId: e.drachenId, anlaesse,
          });
        }
        break;
      case 'zuchterfolg':
        for (const f of stand.zucht?.farbschlaege ?? []) {
          dazu({ art: 'zuchterfolg', erfolg: 'farbschlag', farbschlagId: f.id }, { titel: `Farbschlag „${f.name}“`, woche: f.woche, drachenId: null });
        }
        {
          const a = ahnentafel(stand);
          if (a) {
            dazu({ art: 'zuchterfolg', erfolg: 'ahnentafel' }, {
              titel: 'Ahnentafel der Gründertiere', text: `${a.enkel.name}, Kind von ${a.kind.name}, Enkel von ${a.gruender.name}.`,
              woche: a.enkel.geschluepft, drachenId: a.enkel.id,
            });
          }
        }
        break;
      case 'brief':
        for (const b of stand.post) {
          if (ERINNERUNGSWUERDIGER_BRIEF[b.art]) dazu({ art: 'brief', briefId: b.id }, { titel: b.betreff, text: b.text, woche: b.woche, drachenId: b.drachenId ?? null });
        }
        break;
      case 'jahresbild':
        for (const j of jahresbildJahre(stand)) {
          dazu({ art: 'jahresbild', jahr: j }, { titel: `${stand.gestuet.name} im Jahr ${j}`, woche: absoluteWoche(j, JAHRESWERTUNG.ehrungWoche), drachenId: null });
        }
        break;
      default: unbekannt(art);
    }
  }
  return liste;
}

/** Die gelesenen Rahmen: gültige Plätze, je Rahmen und je Erinnerung höchstens einmal, nur Vorhandenes. */
function geleseneRahmen(stand: Spielstand, vorhanden: ReadonlySet<string>): Map<string, number> {
  const rahmen = new Map<string, number>();
  const belegt = new Set<number>();
  const zahl = zimmerMasse(stand).rahmen;
  for (const r of zimmerVon(stand).rahmen) {
    const k = erinnerungsSchluessel(r.erinnerung);
    if (!Number.isInteger(r.platz) || r.platz < 0 || r.platz >= zahl || belegt.has(r.platz) || rahmen.has(k) || !vorhanden.has(k)) continue;
    rahmen.set(k, r.platz);
    belegt.add(r.platz);
  }
  return rahmen;
}

const ERINNERUNGEN = new WeakMap<Spielstand, readonly ErinnerungInfo[]>();

/**
 * Alle Erinnerungen des Gestüts mit ihrem Ort (`platz`: Rahmen, `null`: Schubladenschrank). Das ist kein Vorschlag:
 * Das Spiel hängt nichts von selbst auf (entschieden 2026-11-15). Je Stand einmal gerechnet: Der Schubladenschrank prüft
 * damit jede seiner oft mehreren hundert Zeilen.
 */
export function erinnerungen(stand: Spielstand): readonly ErinnerungInfo[] {
  const da = ERINNERUNGEN.get(stand);
  if (da) return da;
  const liste = vorhandeneErinnerungen(stand);
  const rahmen = geleseneRahmen(stand, new Set(liste.map((e) => e.schluessel)));
  const gemalt = new Set(zimmerVon(stand).gemalt.map(erinnerungsSchluessel));
  const fertig = liste.map((e) => ({ ...e, gemalt: ERINNERUNGSART[e.art].malbar && gemalt.has(e.schluessel), platz: rahmen.get(e.schluessel) ?? null }));
  ERINNERUNGEN.set(stand, fertig);
  return fertig;
}

/** Die größten Erfolge zuerst: Meisterschaften vor anderen Festtagen, höhere Liga zuerst, dann der jüngste Sieg. */
export function vergleicheErfolge(a: Pokal, b: Pokal): number {
  return Number(b.meisterschaft) - Number(a.meisterschaft)
    || LIGA_REIHENFOLGE.indexOf(b.liga) - LIGA_REIHENFOLGE.indexOf(a.liga)
    || b.woche - a.woche
    || (a.veranstaltungId < b.veranstaltungId ? -1 : a.veranstaltungId > b.veranstaltungId ? 1 : 0);
}

/**
 * Die größten Erfolge eines Drachen für seine Erinnerung (bis zu `hoechstens` Siege, `vergleicheErfolge`).
 */
export function groessteErfolge(stand: Spielstand, drachenId: string, hoechstens: number = ERINNERUNGSWAND.erfolgeHoechstens): Pokal[] {
  return pokale(stand, drachenId)
    .filter((p) => p.platz === 1)
    .sort(vergleicheErfolge)
    .slice(0, hoechstens);
}

// ---------------------------------------------------------------- Wandstücke

export interface WandstueckInfo {
  readonly id: WandstueckId;
  readonly name: string;
  readonly beschreibung: string;
  /** Woche, seit der es hängt; `null` = noch nicht verdient (die Stelle an der Wand bleibt leer). */
  readonly seit: number | null;
  /** Wofür es verdient wurde, in einem Satz (Drache, Veranstaltung); `null`, wo die Beschreibung reicht. */
  readonly anlass: string | null;
}

export interface MeisterurkundeInfo {
  readonly gestuet: string;
  readonly zuechter: string;
  readonly wappen: Wappen;
  readonly drache: string;
  readonly titel: string;
  readonly veranstaltung: string;
  readonly festtag: string;
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  readonly woche: number;
}

function ersterMeistersieg(stand: Spielstand): StartErgebnis | null {
  let bester: StartErgebnis | null = null;
  for (const e of stand.wettbewerb.ergebnisse) {
    if (!istMeistersieg(e)) continue;
    if (!bester || e.woche < bester.woche) bester = e;
  }
  return bester;
}

/** Angaben für die große Ansicht der Urkunde des ersten Meistertitels, oder `null` vor dem ersten Meistersieg. */
export function meisterurkundeVon(stand: Spielstand): MeisterurkundeInfo | null {
  const e = ersterMeistersieg(stand);
  if (!e) return null;
  return {
    gestuet: stand.gestuet.name,
    zuechter: stand.gestuet.zuechter ?? '',
    wappen: stand.gestuet.wappen,
    drache: stand.drachen[e.drachenId]?.name ?? e.drachenId,
    titel: meistertitel(e.liga, e.disziplin),
    veranstaltung: e.veranstaltung,
    festtag: e.festtag,
    liga: e.liga,
    disziplin: e.disziplin,
    woche: e.woche,
  };
}

/** Ist ein Ergebnis ein gewonnener Kampf? Im Turnier zählt jeder gewonnene Turnierkampf. */
function istKampfsieg(e: StartErgebnis): boolean {
  if (e.disziplin !== 'kampf') return false;
  if (e.turnier) {
    const eigen = e.turnier.teilnehmer.findIndex((t) => t.eigen);
    return e.turnier.spiele.some((m) => m.teilnehmer[m.sieger] === eigen);
  }
  return eigenerLigaausgang(e) === 'sieg';
}

/** Im eigenen Gestüt geschlüpft (nicht bei einem Halter, nicht gekauft, kein Gründertier). */
function imGestuetGeschluepft(d: Drache): boolean {
  return d.herkunft === 'zucht' && d.status !== 'fremd' && d.beiHalter?.weg !== 'ei';
}

/**
 * Der erste im Gestüt geschlüpfte Drache mit mindestens `ab` Prozent Standardtreue als Erwachsener und die Woche, in der
 * er erwachsen wurde; `null`, solange es keinen gibt.
 */
function ersteHoheStandardtreue(stand: Spielstand, ab: number): { readonly woche: number; readonly drache: Drache; readonly treue: number } | null {
  let beste: { woche: number; drache: Drache; treue: number } | null = null;
  for (const d of Object.values(stand.drachen)) {
    if (!imGestuetGeschluepft(d)) continue;
    const woche = d.geschluepft + AUFZUCHT.reifeWochen;
    if (woche > stand.woche || (beste && woche >= beste.woche)) continue;
    const treue = standardtreue(phaenotypVon(d).aussehen, hauptart(d.artanteile) ?? 'offen');
    if (treue >= ab) beste = { woche, drache: d, treue };
  }
  return beste;
}

/**
 * Die Ahnentafel der Gründertiere: der erste im Gestüt geschlüpfte Enkel eines Gründertiers (Gründer → Kind → Enkel,
 * Kind und Enkel im Gestüt geschlüpft), mit einem Elternteil und Großelternteil auf dieser Linie; `null` vorher.
 */
export function ahnentafel(stand: Spielstand): { readonly enkel: Drache; readonly kind: Drache; readonly gruender: Drache } | null {
  const eltern = (d: Drache) => [d.mutter, d.vater].flatMap((id) => (id !== null && stand.drachen[id] ? [stand.drachen[id]] : []));
  let bester: { enkel: Drache; kind: Drache; gruender: Drache } | null = null;
  for (const enkel of Object.values(stand.drachen)) {
    if (!imGestuetGeschluepft(enkel) || (bester && enkel.geschluepft >= bester.enkel.geschluepft)) continue;
    for (const kind of eltern(enkel)) {
      if (!imGestuetGeschluepft(kind)) continue;
      const gruender = eltern(kind).find((g) => g.herkunft === 'start');
      if (gruender) {
        bester = { enkel, kind, gruender };
        break;
      }
    }
  }
  return bester;
}

function erfuellt(stand: Spielstand, b: WandstueckBedingung): { readonly woche: number; readonly anlass: string | null } | null {
  switch (b.art) {
    case 'ersterMeistertitel': {
      const e = ersterMeistersieg(stand);
      return e ? { woche: e.woche, anlass: null } : null;
    }
    case 'gruendung': return { woche: 0, anlass: null };
    case 'ersterKampfsieg': {
      let erster: StartErgebnis | null = null;
      for (const e of stand.wettbewerb.ergebnisse) if (istKampfsieg(e) && (!erster || e.woche < erster.woche)) erster = e;
      if (!erster) return null;
      return { woche: erster.woche, anlass: `Erster Sieg: ${stand.drachen[erster.drachenId]?.name ?? erster.drachenId}, ${erster.veranstaltung}.` };
    }
    case 'standardtreue': {
      const t = ersteHoheStandardtreue(stand, b.ab);
      return t ? { woche: t.woche, anlass: `Verliehen für ${t.drache.name}.` } : null;
    }
    default: return unbekannt(b);
  }
}

/** Die Wandstücke mit festem Platz: verdient (`seit`) oder noch nicht. Gespeichert wird nichts, alles folgt aus dem Spiel. */
export function wandstuecke(stand: Spielstand): WandstueckInfo[] {
  return (Object.keys(WANDSTUECKE) as WandstueckId[]).map((id) => {
    const w = WANDSTUECKE[id];
    const e = erfuellt(stand, w.bedingung);
    return { id, name: w.name, beschreibung: w.beschreibung, seit: e?.woche ?? null, anlass: e?.anlass ?? null };
  });
}

// ---------------------------------------------------------------- Gesamtansicht

export interface RasterInfo {
  readonly mass: Rastermass;
  readonly stuecke: readonly AusstellstueckInfo[];
}

export interface TrophaeenzimmerInfo {
  /** Ausbaustufe des Kontors, nach der sich die Größen richten. */
  readonly stufe: number;
  readonly pokalschrank: RasterInfo & {
    /** `true`: Der Spieler hat nicht selbst eingeräumt; es stehen die wertvollsten Stücke, große oben. */
    readonly automatisch: boolean;
  };
  readonly vitrine: RasterInfo;
  /** Je Ehrenplatz (Podest, Platz 0 …) das Stück oder `null`; so viele wie die Stufe hat. */
  readonly ehrenplaetze: readonly (AusstellstueckInfo | null)[];
  /** Je Wandplatz (Platz 0 …) das Stück oder `null`; so viele wie die Stufe hat. */
  readonly wandplaetze: readonly (AusstellstueckInfo | null)[];
  /** Gegenständliches, das nicht ausgestellt ist: Trophäen, dann Fundstücke. */
  readonly truhe: readonly AusstellstueckInfo[];
  /** Je Rahmen (Platz 0 …) die Erinnerung oder `null`. */
  readonly rahmen: readonly (ErinnerungInfo | null)[];
  /** Flaches, das nicht hängt. */
  readonly schubladenschrank: readonly ErinnerungInfo[];
  readonly wandstuecke: readonly WandstueckInfo[];
}

/** Das ganze Trophäenzimmer für die Raumansicht. */
export function trophaeenzimmer(stand: Spielstand): TrophaeenzimmerInfo {
  const masse = zimmerMasse(stand);
  const e = einrichtung(stand);
  const am = (ort: Rasterort) => e.stuecke.filter((s) => s.ort?.ort === ort);
  const nach = new Map(e.stuecke.map((s) => [s.schluessel, s]));
  const liste = erinnerungen(stand);
  const rahmen: (ErinnerungInfo | null)[] = Array.from({ length: masse.rahmen }, () => null);
  for (const x of liste) if (x.platz !== null) rahmen[x.platz] = x;
  return {
    stufe: gebaeudeStufe(stand, 'kontor'),
    // eine Wahl aus dem früheren Regal ist auch eine eigene: „von selbst“ heißt nur, dass die wertvollsten Stücke stehen
    pokalschrank: { mass: masse.pokalschrank, stuecke: am('pokalschrank'), automatisch: e.automatisch },
    vitrine: { mass: masse.vitrine, stuecke: am('vitrine') },
    ehrenplaetze: e.ehrenplaetze.map((k) => (k === null ? null : nach.get(k)!)),
    wandplaetze: e.wandplaetze.map((k) => (k === null ? null : nach.get(k)!)),
    truhe: e.stuecke.filter((s) => s.ort === null),
    rahmen,
    schubladenschrank: liste.filter((x) => x.platz === null),
    wandstuecke: wandstuecke(stand),
  };
}

// ---------------------------------------------------------------- Aufstellen, umstellen, ins Lager

/** Die Möbel mit Raster (`Rasterort` aus `daten/trophaeenzimmer.ts`). */
export type RasterMoebel = Rasterort;

/** Wohin ein Stück gestellt wird: an eine Lage im Raster, auf einen Ehrenplatz oder an einen Wandplatz (Platz 0 …). */
export type Ausstellplatz =
  | { readonly ort: Rasterort; readonly lage: Rasterlage }
  | { readonly ort: 'ehrenplatz'; readonly platz: number }
  | { readonly ort: 'wandplatz'; readonly platz: number };

const RASTER_GRUND: Readonly<Record<RasterGrund, string>> = { ausserhalb: GRUND.ausserhalb, belegt: GRUND.belegt, nurOben: GRUND.nurOben };

function findeStueck(stand: Spielstand, e: Einrichtung, stueck: Ausstellstueck): AusstellstueckInfo | string {
  const s = e.stuecke.find((x) => x.schluessel === stueckSchluessel(stueck));
  if (s) return s;
  if (stueck.art === 'trophaee' && trophaeen(stand).some((t) => t.schluessel === stueck.schluessel)) return GRUND.flach;
  return GRUND.unbekannt;
}

/**
 * Prüft, ob ein Stück an diese Stelle passt: Stück vorhanden (keine Urkunde), passendes Möbel bzw. Wandplatz, im
 * Raster nicht zu groß, nicht belegt (das Stück selbst zählt nicht, so geht auch Umstellen), große Trophäen nur oben,
 * Ehren- bzw. Wandplatz vorhanden und frei.
 */
export function pruefeAufstellen(stand: Spielstand, stueck: Ausstellstueck, platz: Ausstellplatz): string | null {
  const e = einrichtung(stand);
  const s = findeStueck(stand, e, stueck);
  if (typeof s === 'string') return s;
  const ortGrund = darfAnOrtGrund(s, platz.ort);
  if (ortGrund) return ortGrund;
  switch (platz.ort) {
    case 'ehrenplatz': {
      if (!Number.isInteger(platz.platz) || platz.platz < 0 || platz.platz >= e.ehrenplaetze.length) return GRUND.ehrenplatzFehlt;
      // was die Automatik dort hingestellt hat, weicht (es steht dann woanders oder liegt in der Truhe)
      const da = e.vonSelbst.has(platz.platz) ? null : e.ehrenplaetze[platz.platz];
      return da !== null && da !== s.schluessel ? GRUND.ehrenplatzBelegt : null;
    }
    case 'wandplatz': {
      if (!Number.isInteger(platz.platz) || platz.platz < 0 || platz.platz >= e.wandplaetze.length) return GRUND.wandplatzFehlt;
      const da = e.wandplaetze[platz.platz];
      return da !== null && da !== s.schluessel ? GRUND.wandplatzBelegt : null;
    }
    case 'pokalschrank': case 'vitrine': {
      const grund = pruefeLage(zimmerMasse(stand)[platz.ort], e[platz.ort], s.groesse, platz.lage, { nurOben: s.nurOben, ohne: s.schluessel });
      return grund ? RASTER_GRUND[grund] : null;
    }
    default: return unbekannt(platz);
  }
}

/**
 * Speichert die gelesene Einrichtung zurück, ohne das Stück `ohne`. Bleibt der Pokalschrank `automatisch`, werden die
 * Ehrenplätze der Automatik nicht gespeichert; sonst wird die automatische Belegung zur eigenen.
 */
function speichere(stand: Spielstand, e: Einrichtung, ohne: string, automatisch: boolean): TrophaeenzimmerStand {
  const z = zimmerVon(stand);
  const nach = new Map(e.stuecke.map((s) => [s.schluessel, s]));
  const zurueck = <S>(belegung: readonly Belegung[], wert: (s: AusstellstueckInfo) => S | null): Aufstellung<S>[] =>
    belegung.flatMap((b) => {
      const s = nach.get(b.schluessel);
      const w = s && b.schluessel !== ohne ? wert(s) : null;
      return w === null ? [] : [{ stueck: w, lage: b.lage }];
    });
  const ehrenplaetze = e.ehrenplaetze.flatMap((k, platz) =>
    (k === null || k === ohne || (automatisch && e.vonSelbst.has(platz)) ? [] : [{ platz, stueck: nach.get(k)!.stueck }]));
  const wandplaetze = e.wandplaetze.flatMap((k, platz) =>
    (k === null || k === ohne ? [] : [{ platz, stueck: nach.get(k)!.stueck }]));
  return {
    ...z,
    pokalschrank: automatisch ? null : zurueck(e.pokalschrank, (s) => (s.art === 'trophaee' ? s.trophaee.schluessel : null)),
    vitrine: zurueck(e.vitrine, (s) => (s.art === 'fundstueck' ? s.fundstueck.id : null)),
    ehrenplaetze,
    wandplaetze,
  };
}

/**
 * Stellt ein Stück auf (aus dem Lager) oder um (von einem anderen Platz, auch zwischen Möbeln, Podest und Wandplatz).
 * Räumt der Spieler zum ersten Mal eine Trophäe selbst ein, wird die automatische Belegung des Pokalschranks zu seiner
 * eigenen. Wirft `Spielfehler` `trophaeenzimmer`.
 */
export function stelleAuf(stand: Spielstand, stueck: Ausstellstueck, platz: Ausstellplatz): Spielstand {
  const grund = pruefeAufstellen(stand, stueck, platz);
  if (grund) throw new Spielfehler('trophaeenzimmer', grund);
  const e = einrichtung(stand);
  const k = stueckSchluessel(stueck);
  const automatisch = e.automatisch && stueck.art !== 'trophaee';
  const z = speichere(stand, e, k, automatisch);
  switch (platz.ort) {
    case 'ehrenplatz': {
      const andere = (z.ehrenplaetze ?? []).filter((x) => x.platz !== platz.platz);
      return mitZimmer(stand, { ...z, ehrenplaetze: [...andere, { platz: platz.platz, stueck }] });
    }
    case 'wandplatz': {
      const andere = (z.wandplaetze ?? []).filter((x) => x.platz !== platz.platz);
      return mitZimmer(stand, { ...z, wandplaetze: [...andere, { platz: platz.platz, stueck }] });
    }
    case 'pokalschrank':
      if (stueck.art !== 'trophaee') throw new Spielfehler('trophaeenzimmer', GRUND.falscherOrt);
      return mitZimmer(stand, { ...z, pokalschrank: [...(z.pokalschrank ?? []), { stueck: stueck.schluessel, lage: platz.lage }] });
    case 'vitrine':
      if (stueck.art !== 'fundstueck') throw new Spielfehler('trophaeenzimmer', GRUND.falscherOrt);
      return mitZimmer(stand, { ...z, vitrine: [...z.vitrine, { stueck: stueck.id, lage: platz.lage }] });
    default: return unbekannt(platz);
  }
}

/** Prüft, ob ein Stück ins Lager kann: Es muss vorhanden und ausgestellt sein. */
export function pruefeInsLager(stand: Spielstand, stueck: Ausstellstueck): string | null {
  const e = einrichtung(stand);
  const s = findeStueck(stand, e, stueck);
  if (typeof s === 'string') return s;
  return s.ort === null ? GRUND.nichtAusgestellt : null;
}

/** Legt ein ausgestelltes Stück in die Truhe. Nimmt der Spieler eine Trophäe aus dem automatischen Pokalschrank, räumt er ihn ab da selbst ein. */
export function legeInsLager(stand: Spielstand, stueck: Ausstellstueck): Spielstand {
  const grund = pruefeInsLager(stand, stueck);
  if (grund) throw new Spielfehler('trophaeenzimmer', grund);
  const e = einrichtung(stand);
  return mitZimmer(stand, speichere(stand, e, stueckSchluessel(stueck), e.automatisch && stueck.art !== 'trophaee'));
}

/**
 * Wieder automatisch: Auf den freien Ehrenplätzen stehen die wertvollsten großen Trophäen, im Pokalschrank die übrigen
 * wertvollsten, große oben. Die eigene Anordnung der Trophäen entfällt (auch auf den Ehrenplätzen; Fundstücke dort
 * bleiben stehen).
 */
export function raeumePokalschrankAutomatisch(stand: Spielstand): Spielstand {
  const z = zimmerVon(stand);
  const ehrenplaetze = z.ehrenplaetze.filter((e) => e.stueck.art !== 'trophaee');
  return mitZimmer(stand, { ...z, pokalschrank: null, ehrenplaetze });
}

/**
 * Alle Stellen, an die das Stück an diesem Möbel passt (zeilenweise von oben links; das Stück selbst zählt nicht als
 * belegt). Für das Ziehen und Ablegen und den Weg über die Tastatur. Leer, wenn das Stück dort nicht hingehört.
 */
export function moeglicheLagen(stand: Spielstand, stueck: Ausstellstueck, ort: Rasterort): Rasterlage[] {
  const e = einrichtung(stand);
  const s = findeStueck(stand, e, stueck);
  if (typeof s === 'string' || darfAnOrtGrund(s, ort) !== null) return [];
  return freieLagen(zimmerMasse(stand)[ort], e[ort], s.groesse, { nurOben: s.nurOben, ohne: s.schluessel });
}

function moeglichePlaetze(stand: Spielstand, stueck: Ausstellstueck, ort: 'ehrenplatz' | 'wandplatz', anzahl: number): number[] {
  return Array.from({ length: anzahl }, (_, platz) => platz)
    .filter((platz) => pruefeAufstellen(stand, stueck, { ort, platz }) === null);
}

/** Die Ehrenplätze, auf die das Stück gestellt werden kann: freie und der, auf dem es steht (Platz 0 …). */
export function moeglicheEhrenplaetze(stand: Spielstand, stueck: Ausstellstueck): number[] {
  return moeglichePlaetze(stand, stueck, 'ehrenplatz', zimmerMasse(stand).ehrenplaetze);
}

/** Die Wandplätze, an die das Stück gehängt werden kann: freie und der, an dem es hängt (Platz 0 …). */
export function moeglicheWandplaetze(stand: Spielstand, stueck: Ausstellstueck): number[] {
  return moeglichePlaetze(stand, stueck, 'wandplatz', zimmerMasse(stand).wandplaetze);
}

// ---------------------------------------------------------------- Erinnerungswand

/**
 * Prüft das Aufhängen in einen Rahmen: Rahmen vorhanden und frei (dieselbe Erinnerung zählt nicht, so geht Umhängen),
 * Erinnerung vorhanden, für einen neuen Brief Platz im Schubladenschrank.
 */
export function pruefeAufhaengen(stand: Spielstand, erinnerung: Erinnerung, platz: number): string | null {
  if (!Number.isInteger(platz) || platz < 0 || platz >= zimmerMasse(stand).rahmen) return GRUND.rahmenFehlt;
  const liste = erinnerungen(stand);
  const k = erinnerungsSchluessel(erinnerung);
  if (!liste.some((x) => x.schluessel === k)) return GRUND.erinnerungFehlt;
  const da = liste.find((x) => x.platz === platz);
  if (da && da.schluessel !== k) return GRUND.rahmenBelegt;
  const z = zimmerVon(stand);
  if (erinnerung.art === 'brief' && !z.briefe.includes(erinnerung.briefId) && z.briefe.length >= ERINNERUNGSWAND.briefeHoechstens) return GRUND.schubladeVoll;
  return null;
}

/** Nur die gültigen Rahmen behalten (so verschwinden Verweise, die beim Lesen nicht zählen). */
function bereinigteRahmen(stand: Spielstand): TrophaeenzimmerStand['rahmen'] {
  const gueltig = new Map(erinnerungen(stand).filter((x) => x.platz !== null).map((x) => [x.schluessel, x.platz!]));
  return zimmerVon(stand).rahmen.filter((r) => gueltig.get(erinnerungsSchluessel(r.erinnerung)) === r.platz);
}

/** Hängt eine Erinnerung in einen Rahmen (aus dem Schubladenschrank oder aus einem anderen Rahmen). Ein Brief wird dabei aufbewahrt. */
export function haengeAuf(stand: Spielstand, erinnerung: Erinnerung, platz: number): Spielstand {
  const grund = pruefeAufhaengen(stand, erinnerung, platz);
  if (grund) throw new Spielfehler('trophaeenzimmer', grund);
  const z = zimmerVon(stand);
  const k = erinnerungsSchluessel(erinnerung);
  const rahmen = [...bereinigteRahmen(stand).filter((r) => erinnerungsSchluessel(r.erinnerung) !== k), { platz, erinnerung }];
  const briefe = erinnerung.art === 'brief' && !z.briefe.includes(erinnerung.briefId) ? [...z.briefe, erinnerung.briefId] : z.briefe;
  return mitZimmer(stand, { ...z, rahmen, briefe });
}

/** Prüft das Abnehmen: Im Rahmen hängt etwas. */
export function pruefeAbnehmen(stand: Spielstand, platz: number): string | null {
  return erinnerungen(stand).some((x) => x.platz === platz) ? null : GRUND.rahmenLeer;
}

/** Nimmt die Erinnerung aus dem Rahmen; sie liegt danach im Schubladenschrank. */
export function nimmAb(stand: Spielstand, platz: number): Spielstand {
  const grund = pruefeAbnehmen(stand, platz);
  if (grund) throw new Spielfehler('trophaeenzimmer', grund);
  const z = zimmerVon(stand);
  return mitZimmer(stand, { ...z, rahmen: bereinigteRahmen(stand).filter((r) => r.platz !== platz) });
}

/** Prüft, ob der Spieler einem verstorbenen Drachen eine Gedenktafel widmen kann. */
export function pruefeWidmung(stand: Spielstand, drachenId: string): string | null {
  if (!istVerstorbenerEigener(stand, drachenId)) return GRUND.keinAbschied;
  return hatGedenktafel(stand, drachenId, zimmerVon(stand)) ? GRUND.tafelDa : null;
}

/** Widmet einem verstorbenen Drachen ohne Meister- oder Championtitel eine Gedenktafel; sie liegt im Schubladenschrank. */
export function widmeGedenktafel(stand: Spielstand, drachenId: string): Spielstand {
  const grund = pruefeWidmung(stand, drachenId);
  if (grund) throw new Spielfehler('trophaeenzimmer', grund);
  const z = zimmerVon(stand);
  return mitZimmer(stand, { ...z, gedenktafeln: [...z.gedenktafeln, drachenId] });
}

/** Prüft, ob ein aufbewahrter Brief zurück in die Post kann: Er liegt im Schubladenschrank und hängt nicht. */
export function pruefeBriefFreigabe(stand: Spielstand, briefId: string): string | null {
  if (!zimmerVon(stand).briefe.includes(briefId)) return GRUND.briefNichtAufbewahrt;
  return erinnerungen(stand).some((x) => x.erinnerung.art === 'brief' && x.erinnerung.briefId === briefId && x.platz !== null) ? GRUND.briefHaengt : null;
}

/** Gibt einen aufbewahrten Brief frei: Er liegt wieder nur im Poststapel und kann wie jeder Brief herausfallen. */
export function gibBriefFrei(stand: Spielstand, briefId: string): Spielstand {
  const grund = pruefeBriefFreigabe(stand, briefId);
  if (grund) throw new Spielfehler('trophaeenzimmer', grund);
  const z = zimmerVon(stand);
  return mitZimmer(stand, { ...z, briefe: z.briefe.filter((b) => b !== briefId) });
}

/** Prüft, ob für eine Erinnerung ein Gemälde der Malerin vermerkt werden kann (Bildnis oder Moment, vorhanden). */
export function pruefeGemaelde(stand: Spielstand, erinnerung: Erinnerung): string | null {
  if (!ERINNERUNGSART[erinnerung.art].malbar) return GRUND.nichtMalbar;
  const k = erinnerungsSchluessel(erinnerung);
  return erinnerungen(stand).some((x) => x.schluessel === k) ? null : GRUND.erinnerungFehlt;
}

/**
 * Vorbereitung für die Malerin (design/systeme/kuenstler.md): `gemalt = true` hängt ihr Gemälde statt des gezeichneten
 * Bildes, `false` wieder das Original. Die Malerin selbst gibt es im Kern noch nicht.
 */
export function setzeGemaelde(stand: Spielstand, erinnerung: Erinnerung, gemalt: boolean): Spielstand {
  const grund = pruefeGemaelde(stand, erinnerung);
  if (grund) throw new Spielfehler('trophaeenzimmer', grund);
  const z = zimmerVon(stand);
  const k = erinnerungsSchluessel(erinnerung);
  // nur Gemälde vorhandener Erinnerungen behalten (Kern-Regel 6): die Liste ist nie länger als die Erinnerungen
  const vorhanden = new Set(erinnerungen(stand).map((x) => x.schluessel));
  const ohne = z.gemalt.filter((g) => erinnerungsSchluessel(g) !== k && vorhanden.has(erinnerungsSchluessel(g)));
  return mitZimmer(stand, { ...z, gemalt: gemalt ? [...ohne, erinnerung] : ohne });
}

// ---------------------------------------------------------------- Von selbst

/**
 * Beim Abschied eines eigenen Drachen (Wochenlauf, nach `verabschiede`): Mit Meister- oder Championtitel entsteht von
 * selbst seine Gedenktafel (sie liegt im Schubladenschrank, aufgehängt wird sie vom Spieler). Hängt sein Bildnis, wird es
 * zur Gedenktafel und bleibt es auch nach dem Abnehmen. Liefert die Zeilen für den Bericht.
 */
export function gedenktafelBeimAbschied(stand: Spielstand, drachenId: string): { stand: Spielstand; ereignisse: Ereignis[] } {
  const d = stand.drachen[drachenId];
  if (!d || d.status !== 'verabschiedet') return { stand, ereignisse: [] };
  const z = zimmerVon(stand);
  const haengt = erinnerungen(stand).some((x) => x.erinnerung.art === 'bildnis' && x.erinnerung.drachenId === drachenId && x.platz !== null);
  if (haengt) {
    const s = z.gedenktafeln.includes(drachenId) ? stand : mitZimmer(stand, { ...z, gedenktafeln: [...z.gedenktafeln, drachenId] });
    return { stand: s, ereignisse: [{ art: 'abschied', text: `Das Bildnis von ${d.rufname} an der Erinnerungswand ist jetzt eine Gedenktafel.`, drachenId }] };
  }
  if (hatEhrentitel(stand, drachenId)) {
    return { stand, ereignisse: [{ art: 'abschied', text: `Für ${d.rufname} liegt eine Gedenktafel im Trophäenzimmer bereit.`, drachenId }] };
  }
  return { stand, ereignisse: [] };
}
