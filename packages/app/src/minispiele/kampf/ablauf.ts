/**
 * Ablauf des Kampfs in der App (rein, ohne DOM): wann was zu sehen ist. Ein Gang läuft so:
 *
 *   ansage → wahl → ausfuehrung → treffer → (nächste ansage | ende)
 *
 * - ansage: Der Gegner nimmt seine Haltung ein; das feine Zeichen kommt etwas später (`KAMPF_TEMPO`).
 * - wahl: Der Spieler hat Zeit, so viel er will. Es gibt kein automatisches Kommando; nach `KAMPF_TEMPO.hinweis`
 *   Sekunden nur einen leisen Hinweis auf den Spickzettel.
 * - ausfuehrung, treffer: Beide führen aus, ein Band fällt oder beide halten stand, der Richter hebt die Tafel.
 * - ende: Beide verbeugen sich; danach meldet das Spiel das Ergebnis.
 *
 * Gerechnet wird nichts: Den Stand nach den Zügen, die nächste Ansage und das Ruhige Auge liefert der Kern
 * (`kampfVerlauf`, `blickMitAuge`). `ueberspringe` (Leertaste) springt über die Bewegungen bis zur nächsten Wahl.
 */
import {
  type Ansage, type Gang, type KampfZug, type Kampfaufgabe, type Kampfzustand, type Kommando, P_SAUBER, type Seite, type Spielstaerke,
  blickMitAuge, kampf, kampfVerlauf,
} from '@drachen/kern';

/**
 * Tempo des Kampfs in Sekunden (Stellwerte der Darstellung, vorläufig, abzunehmen). Ohne Bedenkzeit dauert ein Gang
 * etwa 4 Sekunden; mit vier Sekunden Bedenkzeit und den im Mittel vier Gängen eines Kampfs gut eine halbe Minute.
 */
export const KAMPF_TEMPO = {
  /** Der Gegner nimmt die Haltung ein, … */
  ansage: 1.3,
  /** … das feine Zeichen erscheint so viel später. */
  fein: 0.55,
  /** Bis zum Höhepunkt der Ausführungen (Vorstoß 0,52 s, Odem 0,7 s in der Darstellung); dann fällt der Treffer. */
  ausfuehrung: 0.75,
  /**
   * Band fällt, die Ausführungen laufen zu Ende (Odem 1,8 s, Schweifhieb 1,4 s), der Richter hebt und senkt die Tafel:
   * Ganz oben steht sie davon 1,3 s, genug zum Lesen (Auftraggeber 2026-12-27).
   */
  treffer: 2,
  /** Verbeugen am Ende, bevor das Ergebnis kommt. */
  ende: 2.2,
  /** Nach so vielen Sekunden Bedenkzeit ein leiser Hinweis (nie ein automatisches Kommando). */
  hinweis: 15,
  /** Testmodus: so lange „überlegt“ der simulierte Spieler. */
  testBedenkzeit: 0.5,
  /** Beim Zuschauen „überlegt“ der Coach so lange: Zeit, die Ansage selbst zu deuten. */
  coachBedenkzeit: 1.2,
} as const;

type Phase = 'ansage' | 'wahl' | 'ausfuehrung' | 'treffer' | 'ende';

/** Was in einer Phase gilt; eine neue Phase muss hier jede Frage beantworten. */
interface PhasenRegel {
  /** Dauer in Sekunden; `null` für offene Phasen (Wahl, Ende), über die auch das Überspringen nicht hinausgeht. */
  readonly dauer: number | null;
  /** Ist die Ansage des Gegners zu sehen? Dann darf der Spieler auch schon wählen. */
  readonly ansage: boolean;
  /** Wird der letzte Gang gerade ausgeführt bzw. aufgelöst? */
  readonly gangLaeuft: boolean;
  /** Ist der letzte Gang aufgelöst zu sehen (Bänder danach, Bericht)? In der Ausführung noch nicht. */
  readonly aufgeloest: boolean;
}

/** Die Phasen eines Gangs als Tabelle (statt verstreuter Abfragen nach einzelnen Phasen). */
export const PHASE = {
  ansage: { dauer: KAMPF_TEMPO.ansage, ansage: true, gangLaeuft: false, aufgeloest: true },
  wahl: { dauer: null, ansage: true, gangLaeuft: false, aufgeloest: true },
  ausfuehrung: { dauer: KAMPF_TEMPO.ausfuehrung, ansage: false, gangLaeuft: true, aufgeloest: false },
  treffer: { dauer: KAMPF_TEMPO.treffer, ansage: false, gangLaeuft: true, aufgeloest: true },
  ende: { dauer: null, ansage: false, gangLaeuft: false, aufgeloest: true },
} as const satisfies Record<Phase, PhasenRegel>;

export interface Ablauf {
  readonly zuege: readonly KampfZug[];
  /** Stand nach den Zügen (aus dem Kern), mit der Ansage des nächsten Gangs. */
  readonly zustand: Kampfzustand;
  readonly phase: Phase;
  /** Spielzeit (s), seit der die Phase läuft. */
  readonly seit: number;
  /** Ruhiges Auge in diesem Gang: die wahre Absicht als sichere Ansage. */
  readonly blick: Ansage | null;
  /** Bänder und Kraft vor dem laufenden Gang (während der Ausführung sichtbar). */
  readonly vorher: { readonly eigen: Seite; readonly gegner: Seite };
  /** Im Zweispieler-Übungskampf: wer gerade wählt (`'eigen'` zuerst, dann `'gegner'`). */
  readonly amZug?: 'eigen' | 'gegner';
  /** Im Zweispieler-Übungskampf: verdecktes Kommando des ersten Drachen, bis der zweite wählt. */
  readonly gewaehltEigen?: Kommando | null;
}

export function beginne(a: Kampfaufgabe, t: number): Ablauf {
  const zustand = kampfVerlauf(a, []);
  return {
    zuege: [], zustand, phase: a.zweispieler ? 'wahl' : 'ansage', seit: t, blick: null,
    vorher: { eigen: zustand.eigen, gegner: zustand.gegner },
    ...(a.zweispieler ? { amZug: 'eigen' as const, gewaehltEigen: null } : {}),
  };
}

/** Die Phase nach einer abgelaufenen. */
function naechste(ab: Ablauf, t: number): Ablauf {
  switch (ab.phase) {
    case 'ansage': return { ...ab, phase: 'wahl', seit: t };
    case 'ausfuehrung': return { ...ab, phase: 'treffer', seit: t };
    case 'treffer':
      return ab.zustand.vorbei
        ? { ...ab, phase: 'ende', seit: t, ...(ab.amZug ? { amZug: 'eigen' as const, gewaehltEigen: null } : {}) }
        : ab.amZug
          ? { ...ab, phase: 'wahl', seit: t, blick: null, amZug: 'eigen', gewaehltEigen: null, vorher: { eigen: ab.zustand.eigen, gegner: ab.zustand.gegner } }
          : { ...ab, phase: 'ansage', seit: t, blick: null, vorher: { eigen: ab.zustand.eigen, gegner: ab.zustand.gegner } };
    case 'wahl':
    case 'ende':
      return ab;
    default: return ab.phase satisfies never;
  }
}

/** Lässt die Zeit laufen: Phasen, deren Dauer um ist, gehen in die nächste über. */
export function weiter(ab: Ablauf, t: number): Ablauf {
  let x = ab;
  for (let i = 0; i < 8; i++) {
    const d: number | null = PHASE[x.phase].dauer;
    if (d === null || t - x.seit < d) break;
    x = naechste(x, x.seit + d);
  }
  return x;
}

/** Überspringt die Bewegungen bis zur nächsten Wahl bzw. zum Ende (Leertaste). */
export function ueberspringe(ab: Ablauf, t: number): Ablauf {
  let x = ab;
  for (let i = 0; i < 8 && PHASE[x.phase].dauer !== null; i++) x = { ...naechste(x, t), seit: t };
  return x;
}

/** Kann der Spieler jetzt ein Kommando geben? (Schon während der Ansage: Wer früh sieht, darf früh wählen.) */
export function kannWaehlen(ab: Ablauf): boolean {
  return PHASE[ab.phase].ansage && !ab.zustand.vorbei;
}

/** Der Spieler wählt ein Kommando: Im Zweispieler-Kampf erst verdeckt für Drache 1, dann für Drache 2; sonst sofort Ausführung. */
export function waehle(a: Kampfaufgabe, ab: Ablauf, kommando: Kommando, t: number): Ablauf {
  if (!kannWaehlen(ab)) return ab;
  if (a.zweispieler) {
    if (ab.amZug !== 'gegner') {
      return { ...ab, phase: 'wahl', seit: t, amZug: 'gegner', gewaehltEigen: kommando };
    }
    if (!ab.gewaehltEigen) return ab;
    const zuege: KampfZug[] = [...ab.zuege, { kommando: ab.gewaehltEigen, gegnerKommando: kommando }];
    return {
      ...ab, zuege, zustand: kampfVerlauf(a, zuege), phase: 'ausfuehrung', seit: t,
      amZug: 'eigen', gewaehltEigen: null, vorher: { eigen: ab.zustand.eigen, gegner: ab.zustand.gegner },
    };
  }
  const zug: KampfZug = ab.blick ? { kommando, auge: true } : { kommando };
  const zuege = [...ab.zuege, zug];
  return { ...ab, zuege, zustand: kampfVerlauf(a, zuege), phase: 'ausfuehrung', seit: t, vorher: { eigen: ab.zustand.eigen, gegner: ab.zustand.gegner } };
}

/** Im Zweispieler-Kampf: Zurück zu Drache 1, solange Drache 2 noch nicht gewählt hat. */
export function zurueckZumErsten(ab: Ablauf, t: number): Ablauf {
  if (ab.phase !== 'wahl' || ab.amZug !== 'gegner') return ab;
  return { ...ab, seit: t, amZug: 'eigen', gewaehltEigen: null };
}

/** Kann das Ruhige Auge jetzt eingesetzt werden? */
export function kannSchauen(ab: Ablauf): boolean {
  return kannWaehlen(ab) && ab.blick === null && ab.zustand.augeUebrig > 0;
}

/** Ruhiges Auge: Der Gegner zeigt seine wahre Absicht (sichere Ansage); die Ansage beginnt noch einmal. */
export function schaue(a: Kampfaufgabe, ab: Ablauf, t: number): Ablauf {
  if (!kannSchauen(ab)) return ab;
  return { ...ab, blick: blickMitAuge(a, ab.zuege), phase: 'ansage', seit: t };
}

/** Die Ansage, die gerade zu sehen ist (in Ansage und Wahl), sonst `null`. */
export function sichtbareAnsage(ab: Ablauf): Ansage | null {
  if (!PHASE[ab.phase].ansage) return null;
  return ab.blick ?? ab.zustand.ansage;
}

/** Der Gang, der gerade ausgeführt bzw. aufgelöst wird. */
export function laufenderGang(ab: Ablauf): Gang | null {
  return PHASE[ab.phase].gangLaeuft ? (ab.zustand.gaenge.at(-1) ?? null) : null;
}

/**
 * Der zuletzt aufgelöste Gang (für den Bericht unter der Bühne): Er bleibt stehen, während der nächste angesagt und
 * gewählt wird, und wechselt erst, wenn der neue Gang aufgelöst ist.
 */
export function berichtGang(ab: Ablauf): Gang | null {
  const g = ab.zustand.gaenge;
  return PHASE[ab.phase].aufgeloest ? (g.at(-1) ?? null) : (g.at(-2) ?? null);
}

/** Bänder und Kraft, wie sie gerade zu sehen sind: vor dem Gang, solange er ausgeführt wird, danach der neue Stand. */
export function sichtbareSeiten(ab: Ablauf): { readonly eigen: Seite; readonly gegner: Seite } {
  return PHASE[ab.phase].aufgeloest ? { eigen: ab.zustand.eigen, gegner: ab.zustand.gegner } : ab.vorher;
}

/** Gang-Nummer (1, 2, …) des Gangs, der gerade läuft bzw. als Nächstes kommt. */
export function gangNummer(ab: Ablauf): number {
  const n = ab.zustand.gaenge.length;
  // Vor der Ausführung (Ansage, Wahl) zählt schon der kommende Gang
  return PHASE[ab.phase].ansage ? n + 1 : n;
}

/** Führungsgüte des simulierten Spielers im Testmodus. */
export const TEST_P = { gut: 1, mittel: P_SAUBER, schwach: 0.25 } as const satisfies Readonly<Record<Spielstaerke, number>>;

/**
 * Testmodus: Die Züge eines simulierten Spielers (Pilot des Kerns, `kampf.erzeugePilot`), mit dem Ruhigen Auge dort, wo
 * er es einsetzt. Das Spiel führt sie wie Eingaben aus.
 */
export function testZuege(a: Kampfaufgabe, staerke: Spielstaerke, seed: number): KampfZug[] {
  return pilotZuege(a, TEST_P[staerke], seed);
}

/** Die Züge eines Piloten der Führungsgüte p. Mit dem Seed der Aufgabe sind es die, nach denen der Kern das Personal wertet. */
export function pilotZuege(a: Kampfaufgabe, p: number, seed: number): KampfZug[] {
  const pilot = kampf.erzeugePilot(p, seed);
  if (a.zweispieler) {
    const zustand = kampf.simuliereKampf({ ...a, zweispieler: undefined, eigen: { ...a.eigen, auge: 0 } }, pilot);
    return zustand.gaenge.map((g) => ({ kommando: g.kommando, gegnerKommando: g.gegnerKommando }));
  }
  const zuege: KampfZug[] = [];
  kampf.simuliereKampf(a, (sicht) => {
    let auge = false;
    const k = pilot({ ...sicht, blick: () => { const b = sicht.blick(); if (b) auge = true; return b; } });
    if (k) zuege.push(auge ? { kommando: k, auge: true } : { kommando: k });
    return k;
  });
  return zuege;
}
