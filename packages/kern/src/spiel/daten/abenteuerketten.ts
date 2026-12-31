/**
 * Abenteuer mit mehreren Stationen (ADR 0032): ein Eintrag in `ABENTEUER`, nach dem Muster der Schatzsuchen
 * (`schatzsuchen.ts`). Die Stationen sind gewöhnliche Ausflugsszenen; die Kette entsteht hier aus den Daten:
 *
 *   Gerücht → Station 1 → Station 2 → … → letzte Station abgeschlossen = Abenteuer abgeschlossen
 *
 * - Die erste Station verlangt das Gerücht des Abenteuers, jede weitere, dass die vorige abgeschlossen ist; dazu die
 *   Gegenstände in `braucht`. Jede Station kommt am Ziel vor allen anderen Szenen (`vorrang`).
 * - Eine Station mit `amSelbenTag` folgt ohne neuen Ausflugstag: Jede abschließende Wahl der Station davor nennt sie
 *   als Folgeszene. Eine Station ohne die Angabe beginnt einen neuen Ausflugstag (so trägt ein Abenteuer über mehrere
 *   Tage). Misslingt eine Probe, endet der Tag; beim nächsten Ausflug dorthin kommt dieselbe Station wieder.
 * - **Ungeordnete Stationen (C1):** Eine Station mit `nebenDerVorigen` bildet mit der vorigen eine Gruppe
 *   (`abenteuerAbschnitte`). Alle Stationen einer Gruppe verlangen dasselbe wie die erste (das Gerücht bzw. alle
 *   Stationen des Abschnitts davor) und stehen gleichzeitig offen; die Station nach der Gruppe verlangt alle der Gruppe.
 *   Folgt sie am selben Tag, nennt jede abschließende Wahl jeder Station der Gruppe sie als Folgeszene; sie kommt dann
 *   erst nach der letzten offenen Station der Gruppe (vorher ist sie nicht möglich, und der Tag endet wie sonst).
 * - **Nach einer Probe eine Schlussstation (C3):** Endet ein Abenteuer mit einer Probe, folgt eine kurze Station
 *   `amSelbenTag` ohne Probe; Fundstück, Beiname, Brief und Gerücht des Abschlusses vergibt sie, nicht die Probe.
 * - **Ausklang nach einer Probe mitten in der Kette (K9):** `ausklang` an der Station; die Probe nennt ihn als
 *   Folgeszene, gelungen oder nicht (`mitAusklang`). Er gehört nicht zur Kette und schließt nie ab.
 * - Wahlen können der Drache öffnen (`oeffnetDurch`), einen Beinamen vergeben (`beiname`) und ein besonderes Fundstück
 *   bringen, alles über die Felder der Ausflugsszenen.
 *
 * Jedes Abenteuer steht in einer eigenen Datei in `abenteuerketten/`; hier werden sie zu `ABENTEUER` zusammengeführt.
 */
import type { Jahreszeit, Lebensphase } from '../typen.ts';
import type { GegenstandId, GeruechtId } from './abenteuer.ts';
import type { FundstueckId } from './trophaeenzimmer.ts';
import {
  type AusflugSzeneDef, type AusflugVoraussetzung, type AusflugWahlDef, type AusflugWahlen, type AusflugszielId,
  type ProbenAusklang, type SzenenTextFassung, bildeWahlenAb, mitAusklang, nichtIm,
} from './ausfluege.ts';
import { KENNT_DIE_GLOCKE, KENNT_ODILAS_ZEICHEN } from './abenteuerketten/gemeinsam.ts';
import { wilddrachenhorn } from './abenteuerketten/wilddrachenhorn.ts';
import { stummeGlocke } from './abenteuerketten/stumme-glocke.ts';
import { kaltesLicht } from './abenteuerketten/kaltes-licht.ts';
import { odilasEinsiedelei } from './abenteuerketten/odilas-einsiedelei.ts';
import { waechterSteinkreis } from './abenteuerketten/waechter-steinkreis.ts';
import { burgbrunnen } from './abenteuerketten/burgbrunnen.ts';
import { erlenbruch } from './abenteuerketten/erlenbruch.ts';
import { drachenpost } from './abenteuerketten/drachenpost.ts';
import { netzdieb } from './abenteuerketten/netzdieb.ts';
import { gefallenerStern } from './abenteuerketten/gefallener-stern.ts';
import { meeresleuchten } from './abenteuerketten/meeresleuchten.ts';
import { geroellEi } from './abenteuerketten/geroell-ei.ts';
import { lichterfest } from './abenteuerketten/lichterfest.ts';
import { schlittenbahn } from './abenteuerketten/schlittenbahn.ts';
import { erstarrterHandschuh } from './abenteuerketten/erstarrter-handschuh.ts';
import { nameImMoos } from './abenteuerketten/name-im-moos.ts';
import { steinernesEi } from './abenteuerketten/steinernes-ei.ts';
import { ruheDesFahlen } from './abenteuerketten/ruhe-des-fahlen.ts';
import { vergessenesGewoelbe } from './abenteuerketten/vergessenes-gewoelbe.ts';
import { glockenklang } from './abenteuerketten/glockenklang.ts';
import { harzoel } from './abenteuerketten/harzoel.ts';
import { odilaHarfe } from './abenteuerketten/odila-harfe.ts';
import { bienenwachs } from './abenteuerketten/bienenwachs.ts';
import { kreideklippe } from './abenteuerketten/kreideklippe.ts';
import { meilerasche } from './abenteuerketten/meilerasche.ts';

/** Odila kennt man schon, aber noch nicht die Glocke, nach der man sie fragen müsste. */
const FEHLT_DIE_GLOCKE = 'Odila goss einst Glocken und prägte jeder ihr Zeichen ein: eine Dohle über einer Welle. Ob in alten Mauern noch eine ihrer Glocken hängt?';

/**
 * Was das Gestüt erfährt, solange eine Station auf eine Station eines anderen Abenteuers wartet (`nachStationen`):
 * Nur Stationen mit einem solchen Hinweis dürfen dort stehen, sonst endete die Spur ohne Rat. Es gilt die erste
 * passende Fassung, die letzte ohne Bedingung (Test). Ein Hinweis nennt nur, was das Gestüt schon weiß; sonst ist er
 * eine Vermutung, der man selbst nachgehen muss (ADR 0065).
 */
export const WARTET_AUF = {
  'glocke-sichtung': [{ wenn: [], text: FEHLT_DIE_GLOCKE }],
  'odila-stube': [
    { wenn: [KENNT_ODILAS_ZEICHEN, { art: 'nicht', voraussetzung: KENNT_DIE_GLOCKE }], text: FEHLT_DIE_GLOCKE },
    { wenn: [{ art: 'geruecht', geruecht: 'odila' }], text: 'Erst Odila über dem Bergsee fragen. Sie kennt die alten Geschichten der Drachenreiter.' },
    { wenn: [KENNT_DIE_GLOCKE], text: 'Am Rand der stummen Glocke ist eine Dohle über einer Welle eingeprägt. Ob das Zeichen von jemandem am Wasser stammt?' },
    { wenn: [], text: 'Woher kommt dieser Frost? Vielleicht weiß es jemand, der die alten Geschichten noch kennt.' },
  ],
  'gewoelbe-halle': [{ wenn: [], text: 'Erst das alte Gewölbe unter deinem Herrenhaus öffnen.' }],
} as const satisfies Readonly<Record<string, readonly HinweisFassung[]>>;
export type WartetAuf = keyof typeof WARTET_AUF;

/** Eine Fassung eines Hinweises, solange ihre Voraussetzungen erfüllt sind. */
export interface HinweisFassung {
  readonly wenn: readonly AusflugVoraussetzung[];
  readonly text: string;
}

/** Eine Station eines Abenteuers; ihre `id` ist die ID der Szene (gespeichert in `stand.ausfluege.erlebt`). */
export type AbenteuerStation = AbenteuerStationBasis & (
  | {
    /** Folgt am selben Tag auf die vorige Station; fehlt = beginnt einen neuen Ausflugstag. */
    readonly amSelbenTag?: true;
    readonly nebenDerVorigen?: undefined;
  }
  | {
    /**
     * Steht neben der vorigen Station (ungeordnete Gruppe, C1): verlangt dasselbe wie sie und beginnt immer einen
     * neuen Ausflugstag.
     */
    readonly nebenDerVorigen: true;
    readonly amSelbenTag?: undefined;
  }
);

interface AbenteuerStationBasis {
  readonly id: string;
  readonly ziel: AusflugszielId;
  readonly titel: string;
  readonly text: string;
  /** Andere Fassungen des Texts je Lage (C12, `AusflugSzeneDef.textJe`). */
  readonly textJe?: readonly SzenenTextFassung[];
  /** Szenenbild einer Station an einem schon gemalten Ort (`AusflugSzeneDef.bild`); fehlt = `id`. */
  readonly bild?: string;
  /** Ausklang am selben Tag nach der Probe dieser Station, gelungen oder nicht (K9, `ProbenAusklang`). */
  readonly ausklang?: ProbenAusklang;
  /** Gerücht, von dem der Text der Station erzählt (K10, `AusflugSzeneDef.erzaehlt`). */
  readonly erzaehlt?: GeruechtId;
  /** Gegenstände, ohne die die Station nicht vorkommt (das Abenteuerbuch nennt sie). */
  readonly braucht?: readonly GegenstandId[];
  /**
   * Weitere Stationen anderer Abenteuer, die abgeschlossen sein müssen (C4: Die Glocke holt man erst, nachdem Odila
   * erzählt hat). Gehört zur Kette: Das Buch nennt den Schritt erst, wenn sie erfüllt sind.
   */
  readonly nachStationen?: readonly WartetAuf[];
  /** Bannstücke, die vor dieser Station bereits an der Werkbank gelöst sein müssen (R3: `odila-name`). */
  readonly nachBannstuecken?: readonly FundstueckId[];
  /** Jahreszeit, in der die Station nur stattfindet (E1, z. B. Winter für Feste auf Schnee und Eis). */
  readonly jahreszeit?: Jahreszeit;
  /** Jahreszeiten, in denen die Station nicht stattfindet (z. B. Bienen im Winter). */
  readonly nichtIm?: readonly Jahreszeit[];
  /** Mindest-Lebensphase des Drachen für körperlich schwere Stationen (R5). */
  readonly mindestPhase?: Lebensphase;
  readonly passtZu?: AusflugSzeneDef['passtZu'];
  readonly wahl: AusflugWahlen;
}

export interface AbenteuerDef {
  readonly name: string;
  /** Seite im Abenteuerbuch. */
  readonly ziel: AusflugszielId;
  /** Das Gerücht, das das Abenteuer ankündigt; ohne es kommt die erste Station nicht vor. */
  readonly geruecht: GeruechtId;
  readonly stationen: readonly AbenteuerStation[];
}

/** Die Abenteuer (ADR 0032); je Abenteuer eine Datei in `abenteuerketten/`. */
export const ABENTEUER = {
  wilddrachenhorn,
  stummeGlocke,
  kaltesLicht,
  odilasEinsiedelei,
  waechterSteinkreis,
  burgbrunnen,
  erlenbruch,
  drachenpost,
  netzdieb,
  gefallenerStern,
  meeresleuchten,
  geroellEi,
  lichterfest,
  schlittenbahn,
  erstarrterHandschuh,
  nameImMoos,
  steinernesEi,
  ruheDesFahlen,
  vergessenesGewoelbe,
  glockenklang,
  harzoel,
  odilaHarfe,
  bienenwachs,
  kreideklippe,
  meilerasche,
} as const satisfies Readonly<Record<string, AbenteuerDef>>;
export type AbenteuerId = keyof typeof ABENTEUER;
export const ABENTEUER_IDS: readonly AbenteuerId[] = Object.keys(ABENTEUER) as AbenteuerId[];

/**
 * Ein Abenteuer nach Kennung (vorbereitet auch für einen leeren Katalog: `abenteuerDef(id)`).
 */
export function abenteuerDef(id: AbenteuerId): AbenteuerDef {
  return ABENTEUER[id];
}

/**
 * Die Abschnitte eines Abenteuers in ihrer Reihenfolge: je Abschnitt eine Station oder eine ungeordnete Gruppe
 * (`nebenDerVorigen`, C1).
 */
export function abenteuerAbschnitte(def: AbenteuerDef): readonly (readonly AbenteuerStation[])[] {
  const abschnitte: AbenteuerStation[][] = [];
  for (const station of def.stationen) {
    const letzter = abschnitte.at(-1);
    if (station.nebenDerVorigen && letzter) letzter.push(station);
    else abschnitte.push([station]);
  }
  return abschnitte;
}

/**
 * Die Szenen eines Abenteuers: je Station eine Ausflugsszene mit den Voraussetzungen der Kette (Gerücht bzw. alle
 * Stationen des Abschnitts davor abgeschlossen, dazu `braucht`) und Vorrang am Ziel. Folgt der nächste Abschnitt am
 * selben Tag, nennt jede abschließende Wahl ihn als Folgeszene.
 */
export function abenteuerSzenen(def: AbenteuerDef): AusflugSzeneDef[] {
  const abschnitte = abenteuerAbschnitte(def);
  return abschnitte.flatMap((abschnitt, k) => abschnitt.flatMap((station): AusflugSzeneDef[] => {
    const kette: AusflugVoraussetzung[] = k === 0
      ? [{ art: 'geruecht', geruecht: def.geruecht }]
      : abschnitte[k - 1]!.map((vorige): AusflugVoraussetzung => ({ art: 'abgeschlossen', szene: vorige.id }));
    const naechste = abschnitte[k + 1]?.[0];
    const mitFolge = (w: AusflugWahlDef): AusflugWahlDef => (naechste?.amSelbenTag && w.ergebnis.schliesstAb
      ? { ...w, ergebnis: { ...w.ergebnis, folge: naechste.id } }
      : w);
    const ausklang = mitAusklang(station, bildeWahlenAb(station.wahl, mitFolge));
    return [{
      id: station.id, ziel: station.ziel, titel: station.titel, text: station.text, nurUeberSpur: true,
      ...(station.textJe ? { textJe: station.textJe } : {}),
      ...(station.bild ? { bild: station.bild } : {}),
      ...(station.erzaehlt ? { erzaehlt: station.erzaehlt } : {}),
      ...(station.passtZu ? { passtZu: station.passtZu } : {}),
      voraussetzungen: [
        ...kette,
        ...(station.nachStationen ?? []).map((szene): AusflugVoraussetzung => ({ art: 'abgeschlossen', szene })),
        ...(station.nachBannstuecken ?? []).map((fundstueck): AusflugVoraussetzung => ({ art: 'bannstueckGeloest', fundstueck })),
        ...(station.braucht ?? []).map((gegenstand): AusflugVoraussetzung => ({ art: 'gegenstand', gegenstand })),
        ...(station.jahreszeit ? [{ art: 'jahreszeit' as const, jahreszeit: station.jahreszeit }] : []),
        ...(station.nichtIm ?? []).map(nichtIm),
        ...(station.mindestPhase ? [{ art: 'mindestPhase' as const, phase: station.mindestPhase }] : []),
      ],
      wahl: ausklang.wahl,
    }, ...ausklang.szenen];
  }));
}
