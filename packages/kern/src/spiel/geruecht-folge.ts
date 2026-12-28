/**
 * Wohin ein Gerücht führt (Spieltest 10, Nr. 18): wozu es gehört (Schatzsuche, Expedition, Abenteuer), welche Szene
 * seiner Kette als nächste dran ist und warum man ihm gerade nicht nachgehen kann. Eigenes Modul über Daten und
 * Voraussetzungen, damit Ausflug, Expedition, Abenteuerbuch und „Gerücht nachgehen“ dieselbe Antwort geben, ohne
 * einander zu kennen.
 *
 * - **Meldung beim Hören** (`neuesGeruechtZeile`): Kam ein Gerücht neu dazu, sagt die Zeile, ob man ihm nachgehen
 *   kann, sonst warum nicht (Hinweis für die Karte, Expedition, fehlende Ausrüstung, Kette noch nicht so weit).
 * - **Freie Szenen** (ohne Vorrang) erzählen ein Gerücht nur, solange es neu ist (`erzaehltBekanntesGeruecht`); danach
 *   zieht der Ausflug sie nicht mehr.
 */
import { ABENTEUER_TEXTE, type GeruechtId } from './daten/abenteuer.ts';
import type { AusflugSzeneDef } from './daten/ausfluege.ts';
import { ABENTEUER_IDS, type AbenteuerId, type HinweisFassung, WARTET_AUF, abenteuerDef } from './daten/abenteuerketten.ts';
import { EXPEDITIONEN, EXPEDITION_IDS, type ExpeditionId } from './daten/expeditionen.ts';
import { type KettenInfo, SCHATZSUCHEN, SCHATZSUCHE_IDS, type SchatzsucheDef, type SchatzsucheId, SZENEN_KETTEN } from './daten/schatzsuchen.ts';
import { type Lage, alleErfuellt, offeneSzenenDerKette, szeneFehlt } from './voraussetzungen.ts';
import type { Ausflugsstand } from './typen.ts';

/** Wozu ein Gerücht gehört: zu einer Schatzsuche, einer Expedition oder einem Abenteuer. */
export type GeruechtBezug =
  | { readonly art: 'schatzsuche'; readonly id: SchatzsucheId }
  | { readonly art: 'expedition'; readonly id: ExpeditionId }
  | { readonly art: 'abenteuer'; readonly id: AbenteuerId };

/** Zu welcher Schatzsuche ein Gerücht gehört (Ankündigung oder Hinweis der Karte). */
export const SCHATZSUCHE_DES_GERUECHTS: ReadonlyMap<GeruechtId, SchatzsucheId> = new Map(SCHATZSUCHE_IDS.flatMap((id) => {
  const def: SchatzsucheDef = SCHATZSUCHEN[id];
  const hinweise = def.karte.hinweise.flatMap((h) => (h.quelle.art === 'geruecht' ? [h.quelle.geruecht] : []));
  return [def.geruecht, ...hinweise].map((g) => [g, id] as const);
}));

/**
 * Wozu ein Gerücht gehört, abgeleitet aus den Tabellen, die es nennen (eine Wahrheit: Die Schatzsuche, die Expedition
 * oder das Abenteuer trägt ihr Gerücht, nicht umgekehrt). Ein Test verlangt genau einen Bezug je Gerücht.
 */
export function geruechtBezuege(g: GeruechtId): GeruechtBezug[] {
  return [
    ...SCHATZSUCHE_IDS.filter((id) => SCHATZSUCHE_DES_GERUECHTS.get(g) === id).map((id): GeruechtBezug => ({ art: 'schatzsuche', id })),
    ...EXPEDITION_IDS.filter((id) => EXPEDITIONEN[id].bekannt.some((v) => v.art === 'geruecht' && v.geruecht === g))
      .map((id): GeruechtBezug => ({ art: 'expedition', id })),
    ...ABENTEUER_IDS.filter((id) => abenteuerDef(id).geruecht === g).map((id): GeruechtBezug => ({ art: 'abenteuer', id })),
  ];
}

/** Je ankündigendem Gerücht seine Kette (eine Wahrheit aus `SZENEN_KETTEN`). */
export const KETTE_DES_GERUECHTS: ReadonlyMap<GeruechtId, KettenInfo> = new Map(SZENEN_KETTEN.map((k) => [k.geruecht, k]));

/**
 * Wo die Kette eines Gerüchts weitergeht: die offenen Szenen (eine, bei einer ungeordneten Gruppe mehrere, C1), sonst
 * der Grund, warum es dort nichts gibt (unbekannt, Hinweis für die Karte, Expedition, schon zu Ende oder noch nicht so
 * weit).
 */
export function offeneSzenenDesGeruechts(a: Ausflugsstand, g: GeruechtId): readonly AusflugSzeneDef[] | string {
  const kette = KETTE_DES_GERUECHTS.get(g);
  if (!kette) {
    const bezug = geruechtBezuege(g)[0];
    if (!bezug) return ABENTEUER_TEXTE.geruechtUnbekannt;
    switch (bezug.art) {
      case 'schatzsuche': return ABENTEUER_TEXTE.geruechtHinweis;
      case 'expedition': return ABENTEUER_TEXTE.geruechtExpedition;
      // Ein Abenteuer hat nur sein ankündigendes Gerücht, und das steht in der Tabelle der Ketten.
      case 'abenteuer': return ABENTEUER_TEXTE.geruechtUnbekannt;
      default: return bezug satisfies never;
    }
  }
  if (!a.geruechte.includes(g)) return ABENTEUER_TEXTE.geruechtUnbekannt;
  if (kette.szenen.every((x) => a.erlebt[x.id]?.abgeschlossen !== undefined)) return ABENTEUER_TEXTE.geruechtErledigt;
  const offen = offeneSzenenDerKette(kette.szenen, a);
  return offen.length > 0 ? offen : wartetText(kette.szenen, a);
}

/**
 * Worauf eine Kette ohne offene Szene wartet: der Hinweis zur Station eines anderen Abenteuers (`WARTET_AUF`), die
 * ihrer nächsten Szene fehlt, in der Fassung für das, was das Gestüt schon weiß.
 */
export function wartetText(szenen: readonly AusflugSzeneDef[], a: Ausflugsstand): string {
  const hinweise: Readonly<Record<string, readonly HinweisFassung[] | undefined>> = WARTET_AUF;
  const naechste = szenen.find((x) => a.erlebt[x.id]?.abgeschlossen === undefined);
  for (const v of naechste?.voraussetzungen ?? []) {
    if (v.art !== 'abgeschlossen' || a.erlebt[v.szene]?.abgeschlossen !== undefined) continue;
    const hinweis = hinweise[v.szene]?.find((f) => alleErfuellt(f.wenn, a));
    if (hinweis) return hinweis.text;
  }
  return ABENTEUER_TEXTE.geruechtNochNicht;
}

/**
 * Warum das Gestüt einem Gerücht gerade nicht nachgehen kann, unabhängig von Drache und Tag (die prüft
 * `pruefeGeruechtNachgehen` dazu); `null`, wenn eine offene Szene seiner Kette möglich ist, sonst der Grund der ersten.
 */
export function geruechtSperre(a: Ausflugsstand, lage: Lage, g: GeruechtId): string | null {
  const offen = offeneSzenenDesGeruechts(a, g);
  if (typeof offen === 'string') return offen;
  const gruende = offen.map((x) => szeneFehlt(x, a, lage));
  return gruende.includes(null) ? null : gruende[0] ?? null;
}

/** Zeile für die Wirkungen, wenn ein Gerücht neu dazukommt: nachgehen möglich, sonst der Grund (im Stand danach). */
export function neuesGeruechtZeile(a: Ausflugsstand, lage: Lage, g: GeruechtId): string {
  const grund = geruechtSperre(a, lage, g);
  return grund ? `${ABENTEUER_TEXTE.neuesGeruecht}. ${grund}` : ABENTEUER_TEXTE.neuesGeruechtSpur;
}

/**
 * Erzählt die Szene oder eine ihrer Wahlen ein Gerücht, das das Gestüt schon kennt?
 */
export function erzaehltBekanntesGeruecht(def: AusflugSzeneDef, a: Ausflugsstand): boolean {
  if (def.erzaehlt !== undefined && a.geruechte.includes(def.erzaehlt)) return true;
  return def.wahl.some((w) => [w.ergebnis.geruecht, w.misslungen?.geruecht].some((g) => g !== undefined && a.geruechte.includes(g)));
}

/** Kündigt die Szene eine Kette an, die das Gestüt schon abgeschlossen hat? */
function kuendigtAbgeschlossenesAn(def: AusflugSzeneDef, a: Ausflugsstand): boolean {
  return def.wahl.some((w) => {
    const kette = w.ergebnis.geruecht && KETTE_DES_GERUECHTS.get(w.ergebnis.geruecht);
    return kette ? kette.szenen.every((x) => a.erlebt[x.id]?.abgeschlossen !== undefined) : false;
  });
}

/**
 * Wird eine freie Szene am Ziel wegen bereits bekannter Gerüchte zurückgestellt (R4)? Erst wenn sie selbst schon
 * mindestens einmal erlebt wurde (`a.erlebt[def.id] !== undefined`), damit unerlebte Zweitszenen (und ihre Hortstücke)
 * erreichbar bleiben. Ist die angekündigte Kette dagegen abgeschlossen, kommt die Szene nicht mehr, auch nicht zum
 * ersten Mal (ADR 0065): Sie zeigte sonst eine Glocke, die längst im Gestüt steht. Eine Wahrheit für `waehleSzene` und
 * `mehrZuEntdecken`.
 */
export function freieSzeneZurueckgestellt(def: AusflugSzeneDef, a: Ausflugsstand): boolean {
  return !def.vorrang && ((a.erlebt[def.id] !== undefined && erzaehltBekanntesGeruecht(def, a)) || kuendigtAbgeschlossenesAn(def, a));
}
