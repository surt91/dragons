/**
 * Gestütschronik (ADR 0052): je abgeschlossenem Jahr eine Seite mit Geburten, Abschieden, ersten Plätzen und den
 * schönsten Momenten. Die Seite ist eine reine Abfrage (`chronik`). Festgehalten werden beim Jahreswechsel nur die
 * Zahlen, die das Archiv später unkenntlich macht (`mitChronikEintrag`); alles andere bleibt dauerhaft im Stand:
 * Ergebnisse, Ahnengalerie, Farbschläge, erste Male und Fundstücke halten auch ihre Drachen (`archiv.ts`).
 */
import type { Aussehen } from '../aussehen.ts';
import type { AusflugszielId } from './daten/ausfluege.ts';
import { CHRONIK, CHRONIK_FUND, CHRONIK_LEBENSBUCH, CHRONIK_MOMENT, CHRONIK_MOMENT_ARTEN, type ChronikMomentArt } from './daten/chronik.ts';
import { AUSFLUG_SZENEN } from './daten/schatzsuchen.ts';
import { WOCHEN_JE_JAHR, absoluteWoche, alterInWochen, artBezeichnung, aussehenVon, fuelleText, idNummer, kalender } from './grundlagen.ts';
import { vergleicheErfolge } from './trophaeenzimmer.ts';
import type { AhnenEintrag, ChronikEintrag, Drache, LebensbuchEintrag, Spielstand } from './typen.ts';
import { Spielfehler } from './typen.ts';
import { type Pokal, pokale } from './wettbewerb-anzeige.ts';

export interface ChronikGeburt {
  readonly drachenId: string;
  readonly name: string;
  readonly art: string;
  readonly woche: number;
  /** Wie das Tier am Jahresende aussah. */
  readonly aussehen: Aussehen;
}

export interface ChronikAbschied {
  readonly drachenId: string;
  readonly name: string;
  readonly alterJahre: number;
  readonly siege: number;
  readonly rahmen: AhnenEintrag['rahmen'];
  readonly woche: number;
  readonly aussehen: Aussehen | null;
}

export interface ChronikMoment {
  readonly art: ChronikMomentArt;
  readonly ueberschrift: string;
  readonly text: string;
  readonly woche: number;
  /** Drache des Moments; `null` beim Gestüt selbst. Der Text nennt ihn nicht, sein Name steht daneben. */
  readonly drache: { readonly id: string; readonly name: string; readonly aussehen: Aussehen } | null;
}

/** Bild des Jahres: ein erstes Mal auf einem Ausflug mit dem Schlüssel seines Szenenbilds. */
export interface ChronikBild extends ChronikMoment {
  readonly drache: NonNullable<ChronikMoment['drache']>;
  readonly szene: string;
  readonly ziel: AusflugszielId;
}

export interface ChronikSeite {
  readonly jahr: number;
  /** `false`: Die Zahlen dieses Jahres wurden nicht festgehalten (Stand von vor der Chronik); gezählt ist, was noch bekannt ist. */
  readonly vollstaendig: boolean;
  /** Am Hof geschlüpft (`anzahl`), bei Haltern geschlüpft; `tiere`: die ersten davon am Hof, soweit noch bekannt. */
  readonly geburten: { readonly anzahl: number; readonly beiHaltern: number; readonly tiere: readonly ChronikGeburt[] };
  readonly abgegeben: number;
  readonly abschiede: { readonly anzahl: number; readonly tiere: readonly ChronikAbschied[] };
  /** Starts und erste Plätze (ohne Ligakämpfe, die keinen Platz haben); `beste`: die größten Erfolge zuerst. */
  readonly wettbewerb: { readonly starts: number; readonly siege: number; readonly beste: readonly Pokal[] };
  /** Ruf am Jahresende und die Änderung zum Jahr davor; `null` = nicht festgehalten. */
  readonly ruf: { readonly ende: number | null; readonly veraenderung: number | null };
  readonly bild: ChronikBild | null;
  /** Die wichtigsten Momente in der Reihenfolge des Jahres. */
  readonly momente: readonly ChronikMoment[];
}

// ---------------------------------------------------------------- Festhalten

const imJahr = (woche: number, jahr: number): boolean => kalender(woche).jahr === jahr;

const nachId = (a: Drache, b: Drache): number => idNummer(a.id) - idNummer(b.id);

/** Im Jahr geschlüpfte Tiere der eigenen Zucht, die noch im Stand sind. */
function geschluepfte(stand: Spielstand, jahr: number, ort: 'hof' | 'halter'): Drache[] {
  return Object.values(stand.drachen)
    .filter((d) => d.herkunft === 'zucht' && imJahr(d.geschluepft, jahr) && (d.beiHalter?.weg === 'ei' ? 'halter' : 'hof') === ort)
    .sort((a, b) => a.geschluepft - b.geschluepft || nachId(a, b));
}

/** Die Zahlen eines Jahres, soweit der Stand sie noch hergibt; vollständig nur, solange das Archiv noch nichts vom Jahr entfernt hat. */
function gezaehlt(stand: Spielstand, jahr: number): Omit<ChronikEintrag, 'ruf' | 'gold'> {
  return {
    jahr,
    geburten: geschluepfte(stand, jahr, 'hof').length,
    beiHaltern: geschluepfte(stand, jahr, 'halter').length,
    abgegeben: Object.values(stand.drachen).filter((d) => d.lebensbuch.some((l) => l.art === 'abgabe' && imJahr(l.woche, jahr))).length,
  };
}

/**
 * Wochenablauf, nach der Abrechnung und vor dem Archiv: In der ersten Woche eines Jahres hält der Stand die Zahlen des alten fest. Sonst
 * derselbe Stand. Gekappt auf `CHRONIK.jahreMax` Jahre.
 */
export function mitChronikEintrag(stand: Spielstand): Spielstand {
  const { jahr, wocheImJahr } = kalender(stand.woche);
  if (wocheImJahr !== 1 || jahr === 1) return stand;
  const eintrag: ChronikEintrag = { ...gezaehlt(stand, jahr - 1), ruf: stand.gestuet.ruf, gold: Math.round(stand.gestuet.geld) };
  return { ...stand, chronik: [...(stand.chronik ?? []).filter((e) => e.jahr !== eintrag.jahr), eintrag].slice(-CHRONIK.jahreMax) };
}

// ---------------------------------------------------------------- Momente

type Rohmoment = { readonly art: ChronikMomentArt; readonly woche: number; readonly drache: Drache | null; readonly text: string };

function moment(art: ChronikMomentArt, woche: number, drache: Drache | null, eintrag: LebensbuchEintrag | null, extra: Readonly<Record<string, string>> = {}): Rohmoment {
  const vorlage = CHRONIK_MOMENT[art].text;
  return { art, woche, drache, text: vorlage === null ? (eintrag?.text ?? '') : fuelleText(vorlage, drache, extra) };
}

/** Erste Male auf Ausflügen in diesem Jahr, mit dem Eintrag im Lebensbuch des Drachen, der dabei war. */
function ersteMale(stand: Spielstand, jahr: number): { readonly roh: Rohmoment; readonly drache: Drache; readonly szene: string; readonly ziel: AusflugszielId; readonly abschluss: boolean }[] {
  return Object.entries(stand.ausfluege.erlebt).flatMap(([id, e]) => {
    if (!imJahr(e.ersteWoche, jahr)) return [];
    const drache = stand.drachen[e.ersterDrache];
    const eintrag = drache?.lebensbuch.find((l) => l.art === 'ausflug' && l.bezug === id && l.woche === e.ersteWoche);
    const def = AUSFLUG_SZENEN.find((x) => x.id === id);
    if (!drache || !eintrag || !def) return [];
    return [{ roh: moment('ausflug', e.ersteWoche, drache, eintrag), drache, szene: eintrag.bild ?? id, ziel: def.ziel, abschluss: e.abgeschlossen === e.ersteWoche }];
  });
}

function bindungsQuelle(stufe: 'verbunden' | 'seelenband') {
  return (stand: Spielstand, jahr: number): Rohmoment[] => Object.values(stand.drachen).flatMap((d) =>
    (d.bindungsmomente ?? []).filter((m) => m.stufe === stufe && imJahr(m.woche, jahr)).map((m) => moment(stufe, m.woche, d, null)));
}

function lebensbuchQuelle(art: ChronikMomentArt) {
  return (stand: Spielstand, jahr: number): Rohmoment[] => Object.values(stand.drachen).flatMap((d) =>
    d.lebensbuch
      .filter((l) => CHRONIK_LEBENSBUCH[l.art] === art && imJahr(l.woche, jahr) && (l.hort === undefined || CHRONIK_FUND[l.hort.art]))
      .map((l) => moment(art, l.woche, d, l)));
}

/** Je Art genau eine Quelle. */
const QUELLEN = {
  gruendung: (stand, jahr) => (jahr === 1 ? [moment('gruendung', 0, null, null, { gestuet: stand.gestuet.name })] : []),
  farbschlag: (stand, jahr) => stand.zucht.farbschlaege.filter((f) => imJahr(f.woche, jahr))
    .map((f) => moment('farbschlag', f.woche, stand.drachen[f.tiere[0] ?? ''] ?? null, null, { farbschlag: f.name })),
  seelenband: bindungsQuelle('seelenband'),
  expedition: (stand, jahr) => Object.entries(stand.expeditionen.erlebt).flatMap(([id, e]) => {
    // Eine Wildfang-Reise gelingt immer wieder (ADR 0051): In die Chronik kommt nur das erste Mal.
    const erstes = e.erstmalsGelungen ?? e.gelungen;
    if (erstes === undefined || !imJahr(erstes, jahr)) return [];
    for (const d of Object.values(stand.drachen)) {
      const l = d.lebensbuch.find((x) => x.art === 'expedition' && x.woche === erstes && x.bezug === `expedition:${id}`);
      if (l) return [moment('expedition', l.woche, d, l)];
    }
    return [];
  }),
  beiname: lebensbuchQuelle('beiname'),
  fundstueck: lebensbuchQuelle('fundstueck'),
  verbunden: bindungsQuelle('verbunden'),
  ausflug: (stand, jahr) => ersteMale(stand, jahr).map((x) => x.roh),
} as const satisfies Readonly<Record<ChronikMomentArt, (stand: Spielstand, jahr: number) => readonly Rohmoment[]>>;

/** Die wichtigsten zuerst nach Gewicht, je Art zunächst nur einer; bei Gleichstand der frühere. */
function waehle(alle: readonly Rohmoment[]): Rohmoment[] {
  const sortiert = [...alle].sort((a, b) =>
    CHRONIK_MOMENT[b.art].gewicht - CHRONIK_MOMENT[a.art].gewicht || a.woche - b.woche || idNummer(a.drache?.id ?? '') - idNummer(b.drache?.id ?? ''));
  const je = sortiert.filter((m, i) => sortiert.findIndex((x) => x.art === m.art) === i);
  return [...je, ...sortiert.filter((m) => !je.includes(m))].slice(0, CHRONIK.momente).sort((a, b) => a.woche - b.woche);
}

// ---------------------------------------------------------------- Seite

/** Jahre mit einer Seite: alle abgeschlossenen, das jüngste zuletzt. Im ersten Jahr leer. */
export function chronikJahre(stand: Spielstand): number[] {
  return Array.from({ length: kalender(stand.woche).jahr - 1 }, (_, i) => i + 1);
}

/** Die Seite eines abgeschlossenen Jahres. */
export function chronik(stand: Spielstand, jahr: number): ChronikSeite {
  if (!chronikJahre(stand).includes(jahr)) throw new Spielfehler('keineChronik', `Für das Jahr ${jahr} gibt es noch keine Seite.`);
  const ende = absoluteWoche(jahr, WOCHEN_JE_JAHR);
  const festgehalten = (j: number): ChronikEintrag | null => stand.chronik?.find((e) => e.jahr === j) ?? null;
  const eintrag = festgehalten(jahr);
  const zahlen = eintrag ?? gezaehlt(stand, jahr);
  const davor = festgehalten(jahr - 1);

  const zeige = (m: Rohmoment): ChronikMoment => ({
    art: m.art, ueberschrift: CHRONIK_MOMENT[m.art].name, text: m.text, woche: m.woche,
    drache: m.drache && { id: m.drache.id, name: m.drache.rufname, aussehen: aussehenVon(m.drache, m.woche) },
  });
  const male = ersteMale(stand, jahr);
  // das Bild des Jahres: ein Abschluss vor anderen ersten Malen, sonst das jüngste
  const bild = [...male].sort((a, b) => Number(b.abschluss) - Number(a.abschluss) || b.roh.woche - a.roh.woche || (a.szene < b.szene ? -1 : 1))[0];
  const alle = CHRONIK_MOMENT_ARTEN.flatMap((art) => [...QUELLEN[art](stand, jahr)])
    .filter((m) => !(bild && m.art === bild.roh.art && m.woche === bild.roh.woche && m.drache === bild.drache));

  const siege = pokale(stand).filter((p) => p.platz === 1 && imJahr(p.woche, jahr)).sort(vergleicheErfolge);
  const abschiede = stand.ahnengalerie.filter((a) => imJahr(a.verabschiedet, jahr));
  return {
    jahr,
    vollstaendig: eintrag !== null,
    geburten: {
      anzahl: zahlen.geburten, beiHaltern: zahlen.beiHaltern,
      tiere: geschluepfte(stand, jahr, 'hof').slice(0, CHRONIK.geburten).map((d) => ({
        drachenId: d.id, name: d.benannt ? d.rufname : d.name, art: artBezeichnung(d.artanteile), woche: d.geschluepft, aussehen: aussehenVon(d, ende),
      })),
    },
    abgegeben: zahlen.abgegeben,
    abschiede: {
      anzahl: abschiede.length,
      tiere: abschiede.slice(0, CHRONIK.abschiede).map((a) => {
        const d = stand.drachen[a.drachenId];
        return {
          drachenId: a.drachenId, name: d?.rufname ?? a.name, alterJahre: Math.floor(alterInWochen(a, a.verabschiedet) / WOCHEN_JE_JAHR),
          siege: a.siege, rahmen: a.rahmen, woche: a.verabschiedet, aussehen: d ? aussehenVon(d, a.verabschiedet) : null,
        };
      }),
    },
    wettbewerb: {
      starts: stand.wettbewerb.ergebnisse.filter((e) => imJahr(e.woche, jahr)).length,
      siege: siege.length, beste: siege.slice(0, CHRONIK.siege),
    },
    ruf: { ende: eintrag?.ruf ?? null, veraenderung: eintrag && davor ? eintrag.ruf - davor.ruf : null },
    bild: bild ? { ...zeige(bild.roh), drache: zeige(bild.roh).drache!, szene: bild.szene, ziel: bild.ziel } : null,
    momente: waehle(alle).map(zeige),
  };
}
