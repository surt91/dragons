/**
 * Einstellungen der Oberfläche (im Browser gespeichert, nicht im Spielstand).
 * Der spielrelevante Assistenzmodus liegt im Spielstand (`setzeAssistenzmodus`).
 */

export interface Einstellungen {
  /** Taktgeräusche in Minispielen. */
  ton: boolean;
  /** Größere Grundschrift. */
  grosseSchrift: boolean;
  /** Dekorative Bewegungen reduzieren (zusätzlich zur Systemvorgabe). */
  wenigBewegung: boolean;
}

const SCHLUESSEL = 'drachengestuet.einstellungen.v1';

const STANDARD: Einstellungen = {
  ton: true,
  grosseSchrift: false,
  wenigBewegung: false,
};

function laden(): Einstellungen {
  try {
    const roh = localStorage.getItem(SCHLUESSEL);
    if (!roh) return { ...STANDARD };
    const gelesen = JSON.parse(roh) as Partial<Einstellungen>;
    return {
      ton: gelesen.ton !== false,
      grosseSchrift: gelesen.grosseSchrift === true,
      wenigBewegung: gelesen.wenigBewegung === true,
    };
  } catch {
    return { ...STANDARD };
  }
}

export const einstellungen: Einstellungen = $state(laden());

/** Speichert Änderungen und überträgt sie auf das Dokument (einmal beim Start aufrufen). */
export function einstellungenVerbinden(): () => void {
  return $effect.root(() => {
    $effect(() => {
      const wert: Einstellungen = { ...einstellungen };
      try {
        localStorage.setItem(SCHLUESSEL, JSON.stringify(wert));
      } catch {
        // Privater Modus o. Ä.: Einstellungen gelten dann nur für diese Sitzung.
      }
      const html = document.documentElement;
      html.dataset.schrift = wert.grosseSchrift ? 'gross' : 'normal';
      html.dataset.bewegung = wert.wenigBewegung ? 'wenig' : 'normal';
    });
  });
}

/** Ob Bewegung reduziert werden soll (Einstellung oder Systemvorgabe). */
export function bewegungReduziert(): boolean {
  return einstellungen.wenigBewegung || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
