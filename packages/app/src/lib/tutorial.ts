/**
 * Optionales Lehrjahr-Tutorial (Roadmap Phase 6, design/oberflaeche/texte-und-hilfen.md#tutorial-geplant-für-10):
 * Reine Daten und Prüffunktionen (ohne Svelte) für die zwölf Schritte des ersten Spieljahrs.
 */
import type { Spielstand } from '@drachen/kern';
import type { Aktion, FensterArt, FensterAuftrag, RaumId } from './fenster.ts';
import type { InfoSchluessel } from './katalog.ts';

export const TUTORIAL_SCHRITT_IDS = [
  'stall',
  'plan',
  'weiter',
  'festtag',
  'schlupf',
  'tag',
  'post',
  'standardtafel',
  'paarung',
  'zuchtbuch',
  'labor',
  'kinderstube',
] as const;

export type TutorialSchrittId = (typeof TUTORIAL_SCHRITT_IDS)[number];

export interface TutorialSchritt {
  readonly id: TutorialSchrittId;
  readonly titel: string;
  readonly aufgabe: string;
  readonly info: InfoSchluessel;
  /** Raum, in dem das Ziel liegt (für Navigation & Hervorhebung). */
  readonly zielRaum?: RaumId;
  /** Unterraum im Zielraum, der hervorgehoben wird (z. B. eine Box im Stall). */
  readonly zielUnterRaum?: RaumId;
  /** Fenster im Zielraum, das hervorgehoben und direkt geöffnet werden kann. */
  readonly zielFenster?: FensterArt;
  /** Direktes Ziel für den Knopf „Dorthin“. */
  readonly sprung?: { readonly raum: RaumId; readonly fenster?: FensterAuftrag };
}

/** Die zwölf Schritte des Lehrjahrs in ihrer natürlichen Reihenfolge. */
export const TUTORIAL_SCHRITTE: readonly TutorialSchritt[] = [
  {
    id: 'stall',
    titel: 'Stall und Boxansicht',
    aufgabe: 'Geh in den Stall und sieh dir einen Drachen in seiner Box an.',
    info: 'zuwendung',
    zielRaum: 'stall',
    zielUnterRaum: 'box',
    sprung: { raum: 'stall' },
  },
  {
    id: 'plan',
    titel: 'Plan der Jahreszeit',
    aufgabe: 'Öffne den Plan der Jahreszeit und nimm dir ein Vorhaben für den Frühling vor.',
    info: 'planDerJahreszeit',
    zielRaum: 'stall',
    zielFenster: 'jahreszeit',
    sprung: { raum: 'stall', fenster: { art: 'jahreszeit' } },
  },
  {
    id: 'weiter',
    titel: 'Weiter und erster Halt',
    aufgabe: 'Klicke unten rechts auf „Weiter“, bis die Zeit am ersten Halt stoppt.',
    info: 'weiter',
  },
  {
    id: 'festtag',
    titel: 'Festtag und Start',
    aufgabe: 'Melde am Anschlagbrett in der Stadt einen Drachen an und führe ihn selbst.',
    info: 'anmelden',
    zielRaum: 'stadt',
    zielFenster: 'anschlagbrett',
    sprung: { raum: 'stadt', fenster: { art: 'anschlagbrett' } },
  },
  {
    id: 'schlupf',
    titel: 'Schlupf und Name',
    aufgabe: 'Brüte dein erstes Ei im Bruthaus aus und gib dem Schlüpfling einen Namen.',
    info: 'lebensphase',
    zielRaum: 'bruthaus',
    sprung: { raum: 'bruthaus' },
  },
  {
    id: 'tag',
    titel: 'Ein besonderer Tag',
    aufgabe: 'Wähle im Plan der Jahreszeit bei einem Drachen „Ausflug …“ und brich auf.',
    info: 'besondererTag',
    zielRaum: 'stall',
    zielFenster: 'jahreszeit',
    sprung: { raum: 'stall', fenster: { art: 'jahreszeit' } },
  },
  {
    id: 'post',
    titel: 'Post und Schlupfbrief',
    aufgabe: 'Öffne die Post im Kontor und lies deine ersten Briefe.',
    info: 'schlupfbrief',
    zielRaum: 'kontor',
    zielFenster: 'post',
    sprung: { raum: 'kontor', fenster: { art: 'post' } },
  },
  {
    id: 'standardtafel',
    titel: 'Standardtafel',
    aufgabe: 'Sieh dir im Kontor die Standardtafel deiner Art an.',
    info: 'standard',
    zielRaum: 'kontor',
    zielFenster: 'standardtafel',
    sprung: { raum: 'kontor', fenster: { art: 'standardtafel' } },
  },
  {
    id: 'paarung',
    titel: 'Verpaarung und Ei',
    aufgabe: 'Verpaare ein Paar im Bruthaus und entscheide über das neue Gelege.',
    info: 'zuchtreif',
    zielRaum: 'bruthaus',
    zielFenster: 'paarung',
    sprung: { raum: 'bruthaus', fenster: { art: 'paarung' } },
  },
  {
    id: 'zuchtbuch',
    titel: 'Zuchtbuch',
    aufgabe: 'Schlage im Kontor das Zuchtbuch deiner Linie auf.',
    info: 'zuchtbuch',
    zielRaum: 'kontor',
    zielFenster: 'zuchtbuch',
    sprung: { raum: 'kontor', fenster: { art: 'zuchtbuch' } },
  },
  {
    id: 'labor',
    titel: 'Erstes Gerät im Labor',
    aufgabe: 'Baue die Laborkammer aus oder kaufe dein erstes Gerät beim Feinmechaniker.',
    info: 'werte',
    zielRaum: 'stadt',
    zielFenster: 'geraetehaendler',
    sprung: { raum: 'kontor', fenster: { art: 'bauplaene' } },
  },
  {
    id: 'kinderstube',
    titel: 'Kinderstube',
    aufgabe: 'Sieh nach deinem Nachwuchs in der Kinderstube im Bruthaus.',
    info: 'kinderstube',
    zielRaum: 'bruthaus',
    zielFenster: 'kinderstube',
    sprung: { raum: 'bruthaus', fenster: { art: 'kinderstube' } },
  },
];

/** Prüft rein aus Stand, aktuellem Raum und offenem Fenster, ob ein Schritt erfüllt ist. */
export function schrittErfuellt(
  id: TutorialSchrittId,
  stand: Spielstand,
  raum: RaumId | null,
  fenster: FensterArt | null,
): boolean {
  switch (id) {
    case 'stall':
      return raum === 'box';
    case 'plan':
      return stand.zuwendung.vorhaben !== null || stand.woche >= 6 || fenster === 'jahreszeit';
    case 'weiter':
      return stand.woche > 0;
    case 'festtag':
      return stand.wettbewerb.ergebnisse.length > 0 || stand.wettbewerb.offeneStarts.length > 0;
    case 'schlupf':
      return Object.values(stand.drachen).some((d) => d.mutter !== null && d.benannt);
    case 'tag':
      return stand.zuwendung.tage.genutzt.length > 0 || stand.zuwendung.szenen.length > 0;
    case 'post':
      return fenster === 'post' || stand.post.some((b) => b.gelesen);
    case 'standardtafel':
      return fenster === 'standardtafel';
    case 'paarung':
      return (
        fenster === 'paarung'
        || Object.keys(stand.eier).length > 1
        || Object.values(stand.drachen).filter((d) => d.mutter !== null).length > 1
      );
    case 'zuchtbuch':
      return fenster === 'zuchtbuch';
    case 'labor':
      return stand.gebaeude.labor > 0 || stand.geraete.length > 0;
    case 'kinderstube':
      return fenster === 'kinderstube';
    default:
      return id satisfies never;
  }
}

/** Erster noch nicht erledigter Schritt, oder `null`, wenn das Lehrjahr abgeschlossen ist. */
export function naechsterTutorialSchritt(erledigt: readonly TutorialSchrittId[]): TutorialSchritt | null {
  const set = new Set(erledigt);
  return TUTORIAL_SCHRITTE.find((s) => !set.has(s.id)) ?? null;
}

/** Ob eine Hotspot-Aktion im aktuellen Raum das nächste Ziel des Tutorials ist. */
export function istTutorialZiel(aktion: Aktion, schritt: TutorialSchritt, aktuellerRaum: RaumId): boolean {
  if (!schritt.zielRaum) return false;
  if (aktuellerRaum !== schritt.zielRaum) {
    return aktion.art === 'raum' && aktion.raum === schritt.zielRaum;
  }
  if (schritt.zielFenster && aktion.art === 'fenster') {
    return aktion.fenster.art === schritt.zielFenster;
  }
  if (schritt.zielUnterRaum && aktion.art === 'raum') {
    return aktion.raum === schritt.zielUnterRaum;
  }
  return false;
}
