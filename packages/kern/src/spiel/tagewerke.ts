/**
 * Tagewerke (drachenleben.md): 5 je Woche für persönliche Zuwendung. Der Spieler plant sie während der
 * Woche; `beendeWoche` wertet sie aus. Im Slice: selbst trainieren, pflegen, spielen, Brutpflege.
 * Technik üben und Ausflüge (2 Tagewerke) sind als Tätigkeiten angelegt, aber erst ab Phase 5 planbar.
 */
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import type { Zufall } from '../zufall.ts';
import { TRAINING } from './daten/aufzucht.ts';
import { EIGENHEIT_WIRKUNG, ERFAHRUNG, TAETIGKEITEN, TAGEWERKE_JE_WOCHE, ZUWENDUNG } from './daten/drachenleben.ts';
import { trainiereSelbst, trainingsFaktor } from './aufzucht.ts';
import { bindungsZuwachs, deckeZufaelligAuf, erfahrungsZuwachs, hatEigenheit, mitBindung } from './drachenleben.ts';
import { EIGENHEITEN_AB_WOCHE } from './erzeugung.ts';
import { alterInWochen, idNummer, istEigen, lebensphase, mitDrache, phaenotypVon } from './grundlagen.ts';
import {
  type Disziplin, type Drache, type Ereignis, LEISTUNGSATTRIBUTE, type Leistungsattribut, type Spielstand, Spielfehler,
  type Taetigkeit, type Tagewerk,
} from './typen.ts';

/** Verplante Tagewerke dieser Woche. */
export function verplanteTagewerke(stand: Spielstand): number {
  return stand.tagewerke.geplant.reduce((s, t) => s + (TAETIGKEITEN[t.taetigkeit]?.tagewerke ?? 1), 0);
}

export function freieTagewerke(stand: Spielstand): number {
  return Math.max(0, TAGEWERKE_JE_WOCHE - verplanteTagewerke(stand));
}

function pruefeZiel(stand: Spielstand, t: Tagewerk): string | null {
  const def = TAETIGKEITEN[t.taetigkeit];
  if (t.taetigkeit === 'brutpflege') {
    const ei = stand.eier[t.ziel];
    if (ei) return ei.zustand === 'nest' ? null : 'Brutpflege braucht ein Ei im Nest.';
    const d = stand.drachen[t.ziel];
    if (!d || d.status !== 'stall') return 'Dieses Ei bzw. diesen Schlüpfling gibt es nicht.';
    return lebensphase(d, stand.woche) === 'schluepfling' ? null : `${d.rufname} ist kein Schlüpfling mehr.`;
  }
  const d = stand.drachen[t.ziel];
  if (!d || !istEigen(d)) return 'Der Drache gehört nicht zum Gestüt.';
  if (t.taetigkeit === 'trainieren') {
    if (!t.disziplin || !(t.disziplin in TRAINING)) return 'Bitte eine Disziplin zum Trainieren wählen.';
    if (d.status === 'ruhestand') return `${d.rufname} genießt den Ruhestand und trainiert nicht mehr.`;
    if (trainingsFaktor(lebensphase(d, stand.woche)) <= 0) return `${d.rufname} ist noch zu jung zum Trainieren.`;
  }
  return def ? null : 'Diese Tätigkeit gibt es nicht.';
}

/** Prüft ein Tagewerk; liefert den Grund, warum es nicht geht, oder `null`. */
export function pruefeTagewerk(stand: Spielstand, t: Tagewerk): string | null {
  const def = TAETIGKEITEN[t.taetigkeit];
  if (!def) return 'Diese Tätigkeit gibt es nicht.';
  if (!def.verfuegbar) return `${def.name} ist noch nicht möglich.`;
  if (freieTagewerke(stand) < def.tagewerke) return 'Diese Woche sind keine Tagewerke mehr frei.';
  return pruefeZiel(stand, t);
}

function bereinigt(t: Tagewerk): Tagewerk {
  return t.taetigkeit === 'trainieren' ? { taetigkeit: t.taetigkeit, ziel: t.ziel, disziplin: t.disziplin } : { taetigkeit: t.taetigkeit, ziel: t.ziel };
}

/** Plant ein Tagewerk für diese Woche. */
export function planeTagewerk(stand: Spielstand, t: Tagewerk): Spielstand {
  const grund = pruefeTagewerk(stand, t);
  if (grund) throw new Spielfehler('tagewerkNichtMoeglich', grund);
  return { ...stand, tagewerke: { ...stand.tagewerke, geplant: [...stand.tagewerke.geplant, bereinigt(t)] } };
}

/** Entfernt das geplante Tagewerk an Position `index`. */
export function entferneTagewerk(stand: Spielstand, index: number): Spielstand {
  if (!(index >= 0 && index < stand.tagewerke.geplant.length)) throw new Spielfehler('unbekanntesTagewerk', 'Dieses Tagewerk ist nicht geplant.');
  return { ...stand, tagewerke: { ...stand.tagewerke, geplant: stand.tagewerke.geplant.filter((_, i) => i !== index) } };
}

/**
 * „Wie letzte Woche“: übernimmt die Verteilung der Vorwoche (ersetzt die Planung dieser Woche).
 * Was nicht mehr geht (Ei geschlüpft, Drache verkauft), entfällt.
 */
export function wieLetzteWoche(stand: Spielstand): Spielstand {
  let s: Spielstand = { ...stand, tagewerke: { ...stand.tagewerke, geplant: [] } };
  for (const t of stand.tagewerke.vorwoche) if (pruefeTagewerk(s, t) === null) s = planeTagewerk(s, t);
  return s;
}

export interface MoeglichesTagewerk {
  readonly tagewerk: Tagewerk;
  readonly name: string;
  readonly beschreibung: string;
  /** Grund, warum es gerade nicht geht, oder `null`. */
  readonly grund: string | null;
}

/** Tätigkeiten für einen Drachen oder ein Ei – für die Boxansicht bzw. das Ei-Fenster. */
export function moeglicheTagewerke(stand: Spielstand, zielId: string): MoeglichesTagewerk[] {
  const kandidaten: Tagewerk[] = stand.eier[zielId]
    ? [{ taetigkeit: 'brutpflege', ziel: zielId }]
    : [
      ...(Object.keys(TRAINING) as Disziplin[]).map((disziplin) => ({ taetigkeit: 'trainieren' as const, ziel: zielId, disziplin })),
      { taetigkeit: 'pflegen', ziel: zielId }, { taetigkeit: 'spielen', ziel: zielId }, { taetigkeit: 'brutpflege', ziel: zielId },
      { taetigkeit: 'technik', ziel: zielId }, { taetigkeit: 'ausflug', ziel: zielId },
    ];
  return kandidaten.map((t) => {
    const def = TAETIGKEITEN[t.taetigkeit];
    const name = t.taetigkeit === 'trainieren' ? `${def.name}: ${TRAINING[t.disziplin!].name}` : def.name;
    return { tagewerk: t, name, beschreibung: def.beschreibung, grund: pruefeTagewerk(stand, t) };
  });
}

// ---------------------------------------------------------------- Auswertung

/** Zuwendung eines Drachen in der Woche (für Stimmung und Bindungsverfall). */
export interface Zuwendung {
  readonly anzahl: number;
  /** Stimmungspunkte aus Pflegen, Spielen, Training (noch ohne Obergrenze). */
  readonly stimmung: number;
}

const NAMEN: Readonly<Record<Taetigkeit, string>> = {
  trainieren: 'trainiert', pflegen: 'gepflegt', spielen: 'gespielt', brutpflege: 'Brutpflege', technik: 'Technik geübt', ausflug: 'Ausflug',
};

/** Trainingsfaktor aus Eigenheiten (Lernbegierig, Faulpelz). */
export function eigenheitTrainingsFaktor(d: Drache): number {
  return hatEigenheit(d, 'lernbegierig') ? EIGENHEIT_WIRKUNG.lernbegierig : hatEigenheit(d, 'faulpelz') ? EIGENHEIT_WIRKUNG.faulpelz : 1;
}

/**
 * Wertet die geplanten Tagewerke aus (am Wochenende, vor Fütterung und Training nach Plan).
 * Liefert den neuen Stand, Ereignisse und die Zuwendung je Drache.
 */
export function werteTagewerkeAus(stand: Spielstand, zufall: Zufall): { stand: Spielstand; ereignisse: Ereignis[]; zuwendung: Map<string, Zuwendung> } {
  let s = stand;
  const ereignisse: Ereignis[] = [];
  const zuwendung = new Map<string, Zuwendung>();
  const folge = new Map<string, number>();
  const zusammenfassung = new Map<string, string[]>();
  const phaenotypen = new Map<string, Phaenotyp>();
  const ph = (d: Drache) => phaenotypen.get(d.id) ?? phaenotypen.set(d.id, phaenotypVon(d)).get(d.id)!;

  for (const t of stand.tagewerke.geplant) {
    if (pruefeZiel(s, t) !== null) continue;
    const def = TAETIGKEITEN[t.taetigkeit];
    const n = folge.get(t.ziel) ?? 0;
    folge.set(t.ziel, n + 1);

    // Brutpflege am Ei: bessere Schlupfchance, Startwerte und Startbindung beim Schlupf.
    const ei = s.eier[t.ziel];
    if (ei) {
      s = { ...s, eier: { ...s.eier, [ei.id]: { ...ei, brutpflege: ei.brutpflege + 1 } } };
      zusammenfassung.set(ei.id, [...(zusammenfassung.get(ei.id) ?? []), 'gewendet']);
      continue;
    }

    let d = s.drachen[t.ziel]!;
    const p = ph(d);
    const phase = lebensphase(d, s.woche, p);
    let grundwert = def.bindung;
    let stimmung = 0;
    if (t.taetigkeit === 'trainieren' && t.disziplin) {
      const anteil = ZUWENDUNG.selbstTraining * eigenheitTrainingsFaktor(d);
      d = trainiereSelbst(d, t.disziplin, phase, p, anteil, ZUWENDUNG.selbstErschoepfung, erfahrungsZuwachs(d.erfahrung[t.disziplin], ERFAHRUNG.jeSelbstTraining));
      stimmung = 0.5;
    } else if (t.taetigkeit === 'pflegen') {
      const f = hatEigenheit(d, 'eitel') ? 2 : 1;
      d = {
        ...d,
        glanz: Math.min(1, Math.round((d.glanz + f * ZUWENDUNG.pflegeGlanz) * 10000) / 10000),
        praesentation: Math.min(1, Math.round((d.praesentation + ZUWENDUNG.pflegePraesentation) * 10000) / 10000),
      };
      stimmung = f;
    } else if (t.taetigkeit === 'spielen') {
      if (d.vorlieben.aufgedeckt.beschaeftigung) grundwert *= ZUWENDUNG.lieblingsbeschaeftigung;
      stimmung = 1;
      const r = deckeZufaelligAuf(d, zufall, ZUWENDUNG.spielenAufdecken, s.woche, 'spielen');
      d = r.drache;
      if (r.ereignis) ereignisse.push(r.ereignis);
    } else if (t.taetigkeit === 'brutpflege') {
      // Schlüpfling füttern: etwas besseres Wachstum.
      d = {
        ...d,
        entwicklung: Object.fromEntries(LEISTUNGSATTRIBUTE.map((a) => [a, Math.min(1, d.entwicklung[a] + ZUWENDUNG.brutpflegeEntwicklung)])) as Record<Leistungsattribut, number>,
      };
    }
    if (alterInWochen(d, s.woche) < EIGENHEITEN_AB_WOCHE) d = { ...d, praegung: { ...d.praegung, zuwendung: d.praegung.zuwendung + 1 } };
    const b = mitBindung(d, d.bindung + bindungsZuwachs(d, phase, grundwert, n), s.woche);
    d = b.drache;
    if (b.ereignis) ereignisse.push(b.ereignis);
    s = mitDrache(s, d);
    const z = zuwendung.get(d.id) ?? { anzahl: 0, stimmung: 0 };
    zuwendung.set(d.id, { anzahl: z.anzahl + 1, stimmung: z.stimmung + stimmung });
    const text = t.taetigkeit === 'trainieren' ? `${TRAINING[t.disziplin!].name}` : NAMEN[t.taetigkeit];
    zusammenfassung.set(d.id, [...(zusammenfassung.get(d.id) ?? []), text]);
  }

  if (zusammenfassung.size > 0) {
    const teile = [...zusammenfassung.entries()]
      .sort(([a], [b]) => idNummer(a) - idNummer(b))
      .map(([id, was]) => {
        const ei = s.eier[id] ?? stand.eier[id];
        const name = s.drachen[id]?.rufname ?? `Ei von ${ei ? (s.drachen[ei.mutter]?.rufname ?? ei.mutter) : id}`;
        return `${name} (${was.join(', ')})`;
      });
    ereignisse.unshift({ art: 'tagewerk', text: `Deine Tagewerke: ${teile.join('; ')}.` });
  }
  return { stand: s, ereignisse, zuwendung };
}
