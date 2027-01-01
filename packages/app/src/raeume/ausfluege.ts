/**
 * Szenenbilder der Ausflüge und Abenteuer (ADR 0032, Bauabschnitt 1):
 * Jede Szene bekommt ein eigenes 3:2-Bild unter `ausfluege/<szene-id>` (Bedarfsbild, `vorladen: 'bedarf'`), mit
 * Rückfall auf ein Ersatzbild oder das Bild des Ausflugsziels `ausfluege/ziel-<ziel-id>`, bis alle Szenen gemalt sind.
 *
 * `SZENENBILD_LAGE` legt für jedes Szenenbild vollständig fest, wie und wo der eigene Drache davor erscheint
 * (ADR 0032, Nachtrag 2026-12-07). Die Lage gehört zum Bild, nicht zur Szene: Ersatzbilder und Bildfassungen
 * (`SzenenTextFassung.bild`) zeigen den Drachen so, wie es das tatsächlich gezeigte Bild verlangt.
 * - `'ganz-…'`: volle Papierfigur auf dem Vordergrundstreifen der freien Bildseite (offene Landschaften, große Gewölbe).
 * - `'nah-…'`: großer Vordergrund-Anschnitt (Kopf und Hals ragen aus der freien unteren Ecke ins Bild) für
 *   Nahaufnahmen und Bilder, deren Hauptmotiv bis in die untere Bildhälfte reicht.
 * - `'ohne'`: reine Kulisse ohne Drachen (enge Innenräume, kein freier Rand).
 * Der Drache verdeckt nie das Hauptmotiv (Auftraggeber 2026-12-04). Vollständigkeit gegen alle Bilder unter
 * `ausfluege/` im Manifest prüft `packages/app/test/abenteuer.test.ts`.
 */
import { type AusflugszielId, kalender } from '@drachen/kern';
import { gibtBild } from './bilder.ts';
import type { BildId } from './typen.ts';

/** Wie der eigene Drache im 3:2-Szenenbild gezeigt wird. */
export type SzenenDrache = 'ganz' | 'nah' | 'ohne';

/** Freie Bildseite, an der der Drache steht (bei `nah`: die untere Ecke dieser Seite). */
export type SzenenSeite = 'links' | 'rechts';

/** Darstellung und Lage des Drachen in einem Szenenbild. */
export type SzenenLage = 'ganz-links' | 'ganz-rechts' | 'nah-links' | 'nah-rechts' | 'ohne';

/** Was eine Lage bedeutet: Darstellung und Seite (`null` ohne Drachen). */
export const SZENEN_LAGEN = {
  'ganz-links': { drache: 'ganz', seite: 'links' },
  'ganz-rechts': { drache: 'ganz', seite: 'rechts' },
  'nah-links': { drache: 'nah', seite: 'links' },
  'nah-rechts': { drache: 'nah', seite: 'rechts' },
  ohne: { drache: 'ohne', seite: null },
} as const satisfies Readonly<Record<SzenenLage, { readonly drache: SzenenDrache; readonly seite: SzenenSeite | null }>>;

/**
 * Lage des Drachen je Szenenbild (Schlüssel ohne `ausfluege/`), für jedes Bild bewusst gewählt nach seinem
 * Hauptmotiv; keine stille Voreinstellung (geprüft in `test/abenteuer.test.ts`). Kommentare nennen das Hauptmotiv,
 * wo es die Wahl begründet.
 */
export const SZENENBILD_LAGE: Readonly<Record<string, SzenenLage>> = {
  'bergsee-bad': 'ganz-links',
  'bergsee-einsiedelei': 'ganz-links',
  'bergsee-kristall': 'ganz-links',
  'bergsee-spiegel': 'ganz-links',
  'bruch-geruecht': 'ganz-rechts', // Pilzkorb unten links
  'bruch-karren': 'ganz-links',
  'bruch-mitte': 'ganz-rechts', // Korb auf der Insel in der Mitte links
  'bruch-rand': 'ganz-links',
  'brunnen-geruecht': 'nah-links', // Ziegen vor dem Torbogen in der Bildmitte
  'brunnen-magnet': 'nah-links', // Brunnen groß im Bild; ganz wirkte der Drache daneben zu klein (Auftraggeber 2026-12-10)
  'brunnen-schreihals': 'nah-links', // Brunnen mit Uhu groß rechts der Mitte; links frei (Auftraggeber 2026-12-10)
  'brunnen-stimmen': 'nah-links', // Brunnen mitten im Bild bis in die untere Hälfte
  drachenruh: 'ganz-links',
  'geroell-geruecht': 'ganz-links',
  'geroell-hoehle': 'ganz-links',
  'geroell-rutsch': 'ganz-links',
  'geroell-spuren': 'ganz-links',
  'gewoelbe-grundriss': 'ganz-links', // Baurollen und Steintisch rechts; linker Steinboden frei
  'gewoelbe-halle': 'ganz-links', // Sieben Sockel und Mittelpodest rechts; linker Boden frei
  'gewoelbe-pforte': 'ganz-links', // Offene Vertäfelung, Gittertür und Jost rechts; linke Dielen frei
  'gewoelbe-schluessel': 'ganz-rechts', // Schmiede und Gerda links; rechter Vorplatz frei
  'glocke-barren': 'ganz-links', // Werkbank mit Lehmformen und Bronzebarren rechts; linker Boden frei
  'glocke-giesshuette': 'ganz-links', // Alte Gießhütte rechts am Bach; linkes Ufer frei
  'glocke-heimweg': 'ganz-links',
  'glocke-kapelle': 'nah-links', // Kapelle über Mitte und rechte Hälfte; links unten frei
  'glocke-mittag': 'ganz-links', // Glockenrahmen und Torbogen rechts der Mitte, linke Hälfte frei
  'glocke-mittag-ruhe': 'ganz-links', // Glockenrahmen und Torbogen rechts der Mitte, linke Hälfte frei
  'glocke-schlucht': 'nah-links', // Torbogen mitten im Bild
  'glocke-sichtung': 'ganz-links', // Grauschwinge auf der Mauer rechts oben, linke Hälfte frei
  'gruft-abstieg': 'ganz-links',
  'gruft-begegnung': 'nah-links', // Skelett mit Kopf links der Mitte
  'gruft-epilog': 'ganz-links',
  'gruft-ruhe': 'ganz-links',
  'handschuh-bode': 'ganz-links', // Imker Bode und Bienenstand rechts; linker Wiesenweg frei
  'handschuh-fund': 'nah-links', // Erstarrter Handschuh auf dem Steinabsatz rechts der Mitte
  'handschuh-schwarm': 'ganz-links', // Lindenast mit Bienenschwarm und Fangkorb rechts; linkes Bachufer frei
  'handschuh-spalte': 'ganz-links',
  'handschuh-ufer': 'ganz-links',
  'harfe-saiten': 'ganz-rechts', // Schmiede, Wasserrad und Gerda am Zieheisen links; rechter Weg frei
  'horn-geschenk': 'ganz-links',
  'horn-kessel': 'ganz-links',
  'horn-pruefung': 'ganz-links',
  'horn-scharte-heimweg': 'ganz-links', // Kesselrand über dem Wolkenmeer, Gestalt und Felsen rechts
  'horn-windscharte': 'ganz-links',
  'horn-wolkenwand': 'ganz-links',
  'koehlerin-huette': 'ganz-links',
  'koehlerin-kaestchen': 'ganz-links',
  'koehlerin-meiler': 'nah-links', // Meiler über die ganze Bildmitte
  'krone-horst': 'ganz-links', // Alter Horst und Bernsteintafel in der rechten Hälfte
  'krone-klamm': 'ganz-links',
  'krone-nebel': 'ganz-links',
  'krone-steinkreis': 'ganz-links',
  'kueste-duenen': 'ganz-links',
  'kueste-ebbe': 'ganz-links',
  'kueste-fischer': 'nah-links', // Boot und Steg in der Mitte
  'kueste-gezeitenbecken': 'ganz-links',
  'kueste-strandgut': 'ganz-links',
  'kueste-wellen': 'ganz-links',
  'laterne-bernstein': 'ganz-links', // Basaltfelsen und Bernstein rechts; linker Strand frei
  'laterne-heimweg': 'ganz-links',
  'laterne-kessel': 'ganz-links', // Wiebke mit Harzkessel rechts; linker Steg frei
  'laterne-klippe': 'ganz-links',
  'laterne-licht': 'ohne', // Enge verglaste Laternen-Galerie oben im Leuchtturm
  'laterne-turm': 'ohne', // Enge runde Steinkammer im Inneren des Leuchtturms
  'laterne-wiebke': 'ganz-rechts', // Kapitänin Wiebke mit Laterne links; rechter Steg frei
  'leuchten-feuer': 'ganz-links',
  'leuchten-geruecht': 'ganz-rechts', // Boot links oben am Ufer
  'leuchten-schildkroeten': 'nah-links', // Schildkröten über den ganzen Strand
  'lichterfest-eis': 'nah-links', // Schlitten und Eisloch in der Mitte
  'lichterfest-geruecht': 'ganz-links',
  'lichterfest-nacht': 'nah-links', // Lichterkreis über die ganze Bildbreite
  'lichterfest-spirale': 'ohne', // Lichterspirale füllt die untere Bildhälfte
  'namensband-fund': 'nah-links', // Lederband mit Messingschild unten rechts am Stamm
  'namensband-kreide': 'ganz-links', // Steile Kreideklippe mit weißer Ader und Seil rechts; linker Pfad frei
  'namensband-lichtung': 'ganz-links',
  'namensband-wurzel': 'nah-links', // Wurzelhöhle in der Mitte
  'nebelinseln-basalt': 'ganz-links',
  'nebelinseln-heide': 'ganz-links',
  'nebelinseln-landung': 'ganz-links',
  'nebelinseln-lichtung': 'ganz-links',
  'nebelinseln-lied': 'nah-links', // Steinkreis über die Bildmitte
  'nebelinseln-moewen': 'ganz-links',
  'netzdieb-brandung': 'ganz-links',
  'netzdieb-geruecht': 'ganz-links',
  'netzdieb-grotte': 'ganz-links',
  'netzdieb-klippe': 'ganz-links',
  'netzdieb-steg': 'nah-links', // Boot links der Mitte am Steg
  'odila-harfe': 'ohne', // Innenraum von Odilas Steinstube mit Windharfe und Chronik
  'odila-name': 'ohne', // Innenraum von Odilas Steinstube mit Messingschild und Chronik
  'odila-pfad': 'ganz-links',
  'odila-stube': 'ohne', // Enge Wohn- und Studierstube; Drache wartet draußen am Fenster
  'post-forsthaus': 'ganz-links',
  'post-hafen': 'ganz-links',
  'post-hohlweg': 'ganz-links',
  'post-poststube': 'ganz-links',
  'post-sennhuette': 'ganz-links',
  'reiter-burghof': 'ganz-links', // Pergamentplan, Stufen und Kellertür in der rechten Hälfte
  'reiter-graben': 'ganz-links',
  'reiter-helm': 'ganz-links',
  'reiter-keller': 'nah-links', // Kellertür in der Mitte
  'ruinen-dohlen': 'ganz-links',
  'ruinen-gewitter': 'ganz-links',
  'ruinen-mosaik': 'nah-links', // Mosaik am Boden in der Mitte
  'ruinen-truhe': 'ganz-links',
  'ruinen-turm': 'ganz-links',
  'ruinen-warme-steine': 'ganz-links',
  'schlitten-drache': 'nah-links', // Schneedrache in der Mitte
  'schlitten-geruecht': 'ganz-rechts', // Schlitten am Zaun links
  'schlitten-hang': 'nah-links', // Teekanne auf dem Stumpf rechts; links nur einer der Schlitten
  'steinei-asche': 'ganz-links', // Köhler an der Aschegrube vor dem Meiler rechts; linke Lichtung frei
  'steinei-firn': 'nah-links', // Vereistes Steinei in der Mitte
  'steinei-fund': 'nah-links', // Steinei im Nest rechts der Mitte
  'steinei-grat': 'ganz-links',
  'steinei-meiler': 'ganz-links', // Rauchender Kohlenmeiler und Köhler rechts; linke Lichtung frei
  'steinkreis-harfe': 'ganz-rechts', // Steinkreis mit gerissener Windharfe links der Mitte; rechter Heidepfad frei
  'steinkreis-nebel': 'nah-links', // Steine über die ganze Breite
  'steinkreis-waechter': 'ganz-links',
  'stern-abend': 'nah-links',
  'stern-geruecht': 'nah-rechts', // Fernrohr links, Turm rechts der Mitte
  'stern-krater': 'nah-links', // Meteorit im Eiskrater
  'stern-nacht': 'ganz-links',
  'stern-schneise': 'ganz-rechts', // Schneise von links unten in die Bildmitte
  'wald-baumstamm': 'ganz-links',
  'wald-bach': 'ganz-links',
  'wald-eichhoernchen': 'ganz-links',
  'wald-pilze': 'nah-rechts', // rote Hüte links (der Text nennt sie); rechts nur gelbe Pilze
  'wald-vogelsang': 'ganz-links',
  'wolkenkamm-abdruck': 'ganz-links',
  'wolkenkamm-adler': 'ganz-links',
  'wolkenkamm-aufstieg': 'ganz-links',
  'wolkenkamm-aufwind': 'ganz-links',
  'wolkenkamm-gletscherbach': 'ganz-links',
  'wolkenkamm-horst': 'ganz-links',
  'wrack-ebbe': 'ganz-links',
  'wrack-kompass': 'ganz-links',
  'wrack-sandbank': 'ganz-links',
};

/** Abweichende Größe und Lage der ganzen Figur (`'ganz-…'`) in einem Szenenbild. */
export interface SzenenFigur {
  /** Größe gegenüber der Grundgröße (1). */
  readonly groesse: number;
  /** Abstand der Figur vom Bildrand ihrer Seite in Prozent der Bildbreite (Grundlage 6). */
  readonly rand: number;
}

/** Grundgröße und -lage der ganzen Figur, für alle Szenenbilder ohne eigenen Eintrag. */
export const SZENEN_FIGUR_GRUND: SzenenFigur = { groesse: 1, rand: 6 };

/**
 * Szenenbilder, deren Kulisse näher herangeht als üblich oder deren Bildaufbau eine andere Lage verlangt
 * (der Drache wirkt sonst neben Zaun, Tür oder Tier zu klein oder steht ungünstig im Bild).
 */
export const SZENENBILD_FIGUR: Readonly<Record<string, Partial<SzenenFigur>>> = {
  // Lattenzaun und Hund stehen nah am Betrachter: Drache überragt den Zaun, steht links und lässt Raum zum Hund
  'post-forsthaus': { groesse: 1.25, rand: -4 },
  // Der Stamm liegt nah und reicht über die ganze Breite: Der Drache steht davor und überragt ihn (Auftraggeber 2027-01-01)
  'wald-baumstamm': { groesse: 1.5, rand: -2 },
};

/** Endung der Winterfassung eines Szenenbilds: gleicher Bildaufbau im Schnee, daher gleiche Lage des Drachen. */
export const WINTERFASSUNG = '-winter';

/** Schlüssel eines Szenenbilds in den Tabellen (`ausfluege/<schlüssel>`); eine Winterfassung zählt als ihr Grundbild. */
const bildSchluessel = (bildId: BildId): string => bildId.replace(/^ausfluege\//, '').replace(new RegExp(`${WINTERFASSUNG}$`), '');

/** Darstellung und Lage des Drachen vor diesem Szenenbild; wirft bei Bildern ohne Eintrag (Test deckt alle ab). */
export function szenenbildLage(bildId: BildId): SzenenLage {
  const lage = SZENENBILD_LAGE[bildSchluessel(bildId)];
  if (!lage) throw new Error(`Szenenbild „${bildId}“ fehlt in SZENENBILD_LAGE (raeume/ausfluege.ts)`);
  return lage;
}

/** Größe und Lage der ganzen Figur vor diesem Szenenbild. */
export function szenenbildFigur(bildId: BildId): SzenenFigur {
  return { ...SZENEN_FIGUR_GRUND, ...SZENENBILD_FIGUR[bildSchluessel(bildId)] };
}

/**
 * Vorläufige Ersatzbilder für neue Szenen oder Bildfassungen (`SzenenTextFassung.bild`), die noch kein eigenes
 * Szenenbild haben (Bildschlüssel → vorhandenes Bild). Ein Eintrag wird gelöscht, sobald `ausfluege/<schlüssel>` im
 * Manifest steht (geprüft in `test/abenteuer.test.ts`; Platzhalter, App-Regel 10).
 */
export const AUSFLUG_SZENEN_ERSATZBILD: Readonly<Record<string, string>> = {
};

/** Das Szenenbild, wie es in dieser Woche aussieht: im Winter seine Winterfassung, falls es sie gibt. */
export function szenenbildInWoche(bildId: BildId, woche: number, gibt: (id: string) => boolean = gibtBild): BildId {
  const winter = `${bildId}${WINTERFASSUNG}`;
  return kalender(woche).jahreszeit === 'winter' && gibt(winter) ? winter : bildId;
}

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
