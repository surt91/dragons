/**
 * Rivalen mit Gesichtern (ADR 0027): Züchter, Aushängeschilder und die Bilanz gegen jeden Rivalen. Alles ist aus dem
 * Weltsamen (`stand.zufall.seed`), dem Spieljahr und den gespeicherten Ergebnissen abgeleitet; nichts davon steht im
 * Spielstand.
 *
 * - **Aushängeschild:** Je Rivale mit Züchter (`ZUECHTER`) ein Drache mit festem Namen, Art (Lieblingsart des Gestüts),
 *   Geschlecht und vollständigem Genom, erzeugt wie ein Deckrüde (`erzeugeWildDrache` mit Ideal-Allelen). Er tritt
 *   `AUSHAENGESCHILD.jahre` Spieljahre an (erstes Jahr eine Liga unter der Heimatliga, dann in ihr) und folgt ohne
 *   Lücke auf seinen Vorgänger, dessen Nachkomme er ist (`erzeugeNachkomme` mit einem Partner, der mit jeder
 *   Generation mehr Ideal-Allele trägt).
 * - **Im Gegnerfeld:** Schickt ein Rivale in der Liga und Disziplin seines Aushängeschilds einen Drachen dessen Art, ist
 *   dieser Starter das Aushängeschild. Das Feld selbst bleibt unverändert (`feldBesetzung` liest dieselben Züge wie
 *   `gegnerfeld`); nur Name und Aussehen in der Anzeige kommen von hier. Gespeicherte Ranglisten behalten den
 *   gezogenen Namen.
 * - **Bilanz:** Begegnungen, Siege und Niederlagen gegen jedes Rivalen-Gestüt aus den eigenen Ergebnissen; wer im Feld
 *   stand, folgt aus `feldBesetzung`, sein Platz aus der Rangliste bzw. (archiviert) aus dem Gegnerfeld.
 */
import type { Aussehen } from '../aussehen.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import { erzeugeNachkomme } from '../genetik/vererbung.ts';
import type { Geschlecht } from '../genetik/typen.ts';
import type { SpielArt } from './daten/arten.ts';
import {
  AUSHAENGESCHILD, LAUFBAHN, type Laufbahnphase, ZUECHTER, type ZuechterDef,
} from './daten/rivalen.ts';
import { ERGEBNIS_ARCHIV, type Ligaausgang, RIVALEN, RIVALEN_IDS, type RivaleId, type RivalenGestuetDef } from './daten/wettbewerb.ts';
import { erzeugeWildDrache, idealAllele } from './erzeugung.ts';
import { generationImJahr, ligaIn, phaseIm, vonJahrDerGeneration } from './rivalen-laufbahn.ts';
import { type Veranstaltung, veranstaltung } from './festtage.ts';
import { absoluteWoche, aussehenVon, festerZufall, kalender, zufallsname } from './grundlagen.ts';
import { stellwerte } from './stellwerte.ts';
import type { Brief, Disziplin, Drache, Liga, Platzierung, Spielstand, StartErgebnis } from './typen.ts';
import { ehrenplatz, inHeutigerEinheit, ordnungFuer, platzUnter } from './wettbewerb-einheit.ts';
import { feldBesetzung, gegnerfeld } from './wettbewerb-wertung.ts';

// ---------------------------------------------------------------- Züchter

/** Die Rivalen-Gestüte mit Züchter, in der Reihenfolge von `RIVALEN`. */
export const RIVALEN_MIT_GESICHT: readonly RivaleId[] = RIVALEN_IDS.filter((id) => ZUECHTER[id] !== null);

export function istRivaleId(x: string): x is RivaleId {
  return (RIVALEN_IDS as readonly string[]).includes(x);
}

function gestuetDef(id: RivaleId): RivalenGestuetDef {
  return RIVALEN.find((r) => r.id === id)!;
}

/** Name des Rivalen-Gestüts, z. B. „Haus Ammerland“. */
export function rivalenGestuet(id: RivaleId): string {
  return gestuetDef(id).name;
}

/**
 * Rivale mit Züchter zu einem Gestütsnamen, wie ihn Ranglisten und Jahreswertung speichern (dort steht nur der Name),
 * sonst `null` (Feldfüller, Gastgestüte, das eigene Gestüt).
 */
export function rivaleMitGesicht(gestuet: string): RivaleId | null {
  const g = RIVALEN.find((r) => r.name === gestuet);
  return g && ZUECHTER[g.id] ? g.id : null;
}

/** Züchter eines Rivalen-Gestüts, `null` bei den Feldfüllern. */
export function zuechter(id: RivaleId): ZuechterDef | null {
  return ZUECHTER[id];
}

/** Name mit Anrede, z. B. „Gräfin Adelheid von Ammerland“. */
export function zuechterName(z: Pick<ZuechterDef, 'anrede' | 'name'>): string {
  return z.anrede ? `${z.anrede} ${z.name}` : z.name;
}

// ---------------------------------------------------------------- Aushängeschilder

/** Ein Aushängeschild, vollständig erzeugt; es steht nicht im Spielstand. */
export interface Aushaengeschild {
  readonly rivale: RivaleId;
  readonly gestuet: string;
  /** 0 = das erste der Linie; jeder Nachfolger eins mehr. */
  readonly generation: number;
  readonly name: string;
  readonly art: SpielArt;
  readonly geschlecht: Geschlecht;
  readonly disziplin: Disziplin;
  /** Erstes und letztes Spieljahr im Ring (das erste kann vor Jahr 1 liegen). */
  readonly vonJahr: number;
  readonly bisJahr: number;
  /** Absolute Woche des Schlupfs. */
  readonly geschluepft: number;
  /** Eltern (Namen): der Vorgänger und sein Partner; `null` beim ersten der Linie. */
  readonly eltern: { readonly vorgaenger: string; readonly partner: string } | null;
  /** Der Drache selbst (Genom, Aussehen); nur zum Zeichnen und Erzählen. */
  readonly drache: Drache;
}

/** Ein Aushängeschild in einem Spieljahr: Abschnitt der Laufbahn, Liga und Aussehen in diesem Jahr. */
export interface AushaengeschildImJahr {
  readonly schild: Aushaengeschild;
  readonly jahr: number;
  /** Jahr der Laufbahn, 1 bis `AUSHAENGESCHILD.jahre`. */
  readonly laufbahnJahr: number;
  readonly phase: Laufbahnphase;
  readonly liga: Liga;
  /** Aussehen in diesem Jahr (nach der Laufbahn: Farbtiefe, im letzten Jahr etwas ergraut). */
  readonly aussehen: Aussehen;
}

const ORDNUNG_MAENNLICH = ['', ' der Zweite', ' der Dritte', ' der Vierte'];
const ORDNUNG_WEIBLICH = ['', ' die Zweite', ' die Dritte', ' die Vierte'];

function schildName(seed: number, z: ZuechterDef, id: RivaleId, generation: number, geschlecht: Geschlecht): string {
  const n = z.namen.length;
  const start = festerZufall(seed, `aushaengeschild-name:${id}`).ganzzahl(0, n - 1);
  const runde = Math.floor(generation / n);
  const ordnung = geschlecht === 'weiblich' ? ORDNUNG_WEIBLICH : ORDNUNG_MAENNLICH;
  return `${z.namen[(start + generation) % n]}${ordnung[runde] ?? ` ${runde + 1}.`}`;
}

const SCHILDER = new Map<string, Aushaengeschild>();

/**
 * Das Aushängeschild einer Generation (`null` für Gestüte ohne Züchter): fest aus Weltsamen, Gestüt und Generation.
 * Ein Nachfolger ist Nachkomme seines Vorgängers; zeigt er eine Erbkrankheit, wird mit einem neuen Partner neu gezogen.
 */
export function aushaengeschildGeneration(seed: number, id: RivaleId, generation: number): Aushaengeschild | null {
  const z = ZUECHTER[id];
  if (!z) return null;
  const schluessel = `${seed}:${id}:${generation}`;
  const da = SCHILDER.get(schluessel);
  if (da) return da;
  const g = gestuetDef(id);
  const art = g.schwerpunkt;
  const vonJahr = vonJahrDerGeneration(seed, id, generation);
  const debut = absoluteWoche(vonJahr, 1);
  const zz = festerZufall(seed, `aushaengeschild:${id}:${generation}`);
  const kennung = `R-${id}-${generation}`;
  const wildtier = (kennzeichen: string, geschlecht: Geschlecht | undefined, idealZahl: number) => erzeugeWildDrache(art, zz, {
    id: kennzeichen, name: kennzeichen, woche: debut, alter: AUSHAENGESCHILD.alterBeimDebut, herkunft: 'markt',
    ...(geschlecht ? { geschlecht } : {}), genotypen: idealAllele(art, zz, idealZahl, AUSHAENGESCHILD.reinerbigChance).genotypen,
    bindung: AUSHAENGESCHILD.bindung, trainiert: AUSHAENGESCHILD.trainiert, erfahrung: AUSHAENGESCHILD.erfahrung,
  });
  let drache: Drache;
  let eltern: Aushaengeschild['eltern'] = null;
  if (generation === 0) {
    drache = wildtier(kennung, undefined, AUSHAENGESCHILD.idealAllele);
  } else {
    const vor = aushaengeschildGeneration(seed, id, generation - 1)!;
    const idealZahl = AUSHAENGESCHILD.idealAllele + generation * AUSHAENGESCHILD.idealAlleleJeGeneration;
    let kind: ReturnType<typeof erzeugeNachkomme> | null = null;
    let partnerName = '';
    for (let versuch = 0; versuch < AUSHAENGESCHILD.versuche; versuch++) {
      partnerName = zufallsname(zz);
      const partner = wildtier(`${kennung}-P${versuch}`, vor.geschlecht === 'weiblich' ? 'maennlich' : 'weiblich', idealZahl);
      const [mutter, vater] = vor.geschlecht === 'weiblich' ? [vor.drache, partner] : [partner, vor.drache];
      kind = erzeugeNachkomme(mutter, vater, zz, { kindId: kennung });
      if (ausdruecken(kind.genom).erkrankungen.length === 0) break;
    }
    const huelle = wildtier(kennung, undefined, 0);
    drache = { ...huelle, genom: kind!.genom, geschlecht: kind!.geschlecht, umgekehrt: kind!.umgekehrt, musterSeed: kind!.musterSeed };
    eltern = { vorgaenger: vor.name, partner: partnerName };
  }
  const name = schildName(seed, z, id, generation, drache.geschlecht);
  drache = { ...drache, name: `${name}, ${g.name}`, rufname: name, status: 'fremd' };
  const schild: Aushaengeschild = {
    rivale: id, gestuet: g.name, generation, name, art, geschlecht: drache.geschlecht, disziplin: z.disziplin,
    vonJahr, bisJahr: vonJahr + AUSHAENGESCHILD.jahre - 1, geschluepft: drache.geschluepft, eltern, drache,
  };
  if (SCHILDER.size >= 500) SCHILDER.delete(SCHILDER.keys().next().value!);
  SCHILDER.set(schluessel, schild);
  return schild;
}

const IM_JAHR = new Map<string, AushaengeschildImJahr>();

/** Ein Aushängeschild in einem bestimmten Jahr seiner Laufbahn (das Jahr muss in seiner Laufbahn liegen). */
function imJahr(schild: Aushaengeschild, jahr: number, seed: number): AushaengeschildImJahr {
  const schluessel = `${seed}:${schild.rivale}:${schild.generation}:${jahr}`;
  const da = IM_JAHR.get(schluessel);
  if (da) return da;
  const laufbahnJahr = jahr - schild.vonJahr + 1;
  const phase = phaseIm(laufbahnJahr);
  const l = LAUFBAHN[phase];
  const roh = aussehenVon({ ...schild.drache, pigmentierung: l.pigmentierung }, absoluteWoche(jahr, 1));
  const blass = <T extends { readonly s: number }>(c: T): T => ({ ...c, s: Math.round(c.s * l.saettigung * 1000) / 1000 });
  const aussehen: Aussehen = l.saettigung === 1 ? roh : {
    ...roh, farbe: blass(roh.farbe), haut: blass(roh.haut), muster: { ...roh.muster, farbe: blass(roh.muster.farbe) },
  };
  const neu = { schild, jahr, laufbahnJahr, phase, liga: ligaIn(ZUECHTER[schild.rivale]!, phase), aussehen };
  if (IM_JAHR.size >= 500) IM_JAHR.delete(IM_JAHR.keys().next().value!);
  IM_JAHR.set(schluessel, neu);
  return neu;
}

/**
 * Das Aushängeschild eines Rivalen in einem Spieljahr (Weltsamen, Gestüt, Jahr → Drache), `null` für Gestüte ohne
 * Züchter. In jedem Jahr gibt es genau eines; nach `AUSHAENGESCHILD.jahre` Jahren folgt sein Nachkomme.
 */
export function aushaengeschild(seed: number, id: RivaleId, jahr: number): AushaengeschildImJahr | null {
  const schild = aushaengeschildGeneration(seed, id, generationImJahr(seed, id, jahr));
  return schild ? imJahr(schild, Math.max(1, jahr), seed) : null;
}

/**
 * Frühere Aushängeschilder eines Rivalen bis zu einem Spieljahr, neuestes zuerst: alle, deren Laufbahn vor `jahr`
 * endete und die in Jahr 1 oder später noch antraten (die das Gestüt also hätte treffen können), im letzten Jahr ihrer
 * Laufbahn.
 */
export function fruehereAushaengeschilder(seed: number, id: RivaleId, jahr: number): AushaengeschildImJahr[] {
  const liste: AushaengeschildImJahr[] = [];
  for (let g = generationImJahr(seed, id, jahr) - 1; g >= 0; g--) {
    const s = aushaengeschildGeneration(seed, id, g);
    if (!s || s.bisJahr < 1) break;
    liste.push(imJahr(s, s.bisJahr, seed));
  }
  return liste;
}

/** Das Aushängeschild, das einem Rivalen in diesem Gegnerfeld startet, mit dem gezogenen Namen des Starters. */
export interface AushaengeschildImFeld {
  readonly rivale: RivaleId;
  readonly gestuet: string;
  readonly art: SpielArt;
  /** Gezogener Name des Starters (so steht er in gespeicherten Ranglisten und Begegnungen). */
  readonly gezogenerName: string;
  readonly imJahr: AushaengeschildImJahr;
}

/**
 * Aushängeschilder in einem Gegnerfeld: je Rivale mit Züchter, der im Feld steht und dessen Aushängeschild in diesem
 * Jahr in Liga und Disziplin der Veranstaltung antritt, sofern sein Starter die Art des Aushängeschilds hat (in der
 * offenen Klasse und im Rennen schicken die Gestüte ihre Lieblingsart nur in einem Teil der Starts). Gastfelder haben
 * keine. Ändert am Feld nichts.
 */
export function aushaengeschilderImFeld(seed: number, v: Veranstaltung): AushaengeschildImFeld[] {
  const jahr = kalender(v.woche).jahr;
  const liste: AushaengeschildImFeld[] = [];
  for (const starter of feldBesetzung(seed, v)) {
    if (starter.gast) continue;
    const g = RIVALEN.find((r) => r === starter.rivale);
    if (!g || ZUECHTER[g.id]?.disziplin !== v.disziplin) continue;
    const a = aushaengeschild(seed, g.id, jahr);
    if (!a || a.liga !== v.liga || a.schild.art !== starter.art) continue;
    liste.push({ rivale: g.id, gestuet: g.name, art: starter.art, gezogenerName: starter.name, imJahr: a });
  }
  return liste;
}

/**
 * Ist dieser Starter (Eintrag einer Rangliste oder Gegner) das Aushängeschild? Erkannt am Gestüt und an der Art, wie
 * sie die Rangliste speichert – die eine Stelle dieser Regel.
 */
export function istAushaengeschild(a: Pick<AushaengeschildImFeld, 'gestuet' | 'art'>, p: { readonly gestuet: string; readonly art?: string; readonly eigen?: boolean }): boolean {
  return p.eigen !== true && a.gestuet === p.gestuet && a.art === p.art;
}

/**
 * Aushängeschild hinter einem Eintrag einer Rangliste dieser Veranstaltung (fremder Starter eines Rivalen mit
 * Züchter), sonst `null`. Erkannt am Gestüt und an der Art, wie sie die Rangliste speichert.
 */
export function aushaengeschildFuer(
  seed: number, veranstaltungId: string, p: Pick<Platzierung, 'gestuet' | 'eigen' | 'art'>,
): AushaengeschildImFeld | null {
  let v: Veranstaltung;
  try {
    v = veranstaltung(veranstaltungId);
  } catch {
    return null;
  }
  return aushaengeschilderImFeld(seed, v).find((a) => istAushaengeschild(a, p)) ?? null;
}

/**
 * Ein Feld zum Anzeigen (z. B. im Minispiel): fremde Starter, die ein Aushängeschild sind, tragen dessen Namen. Nur
 * für die Anzeige – gespeicherte Ranglisten behalten den gezogenen Namen.
 */
export function mitAushaengeschildern(seed: number, v: Veranstaltung, feld: readonly Platzierung[]): Platzierung[] {
  const schilder = aushaengeschilderImFeld(seed, v);
  if (schilder.length === 0) return [...feld];
  return feld.map((p) => {
    const a = schilder.find((x) => istAushaengeschild(x, p));
    return a ? { ...p, name: a.imJahr.schild.name } : p;
  });
}

/**
 * Das Aushängeschild, von dem ein Brief eines Rivalen erzählt: das des Jahres seiner Veranstaltung bzw. (Abschied,
 * Vorstellung) des Jahres, in dem er geschrieben ist. `null` für andere Briefe.
 */
export function aushaengeschildImBrief(seed: number, brief: Pick<Brief, 'rivale' | 'woche' | 'veranstaltungId'>): AushaengeschildImJahr | null {
  if (!brief.rivale) return null;
  let woche = brief.woche;
  if (brief.veranstaltungId) {
    try {
      woche = veranstaltung(brief.veranstaltungId).woche;
    } catch {
      // unbekannte Veranstaltung: das Jahr des Briefs
    }
  }
  return aushaengeschild(seed, brief.rivale.id, kalender(woche).jahr);
}

// ---------------------------------------------------------------- Ereignisse (Briefe und Zeitungsausschnitte)

/** Sieger einer gewerteten Rangliste (die zuletzt gewertete einer Veranstaltung enthält alle eigenen Starter). */
export function siegerDerRangliste(e: StartErgebnis): Platzierung | undefined {
  return [...e.rangliste].sort(ordnungFuer(e))[0];
}

/** Tritt dieses Aushängeschild nach dem letzten Festtag seines Jahres ab (Abschiedsbrief, Zeitungsausschnitt)? */
export function trittAb(a: AushaengeschildImJahr): boolean {
  return a.phase === 'abschied';
}

/**
 * Wird dieses Aushängeschild zu Beginn seines Jahres als Nachfolger vorgestellt (Brief, Zeitungsausschnitt)? Dann seine
 * Eltern, sonst `null` (kein erstes Jahr oder Begründer der Linie).
 */
export function vorgestellterNachfolger(a: AushaengeschildImJahr): Aushaengeschild['eltern'] {
  return a.phase === 'jung' ? a.schild.eltern : null;
}

// ---------------------------------------------------------------- Bilanz

/** Ausgang einer Begegnung: Wer stand weiter vorn? `offen`, wenn es sich aus alten Ergebnissen nicht mehr sagen lässt. */
export type Ausgang = 'sieg' | 'niederlage' | 'gleichauf' | 'offen';

export interface RivalenBegegnung {
  readonly veranstaltungId: string;
  /** Name der Veranstaltung, wie gespeichert. */
  readonly veranstaltung: string;
  readonly woche: number;
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  /** Bester eigener Drache und sein Platz; im Ligakampf (ADR 0033) der eigene Kämpfer, ohne Platz (`null`). */
  readonly drachenId: string;
  readonly unserPlatz: number | null;
  /** Platz des Rivalen; `null`, wenn er nicht mehr bekannt ist (archivierte Rangliste, alte Wertung) und im Ligakampf. */
  readonly seinPlatz: number | null;
  /** Name seines Starters (beim Aushängeschild dessen Name). */
  readonly drache: string;
  readonly aushaengeschild: boolean;
  readonly ausgang: Ausgang;
}

export interface RivalenBilanz {
  readonly rivale: RivaleId;
  /** Veranstaltungen, in denen eigene Drachen und ein Drache des Rivalen im selben Feld standen. */
  readonly begegnungen: number;
  /** Davon stand der beste eigene Drache vor (Siege) bzw. hinter (Niederlagen) dem Drachen des Rivalen. */
  readonly siege: number;
  readonly niederlagen: number;
  /** Alle Begegnungen, neueste zuerst. */
  readonly liste: readonly RivalenBegegnung[];
}

/** Platz eines Eintrags in einer (vollständigen oder archivierten) Rangliste, wie `ranglistenZeilen` ihn zeigt. */
function platzIn(e: StartErgebnis, x: Platzierung): number {
  const vor = ordnungFuer(e);
  return x.platz ?? 1 + e.rangliste.filter((y) => vor(y, x) < 0).length;
}

/** Ausgang einer Begegnung im Ligakampf. */
const LIGA_AUSGANG = { sieg: 'sieg', unentschieden: 'gleichauf', niederlage: 'niederlage' } as const satisfies Readonly<Record<Ligaausgang, Ausgang>>;

function ausgangAus(unser: number, sein: number | null): Ausgang {
  if (sein === null) return unser <= ERGEBNIS_ARCHIV.podest ? 'sieg' : 'offen';
  return unser < sein ? 'sieg' : unser > sein ? 'niederlage' : 'gleichauf';
}

/** Begegnungen aller Rivalen aus den Ergebnissen eines Stands (je Veranstaltung einmal gerechnet). */
function begegnungenAus(stand: Spielstand): Map<RivaleId, RivalenBegegnung[]> {
  const seed = stand.zufall.seed;
  const nachVeranstaltung = new Map<string, StartErgebnis[]>();
  for (const e of stand.wettbewerb.ergebnisse) {
    const liste = nachVeranstaltung.get(e.veranstaltungId);
    if (liste) liste.push(e);
    else nachVeranstaltung.set(e.veranstaltungId, [e]);
  }
  const ergebnis = new Map<RivaleId, RivalenBegegnung[]>(RIVALEN_IDS.map((id) => [id, []]));
  for (const [vId, eigene] of nachVeranstaltung) {
    let v: Veranstaltung;
    try {
      v = veranstaltung(vId);
    } catch {
      continue;
    }
    const besetzung = feldBesetzung(seed, v).filter((s) => !s.gast);
    if (besetzung.length === 0) continue;
    // Ligakampf (ADR 0033): Begegnet ist nur der Gegner des Spieltags; der Ausgang ist der des Kampfs.
    const liga = eigene.find((e) => e.ligakampf);
    if (liga?.ligakampf) {
      const g = RIVALEN.find((r) => r.name === liga.ligakampf!.gegner.gestuet);
      if (g) {
        ergebnis.get(g.id)!.push({
          veranstaltungId: vId, veranstaltung: liga.veranstaltung, woche: liga.woche, liga: liga.liga, disziplin: liga.disziplin,
          drachenId: liga.drachenId, unserPlatz: null, seinPlatz: null, drache: liga.ligakampf.gegner.name,
          aushaengeschild: aushaengeschilderImFeld(seed, v).some((a) => a.rivale === g.id), ausgang: LIGA_AUSGANG[liga.ligakampf.ausgang],
        });
      }
      continue;
    }
    const mitPlatz = eigene.flatMap((e) => {
      const p = ehrenplatz(e);
      return p === null ? [] : [{ e, p }];
    });
    if (mitPlatz.length === 0) continue;
    const bester = mitPlatz.reduce((a, b) => (b.p < a.p ? b : a));
    // Die zuletzt gewertete Rangliste enthält alle eigenen Starter dieser Veranstaltung.
    const letzte = eigene[eigene.length - 1]!;
    const schilder = aushaengeschilderImFeld(seed, v);
    for (const starter of besetzung) {
      const g = RIVALEN.find((r) => r === starter.rivale);
      if (!g) continue;
      const eintrag = letzte.rangliste.find((x) => !x.eigen && x.gestuet === g.name);
      let sein: number | null = eintrag ? platzIn(letzte, eintrag) : null;
      if (sein === null && inHeutigerEinheit(letzte)) {
        // Archiviert und nicht auf dem Podest: aus dem Gegnerfeld und den eigenen Ergebnissen nachrechnen.
        const feld = gegnerfeld(seed, v, stellwerte(stand));
        const er = feld.find((x) => x.gestuet === g.name);
        if (er) sein = platzUnter(v.disziplin, er.ergebnis, [...feld.filter((x) => x !== er).map((x) => x.ergebnis), ...eigene.map((x) => x.ergebnis)]);
      }
      const schild = schilder.find((a) => a.rivale === g.id);
      ergebnis.get(g.id)!.push({
        veranstaltungId: vId, veranstaltung: letzte.veranstaltung, woche: letzte.woche, liga: letzte.liga, disziplin: letzte.disziplin,
        drachenId: bester.e.drachenId, unserPlatz: bester.p, seinPlatz: sein, drache: schild ? schild.imJahr.schild.name : starter.name,
        aushaengeschild: schild !== undefined, ausgang: ausgangAus(bester.p, sein),
      });
    }
  }
  return ergebnis;
}

const BILANZEN = new WeakMap<readonly StartErgebnis[], { readonly seed: number; readonly bilanzen: ReadonlyMap<RivaleId, RivalenBilanz> }>();

/**
 * Bilanz gegen ein Rivalen-Gestüt (auch gegen die Feldfüller), abgeleitet aus den eigenen Ergebnissen. Nichts davon
 * wird gespeichert; je Ergebnisliste einmal gerechnet.
 */
export function rivalenBilanz(stand: Spielstand, id: RivaleId): RivalenBilanz {
  const da = BILANZEN.get(stand.wettbewerb.ergebnisse);
  if (da && da.seed === stand.zufall.seed) return da.bilanzen.get(id)!;
  const bilanzen = new Map<RivaleId, RivalenBilanz>();
  for (const [rivale, liste] of begegnungenAus(stand)) {
    const neueste = [...liste].sort((a, b) => b.woche - a.woche);
    bilanzen.set(rivale, {
      rivale, begegnungen: liste.length, siege: liste.filter((b) => b.ausgang === 'sieg').length,
      niederlagen: liste.filter((b) => b.ausgang === 'niederlage').length, liste: neueste,
    });
  }
  BILANZEN.set(stand.wettbewerb.ergebnisse, { seed: stand.zufall.seed, bilanzen });
  return bilanzen.get(id)!;
}

// ---------------------------------------------------------------- Begegnet

const BEKANNT = new WeakMap<readonly StartErgebnis[], { readonly seed: number; readonly ids: ReadonlySet<RivaleId> }>();

/**
 * Rivalen-Gestüte, denen das Gestüt schon in einem Feld begegnet ist (nur Züge des Felds, ohne Ergebnisse). Die eine
 * Stelle dieser Regel: Briefe der Rivalen (Abschied, Vorstellung), Akten im Aktenschrank und Zeitungsausschnitte an
 * der Pinnwand fragen hier. Je Ergebnisliste einmal gerechnet.
 */
export function bekannteRivalen(stand: Spielstand): ReadonlySet<RivaleId> {
  const da = BEKANNT.get(stand.wettbewerb.ergebnisse);
  if (da && da.seed === stand.zufall.seed) return da.ids;
  const ids = new Set<RivaleId>();
  const gesehen = new Set<string>();
  for (const e of stand.wettbewerb.ergebnisse) {
    if (gesehen.has(e.veranstaltungId)) continue;
    gesehen.add(e.veranstaltungId);
    try {
      for (const s of feldBesetzung(stand.zufall.seed, veranstaltung(e.veranstaltungId))) {
        const g = RIVALEN.find((r) => r === s.rivale);
        if (g) ids.add(g.id);
      }
    } catch {
      // unbekannte Veranstaltung (alter Stand): zählt nicht
    }
  }
  BEKANNT.set(stand.wettbewerb.ergebnisse, { seed: stand.zufall.seed, ids });
  return ids;
}

/** Ist das Gestüt diesem Rivalen schon in einem Feld begegnet? */
export function rivaleBegegnet(stand: Spielstand, id: RivaleId): boolean {
  return bekannteRivalen(stand).has(id);
}

// ---------------------------------------------------------------- Übersicht und Karte

/** Was das Dossier eines Rivalen zeigt (früher „Rivalen-Karte“, ADR 0030). */
export interface RivalenKarte {
  readonly id: RivaleId;
  readonly gestuet: string;
  readonly zuechter: ZuechterDef;
  /** Name mit Anrede. */
  readonly zuechterName: string;
  readonly aktuell: AushaengeschildImJahr;
  /** Frühere Aushängeschilder, neuestes zuerst. */
  readonly frueher: readonly AushaengeschildImJahr[];
  /** Nachfolger, wenn das aktuelle Aushängeschild in seinem letzten Jahr ist (er tritt im nächsten Jahr an). */
  readonly nachfolger: AushaengeschildImJahr | null;
  readonly bilanz: RivalenBilanz;
}

/** Dossier eines Rivalen mit Züchter (`null` für die Feldfüller); ob es eine Akte gibt, sagt `rivaleBegegnet`. */
export function rivalenKarte(stand: Spielstand, id: RivaleId): RivalenKarte | null {
  const z = ZUECHTER[id];
  if (!z) return null;
  const seed = stand.zufall.seed;
  const jahr = kalender(stand.woche).jahr;
  const aktuell = aushaengeschild(seed, id, jahr)!;
  return {
    id, gestuet: rivalenGestuet(id), zuechter: z, zuechterName: zuechterName(z), aktuell,
    frueher: fruehereAushaengeschilder(seed, id, jahr),
    nachfolger: aktuell.phase === 'abschied' ? aushaengeschild(seed, id, jahr + 1) : null,
    bilanz: rivalenBilanz(stand, id),
  };
}

/** Alle Rivalen mit Züchter (Übersicht), in der Reihenfolge von `RIVALEN`. */
export function rivalenUebersicht(stand: Spielstand): RivalenKarte[] {
  return RIVALEN_MIT_GESICHT.map((id) => rivalenKarte(stand, id)!);
}

/** Was der Aktenschrank im Kontor zeigt (ADR 0030). */
export interface RivalenAkten {
  /** Dossiers der Rivalen, denen das Gestüt begegnet ist, in der Reihenfolge von `RIVALEN`. */
  readonly bekannt: readonly RivalenKarte[];
  /** Zahl der Rivalen mit Züchter, denen das Gestüt noch nicht begegnet ist: Sie haben noch keine Akte. */
  readonly unbekannt: number;
}

/** Akten im Aktenschrank: je Rivale mit Züchter sein Dossier, sobald das Gestüt ihm begegnet ist. */
export function rivalenAkten(stand: Spielstand): RivalenAkten {
  const bekannt = RIVALEN_MIT_GESICHT.filter((id) => rivaleBegegnet(stand, id));
  return { bekannt: bekannt.map((id) => rivalenKarte(stand, id)!), unbekannt: RIVALEN_MIT_GESICHT.length - bekannt.length };
}
