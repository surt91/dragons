/**
 * Einstellungen der Oberfläche (im Browser gespeichert, nicht im Spielstand).
 * Der spielrelevante Assistenzmodus liegt im Spielstand (`setzeAssistenzmodus`).
 */

import { lasseBildschirmAn } from './bildschirm.ts';
import { bedientPerFinger } from './geraet.ts';
import { type Kampftempo, istKampftempo } from './kampftempo.ts';
import { haltImVollbild } from './vollbild.ts';

export interface Einstellungen {
  /** Klänge, Klickgeräusche und Taktgeräusche in Minispielen. */
  ton: boolean;
  /** Leiser Raumklang je Raum (Hof, Stall, Bruthaus, Kontor, Stadt …); zu Beginn aus: Das Dauerrauschen wirkt leicht wie ein Fehler. */
  raumklang: boolean;
  musik: boolean;
  /** Lautstärke der Musik, 0 … 1. */
  musikLautstaerke: number;
  /** Briefe, Abenteuer und Sprüche vorlesen; auch der Knopf im Fensterkopf stellt das um. */
  stimmen: boolean;
  /** Größere Grundschrift. */
  grosseSchrift: boolean;
  /** Dekorative Bewegungen reduzieren (zusätzlich zur Systemvorgabe). */
  wenigBewegung: boolean;
  /** Bildschirm geht nicht aus, solange das Spiel zu sehen ist; ohne Wahl an Handys und Tablets an, am Rechner aus. */
  bildschirmAn: boolean;
  /** Spiel im Vollbild, ohne die Leisten von Browser und Gerät; ohne Wahl an Handys und Tablets an, am Rechner aus. */
  vollbild: boolean;
  /** Kampf: die Ansage des Gegners auch als Text zeigen (die Beobachtung, nicht die Deutung). */
  kampfZeichenAnsagen: boolean;
  /** Kampf: Spickzettel aufgeklappt (zu Beginn zu: Die Zeichen stehen hinter den Info-Zeichen der Kommandos; Taste H). */
  kampfSpickzettel: boolean;
  /** K.-o.-Kampf: wie schnell die Uhr läuft. */
  kampftempo: Kampftempo;
}

const SCHLUESSEL = 'drachengestuet.einstellungen.v1';

const PER_FINGER = typeof matchMedia === 'function' && bedientPerFinger();

const STANDARD: Einstellungen = {
  ton: true,
  raumklang: false,
  musik: true,
  musikLautstaerke: 0.6,
  stimmen: true,
  grosseSchrift: false,
  wenigBewegung: false,
  bildschirmAn: PER_FINGER,
  vollbild: PER_FINGER,
  kampfZeichenAnsagen: false,
  kampfSpickzettel: false,
  kampftempo: 'normal',
};

function laden(): Einstellungen {
  try {
    const roh = localStorage.getItem(SCHLUESSEL);
    if (!roh) return { ...STANDARD };
    const gelesen = JSON.parse(roh) as Partial<Einstellungen>;
    return {
      ton: gelesen.ton !== false,
      raumklang: gelesen.raumklang === true,
      musik: gelesen.musik !== false,
      musikLautstaerke: typeof gelesen.musikLautstaerke === 'number' ? Math.min(1, Math.max(0, gelesen.musikLautstaerke)) : STANDARD.musikLautstaerke,
      stimmen: gelesen.stimmen !== false,
      grosseSchrift: gelesen.grosseSchrift === true,
      wenigBewegung: gelesen.wenigBewegung === true,
      bildschirmAn: typeof gelesen.bildschirmAn === 'boolean' ? gelesen.bildschirmAn : STANDARD.bildschirmAn,
      vollbild: typeof gelesen.vollbild === 'boolean' ? gelesen.vollbild : STANDARD.vollbild,
      kampfZeichenAnsagen: gelesen.kampfZeichenAnsagen === true,
      kampfSpickzettel: gelesen.kampfSpickzettel === true,
      kampftempo: istKampftempo(gelesen.kampftempo) ? gelesen.kampftempo : STANDARD.kampftempo,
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
    $effect(() => (einstellungen.bildschirmAn ? lasseBildschirmAn() : undefined));
    $effect(() => (einstellungen.vollbild ? haltImVollbild() : undefined));
  });
}

/** Ob Bewegung reduziert werden soll (Einstellung oder Systemvorgabe). */
export function bewegungReduziert(): boolean {
  // die Abfrage einmal anlegen: die Minispiele fragen in jedem Bild (Leistungsmessung K8)
  systemReduziert ??= matchMedia('(prefers-reduced-motion: reduce)');
  return einstellungen.wenigBewegung || systemReduziert.matches;
}
let systemReduziert: MediaQueryList | undefined;
