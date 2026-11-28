/**
 * Werkbank mit Esse im Labor (design/systeme/abenteuer.md, „Werkbank“; ADR 0025). Ablauf für die App:
 *   1. `werkbank(stand)` – gebaut?, die sichtbaren Rezepte mit Zutaten (vorhanden oder nicht, woher), was in Arbeit
 *      und was gefertigt ist, je Rezept die Drachen, die die Esse heizen können
 *   2. `fertige(stand, rezeptId, drachenId?)` – mit dem Drachen an der Esse, falls das Rezept sie braucht
 *
 * - Gebaut wird die Werkbank wie ein Gebäude (`GEBAEUDE.werkbank`, ab der Werkstatt im Labor).
 * - Ein Rezept ist sichtbar, sobald sein Ausgangsgegenstand da ist, und bleibt als „gefertigt“ stehen. Die Zutaten
 *   werden umgearbeitet und verschwinden aus der Ausrüstung; das Gold zahlt das Gestüt beim Beginnen.
 * - Braucht ein Rezept Zeit (`wochen: 1`) oder reicht der Odem des Drachen an der Esse nicht für sofort
 *   (`esse.odemKraftAb`, vorläufig), liegt es bis zum nächsten Wochenwechsel in Arbeit
 *   (`werkbankImWochenwechsel`); solange geht an der Werkbank nichts anderes.
 * - Ergebnis ist ein Gegenstand des Gestüts oder ein Andenken im Hort (Lebensbuch) des Drachen an der Esse, nie ein
 *   Leistungsbonus.
 */
import { GEGENSTAENDE, type GegenstandId } from './daten/abenteuer.ts';
import { BESONDERE_FUNDSTUECKE, type FundstueckDef } from './daten/trophaeenzimmer.ts';
import { REZEPTE, REZEPT_IDS, type RezeptDef, type RezeptErgebnis, type RezeptId, WERKBANK_TEXTE } from './daten/werkbank.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { auspraegung, eigeneDrachen, fuelleText, gebaeudeStufe, istEigen, mitDrache, mitZeitraumEreignis } from './grundlagen.ts';
import { preisNachGrad, stellwerte } from './stellwerte.ts';
import { abwesenheitsGrund } from './unterwegs.ts';
import { type Ereignis, type Spielstand, Spielfehler, type WerkbankStand } from './typen.ts';

/** Bedeutung des fehlenden Felds `Spielstand.werkbank`: nichts gefertigt, nichts in Arbeit. */
export const LEERE_WERKBANK: WerkbankStand = { gefertigt: {} };

export function werkbankVon(stand: Spielstand): WerkbankStand {
  return stand.werkbank ?? LEERE_WERKBANK;
}

/** Gold für Zugekauftes nach dem Grad (Kern-Regel 11). */
function goldVon(stand: Spielstand, def: RezeptDef): number {
  return def.gold ? preisNachGrad(stellwerte(stand), def.gold) : 0;
}

/** Steht die Werkbank im Labor? */
export function werkbankGebaut(stand: Spielstand): boolean {
  return gebaeudeStufe(stand, 'werkbank') >= 1;
}

/** Woher ein Gegenstand kommt, in Worten (für die Zutatenliste). */
function woher(g: GegenstandId): string {
  const h = GEGENSTAENDE[g].herkunft;
  switch (h.art) {
    case 'haendler': return `beim Krämer, ${h.preis} Gold`;
    case 'fund': return 'nur zu finden';
    case 'werkbank': return 'an der Werkbank';
    default: return h satisfies never;
  }
}

/** Name des Ergebnisses. */
function ergebnisName(e: RezeptErgebnis): string {
  switch (e.art) {
    case 'gegenstand': return GEGENSTAENDE[e.gegenstand].name;
    case 'andenken': return e.name;
    case 'bannstueck': {
      const def: FundstueckDef = BESONDERE_FUNDSTUECKE[e.fundstueck];
      return def.bannstueck?.geloestName ?? def.name;
    }
    default: return e satisfies never;
  }
}

export interface ZutatInfo {
  readonly id: GegenstandId;
  readonly name: string;
  readonly vorhanden: boolean;
  /** „beim Krämer, 30 Gold“, „nur zu finden“, „an der Werkbank“. */
  readonly woher: string;
}

/** Ein Drache, der die Esse heizen könnte, mit dem Grund, warum er es gerade nicht kann. */
export interface EsseDrache {
  readonly drachenId: string;
  readonly name: string;
  readonly grund: string | null;
  /** Sein Odem reicht nicht für sofort: Mit ihm ist das Stück erst nächste Woche fertig. */
  readonly langsam: boolean;
}

export type RezeptZustand = 'offen' | 'inArbeit' | 'gefertigt';

export interface RezeptInfo {
  readonly id: RezeptId;
  readonly name: string;
  readonly text: string;
  readonly zustand: RezeptZustand;
  readonly zutaten: readonly ZutatInfo[];
  /** Gold für Zugekauftes, 0 ohne. */
  readonly gold: number;
  /** 0: sofort; 1: fertig nächste Woche. */
  readonly wochen: 0 | 1;
  /** Die Esse muss ein Drache heizen (ab dieser Odem-Kraft sofort, darunter bis nächste Woche), sonst `null`. */
  readonly esse: { readonly odemKraftAb: number } | null;
  /** Eigene, anwesende Drachen mit Grund (leer ohne Esse). */
  readonly esseDrachen: readonly EsseDrache[];
  readonly ergebnis: { readonly art: RezeptErgebnis['art']; readonly name: string };
  /** Warum gerade nicht gefertigt werden kann (ohne Rücksicht auf die Wahl des Drachen an der Esse), oder `null`. */
  readonly grund: string | null;
  /** Gefertigt: Woche und Drache an der Esse (Name, solange er im Spielstand steht). */
  readonly gefertigt: { readonly woche: number; readonly drachenId: string | null; readonly drache: string | null } | null;
}

export interface WerkbankInfo {
  readonly gebaut: boolean;
  /** Sichtbare Rezepte: offene zuerst, dann in Arbeit, dann gefertigte. */
  readonly rezepte: readonly RezeptInfo[];
  /** Was gerade in Arbeit ist (fertig nächste Woche), sonst `null`. */
  readonly inArbeit: { readonly rezept: RezeptId; readonly name: string; readonly fertig: number } | null;
}

function istRezept(id: string): id is RezeptId {
  return Object.hasOwn(REZEPTE, id);
}

/** Grund, warum dieser Drache die Esse für das Rezept nicht heizen kann, oder `null`. */
function esseGrund(stand: Spielstand, def: RezeptDef, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  const weg = abwesenheitsGrund(stand, drachenId);
  if (weg) return weg;
  if (def.esse && auspraegung(d, stand.woche).odemKraft <= 0) return fuelleText(WERKBANK_TEXTE.ohneOdem, d);
  return null;
}

/**
 * Wie lange das Rezept mit diesem Drachen an der Esse dauert: Reicht sein Odem nicht für sofort (`odemKraftAb`), heizt
 * er die Esse langsamer, und das Stück ist erst mit der nächsten Woche fertig. Die Schwelle ist eine Dauer, keine Sperre.
 */
function dauerMit(stand: Spielstand, def: RezeptDef, drachenId: string | undefined): 0 | 1 {
  if (def.wochen === 1) return 1;
  const d = drachenId ? stand.drachen[drachenId] : undefined;
  return def.esse && d && auspraegung(d, stand.woche).odemKraft < def.esse.odemKraftAb ? 1 : 0;
}

/** Was vor der Wahl des Drachen fehlt (Werkbank, schon gefertigt, in Arbeit, Zutaten, Gold). */
function grundOhneDrache(stand: Spielstand, id: RezeptId): string | null {
  const def: RezeptDef = REZEPTE[id];
  const w = werkbankVon(stand);
  if (!werkbankGebaut(stand)) return WERKBANK_TEXTE.nichtGebaut;
  if (w.gefertigt[id]) return WERKBANK_TEXTE.schonGefertigt;
  if (w.inArbeit) return WERKBANK_TEXTE.inArbeit;
  const fehlt = def.zutaten.filter((g) => !stand.ausfluege.gegenstaende.includes(g)).map((g) => GEGENSTAENDE[g].name);
  if (fehlt.length > 0) return fuelleText(WERKBANK_TEXTE.zutatFehlt, null, { zutaten: fehlt.join(', ') });
  if (stand.gestuet.geld < goldVon(stand, def)) return WERKBANK_TEXTE.zuWenigGeld;
  return null;
}

/** Prüft das Fertigen eines Rezepts (mit dem Drachen an der Esse, falls es sie braucht); Grund oder `null`. */
export function pruefeFertigen(stand: Spielstand, rezeptId: string, drachenId?: string): string | null {
  if (!istRezept(rezeptId)) return WERKBANK_TEXTE.unbekannt;
  const def: RezeptDef = REZEPTE[rezeptId];
  const grund = grundOhneDrache(stand, rezeptId);
  if (grund) return grund;
  if (!def.esse) return drachenId === undefined ? null : WERKBANK_TEXTE.esseNichtNoetig;
  if (drachenId === undefined) return WERKBANK_TEXTE.esseOhneDrache;
  return esseGrund(stand, def, drachenId);
}

/** Legt das Ergebnis eines Rezepts in den Stand (Gegenstand fürs Gestüt bzw. Andenken im Hort) und vermerkt es. */
function stelleFertig(stand: Spielstand, id: RezeptId, drachenId: string | undefined): { stand: Spielstand; ereignis: Ereignis } {
  const def: RezeptDef = REZEPTE[id];
  const e: RezeptErgebnis = def.ergebnis;
  let s = stand;
  switch (e.art) {
    case 'gegenstand':
      if (!s.ausfluege.gegenstaende.includes(e.gegenstand)) s = { ...s, ausfluege: { ...s.ausfluege, gegenstaende: [...s.ausfluege.gegenstaende, e.gegenstand] } };
      break;
    case 'andenken': {
      const d = drachenId ? s.drachen[drachenId] : undefined;
      if (d) s = mitDrache(s, mitLebensbuch(d, { woche: s.woche, art: 'fundstueck', text: `Bekam an der Werkbank: ${e.name}.`, bezug: `rezept:${id}` }));
      break;
    }
    case 'bannstueck': {
      const d = drachenId ? s.drachen[drachenId] : undefined;
      if (d) s = mitDrache(s, mitLebensbuch(d, { woche: s.woche, art: 'werkbank', text: `Löste ein Bannstück: ${ergebnisName(e)}.`, bezug: `rezept:${id}` }));
      break;
    }
    default: e satisfies never;
  }
  const w = werkbankVon(s);
  const { inArbeit: _, ...ohne } = w;
  s = { ...s, werkbank: { ...ohne, gefertigt: { ...w.gefertigt, [id]: { woche: s.woche, ...(drachenId ? { drachenId } : {}) } } } };
  return { stand: s, ereignis: { art: 'werkbank', text: fuelleText(WERKBANK_TEXTE.fertig, null, { stueck: ergebnisName(e) }), ...(drachenId ? { drachenId } : {}) } };
}

/**
 * Fertigt ein Rezept: Zutaten und Gold gehen weg; sofort fertig oder bis zum nächsten Wochenwechsel in Arbeit. Liefert
 * die Erzählung (`fertigText`) bzw. den Zustand „in Arbeit“ und die Zeilen für den Bericht.
 */
export function fertige(stand: Spielstand, rezeptId: string, drachenId?: string): { stand: Spielstand; text: string; zeilen: string[] } {
  const grund = pruefeFertigen(stand, rezeptId, drachenId);
  if (grund) throw new Spielfehler('fertigenNichtMoeglich', grund);
  const id = rezeptId as RezeptId;
  const def: RezeptDef = REZEPTE[id];
  const zutaten = new Set<GegenstandId>(def.zutaten);
  let s: Spielstand = {
    ...stand,
    gestuet: { ...stand.gestuet, geld: Math.round((stand.gestuet.geld - goldVon(stand, def)) * 10) / 10 },
    ausfluege: { ...stand.ausfluege, gegenstaende: stand.ausfluege.gegenstaende.filter((g) => !zutaten.has(g)) },
  };
  const d = drachenId ? s.drachen[drachenId] : undefined;
  if (d) s = mitDrache(s, mitLebensbuch(d, { woche: s.woche, art: 'werkbank', text: `Heizte die Esse: ${def.name}.`, bezug: `rezept:${id}` }));
  const zeilen = [...def.zutaten.map((g) => `Umgearbeitet: ${GEGENSTAENDE[g].name}`), ...(def.gold ? [`−${goldVon(stand, def)} Gold`] : [])];
  if (dauerMit(stand, def, drachenId) === 1) {
    s = { ...s, werkbank: { ...werkbankVon(s), inArbeit: { rezept: id, fertig: s.woche + 1, ...(drachenId ? { drachenId } : {}) } } };
    const zeile = fuelleText(WERKBANK_TEXTE.inArbeitZeile, null, { stueck: ergebnisName(def.ergebnis) });
    return { stand: s, text: def.text, zeilen: [...zeilen, zeile] };
  }
  const r = stelleFertig(s, id, drachenId);
  return { stand: mitZeitraumEreignis(r.stand, r.ereignis), text: fuelleText(def.fertigText, d ?? null), zeilen: [...zeilen, r.ereignis.text] };
}

/** Im Wochenwechsel (neue Woche schon gezählt): Was in Arbeit lag, ist fertig. */
export function werkbankImWochenwechsel(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  const a = werkbankVon(stand).inArbeit;
  if (!a || a.fertig > stand.woche || !istRezept(a.rezept)) return { stand, ereignisse: [] };
  const r = stelleFertig(stand, a.rezept, a.drachenId);
  return { stand: r.stand, ereignisse: [r.ereignis] };
}

const ZUSTAND_RANG: Readonly<Record<RezeptZustand, number>> = { offen: 0, inArbeit: 1, gefertigt: 2 };

/** Die Werkbank für das Fenster: sichtbare Rezepte mit Zutaten, Esse, Gründen und Gefertigtem. */
export function werkbank(stand: Spielstand): WerkbankInfo {
  const w = werkbankVon(stand);
  const sichtbar = REZEPT_IDS.filter((id) => w.gefertigt[id] || w.inArbeit?.rezept === id || stand.ausfluege.gegenstaende.includes(REZEPTE[id].zutaten[0]));
  const kandidaten = eigeneDrachen(stand).filter((d) => d.status === 'stall' || d.status === 'ruhestand');
  const rezepte = sichtbar.map((id): RezeptInfo => {
    const def: RezeptDef = REZEPTE[id];
    const fertig = w.gefertigt[id];
    const zustand: RezeptZustand = fertig ? 'gefertigt' : w.inArbeit?.rezept === id ? 'inArbeit' : 'offen';
    return {
      id, name: def.name, text: def.text, zustand,
      zutaten: def.zutaten.map((g) => ({ id: g, name: GEGENSTAENDE[g].name, vorhanden: zustand !== 'offen' || stand.ausfluege.gegenstaende.includes(g), woher: woher(g) })),
      gold: goldVon(stand, def), wochen: def.wochen, esse: def.esse ?? null,
      esseDrachen: def.esse && zustand === 'offen'
        ? kandidaten.map((d) => ({ drachenId: d.id, name: d.rufname, grund: esseGrund(stand, def, d.id), langsam: dauerMit(stand, def, d.id) === 1 }))
        : [],
      ergebnis: { art: def.ergebnis.art, name: ergebnisName(def.ergebnis) },
      grund: zustand === 'offen' ? grundOhneDrache(stand, id) : null,
      gefertigt: fertig ? { woche: fertig.woche, drachenId: fertig.drachenId ?? null, drache: fertig.drachenId ? stand.drachen[fertig.drachenId]?.rufname ?? null : null } : null,
    };
  }).sort((a, b) => ZUSTAND_RANG[a.zustand] - ZUSTAND_RANG[b.zustand]);
  const a = w.inArbeit;
  return {
    gebaut: werkbankGebaut(stand), rezepte,
    inArbeit: a && istRezept(a.rezept) ? { rezept: a.rezept, name: ergebnisName(REZEPTE[a.rezept].ergebnis), fertig: a.fertig } : null,
  };
}

/** Der Gegenstand, den ein Rezept ergibt, oder `null` (Andenken). */
export function gefertigterGegenstand(e: RezeptErgebnis): GegenstandId | null {
  switch (e.art) {
    case 'gegenstand': return e.gegenstand;
    case 'andenken':
    case 'bannstueck': return null;
    default: return e satisfies never;
  }
}

/** Welches Rezept einen Gegenstand fertigt (für Buch und Planung: „an der Werkbank“), sonst `null`. */
export function rezeptFuer(g: GegenstandId): RezeptId | null {
  return REZEPT_IDS.find((id) => gefertigterGegenstand(REZEPTE[id].ergebnis) === g) ?? null;
}
