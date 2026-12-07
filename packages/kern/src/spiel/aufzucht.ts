/**
 * Fütterung, Wachstum und Training (aufzucht.md), vereinfacht:
 * - Ausprägung = Potenzial · Entwicklung. Wachstum hebt die Entwicklung bis 0,7 (Reife),
 *   Training darüber hinaus bis 1; je näher am Potenzial, desto langsamer. Intelligenz = Lernrate.
 * - Futterpläne liefern Nährstoffe; Mangel bremst, im kritischen Wachstumsfenster
 *   (Schlüpfling, Jungdrache) sinkt die Endgröße dauerhaft. Überschuss macht dick.
 * - Training in der gewählten Disziplin (`Drache.training`, ADR 0039; durch Personal) bringt auch etwas Erfahrung.
 *   Ein eigenes „Selbst trainieren“ als Schwerpunkt gibt es seit ADR 0037 nicht mehr.
 */
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import { AUFNAHME, AUFZUCHT, BEDARF, FUTTER, NAEHRSTOFF_JE_ATTRIBUT, TRAINING } from './daten/aufzucht.ts';
import type { Stellwerte } from './daten/schwierigkeit.ts';
import { futterpreis } from './stellwerte.ts';
import { EIGENHEITEN_ZUWEISUNG, ERFAHRUNG } from './daten/drachenleben.ts';
import { erfahrungsZuwachs, mitErfahrung } from './drachenleben.ts';
import { anlagenStufe, eigenerDrache, istEigen, kalender, mitDrache, neueId, reifeZiel } from './grundlagen.ts';
import { ANLAGE_DER_DISZIPLIN, GEBAEUDE } from './daten/wirtschaft.ts';
import {
  DISZIPLINEN, type Disziplin, type Drache, type Ereignis, type FutterId, type Jahreszeit, LEISTUNGSATTRIBUTE, type Lebensphase,
  type Leistungsattribut, type Naehrstoff, type Plan, type Spielstand, Spielfehler, type TrainingsWahl,
} from './typen.ts';

const NAEHRSTOFFE: readonly Naehrstoff[] = ['protein', 'fett', 'mineralien', 'pigmente', 'element'];

export interface Versorgung {
  /** Deckung des Bedarfs je Nährstoff (1 = genau gedeckt). */
  readonly deckung: Readonly<Record<Naehrstoff, number>>;
  /** Allgemeine Versorgung 0–1 (Protein, Fett, Mineralien). */
  readonly gesamt: number;
  /** Futterkosten je Woche (Futterpreise nach dem Grad, `stellwerte`). */
  readonly kosten: number;
}

/**
 * Versorgung eines Tieres mit einem Plan in einer Lebensphase und Jahreszeit; `w` aus `stellwerte(stand)`. `trainiert`:
 * Training erhöht den Bedarf an Protein und Fett (`AUFZUCHT.trainingsBedarf`).
 */
export function versorgung(plan: Plan, phase: Lebensphase, jahreszeit: Jahreszeit, w: Stellwerte, trainiert: boolean): Versorgung {
  const aufnahme = AUFNAHME[phase];
  const zufuhr = Object.fromEntries(NAEHRSTOFFE.map((n) => [n, 0])) as Record<Naehrstoff, number>;
  let kosten = 0;
  for (const [id, portionen] of Object.entries(plan.futter) as [FutterId, number][]) {
    const f = FUTTER[id];
    for (const n of NAEHRSTOFFE) zufuhr[n] += portionen * f.naehrstoffe[n] * aufnahme;
    kosten += futterpreis(w, id, jahreszeit, portionen) * aufnahme;
  }
  const training = trainiert && trainingsFaktor(phase) > 0;
  const deckung = {} as Record<Naehrstoff, number>;
  for (const n of NAEHRSTOFFE) {
    const bedarf = BEDARF[phase][n] * (training && (n === 'protein' || n === 'fett') ? AUFZUCHT.trainingsBedarf : 1);
    deckung[n] = bedarf > 0 ? zufuhr[n] / bedarf : 1;
  }
  const gesamt = (Math.min(1, deckung.protein) + Math.min(1, deckung.fett) + Math.min(1, deckung.mineralien)) / 3;
  return { deckung, gesamt, kosten: Math.round(kosten * 10) / 10 };
}

/** Trainingswirkung je Lebensphase: Jungdrachen erstes Training, Halbstarke und Adulte voll. */
export function trainingsFaktor(phase: Lebensphase): number {
  return phase === 'schluepfling' ? 0 : phase === 'jungdrache' || phase === 'alt' ? 0.5 : 1;
}

export interface Wochenentwicklung {
  readonly drache: Drache;
  readonly kosten: number;
  readonly ereignisse: readonly Ereignis[];
  /** Zustände der Woche für die Stimmung. */
  readonly zustand: { readonly uebertrainiert: boolean; readonly verdauung: boolean; readonly abwechslung: boolean; readonly trainiert: boolean };
}

export interface EntwicklungsOptionen {
  /** Faktor auf den Trainingsfortschritt (Coach, Eigenheiten, Mentoren, Talentspäher); Standard 1. */
  readonly trainingsFaktor?: number;
  /** Faktor auf die Erschöpfung durch Training (z. B. Faulpelz); Standard 1. */
  readonly erschoepfungsFaktor?: number;
  /** Faktor auf die wöchentliche Erholung in Ruhewochen (z. B. Tierärztin); Standard 1. */
  readonly erholungsFaktor?: number;
  /** Faktor auf Endgrößen-Mangelverluste in der Jugend (z. B. Anatomin); Standard 1. */
  readonly mangelFaktor?: number;
  /** Wöchentlicher Glanz-Bonus (z. B. Farbkundler); Standard 0. */
  readonly glanzBonus?: number;
  /** Wöchentlicher Präsentations-Bonus (z. B. Farbkundler); Standard 0. */
  readonly praesentationBonus?: number;
  /** Kein Wochentraining (z. B. Ruhestand). */
  readonly ohneTraining?: boolean;
}

/**
 * Legt das Personal diese Woche eine Ruhewoche ein? Es pausiert das Wochentraining, bevor eine weitere
 * Trainingswoche den Drachen erschöpfen würde (`AUFZUCHT.planPauseAb`).
 */
export function istRuhewoche(erschoepfung: number, erschoepfungsFaktor: number): boolean {
  return erschoepfung + AUFZUCHT.erschoepfungJeTraining * erschoepfungsFaktor >= AUFZUCHT.planPauseAb;
}

/** Lernrate aus Intelligenz, Phase, Übertraining und Versorgung. */
function lernrate(ph: Phaenotyp, phase: Lebensphase, uebertrainiert: boolean, versorgung: number): number {
  return (0.6 + (0.8 * ph.potenzial.intelligenz) / 100) * trainingsFaktor(phase) * (uebertrainiert ? 0.3 : 1) * Math.max(0.5, versorgung);
}

/** Eine Trainingseinheit: hebt die Entwicklung der Disziplin-Attribute bis zum Potenzial, Schau zusätzlich die Präsentation. */
export function trainingsSchritt(
  entwicklung: Readonly<Record<Leistungsattribut, number>>, praesentation: number, disziplin: Disziplin, lern: number,
): { entwicklung: Record<Leistungsattribut, number>; praesentation: number } {
  const t = TRAINING[disziplin];
  const neu = { ...entwicklung } as Record<Leistungsattribut, number>;
  for (const [a, w] of Object.entries(t.attribute) as [Leistungsattribut, number][]) {
    neu[a] = Math.min(1, neu[a] + AUFZUCHT.trainingK * lern * w * (1 - neu[a]));
  }
  return { entwicklung: neu, praesentation: Math.min(1, praesentation + 0.08 * lern * t.praesentation * (1 - praesentation)) };
}

/** Disziplin, die ein Drache nach seiner Wahl trainiert (`null` ohne Training). */
export function trainingsDisziplin(d: Pick<Drache, 'training'>): Disziplin | null {
  return d.training === 'keins' ? null : d.training;
}

/** Eine Woche Fütterung, Wachstum und Training (Wahl am Drachen, ADR 0039) für einen Drachen. */
export function entwickleDrache(
  d: Drache, plan: Plan, phase: Lebensphase, woche: number, ph: Phaenotyp, w: Stellwerte, optionen: EntwicklungsOptionen = {},
): Wochenentwicklung {
  const { jahreszeit } = kalender(woche);
  const disziplin = trainingsDisziplin(d);
  const v = versorgung(plan, phase, jahreszeit, w, disziplin !== null && !optionen.ohneTraining);
  const c = v.deckung;
  const ereignisse: Ereignis[] = [];
  const alter = woche + 1 - d.geschluepft;
  const ziel = reifeZiel(alter);
  const elementZiel = 0.85 + 0.15 * Math.min(1, c.element);

  // Wachstum bis zur Reife; Odem-Anlagen brauchen Elementarstoff.
  let entwicklung = { ...d.entwicklung } as Record<Leistungsattribut, number>;
  for (const a of LEISTUNGSATTRIBUTE) {
    const naehrstoff = NAEHRSTOFF_JE_ATTRIBUT[a];
    const n = naehrstoff ? Math.min(1, c[naehrstoff]) * v.gesamt : v.gesamt;
    const z = a === 'odemKraft' || a === 'odemReichweite' ? ziel * elementZiel : ziel;
    if (entwicklung[a] < z) entwicklung[a] += Math.min(z - entwicklung[a], AUFZUCHT.wachstumJeWoche) * n;
  }

  // Training über die Reife hinaus.
  let erschoepfung = d.erschoepfung;
  let praesentation = d.praesentation;
  let erfahrungAusTraining = 0;
  // Das Personal trainiert die gewählte Disziplin und legt von selbst eine Ruhewoche ein, bevor der Drache erschöpft wäre.
  // Überanstrengung entsteht deshalb nur durch eigenes Training, Technik-Tage, Ausflüge oder Bauchweh.
  const zuwachs = AUFZUCHT.erschoepfungJeTraining * (optionen.erschoepfungsFaktor ?? 1);
  const ruhewoche = istRuhewoche(erschoepfung, optionen.erschoepfungsFaktor ?? 1);
  const training = optionen.ohneTraining || ruhewoche ? null : disziplin;
  const tf = training ? trainingsFaktor(phase) : 0;
  const uebertrainiert = erschoepfung >= AUFZUCHT.uebertraining;
  if (uebertrainiert) {
    ereignisse.push({ art: 'warnung', text: `${d.benannt ? d.rufname : d.name} ist überanstrengt und ruht diese Woche.`, drachenId: d.id });
  }
  if (training && tf > 0) {
    const lern = lernrate(ph, phase, false, v.gesamt) * (optionen.trainingsFaktor ?? 1);
    const r = trainingsSchritt(entwicklung, praesentation, training, lern);
    entwicklung = r.entwicklung;
    praesentation = r.praesentation;
    erschoepfung = Math.min(1, erschoepfung + zuwachs);
    erfahrungAusTraining = erfahrungsZuwachs(d.erfahrung[training], ERFAHRUNG.jeTrainingswoche);
  } else {
    erschoepfung = Math.max(0, erschoepfung - AUFZUCHT.erholungJeWoche * (optionen.erholungsFaktor ?? 1));
    praesentation = Math.max(0, praesentation - 0.01);
    for (const a of LEISTUNGSATTRIBUTE) {
      if (entwicklung[a] > AUFZUCHT.reifeOhneTraining && alter >= AUFZUCHT.reifeWochen) {
        entwicklung[a] = Math.max(AUFZUCHT.reifeOhneTraining, entwicklung[a] - AUFZUCHT.trainingsAbbau);
      }
    }
  }

  // Kritisches Wachstumsfenster: Mangel kostet dauerhaft Endgröße (Anatomin mindert den Verlust).
  let endgroesse = d.endgroesse;
  const mangel = Math.min(c.protein, v.gesamt);
  if ((phase === 'schluepfling' || phase === 'jungdrache') && mangel < AUFZUCHT.mangelSchwelle) {
    const verlust = ((AUFZUCHT.endgroesseVerlust * (AUFZUCHT.mangelSchwelle - mangel)) / AUFZUCHT.mangelSchwelle) * (optionen.mangelFaktor ?? 1);
    endgroesse = Math.max(AUFZUCHT.endgroesseMin, endgroesse - verlust);
    ereignisse.push({ art: 'mangel', text: `${d.benannt ? d.rufname : d.name} ist unterversorgt und bleibt kleiner.`, drachenId: d.id });
  }

  // Überschuss → Übergewicht; zu viel Elementarstoff → Verdauungsprobleme.
  const ueberschuss = (c.protein + c.fett) / 2;
  let uebergewicht = ueberschuss > AUFZUCHT.ueberschussAb
    ? d.uebergewicht + 0.1 * Math.min(2, (ueberschuss - AUFZUCHT.ueberschussAb) / 0.5)
    : d.uebergewicht - 0.05;
  uebergewicht = Math.min(1, Math.max(0, uebergewicht));
  if (uebergewicht >= 0.3 && d.uebergewicht < 0.3) {
    ereignisse.push({ art: 'warnung', text: `${d.benannt ? d.rufname : d.name} setzt Speck an und wird langsamer.`, drachenId: d.id });
  }
  const verdauung = c.element > AUFZUCHT.elementGrenze;
  if (verdauung) {
    erschoepfung = Math.min(1, erschoepfung + 0.1);
    ereignisse.push({ art: 'warnung', text: `${d.benannt ? d.rufname : d.name} hat Bauchweh von zu viel Elementfutter.`, drachenId: d.id });
  }

  // Glanz aus Fett und Pigmenten (+ optionaler Farbkundler-Bonus), Präsentation (+ optionaler Farbkundler-Bonus).
  const glanzZiel = 0.4 + 0.3 * Math.min(1, c.fett) + 0.3 * Math.min(1, c.pigmente);
  const glanz = Math.min(1, d.glanz + (glanzZiel - d.glanz) * 0.3 + (optionen.glanzBonus ?? 0));
  praesentation = Math.min(1, praesentation + (optionen.praesentationBonus ?? 0));
  const r = (x: number) => Math.round(x * 10000) / 10000;
  const sorten = Object.values(plan.futter).filter((x) => (x ?? 0) > 0).length;

  const nachWoche: Drache = {
    ...d,
    entwicklung: Object.fromEntries(LEISTUNGSATTRIBUTE.map((a) => [a, r(entwicklung[a])])) as Record<Leistungsattribut, number>,
    glanz: r(glanz),
    endgroesse: r(endgroesse),
    erschoepfung: r(erschoepfung),
    uebergewicht: r(uebergewicht),
    praesentation: r(praesentation),
  };
  return {
    drache: training && erfahrungAusTraining > 0 ? mitErfahrung(nachWoche, training, erfahrungAusTraining, woche) : nachWoche,
    kosten: v.kosten,
    ereignisse,
    zustand: { uebertrainiert, verdauung, abwechslung: sorten >= EIGENHEITEN_ZUWEISUNG.abwechslungSorten, trainiert: tf > 0 && training !== null },
  };
}

// ---------------------------------------------------------------- Pläne

export interface PlanEingabe {
  readonly name: string;
  readonly futter: Readonly<Partial<Record<FutterId, number>>>;
}

function pruefePlan(p: PlanEingabe): void {
  for (const [id, n] of Object.entries(p.futter)) {
    if (!(id in FUTTER)) throw new Spielfehler('unbekanntesFutter', `Futter ${id} gibt es nicht.`);
    if (!(typeof n === 'number' && n >= 0 && n <= 10)) throw new Spielfehler('ungueltigePortion', 'Erlaubt sind 0 bis 10 Portionen je Woche.');
  }
}

/** Legt einen neuen Futterplan an. */
export function legePlanAn(stand: Spielstand, eingabe: PlanEingabe): { stand: Spielstand; planId: string } {
  pruefePlan(eingabe);
  const neu = neueId(stand, 'P');
  const plan: Plan = { id: neu.id, name: eingabe.name, futter: { ...eingabe.futter } };
  return { stand: { ...neu.stand, plaene: { ...neu.stand.plaene, [plan.id]: plan } }, planId: plan.id };
}

export function aenderePlan(stand: Spielstand, planId: string, eingabe: PlanEingabe): Spielstand {
  if (!stand.plaene[planId]) throw new Spielfehler('unbekannterPlan', `Plan ${planId} ist unbekannt.`);
  pruefePlan(eingabe);
  return { ...stand, plaene: { ...stand.plaene, [planId]: { id: planId, name: eingabe.name, futter: { ...eingabe.futter } } } };
}

/** Weist einer Gruppe von Drachen einen Plan zu (`null` = Standardplan ihrer Lebensphase). */
export function weisePlanZu(stand: Spielstand, planId: string | null, drachenIds: readonly string[]): Spielstand {
  if (planId !== null && !stand.plaene[planId]) throw new Spielfehler('unbekannterPlan', `Plan ${planId} ist unbekannt.`);
  let s = stand;
  for (const id of drachenIds) s = mitDrache(s, { ...eigenerDrache(s, id), planId });
  return s;
}

/** Standardplan einer Lebensphase (z. B. „Jungdrachen: Aufzucht“). */
export function setzeStandardplan(stand: Spielstand, phase: Lebensphase, planId: string): Spielstand {
  if (!stand.plaene[planId]) throw new Spielfehler('unbekannterPlan', `Plan ${planId} ist unbekannt.`);
  return { ...stand, standardPlaene: { ...stand.standardPlaene, [phase]: planId } };
}

export function entfernePlan(stand: Spielstand, planId: string): Spielstand {
  if (!stand.plaene[planId]) throw new Spielfehler('unbekannterPlan', `Plan ${planId} ist unbekannt.`);
  if (Object.values(stand.standardPlaene).includes(planId)) throw new Spielfehler('planInBenutzung', 'Dieser Plan ist noch Standardplan einer Lebensphase.');
  const { [planId]: _, ...plaene } = stand.plaene;
  const drachen = Object.fromEntries(Object.entries(stand.drachen).map(([id, d]) => [id, d.planId === planId ? { ...d, planId: null } : d]));
  return { ...stand, plaene, drachen };
}

// ---------------------------------------------------------------- Training (ADR 0039)

/** Warum eine Disziplin nicht trainiert werden kann: Ihre Anlage steht noch nicht (ADR 0039); sonst `null`. */
export function anlagenGrund(stand: Spielstand, disziplin: Disziplin): string | null {
  return anlagenStufe(stand, disziplin) > 0 ? null : `Erst mit ${GEBAEUDE[ANLAGE_DER_DISZIPLIN[disziplin]].name}.`;
}

/** Darf der Spieler für diesen Drachen das Training wählen? Nur eigene Drachen im Stall; sonst der Grund. */
export function pruefeTrainingswahl(stand: Spielstand, drachenId: string, wahl: TrainingsWahl): string | null {
  const d = stand.drachen[drachenId];
  if (!d || !istEigen(d) || d.status !== 'stall') return 'Nur Drachen im Stall trainieren.';
  if (wahl === 'keins') return null;
  if (!DISZIPLINEN.includes(wahl)) return 'Dieses Training gibt es nicht.';
  return anlagenGrund(stand, wahl);
}

/** Wählt das Training eines Drachen: eine Disziplin (ihre Anlage muss stehen) oder kein Training. */
export function waehleTraining(stand: Spielstand, drachenId: string, wahl: TrainingsWahl): Spielstand {
  const grund = pruefeTrainingswahl(stand, drachenId, wahl);
  if (grund) throw new Spielfehler('trainingNichtMoeglich', grund);
  return mitDrache(stand, { ...eigenerDrache(stand, drachenId), training: wahl });
}
