/**
 * Zeit im Fluss (ADR 0013): Die Woche bleibt die Recheneinheit, aber nicht die Zugeinheit. „Weiter“ schließt Wochen
 * nacheinander ab, bis ein **Halt** erreicht ist, und liefert einen gebündelten Bericht über den Zeitraum.
 *
 * Ablauf eines Spielerzugs aus Sicht der App:
 *   1. Halt ansehen: `haltInfo(stand)` (warum gerade gehalten wird, wohin die App führt)
 *   2. entscheiden: nennen und starten, Ei wählen, Namen geben, Plan der Jahreszeit bestätigen, besondere Tage …
 *   3. `weiter(stand)` → `{ stand, bericht, halte, halt }`; „Nur eine Woche“: `naechsteWoche(stand)`
 *
 * Derselbe Anlass hält nur einmal: Was beim Druck auf „Weiter“ schon ansteht, gilt als gesehen
 * (`stand.zeit.gesehen`). Ein legebereites Weibchen hält deshalb einmal je Legepause, nicht jede Woche.
 * `weiter` ist genau eine Folge von `naechsteWoche`-Schritten bis zum ersten Halt.
 */
import { VORHABEN_TEXTE } from './daten/vorhaben.ts';
import { aktivesVorhaben } from './vorhaben.ts';
import { pruefeKeinAusflugOffen } from './besondere-tage.ts';
import { HALTE, HALT_TEXTE } from './daten/halte.ts';
import { DISZIPLIN } from './daten/wettbewerb.ts';
import { saisonSchluessel } from './drachenleben.ts';
import { offeneEntscheidungen } from './entscheidungen.ts';
import { festtagDerWoche } from './festtage.ts';
import { aufzaehlung,
  JAHRESZEIT_NAMEN, WOCHEN_JE_JAHR, fuelleText, idNummer, kalender, lebensphase,
  unterbringung,
} from './grundlagen.ts';
import { szenarioInfo } from './szenario.ts';
import { SZENARIO_TEXTE } from './daten/szenarien.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { RIVALEN_MIT_GESICHT, rivaleBegegnet, rivalenGestuet, zuechter, zuechterName } from './rivalen.ts';
import {
  type EreignisArt, type Finanzen, type Halt, type HaltArt, type Spielstand, Spielfehler, type Wochenbericht, type Zeitraum,
  type ZeitraumEreignis,
} from './typen.ts';
import { festtagErledigt, festtagNennbar, nennungen } from './wettbewerb.ts';
import { beendeWoche } from './woche.ts';

// ---------------------------------------------------------------- Anlässe

function halt(art: HaltArt, schluessel: string, text: string, ort: Halt['ort'], weiteres: Partial<Halt> = {}): Halt {
  return { art, schluessel, text, ort, entscheidung: false, dringend: false, ...weiteres };
}

/** Laufende Kosten je Woche im bisherigen Zeitraum (für die Geld-Warnung), 0 ohne abgeschlossene Woche. */
function ausgabenJeWoche(stand: Spielstand): number {
  const z = stand.zeit.zeitraum;
  return z.wochen > 0 ? z.finanzen.ausgaben / z.wochen : 0;
}

/** Anlässe, die im Zustand liegen (Festtag, Jahreszeit, offene Entscheidungen, Geld, Notunterbringung). */
function zustandsHalte(stand: Spielstand, ausgaben: number): Halt[] {
  const liste: Halt[] = [];
  const k = kalender(stand.woche);
  const saison = saisonSchluessel(stand.woche);

  // Beginn einer Jahreszeit: ein Vorhaben wählen.
  if ((k.wocheImJahr - 1) % (WOCHEN_JE_JAHR / 4) === 0) {
    const vorlage = k.wocheImJahr === 1 ? HALT_TEXTE.neuesJahr : HALT_TEXTE.jahreszeit;
    const text = fuelleText(vorlage, null, { jahreszeit: JAHRESZEIT_NAMEN[k.jahreszeit], jahr: String(k.jahr) });
    liste.push(halt('jahreszeit', `jahreszeit:${saison}`, text, 'jahreszeitplan', { entscheidung: true }));
  }

  // Festtag: nur, wenn mindestens ein eigener Drache starten könnte.
  const f = festtagDerWoche(stand, stand.woche);
  if (f) {
    const genannt = nennungen(stand, f.id).starts.length > 0;
    if (genannt || festtagNennbar(stand, f.id)) {
      const text = f.meisterschaft
        ? fuelleText(HALT_TEXTE.meisterschaft, null, { festtag: f.name, meisterschaft: DISZIPLIN[f.meisterschaft].meisterschaft })
        : fuelleText(HALT_TEXTE.festtag, null, { festtag: f.name });
      liste.push(halt('festtag', `festtag:${f.id}`, text, 'anschlagbrett', { festtagId: f.id, entscheidung: true, dringend: true }));
    }
  }

  // Offene Entscheidungen (Block Zucht).
  for (const e of offeneEntscheidungen(stand)) {
    switch (e.art) {
      case 'eiLagert':
        // In der letzten Woche hält das Ei noch einmal, auch wenn der Spieler es schon gesehen hat: Danach ist es weg.
        liste.push(halt('gelege', `ei:${e.bezug}${e.dringend ? ':dringend' : ''}`, e.text, 'bruthaus', { eiId: e.bezug, entscheidung: true, dringend: e.dringend }));
        break;
      case 'namenGeben': {
        const d = stand.drachen[e.bezug];
        const ort = d && lebensphase(d, stand.woche) === 'schluepfling' ? 'bruthaus' : d?.kinderstube ? 'kinderstube' : 'box';
        liste.push(halt('namenGeben', `name:${e.bezug}`, e.text, ort, { drachenId: e.bezug, entscheidung: true }));
        break;
      }
      case 'kinderstube':
        liste.push(halt('kinderstube', `kinderstube:${e.bezug}`, e.text, 'kinderstube', { drachenId: e.bezug, entscheidung: true, dringend: e.dringend }));
        break;
      case 'verpaarung': {
        // Einmal je Legepause: Der Anlass hängt am letzten Gelege.
        const d = stand.drachen[e.bezug];
        liste.push(halt('verpaarung', `verpaarung:${e.bezug}:${d?.letztesGelege ?? 'nie'}`, e.text, 'box', { drachenId: e.bezug, entscheidung: true }));
        break;
      }
      case 'zuchtbuch':
        liste.push(halt('brief', `zuchtbuch:${e.bezug}`, e.text, 'post', { briefId: e.bezug, entscheidung: true }));
        break;
      case 'farbschlag':
        liste.push(halt('farbschlag', `farbschlag:${e.bezug}`, e.text, 'verbandshaus', { entscheidung: true }));
        break;
      case 'reisefrage':
        liste.push(halt('brief', `reisefrage:${e.bezug}`, e.text, 'post', { briefId: e.bezug, entscheidung: true }));
        break;
      default:
        e.art satisfies never;
    }
  }

  // Warnungen im Zustand: Geld und Notunterbringung (je einmal je Jahreszeit).
  if (ausgaben > 0 && stand.gestuet.geld < HALTE.geldWochen * ausgaben) {
    liste.push(halt('warnung', `warnung:geld:${saison}`, fuelleText(HALT_TEXTE.geld, null, { geld: String(Math.round(stand.gestuet.geld)) }), 'kontor', { dringend: true }));
  }
  const not = unterbringung(stand).notunterbringung;
  if (not.length > 0) {
    const d = stand.drachen[not[0]!];
    liste.push(halt('warnung', `warnung:not:${saison}`, fuelleText(HALT_TEXTE.notunterbringung, d ?? null), 'stall', { drachenId: not[0]!, dringend: true }));
  }
  return liste;
}

/** Anlässe aus der eben abgeschlossenen Woche (Vergleich vorher/nachher und Ereignisse). */
function ereignisHalte(vorher: Spielstand, nachher: Spielstand, bericht: Wochenbericht): Halt[] {
  const liste: Halt[] = [];
  const saison = saisonSchluessel(vorher.woche);
  const neueBriefe = nachher.post.filter((b) => !vorher.post.some((x) => x.id === b.id));

  for (const id of Object.keys(nachher.drachen).sort((a, b) => idNummer(a) - idNummer(b))) {
    const v = vorher.drachen[id];
    const n = nachher.drachen[id]!;
    if (!v) continue;
    const warEigen = v.status === 'stall' || v.status === 'ruhestand';
    if (!warEigen) continue;
    if (n.status === 'verabschiedet') {
      const brief = neueBriefe.find((b) => b.art === 'abschied' && b.drachenId === id);
      const endet = nachher.zuwendung.entfallen?.ziel === id;
      const text = `${fuelleText(HALT_TEXTE.abschied, n)}${endet ? ` ${VORHABEN_TEXTE.hoert}` : ''}`;
      liste.push(halt('abschied', `abschied:${id}`, text, 'post', { drachenId: id, ...(brief ? { briefId: brief.id } : {}) }));
      continue;
    }
    // Reine Routine-Phasenwechsel (Jungdrache, Halbstarker, Erwachsen, Alt, Zuchtreif) stoppen „Weiter“ nicht mehr,
    // sondern erscheinen im Wochenbericht (ADR 0037).
  }
  for (const e of bericht.ereignisse) {
    if (e.art === 'schlupf' && e.drachenId) liste.push(halt('schlupf', `schlupf:${e.drachenId}`, e.text, 'bruthaus', { drachenId: e.drachenId }));
    if (e.art === 'taubesEi' && e.eiId) liste.push(halt('schlupf', `taub:${e.eiId}`, e.text, 'bruthaus'));
    if ((e.art === 'warnung' || e.art === 'mangel') && e.drachenId) {
      liste.push(halt('warnung', `warnung:${e.drachenId}:${saison}`, e.text, 'box', { drachenId: e.drachenId, dringend: true }));
    }
    if (e.art === 'insolvenz') liste.push(halt('warnung', `warnung:goenner:${saison}`, e.text, 'kontor', { dringend: true }));
  }
  for (const b of neueBriefe.filter((x) => x.art === 'rueckkehr')) {
    const d = b.drachenId ? nachher.drachen[b.drachenId] : undefined;
    liste.push(halt('rueckkehr', `rueckkehr:${b.id}`, fuelleText(HALT_TEXTE.rueckkehr, d ?? null), 'post', {
      briefId: b.id, ...(b.drachenId ? { drachenId: b.drachenId } : {}),
    }));
  }
  for (const b of neueBriefe.filter((x) => x.art === 'bindungsmoment')) {
    const d = b.drachenId ? nachher.drachen[b.drachenId] : undefined;
    const m = d?.bindungsmomente?.find((x) => x.briefId === b.id);
    const stufe = m?.stufe === 'seelenband' ? 'Seelenband' : 'Verbunden';
    liste.push(halt('bindungsmoment', `moment:${b.id}`, fuelleText(HALT_TEXTE.bindungsmoment, d ?? null, { stufe }), 'post', {
      briefId: b.id, ...(b.drachenId ? { drachenId: b.drachenId } : {}),
    }));
  }
  for (const b of neueBriefe.filter((x) => x.art === 'ehreneinladung')) {
    liste.push(halt('brief', `brief:${b.id}`, `${b.betreff}.`, 'post', { briefId: b.id, ...(b.drachenId ? { drachenId: b.drachenId } : {}) }));
  }
  for (const b of neueBriefe.filter((x) => x.art === 'auftrag' || x.art === 'deckanfrage')) {
    liste.push(halt('brief', `brief:${b.id}`, `${b.betreff}.`, 'post', {
      briefId: b.id, entscheidung: true, ...(b.drachenId ? { drachenId: b.drachenId } : {}),
    }));
  }
  for (const id of RIVALEN_MIT_GESICHT) {
    if (!rivaleBegegnet(vorher, id) && rivaleBegegnet(nachher, id)) {
      const text = fuelleText(HALT_TEXTE.rivalenBegegnung, null, { zuechter: zuechterName(zuechter(id)!), gestuet: rivalenGestuet(id) });
      liste.push(halt('rivalenBegegnung', `rivale:${id}`, text, 'rivale', { rivaleId: id }));
    }
  }
  const szenario = szenarioInfo(nachher);
  if (szenario?.ausgang && !vorher.szenario?.ausgang) {
    const vorlage = { geschafft: SZENARIO_TEXTE.haltGeschafft, verfehlt: SZENARIO_TEXTE.haltVerfehlt }[szenario.ausgang.art];
    liste.push(halt('szenario', `szenario:${szenario.id}`, fuelleText(vorlage, null, { name: szenario.name }), 'szenario'));
  }
  return liste;
}

/** Je Schlüssel nur ein Halt, wichtigste zuerst. */
function geordnet(halte: readonly Halt[]): Halt[] {
  const einmal = new Map<string, Halt>();
  for (const h of halte) if (!einmal.has(h.schluessel)) einmal.set(h.schluessel, h);
  return [...einmal.values()].sort((a, b) => HALTE.rang[a.art] - HALTE.rang[b.art]);
}

/** Merkt Anlässe als gesehen und vergisst lange vergangene. */
function merke(stand: Spielstand, halte: readonly Halt[]): Spielstand {
  const gesehen: Record<string, number> = {};
  for (const [k, w] of Object.entries(stand.zeit.gesehen)) if (w >= stand.woche - HALTE.gedaechtnisWochen) gesehen[k] = w;
  for (const h of halte) gesehen[h.schluessel] = stand.woche;
  return { ...stand, zeit: { ...stand.zeit, gesehen } };
}

/**
 * Halte des Spielstarts bzw. nach dem Laden: Was jetzt ansteht, gilt als gesehen und wird als aktueller Halt
 * gemerkt (z. B. der Beginn des ersten Frühlings mit dem Plan der Zuwendung).
 */
export function starteZeit(stand: Spielstand): Spielstand {
  const halte = geordnet(zustandsHalte(stand, ausgabenJeWoche(stand)));
  const s = merke(stand, halte);
  return { ...s, zeit: { ...s.zeit, halte } };
}

// ---------------------------------------------------------------- Brief über den Zeitraum

/** Leerer Zeitraum ab einer Woche. */
export function leererZeitraum(woche: number, kontostand: number): Zeitraum {
  return {
    von: woche, wochen: 0, ereignisse: [],
    finanzen: { futter: 0, unterhalt: 0, personal: 0, notunterbringung: 0, verbandsgebuehr: 0, ausgaben: 0, kontostand },
  };
}

function zeitraumBetreff(z: Zeitraum): string {
  const a = kalender(z.von);
  const b = kalender(z.von + Math.max(1, z.wochen) - 1);
  if (z.wochen <= 1) return `Bericht zur Woche ${a.wocheImJahr}, Jahr ${a.jahr}`;
  if (a.jahr === b.jahr) return `Bericht für die Wochen ${a.wocheImJahr}–${b.wocheImJahr}, Jahr ${a.jahr}`;
  return `Bericht von Woche ${a.wocheImJahr}, Jahr ${a.jahr}, bis Woche ${b.wocheImJahr}, Jahr ${b.jahr}`;
}

/**
 * Reihenfolge im Bericht: Wichtiges zuerst (kleiner = weiter oben). Vollständig, damit jede neue Ereignisart einen
 * bewusst gewählten Rang bekommt; `jahreszeit` und `kosten` kommen nicht in den Bericht.
 */
const BERICHT_RANG = {
  insolvenz: 0, warnung: 1, mangel: 1, abschied: 2, schlupf: 3, taubesEi: 3, eiVerfallen: 3, mutation: 3, bindung: 4,
  wettbewerb: 5, lehrauftrag: 5, personal: 5, phasenwechsel: 6, kinderstube: 6, schlupfbrief: 7, zuchtbuch: 7, eiAbgegeben: 8, neuesJahr: 9,
  besondererTag: 10, vorhaben: 8, entdeckung: 11, notizbuch: 12, markt: 13, jahreszeit: 99, kosten: 99, expedition: 4, werkbank: 10,
  blessur: 4, auftrag: 6, deckdienst: 6, besuch: 10,
} as const satisfies Readonly<Record<EreignisArt, number>>;

/** Höchstzahl der Zeilen im Bericht; der Rest wird als „noch N Neuigkeiten“ zusammengefasst. */
const BERICHT_ZEILEN_MAX = 6;

/**
 * Zeilen des Berichts (ADR 0016): wenige kurze Zeilen, Wichtiges zuerst, Gleichartiges zusammengefasst – gleiche
 * Zeilen einmal, Neues im Zuchtnotizbuch und viele Entdeckungen je eine Zeile, der Händler nur einmal.
 */
function berichtZeilen(stand: Spielstand, ereignisse: readonly ZeitraumEreignis[]): string[] {
  const rufname = (id: string | undefined) => {
    const d = id ? stand.drachen[id] : undefined;
    return d ? (d.benannt ? d.rufname : d.name) : undefined;
  };
  const relevant = ereignisse.filter((e) => e.art !== 'jahreszeit' && e.art !== 'kosten');
  const zeilen: { rang: number; text: string }[] = [];
  const rang = (e: ZeitraumEreignis) => BERICHT_RANG[e.art];
  const dazu = (r: number, text: string) => {
    if (!zeilen.some((z) => z.text === text)) zeilen.push({ rang: r, text });
  };
  const notizbuch = [...new Set(relevant.filter((e) => e.art === 'notizbuch').map((e) => rufname(e.drachenId)).filter((n) => n !== undefined))];
  const entdeckungen = relevant.filter((e) => e.art === 'entdeckung');
  const markt = relevant.filter((e) => e.art === 'markt');
  for (const e of relevant) {
    if (e.art === 'notizbuch' || e.art === 'markt' || (e.art === 'entdeckung' && entdeckungen.length > 2)) continue;
    dazu(rang(e), e.text);
  }
  if (entdeckungen.length > 2) {
    const namen = [...new Set(entdeckungen.map((e) => rufname(e.drachenId)).filter((n) => n !== undefined))];
    dazu(BERICHT_RANG.entdeckung!, namen.length > 0 ? `Du lernst ${aufzaehlung(namen)} besser kennen.` : 'Du lernst deine Drachen besser kennen.');
  }
  if (notizbuch.length > 0) dazu(BERICHT_RANG.notizbuch!, `Neues im Zuchtnotizbuch über ${aufzaehlung(notizbuch)}.`);
  if (markt.length > 0) dazu(BERICHT_RANG.markt!, markt[markt.length - 1]!.text);
  const geordnet = zeilen.map((z, i) => ({ ...z, i })).sort((a, b) => a.rang - b.rang || a.i - b.i).map((z) => z.text);
  if (geordnet.length <= BERICHT_ZEILEN_MAX) return geordnet;
  const rest = geordnet.length - (BERICHT_ZEILEN_MAX - 1);
  return [...geordnet.slice(0, BERICHT_ZEILEN_MAX - 1), `Dazu ${rest} kleinere Neuigkeiten.`];
}

/**
 * Schreibt den Brief des Stallburschen über den Zeitraum seit dem letzten Halt und beginnt einen neuen Zeitraum.
 * Text: kurze Zeilen über das Geschehene; Ausgaben und Truhe stehen in den Folgen. Was jetzt ansteht, zeigt die App
 * über `haltInfo` (`halte` bleibt Teil der Signatur).
 */
function schreibeZeitraumbrief(stand: Spielstand, _halte: readonly Halt[]): { stand: Spielstand; briefId: string } {
  const z = stand.zeit.zeitraum;
  const f = z.finanzen;
  const zeilen = berichtZeilen(stand, z.ereignisse);
  if (aktivesVorhaben(stand) === null) zeilen.push(HALT_TEXTE.keinVorhaben);
  const text = zeilen.length > 0
    ? zeilen.map((x) => `– ${x}`).join('\n')
    : `${z.wochen > 1 ? 'Ruhige Wochen' : 'Eine ruhige Woche'} im Gestüt.`;
  const folgen = [`Ausgaben ${Math.round(f.ausgaben)} Gold`, `In der Truhe ${Math.round(stand.gestuet.geld)} Gold`];
  const s = schreibeBrief(stand, { art: 'zeitraum', absender: ABSENDER.stallbursche, betreff: zeitraumBetreff(z), text, folgen });
  const briefId = s.post[s.post.length - 1]!.id;
  return { stand: { ...s, zeit: { ...s.zeit, zeitraum: leererZeitraum(s.woche, s.gestuet.geld) } }, briefId };
}

// ---------------------------------------------------------------- Weiter

/** Bericht über den Zeitraum seit dem letzten Halt (bis jetzt). */
export interface Zeitraumbericht {
  /** Erste Woche des Zeitraums (absolut). */
  readonly von: number;
  /** Aktuelle Woche nach dem Zeitraum. */
  readonly bis: number;
  /** Abgeschlossene Wochen seit dem letzten Halt. */
  readonly wochen: number;
  readonly ereignisse: readonly ZeitraumEreignis[];
  readonly finanzen: Finanzen;
  /** Die Wochenberichte dieses Aufrufs (`weiter` bzw. `naechsteWoche`). */
  readonly wochenberichte: readonly Wochenbericht[];
  /** Brief über den Zeitraum (nur beim Halt geschrieben), sonst `null`. */
  readonly briefId: string | null;
}

export interface WeiterErgebnis {
  readonly stand: Spielstand;
  readonly bericht: Zeitraumbericht;
  /** Alle neuen Halte, wichtigste zuerst; leer, wenn ohne Halt (Einzelschritt, Höchstzahl an Wochen). */
  readonly halte: readonly Halt[];
  /** Der wichtigste Halt oder `null`. */
  readonly halt: Halt | null;
}

/** Prüft „Weiter“ bzw. „Nur eine Woche“; Grund oder `null`. */
export function pruefeWeiter(stand: Spielstand): string | null {
  return pruefeKeinAusflugOffen(stand);
}

/**
 * Ein Einzelschritt („Nur eine Woche weiter“): schließt eine Woche ab. Gibt es danach einen neuen Anlass, hält das
 * Spiel: Es schreibt den Brief über den Zeitraum seit dem letzten Halt und merkt die Halte (`haltInfo`).
 */
export function naechsteWoche(stand: Spielstand): WeiterErgebnis {
  const grund = pruefeWeiter(stand);
  if (grund) throw new Spielfehler('weiterNichtMoeglich', grund);
  // Was der Spieler gerade sieht, gilt als gesehen.
  const s0 = merke(stand, zustandsHalte(stand, ausgabenJeWoche(stand)));
  const r = beendeWoche(s0);
  const kandidaten = geordnet([...zustandsHalte(r.stand, r.bericht.finanzen.ausgaben), ...ereignisHalte(s0, r.stand, r.bericht)]);
  const halte = kandidaten.filter((h) => !(h.schluessel in s0.zeit.gesehen));
  let s = merke(r.stand, kandidaten);
  const z = s.zeit.zeitraum;
  let briefId: string | null = null;
  if (halte.length > 0) {
    const b = schreibeZeitraumbrief(s, halte);
    s = b.stand;
    briefId = b.briefId;
  }
  s = { ...s, zeit: { ...s.zeit, halte } };
  return {
    stand: s,
    bericht: { von: z.von, bis: s.woche, wochen: z.wochen, ereignisse: z.ereignisse, finanzen: z.finanzen, wochenberichte: [r.bericht], briefId },
    halte, halt: halte[0] ?? null,
  };
}

export interface WeiterOptionen {
  /** Höchstens so viele Wochen (Standard `HALTE.maxWochen`); spätestens die nächste Jahreszeit hält ohnehin. */
  readonly maxWochen?: number;
}

/**
 * „Weiter“: schließt Wochen ab, bis ein Halt erreicht ist (genau eine Folge von `naechsteWoche`). Liefert den
 * gebündelten Bericht über den Zeitraum seit dem letzten Halt, die neuen Halte und den Brief über den Zeitraum.
 */
export function weiter(stand: Spielstand, optionen: WeiterOptionen = {}): WeiterErgebnis {
  const max = Math.max(1, optionen.maxWochen ?? HALTE.maxWochen);
  let r = naechsteWoche(stand);
  const wochenberichte = [...r.bericht.wochenberichte];
  for (let i = 1; i < max && r.halte.length === 0; i++) {
    r = naechsteWoche(r.stand);
    wochenberichte.push(...r.bericht.wochenberichte);
  }
  return { ...r, bericht: { ...r.bericht, wochenberichte } };
}

// ---------------------------------------------------------------- Abfrage

export interface HaltEintrag extends Halt {
  /** Entscheidung schon getroffen bzw. Anlass vorbei (z. B. Name gegeben, Plan bestätigt). Nachrichten: immer `false`. */
  readonly erledigt: boolean;
}

export interface HaltInfo {
  /** Aktuelle Woche. */
  readonly woche: number;
  /** Die Halte des letzten Anhaltens, wichtigste zuerst. */
  readonly halte: readonly HaltEintrag[];
  /** Der wichtigste noch offene Halt (Entscheidung nicht erledigt; sonst die erste Nachricht) oder `null`. */
  readonly halt: HaltEintrag | null;
  /** Bisheriger Zeitraum seit dem letzten Halt (bei Einzelschritten ohne Halt wächst er). */
  readonly zeitraum: Zeitraum;
}

/**
 * Lieferauftrag oder Deckanfrage zu einem Brief. Ihr Halt entsteht aus dem neuen Brief, nicht aus dem Zustand; erledigt
 * ist er erst, wenn das Angebot beantwortet oder abgelaufen ist.
 */
function anfrageZumBrief(stand: Spielstand, briefId: string): { readonly status: string } | undefined {
  const a = stand.auftraege;
  return a.lieferauftraege.find((x) => x.briefId === briefId) ?? a.deckanfragen.find((x) => x.briefId === briefId);
}

/** Warum gerade gehalten wird – auch nach dem Laden. Die App führt über `ort` und die IDs an den richtigen Ort. */
export function haltInfo(stand: Spielstand): HaltInfo {
  const aktuell = new Set(zustandsHalte(stand, ausgabenJeWoche(stand)).map((h) => h.schluessel));
  const halte = stand.zeit.halte.map((h): HaltEintrag => {
    if (!h.entscheidung) return { ...h, erledigt: false };
    if (h.art === 'jahreszeit') return { ...h, erledigt: !aktuell.has(h.schluessel) || aktivesVorhaben(stand) !== null };
    if (h.art === 'festtag' && h.festtagId) return { ...h, erledigt: !aktuell.has(h.schluessel) || festtagErledigt(stand, h.festtagId) };
    const anfrage = h.briefId ? anfrageZumBrief(stand, h.briefId) : undefined;
    if (anfrage) return { ...h, erledigt: anfrage.status !== 'offen' };
    return { ...h, erledigt: !aktuell.has(h.schluessel) };
  });
  return {
    woche: stand.woche, halte, halt: halte.find((h) => h.entscheidung && !h.erledigt) ?? halte.find((h) => !h.entscheidung) ?? null,
    zeitraum: stand.zeit.zeitraum,
  };
}
