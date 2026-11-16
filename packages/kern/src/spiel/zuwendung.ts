/**
 * Zuwendung je Jahreszeit (ADR 0013, drachenleben.md): fünf Schwerpunkte (trainieren mit Disziplin, pflegen,
 * spielen), die jede Woche so wirken wie früher fünf Tagewerke, bis der Spieler sie umstellt. Zu Beginn jeder
 * Jahreszeit hält „Weiter“ und zeigt den Plan zur Bestätigung. Fällt ein Ziel weg (verkauft, vermittelt, Ruhestand,
 * Abschied), wird der Schwerpunkt frei, und `zuwendungsplan(...).hinweise` nennt ihn.
 *
 * Die besonderen Tage stehen in `besondere-tage.ts` und `ausflug.ts`; `moeglicheZuwendung` fasst für die Boxansicht
 * alles zusammen, was man einem Drachen bzw. Ei geben kann.
 */
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import type { Zufall } from '../zufall.ts';
import { TRAINING } from './daten/aufzucht.ts';
import { EIGENHEIT_WIRKUNG, ERFAHRUNG, SCHWERPUNKTE_JE_JAHRESZEIT, TAETIGKEITEN, ZUWENDUNG } from './daten/drachenleben.ts';
import { DISZIPLIN_NAMEN } from './daten/wettbewerb.ts';
import { TECHNIKEN } from './daten/zuwendung.ts';
import { trainiereSelbst, trainingsFaktor } from './aufzucht.ts';
import { ausflugsziele } from './ausflug.ts';
import {
  type BesondereTage, besondereTage, pruefeBrutpflege, pruefeSchauvorbereitung, pruefeTechnik,
} from './besondere-tage.ts';
import { bindungsZuwachs, deckeZufaelligAuf, erfahrungsZuwachs, hatEigenheit, mitBindung, saisonSchluessel } from './drachenleben.ts';
import { EIGENHEITEN_AB_WOCHE } from './erzeugung.ts';
import { alterInWochen, idNummer, istEigen, kalender, lebensphase, mitDrache, phaenotypVon } from './grundlagen.ts';
import {
  type BesondererTagArt, type Disziplin, type Drache, type Ereignis, type FreierSchwerpunkt, type Jahreszeit, type Schwerpunkt,
  type SchwerpunktArt, type Spielstand, Spielfehler,
} from './typen.ts';
import { abwesenheitsGrund, schonungsGrund } from './unterwegs.ts';

// ---------------------------------------------------------------- Schwerpunkte setzen

/** Prüft, ob ein Schwerpunkt gerade wirken kann (Ziel, Tätigkeit, Disziplin, Alter); Grund oder `null`. */
export function pruefeSchwerpunktZiel(stand: Spielstand, sp: Schwerpunkt): string | null {
  const def = TAETIGKEITEN[sp.taetigkeit];
  if (!def || def.art !== 'schwerpunkt') return 'Diese Tätigkeit ist kein Schwerpunkt.';
  const d = stand.drachen[sp.ziel];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  const weg = abwesenheitsGrund(stand, sp.ziel);
  if (weg) return weg;
  if (sp.taetigkeit === 'trainieren') {
    // Geschont wird nur nicht trainiert; pflegen und spielen gehen weiter, der Schwerpunkt bleibt stehen.
    const schonung = schonungsGrund(stand, sp.ziel);
    if (schonung) return schonung;
    if (!sp.disziplin || !(sp.disziplin in TRAINING)) return 'Bitte eine Disziplin zum Trainieren wählen.';
    if (d.status === 'ruhestand') return `${d.rufname} trainiert im Ruhestand nicht mehr.`;
    if (trainingsFaktor(lebensphase(d, stand.woche)) <= 0) return `${d.rufname} ist noch zu jung zum Trainieren.`;
  }
  return null;
}

/** Prüft, ob Platz `platz` (0–4) auf `sp` gesetzt werden kann (`null` = Platz freigeben); Grund oder `null`. */
export function pruefeSchwerpunkt(stand: Spielstand, platz: number, sp: Schwerpunkt | null): string | null {
  if (!(Number.isInteger(platz) && platz >= 0 && platz < SCHWERPUNKTE_JE_JAHRESZEIT)) {
    return `Es gibt nur Platz 1 bis ${SCHWERPUNKTE_JE_JAHRESZEIT}.`;
  }
  return sp ? pruefeSchwerpunktZiel(stand, sp) : null;
}

function bereinigt(sp: Schwerpunkt): Schwerpunkt {
  return sp.taetigkeit === 'trainieren' ? { taetigkeit: sp.taetigkeit, ziel: sp.ziel, disziplin: sp.disziplin } : { taetigkeit: sp.taetigkeit, ziel: sp.ziel };
}

function plaetze(stand: Spielstand): (Schwerpunkt | null)[] {
  return Array.from({ length: SCHWERPUNKTE_JE_JAHRESZEIT }, (_, i) => stand.zuwendung.schwerpunkte[i] ?? null);
}

/** Setzt einen Schwerpunkt (jederzeit möglich; wirkt ab dem Ende dieser Woche). `null` gibt den Platz frei. */
export function setzeSchwerpunkt(stand: Spielstand, platz: number, sp: Schwerpunkt | null): Spielstand {
  const grund = pruefeSchwerpunkt(stand, platz, sp);
  if (grund) throw new Spielfehler('schwerpunktNichtMoeglich', grund);
  const schwerpunkte = plaetze(stand);
  schwerpunkte[platz] = sp ? bereinigt(sp) : null;
  return { ...stand, zuwendung: { ...stand.zuwendung, schwerpunkte, frei: stand.zuwendung.frei.filter((f) => f.platz !== platz) } };
}

/** Prüft einen ganzen Plan (höchstens fünf Schwerpunkte, `null` = frei); Grund oder `null`. */
export function pruefeZuwendung(stand: Spielstand, liste: readonly (Schwerpunkt | null)[]): string | null {
  if (liste.length > SCHWERPUNKTE_JE_JAHRESZEIT) return `Höchstens ${SCHWERPUNKTE_JE_JAHRESZEIT} Schwerpunkte je Jahreszeit.`;
  for (const sp of liste) {
    const grund = sp ? pruefeSchwerpunktZiel(stand, sp) : null;
    if (grund) return grund;
  }
  return null;
}

/** Ersetzt den ganzen Plan (Fenster „Jahreszeit planen“); fehlende Plätze werden frei. Löscht die Hinweise. */
export function setzeZuwendung(stand: Spielstand, liste: readonly (Schwerpunkt | null)[]): Spielstand {
  const grund = pruefeZuwendung(stand, liste);
  if (grund) throw new Spielfehler('zuwendungNichtMoeglich', grund);
  const schwerpunkte = Array.from({ length: SCHWERPUNKTE_JE_JAHRESZEIT }, (_, i) => (liste[i] ? bereinigt(liste[i]!) : null));
  return { ...stand, zuwendung: { ...stand.zuwendung, schwerpunkte, frei: [] } };
}

/** Bestätigt den Plan für die laufende Jahreszeit (Halt „Jahreszeit“) und löscht die Hinweise auf freie Plätze. */
export function bestaetigeZuwendung(stand: Spielstand): Spielstand {
  return { ...stand, zuwendung: { ...stand.zuwendung, bestaetigt: saisonSchluessel(stand.woche), frei: [] } };
}

// ---------------------------------------------------------------- Plan anzeigen

const NAMEN: Readonly<Record<SchwerpunktArt, string>> = { trainieren: 'trainiert', pflegen: 'gepflegt', spielen: 'gespielt' };

/** Kurzer Text eines Schwerpunkts, z. B. „Training Rennen“, „Pflegen“, „Spielen“. */
export function schwerpunktText(sp: Schwerpunkt): string {
  return sp.taetigkeit === 'trainieren' ? `Training ${sp.disziplin ? DISZIPLIN_NAMEN[sp.disziplin] : ''}`.trim() : TAETIGKEITEN[sp.taetigkeit].name;
}

export interface ZuwendungsPlatz {
  readonly platz: number;
  readonly schwerpunkt: Schwerpunkt | null;
  /** Rufname des Ziels (oder `null` bei freiem Platz). */
  readonly name: string | null;
  /** z. B. „Funkel: Spielen“ bzw. „frei“. */
  readonly text: string;
  /** Warum der Schwerpunkt gerade nicht wirkt (z. B. Drache noch zu jung), sonst `null`. */
  readonly grund: string | null;
}

export interface Zuwendungsplan {
  readonly jahreszeit: Jahreszeit;
  readonly saison: string;
  /** Hat der Spieler den Plan in dieser Jahreszeit bestätigt? */
  readonly bestaetigt: boolean;
  readonly plaetze: readonly ZuwendungsPlatz[];
  /** Zahl der freien Plätze. */
  readonly frei: number;
  /** Frei gewordene Schwerpunkte (Ziel verkauft, vermittelt, im Ruhestand, verabschiedet). */
  readonly hinweise: readonly FreierSchwerpunkt[];
  /** Je Drache seine Schwerpunkte (für Stall und Boxansicht), nach ID. */
  readonly jeDrache: readonly { readonly drachenId: string; readonly name: string; readonly schwerpunkte: readonly string[] }[];
  readonly besondereTage: BesondereTage;
}

/** Der Plan der Jahreszeit – Datenquelle für das Fenster „Jahreszeit planen“. */
export function zuwendungsplan(stand: Spielstand): Zuwendungsplan {
  const p = plaetze(stand).map((sp, platz): ZuwendungsPlatz => {
    if (!sp) return { platz, schwerpunkt: null, name: null, text: 'frei', grund: null };
    const name = stand.drachen[sp.ziel]?.rufname ?? sp.ziel;
    return { platz, schwerpunkt: sp, name, text: `${name}: ${schwerpunktText(sp)}`, grund: pruefeSchwerpunktZiel(stand, sp) };
  });
  const je = new Map<string, string[]>();
  for (const x of p) if (x.schwerpunkt) je.set(x.schwerpunkt.ziel, [...(je.get(x.schwerpunkt.ziel) ?? []), schwerpunktText(x.schwerpunkt)]);
  return {
    jahreszeit: kalender(stand.woche).jahreszeit, saison: saisonSchluessel(stand.woche),
    bestaetigt: stand.zuwendung.bestaetigt === saisonSchluessel(stand.woche), plaetze: p, frei: p.filter((x) => !x.schwerpunkt).length,
    hinweise: stand.zuwendung.frei,
    jeDrache: [...je.entries()].sort(([a], [b]) => idNummer(a) - idNummer(b))
      .map(([drachenId, schwerpunkte]) => ({ drachenId, name: stand.drachen[drachenId]?.rufname ?? drachenId, schwerpunkte })),
    besondereTage: besondereTage(stand),
  };
}

export interface MoeglicherSchwerpunkt {
  readonly schwerpunkt: Schwerpunkt;
  readonly name: string;
  readonly beschreibung: string;
  /** Wie oft dieser Schwerpunkt schon im Plan steht. */
  readonly imPlan: number;
  readonly grund: string | null;
}

export interface MoeglicherTag {
  readonly art: BesondererTagArt;
  readonly name: string;
  readonly beschreibung: string;
  /** Warum gerade nicht (z. B. kein Tag mehr übrig, keine Technik möglich), sonst `null`. */
  readonly grund: string | null;
}

export interface MoeglicheZuwendung {
  readonly schwerpunkte: readonly MoeglicherSchwerpunkt[];
  readonly besondereTage: readonly MoeglicherTag[];
}

/**
 * Was man einem Drachen bzw. Ei geben kann – für die Boxansicht und das Ei-Fenster: Schwerpunkte (Training je
 * Disziplin, Pflegen, Spielen) und besondere Tage (Ausflug, Technik üben, Schauvorbereitung, Brutpflege) mit Grund.
 * Die Auswahl im Einzelnen liefern `ausflugsziele` und `technikInfo`.
 */
export function moeglicheZuwendung(stand: Spielstand, zielId: string): MoeglicheZuwendung {
  const tag = (art: BesondererTagArt, grund: string | null): MoeglicherTag => ({
    art, name: TAETIGKEITEN[art].name, beschreibung: TAETIGKEITEN[art].beschreibung, grund,
  });
  if (stand.eier[zielId]) return { schwerpunkte: [], besondereTage: [tag('brutpflege', pruefeBrutpflege(stand, zielId))] };
  const kandidaten: Schwerpunkt[] = [
    ...(Object.keys(TRAINING) as Disziplin[]).map((disziplin) => ({ taetigkeit: 'trainieren' as const, ziel: zielId, disziplin })),
    { taetigkeit: 'pflegen', ziel: zielId }, { taetigkeit: 'spielen', ziel: zielId },
  ];
  const plan = plaetze(stand);
  const schwerpunkte = kandidaten.map((sp) => ({
    schwerpunkt: sp, name: schwerpunktText(sp), beschreibung: TAETIGKEITEN[sp.taetigkeit].beschreibung,
    imPlan: plan.filter((x) => x && x.ziel === sp.ziel && x.taetigkeit === sp.taetigkeit && x.disziplin === sp.disziplin).length,
    grund: pruefeSchwerpunktZiel(stand, sp),
  }));
  const erster = (gruende: (string | null)[]) => (gruende.some((g) => g === null) ? null : (gruende[0] ?? 'Nicht möglich.'));
  return {
    schwerpunkte,
    besondereTage: [
      tag('ausflug', erster(ausflugsziele(stand, zielId).map((z) => z.grund))),
      tag('technik', erster(Object.keys(TECHNIKEN).map((t) => pruefeTechnik(stand, zielId, t)))),
      tag('schauvorbereitung', pruefeSchauvorbereitung(stand, zielId)),
      tag('brutpflege', pruefeBrutpflege(stand, zielId)),
    ],
  };
}

// ---------------------------------------------------------------- Auswertung je Woche

/** Zuwendung eines Drachen in der Woche (für Stimmung und Bindungsverfall). */
export interface Zuwendung {
  readonly anzahl: number;
  /** Stimmungspunkte aus Pflegen, Spielen, Training und besonderen Tagen (noch ohne Obergrenze). */
  readonly stimmung: number;
}

/** Trainingsfaktor aus Eigenheiten (Lernbegierig, Faulpelz). */
export function eigenheitTrainingsFaktor(d: Drache): number {
  return hatEigenheit(d, 'lernbegierig') ? EIGENHEIT_WIRKUNG.lernbegierig : hatEigenheit(d, 'faulpelz') ? EIGENHEIT_WIRKUNG.faulpelz : 1;
}

/**
 * Wertet die Schwerpunkte einer Woche aus (am Wochenende, vor Fütterung und Training nach Plan): jeder wie früher
 * ein Tagewerk. Schwerpunkte, deren Ziel gerade nicht passt (z. B. noch zu jung), wirken nicht. Stimmungspunkte aus
 * besonderen Tagen dieser Woche zählen als Zuwendung mit. Liefert den neuen Stand, Ereignisse und die Zuwendung je Drache.
 */
export function werteZuwendungAus(stand: Spielstand, zufall: Zufall): { stand: Spielstand; ereignisse: Ereignis[]; zuwendung: Map<string, Zuwendung> } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  const zuwendung = new Map<string, Zuwendung>();
  const folge = new Map<string, number>();
  const zusammenfassung = new Map<string, string[]>();
  const phaenotypen = new Map<string, Phaenotyp>();
  const ph = (d: Drache) => phaenotypen.get(d.id) ?? phaenotypen.set(d.id, phaenotypVon(d)).get(d.id)!;

  for (const sp of stand.zuwendung.schwerpunkte) {
    if (!sp || pruefeSchwerpunktZiel(s, sp) !== null) continue;
    const def = TAETIGKEITEN[sp.taetigkeit];
    const n = folge.get(sp.ziel) ?? 0;
    folge.set(sp.ziel, n + 1);
    let d = s.drachen[sp.ziel]!;
    const p = ph(d);
    const phase = lebensphase(d, s.woche, p);
    let grundwert = def.bindung;
    let stimmung = 0;
    if (sp.taetigkeit === 'trainieren' && sp.disziplin) {
      const anteil = ZUWENDUNG.selbstTraining * eigenheitTrainingsFaktor(d);
      d = trainiereSelbst(d, sp.disziplin, phase, p, anteil, ZUWENDUNG.selbstErschoepfung, erfahrungsZuwachs(d.erfahrung[sp.disziplin], ERFAHRUNG.jeSelbstTraining));
      stimmung = 0.5;
    } else if (sp.taetigkeit === 'pflegen') {
      const f = hatEigenheit(d, 'eitel') ? 2 : 1;
      d = {
        ...d,
        glanz: Math.min(1, Math.round((d.glanz + f * ZUWENDUNG.pflegeGlanz) * 10000) / 10000),
        praesentation: Math.min(1, Math.round((d.praesentation + ZUWENDUNG.pflegePraesentation) * 10000) / 10000),
      };
      stimmung = f;
    } else if (sp.taetigkeit === 'spielen') {
      if (d.vorlieben.aufgedeckt.beschaeftigung) grundwert *= ZUWENDUNG.lieblingsbeschaeftigung;
      stimmung = 1;
      const r = deckeZufaelligAuf(d, zufall, ZUWENDUNG.spielenAufdecken, s.woche, 'spielen');
      d = r.drache;
      if (r.ereignis) ereignisse.push(r.ereignis);
    }
    if (alterInWochen(d, s.woche) < EIGENHEITEN_AB_WOCHE) d = { ...d, praegung: { ...d.praegung, zuwendung: d.praegung.zuwendung + 1 } };
    const b = mitBindung(d, d.bindung + bindungsZuwachs(d, phase, grundwert, n), s.woche);
    d = b.drache;
    if (b.ereignis) ereignisse.push(b.ereignis);
    s = mitDrache(s, d);
    const z = zuwendung.get(d.id) ?? { anzahl: 0, stimmung: 0 };
    zuwendung.set(d.id, { anzahl: z.anzahl + 1, stimmung: z.stimmung + stimmung });
    const text = sp.taetigkeit === 'trainieren' ? `${TRAINING[sp.disziplin!].name}` : NAMEN[sp.taetigkeit];
    zusammenfassung.set(d.id, [...(zusammenfassung.get(d.id) ?? []), text]);
  }
  // Besondere Tage dieser Woche zählen als Zuwendung (Stimmung, kein Bindungsverfall).
  for (const [id, punkte] of Object.entries(stand.zuwendung.stimmung)) {
    if (!s.drachen[id] || !istEigen(s.drachen[id]!)) continue;
    const z = zuwendung.get(id) ?? { anzahl: 0, stimmung: 0 };
    zuwendung.set(id, { anzahl: z.anzahl + 1, stimmung: z.stimmung + punkte });
  }

  if (zusammenfassung.size > 0) {
    const teile = [...zusammenfassung.entries()]
      .sort(([a], [b]) => idNummer(a) - idNummer(b))
      .map(([id, was]) => `${s.drachen[id]?.rufname ?? id} (${was.join(', ')})`);
    ereignisse.unshift({ art: 'tagewerk', text: `Zuwendung: ${teile.join('; ')}.` });
  }
  return { stand: { ...s, zuwendung: { ...s.zuwendung, stimmung: {} } }, ereignisse, zuwendung };
}
