/**
 * Fenster-Aufträge: welches Fenster über der Bühne geöffnet wird und mit welchen Daten (rein, ohne Svelte).
 *
 * Räume beschreiben ihre Hotspots mit einer `Aktion`; eine Aktion öffnet einen anderen Raum oder ein Fenster
 * oder blättert in der Box zum nächsten Drachen.
 * Ein neues Fenster: Auftrag hier in `FensterAuftrag`, dann verlangt der Compiler einen Eintrag in `KURZTEXT`,
 * `WEGKLICKBAR` und `HAELT_AUF` (unten), in der Registrierung der Komponenten (fenster/fensterarten.ts) und in
 * `NICHT_IM_MENUE` (lib/menue.ts: im Menü oder warum nicht).
 */
import type { Geste } from './gesten.ts';
import {
  type AnlageId, type AtelierBriefziel, type AusflugErgebnis, type BriefArt, type Schwierigkeit, type GebaeudeId, type GeraetId, type LocusId, type RivaleId, type SpielArt, type Spielstand, type TagErgebnis,
  type Uebungsziel, type WahlIndex, type WandstueckId, ausstellbareStuecke, ehrenplatz, istRivaleId, istSpielArt, LOCI,
} from '@drachen/kern';
import { istAnlage, uebungszielAusText } from './trainingsplatz.ts';
import { type Raster, istRaster, istWandstueck } from './trophaeenzimmer.ts';

/** Alle Räume. Ein neuer Raum beginnt hier; die Registrierung `RAEUME` (raeume/index.ts) verlangt dann seine Definition. */
export const RAUM_IDS = ['hof', 'stall', 'box', 'bruthaus', 'labor', 'kontor', 'stadt', 'haendlerhof', 'trainingsplatz', 'trophaeenzimmer', 'waechterhalle'] as const;

export type RaumId = (typeof RAUM_IDS)[number];

export function istRaum(id: string): id is RaumId {
  return (RAUM_IDS as readonly string[]).includes(id);
}

export type SteckbriefReiter = 'steckbrief' | 'laufbahn' | 'lebensbuch' | 'hort' | 'gene' | 'abstammung';

/** Reiter der Drachenhändlerin. */
export const HAENDLER_REITER = ['kaufen', 'verkaufen'] as const;
export type HaendlerReiter = (typeof HAENDLER_REITER)[number];
const istHaendlerReiter = (x: string): x is HaendlerReiter => (HAENDLER_REITER as readonly string[]).includes(x);

/** Bücher im Regal des Kontors (die Rivalen stehen seit ADR 0030 im Aktenschrank). */
const NOTIZBUCH_REITER = ['notizbuch', 'ziele', 'ahnen'] as const;
export type NotizbuchReiter = (typeof NOTIZBUCH_REITER)[number];
const istNotizbuchReiter = (x: string): x is NotizbuchReiter => (NOTIZBUCH_REITER as readonly string[]).includes(x);

/** Schritte beim Gründen: Urkunde, Startweg, dann Gründungsmarkt oder Gründerwerkstatt. */
const GRUENDEN_SCHRITTE = ['urkunde', 'start', 'markt', 'werkstatt', 'szenario'] as const;
export type GruendenSchritt = (typeof GRUENDEN_SCHRITTE)[number];
const istGruendenSchritt = (x: string): x is GruendenSchritt => (GRUENDEN_SCHRITTE as readonly string[]).includes(x);

/** Voreinstellung aus der Adresse: `normal` (= `ausgewogen`) oder `sandbox`. */
function gradAusText(x: string | undefined): Schwierigkeit | null {
  switch (x) {
    case 'normal': case 'ausgewogen': return 'ausgewogen';
    case 'sandbox': return 'sandbox';
    default: return null;
  }
}

/** Linke Seite des Zuchtbuchs: Stammbaum der Linie oder die zwölf Plätze. */
export type ZuchtbuchReiter = 'stammbaum' | 'eingetragen';

export type FensterAuftrag =
  /** Ein Gebäude im Einzelnen: jetzige und nächste Stufe (Menü, Stall, Labor, aus den Bauplänen). */
  | { art: 'ausbau'; gebaeude: GebaeudeId }
  /** Baupläne am Bautisch im Kontor: alle Gebäude mit nächster Stufe, Kosten, Nutzen. */
  | { art: 'bauplaene' }
  | { art: 'steckbrief'; drachenId: string; reiter?: SteckbriefReiter }
  /** Zwei Drachen nebeneinander; ohne `mit` schlägt das Fenster einen zweiten vor. */
  | { art: 'vergleich'; drachenId: string; mit?: string }
  | { art: 'zuwendung'; zielId: string }
  | { art: 'name'; drachenId: string }
  | { art: 'futterplan'; drachenId?: string }
  | { art: 'plaene' }
  | { art: 'jahreszeit' }
  | { art: 'halt' }
  | { art: 'weiterFragen'; einzel: boolean }
  | { art: 'ausflug'; drachenId: string }
  /**
   * Probe im laufenden Ausflug (ADR 0024): das Minispiel zur Wahl `wahl` (kurze Fassung eines Wettbewerbsspiels oder
   * „Karte lesen“); das Ergebnis geht mit der Wahl an den Kern.
   */
  | { art: 'probe'; wahl: WahlIndex }
  /** Abenteuerbuch (ADR 0024): Seiten je Ausflugsziel, optional bei einem Ziel aufgeschlagen. */
  | { art: 'abenteuerbuch'; ziel?: string }
  /** Wandkarte im Kontor groß: alle Ausflugsziele, auch noch nicht besuchte; von dort zum Ausflug, ins Abenteuerbuch oder in die Stadt. */
  | { art: 'karte' }
  /** Werkbank mit Esse im Labor (Teil 3): Rezepte mit Zutaten, Fertigen mit Rückfrage, Gefertigtes. */
  | { art: 'werkbank' }
  /** Planung einer Expedition (Teil 3): Dauer, Drache mit Einschätzung, Ausrüstung, Kosten; Aufbruch mit Rückfrage. */
  | { art: 'expedition'; expedition: string }
  | { art: 'technik'; drachenId: string }
  /** Ergebnis eines besonderen Tags; nach einem Ausflug trägt `ausflug` dessen Einzelheiten (Probe, Gerücht …). */
  | { art: 'tag'; ergebnis: TagErgebnis; ausflug?: AusflugErgebnis }
  | { art: 'bindungsmoment'; briefId: string }
  | { art: 'abschied'; briefId: string }
  | { art: 'kinderstube'; drachenId?: string }
  | { art: 'standardtafel'; artId?: SpielArt; drachenId?: string }
  /** `jahr`: aufgeschlagenes Jahr, sonst das laufende (zu Jahresbeginn das abgelaufene). */
  | { art: 'jahreswertung'; jahr?: number }
  /** `jahr`: aufgeschlagene Seite, sonst die jüngste. */
  | { art: 'chronik'; jahr?: number }
  /** Fotomodus (ADR 0063): einen Drachen in Pose stellen und fotografieren. */
  | { art: 'foto'; drachenId: string }
  /** Fotoalbum (ADR 0063), optional bei einem Foto aufgeschlagen. */
  | { art: 'album'; fotoId?: string }
  | { art: 'freieBox' }
  | { art: 'ei'; eiId: string }
  | { art: 'eierkiste' }
  | { art: 'temperatur' }
  | { art: 'paarung'; mutter?: string; vater?: string }
  | { art: 'geraet'; geraet: GeraetId }
  | { art: 'geraete' }
  | { art: 'codex' }
  /** Atelier der Malerin; `ziel` schlägt auf, wovon ihr Brief handelt. */
  | { art: 'atelier'; ziel?: AtelierBriefziel }
  /** Zuchtbuch (Kontor; früher „Stammbaum“ im Archivregal): die Linie, die zwölf Plätze, ein gewähltes Tier, die Spur eines Merkmals. */
  | { art: 'zuchtbuch'; drachenId?: string; reiter?: ZuchtbuchReiter; merkmal?: LocusId }
  /** Deckkatalog des Verbands (Verbandshaus, Paarungsbuch), optional für ein Weibchen. */
  | { art: 'deckkatalog'; mutter?: string }
  | { art: 'farbschlag'; artId?: SpielArt }
  | { art: 'verbandshaus' }
  /** Vorbereitete Spielstände für den Spieltest (Menü). */
  | { art: 'spielstaende' }
  /** Alle eigenen Gestüte: öffnen, anlegen, umbenennen, löschen (ADR 0050). */
  | { art: 'gestuete' }
  | { art: 'person'; personalId: string }
  | { art: 'gesinde' }
  /** Drachenhändlerin, optional bei einem Reiter aufgeschlagen (Kaufen, Verkaufen). */
  | { art: 'haendler'; reiter?: HaendlerReiter }
  | { art: 'geraetehaendler' }
  /** Krämer in der Stadt: Ausrüstung für Ausflüge und Expeditionen (Laterne, Seil, Spaten, Proviant). */
  | { art: 'kraemer' }
  | { art: 'anschlagbrett' }
  | { art: 'minispiel'; startId: string }
  /** Dem Personal bei einem Start zuschauen (ADR 0067). */
  | { art: 'zuschauen'; startId: string }
  /** Eine Anlage des Trainingsplatzes: Übungslauf wählen, Coaches und ihre Lehraufträge (ADR 0022). */
  | { art: 'anlage'; anlage: AnlageId }
  /** Lehrauftrag eines Coaches: Meistertechnik und Drache wählen bzw. den laufenden Auftrag ansehen oder abbrechen. */
  | { art: 'lehrauftrag'; coachId: string }
  /** Übungslauf an einer Anlage: das Minispiel ohne Gegnerfeld und ohne Folgen, wiederholbar. */
  | { art: 'uebungslauf'; drachenId: string; ziel: Uebungsziel }
  /** Ergebnisse aller Starts eines Festtags. */
  | { art: 'ergebnis'; festtagId: string }
  /**
   * Preisverleihung (Spieltest 2, Nr. 24): die Trophäen, die die Siege eines Festtags bzw. die Ehrung der Jahreswertung
   * ins Trophäenzimmer bringen, mit Drache, Veranstaltung und Platz.
   */
  | { art: 'preisverleihung'; anlass: Preisanlass }
  | { art: 'post' }
  | { art: 'brief'; briefId: string }
  | { art: 'kalender' }
  /**
   * Trophäenzimmer (ADR 0023): Pokalschrank bzw. Vitrine einräumen (Raster mit Truhe daneben), optional mit einem schon
   * gewählten Stück (`stueck`: `stueckSchluessel` aus dem Kern).
   */
  | { art: 'einraeumen'; moebel: Raster; stueck?: string }
  /** Truhe im Trophäenzimmer: Trophäen und Fundstücke, die nicht ausgestellt sind; dazu der Ehrenplatz. */
  | { art: 'truhe' }
  /** Schubladenschrank: Erinnerungen, die nicht hängen, und die Rahmen der Wand; optional ein gewählter Rahmen. */
  | { art: 'schubladenschrank'; platz?: number }
  /** Eine Erinnerung an der Wand groß, mit ihrem Text (Rahmen `platz`). */
  | { art: 'erinnerung'; platz: number }
  /** Ein Wandstück mit festem Platz. */
  | { art: 'wandstueck'; id: WandstueckId }
  /** Ein ausstellbares Stück groß (Trophäe oder Fundstück): wann, wo und mit welchem Drachen (Spieltest 2, Nr. 25). */
  | { art: 'stueck'; schluessel: string }
  | { art: 'finanzen' }
  /** Bücherregal im Kontor: Zuchtnotizbuch und Ahnengalerie. */
  | { art: 'notizbuch'; reiter?: NotizbuchReiter }
  /**
   * Dossier eines Rivalen (ADR 0027, ADR 0030; früher „Rivalen-Karte“): Züchter, sein Aushängeschild mit Laufbahn,
   * Bilanz und frühere Aushängeschilder. Eine Akte gibt es erst, wenn das Gestüt dem Rivalen begegnet ist.
   */
  | { art: 'rivale'; rivaleId: RivaleId }
  /** Persönliche Vorstellungs-Szene beim ersten Treffen mit einem Rivalen (Zweikampf, Podest, Deckdienst). */
  | { art: 'rivalenVorstellung'; rivaleId: RivaleId }
  /** Übersicht der Pinnwand im Kontor (ADR 0030): alles Laufende in Gruppen, jede Zeile führt zur Quelle. */
  | { art: 'pinnwand' }
  /** Aktenschrank im Kontor (ADR 0030): die Dossiers der Rivalen, denen das Gestüt begegnet ist. */
  | { art: 'aktenschrank' }
  /** Zum eigenen Hoffest einladen (ADR 0049) */
  | { art: 'hoffest' }
  /** Ein Ei mit einem Rivalen tauschen (ADR 0053), aus seinem Dossier */
  | { art: 'zuchttausch'; rivaleId: RivaleId }
  /** Der angekündigte Besuch und wem er begegnen möchte (ADR 0054) */
  | { art: 'besuch' }
  /** Ziel, Restzeit und Ausgang des Szenarios (ADR 0056) */
  | { art: 'szenario' }
  | { art: 'training' }
  | { art: 'sonnenwiese' }
  | { art: 'menue' }
  | { art: 'einstieg' }
  /**
   * Gestüt gründen (ADR 0031): Urkunde, Startweg, Gründungsmarkt, Gründerwerkstatt bzw. Szenario. `schritt` und `grad` schlagen
   * einen Schritt mit einer Voreinstellung auf (Vorführadressen `?gruenden=werkstatt&voreinstellung=normal`).
   */
  | { art: 'gruenden'; schritt?: GruendenSchritt; grad?: Schwierigkeit }
  /** Handbuch: alle Erklärungen des Katalogs nach Themen, optional bei einem Eintrag aufgeschlagen. */
  | { art: 'handbuch'; eintrag?: string };

export type FensterArt = FensterAuftrag['art'];

/** Anlass einer Preisverleihung: die Siege eines Festtags oder die Ehrung der Jahreswertung eines Jahres. */
export type Preisanlass = { readonly art: 'festtag'; readonly festtagId: string } | { readonly art: 'ehrung'; readonly jahr: number };

/** Der Auftrag einer Fensterart, etwa `AuftragVon<'ei'>` = `{ art: 'ei'; eiId: string }`. */
export type AuftragVon<A extends FensterArt> = Extract<FensterAuftrag, { art: A }>;

/**
 * Ob sich ein Fenster wegklicken lässt (Esc, Klick neben das Fenster). Nicht wegklickbar ist ein laufendes Minispiel mit
 * Folgen: Solange es offen ist, wirken auch die Tasten der App nicht, es endet nur über seine eigenen Knöpfe, und das
 * Ergebnis ersetzt es (`Oberflaeche.trageAus`). `nurEsc`: Esc schließt, ein Klick daneben nicht. Hat ein Fenster einen
 * ungespeicherten Entwurf, gilt außerdem `Oberflaeche.meldeEntwurf`. Vollständig über alle Fensterarten.
 */
const WEGKLICKBAR: { readonly [A in FensterArt]: boolean | 'nurEsc' } = {
  minispiel: false,
  // endet nur über „Zum Ergebnis“ und das Schließkreuz: Das Ergebnis ersetzt es
  zuschauen: false,
  // die Probe hat Folgen (ihr Ergebnis entscheidet die Wahl); ein begonnener Lauf zählt
  probe: false,
  abenteuerbuch: true, karte: true, werkbank: true, expedition: true,
  ausbau: true, bauplaene: true, steckbrief: true, vergleich: true, zuwendung: true, name: true, futterplan: true, plaene: true, jahreszeit: true,
  halt: true, weiterFragen: true, ausflug: true, technik: true, tag: true, bindungsmoment: true, abschied: true, kinderstube: true,
  standardtafel: true, jahreswertung: true, chronik: true, foto: 'nurEsc', album: true, freieBox: true, ei: true, eierkiste: true, temperatur: true, paarung: true,
  geraet: true, geraete: true, codex: true, atelier: true, zuchtbuch: true, deckkatalog: true, farbschlag: true, verbandshaus: true, spielstaende: true, gestuete: true,
  person: true, gesinde: true, haendler: true, geraetehaendler: true, kraemer: true, anschlagbrett: true, anlage: true, lehrauftrag: true,
  // der Übungslauf hat keine Folgen und lässt sich jederzeit beenden
  uebungslauf: true,
  ergebnis: true, preisverleihung: true, post: true, brief: true, kalender: true, einraeumen: true, truhe: true, schubladenschrank: true,
  erinnerung: true, wandstueck: true, stueck: true, finanzen: true, notizbuch: true, rivale: true, rivalenVorstellung: true, pinnwand: true, aktenschrank: true, hoffest: true, zuchttausch: true, besuch: true, szenario: true, training: true, sonnenwiese: true,
  menue: true, einstieg: true,
  // Ein Klick daneben schlösse sie auch leer, und das klassische Spiel begänne; Esc bricht ab wie das Schließkreuz
  gruenden: 'nurEsc',
  handbuch: true,
};

export function wegklickbar(f: FensterAuftrag): boolean {
  return WEGKLICKBAR[f.art] !== false;
}

/**
 * Bleibt das Fenster unter einem anderen aufgebaut stehen, mit Auswahl, Reiter und Bildlauf? Nicht, wenn darin ein
 * Minispiel läuft: Es soll nicht verdeckt weiterlaufen.
 */
export function bleibtVerdecktStehen(f: FensterAuftrag): boolean {
  return wegklickbar(f) && f.art !== 'uebungslauf';
}

/** Schließt auch ein Klick neben das Fenster? Sonst nur Esc und seine eigenen Knöpfe. */
export function danebenSchliesst(f: FensterAuftrag): boolean {
  return WEGKLICKBAR[f.art] === true;
}

/**
 * Fenster, auf deren Schließen etwas folgt (Begrüßung, Plan der Jahreszeit, Bindungsmoment, Ergebnis …): Solange eines im
 * Stapel liegt, führt den Spieler weder Taste noch Leiste daran vorbei (`Oberflaeche.vomSpieler`). Der Text nennt den
 * Grund in der Statuszeile (kurz, bei 1280 px passen dort etwa 48 Zeichen); `null`: hält nichts auf. Vollständig über alle Fensterarten.
 */
const HAELT_AUF: { readonly [A in FensterArt]: string | null } = {
  gruenden: 'Gründung noch offen.',
  einstieg: 'Begrüßung noch offen.',
  tag: 'Besonderer Tag noch offen.',
  minispiel: 'Minispiel läuft noch.',
  zuschauen: 'Festtag noch nicht zu Ende.',
  probe: 'Probe läuft noch.',
  abenteuerbuch: null, karte: null, werkbank: null, expedition: null, ausbau: null, bauplaene: null, steckbrief: null, vergleich: null,
  zuwendung: null, name: null, futterplan: null, plaene: null, jahreszeit: null, halt: null, weiterFragen: null, ausflug: null, technik: null,
  bindungsmoment: null, abschied: null, kinderstube: null, standardtafel: null, jahreswertung: null, freieBox: null, ei: null, eierkiste: null,
  temperatur: null, paarung: null, geraet: null, geraete: null, codex: null, atelier: null, zuchtbuch: null, deckkatalog: null, farbschlag: null,
  verbandshaus: null, spielstaende: null, gestuete: null, person: null, gesinde: null, haendler: null, geraetehaendler: null, kraemer: null,
  anschlagbrett: null, anlage: null, lehrauftrag: null, uebungslauf: null, ergebnis: null, preisverleihung: null, post: null, brief: null,
  kalender: null, einraeumen: null, truhe: null, schubladenschrank: null, erinnerung: null, wandstueck: null, stueck: null, finanzen: null,
  notizbuch: null, rivale: null, rivalenVorstellung: null, pinnwand: null, aktenschrank: null, training: null, sonnenwiese: null, menue: null,
  handbuch: null, chronik: null, foto: null, album: null, hoffest: null, zuchttausch: null, besuch: null, szenario: null,
};

/** Warum der Spieler an diesem Fenster gerade nicht vorbeikommt, sonst `null`. */
export function haeltAuf(f: FensterAuftrag): string | null {
  return HAELT_AUF[f.art];
}

/** Kennung eines Fensters im Stapel: Gleiche Aufträge sind dasselbe Fenster. */
export function fensterSchluessel(f: FensterAuftrag): string {
  return JSON.stringify(f);
}

/** Was ein Klick auf einen Hotspot tut. */
export type Aktion =
  | { art: 'raum'; raum: RaumId; parameter?: string }
  | { art: 'fenster'; fenster: FensterAuftrag }
  /** Vom Drachen in der Box zu einem anderen, ohne neuen Eintrag im Verlauf (`oberflaeche.blaettereZu`). */
  | { art: 'blaettern'; drachenId: string }
  /** Kleine Geste in der Box, ohne Wirkung (`lib/gesten.ts`). */
  | { art: 'geste'; geste: Geste; drachenId: string };

export const zumRaum = (raum: RaumId, parameter?: string): Aktion => (parameter ? { art: 'raum', raum, parameter } : { art: 'raum', raum });
export const fenster = (f: FensterAuftrag): Aktion => ({ art: 'fenster', fenster: f });

/**
 * Liest einen Kurztext nach dem Doppelpunkt (`wert`, `zusatz`); `null`, wenn eine nötige Angabe fehlt. Kurzformen wie
 * `minispiel:erster` löst der Leser mit dem Spielstand auf.
 */
type KurztextLeser<A extends FensterArt> = (wert: string, zusatz: string | undefined, stand: Spielstand) => AuftragVon<A> | null;

/** Briefarten, deren neuester Brief sich als `brief:<art>` öffnen lässt. */
const BRIEF_KURZFORMEN: readonly BriefArt[] = ['zeitraum', 'schlupfbrief', 'urkunde', 'ehrung', 'verband', 'einladung', 'unterwegs', 'rueckkehr', 'rivale', 'auftrag', 'deckanfrage', 'abenteuerbrief', 'besuch'];
const istBriefKurzform = (x: string): x is BriefArt => (BRIEF_KURZFORMEN as readonly string[]).includes(x);
const neuesterBrief = (st: Spielstand, art: BriefArt) => st.post.findLast((b) => b.art === art);

/** Kurztext eines Fensters mit Jahr, z. B. `chronik:2`; ohne Zahl kein Jahr. */
const mitJahr = (wert: string | undefined): { jahr?: number } => (wert && Number.isInteger(Number(wert)) ? { jahr: Number(wert) } : {});

/** Fenster ohne Angaben: der Kurztext ist nur die Art. */
const nurArt = <A extends FensterArt>(art: A) => (): { art: A } => ({ art });

/**
 * Kurztext je Fensterart (Adresszeile `?fenster=…`, für Aufnahmen und Tests). Vollständig über alle Fensterarten: Eine
 * neue Art ohne Eintrag ist ein Typfehler. Wer keinen Kurztext hat, sagt das ausdrücklich (`() => null`).
 */
const KURZTEXT: { readonly [A in FensterArt]: KurztextLeser<A> } = {
  ausbau: (wert) => (wert ? { art: 'ausbau', gebaeude: wert as GebaeudeId } : null),
  bauplaene: nurArt('bauplaene'),
  steckbrief: (wert, zusatz) => (wert ? { art: 'steckbrief', drachenId: wert, ...(zusatz ? { reiter: zusatz as SteckbriefReiter } : {}) } : null),
  vergleich: (wert, zusatz) => (wert ? { art: 'vergleich', drachenId: wert, ...(zusatz ? { mit: zusatz } : {}) } : null),
  zuwendung: (wert) => (wert ? { art: 'zuwendung', zielId: wert } : null),
  name: (wert) => (wert ? { art: 'name', drachenId: wert } : null),
  futterplan: (wert) => (wert ? { art: 'futterplan', drachenId: wert } : { art: 'futterplan' }),
  plaene: nurArt('plaene'),
  jahreszeit: nurArt('jahreszeit'),
  halt: nurArt('halt'),
  weiterFragen: (wert) => ({ art: 'weiterFragen', einzel: wert === 'einzel' }),
  ausflug: (wert) => (wert ? { art: 'ausflug', drachenId: wert } : null),
  probe: (wert) => (wert === '0' || wert === '1' || wert === '2' || wert === '3' ? { art: 'probe', wahl: Number(wert) as WahlIndex } : null),
  abenteuerbuch: (wert) => (wert ? { art: 'abenteuerbuch', ziel: wert } : { art: 'abenteuerbuch' }),
  karte: nurArt('karte'),
  werkbank: nurArt('werkbank'),
  expedition: (wert) => (wert ? { art: 'expedition', expedition: wert } : null),
  technik: (wert) => (wert ? { art: 'technik', drachenId: wert } : null),
  // der Tagesbericht trägt das Ergebnis eines Tages und lässt sich nicht aus der Adresse öffnen
  tag: () => null,
  bindungsmoment: (wert, _, st) => {
    if (wert !== 'erster') return wert ? { art: 'bindungsmoment', briefId: wert } : null;
    // `bindungsmoment:erster` – der neueste Bindungsmoment
    const brief = neuesterBrief(st, 'bindungsmoment');
    return brief ? { art: 'bindungsmoment', briefId: brief.id } : null;
  },
  abschied: (wert, _, st) => {
    if (wert !== 'erster') return wert ? { art: 'abschied', briefId: wert } : null;
    // `abschied:erster` – der neueste Abschied
    const brief = neuesterBrief(st, 'abschied');
    return brief ? { art: 'abschied', briefId: brief.id } : null;
  },
  kinderstube: (wert) => (wert ? { art: 'kinderstube', drachenId: wert } : { art: 'kinderstube' }),
  standardtafel: (wert, zusatz) => ({ art: 'standardtafel', ...(istSpielArt(wert) ? { artId: wert } : {}), ...(zusatz ? { drachenId: zusatz } : {}) }),
  jahreswertung: (wert) => ({ art: 'jahreswertung', ...mitJahr(wert) }),
  chronik: (wert) => ({ art: 'chronik', ...mitJahr(wert) }),
  foto: (wert) => (wert ? { art: 'foto', drachenId: wert } : null),
  album: (wert) => (wert ? { art: 'album', fotoId: wert } : { art: 'album' }),
  freieBox: nurArt('freieBox'),
  ei: (wert, _, st) => {
    if (wert !== 'gelege') return wert ? { art: 'ei', eiId: wert } : null;
    // `ei:gelege` – das neueste ungebrütete Ei (Vergleich des Geleges)
    const ei = Object.values(st.eier).filter((e) => e.zustand === 'gelagert').sort((a, b) => b.gelegt - a.gelegt)[0];
    return ei ? { art: 'ei', eiId: ei.id } : null;
  },
  eierkiste: nurArt('eierkiste'),
  temperatur: nurArt('temperatur'),
  paarung: (wert, zusatz) => ({ art: 'paarung', ...(wert ? { mutter: wert } : {}), ...(zusatz ? { vater: zusatz } : {}) }),
  geraet: (wert) => (wert ? { art: 'geraet', geraet: wert as GeraetId } : null),
  geraete: nurArt('geraete'),
  codex: nurArt('codex'),
  atelier: nurArt('atelier'),
  zuchtbuch: (wert, zusatz) => {
    const reiter = zusatz === 'eingetragen' || wert === 'eingetragen' ? 'eingetragen' : zusatz === 'stammbaum' ? 'stammbaum' : undefined;
    const id = wert && wert !== 'eingetragen' ? wert : undefined;
    // `zuchtbuch:D7:HUE` – mit der Spur eines Merkmals
    const merkmal = LOCI.find((l) => l.id === zusatz)?.id;
    return { art: 'zuchtbuch', ...(id ? { drachenId: id } : {}), ...(reiter ? { reiter } : {}), ...(merkmal ? { merkmal } : {}) };
  },
  deckkatalog: (wert) => (wert ? { art: 'deckkatalog', mutter: wert } : { art: 'deckkatalog' }),
  farbschlag: (wert) => (istSpielArt(wert) ? { art: 'farbschlag', artId: wert } : { art: 'farbschlag' }),
  verbandshaus: nurArt('verbandshaus'),
  spielstaende: nurArt('spielstaende'),
  gestuete: nurArt('gestuete'),
  person: (wert) => (wert ? { art: 'person', personalId: wert } : null),
  gesinde: nurArt('gesinde'),
  haendler: (wert) => (istHaendlerReiter(wert) ? { art: 'haendler', reiter: wert } : { art: 'haendler' }),
  geraetehaendler: nurArt('geraetehaendler'),
  kraemer: nurArt('kraemer'),
  anschlagbrett: nurArt('anschlagbrett'),
  minispiel: (wert, _, st) => {
    if (wert !== 'erster') return wert ? { art: 'minispiel', startId: wert } : null;
    // `minispiel:erster` – der erste offene, selbst geführte Start (Aufnahmen, Tests)
    const start = st.wettbewerb.offeneStarts.find((x) => x.fuehrung === 'selbst') ?? st.wettbewerb.offeneStarts[0];
    return start ? { art: 'minispiel', startId: start.id } : null;
  },
  zuschauen: (wert) => (wert ? { art: 'zuschauen', startId: wert } : null),
  anlage: (wert) => (istAnlage(wert) ? { art: 'anlage', anlage: wert } : null),
  lehrauftrag: (wert) => (wert ? { art: 'lehrauftrag', coachId: wert } : null),
  uebungslauf: (wert, zusatz) => {
    const ziel = uebungszielAusText(zusatz ?? '');
    return wert && ziel ? { art: 'uebungslauf', drachenId: wert, ziel } : null;
  },
  ergebnis: (wert, _, st) => {
    if (wert !== 'letzter') return wert ? { art: 'ergebnis', festtagId: wert } : null;
    // `ergebnis:letzter` – der Festtag des letzten Ergebnisses
    const e = st.wettbewerb.ergebnisse.at(-1);
    return e ? { art: 'ergebnis', festtagId: e.festtag } : null;
  },
  preisverleihung: (wert, zusatz, st) => {
    // `preisverleihung:ehrung:<jahr>`, `preisverleihung:<festtag>` oder `preisverleihung:letzter` (Festtag des letzten Siegs)
    if (wert === 'ehrung') return /^\d+$/.test(zusatz ?? '') ? { art: 'preisverleihung', anlass: { art: 'ehrung', jahr: Number(zusatz) } } : null;
    if (wert !== 'letzter') return wert ? { art: 'preisverleihung', anlass: { art: 'festtag', festtagId: wert } } : null;
    const e = st.wettbewerb.ergebnisse.findLast((x) => ehrenplatz(x) === 1);
    return e ? { art: 'preisverleihung', anlass: { art: 'festtag', festtagId: e.festtag } } : null;
  },
  post: nurArt('post'),
  brief: (wert, _, st) => {
    if (!istBriefKurzform(wert)) return wert ? { art: 'brief', briefId: wert } : null;
    // `brief:zeitraum` – der neueste Bericht über einen Zeitraum, ebenso die übrigen Kurzformen
    const brief = neuesterBrief(st, wert);
    return brief ? { art: 'brief', briefId: brief.id } : null;
  },
  kalender: nurArt('kalender'),
  // ein gewähltes Stück lässt sich nicht aus der Adresse übergeben (sein Schlüssel enthält Doppelpunkte)
  einraeumen: (wert) => (istRaster(wert) ? { art: 'einraeumen', moebel: wert } : null),
  truhe: nurArt('truhe'),
  schubladenschrank: (wert) => (/^\d+$/.test(wert) ? { art: 'schubladenschrank', platz: Number(wert) } : { art: 'schubladenschrank' }),
  erinnerung: (wert) => (/^\d+$/.test(wert) ? { art: 'erinnerung', platz: Number(wert) } : null),
  wandstueck: (wert) => (istWandstueck(wert) ? { art: 'wandstueck', id: wert } : null),
  // der Schlüssel eines Stücks enthält Doppelpunkte: `stueck:<n>` öffnet das n-te ausstellbare Stück (ab 0)
  stueck: (wert, _, st) => {
    const x = /^\d+$/.test(wert) ? ausstellbareStuecke(st)[Number(wert)] : undefined;
    return x ? { art: 'stueck', schluessel: x.schluessel } : null;
  },
  finanzen: nurArt('finanzen'),
  notizbuch: (wert) => ({ art: 'notizbuch', ...(istNotizbuchReiter(wert) ? { reiter: wert } : {}) }),
  rivale: (wert) => (istRivaleId(wert) ? { art: 'rivale', rivaleId: wert } : null),
  rivalenVorstellung: (wert) => (istRivaleId(wert) ? { art: 'rivalenVorstellung', rivaleId: wert } : null),
  pinnwand: nurArt('pinnwand'),
  aktenschrank: nurArt('aktenschrank'),
  hoffest: nurArt('hoffest'),
  zuchttausch: (wert) => (istRivaleId(wert) ? { art: 'zuchttausch', rivaleId: wert } : null),
  besuch: nurArt('besuch'),
  szenario: nurArt('szenario'),
  training: nurArt('training'),
  sonnenwiese: nurArt('sonnenwiese'),
  menue: nurArt('menue'),
  einstieg: nurArt('einstieg'),
  gruenden: (wert, zusatz) => {
    const grad = gradAusText(zusatz);
    return { art: 'gruenden', ...(istGruendenSchritt(wert) ? { schritt: wert } : {}), ...(grad ? { grad } : {}) };
  },
  handbuch: (wert) => (wert ? { art: 'handbuch', eintrag: wert } : { art: 'handbuch' }),
};

function istFensterArt(art: string): art is FensterArt {
  return Object.hasOwn(KURZTEXT, art);
}

/**
 * Fenster aus einem Kurztext wie `ei:D5`, `steckbrief:D3`, `zuchtbuch:D7:eingetragen`, `ausbau:stall`, `jahreszeit` oder `post` (Adresszeile, für Aufnahmen und
 * Tests). Kurzformen (`minispiel:erster`, `brief:zeitraum`, `ei:gelege` …) löst der Spielstand auf. Unbekanntes liefert `null`.
 */
export function fensterAusText(text: string, stand: Spielstand): FensterAuftrag | null {
  const [kurz = '', wert = '', zusatz] = text.split(':');
  // „stammbaum“ (alte Adressen) öffnet das Zuchtbuch
  const art = kurz === 'stammbaum' ? 'zuchtbuch' : kurz;
  return istFensterArt(art) ? KURZTEXT[art](wert, zusatz, stand) : null;
}
