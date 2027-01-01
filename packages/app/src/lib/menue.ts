/**
 * Menü (Reiter „Alle Funktionen“): jede Funktion mit ihrem Ort (rein, ohne Svelte). Name, Raum und Fenster eines
 * Eintrags stehen nur in `MENUE_ORTE`; „Häufig“ verweist darauf. Welche Fensterart nicht im Menü steht und warum, sagt
 * `NICHT_IM_MENUE` (vollständig über alle Fensterarten).
 */
import { type Spielstand, expeditionen, laufenderAusflug, pruefeBesondererTag, pruefeExpeditionsplanung } from '@drachen/kern';
import type { FensterArt, FensterAuftrag, RaumId } from './fenster.ts';

/** Wohin ein Eintrag führt: erst der Raum, dann das Fenster. */
export interface MenueZiel {
  readonly raum: RaumId;
  readonly parameter?: string;
  readonly fenster: FensterAuftrag;
}

/**
 * Ein Eintrag öffnet immer dasselbe Fenster an seinem Ort, oder das Ziel hängt vom Spielstand ab (`ziel`): Dann nennt
 * `art` die Fensterart, für die er steht, und statt eines Ziels kann ein Sperrgrund aus dem Kern kommen.
 */
export type MenueEintrag =
  | { readonly name: string; readonly fenster: FensterAuftrag }
  | {
    readonly name: string; readonly art: FensterArt; readonly ziel: (stand: Spielstand) => MenueZiel | { readonly grund: string };
    /** Fehlt der Eintrag, wo es seine Sache in diesem Spiel nie gibt? Ohne Angabe steht er immer da. */
    readonly sichtbar?: (stand: Spielstand) => boolean;
  };

export interface MenueOrt {
  readonly raum: RaumId;
  readonly eintraege: readonly MenueEintrag[];
}

/** Die Box des Drachen (auch Nest, Wiese oder leere Box, wenn er unterwegs ist) und darin sein Steckbrief. */
export const drachenZiel = (drachenId: string): MenueZiel & { readonly fenster: { readonly art: 'steckbrief' } } =>
  ({ raum: 'box', parameter: drachenId, fenster: { art: 'steckbrief', drachenId } });

/** Zur offenen Szene, sonst zum Plan der Jahreszeit: Das Ausflugsfenster braucht einen Drachen, und dort steht „Ausflug …“ bei jedem. */
export function ausflugZiel(s: Spielstand): MenueZiel | { grund: string } {
  const offen = laufenderAusflug(s);
  if (offen) return { raum: 'box', parameter: offen.drachenId, fenster: { art: 'ausflug', drachenId: offen.drachenId } };
  const grund = pruefeBesondererTag(s);
  return grund ? { grund } : { raum: 'stall', fenster: { art: 'jahreszeit' } };
}

/** Zur einzigen offenen Expedition; bei mehreren zur Wandkarte, wo jede ihr Fähnchen hat. */
function expeditionZiel(s: Spielstand): MenueZiel | { grund: string } {
  const grund = pruefeExpeditionsplanung(s);
  if (grund) return { grund };
  const [erste, ...weitere] = expeditionen(s).filter((x) => x.zustand !== 'gelungen');
  return { raum: 'kontor', fenster: erste && weitere.length === 0 ? { art: 'expedition', expedition: erste.id } : { art: 'karte' } };
}

/** Alle Orte in der Reihenfolge der Leiste (`NAVIGATION`), danach das Trophäenzimmer. Den Namen trägt der Raum. */
export const MENUE_ORTE: readonly MenueOrt[] = [
  { raum: 'hof', eintraege: [
    { name: 'Sonnenwiese', fenster: { art: 'sonnenwiese' } },
    { name: 'Was ansteht', fenster: { art: 'halt' } },
    // Ziel und Frist des laufenden oder entschiedenen Szenarios (ADR 0056)
    { name: 'Szenario', art: 'szenario', ziel: () => ({ raum: 'hof', fenster: { art: 'szenario' } }), sichtbar: (s) => Boolean(s.szenario) },
  ] },
  { raum: 'stall', eintraege: [
    { name: 'Plan der Jahreszeit', fenster: { art: 'jahreszeit' } },
    { name: 'Futterpläne', fenster: { art: 'plaene' } },
    { name: 'Ausflug', art: 'ausflug', ziel: ausflugZiel },
  ] },
  { raum: 'bruthaus', eintraege: [
    { name: 'Paarungsbuch', fenster: { art: 'paarung' } },
    { name: 'Eierkiste', fenster: { art: 'eierkiste' } },
    { name: 'Kinderstube', fenster: { art: 'kinderstube' } },
    { name: 'Bruttemperatur', fenster: { art: 'temperatur' } },
  ] },
  { raum: 'labor', eintraege: [
    { name: 'Labortafel', fenster: { art: 'geraete' } },
    { name: 'Werkbank', fenster: { art: 'werkbank' } },
    { name: 'Codex', fenster: { art: 'codex' } },
  ] },
  { raum: 'kontor', eintraege: [
    { name: 'Post', fenster: { art: 'post' } },
    { name: 'Pinnwand', fenster: { art: 'pinnwand' } },
    { name: 'Zuchtbuch', fenster: { art: 'zuchtbuch' } },
    { name: 'Zuchtnotizbuch', fenster: { art: 'notizbuch' } },
    { name: 'Eigene Zuchtziele', fenster: { art: 'notizbuch', reiter: 'ziele' } },
    { name: 'Ahnengalerie', fenster: { art: 'notizbuch', reiter: 'ahnen' } },
    { name: 'Gestütschronik', fenster: { art: 'chronik' } },
    { name: 'Fotoalbum', fenster: { art: 'album' } },
    { name: 'Standardtafel', fenster: { art: 'standardtafel' } },
    { name: 'Baupläne', fenster: { art: 'bauplaene' } },
    { name: 'Finanzen', fenster: { art: 'finanzen' } },
    { name: 'Wandkalender', fenster: { art: 'kalender' } },
    { name: 'Wandkarte', fenster: { art: 'karte' } },
    { name: 'Abenteuerbuch', fenster: { art: 'abenteuerbuch' } },
    { name: 'Expedition', art: 'expedition', ziel: expeditionZiel },
    { name: 'Aktenschrank', fenster: { art: 'aktenschrank' } },
    { name: 'Handbuch', fenster: { art: 'handbuch' } },
  ] },
  { raum: 'stadt', eintraege: [
    { name: 'Anschlagbrett', fenster: { art: 'anschlagbrett' } },
    { name: 'Jahreswertung', fenster: { art: 'jahreswertung' } },
    { name: 'Verbandshaus', fenster: { art: 'verbandshaus' } },
    { name: 'Deckkatalog', fenster: { art: 'deckkatalog' } },
    { name: 'Farbschläge', fenster: { art: 'farbschlag' } },
    { name: 'Drachenhändlerin', fenster: { art: 'haendler' } },
    { name: 'Feinmechaniker', fenster: { art: 'geraetehaendler' } },
    { name: 'Krämer', fenster: { art: 'kraemer' } },
    { name: 'Stellenbörse', fenster: { art: 'gesinde' } },
    { name: 'Atelier der Malerin', fenster: { art: 'atelier' } },
  ] },
  // erst mit der ersten Anlage (der Trainingsplatz erscheint mit ihr, ADR 0039)
  { raum: 'trainingsplatz', eintraege: [
    { name: 'Training', fenster: { art: 'training' } },
  ] },
  { raum: 'trophaeenzimmer', eintraege: [
    { name: 'Pokalschrank', fenster: { art: 'einraeumen', moebel: 'pokalschrank' } },
    { name: 'Vitrine', fenster: { art: 'einraeumen', moebel: 'vitrine' } },
    { name: 'Trophäentruhe', fenster: { art: 'truhe' } },
    { name: 'Schubladenschrank', fenster: { art: 'schubladenschrank' } },
  ] },
];

/** „Häufig“ oben im Menü: Verweise auf Einträge aus `MENUE_ORTE`; sie bleiben auch an ihrem Ort stehen. */
const HAEUFIG = ['jahreszeit', 'anschlagbrett', 'paarung', 'zuchtbuch', 'bauplaene', 'post'] as const satisfies readonly FensterArt[];

export const menueArt = (e: MenueEintrag): FensterArt => ('ziel' in e ? e.art : e.fenster.art);

export const HAEUFIGE_EINTRAEGE: readonly { readonly raum: RaumId; readonly eintrag: MenueEintrag }[] = HAEUFIG.map((art) => {
  for (const { raum, eintraege } of MENUE_ORTE) {
    const eintrag = eintraege.find((e) => menueArt(e) === art);
    if (eintrag) return { raum, eintrag };
  }
  throw new Error(`„Häufig“ verweist auf „${art}“, das an keinem Ort im Menü steht.`);
});

/** Ziel eines Eintrags in diesem Spielstand oder der Grund, warum er gerade nirgends hinführt. */
export function menueZiel(raum: RaumId, e: MenueEintrag, stand: Spielstand): MenueZiel | { readonly grund: string } {
  return 'ziel' in e ? e.ziel(stand) : { raum, fenster: e.fenster };
}

/** Einträge eines Orts, die es in diesem Spiel gibt. */
export const sichtbareEintraege = (o: MenueOrt, stand: Spielstand): MenueEintrag[] => o.eintraege.filter((e) => !('sichtbar' in e) || e.sichtbar === undefined || e.sichtbar(stand));

const AM_DRACHEN = 'gehört zu einem Drachen: Box oder Steckbrief';
const FOLGT = 'öffnet sich von selbst oder folgt auf eine Handlung';
const SPIELSTAND = 'steht im Menü unter „Spielstand“';

/** Warum eine Fensterart keinen Eintrag unter „Alle Funktionen“ hat; `null`: Sie steht dort (ein Test vergleicht). */
export const NICHT_IM_MENUE: { readonly [A in FensterArt]: string | null } = {
  sonnenwiese: null, halt: null, jahreszeit: null, plaene: null, ausflug: null, paarung: null, eierkiste: null, kinderstube: null,
  temperatur: null, geraete: null, werkbank: null, codex: null, post: null, pinnwand: null, zuchtbuch: null, notizbuch: null,
  standardtafel: null, bauplaene: null, finanzen: null, kalender: null, karte: null, abenteuerbuch: null, expedition: null,
  aktenschrank: null, handbuch: null, anschlagbrett: null, jahreswertung: null, verbandshaus: null, deckkatalog: null, farbschlag: null,
  haendler: null, geraetehaendler: null, kraemer: null, gesinde: null, atelier: null, training: null, einraeumen: null, truhe: null,
  schubladenschrank: null, chronik: null, album: null, szenario: null,
  // Abschnitt „Drachen“ (`drachenZiel`)
  steckbrief: null,
  vergleich: AM_DRACHEN, zuwendung: AM_DRACHEN, name: AM_DRACHEN, futterplan: AM_DRACHEN, foto: AM_DRACHEN, technik: 'gehört zu einem Drachen: Sattel in der Box oder Plan der Jahreszeit',
  weiterFragen: FOLGT, probe: FOLGT, tag: FOLGT, bindungsmoment: FOLGT, abschied: FOLGT, minispiel: FOLGT, zuschauen: FOLGT, ergebnis: FOLGT,
  preisverleihung: FOLGT, rivalenVorstellung: FOLGT,
  spielstaende: SPIELSTAND, gestuete: SPIELSTAND, gruenden: SPIELSTAND, einstieg: SPIELSTAND,
  menue: 'ist das Menü selbst',
  ausbau: 'gehört zu einem Gebäude: über die Baupläne',
  freieBox: 'gehört zu einer leeren Box im Stall',
  ei: 'gehört zu einem Ei: Nest oder Eierkiste',
  geraet: 'gehört zu einem Gerät: über die Labortafel',
  person: 'gehört zu einer Person: im Raum oder über die Stellenbörse',
  anlage: 'gehört zu einer Anlage auf dem Trainingsplatz',
  lehrauftrag: 'gehört zu einem Coach: Gespräch oder Training',
  uebungslauf: 'beginnt an einer Anlage',
  brief: 'gehört zu einem Brief: über die Post',
  rivale: 'gehört zu einem Rivalen: über den Aktenschrank',
  zuchttausch: 'gehört zu einem Rivalen: über sein Dossier',
  hoffest: 'gehört zu den Festtagen: über den Wandkalender',
  besuch: 'gehört zu einem Gast: über Pinnwand oder Brief',
  erinnerung: 'hängt im Trophäenzimmer an der Wand',
  wandstueck: 'hängt im Trophäenzimmer an der Wand',
  stueck: 'gehört zu einem Stück im Trophäenzimmer',
};
