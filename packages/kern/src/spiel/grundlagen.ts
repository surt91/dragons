/**
 * Grundbausteine: Zufallsstrom aus dem Spielstand, Kalender, Lebensphasen und Lebensdauer,
 * abgeleitete Drachenwerte (Ausprägung mit Altersfaktor, Aussehen mit Aufzucht-Einflüssen),
 * Gebäude-Kapazitäten und Unterbringung.
 */
import type { Aussehen } from '../aussehen.ts';
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { type Phaenotyp, ausdruecken } from '../genetik/phaenotyp.ts';
import type { Genom } from '../genetik/typen.ts';
import type { Artanteile } from '../kreuzbarkeit.ts';
import { GRUNDARTEN, type GrundartId, HYBRIDE, HYBRID_MINDESTANTEIL, type HybridDef } from '../daten/verwandtschaft.ts';
import { type Zufall, erzeugeZufall } from '../zufall.ts';
import { AUFZUCHT, LEBENSPHASEN } from './daten/aufzucht.ts';
import { LEBEN } from './daten/drachenleben.ts';
import { EXPEDITIONEN, type ExpeditionDef, type ExpeditionId } from './daten/expeditionen.ts';
import { NAMEN_HINTEN, NAMEN_VORNE } from './daten/namen.ts';
import { ANLAGE_DER_DISZIPLIN, GEBAEUDE, GERAETE, TRAININGSANLAGE } from './daten/wirtschaft.ts';
import { BODENLAEUFER, RENNEN, RENNKLASSE_REIHENFOLGE, RENNKLASSEN } from './daten/wettbewerb.ts';
import { HALTER, type HalterDef, KINDERSTUBE } from './daten/zucht.ts';
import {
  type Disziplin, DISZIPLINEN, type Drache, type Ereignis, type GebaeudeId, type GeraetId, type Jahreszeit, LEISTUNGSATTRIBUTE, type Lebensabschnitt, type Lebensphase,
  type Leistungsattribut, type Plan, type Rennklasse, type Spielstand, Spielfehler,
} from './typen.ts';

// ---------------------------------------------------------------- Caches

/** Kleiner FIFO-Cache mit Obergrenze für reine, deterministische Modul-Caches (wächst nicht unbegrenzt über viele Seeds). */
export interface BegrenzteMap<K, V> {
  get(schluessel: K): V | undefined;
  set(schluessel: K, wert: V): void;
  /** Liefert den gespeicherten Wert oder berechnet und speichert ihn (verdrängt bei voller Größe den ältesten Eintrag). */
  hole(schluessel: K, erzeuge: () => V): V;
  readonly size: number;
}

/** Erzeugt eine Map mit fester Obergrenze `max` (verdrängt bei Überschreitung den ältesten Eintrag). */
export function begrenzteMap<K, V>(max: number): BegrenzteMap<K, V> {
  const map = new Map<K, V>();
  const set = (schluessel: K, wert: V): void => {
    if (max <= 0) return;
    if (!map.has(schluessel) && map.size >= max) map.delete(map.keys().next().value!);
    map.set(schluessel, wert);
  };
  return {
    get: (schluessel) => map.get(schluessel),
    set,
    hole(schluessel, erzeuge) {
      if (map.has(schluessel)) return map.get(schluessel)!;
      const wert = erzeuge();
      set(schluessel, wert);
      return wert;
    },
    get size() { return map.size; },
  };
}

// ---------------------------------------------------------------- Zufall

function fmix32(x: number): number {
  let h = x >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function textHash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h >>> 0;
}

/**
 * Zieht einen frischen Zufallsstrom aus dem Spielstand und zählt den Zustand weiter.
 * Jede zufällige Aktion verbraucht genau einen Strom – so bleibt der Spielstand serialisierbar.
 */
export function zufallsstrom(stand: Spielstand): { zufall: Zufall; stand: Spielstand } {
  const { seed, zaehler } = stand.zufall;
  const zufall = erzeugeZufall(fmix32((seed ^ Math.imul(zaehler + 1, 0x9e3779b9)) >>> 0));
  return { zufall, stand: { ...stand, zufall: { seed, zaehler: zaehler + 1 } } };
}

/** Fester Zufallsstrom zu einem Schlüssel (z. B. NPC-Feld einer Veranstaltung), unabhängig vom Zähler. */
export function festerZufall(seed: number, schluessel: string): Zufall {
  return erzeugeZufall(fmix32((seed ^ textHash(schluessel)) >>> 0));
}

/** Stabile Pseudozufallszahl in [0, 1) zu einem Schlüssel (z. B. Lage einer Wissenschaftler-Spanne). */
export function festerWert(seed: number, schluessel: string): number {
  return fmix32((seed ^ textHash(schluessel)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- Kalender

export const WOCHEN_JE_JAHR = 24;
const JAHRESZEITEN: readonly Jahreszeit[] = ['fruehling', 'sommer', 'herbst', 'winter'];
export const JAHRESZEIT_NAMEN: Readonly<Record<Jahreszeit, string>> = {
  fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter',
};

export interface Kalenderdatum {
  readonly jahr: number;
  /** 1–24 */
  readonly wocheImJahr: number;
  readonly jahreszeit: Jahreszeit;
}

export function kalender(woche: number): Kalenderdatum {
  const wocheImJahr = (((woche % WOCHEN_JE_JAHR) + WOCHEN_JE_JAHR) % WOCHEN_JE_JAHR) + 1;
  return {
    jahr: Math.floor(woche / WOCHEN_JE_JAHR) + 1,
    wocheImJahr,
    jahreszeit: JAHRESZEITEN[Math.floor((wocheImJahr - 1) / 6)]!,
  };
}

/** Absolute Woche aus Jahr und Woche im Jahr. */
export function absoluteWoche(jahr: number, wocheImJahr: number): number {
  return (jahr - 1) * WOCHEN_JE_JAHR + (wocheImJahr - 1);
}

// ---------------------------------------------------------------- Drachen

/**
 * Phänotypen je Genom (Objektidentität) und Muster-Seed. Der Phänotyp ist eine reine Funktion von beiden, und ein Genom
 * wird nie verändert, nur ersetzt (der Stand ist unveränderlich): Derselbe Drache muss nicht bei jeder Abfrage neu
 * ausgedrückt werden. Ein Genom, das niemand mehr hält, fällt mit seinem Eintrag weg.
 */
const PHAENOTYPEN = new WeakMap<Genom, Map<number, Phaenotyp>>();

/** Phänotyp eines Drachen; das Ergebnis wird geteilt und darf nicht verändert werden. */
export function phaenotypVon(drache: Pick<Drache, 'genom' | 'musterSeed'>): Phaenotyp {
  let jeSeed = PHAENOTYPEN.get(drache.genom);
  if (!jeSeed) PHAENOTYPEN.set(drache.genom, (jeSeed = new Map()));
  let ph = jeSeed.get(drache.musterSeed);
  if (!ph) jeSeed.set(drache.musterSeed, (ph = ausdruecken(drache.genom, { musterSeed: drache.musterSeed })));
  return ph;
}

/** Fliegt ein Drache mit diesem (ausgewachsenen) Aussehen? Himmelsbauplan oder genug Flügel (`RENNEN`). */
export function kannFliegen(a: Pick<Aussehen, 'bauplan' | 'fluegel'>): boolean {
  return a.bauplan === 'himmel' || a.fluegel >= RENNEN.flugMindestFluegel;
}

/**
 * Hauptklasse eines Drachen im Rennen (ADR 0017): Flugrennen, wenn er fliegt, sonst Bodenrennen – aus dem Aussehen,
 * nicht aus der Art. Wo er starten darf, sagt `darfInRennklasse`. Ein Lindwurm-Nachkomme mit zurückgekehrten Flügeln fliegt, ein Kriechwyvern nicht.
 */
export function rennklasseVon(ph: Pick<Phaenotyp, 'aussehen'>): Rennklasse {
  const fliegt = kannFliegen(ph.aussehen);
  return RENNKLASSE_REIHENFOLGE.find((k) => RENNKLASSEN[k].flugfaehig === fliegt)!;
}

/**
 * Darf ein Drache in dieser Rennklasse starten (ADR 0044)? Im Flugrennen, wer fliegt; im Bodenrennen, wer nicht
 * fliegt, und dazu jeder Bauplan aus `BODENLAEUFER` (Vierbeiner, Lindwurm). Ein Vierbeiner darf also in beiden
 * Klassen starten; `rennklasseVon` bleibt seine Hauptklasse (Abenteuer-Proben).
 */
export function darfInRennklasse(ph: Pick<Phaenotyp, 'aussehen'>, klasse: Rennklasse): boolean {
  return rennklasseVon(ph) === klasse || (!RENNKLASSEN[klasse].flugfaehig && BODENLAEUFER[ph.aussehen.bauplan]);
}

/** Ein Wert je Disziplin, z. B. die Erfahrung eines neuen Drachen (`jeDisziplin(() => 0)`). */
export function jeDisziplin<T>(wert: (d: Disziplin) => T): Record<Disziplin, T> {
  // Vollständig, weil `DISZIPLINEN` jede Disziplin genau einmal nennt.
  return Object.fromEntries(DISZIPLINEN.map((d) => [d, wert(d)])) as Record<Disziplin, T>;
}

/** Summe der Erfahrung über die `anzahl` erfahrensten Disziplinen (je 0–100; ohne Angabe über alle). */
export function erfahrungsSumme(d: Pick<Drache, 'erfahrung'>, anzahl: number = DISZIPLINEN.length): number {
  // Die schwächsten fallen weg; addiert wird in der Reihenfolge von `DISZIPLINEN` (gleiche Rundung wie bisher).
  const weg = new Set([...DISZIPLINEN].sort((a, b) => d.erfahrung[a] - d.erfahrung[b]).slice(0, Math.max(0, DISZIPLINEN.length - anzahl)));
  return DISZIPLINEN.reduce((s, x) => (weg.has(x) ? s : s + d.erfahrung[x]), 0);
}

export function alterInWochen(drache: Pick<Drache, 'geschluepft'>, woche: number): number {
  return woche - drache.geschluepft;
}

/** Alter in vollen Jahren. */
export function alterInJahren(drache: Pick<Drache, 'geschluepft'>, woche: number): number {
  return Math.floor(alterInWochen(drache, woche) / WOCHEN_JE_JAHR);
}

/** „Alt“ ab 20–32 Jahren nach der Lebensdauer-Anlage (`LIFE`, ADR 0007). */
export function altAbWochen(lebensdauer: number): number {
  const t = Math.min(1, Math.max(0, (lebensdauer - LEBEN.lebensdauerMin) / (LEBEN.lebensdauerMax - LEBEN.lebensdauerMin)));
  return Math.round(WOCHEN_JE_JAHR * (LEBEN.altMinJahre + (LEBEN.altMaxJahre - LEBEN.altMinJahre) * t));
}

/**
 * Woche (Alter in Wochen), in der ein Drache Abschied nimmt: etwa 28–44 Jahre, abhängig von `LIFE`
 * und einer festen, kleinen Streuung je Drache.
 */
export function lebensendeAlter(drache: Pick<Drache, 'genom' | 'musterSeed'>, phaenotyp: Phaenotyp = phaenotypVon(drache)): number {
  const alt = altAbWochen(phaenotyp.potenzial.lebensdauer);
  const altJahre = alt / WOCHEN_JE_JAHR;
  const rest = WOCHEN_JE_JAHR * (LEBEN.endeNachAltJahre + (altJahre - LEBEN.altMinJahre) * LEBEN.endeJeAltjahr);
  const streuung = Math.round((festerWert(drache.musterSeed, 'lebensende') * 2 - 1) * LEBEN.endeStreuungWochen);
  return Math.round(alt + rest) + streuung;
}

export function lebensphase(drache: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(drache)): Lebensphase {
  const alter = alterInWochen(drache, woche);
  if (alter >= altAbWochen(phaenotyp.potenzial.lebensdauer)) return 'alt';
  let phase: Lebensphase = 'schluepfling';
  for (const p of LEBENSPHASEN) if (alter >= p.abWoche) phase = p.phase;
  return phase;
}

/** Lebensabschnitt: Jugend (bis erwachsen), Blüte (bis 14 Jahre), Veteran (ab 16), Alt (nach `LIFE`). */
export function lebensabschnitt(drache: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(drache)): Lebensabschnitt {
  const phase = lebensphase(drache, woche, phaenotyp);
  if (phase === 'alt') return 'alt';
  if (phase !== 'adult') return 'jugend';
  return alterInWochen(drache, woche) >= LEBEN.veteranAbJahre * WOCHEN_JE_JAHR ? 'veteran' : 'bluete';
}

/** Zuchtreif ab einem Jahr (24 Wochen, ADR 0007) – also erst nach den ersten Wettbewerben als junger Erwachsener. */
export function istZuchtreif(drache: Drache, woche: number): boolean {
  return alterInWochen(drache, woche) >= LEBEN.zuchtreifAbWochen;
}

/**
 * Leistungskurve über das Alter (drachenleben.md): Plateau bis etwa zum 14. Lebensjahr, danach etwa
 * 1,5 % Abbau je Jahr, ab „Alt“ zusätzlich 5 % je Jahr.
 */
export function altersfaktor(drache: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(drache)): number {
  const jahre = alterInWochen(drache, woche) / WOCHEN_JE_JAHR;
  if (jahre <= LEBEN.plateauBisJahre) return 1;
  const altJahre = altAbWochen(phaenotyp.potenzial.lebensdauer) / WOCHEN_JE_JAHR;
  const abbau = LEBEN.abbauJeJahr * (jahre - LEBEN.plateauBisJahre) + LEBEN.abbauAltJeJahr * Math.max(0, jahre - altJahre);
  return Math.max(LEBEN.altersfaktorMin, Math.round((1 - abbau) * 10000) / 10000);
}

/** Masse und Panzerung bauen im Alter nicht ab. */
const ALTERSBESTAENDIG: ReadonlySet<Leistungsattribut> = new Set(['masse', 'panzerung']);

/**
 * Ausprägung der Leistungsattribute (0–100): Potenzial · Entwicklung · Altersfaktor,
 * bei Stärke und Masse zusätzlich · Endgröße.
 */
export function auspraegung(drache: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(drache)): Record<Leistungsattribut, number> {
  const alter = altersfaktor(drache, woche, phaenotyp);
  const ergebnis = {} as Record<Leistungsattribut, number>;
  for (const a of LEISTUNGSATTRIBUTE) {
    const groesse = a === 'staerke' || a === 'masse' ? drache.endgroesse : 1;
    const f = ALTERSBESTAENDIG.has(a) ? 1 : alter;
    ergebnis[a] = Math.round(phaenotyp.potenzial[a] * drache.entwicklung[a] * groesse * f);
  }
  return ergebnis;
}

/** Symmetrie-Ausprägung: genetisch, gemindert durch Mangel im Wachstumsfenster. */
export function symmetrieAuspraegung(drache: Drache, phaenotyp: Phaenotyp = phaenotypVon(drache)): number {
  return Math.max(0, Math.round(phaenotyp.potenzial.symmetrie - 40 * (1 - drache.endgroesse)));
}

/**
 * Hebt den Glanz um `zuwachs`, höchstens bis `bis`. Futter und Pflege reichen bis 1; nur Vorhaben wie die „Große Schau“
 * gehen darüber (Hochglanz, ADR 0062). Was schon über `bis` liegt, bleibt; der Überschuss klingt in der Aufzucht ab.
 */
export function hebeGlanz(glanz: number, zuwachs: number, bis = 1): number {
  return Math.max(glanz, Math.min(bis, Math.round((glanz + zuwachs) * 10000) / 10000));
}

/** Glanz-Ausprägung; auf Hochglanz (`glanz` über 1) auch über der genetischen Obergrenze. */
export function glanzAuspraegung(drache: Drache, phaenotyp: Phaenotyp = phaenotypVon(drache)): number {
  return Math.round(phaenotyp.potenzial.glanz * drache.glanz);
}

/**
 * Aussehen mit Aufzucht-Einflüssen: Jungtiere sind kleiner, Mangel im Wachstumsfenster verringert die Endgröße.
 */
export function aussehenVon(drache: Drache, woche: number, phaenotyp: Phaenotyp = phaenotypVon(drache)): Aussehen {
  const a = phaenotyp.aussehen;
  const reife = Math.min(1, Math.max(0, alterInWochen(drache, woche)) / AUFZUCHT.reifeWochen);
  const s = (0.35 + 0.65 * reife) * drache.endgroesse;
  const laenge = (x: number) => Math.round(x * s * 10) / 10;
  return {
    ...a,
    rumpfLaenge: laenge(a.rumpfLaenge), rumpfDicke: laenge(a.rumpfDicke), beinHoehe: laenge(a.beinHoehe),
    halsLaenge: laenge(a.halsLaenge), halsDicke: laenge(a.halsDicke), kopfLaenge: laenge(a.kopfLaenge),
    kopfHoehe: laenge(a.kopfHoehe), schwanzLaenge: laenge(a.schwanzLaenge), schwanzDicke: laenge(a.schwanzDicke),
    hornLaenge: laenge(a.hornLaenge * reife), hornBreite: laenge(a.hornBreite), rueckenGroesse: laenge(a.rueckenGroesse),
    spitzenGroesse: laenge(a.spitzenGroesse),
  };
}

/** Art, wenn ein Anteil ≥ 75 % ist, sonst `null` (Mischling). */
export function hauptart(anteile: Artanteile): ArtId | null {
  for (const [art, x] of Object.entries(anteile)) if ((x ?? 0) >= 0.75 && art in ARTEN) return art as ArtId;
  return null;
}

/** Benannter Hybrid eines Mischlings (z. B. Kriechwyvern), sonst `null` – auch für reine Arten. */
export function hybridVon(anteile: Artanteile): HybridDef | null {
  if (hauptart(anteile)) return null;
  // Passen zwei Hybride (Dreifachmischung), zählt der mit dem größeren gemeinsamen Anteil, bei Gleichstand der erste.
  const anteil = (h: HybridDef) => (anteile[h.arten[0]] ?? 0) + (anteile[h.arten[1]] ?? 0);
  const passend = HYBRIDE.filter((h) => anteil(h) >= HYBRID_MINDESTANTEIL - 1e-9);
  return passend.reduce<HybridDef | null>((beste, h) => (beste === null || anteil(h) > anteil(beste) ? h : beste), null);
}

/**
 * Art, wie sie jeder sieht: der Name der Art, eines benannten Hybrids („Kriechwyvern“) oder „Mischling“. Woraus ein
 * Mischling besteht, sagt `artMischung`.
 */
export function artBezeichnung(anteile: Artanteile): string {
  const art = hauptart(anteile);
  if (art) return ARTEN[art].name;
  return hybridVon(anteile)?.name ?? 'Mischling';
}

/** Mischung eines Mischlings oder Hybrids, stärkster Anteil zuerst („Wyvern × Lindwurm“); `null` bei einer Art. */
export function artMischung(anteile: Artanteile): string | null {
  if (hauptart(anteile)) return null;
  return (Object.entries(anteile) as [GrundartId, number | undefined][])
    .filter(([, x]) => (x ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([id]) => GRUNDARTEN[id].name)
    .join(' × ');
}

/** Lebt der Drache noch (im Gestüt oder bei einem Halter)? */
export function lebtInDerLinie(d: Pick<Drache, 'status'>): boolean {
  return istEigen(d) || d.status === 'halter';
}

export function zufallsname(zufall: Zufall): string {
  return zufall.auswahl(NAMEN_VORNE) + zufall.auswahl(NAMEN_HINTEN);
}

const NAME_MUSTER = /^\p{L}[\p{L} '’-]*$/u;

/** Bereinigt einen eingegebenen Rufnamen (Ränder und mehrfache Leerzeichen). */
export function bereinigeRufname(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Prüft Form und Länge eines Rufnamens (gemeinsame Regel für Benennung und Gründerwerkstatt, F2). */
export function pruefeRufname(name: string): string | null {
  const n = bereinigeRufname(name);
  if (n.length < 2) return 'Der Name braucht mindestens 2 Zeichen.';
  if (n.length > 20) return 'Der Name darf höchstens 20 Zeichen haben.';
  if (!NAME_MUSTER.test(n)) return 'Erlaubt sind nur Buchstaben, Leerzeichen, Bindestrich und Apostroph.';
  return null;
}

export function drache(stand: Spielstand, id: string): Drache {
  const d = stand.drachen[id];
  if (!d) throw new Spielfehler('unbekannterDrache', `Drache ${id} ist unbekannt.`);
  return d;
}

/** Eigener Drache im Gestüt (Stall, Kinderstube, Bruthaus oder Sonnenwiese). */
export function istEigen(d: Pick<Drache, 'status'>): boolean {
  return d.status === 'stall' || d.status === 'ruhestand';
}

/** Eigener Drache (Stall, Bruthaus oder Sonnenwiese – nicht verkauft oder verabschiedet). */
export function eigenerDrache(stand: Spielstand, id: string): Drache {
  const d = drache(stand, id);
  if (!istEigen(d)) throw new Spielfehler('nichtImGestuet', `${d.name} gehört nicht mehr zum Gestüt.`);
  return d;
}

/** Drachen im Stall bzw. als Schlüpfling im Bruthaus (ohne Ruheständler). */
export function stallDrachen(stand: Spielstand): Drache[] {
  return Object.values(stand.drachen).filter((d) => d.status === 'stall');
}

/** Ruheständler auf der Sonnenwiese. */
export function ruhestaendler(stand: Spielstand): Drache[] {
  return Object.values(stand.drachen).filter((d) => d.status === 'ruhestand');
}

/** Alle eigenen Drachen: Stall, Bruthaus und Sonnenwiese. */
export function eigeneDrachen(stand: Spielstand): Drache[] {
  return Object.values(stand.drachen).filter(istEigen);
}

/**
 * Ist das der letzte Drache im Stall? Dann lässt er sich nicht abgeben (Verkauf, Vermittlung, Lieferauftrag): Ohne
 * Drachen gäbe es kein Einkommen mehr. Ruheständler zählen nicht, sie starten und brüten nicht.
 */
export function letzterImStall(stand: Spielstand, drachenId: string): boolean {
  return !Object.values(stand.drachen).some((d) => d.id !== drachenId && d.status === 'stall');
}

// ---------------------------------------------------------------- Gebäude und Unterbringung

/** Laufende Nummer einer ID wie „D17“ – für eine von der Sprache unabhängige Sortierung. */
export function idNummer(id: string): number {
  return Number(id.replace(/\D/g, '')) || 0;
}

export function gebaeudeStufe(stand: Spielstand, g: GebaeudeId): number {
  return stand.gebaeude[g] ?? 0;
}

/** Stufe der Trainingsanlage einer Disziplin (0: nicht gebaut; ADR 0022). */
export function anlagenStufe(stand: Spielstand, disziplin: Disziplin): number {
  return gebaeudeStufe(stand, ANLAGE_DER_DISZIPLIN[disziplin]);
}

/** Faktor der Trainingsanlage auf das Training einer Disziplin (1 ohne Anlage). */
export function anlagenTrainingsFaktor(stand: Spielstand, disziplin: Disziplin): number {
  const f = TRAININGSANLAGE.trainingsFaktor;
  return f[Math.min(anlagenStufe(stand, disziplin), f.length - 1)]!;
}

/** Kapazität eines Gebäudes in seiner aktuellen Stufe (Boxen, Nester, Stellplätze, Plätze). */
export function kapazitaet(stand: Spielstand, g: GebaeudeId): number {
  const stufe = gebaeudeStufe(stand, g);
  return stufe > 0 ? (GEBAEUDE[g].stufen[stufe - 1]?.kapazitaet ?? 0) : 0;
}

/** Drachen, die eine Box brauchen: im Stall, kein Schlüpfling (die bleiben im Nest) und nicht in der Kinderstube. */
export function boxDrachen(stand: Spielstand): Drache[] {
  return stallDrachen(stand)
    .filter((d) => !d.kinderstube && lebensphase(d, stand.woche) !== 'schluepfling')
    .sort((a, b) => idNummer(a.id) - idNummer(b.id));
}

/** Plätze der Kinderstube: einer, mit der dritten Stufe des Bruthauses zwei (ADR 0012). */
export function kinderstubenPlaetze(stand: Spielstand): number {
  const stufe = gebaeudeStufe(stand, 'bruthaus');
  return stufe > 0 ? (KINDERSTUBE.plaetzeJeBruthausStufe[Math.min(stufe, KINDERSTUBE.plaetzeJeBruthausStufe.length) - 1] ?? 0) : 0;
}

/** Jungtiere in der Kinderstube (nach Ankunft). */
export function kinderstubenTiere(stand: Spielstand): Drache[] {
  return stallDrachen(stand).filter((d) => d.kinderstube).sort((a, b) => idNummer(a.id) - idNummer(b.id));
}

export function freieKinderstubenPlaetze(stand: Spielstand): number {
  return Math.max(0, kinderstubenPlaetze(stand) - kinderstubenTiere(stand).length);
}

/** Belegte Boxen (einschließlich Notunterbringung über der Kapazität). */
export function belegteBoxen(stand: Spielstand): number {
  return boxDrachen(stand).length;
}

/** Boxen, die für den Wildfang laufender Expeditionen frei gehalten werden (beim Aufbruch verlangt sie eine freie Box). */
export function reservierteBoxen(stand: Spielstand): number {
  return stand.expeditionen.unterwegs.filter((u) => (EXPEDITIONEN[u.expedition as ExpeditionId] as ExpeditionDef | undefined)?.erfolg.wildfang).length;
}

/** Freie Boxen, ohne die für einen Wildfang frei gehaltenen. */
export function freieBoxen(stand: Spielstand): number {
  return Math.max(0, kapazitaet(stand, 'stall') - belegteBoxen(stand) - reservierteBoxen(stand));
}

/** Warum keine Box frei ist: Der Stall ist voll, oder die letzte Box wartet auf den Wildfang einer Expedition. */
export function keineBoxText(stand: Spielstand): string {
  return belegteBoxen(stand) < kapazitaet(stand, 'stall') ? 'Die freie Box wartet auf den Wildfang der Expedition.' : 'Keine freie Box im Stall.';
}

/** Schlüpflinge im Bruthaus (belegen ihr Nest, bis sie zum Jungdrachen werden). */
export function schluepflinge(stand: Spielstand): Drache[] {
  return stallDrachen(stand)
    .filter((d) => lebensphase(d, stand.woche) === 'schluepfling')
    .sort((a, b) => idNummer(a.id) - idNummer(b.id));
}

/** Belegte Nester: Eier in Brut und Schlüpflinge. */
export function belegteNester(stand: Spielstand): number {
  return Object.values(stand.eier).filter((e) => e.zustand === 'nest').length + schluepflinge(stand).length;
}

export function freieNester(stand: Spielstand): number {
  return Math.max(0, kapazitaet(stand, 'bruthaus') - belegteNester(stand));
}

export function freieWiesenplaetze(stand: Spielstand): number {
  return Math.max(0, kapazitaet(stand, 'sonnenwiese') - ruhestaendler(stand).length);
}

export type NestBelegung = { readonly art: 'ei'; readonly id: string } | { readonly art: 'schluepfling'; readonly id: string };

/**
 * Wer wo wohnt – für Raumansichten (Stall, Bruthaus, Sonnenwiese). Reihenfolge nach Ankunft (ID),
 * damit Boxen und Nester stabil bleiben, solange niemand auszieht. Wer keine Box hat, ist in der
 * Notunterbringung (kostet Gebühr, drückt die Stimmung).
 */
export interface Unterbringung {
  /** Je Box die Drachen-ID oder `null` (Länge = Kapazität des Stalls). */
  readonly boxen: readonly (string | null)[];
  readonly notunterbringung: readonly string[];
  /** Je Nest ein Ei in Brut oder ein Schlüpfling (Länge = Kapazität des Bruthauses). */
  readonly nester: readonly (NestBelegung | null)[];
  /** Schlüpflinge oder Brut-Eier ohne Nest (nur möglich, wenn von außen eingefügt). */
  readonly ohneNest: readonly NestBelegung[];
  /** Ungebrütete Eier (Eierkiste im Bruthaus; nach zwei Wochen gehen sie an einen Halter). */
  readonly gelagerteEier: readonly string[];
  /** Je Platz der Kinderstube die Drachen-ID oder `null` (Jungtiere vom Verlassen des Nests bis zur Entscheidung). */
  readonly kinderstube: readonly (string | null)[];
  /** Je Platz auf der Sonnenwiese die Drachen-ID oder `null`. */
  readonly sonnenwiese: readonly (string | null)[];
}

export function unterbringung(stand: Spielstand): Unterbringung {
  const mitPlaetzen = <T>(liste: readonly T[], n: number): (T | null)[] => Array.from({ length: n }, (_, i) => liste[i] ?? null);
  const box = boxDrachen(stand).map((d) => d.id);
  const nestEier = Object.values(stand.eier).filter((e) => e.zustand === 'nest').sort((a, b) => idNummer(a.id) - idNummer(b.id));
  const nest: NestBelegung[] = [
    ...schluepflinge(stand).map((d) => ({ art: 'schluepfling' as const, id: d.id })),
    ...nestEier.map((e) => ({ art: 'ei' as const, id: e.id })),
  ].sort((a, b) => idNummer(a.id) - idNummer(b.id));
  const stall = kapazitaet(stand, 'stall');
  const nester = kapazitaet(stand, 'bruthaus');
  const wiese = ruhestaendler(stand).map((d) => d.id).sort((a, b) => idNummer(a) - idNummer(b));
  return {
    boxen: mitPlaetzen(box, stall),
    notunterbringung: box.slice(stall),
    nester: mitPlaetzen(nest, nester),
    ohneNest: nest.slice(nester),
    gelagerteEier: Object.values(stand.eier).filter((e) => e.zustand === 'gelagert').sort((a, b) => idNummer(a.id) - idNummer(b.id)).map((e) => e.id),
    kinderstube: mitPlaetzen(kinderstubenTiere(stand).map((d) => d.id), Math.max(kinderstubenPlaetze(stand), kinderstubenTiere(stand).length)),
    sonnenwiese: mitPlaetzen(wiese, kapazitaet(stand, 'sonnenwiese')),
  };
}

/** Wo eigene Drachen leben, in der Reihenfolge, in der man sie durchgeht (Menü, Blättern): erst der Stall, zuletzt die Wiese. */
const WOHNORTE = ['box', 'notunterbringung', 'kinderstube', 'bruthaus', 'sonnenwiese'] as const;
export type Wohnort = (typeof WOHNORTE)[number];

/** Wohnort eines eigenen Drachen, auch wenn er gerade unterwegs ist. */
export function wohnortVon(d: Pick<Drache, 'id' | 'status' | 'kinderstube'>, phase: Lebensphase, u: Pick<Unterbringung, 'notunterbringung'>): Wohnort {
  if (d.status === 'ruhestand') return 'sonnenwiese';
  if (phase === 'schluepfling') return 'bruthaus';
  if (d.kinderstube) return 'kinderstube';
  return u.notunterbringung.includes(d.id) ? 'notunterbringung' : 'box';
}

/** Alle eigenen Drachen nach Wohnort, darin in der Reihenfolge der Plätze (Boxen von links); leere Wohnorte fehlen. */
export function drachenNachWohnort(stand: Spielstand): { readonly ort: Wohnort; readonly drachen: readonly Drache[] }[] {
  const u = unterbringung(stand);
  const alle = eigeneDrachen(stand).sort((a, b) => idNummer(a.id) - idNummer(b.id))
    .map((d) => ({ d, ort: wohnortVon(d, lebensphase(d, stand.woche), u) }));
  return WOHNORTE.map((ort) => ({ ort, drachen: alle.filter((x) => x.ort === ort).map((x) => x.d) })).filter((w) => w.drachen.length > 0);
}

/**
 * Der Drache vor und der nach `drachenId` in der Reihenfolge von `drachenNachWohnort`, am Ende umlaufend. `null`, wenn er
 * nicht zum Gestüt gehört oder der einzige ist.
 */
export function nachbardrachen(stand: Spielstand, drachenId: string): { readonly voriger: Drache; readonly naechster: Drache } | null {
  const reihe = drachenNachWohnort(stand).flatMap((w) => w.drachen);
  const i = reihe.findIndex((d) => d.id === drachenId);
  if (i < 0 || reihe.length < 2) return null;
  return { voriger: reihe.at(i - 1)!, naechster: reihe[(i + 1) % reihe.length]! };
}

/**
 * Geräte, die gerade ins Ei schauen (ADR 0012): Mit der Schierlampe zeigt jedes vorhandene Gerät, das Gene oder
 * Anlagen liest, seinen Bereich schon im Ei (nicht der Messstand). Ohne Schierlampe keines.
 */
export function geraeteAmEi(stand: Spielstand): GeraetId[] {
  if (!stand.geraete.includes('schierlampe')) return [];
  return stand.geraete.filter((g) => g !== 'schierlampe' && GERAETE[g]?.amEi);
}

export function planVon(stand: Spielstand, d: Drache, phase: Lebensphase): Plan {
  const id = d.planId ?? stand.standardPlaene[phase];
  const plan = stand.plaene[id];
  if (!plan) throw new Spielfehler('unbekannterPlan', `Plan ${id} ist unbekannt.`);
  return plan;
}

export function neueId(stand: Spielstand, praefix: string): { id: string; stand: Spielstand } {
  return { id: `${praefix}${stand.naechsteNummer}`, stand: { ...stand, naechsteNummer: stand.naechsteNummer + 1 } };
}

export function mitDrache(stand: Spielstand, d: Drache): Spielstand {
  return { ...stand, drachen: { ...stand.drachen, [d.id]: d } };
}

/** Entwicklung, die ein Tier allein durch Wachstum in diesem Alter erreicht. */
export function reifeZiel(alter: number): number {
  const t = Math.min(1, Math.max(0, alter) / AUFZUCHT.reifeWochen);
  return AUFZUCHT.entwicklungBeimSchlupf + (AUFZUCHT.reifeOhneTraining - AUFZUCHT.entwicklungBeimSchlupf) * t;
}

export function gleicheEntwicklung(wert: number): Record<Leistungsattribut, number> {
  return Object.fromEntries(LEISTUNGSATTRIBUTE.map((a) => [a, wert])) as Record<Leistungsattribut, number>;
}

// ---------------------------------------------------------------- Zuwendung: Ziel fällt weg

/**
 * Fällt ein Drache weg (verkauft, vermittelt, Expedition, Abschied), endet ein Vorhaben, das ihm galt. Das Spiel merkt
 * sich einen Hinweis (`stand.zuwendung.entfallen`), und der Spieler kann für den Rest der Jahreszeit neu wählen. Auch ein
 * laufender Ausflug mit diesem Drachen entfällt (der besondere Tag bleibt verbraucht).
 */
export function gibZuwendungFrei(stand: Spielstand, drachenId: string, grund: string): Spielstand {
  const z = stand.zuwendung;
  const v = z.vorhaben;
  // `?.` deckt auch Stände von vor ADR 0062 ab, denen das Feld fehlt
  const endet = v?.ziel === drachenId;
  const ausflug = z.ausflug?.drachenId === drachenId ? null : z.ausflug;
  if (!endet && ausflug === z.ausflug) return stand;
  return {
    ...stand,
    zuwendung: {
      ...z, ausflug,
      ...(endet ? { vorhaben: null, entfallen: { id: v.id, ziel: drachenId, grund, woche: stand.woche } } : {}),
    },
  };
}

// ---------------------------------------------------------------- Texte und Zeitraum

/** „A“, „A und B“, „A, B und C“. */
export function aufzaehlung(namen: readonly string[]): string {
  return namen.length <= 1 ? (namen[0] ?? '') : `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`;
}

/**
 * Füllt die Platzhalter eines Spieltexts: `{name}` (Rufname, bei unbenannten Schlüpflingen der Platzhaltername), `{er}`/`{Er}` (er/sie), `{ihn}` (ihn/sie), `{ihm}`
 * (ihm/ihr) nach dem Geschlecht des Drachen, dazu beliebige weitere aus `extra` (z. B. `{festtag}`). Was hinter einem `|`
 * steht (`{name|deinem Drachen}`), sagt nur die Aufnahme (`sprechfassung`).
 */
export function fuelleText(
  text: string, d: (Pick<Drache, 'rufname' | 'geschlecht'> & Partial<Pick<Drache, 'name' | 'benannt'>>) | null, extra: Readonly<Record<string, string>> = {},
): string {
  const w = d?.geschlecht === 'weiblich';
  const werte: Record<string, string> = {
    // Unbenannte Schlüpflinge heißen mit vollem Platzhalternamen („Schlüpfling AS-17“).
    ...(d ? { name: d.benannt === false && d.name ? d.name : d.rufname, er: w ? 'sie' : 'er', Er: w ? 'Sie' : 'Er', ihn: w ? 'sie' : 'ihn', ihm: w ? 'ihr' : 'ihm' } : {}),
    ...extra,
  };
  return text.replace(/\{(\w+)(?:\|[^}]*)?\}/g, (ganz, k: string) => werte[k] ?? ganz);
}

/** Halter zu einer ID. */
export function halterDef(id: string): HalterDef {
  const h = HALTER.find((x) => x.id === id);
  if (!h) throw new Spielfehler('unbekannterHalter', `Halter ${id} gibt es nicht.`);
  return h;
}

/** Merkt ein Ereignis aus einer Aktion des Spielers (z. B. einem besonderen Tag) für den Brief über den Zeitraum. */
export function mitZeitraumEreignis(stand: Spielstand, e: Ereignis): Spielstand {
  const z = stand.zeit.zeitraum;
  return { ...stand, zeit: { ...stand.zeit, zeitraum: { ...z, ereignisse: [...z.ereignisse, { ...e, woche: stand.woche }] } } };
}
