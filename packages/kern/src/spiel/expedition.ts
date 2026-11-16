/**
 * Expeditionen (design/systeme/abenteuer.md; ADR 0025): Ein Drache zieht für einige Wochen los. Ablauf für die App:
 *   1. `expeditionen(stand)` – die bekannten Expeditionen mit Ausrüstung, Kosten, Dauer, Stand und Grund
 *   2. `expeditionsPlanung(stand, id, wochen)` – je eigenem Drachen Grund und Einschätzung (leicht, machbar, schwer)
 *      und was ihm hilft
 *   3. `brecheAuf(stand, id, drachenId, wochen)` – der Drache ist ab jetzt unterwegs (`unterwegs.ts`)
 *   4. Im Wochenlauf (`expeditionenImWochenwechsel`): zur Halbzeit ein Brief von unterwegs, nach der Dauer die Rückkehr
 *      mit Brief und Halt (`HaltArt` `rueckkehr`).
 *
 * - **Sichtbar** ist eine Expedition, sobald ihre Kette (`bekannt`) erfüllt ist; gelungen ist sie abgeschlossen.
 * - **Unterwegs** ist je Expedition höchstens ein Drache; mehrere Expeditionen dürfen zugleich laufen. Wer unterwegs
 *   ist, ist nicht startbar, nicht trainierbar, nicht verpaarbar, geht
 *   auf keinen Ausflug und lässt sich nicht verkaufen oder vermitteln; seine Schwerpunkte werden frei. Die Prüfungen
 *   fragen dafür `abwesenheitsGrund`.
 * - **Ob sie gelingt**, entscheidet die Rückkehr aus einem eigenen, festen Zufallsstrom je Expedition und Versuch
 *   (Kern-Regel 7) mit einer Chance, die der Spieler vorher als Einschätzung sieht: aus den zählenden Werten des
 *   Drachen, seinen passenden Wesenszügen, der gewählten Dauer und den früheren Versuchen (`EXPEDITION`).
 * - **Scheitern ist nie endgültig:** Der Drache kommt erschöpft zurück, und der nächste Versuch ist leichter.
 */
import { ATTRIBUTE } from '../daten/attribute.ts';
import { GEGENSTAENDE, type GegenstandId } from './daten/abenteuer.ts';
import { WESEN_ZUG_NAMEN } from './daten/ausfluege.ts';
import { EXPEDITION, EXPEDITIONEN, EXPEDITION_IDS, EXPEDITION_TEXTE, type ExpeditionDef, type ExpeditionId } from './daten/expeditionen.ts';
import { BESONDERE_FUNDSTUECKE } from './daten/trophaeenzimmer.ts';
import type { ProbenEinschaetzung } from './abenteuer-probe.ts';
import { lehrauftragFuer, tagesBindung } from './besondere-tage.ts';
import { reitGrund } from './bindungsmomente.ts';
import { mitLebensbuch, wesenZuege } from './drachenleben.ts';
import { nimmFundstueckAuf } from './fundstuecke.ts';
import {
  auspraegung, eigeneDrachen, festerZufall, fuelleText, gibZuwendungFrei, istEigen, lebensphase, mitDrache, mitZeitraumEreignis,
} from './grundlagen.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import { abwesenheitsGrund, expeditionenVon, halbzeitWoche, zurueckText } from './unterwegs.ts';
import { alleErfuellt } from './voraussetzungen.ts';
import { rezeptFuer } from './werkbank.ts';
import {
  type Drache, type Ereignis, type ErlebteExpedition, type ExpeditionsStand, type LaufendeExpedition, type Spielstand, Spielfehler,
} from './typen.ts';

function istExpedition(id: string): id is ExpeditionId {
  return Object.hasOwn(EXPEDITIONEN, id);
}

/** Bekannt: Die Kette ist erfüllt oder sie wurde schon versucht. */
function bekannt(stand: Spielstand, id: ExpeditionId): boolean {
  const def: ExpeditionDef = EXPEDITIONEN[id];
  return expeditionenVon(stand).erlebt[id] !== undefined || alleErfuellt(def.bekannt, stand.ausfluege);
}

/** Stand einer Expedition im Buch und in der Planung. */
export type ExpeditionZustand = 'bekannt' | 'versucht' | 'gelungen';

export interface AusruestungsZeile {
  readonly id: GegenstandId;
  readonly name: string;
  readonly vorhanden: boolean;
  /** Wird an der Werkbank gefertigt (das Buch sagt es dazu). */
  readonly werkbank: boolean;
}

export interface ExpeditionInfo {
  readonly id: ExpeditionId;
  readonly name: string;
  readonly beschreibung: string;
  readonly region: ExpeditionDef['region'];
  readonly zustand: ExpeditionZustand;
  readonly braucht: readonly AusruestungsZeile[];
  readonly reiten: boolean;
  readonly wochen: readonly number[];
  readonly kosten: number;
  /** Frühere Versuche. */
  readonly versuche: number;
  /** Erstes Mal (Woche, Drache) und Gelingen, sobald versucht. */
  readonly erlebt: ErlebteExpedition | null;
  /** Der Drache, der gerade dorthin unterwegs ist (ID), sonst `null`. */
  readonly unterwegs: string | null;
  /** Warum gerade niemand aufbrechen kann (ohne Rücksicht auf den Drachen), oder `null`. */
  readonly grund: string | null;
}

/** Grund ohne Drachen: unbekannt, gelungen, schon jemand unterwegs, Ausrüstung, Geld, Dauer. */
function allgemeinerGrund(stand: Spielstand, id: string, wochen?: number): string | null {
  if (!istExpedition(id) || !bekannt(stand, id)) return EXPEDITION_TEXTE.unbekannt;
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const e = expeditionenVon(stand);
  if (e.erlebt[id]?.gelungen !== undefined) return EXPEDITION_TEXTE.gelungen;
  if (e.unterwegs.some((u) => u.expedition === id)) return EXPEDITION_TEXTE.schonUnterwegs;
  const fehlt = def.braucht.filter((g) => !stand.ausfluege.gegenstaende.includes(g)).map((g) => GEGENSTAENDE[g].name);
  if (fehlt.length > 0) return fuelleText(EXPEDITION_TEXTE.fehlt, null, { fehlt: fehlt.join(', ') });
  if (stand.gestuet.geld < def.kosten) return EXPEDITION_TEXTE.zuWenigGeld;
  if (wochen !== undefined && !def.wochen.includes(wochen)) return EXPEDITION_TEXTE.falscheDauer;
  return null;
}

/** Grund, warum dieser Drache nicht aufbrechen kann, oder `null`. */
function drachenGrund(stand: Spielstand, def: ExpeditionDef, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return EXPEDITION_TEXTE.nichtEigen;
  if (d.status === 'ruhestand') return fuelleText(EXPEDITION_TEXTE.ruhestand, d);
  const weg = abwesenheitsGrund(stand, drachenId);
  if (weg) return weg;
  if (!EXPEDITION.abPhasen.includes(lebensphase(d, stand.woche))) return fuelleText(EXPEDITION_TEXTE.zuJung, d);
  if (def.reiten) {
    const r = reitGrund(d, stand.woche);
    if (r) return `Nur im Flug: ${r}`;
  }
  if (d.erschoepfung >= EXPEDITION.erschoepftAb) return fuelleText(EXPEDITION_TEXTE.erschoepft, d);
  if (stand.wettbewerb.offeneStarts.some((s) => s.drachenId === drachenId)) return fuelleText(EXPEDITION_TEXTE.genannt, d);
  if (lehrauftragFuer(stand, drachenId)) return fuelleText(EXPEDITION_TEXTE.lehrauftrag, d);
  if (stand.zuwendung.ausflug?.drachenId === drachenId) return fuelleText(EXPEDITION_TEXTE.ausflug, d);
  return null;
}

/** Prüft einen Aufbruch; Grund oder `null`. */
export function pruefeExpedition(stand: Spielstand, expeditionId: string, drachenId: string, wochen: number): string | null {
  const g = allgemeinerGrund(stand, expeditionId, wochen);
  if (g) return g;
  return drachenGrund(stand, EXPEDITIONEN[expeditionId as ExpeditionId], drachenId);
}

/** Punkte und Chance einer Expedition für einen Drachen (vorläufige Formel in `EXPEDITION`). */
function aussicht(stand: Spielstand, def: ExpeditionDef, d: Drache, wochen: number, versuche: number): { chance: number; hilft: string[] } {
  const a = auspraegung(d, stand.woche);
  const wert = def.probe.werte.reduce((s, w) => s + a[w], 0) / def.probe.werte.length;
  const zuege = wesenZuege(d).filter((z) => def.probe.wesen.includes(z));
  const mehr = Math.max(0, wochen - def.wochen[0]);
  const punkte = wert + EXPEDITION.jeWesen * zuege.length + EXPEDITION.jeWocheMehr * mehr + EXPEDITION.jeVersuch * versuche;
  const [min, max] = EXPEDITION.chance;
  const chance = Math.min(max, Math.max(min, 0.5 + (punkte - def.probe.schwierigkeit) / EXPEDITION.spanne));
  const hilft = [
    ...zuege.map((z) => WESEN_ZUG_NAMEN[z]),
    ...(mehr > 0 ? ['mehr Zeit'] : []),
    ...(versuche > 0 ? ['der Weg ist bekannt'] : []),
  ];
  return { chance, hilft };
}

function einschaetzung(chance: number): ProbenEinschaetzung {
  return chance >= EXPEDITION.leichtAb ? 'leicht' : chance >= EXPEDITION.machbarAb ? 'machbar' : 'schwer';
}

export interface ExpeditionsKandidat {
  readonly drachenId: string;
  readonly name: string;
  /** Warum er nicht aufbrechen kann, oder `null`. */
  readonly grund: string | null;
  /** Wie es ausgeht, wenn er geht (nur ohne Grund). */
  readonly einschaetzung: ProbenEinschaetzung | null;
  /** Was ihm hilft, in Worten (passende Wesenszüge, mehr Zeit, der bekannte Weg). */
  readonly hilft: readonly string[];
}

export interface ExpeditionsPlanung {
  readonly expedition: ExpeditionInfo;
  readonly wochen: number;
  /** Welche Werte zählen, in Worten („Ausdauer, Wendigkeit“). */
  readonly werte: readonly string[];
  /** Welche Wesenszüge helfen, in Worten. */
  readonly wesen: readonly string[];
  readonly kandidaten: readonly ExpeditionsKandidat[];
}

function info(stand: Spielstand, id: ExpeditionId): ExpeditionInfo {
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const e = expeditionenVon(stand);
  const erlebt = e.erlebt[id] ?? null;
  const zustand: ExpeditionZustand = erlebt?.gelungen !== undefined ? 'gelungen' : erlebt ? 'versucht' : 'bekannt';
  return {
    id, name: def.name, beschreibung: def.beschreibung, region: def.region, zustand,
    braucht: def.braucht.map((g) => ({ id: g, name: GEGENSTAENDE[g].name, vorhanden: stand.ausfluege.gegenstaende.includes(g), werkbank: rezeptFuer(g) !== null })),
    reiten: def.reiten, wochen: def.wochen, kosten: def.kosten, versuche: erlebt?.versuche ?? 0, erlebt,
    unterwegs: e.unterwegs.find((u) => u.expedition === id)?.drachenId ?? null,
    grund: allgemeinerGrund(stand, id),
  };
}

/** Die bekannten Expeditionen in der Reihenfolge des Katalogs. */
export function expeditionen(stand: Spielstand): ExpeditionInfo[] {
  return EXPEDITION_IDS.filter((id) => bekannt(stand, id)).map((id) => info(stand, id));
}

/** Planung: je eigenem Drachen im Stall Grund, Einschätzung und was hilft. Wirft bei unbekannter Expedition. */
export function expeditionsPlanung(stand: Spielstand, expeditionId: string, wochen?: number): ExpeditionsPlanung {
  if (!istExpedition(expeditionId) || !bekannt(stand, expeditionId)) throw new Spielfehler('expeditionUnbekannt', EXPEDITION_TEXTE.unbekannt);
  const def: ExpeditionDef = EXPEDITIONEN[expeditionId];
  const w = wochen !== undefined && def.wochen.includes(wochen) ? wochen : def.wochen[0];
  const versuche = expeditionenVon(stand).erlebt[expeditionId]?.versuche ?? 0;
  const kandidaten = eigeneDrachen(stand).filter((d) => d.status === 'stall').map((d): ExpeditionsKandidat => {
    const grund = drachenGrund(stand, def, d.id);
    const a = grund ? null : aussicht(stand, def, d, w, versuche);
    return { drachenId: d.id, name: d.rufname, grund, einschaetzung: a ? einschaetzung(a.chance) : null, hilft: a?.hilft ?? [] };
  });
  return {
    expedition: info(stand, expeditionId), wochen: w,
    werte: def.probe.werte.map((x) => ATTRIBUTE.find((a) => a.id === x)?.name ?? x),
    wesen: def.probe.wesen.map((z) => WESEN_ZUG_NAMEN[z]),
    kandidaten,
  };
}

function mitExpeditionen(stand: Spielstand, e: ExpeditionsStand): Spielstand {
  return { ...stand, expeditionen: e };
}

/** Bricht auf: Kosten, Schwerpunkte werden frei, der Drache ist ab jetzt unterwegs. */
export function brecheAuf(stand: Spielstand, expeditionId: string, drachenId: string, wochen: number): Spielstand {
  const grund = pruefeExpedition(stand, expeditionId, drachenId, wochen);
  if (grund) throw new Spielfehler('expeditionNichtMoeglich', grund);
  const id = expeditionId as ExpeditionId;
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const d = stand.drachen[drachenId]!;
  const text = fuelleText(EXPEDITION_TEXTE.aufbruch, d, { expedition: def.name });
  let s = gibZuwendungFrei(stand, drachenId, text);
  s = { ...s, gestuet: { ...s.gestuet, geld: Math.round((s.gestuet.geld - def.kosten) * 10) / 10 } };
  const e = expeditionenVon(s);
  s = mitExpeditionen(s, { ...e, unterwegs: [...e.unterwegs, { expedition: id, drachenId, aufbruch: s.woche, wochen }] });
  return mitZeitraumEreignis(s, { art: 'expedition', text, drachenId });
}

/** Brief der Kundschafterin (Ton „Alltag“). */
function brief(text: string, d: Drache): string {
  return `${fuelleText(text, d)}\n\n${briefschluss(EXPEDITION.gruss, EXPEDITION.absender)}`;
}

/**
 * Im Wochenwechsel (neue Woche schon gezählt): Brief von unterwegs zur Halbzeit; nach der Dauer die Rückkehr mit
 * Ergebnis. Ist der Drache inzwischen nicht mehr im Gestüt (Abschied), endet die Expedition ohne Ergebnis.
 */
export function expeditionenImWochenwechsel(stand: Spielstand): { stand: Spielstand; ereignisse: Ereignis[] } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  for (const u of expeditionenVon(stand).unterwegs) {
    const r = eineExpeditionImWochenwechsel(s, u);
    s = r.stand;
    ereignisse.push(...r.ereignisse);
  }
  return { stand: s, ereignisse };
}

/** Ohne diese laufende Expedition (nach der Rückkehr oder wenn der Drache das Gestüt verlassen hat). */
function ohne(e: ExpeditionsStand, u: LaufendeExpedition): ExpeditionsStand {
  return { ...e, unterwegs: e.unterwegs.filter((x) => x.expedition !== u.expedition) };
}

function eineExpeditionImWochenwechsel(stand: Spielstand, u: LaufendeExpedition): { stand: Spielstand; ereignisse: Ereignis[] } {
  const e = expeditionenVon(stand);
  const d = stand.drachen[u.drachenId];
  if (!istExpedition(u.expedition) || !d || d.status !== 'stall') return { stand: mitExpeditionen(stand, ohne(e, u)), ereignisse: [] };
  const def: ExpeditionDef = EXPEDITIONEN[u.expedition];
  const zurueck = u.aufbruch + u.wochen;
  if (stand.woche === halbzeitWoche(u) && stand.woche < zurueck) {
    const s = schreibeBrief(stand, {
      art: 'unterwegs', absender: EXPEDITION.absender, betreff: `Von unterwegs: ${def.name}`, text: brief(def.unterwegs, d),
      drachenId: d.id, folgen: [zurueckText(zurueck)],
    });
    return { stand: s, ereignisse: [{ art: 'expedition', text: fuelleText(EXPEDITION_TEXTE.brief, d, { expedition: def.name }), drachenId: d.id }] };
  }
  if (stand.woche < zurueck) return { stand, ereignisse: [] };
  return kehreZurueck(stand, u, d);
}

/** Die Rückkehr: Erfolg aus dem eigenen Strom der Expedition und des Versuchs; Brief, Lebensbuch, Bindung, Funde. */
function kehreZurueck(stand: Spielstand, u: LaufendeExpedition, d0: Drache): { stand: Spielstand; ereignisse: Ereignis[] } {
  const id = u.expedition as ExpeditionId;
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const e = expeditionenVon(stand);
  const alt = e.erlebt[id];
  const versuche = alt?.versuche ?? 0;
  const { chance } = aussicht(stand, def, d0, u.wochen, versuche);
  const gelungen = festerZufall(stand.zufall.seed, `expedition:${id}:${versuche}`).zahl() < chance;
  let s = stand;
  let d = d0;
  const folgen: string[] = [];
  const bindung = tagesBindung(d, s.woche, gelungen ? def.erfolg.bindung : EXPEDITION.bindungMisserfolg);
  d = bindung.drache;
  folgen.push(`Bindung +${Math.round(bindung.zuwachs * 10) / 10}`);
  d = { ...d, erschoepfung: Math.min(1, Math.round((d.erschoepfung + (gelungen ? EXPEDITION.erschoepfungErfolg : EXPEDITION.erschoepfungMisserfolg)) * 10000) / 10000) };
  d = mitLebensbuch(d, {
    woche: s.woche, art: 'expedition', bezug: `expedition:${id}`,
    text: gelungen ? `Expedition „${def.name}“: gelungen.` : `Expedition „${def.name}“: umgekehrt.`,
  });
  if (gelungen) {
    const f = def.erfolg;
    let a = s.ausfluege;
    for (const g of f.gegenstaende ?? []) {
      if (a.gegenstaende.includes(g)) continue;
      a = { ...a, gegenstaende: [...a.gegenstaende, g] };
      folgen.push(`Gefunden: ${GEGENSTAENDE[g].name}`);
    }
    if (f.geruecht && !a.geruechte.includes(f.geruecht)) {
      a = { ...a, geruechte: [...a.geruechte, f.geruecht] };
      folgen.push('Neues Gerücht im Abenteuerbuch');
    }
    s = { ...s, ausfluege: a };
    if (f.besonderesFundstueck) {
      const r = nimmFundstueckAuf(s, f.besonderesFundstueck, d.id);
      s = r.stand;
      if (r.neu) d = mitLebensbuch(d, { woche: s.woche, art: 'fundstueck', text: `Fand ${BESONDERE_FUNDSTUECKE[f.besonderesFundstueck].name}.`, bezug: `expedition:${id}` });
      folgen.push(r.zeile);
    }
  } else {
    folgen.push('Ein neuer Versuch geht später.');
  }
  s = mitDrache(s, d);
  const erlebt: ErlebteExpedition = {
    versuche: versuche + 1, ersteWoche: alt?.ersteWoche ?? u.aufbruch, ersterDrache: alt?.ersterDrache ?? d.id,
    ...(gelungen ? { gelungen: s.woche } : alt?.gelungen !== undefined ? { gelungen: alt.gelungen } : {}),
  };
  s = mitExpeditionen(s, { ...ohne(e, u), erlebt: { ...e.erlebt, [id]: erlebt } });
  s = schreibeBrief(s, {
    art: 'rueckkehr', absender: EXPEDITION.absender, betreff: `Zurück: ${def.name}`,
    text: brief(gelungen ? def.erfolg.text : def.misserfolg, d), drachenId: d.id, folgen,
  });
  const zeile = fuelleText(gelungen ? EXPEDITION_TEXTE.gelungenZeile : EXPEDITION_TEXTE.misslungenZeile, d, { expedition: def.name });
  return { stand: s, ereignisse: [{ art: 'expedition', text: zeile, drachenId: d.id }] };
}
