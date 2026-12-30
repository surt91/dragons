/**
 * Reaktiver Store für das optionale Lehrjahr-Tutorial (im Browser gespeichert, kein Spielstand-Versionssprung).
 */
import type { Spielstand } from '@drachen/kern';
import type { FensterArt, RaumId } from './fenster.ts';
import { offenerPlatz } from './offener-platz.ts';
import { platzSchluessel } from './platz-schluessel.ts';
import {
  TUTORIAL_SCHRITTE,
  TUTORIAL_SCHRITT_IDS,
  type TutorialSchritt,
  type TutorialSchrittId,
  naechsterTutorialSchritt,
  schrittErfuellt,
} from './tutorial.ts';

interface GespeichertesTutorial {
  readonly aktiv: boolean;
  readonly seed: number | null;
  readonly erledigt: readonly TutorialSchrittId[];
}

/** Der Fortschritt gehört zum Gestüt (ADR 0050). */
const schluessel = (): string => platzSchluessel('tutorial', offenerPlatz());

const LEER: GespeichertesTutorial = { aktiv: false, seed: null, erledigt: [] };

function laden(): GespeichertesTutorial {
  try {
    const roh = localStorage.getItem(schluessel());
    if (!roh) return LEER;
    const g = JSON.parse(roh) as Partial<GespeichertesTutorial>;
    const gueltig = new Set<string>(TUTORIAL_SCHRITT_IDS);
    const erledigt = Array.isArray(g.erledigt)
      ? g.erledigt.filter((x): x is TutorialSchrittId => typeof x === 'string' && gueltig.has(x))
      : [];
    return {
      aktiv: g.aktiv === true,
      seed: typeof g.seed === 'number' ? g.seed : null,
      erledigt,
    };
  } catch {
    return LEER;
  }
}

function sichern(wert: GespeichertesTutorial): void {
  try {
    localStorage.setItem(schluessel(), JSON.stringify(wert));
  } catch {
    // Privater Modus o. Ä.
  }
}

/** Ein frisch begonnenes Lehrjahr, wie es im Browserspeicher steht (für ein Gestüt, das erst angelegt wird). */
export function neuesTutorial(weltsamen: number): string {
  return JSON.stringify({ aktiv: true, seed: weltsamen, erledigt: [] } satisfies GespeichertesTutorial);
}

function erzeugeTutorialStore() {
  let aktiv = $state(LEER.aktiv);
  let seed = $state<number | null>(LEER.seed);
  let erledigt = $state<TutorialSchrittId[]>([...LEER.erledigt]);

  const speichere = () => sichern({ aktiv, seed, erledigt });

  return {
    /** Holt den Fortschritt des offenen Gestüts (einmal beim Start, wenn feststeht, welches das ist). */
    lade(): void {
      const g = laden();
      aktiv = g.aktiv;
      seed = g.seed;
      erledigt = [...g.erledigt];
    },
    get aktiv() {
      return aktiv;
    },
    get erledigt(): readonly TutorialSchrittId[] {
      return erledigt;
    },
    get schritt(): TutorialSchritt | null {
      return aktiv ? naechsterTutorialSchritt(erledigt) : null;
    },
    get nummer(): number {
      const s = naechsterTutorialSchritt(erledigt);
      return s ? TUTORIAL_SCHRITTE.findIndex((x) => x.id === s.id) + 1 : TUTORIAL_SCHRITTE.length;
    },
    get abgeschlossen(): boolean {
      return aktiv && naechsterTutorialSchritt(erledigt) === null;
    },
    /** Startet das Lehrjahr neu (z. B. beim Gründen oder über das Menü). */
    starte(weltsamen: number): void {
      aktiv = true;
      seed = weltsamen;
      erledigt = [];
      speichere();
    },
    /** Schaltet das Tutorial ab. */
    beende(): void {
      aktiv = false;
      speichere();
    },
    /** Schaltet im Menü an oder aus (behält Fortschritt bei demselben Weltsamen). */
    setzeAktiv(an: boolean, weltsamen: number): void {
      aktiv = an;
      if (an && seed !== weltsamen) {
        seed = weltsamen;
        erledigt = [];
      }
      speichere();
    },
    /** Überspringt den aktuellen Schritt. */
    ueberspringe(): void {
      const s = naechsterTutorialSchritt(erledigt);
      if (!s) return;
      erledigt = [...erledigt, s.id];
      speichere();
    },
    /** Prüft am aktuellen Stand, ob der aktuelle Schritt erledigt wurde. */
    pruefe(stand: Spielstand, raum: RaumId | null, fenster: FensterArt | null): void {
      if (!aktiv) return;
      if (seed !== null && seed !== stand.zufall.seed) {
        seed = stand.zufall.seed;
        erledigt = [];
      }
      let geaendert = false;
      const neu = [...erledigt];
      for (const s of TUTORIAL_SCHRITTE) {
        if (neu.includes(s.id)) continue;
        if (schrittErfuellt(s.id, stand, raum, fenster)) {
          neu.push(s.id);
          geaendert = true;
        } else {
          break;
        }
      }
      if (geaendert) {
        erledigt = neu;
        speichere();
      }
    },
  };
}

export const tutorial = erzeugeTutorialStore();
