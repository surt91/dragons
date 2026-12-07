/**
 * Szenenbilder der Ausflüge und Abenteuer (ADR 0032, Bauabschnitt 1):
 * Jede Szene bekommt ein eigenes 3:2-Bild unter `ausfluege/<szene-id>` (Bedarfsbild, `vorladen: 'bedarf'`), mit
 * Rückfall auf das Bild des Ausflugsziels `ausfluege/ziel-<ziel-id>`, bis alle Szenen gemalt sind.
 *
 * `AUSFLUG_SZENEN_DRACHE` legt für jede Szene vollständig fest, wie der eigene Drache im Bild erscheint:
 * - `'ganz'`: volle Papierfigur links auf dem Vordergrundstreifen (offene Landschaften, große Höhlen/Gewölbe).
 * - `'nah'`: großer Vordergrund-Anschnitt (Kopf und Hals ragen von links unten ins Bild) für Nahaufnahmen.
 * - `'ohne'`: reine Kulisse ohne Drachen (enge Innenräume oder links im Vordergrund belegte Bildausschnitte).
 * Vollständigkeit gegen `AUSFLUG_SZENEN` prüft `packages/app/test/abenteuer.test.ts`.
 */
import type { AusflugszielId } from '@drachen/kern';
import { gibtBild } from './bilder.ts';
import type { BildId } from './typen.ts';

/** Wie der eigene Drache im 3:2-Szenenbild gezeigt wird. */
export type SzenenDrache = 'ganz' | 'nah' | 'ohne';

/**
 * Vollständige Zuordnung aller Ausflugsszenen (`AUSFLUG_SZENEN`): keine stille Voreinstellung bei neuen Szenen,
 * sondern eine bewusste Entscheidung je Bild (geprüft in `test/abenteuer.test.ts`).
 */
export const AUSFLUG_SZENEN_DRACHE: Readonly<Record<string, SzenenDrache>> = {
  // Alltagsszenen
  'bergsee-bad': 'ganz',
  'bergsee-einsiedelei': 'ganz',
  'bergsee-kristall': 'ganz',
  'bergsee-spiegel': 'ganz',
  'kueste-duenen': 'ganz',
  'kueste-ebbe': 'ganz',
  'kueste-fischer': 'ganz',
  'kueste-gezeitenbecken': 'ganz',
  'kueste-strandgut': 'ganz',
  'kueste-wellen': 'ganz',
  'nebelinseln-basalt': 'ganz',
  'nebelinseln-heide': 'ganz',
  'nebelinseln-landung': 'ganz',
  'nebelinseln-lichtung': 'ganz',
  'nebelinseln-lied': 'ganz',
  'nebelinseln-moewen': 'ganz',
  'ruinen-dohlen': 'ganz',
  'ruinen-gewitter': 'ganz',
  'ruinen-mosaik': 'ganz',
  'ruinen-turm': 'ganz',
  'ruinen-warme-steine': 'ganz',
  'wald-baumstamm': 'ganz',
  'wald-eichhoernchen': 'ganz',
  'wald-pilze': 'ganz',
  'wald-vogelsang': 'ganz',
  'wolkenkamm-abdruck': 'ganz',
  'wolkenkamm-adler': 'ganz',
  'wolkenkamm-aufstieg': 'ganz',
  'wolkenkamm-aufwind': 'ganz',
  'wolkenkamm-gletscherbach': 'ganz',
  'wolkenkamm-horst': 'ganz',

  // Schatzsuchen & eiserne Truhe
  'koehlerin-huette': 'ganz',
  'koehlerin-kaestchen': 'ganz',
  'koehlerin-meiler': 'ganz',
  'krone-horst': 'ganz',
  'krone-klamm': 'ganz',
  'krone-nebel': 'ganz',
  'krone-steinkreis': 'ganz',
  'reiter-burghof': 'ganz',
  'reiter-graben': 'ganz',
  'reiter-helm': 'ganz',
  'reiter-keller': 'ganz',
  'ruinen-truhe': 'ganz',
  'wrack-ebbe': 'ganz',
  'wrack-kompass': 'ganz',
  'wrack-sandbank': 'ganz',

  // Horn des uralten Wilddrachen
  'horn-geschenk': 'ganz',
  'horn-kessel': 'ganz',
  'horn-pruefung': 'ganz',
  'horn-scharte-heimweg': 'ganz',
  'horn-windscharte': 'ganz',
  'horn-wolkenwand': 'ganz',

  // Skelettdrachen-Quest (Bannstücke, Odila, Gruft)
  'glocke-heimweg': 'ganz',
  'glocke-kapelle': 'ganz',
  'glocke-mittag': 'ganz',
  'glocke-schlucht': 'ganz',
  'glocke-sichtung': 'ganz',
  'gruft-abstieg': 'ganz',
  'gruft-begegnung': 'ganz',
  'gruft-epilog': 'ganz',
  'gruft-ruhe': 'ganz',
  'handschuh-fund': 'nah', // Nahaufnahme von Handschuh und Zinnkruke auf dem Felsabsatz
  'handschuh-spalte': 'ganz',
  'handschuh-ufer': 'ganz',
  'laterne-heimweg': 'ganz',
  'laterne-klippe': 'ganz',
  'laterne-licht': 'ohne', // Enge verglaste Laternen-Galerie oben im Leuchtturm
  'laterne-turm': 'ohne', // Enge runde Steinkammer im Inneren des Leuchtturms
  'namensband-fund': 'nah', // Nahansicht des Lederbands mit Messingschild und Kreidesäckchen am Stamm
  'namensband-lichtung': 'ganz',
  'namensband-wurzel': 'ganz',
  'odila-pfad': 'ganz',
  'odila-stube': 'ohne', // Enge Wohn- und Studierstube; Drache wartet draußen am Fenster
  'steinei-firn': 'nah', // Nahaufnahme des vereisten Steineis an schmaler Klippenkante
  'steinei-fund': 'nah', // Nahaufnahme des Steineis im aufgetauten Nest am Felsvorsprung
  'steinei-grat': 'ganz',
  'steinkreis-harfe': 'ganz',
  'steinkreis-nebel': 'ganz',
  'steinkreis-waechter': 'ganz',

  // Abenteuer-Katalog (L5)
  'bruch-geruecht': 'ohne', // Großer Pilzkorb steht genau im Vordergrund links
  'bruch-karren': 'ganz',
  'bruch-mitte': 'ganz',
  'bruch-rand': 'ganz',
  'brunnen-geruecht': 'ganz',
  'brunnen-magnet': 'ganz',
  'brunnen-schreihals': 'ganz',
  'brunnen-stimmen': 'ganz',
  'geroell-geruecht': 'ganz',
  'geroell-hoehle': 'ganz',
  'geroell-rutsch': 'ganz',
  'geroell-spuren': 'ganz',
  'leuchten-feuer': 'ganz',
  'leuchten-geruecht': 'ganz',
  'leuchten-schildkroeten': 'ganz',
  'lichterfest-eis': 'ganz',
  'lichterfest-geruecht': 'ganz',
  'lichterfest-nacht': 'ganz',
  'lichterfest-spirale': 'ganz',
  'netzdieb-brandung': 'ganz',
  'netzdieb-geruecht': 'ganz',
  'netzdieb-grotte': 'ganz',
  'netzdieb-klippe': 'ganz',
  'netzdieb-steg': 'ganz',
  'post-forsthaus': 'ganz',
  'post-hafen': 'ganz',
  'post-hohlweg': 'ganz',
  'post-poststube': 'ganz',
  'post-sennhuette': 'ganz',
  'schlitten-drache': 'ganz',
  'schlitten-geruecht': 'ganz',
  'schlitten-hang': 'ganz',
  'stern-geruecht': 'ganz',
  'stern-abend': 'nah',
  'stern-krater': 'nah', // Nahaufnahme des Eiskraters mit faustgroßem Meteoriten
  'stern-nacht': 'ganz',
  'stern-schneise': 'ganz',
};

/** Abweichende Größe und Lage der ganzen Figur (`'ganz'`) in einer Szene. */
export interface SzenenFigur {
  /** Größe gegenüber der Grundgröße (1). */
  readonly groesse: number;
  /** Linker Rand der Figur in Prozent der Bildbreite (Grundlage 6). */
  readonly links: number;
}

/** Grundgröße und -lage der ganzen Figur, für alle Szenen ohne eigenen Eintrag. */
export const SZENEN_FIGUR_GRUND: SzenenFigur = { groesse: 1, links: 6 };

/**
 * Szenen, deren Kulisse näher herangeht als üblich oder deren Bildaufbau eine andere Lage verlangt
 * (der Drache wirkt sonst neben Zaun, Tür oder Tier zu klein oder steht ungünstig im Bild).
 */
export const AUSFLUG_SZENEN_FIGUR: Readonly<Record<string, Partial<SzenenFigur>>> = {
  // Lattenzaun und Hund stehen nah am Betrachter: Drache überragt den Zaun, steht links und lässt Raum zum Hund
  'post-forsthaus': { groesse: 1.25, links: -4 },
};

/** Größe und Lage der ganzen Figur in dieser Ausflugsszene. */
export function ausflugSzeneFigur(szeneId: string): SzenenFigur {
  return { ...SZENEN_FIGUR_GRUND, ...AUSFLUG_SZENEN_FIGUR[szeneId] };
}

/** Wie der eigene Drache in dieser Ausflugsszene dargestellt wird. */
export function ausflugSzeneDrache(szeneId: string): SzenenDrache {
  return AUSFLUG_SZENEN_DRACHE[szeneId] ?? 'ganz';
}

/**
 * Vorläufige Ersatzbilder für neue Szenen oder Bildfassungen (`SzenenTextFassung.bild`), die noch kein eigenes
 * Szenenbild haben (Bildschlüssel → vorhandenes Bild). Ein Eintrag wird gelöscht, sobald `ausfluege/<schlüssel>` im
 * Manifest steht (geprüft in `test/abenteuer.test.ts`; Platzhalter, App-Regel 10).
 */
export const AUSFLUG_SZENEN_ERSATZBILD: Readonly<Record<string, string>> = {
  // Ausklang nach den Proben mitten in einer Kette (K9): vorhandene Bilder des Ziels
  'horn-scharte-heimweg': 'wolkenkamm-aufstieg',
  'krone-horst': 'wolkenkamm-horst',
  'reiter-burghof': 'ruinen-warme-steine',
  // Bildfassung nach Grauschwinges Ruhe (K10): Burghof ohne den Fahlen, bis das eigene Bild da ist
  'glocke-sichtung-ruhe': 'ruinen-warme-steine',
};

/**
 * Manifest-Schlüssel des Szenenbilds für eine Ausflugsszene bzw. Bildfassung (`AusflugSzene.bild`), sonst ihr
 * vorläufiges Ersatzbild, sonst Bild des Ziels, sonst `null`.
 */
export function ausflugSzeneBild(szeneId: string, zielId?: AusflugszielId): BildId | null {
  const eigen = `ausfluege/${szeneId}`;
  if (gibtBild(eigen)) return eigen;
  const ersatz = AUSFLUG_SZENEN_ERSATZBILD[szeneId];
  if (ersatz && gibtBild(`ausfluege/${ersatz}`)) return `ausfluege/${ersatz}`;
  if (zielId) {
    const ziel = `ausfluege/ziel-${zielId}`;
    if (gibtBild(ziel)) return ziel;
  }
  return null;
}
