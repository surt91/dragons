/**
 * Voraussetzungen von Ausflugsszenen und Wahlen (design/systeme/abenteuer.md), ausgewertet gegen `stand.ausfluege`.
 * Eigenes Modul, damit Ausflug, Proben und Abenteuerbuch sie gleich lesen, ohne einander zu kennen.
 */
import { ABENTEUER_TEXTE, GEGENSTAENDE, type GegenstandId } from './daten/abenteuer.ts';
import type { AusflugSzeneDef, AusflugVoraussetzung, AusflugWahlDef, AusflugszielId, SzenenTextFassung } from './daten/ausfluege.ts';
import { AUSFLUG_SZENEN } from './daten/schatzsuchen.ts';
import { BESONDERE_FUNDSTUECKE, type FundstueckDef, type FundstueckId } from './daten/trophaeenzimmer.ts';
import { geloesteBannstuecke } from './fundstuecke.ts';
import { JAHRESZEIT_NAMEN, kalender, lebensphase } from './grundlagen.ts';
import type { Ausflugsstand, Drache, Lebensphase, Spielstand } from './typen.ts';

/** Ordnung der Lebensphasen für `mindestPhase`-Prüfungen (R5). */
const PHASEN_RANG = {
  schluepfling: 0,
  jungdrache: 1,
  halbstarker: 2,
  adult: 3,
  alt: 4,
} as const satisfies Readonly<Record<Lebensphase, number>>;

/** Sperrgrund je erforderlicher Mindest-Lebensphase (R5). */
const MINDEST_PHASE_TEXT = {
  schluepfling: 'Erst ab Schlüpfling.',
  jungdrache: 'Erst ab Jungdrache.',
  halbstarker: 'Erst ab Halbstarker – noch zu schwer für einen Jungdrachen.',
  adult: 'Erst für ausgewachsene Drachen.',
  alt: 'Erst für alte Drachen.',
} as const satisfies Readonly<Record<Lebensphase, string>>;

/**
 * Was außer dem Stand der Ausflüge in Voraussetzungen zählt: die Woche (Jahreszeit, E1), die Zahl der an der
 * Werkbank gelösten Bannstücke (C12), welche Bannstücke einzeln gelöst sind (R3) und optional die Lebensphase des
 * gewählten Drachen (R5). Ohne Lage (bzw. ohne `drachenPhase`) gelten diese Bedingungen als erfüllt (Abfragen, die nur
 * die Kette oder das ganze Gestüt betrachten).
 */
export interface Lage {
  readonly woche: number;
  readonly bannstueckeGeloest: number;
  readonly geloesteBannstuecke?: ReadonlySet<FundstueckId>;
  readonly drachenPhase?: Lebensphase;
}

/** Die Lage eines Spielstands, optional für einen bestimmten Drachen (`mindestPhase`). */
export function lageVon(stand: Spielstand, drache?: Drache): Lage {
  const geloeste = new Set<FundstueckId>();
  for (const id of Object.keys(BESONDERE_FUNDSTUECKE) as FundstueckId[]) {
    const def: FundstueckDef = BESONDERE_FUNDSTUECKE[id];
    const rezept = def.bannstueck?.loesungRezept;
    if (rezept && stand.werkbank.gefertigt[rezept] !== undefined) geloeste.add(id);
  }
  return {
    woche: stand.woche,
    bannstueckeGeloest: geloesteBannstuecke(stand),
    geloesteBannstuecke: geloeste,
    ...(drache ? { drachenPhase: lebensphase(drache, stand.woche) } : {}),
  };
}

/** War das Gestüt schon in einer früheren Jahreszeit als der jetzigen an diesem Ziel? */
function gegendBekannt(ziel: AusflugszielId, a: Ausflugsstand, woche: number): boolean {
  const jetzt = kalender(woche);
  return AUSFLUG_SZENEN.some((x) => {
    const e = x.ziel === ziel ? a.erlebt[x.id] : undefined;
    if (!e) return false;
    const damals = kalender(e.ersteWoche);
    return damals.jahr !== jetzt.jahr || damals.jahreszeit !== jetzt.jahreszeit;
  });
}

/** Ist eine Voraussetzung im Stand der Ausflüge (und optional der Lage für Jahreszeit und Bannstücke) erfüllt? */
export function voraussetzungErfuellt(v: AusflugVoraussetzung, a: Ausflugsstand, lage?: Lage): boolean {
  switch (v.art) {
    case 'erlebt': return a.erlebt[v.szene] !== undefined;
    case 'abgeschlossen': return a.erlebt[v.szene]?.abgeschlossen !== undefined;
    case 'geruecht': return a.geruechte.includes(v.geruecht);
    case 'gegenstand': return a.gegenstaende.includes(v.gegenstand);
    case 'jahreszeit': return lage === undefined ? true : kalender(lage.woche).jahreszeit === v.jahreszeit;
    case 'bannstuecke': return lage === undefined ? true : lage.bannstueckeGeloest >= v.mindestens;
    case 'bannstueckGeloest': return lage === undefined ? true : (lage.geloesteBannstuecke?.has(v.fundstueck) ?? false);
    case 'mindestPhase': return lage?.drachenPhase === undefined ? true : PHASEN_RANG[lage.drachenPhase] >= PHASEN_RANG[v.phase];
    case 'gegendBekannt': return lage === undefined ? true : gegendBekannt(v.ziel, a, lage.woche);
    // Ohne Lage gilt jede Zeit als möglich, auch „nicht im Winter“
    case 'nicht': return lage === undefined && v.voraussetzung.art === 'jahreszeit' ? true : !voraussetzungErfuellt(v.voraussetzung, a, lage);
    default: {
      const unbekannt: never = v;
      throw new Error(`Unbekannte Voraussetzung ${JSON.stringify(unbekannt)}`);
    }
  }
}

/**
 * Was eine Art von Voraussetzung für Buch und Anzeige ist: Teil der Kette (wird erzählt, nicht verraten), Ausrüstung
 * (wird als „fehlt“ genannt), Jahreszeit (E1: „Erst im Winter.“) oder Lage der Geschichte (C12/R3: gelöste Bannstücke,
 * Umkehrungen; wählt Text und Wahlen oder nennt ein noch zu lösendes Bannstück). Eine neue Art meldet sich hier mit einem Typfehler.
 */
export const VORAUSSETZUNG_ROLLE = {
  erlebt: 'kette',
  abgeschlossen: 'kette',
  geruecht: 'kette',
  gegenstand: 'ausruestung',
  jahreszeit: 'zeit',
  bannstuecke: 'lage',
  bannstueckGeloest: 'lage',
  mindestPhase: 'drache',
  gegendBekannt: 'lage',
  nicht: 'lage',
} as const satisfies Readonly<Record<AusflugVoraussetzung['art'], 'kette' | 'ausruestung' | 'zeit' | 'lage' | 'drache'>>;

/** Fehlende Ausrüstung einer Liste von Voraussetzungen als Gegenstands-IDs (`GEGENSTAENDE`). */
export function fehlendeGegenstandIds(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): GegenstandId[] {
  return (liste ?? []).flatMap((v) => {
    if (VORAUSSETZUNG_ROLLE[v.art] !== 'ausruestung' || voraussetzungErfuellt(v, a)) return [];
    switch (v.art) {
      case 'gegenstand': return [v.gegenstand];
      case 'erlebt': case 'abgeschlossen': case 'geruecht': case 'jahreszeit': case 'bannstuecke': case 'bannstueckGeloest': case 'mindestPhase': case 'gegendBekannt': case 'nicht': return [];
      default: return v satisfies never;
    }
  });
}

/** Fehlende Ausrüstung einer Liste von Voraussetzungen, in Worten („Laterne“). */
export function fehlendeGegenstaende(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): string[] {
  return fehlendeGegenstandIds(liste, a).map((id) => GEGENSTAENDE[id].name);
}

/** Erfüllt, was zur Kette gehört (ohne Ausrüstung und Jahreszeit)? */
export function ketteErfuellt(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand): boolean {
  return (liste ?? []).every((v) => VORAUSSETZUNG_ROLLE[v.art] !== 'kette' || voraussetzungErfuellt(v, a));
}

/** Sind alle erfüllt (fehlt die Liste: ja)? */
export function alleErfuellt(liste: readonly AusflugVoraussetzung[] | undefined, a: Ausflugsstand, lage?: Lage): boolean {
  return (liste ?? []).every((v) => voraussetzungErfuellt(v, a, lage));
}

/**
 * Erscheint die Wahl (unabhängig vom Drachen, den `wahlOffen` prüft)? Ja, wenn alles außer der Ausrüstung erfüllt ist:
 * Fehlende Ausrüstung sperrt eine Wahl sichtbar, alles andere (Kette, Jahreszeit, Lage der Geschichte) blendet sie aus.
 */
export function wahlErscheint(w: AusflugWahlDef, a: Ausflugsstand, lage?: Lage): boolean {
  return (w.voraussetzungen ?? []).every((v) => VORAUSSETZUNG_ROLLE[v.art] === 'ausruestung' || voraussetzungErfuellt(v, a, lage));
}

/** Die Fassung der Szene in dieser Lage: die erste passende aus `textJe`, sonst `null` (es gilt die Grundfassung). */
function szenenFassung(def: AusflugSzeneDef, a: Ausflugsstand, lage?: Lage): SzenenTextFassung | null {
  return def.textJe?.find((f) => alleErfuellt(f.wenn, a, lage)) ?? null;
}

/** Der Szenentext in dieser Lage: die erste passende Fassung (`textJe`), sonst `text`. */
export function szenenText(def: AusflugSzeneDef, a: Ausflugsstand, lage?: Lage): string {
  return szenenFassung(def, a, lage)?.text ?? def.text;
}

/** Schlüssel des Szenenbilds in dieser Lage: das Bild der passenden Fassung (`SzenenTextFassung.bild`), sonst die Szene. */
export function szenenBild(def: AusflugSzeneDef, a: Ausflugsstand, lage?: Lage): string {
  return szenenFassung(def, a, lage)?.bild ?? def.bild ?? def.id;
}

/**
 * Warum die Szene gerade nicht vorkommen kann, oder `null`, wenn sie möglich ist (eine Wahrheit mit `szeneMoeglich`).
 * Nennt fehlende Ausrüstung oder Jahreszeit (E1) der Szene und – nur wenn keine freie Wahl möglich ist – die der freien
 * Wahl mit den wenigsten fehlenden Gegenständen.
 */
export function szeneFehlt(def: AusflugSzeneDef, a: Ausflugsstand, lage?: Lage): string | null {
  if (a.erlebt[def.id]?.abgeschlossen !== undefined) return ABENTEUER_TEXTE.geruechtErledigt;
  const szeneOk = alleErfuellt(def.voraussetzungen, a, lage);
  const frei = def.wahl.filter((w) => w.oeffnetDurch === undefined && !w.brauchtFlug && wahlErscheint(w, a, lage));
  const wahlOk = frei.some((w) => alleErfuellt(w.voraussetzungen, a, lage));
  if (szeneOk && wahlOk) return null;
  if (lage !== undefined) {
    const fehlPhase = (def.voraussetzungen ?? []).find(
      (v): v is Extract<AusflugVoraussetzung, { art: 'mindestPhase' }> => v.art === 'mindestPhase' && !voraussetzungErfuellt(v, a, lage),
    );
    if (fehlPhase) return MINDEST_PHASE_TEXT[fehlPhase.phase];
    const fehlZeit = (def.voraussetzungen ?? []).find(
      (v): v is Extract<AusflugVoraussetzung, { art: 'jahreszeit' }> => v.art === 'jahreszeit' && !voraussetzungErfuellt(v, a, lage),
    );
    if (fehlZeit) return `Erst im ${JAHRESZEIT_NAMEN[fehlZeit.jahreszeit]}.`;
    const falscheZeit = (def.voraussetzungen ?? []).find(
      (v): v is Extract<AusflugVoraussetzung, { art: 'nicht' }> => v.art === 'nicht' && v.voraussetzung.art === 'jahreszeit' && !voraussetzungErfuellt(v, a, lage),
    );
    if (falscheZeit?.voraussetzung.art === 'jahreszeit') return `Nicht im ${JAHRESZEIT_NAMEN[falscheZeit.voraussetzung.jahreszeit]}.`;
    const fehlBann = (def.voraussetzungen ?? []).find(
      (v): v is Extract<AusflugVoraussetzung, { art: 'bannstueckGeloest' }> => v.art === 'bannstueckGeloest' && !voraussetzungErfuellt(v, a, lage),
    );
    if (fehlBann) return `Erst an der Werkbank lösen: ${BESONDERE_FUNDSTUECKE[fehlBann.fundstueck].name}.`;
  }
  const wahlFehlt = wahlOk
    ? []
    : frei
      .filter((w) => ketteErfuellt(w.voraussetzungen, a))
      .map((w) => fehlendeGegenstaende(w.voraussetzungen, a))
      .sort((x, y) => x.length - y.length)[0] ?? [];
  const fehlt = [...new Set([...fehlendeGegenstaende(def.voraussetzungen, a), ...wahlFehlt])];
  return fehltText(fehlt);
}

/**
 * Kann die Szene vorkommen? Voraussetzungen erfüllt, nicht abgeschlossen, mindestens eine Wahl möglich, die jedem
 * Drachen offen steht (eine vom Drachen geöffnete Wahl zählt nicht, ADR 0032: sonst säße ein anderer Drache fest).
 */
export function szeneMoeglich(def: AusflugSzeneDef, a: Ausflugsstand, lage?: Lage): boolean {
  return szeneFehlt(def, a, lage) === null;
}

/**
 * Die offenen Szenen einer Kette (Schritte einer Schatzsuche, Stationen eines Abenteuers): alle, die nicht abgeschlossen
 * sind und die die Kette schon erlaubt (Gerücht gehört bzw. was davor kommt abgeschlossen). Bei einer geordneten Kette
 * ist das höchstens eine, bei einer ungeordneten Gruppe (C1) alle offenen der Gruppe; in der Reihenfolge der Kette.
 */
export function offeneSzenenDerKette(szenen: readonly AusflugSzeneDef[], a: Ausflugsstand): AusflugSzeneDef[] {
  return szenen.filter((x) => a.erlebt[x.id]?.abgeschlossen === undefined && ketteErfuellt(x.voraussetzungen, a));
}

/** Sperrgrund aus fehlender Ausrüstung („Dafür fehlt euch: Laterne.“), ohne Namen allgemein. */
export function fehltText(fehlt: readonly string[]): string {
  return fehlt.length > 0 ? `${ABENTEUER_TEXTE.fehltEuch} ${fehlt.join(', ')}.` : ABENTEUER_TEXTE.fehltEuchEtwas;
}
