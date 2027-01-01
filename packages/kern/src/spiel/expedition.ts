/**
 * Expeditionen (design/systeme/abenteuer.md; ADR 0025): Ein Drache zieht für einige Wochen los. Ablauf für die App:
 *   1. `expeditionen(stand)` – die bekannten Expeditionen mit Ausrüstung, Kosten, Dauer, Stand und Grund
 *   2. `expeditionsPlanung(stand, id, wochen)` – je eigenem Drachen Grund und Einschätzung (leicht, machbar, schwer)
 *      und was ihm hilft
 *   3. `brecheAuf(stand, id, drachenId, wochen)` – der Drache ist ab jetzt unterwegs (`unterwegs.ts`)
 *   3a. Zur Halbzeit fragt Merle, wie es weitergehen soll (`reisefrage.ts`, ADR 0071); die Antwort zählt bei der Rückkehr.
 *   4. Im Wochenlauf (`expeditionenImWochenwechsel`): zur Halbzeit ein Brief von unterwegs, nach der Dauer die Rückkehr
 *      mit Brief und Halt (`HaltArt` `rueckkehr`).
 *
 * - **Sichtbar** ist eine Expedition, sobald ihre Kette (`bekannt`) erfüllt ist; gelungen ist sie abgeschlossen.
 * - **Unterwegs** ist je Expedition höchstens ein Drache; mehrere Expeditionen dürfen zugleich laufen. Wer unterwegs
 *   ist, ist nicht startbar, nicht trainierbar, nicht verpaarbar, geht
 *   auf keinen Ausflug und lässt sich nicht verkaufen oder vermitteln; ein Vorhaben mit ihm entfällt. Die Prüfungen
 *   fragen dafür `abwesenheitsGrund`.
 * - **Ob sie gelingt**, entscheidet die Rückkehr aus einem eigenen, festen Zufallsstrom je Expedition und Versuch
 *   (Kern-Regel 7) mit einer Chance, die der Spieler vorher als Einschätzung sieht: aus den zählenden Werten des
 *   Drachen, seinen passenden Wesenszügen, der gewählten Dauer und den früheren Versuchen (`EXPEDITION`).
 * - **Scheitern ist nie endgültig:** Der Drache kommt erschöpft zurück, und der nächste Versuch ist leichter.
 * - **Wildfang-Reisen** (`wiederholbar`, ADR 0051) gehen immer wieder: nach einer Pause, nur mit trainiertem Begleiter und
 *   ohne Hilfe durch frühere Versuche (`WILDFANGREISE`). Jeder Versuch hat eigene Ströme, also ein anderes Tier.
 */
import { neuesGeruechtZeile } from './geruecht-folge.ts';
import { HORTSTUECKE } from './daten/hortstuecke.ts';
import { ATTRIBUTE } from '../daten/attribute.ts';
import { trageEin } from '../abstammung.ts';
import { GEGENSTAENDE, type GegenstandId } from './daten/abenteuer.ts';
import { WILDFANG } from './daten/wirtschaft.ts';
import { SPIEL_ART, type SpielArt } from './daten/arten.ts';
import { WESEN_ZUG_NAMEN } from './daten/ausfluege.ts';
import {
  EINFLUSS_ANZEIGE, EINFLUSS_NAMEN, EXPEDITION, EXPEDITIONEN, EXPEDITION_IDS, EXPEDITION_TEXTE, GUETE_NAMEN, REISE_ANTWORTEN, WERTE_STUFEN,
  WILDFANGREISE, type EinflussArt,
  type ExpeditionDef, type ExpeditionErfolgDef, type ExpeditionId, type ExpeditionZugabeDef, expeditionsTexte,
} from './daten/expeditionen.ts';
import { BESONDERE_FUNDSTUECKE } from './daten/trophaeenzimmer.ts';
import type { ProbenEinschaetzung } from './abenteuer-probe.ts';
import { lehrauftragFuer, tagesBindung, zahlText } from './besondere-tage.ts';
import { reitGrund } from './bindungsmomente.ts';
import { mitLebensbuch, wesenZuege } from './drachenleben.ts';
import { erzeugeWildDrache, selteneAllele } from './erzeugung.ts';
import { nimmGluecksbringerAuf } from './gluecksbringer.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichExpedition } from './sprechtexte.ts';
import { preisNachGrad, stellwerte } from './stellwerte.ts';
import { nimmFundstueckAuf } from './fundstuecke.ts';
import {
  auspraegung, eigeneDrachen, festerZufall, freieBoxen, fuelleText, gibZuwendungFrei, idNummer, istEigen, kalender, lebensphase, mitDrache,
  mitZeitraumEreignis, zufallsname,
} from './grundlagen.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import { einsatzGrund, expeditionenVon, halbzeitWoche, rueckkehrWoche, zurueckText } from './unterwegs.ts';
import { alleErfuellt, lageVon } from './voraussetzungen.ts';
import { rezeptFuer } from './werkbank.ts';
import {
  type Drache, type Ereignis, type ErlebteExpedition, type ExpeditionsGuete, type ExpeditionsStand, type LaufendeExpedition,
  type Leistungsattribut, type ReiseAntwort, type Spielstand, Spielfehler,
} from './typen.ts';

function istExpedition(id: string): id is ExpeditionId {
  return Object.hasOwn(EXPEDITIONEN, id);
}

/** Kosten nach dem Grad (Kern-Regel 11). */
function kostenVon(stand: Spielstand, def: ExpeditionDef): number {
  return preisNachGrad(stellwerte(stand), def.kosten);
}

/** Bekannt: Die Kette ist erfüllt oder sie wurde schon versucht; eine Wildfang-Reise erst nach `WILDFANGREISE.bekanntNach`. */
function bekannt(stand: Spielstand, id: ExpeditionId): boolean {
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const { erlebt } = expeditionenVon(stand);
  if (erlebt[id] !== undefined) return true;
  if (def.wiederholbar && erlebt[WILDFANGREISE.bekanntNach]?.gelungen === undefined) return false;
  return alleErfuellt(def.bekannt, stand.ausfluege);
}

/** Woche, ab der eine Wildfang-Reise wieder geht, oder `null`, wenn die Region nicht (mehr) ruht. */
function pauseBis(stand: Spielstand, erlebt: ErlebteExpedition | undefined): number | null {
  if (erlebt?.zuletzt === undefined) return null;
  const bis = erlebt.zuletzt + WILDFANGREISE.pauseWochen;
  return stand.woche < bis ? bis : null;
}

/** Woche im Jahr, zum Einsetzen in einen Text. */
function wocheText(woche: number): string {
  return String(kalender(woche).wocheImJahr);
}

/** Ruf, den die Reise zu einer seltenen Art verlangt, derselbe wie bei der Händlerin; sonst 0. */
function noetigerRuf(def: ExpeditionDef): number {
  const art = def.wiederholbar ? def.erfolg.wildfang?.art : undefined;
  if (!art) return 0;
  const v = SPIEL_ART[art].verbreitung;
  switch (v.art) {
    case 'verbreitet': return 0;
    case 'selten': return v.abRuf;
    default: return v satisfies never;
  }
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
  /** Wildfang-Reise, die immer wieder geht (ADR 0051). */
  readonly wiederholbar: boolean;
  /** Frühere Versuche. */
  readonly versuche: number;
  /** Erstes Mal (Woche, Drache) und Gelingen, sobald versucht. */
  readonly erlebt: ErlebteExpedition | null;
  /** Der Drache, der gerade dorthin unterwegs ist (ID), sonst `null`. */
  readonly unterwegs: string | null;
  /** Warum gerade niemand aufbrechen kann (ohne Rücksicht auf den Drachen), oder `null`. */
  readonly grund: string | null;
}

/** Grund ohne Drachen: unbekannt, gelungen, schon jemand unterwegs, Pause, Ruf, Ausrüstung, Geld, Box, Dauer. */
function allgemeinerGrund(stand: Spielstand, id: string, wochen?: number): string | null {
  if (!istExpedition(id) || !bekannt(stand, id)) return EXPEDITION_TEXTE.unbekannt;
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const e = expeditionenVon(stand);
  if (!def.wiederholbar && e.erlebt[id]?.gelungen !== undefined) return EXPEDITION_TEXTE.gelungen;
  if (e.unterwegs.some((u) => u.expedition === id)) return EXPEDITION_TEXTE.schonUnterwegs;
  const pause = pauseBis(stand, e.erlebt[id]);
  if (pause !== null) return fuelleText(EXPEDITION_TEXTE.pause, null, { woche: wocheText(pause) });
  const ruf = noetigerRuf(def);
  if (stand.gestuet.ruf < ruf) return fuelleText(EXPEDITION_TEXTE.zuWenigRuf, null, { ruf: String(ruf) });
  const fehlt = def.braucht.filter((g) => !stand.ausfluege.gegenstaende.includes(g)).map((g) => GEGENSTAENDE[g].name);
  if (fehlt.length > 0) return fuelleText(EXPEDITION_TEXTE.fehlt, null, { fehlt: fehlt.join(', ') });
  if (stand.gestuet.geld < kostenVon(stand, def)) return EXPEDITION_TEXTE.zuWenigGeld;
  if ((def.erfolg as ExpeditionErfolgDef).wildfang && freieBoxen(stand) < 1) return EXPEDITION_TEXTE.keineBox;
  if (wochen !== undefined && !def.wochen.includes(wochen)) return EXPEDITION_TEXTE.falscheDauer;
  return null;
}

function wertName(w: Leistungsattribut): string {
  return ATTRIBUTE.find((a) => a.id === w)?.name ?? w;
}

/** Grund, warum dieser Drache nicht aufbrechen kann, oder `null`. */
function drachenGrund(stand: Spielstand, def: ExpeditionDef, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d)) return EXPEDITION_TEXTE.nichtEigen;
  if (d.status === 'ruhestand') return fuelleText(EXPEDITION_TEXTE.ruhestand, d);
  const weg = einsatzGrund(stand, drachenId);
  if (weg) return weg;
  if (!EXPEDITION.abPhasen.includes(lebensphase(d, stand.woche))) return fuelleText(EXPEDITION_TEXTE.zuJung, d);
  if (def.reiten) {
    const r = reitGrund(d, stand.woche);
    if (r) return fuelleText(EXPEDITION_TEXTE.nurImFlug, null, { grund: r });
  }
  if (def.wiederholbar) {
    const schwach = def.probe.werte.filter((w) => d.entwicklung[w] < WILDFANGREISE.mindestTraining);
    if (schwach.length > 0) return fuelleText(EXPEDITION_TEXTE.untrainiert, d, { werte: schwach.map(wertName).join(', ') });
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

/** Ein Posten der Aussicht: woher Punkte kommen (Aufschlüsselung in der Planung, „woran es lag“ im Brief). */
export interface EinflussPosten {
  readonly art: EinflussArt;
  /** Was genau: „Ausdauer, Wendigkeit“, „mutig“, „3 Wochen“, „ein Versuch“. */
  readonly was: string;
  /**
   * Wie stark, fertig zum Anzeigen: bei den Werten ein Wort (`WERTE_STUFEN`, damit verborgene Ausprägungen verborgen
   * bleiben), sonst „+N“.
   */
  readonly wirkung: string;
  /** Hilft der Posten (für die Anzeige: grün oder rot)? */
  readonly hilft: boolean;
}

/** Ein Posten im Kern, mit Punkten gegenüber der Schwierigkeit (bei den Werten: Mittel der Ausprägungen minus Schwierigkeit). */
interface Posten {
  readonly art: EinflussArt;
  readonly was: string;
  readonly punkte: number;
}

/** Anzeige eines Postens: die Werte als Wort, sonst Punkte. */
function oeffentlich(p: Posten): EinflussPosten {
  const anzeige = EINFLUSS_ANZEIGE[p.art];
  let wirkung: string;
  switch (anzeige) {
    case 'wort': wirkung = werteWort(p.punkte); break;
    case 'punkte': wirkung = p.punkte > 0 ? `+${Math.round(p.punkte)}` : ''; break;
    default: wirkung = anzeige satisfies never;
  }
  return { art: p.art, was: p.was, wirkung, hilft: p.punkte >= 0 };
}

/** Wort für die zählenden Werte gegenüber der Schwierigkeit. */
function werteWort(punkte: number): string {
  return WERTE_STUFEN.find((x) => punkte >= x.ab)!.wort;
}

interface Aussicht {
  readonly chance: number;
  readonly posten: readonly Posten[];
}

/** Punkte, Chance und Aufschlüsselung einer Expedition für einen Drachen (verschlankt nach ADR 0037). */
function aussicht(stand: Spielstand, def: ExpeditionDef, d: Drache, wochen: number, versuche: number, antwort?: ReiseAntwort): Aussicht {
  const a = auspraegung(d, stand.woche);
  const wert = def.probe.werte.reduce((s, w) => s + a[w], 0) / def.probe.werte.length;
  const zuege = wesenZuege(d).filter((z) => def.probe.wesen.includes(z));
  const mehr = Math.max(0, wochen - def.wochen[0]);
  const versuchsBonus = def.wiederholbar ? 0 : Math.min(EXPEDITION.maxVersuchsBonus, EXPEDITION.jeVersuch * Math.max(0, versuche));
  const posten: Posten[] = [
    { art: 'werte', was: def.probe.werte.map(wertName).join(', '), punkte: wert - def.probe.schwierigkeit },
    ...zuege.map((z): Posten => ({ art: 'wesen', was: WESEN_ZUG_NAMEN[z], punkte: EXPEDITION.jeWesen })),
    ...(mehr > 0 ? [{ art: 'dauer' as const, was: `${wochen} Wochen`, punkte: EXPEDITION.jeWocheMehr * mehr }] : []),
    ...(versuchsBonus > 0 ? [{ art: 'versuche' as const, was: versuche === 1 ? 'ein Versuch' : `${versuche} Versuche`, punkte: versuchsBonus }] : []),
    ...(antwort ? [{ art: 'antwort' as const, was: REISE_ANTWORTEN[antwort].posten, punkte: REISE_ANTWORTEN[antwort].punkte }] : []),
  ];
  const ueber = posten.reduce((n, x) => n + x.punkte, 0);
  const [min, max] = EXPEDITION.chance;
  return { chance: Math.min(max, Math.max(min, 0.5 + ueber / EXPEDITION.spanne)), posten };
}

/** Güte aus der Zufallszahl z bei Chance c: gelungen bei z < c; glänzend im unteren, knapp im oberen Teil. */
function gueteVon(z: number, c: number, glaenzendAnteil: number): ExpeditionsGuete | null {
  if (z >= c) return null;
  if (z < c * glaenzendAnteil) return 'glaenzend';
  if (z >= c * (1 - EXPEDITION.knappAnteil)) return 'knapp';
  return 'gelungen';
}

/** Hilfe hilft, Mangel fehlt: die zwei stärksten Posten in Worten. */
function woranEsLag(posten: readonly Posten[], gelungen: boolean): string {
  const sortiert = [...posten].filter((x) => (gelungen ? x.punkte > 0 : x.punkte < 0)).sort((a, b) => (gelungen ? b.punkte - a.punkte : a.punkte - b.punkte));
  const namen = sortiert.slice(0, 2).map((x) => `${EINFLUSS_NAMEN[x.art]} (${x.was})`);
  if (namen.length === 0) return '';
  return fuelleText(gelungen ? EXPEDITION_TEXTE.geholfen : EXPEDITION_TEXTE.gefehlt, null, { liste: namen.join(', ') });
}

/**
 * Summe der Punkte und die Posten mit Punkten für einen Drachen (nur für Tests und Werkzeuge; die App bekommt die
 * Aufschlüsselung als Worte über `expeditionsPlanung`).
 */
export function aussichtsPunkte(stand: Spielstand, expeditionId: ExpeditionId, drachenId: string, wochen?: number): { summe: number; posten: readonly Posten[] } {
  const def: ExpeditionDef = EXPEDITIONEN[expeditionId];
  const a = aussicht(stand, def, stand.drachen[drachenId]!, wochen ?? def.wochen[0], expeditionenVon(stand).erlebt[expeditionId]?.versuche ?? 0);
  return { summe: a.posten.reduce((n, x) => n + x.punkte, 0), posten: a.posten };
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
  /** Aufschlüsselung der Aussicht (nur ohne Grund): Werte, Wesen, Dauer, Versuche. */
  readonly einfluesse: readonly EinflussPosten[];
}

export interface ExpeditionsPlanung {
  readonly expedition: ExpeditionInfo;
  readonly wochen: number;
  /** Welche Werte zählen, in Worten („Ausdauer, Wendigkeit“). */
  readonly werte: readonly string[];
  /** Welche Wesenszüge helfen, in Worten. */
  readonly wesen: readonly string[];
  /** Feste Begleitung gegen das Expeditions-Honorar (ADR 0037). */
  readonly begleitung: string;
  /** Bringt die Expedition einen Wildfang mit? */
  readonly wildfang: boolean;
  readonly kandidaten: readonly ExpeditionsKandidat[];
}

/** Die Texte einer Expedition, passend zur laufenden Woche. */
const texteIn = (stand: Spielstand, def: ExpeditionDef) => expeditionsTexte(def, kalender(stand.woche).jahreszeit);

function info(stand: Spielstand, id: ExpeditionId): ExpeditionInfo {
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const e = expeditionenVon(stand);
  const erlebt = e.erlebt[id] ?? null;
  // Eine Wildfang-Reise ist nie abgeschlossen, auch wenn sie schon gelungen ist.
  const zustand: ExpeditionZustand = erlebt?.gelungen !== undefined && !def.wiederholbar ? 'gelungen' : erlebt ? 'versucht' : 'bekannt';
  return {
    id, name: def.name, beschreibung: texteIn(stand, def).beschreibung, region: def.region, zustand,
    braucht: def.braucht.map((g) => ({ id: g, name: GEGENSTAENDE[g].name, vorhanden: stand.ausfluege.gegenstaende.includes(g), werkbank: rezeptFuer(g) !== null })),
    reiten: def.reiten, wochen: def.wochen, kosten: kostenVon(stand, def), wiederholbar: def.wiederholbar === true, versuche: erlebt?.versuche ?? 0, erlebt,
    unterwegs: e.unterwegs.find((u) => u.expedition === id)?.drachenId ?? null,
    grund: allgemeinerGrund(stand, id),
  };
}

/** Die bekannten Expeditionen in der Reihenfolge des Katalogs. */
export function expeditionen(stand: Spielstand): ExpeditionInfo[] {
  return EXPEDITION_IDS.filter((id) => bekannt(stand, id)).map((id) => info(stand, id));
}

/** Warum es gerade nichts zu planen gibt (keine Expedition bekannt oder alle gelungen), oder `null`. */
export function pruefeExpeditionsplanung(stand: Spielstand): string | null {
  const alle = expeditionen(stand);
  if (alle.length === 0) return EXPEDITION_TEXTE.keineBekannt;
  return alle.every((x) => x.zustand === 'gelungen') ? EXPEDITION_TEXTE.alleGelungen : null;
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
    return {
      drachenId: d.id, name: d.rufname, grund, einschaetzung: a ? einschaetzung(a.chance) : null, einfluesse: (a?.posten ?? []).map(oeffentlich),
    };
  });
  return {
    expedition: info(stand, expeditionId), wochen: w,
    werte: def.probe.werte.map(wertName),
    wesen: def.probe.wesen.map((z) => WESEN_ZUG_NAMEN[z]),
    begleitung: EXPEDITION.absender,
    wildfang: (def.erfolg as ExpeditionErfolgDef).wildfang !== undefined,
    kandidaten,
  };
}

function mitExpeditionen(stand: Spielstand, e: ExpeditionsStand): Spielstand {
  return { ...stand, expeditionen: e };
}

/** Bricht auf: Kosten, ein Vorhaben mit ihm entfällt, der Drache ist ab jetzt unterwegs. */
export function brecheAuf(stand: Spielstand, expeditionId: string, drachenId: string, wochen: number): Spielstand {
  const grund = pruefeExpedition(stand, expeditionId, drachenId, wochen);
  if (grund) throw new Spielfehler('expeditionNichtMoeglich', grund);
  const id = expeditionId as ExpeditionId;
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const d = stand.drachen[drachenId]!;
  const text = fuelleText(EXPEDITION_TEXTE.aufbruch, d, { expedition: def.name });
  let s = gibZuwendungFrei(stand, drachenId, text);
  s = { ...s, gestuet: { ...s.gestuet, geld: Math.round((s.gestuet.geld - kostenVon(s, def)) * 10) / 10 } };
  const e = expeditionenVon(s);
  s = mitExpeditionen(s, { ...e, unterwegs: [...e.unterwegs, { expedition: id, drachenId, aufbruch: s.woche, wochen }] });
  return mitZeitraumEreignis(s, { art: 'expedition', text, drachenId });
}

/** Brief der Kundschafterin (Ton „Alltag“). */
function brief(text: string, d: Drache, absender: string): string {
  return `${fuelleText(text, d)}\n\n${briefschluss(EXPEDITION.gruss, absender)}`;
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
  const zurueck = rueckkehrWoche(u);
  if (stand.woche === halbzeitWoche(u) && stand.woche < zurueck) {
    const absender = EXPEDITION.absender;
    const { unterwegs } = texteIn(stand, def);
    const s = schreibeBrief(stand, {
      art: 'unterwegs', absender, betreff: `Von unterwegs: ${def.name}`, text: brief(unterwegs, d, absender), aufnahmen: aufnahmen(sprichExpedition(unterwegs)),
      drachenId: d.id, folgen: [zurueckText(zurueck)],
    });
    return { stand: s, ereignisse: [{ art: 'expedition', text: fuelleText(EXPEDITION_TEXTE.brief, d, { expedition: def.name }), drachenId: d.id }] };
  }
  if (stand.woche < zurueck) return { stand, ereignisse: [] };
  return kehreZurueck(stand, u, d);
}

/**
 * Ein wildes Tier kommt mit (Erzeuger der Wildtiere wie beim Händler, eigener fester Strom je Expedition und Versuch).
 * Von einer Wildfang-Reise trägt es seltene Allele nach der Güte und seinen Höchsterlös.
 */
function bringeWildfang(
  stand: Spielstand, id: ExpeditionId, w: { readonly art: SpielArt; readonly alterWochen: number }, begleiter: Drache, guete: ExpeditionsGuete,
): { stand: Spielstand; zeile: string } {
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const neuId = `D${stand.naechsteNummer}`;
  const versuch = expeditionenVon(stand).erlebt[id]?.versuche ?? 0;
  const zufall = festerZufall(stand.zufall.seed, `wildfang:${id}:${versuch}`);
  const genotypen = def.wiederholbar
    ? selteneAllele(w.art, zufall, WILDFANGREISE.selteneAllele[guete], { loci: WILDFANGREISE.selteneLoci, seltenBis: WILDFANGREISE.seltenBis })
    : undefined;
  const wild = erzeugeWildDrache(w.art, zufall, {
    id: neuId, name: zufallsname(zufall), woche: stand.woche, alter: w.alterWochen, herkunft: 'markt',
    kennzeichen: `${WILDFANG.kennzeichenPraefix}-${idNummer(neuId)}`,
    bindung: WILDFANG.bindung, trainiert: WILDFANG.trainiertExpedition, erfahrung: WILDFANG.erfahrung,
    ...(genotypen ? { genotypen } : {}),
  });
  const tier: Drache = def.wiederholbar ? { ...wild, hoechsterloes: Math.floor(kostenVon(stand, def) * WILDFANGREISE.hoechsterloesAnteil) } : wild;
  const s: Spielstand = { ...stand, naechsteNummer: stand.naechsteNummer + 1, stammbaum: trageEin(stand.stammbaum, neuId) };
  const mitHerkunft = mitLebensbuch(tier, {
    woche: stand.woche, art: 'ankunft', text: `Als Wildfang von der Expedition „${def.name}“ mitgebracht, mit ${begleiter.rufname}.`,
  });
  return { stand: mitDrache(s, mitHerkunft), zeile: fuelleText(EXPEDITION_TEXTE.neuImStall, null, { name: tier.rufname }) };
}

/** Bindung je Güte aus der Bindung der Expedition: knapp die Hälfte, glänzend mehr. */
const BINDUNG_JE_GUETE = {
  knapp: (b: number) => b / 2,
  gelungen: (b: number) => b,
  glaenzend: (b: number) => b + EXPEDITION.glaenzendBindung,
} as const satisfies Readonly<Record<ExpeditionsGuete, (b: number) => number>>;

/** Mehr Erschöpfung bei knappem Ausgang. */
const ERSCHOEPFUNG_JE_GUETE = {
  knapp: EXPEDITION.erschoepfungErfolg + EXPEDITION.knappErschoepfung,
  gelungen: EXPEDITION.erschoepfungErfolg,
  glaenzend: EXPEDITION.erschoepfungErfolg,
} as const satisfies Readonly<Record<ExpeditionsGuete, number>>;

/**
 * Die Rückkehr: Ausgang und Güte aus dem eigenen Strom der Expedition und des Versuchs; Brief mit dem, woran es lag,
 * Lebensbuch, Bindung, Funde, bei glänzendem Ausgang die Zugabe, bei knappem mehr Erschöpfung.
 */
function kehreZurueck(stand: Spielstand, u: LaufendeExpedition, d0: Drache): { stand: Spielstand; ereignisse: Ereignis[] } {
  const id = u.expedition as ExpeditionId;
  const def: ExpeditionDef = EXPEDITIONEN[id];
  const e = expeditionenVon(stand);
  const alt = e.erlebt[id];
  const versuche = alt?.versuche ?? 0;
  const a0 = aussicht(stand, def, d0, u.wochen, versuche, u.antwort);
  const antwort = u.antwort ? REISE_ANTWORTEN[u.antwort] : null;
  const guete = gueteVon(festerZufall(stand.zufall.seed, `expedition:${id}:${versuche}`).zahl(), a0.chance, antwort?.glaenzendAnteil ?? EXPEDITION.glaenzendAnteil);
  let s = stand;
  let d = d0;
  const folgen: string[] = [];
  const bindung = tagesBindung(d, s.woche, guete === null ? EXPEDITION.bindungMisserfolg : BINDUNG_JE_GUETE[guete](def.erfolg.bindung));
  d = bindung.drache;
  if (guete !== null) folgen.push(fuelleText(EXPEDITION_TEXTE.ausgang, null, { guete: GUETE_NAMEN[guete] }));
  folgen.push(`Bindung +${zahlText(bindung.zuwachs)}`);
  const muede = guete === null ? EXPEDITION.erschoepfungMisserfolg : ERSCHOEPFUNG_JE_GUETE[guete];
  d = { ...d, erschoepfung: Math.min(1, Math.round((d.erschoepfung + muede) * 10000) / 10000) };
  d = mitLebensbuch(d, {
    woche: s.woche, art: 'expedition', bezug: `expedition:${id}`,
    text: guete !== null ? `Expedition „${def.name}“: ${GUETE_NAMEN[guete]}.` : `Expedition „${def.name}“: umgekehrt.`,
  });
  let zugabe = '';
  if (guete !== null) {
    const f: ExpeditionErfolgDef = def.erfolg;
    let a = s.ausfluege;
    for (const g of f.gegenstaende ?? []) {
      if (a.gegenstaende.includes(g)) continue;
      a = { ...a, gegenstaende: [...a.gegenstaende, g] };
      folgen.push(`Gefunden: ${GEGENSTAENDE[g].name}`);
    }
    if (f.geruecht && !a.geruechte.includes(f.geruecht)) {
      a = { ...a, geruechte: [...a.geruechte, f.geruecht] };
      folgen.push(neuesGeruechtZeile(a, lageVon(s), f.geruecht));
    }
    s = { ...s, ausfluege: a };
    if (f.besonderesFundstueck) {
      const r = nimmFundstueckAuf(s, f.besonderesFundstueck, d.id);
      s = r.stand;
      if (r.neu) d = mitLebensbuch(d, { woche: s.woche, art: 'fundstueck', text: `Fand ${BESONDERE_FUNDSTUECKE[f.besonderesFundstueck].name}.`, bezug: `expedition:${id}`, hort: { art: 'fundstueck', id: f.besonderesFundstueck } });
      folgen.push(r.zeile);
    }
    if (guete === 'glaenzend') {
      const z: ExpeditionZugabeDef = def.glanz;
      zugabe = z.text;
      if (z.fundstueck) {
        const andenken = HORTSTUECKE[z.fundstueck].text;
        d = mitLebensbuch(d, { woche: s.woche, art: 'fundstueck', text: `Fand ${andenken}.`, bezug: `expedition:${id}`, hort: { art: 'andenken', id: z.fundstueck } });
        folgen.push(fuelleText(EXPEDITION_TEXTE.hort, null, { fundstueck: andenken }));
      }
      if (z.gluecksbringer) {
        const r = nimmGluecksbringerAuf(mitDrache(s, d), z.gluecksbringer, d.id);
        s = r.stand;
        d = s.drachen[d.id]!;
        if (r.zeile) folgen.push(r.zeile);
      }
    }
    s = mitDrache(s, d);
    if (f.wildfang) {
      const r = bringeWildfang(s, id, f.wildfang, d, guete);
      s = r.stand;
      folgen.push(r.zeile);
    }
  } else if (!def.wiederholbar) {
    folgen.push(EXPEDITION_TEXTE.neuerVersuch);
  }
  if (def.wiederholbar) folgen.push(fuelleText(EXPEDITION_TEXTE.wiederAb, null, { woche: wocheText(s.woche + WILDFANGREISE.pauseWochen) }));
  const lag = woranEsLag(a0.posten, guete !== null);
  if (lag) folgen.push(lag);
  s = mitDrache(s, d);
  const erlebt: ErlebteExpedition = {
    versuche: versuche + 1, ersteWoche: alt?.ersteWoche ?? u.aufbruch, ersterDrache: alt?.ersterDrache ?? d.id,
    ...(guete !== null ? { gelungen: s.woche, guete } : alt?.gelungen !== undefined ? { gelungen: alt.gelungen, ...(alt.guete ? { guete: alt.guete } : {}) } : {}),
    ...(def.wiederholbar ? { zuletzt: s.woche } : {}),
    ...(def.wiederholbar && alt?.gelungen !== undefined ? { erstmalsGelungen: alt.erstmalsGelungen ?? alt.gelungen } : {}),
  };
  const jetzt = expeditionenVon(s);
  s = mitExpeditionen(s, { ...ohne(jetzt, u), erlebt: { ...jetzt.erlebt, [id]: erlebt } });
  const absender = EXPEDITION.absender;
  const texte = texteIn(s, def);
  const text = guete !== null ? `${texte.erfolg}${zugabe ? ` ${zugabe}` : ''}` : texte.misserfolg;
  const nachwort = antwort ? antwort.rueckkehr[guete !== null ? 'gelungen' : 'misslungen'] : '';
  s = schreibeBrief(s, {
    art: 'rueckkehr', absender, betreff: `Zurück: ${def.name}`, text: brief(nachwort ? `${text}\n\n${nachwort}` : text, d, absender), drachenId: d.id, folgen,
    aufnahmen: aufnahmen(guete !== null ? sprichExpedition(texte.erfolg, zugabe, nachwort) : sprichExpedition(texte.misserfolg, nachwort)),
  });
  const zeile = fuelleText(guete !== null ? EXPEDITION_TEXTE.gelungenZeile : EXPEDITION_TEXTE.misslungenZeile, d, { expedition: def.name });
  const ereignisse: Ereignis[] = [{ art: 'expedition', text: zeile, drachenId: d.id }];
  return { stand: s, ereignisse };
}
