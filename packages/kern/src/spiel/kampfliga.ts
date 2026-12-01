/**
 * Kampfliga (ADR 0033): Tabelle und Spielplan je Liga und Jahr, abgeleitet aus dem Spielplan (`kampfliga-plan.ts`), den
 * nachgerechneten Kämpfen der Rivalen (`gegnerfeld`, je Spieltag) und den eigenen gespeicherten Ergebnissen. Nichts davon
 * steht im Spielstand (Kern-Regel 6); derselbe Stand ergibt dieselbe Tabelle. Gerechnet wird je Ergebnisliste, Woche,
 * Grad und Liga einmal (`TABELLEN`); die Kämpfe der Rivalen merkt sich das Gegnerfeld.
 *
 * - **Gewertet** ist ein Spieltag, wenn seine Woche vorbei ist oder der eigene Kampf dieser Liga an ihm ausgetragen ist
 *   (dann steht nach dem Kampf schon die neue Tabelle). Ohne eigenen Kämpfer kämpft der Gegner laut Plan gegen einen
 *   Gastkämpfer; das zählt nur für ihn (das eigene Gestüt hat einen Kampf weniger, keine Niederlage).
 * - **Zeile:** Kämpfe, Siege, Unentschieden, Niederlagen, Bänder (abgerissen : verloren), Punkte (`KAMPFLIGA.punkte`).
 * - **Reihenfolge:** Punkte, Bänderdifferenz, Siege, direkter Vergleich (Punkte aus den Kämpfen der Gleichstehenden
 *   untereinander); ist alles gleich, teilen sie sich den Platz.
 * - **Alte Kämpfe** aus der Zeit der Rangliste (ADR 0028, ohne `ligakampf`) zählen als Sieg oder Niederlage des eigenen
 *   Gestüts gegen den Gegner laut Plan, mit ihren Bändern, soweit gespeichert.
 */
import { KAMPF } from './daten/minispiele.ts';
import { KAMPFLIGA, LIGA_REIHENFOLGE, LIGAAUSGANG_NAMEN, LIGEN, type Ligaausgang, RIVALEN, type RivaleId, WETTBEWERBSMODUS } from './daten/wettbewerb.ts';
import { type Festtag, type Veranstaltung, festtageImJahr } from './festtage.ts';
import { kalender } from './grundlagen.ts';
import { type Ligateam, ligaMitglieder, ligaPaarungen, spieltagIndex, wertetAlsLiga } from './kampfliga-plan.ts';
import { type AushaengeschildImFeld, aushaengeschilderImFeld, istAushaengeschild } from './rivalen.ts';
import { stellwerte } from './stellwerte.ts';
import { STELLGROESSEN } from './daten/schwierigkeit.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import type { Liga, Ringregel, Spielstand, StartErgebnis } from './typen.ts';
import { kampfwertung, veranstaltungGewertet } from './wettbewerb-einheit.ts';
import { ligaausgangAus } from './wettbewerb-kampf.ts';
import { feldBesetzung, gegnerfeld } from './wettbewerb-wertung.ts';

/** Ein Ligakampf in der Tabelle: wer gegen wen, Bänder am Ende (die jeder noch trägt) und der Ausgang für `a`. */
interface Kampfstand {
  /** `gast`: der Gastkämpfer statt des eigenen Gestüts (er steht nicht in der Tabelle). */
  readonly a: Ligateam | 'gast';
  readonly b: Ligateam;
  readonly baender: { readonly a: number; readonly b: number } | null;
  readonly ausgang: Ligaausgang;
}

export interface LigaZeile {
  readonly team: Ligateam;
  readonly gestuet: string;
  readonly eigen: boolean;
  readonly kaempfe: number;
  readonly siege: number;
  readonly unentschieden: number;
  readonly niederlagen: number;
  /** Bänder, die das Gestüt abgerissen bzw. verloren hat. */
  readonly baenderGewonnen: number;
  readonly baenderVerloren: number;
  readonly punkte: number;
  /** Platz in der Tabelle (geteilt, wenn alles gleich ist). */
  readonly rang: number;
}

export interface Ligatabelle {
  readonly jahr: number;
  readonly liga: Liga;
  /** Beste zuerst. */
  readonly zeilen: readonly LigaZeile[];
  /** Gewertete und alle Spieltage des Jahres. */
  readonly gewertet: number;
  readonly spieltage: number;
}

/** Spieltage eines Jahres (Festtag und die Veranstaltung dieser Liga). */
function spieltageIm(jahr: number, liga: Liga): { readonly festtag: Festtag; readonly v: Veranstaltung; readonly runde: number }[] {
  return festtageImJahr(jahr).flatMap((f) => {
    const runde = spieltagIndex(f.wocheImJahr);
    const v = f.veranstaltungen.find((x) => x.liga === liga && WETTBEWERBSMODUS[x.modus].inLigatabelle);
    return runde === null || !v ? [] : [{ festtag: f, v, runde }];
  });
}

/** Eigenes Ergebnis eines Spieltags (gewertet), sonst `undefined`. */
function eigenesErgebnis(stand: Spielstand, v: Veranstaltung): StartErgebnis | undefined {
  return stand.wettbewerb.ergebnisse.find((e) => e.veranstaltungId === v.id);
}


/**
 * Ausgang eines eigenen Ligakampfs aus dem gespeicherten Ergebnis: neu gespeichert (`ligakampf.ausgang`), sonst aus der
 * Zeit der Rangliste nach dem Sieg der Wertung (`kampfwertung`).
 */
export function eigenerLigaausgang(e: Pick<StartErgebnis, 'ligakampf' | 'ergebnis'>): Ligaausgang {
  return e.ligakampf?.ausgang ?? (kampfwertung(e.ergebnis).sieg ? 'sieg' : 'niederlage');
}

/** Gegenteil eines Ausgangs (aus Sicht des Gegners). */
const UMGEKEHRT = { sieg: 'niederlage', unentschieden: 'unentschieden', niederlage: 'sieg' } as const satisfies Readonly<Record<Ligaausgang, Ligaausgang>>;

/** Die gewerteten Kämpfe eines Spieltags. */
function kaempfeAm(stand: Spielstand, v: Veranstaltung, jahr: number, runde: number): Kampfstand[] {
  const seed = stand.zufall.seed;
  const mitglieder = ligaMitglieder(seed, jahr, v.liga);
  const feld = gegnerfeld(seed, v, stellwerte(stand));
  const liste: Kampfstand[] = [];
  for (const p of ligaPaarungen(seed, jahr, v.liga, runde)) {
    const j = mitglieder.indexOf(p.sagtAn);
    switch (p.antwortet) {
      case 'eigen': {
        const e = eigenesErgebnis(stand, v);
        if (e) {
          const b = e.zweikampf?.baender;
          liste.push({ a: 'eigen', b: p.sagtAn, baender: b ? { a: b.eigen, b: b.gegner } : null, ausgang: eigenerLigaausgang(e) });
        } else {
          // Nicht angetreten: Der Gegner kämpft gegen den Gastkämpfer; das zählt nur für ihn.
          const g = feld[j]!.ligakampf!.baender;
          liste.push({ a: 'gast', b: p.sagtAn, baender: { a: g.gegner, b: g.eigen }, ausgang: ligaausgangAus({ eigen: g.gegner, gegner: g.eigen }) });
        }
        break;
      }
      default: {
        const g = feld[mitglieder.indexOf(p.antwortet)]!.ligakampf!.baender;
        liste.push({ a: p.antwortet, b: p.sagtAn, baender: { a: g.eigen, b: g.gegner }, ausgang: ligaausgangAus(g) });
      }
    }
  }
  return liste;
}

type Konto = { -readonly [K in keyof Omit<LigaZeile, 'rang' | 'gestuet' | 'eigen' | 'team'>]: LigaZeile[K] };

const leer = (): Konto => ({ kaempfe: 0, siege: 0, unentschieden: 0, niederlagen: 0, baenderGewonnen: 0, baenderVerloren: 0, punkte: 0 });

function verbuche(k: Konto, ausgang: Ligaausgang, eigene: number | null, fremde: number | null): void {
  k.kaempfe++;
  switch (ausgang) {
    case 'sieg': k.siege++; break;
    case 'unentschieden': k.unentschieden++; break;
    case 'niederlage': k.niederlagen++; break;
    default: ausgang satisfies never;
  }
  k.punkte += KAMPFLIGA.punkte[ausgang];
  if (eigene !== null && fremde !== null) {
    const b = baenderStand({ eigen: eigene, gegner: fremde });
    k.baenderGewonnen += b.gewonnen;
    k.baenderVerloren += b.verloren;
  }
}

/** Name des Gestüts eines Platzes in der Liga. */
function gestuetName(stand: Spielstand, t: Ligateam): string {
  switch (t) {
    case 'eigen': return stand.gestuet.name;
    default: return RIVALEN.find((r) => r.id === t)!.name;
  }
}

const TABELLEN = new WeakMap<readonly StartErgebnis[], Map<string, Ligatabelle>>();

/** Tabelle der Kampfliga einer Liga und eines Jahres (Standard: das laufende), Stand nach den gewerteten Spieltagen. */
export function ligatabelle(
  stand: Spielstand, liga: Liga, jahr: number = kalender(stand.woche).jahr, vorWoche?: number,
): Ligatabelle {
  const w = stellwerte(stand);
  const schluessel = `${stand.zufall.seed}|${stand.woche}|${liga}|${jahr}|${vorWoche ?? ''}|${STELLGROESSEN.map((x) => w[x]).join(',')}`;
  let je = TABELLEN.get(stand.wettbewerb.ergebnisse);
  const da = je?.get(schluessel);
  if (da) return da;
  const seed = stand.zufall.seed;
  const teams: Ligateam[] = ['eigen', ...ligaMitglieder(seed, jahr, liga)];
  const konten = new Map<Ligateam | 'gast', Konto>(teams.map((t) => [t, leer()]));
  const alle: Kampfstand[] = [];
  const tage = spieltageIm(jahr, liga);
  let n = 0;
  for (const t of tage) {
    if ((vorWoche !== undefined && t.v.woche >= vorWoche) || !WETTBEWERBSMODUS[t.v.modus].inLigatabelle || !veranstaltungGewertet(stand, t.v)) continue;
    n++;
    for (const k of kaempfeAm(stand, t.v, jahr, t.runde)) {
      alle.push(k);
      const ka = konten.get(k.a);
      if (ka) verbuche(ka, k.ausgang, k.baender?.a ?? null, k.baender?.b ?? null);
      verbuche(konten.get(k.b)!, UMGEKEHRT[k.ausgang], k.baender?.b ?? null, k.baender?.a ?? null);
    }
  }
  const zeilen = teams.map((t) => ({ team: t, gestuet: gestuetName(stand, t), eigen: t === 'eigen', ...konten.get(t)! }));
  const tabelle: Ligatabelle = { jahr, liga, zeilen: ordne(zeilen, alle), gewertet: n, spieltage: tage.length };
  if (!je) TABELLEN.set(stand.wettbewerb.ergebnisse, (je = new Map()));
  if (je.size >= 60) je.delete(je.keys().next().value!);
  je.set(schluessel, tabelle);
  return tabelle;
}

/**
 * Reihenfolge der Tabelle mit Plätzen: Punkte, Bänderdifferenz, Siege, direkter Vergleich; sonst geteilt. Wer noch
 * nicht gekämpft hat, steht hinten (sonst stünde das eigene Gestüt ohne Kampf vor jedem mit negativer Bänderdifferenz).
 */
function ordne(zeilen: readonly Omit<LigaZeile, 'rang'>[], kaempfe: readonly Kampfstand[]): LigaZeile[] {
  const grob = (a: Omit<LigaZeile, 'rang'>, b: Omit<LigaZeile, 'rang'>) =>
    Number(b.kaempfe > 0) - Number(a.kaempfe > 0) || b.punkte - a.punkte
    || (b.baenderGewonnen - b.baenderVerloren) - (a.baenderGewonnen - a.baenderVerloren) || b.siege - a.siege;
  // Direkter Vergleich: Punkte aus den Kämpfen unter den grob Gleichstehenden.
  const direkt = new Map<Ligateam, number>();
  for (const z of zeilen) {
    const gleich = new Set<Ligateam | 'gast'>(zeilen.filter((y) => grob(y, z) === 0).map((y) => y.team));
    let p = 0;
    for (const k of kaempfe) {
      if (!gleich.has(k.a) || !gleich.has(k.b)) continue;
      if (k.a === z.team) p += KAMPFLIGA.punkte[k.ausgang];
      if (k.b === z.team) p += KAMPFLIGA.punkte[UMGEKEHRT[k.ausgang]];
    }
    direkt.set(z.team, p);
  }
  const voll = (a: Omit<LigaZeile, 'rang'>, b: Omit<LigaZeile, 'rang'>) => grob(a, b) || direkt.get(b.team)! - direkt.get(a.team)!;
  const sortiert = [...zeilen].sort((a, b) => voll(a, b) || Number(b.eigen) - Number(a.eigen) || a.gestuet.localeCompare(b.gestuet, 'de'));
  return sortiert.map((z) => ({ ...z, rang: 1 + sortiert.filter((y) => voll(y, z) < 0).length }));
}

/** Die eigene Zeile einer Tabelle. */
export function eigeneZeile(t: Ligatabelle): LigaZeile {
  return t.zeilen.find((z) => z.eigen)!;
}

// ---------------------------------------------------------------- Spielplan des eigenen Gestüts

/** Der Gegner an einem Spieltag, wie man ihn sieht: Gestüt, Kämpfer (beim Aushängeschild dessen Name), Art. */
export interface LigaGegner {
  readonly rivale: RivaleId;
  readonly gestuet: string;
  readonly name: string;
  readonly art: ArtId;
  readonly aushaengeschild: AushaengeschildImFeld | null;
}

/** Ein Spieltag im eigenen Spielplan. */
export interface SpielplanEintrag {
  readonly spieltag: number;
  readonly festtagId: string;
  readonly festtag: string;
  readonly woche: number;
  readonly wocheImJahr: number;
  readonly veranstaltungId: string;
  readonly ringregel: Ringregel;
  readonly gegner: LigaGegner;
  /**
   * `gespielt`: eigener Kampf gewertet (`ergebnis`); `offen`: heute, noch nicht ausgetragen; `ohneUns`: vorbei, ohne
   * eigenen Kämpfer (der Gegner kämpfte gegen den Gastkämpfer); `kommt`: in einer späteren Woche.
   */
  readonly zustand: 'gespielt' | 'offen' | 'ohneUns' | 'kommt';
  readonly ergebnis: {
    readonly ausgang: Ligaausgang;
    /** Bänder am Ende (eigene, Gegner); fehlt bei alten Ergebnissen. */
    readonly baender: { readonly eigen: number; readonly gegner: number } | null;
    readonly drachenId: string;
    readonly startId: string;
  } | null;
}

/** Der Gegner an einem Spieltag (schnell: nur die Züge des Felds, keine Kämpfe). */
export function ligaGegner(seed: number, v: Veranstaltung): LigaGegner {
  const k = kalender(v.woche);
  const runde = spieltagIndex(k.wocheImJahr)!;
  const p = ligaPaarungen(seed, k.jahr, v.liga, runde).find((x) => x.antwortet === 'eigen')!;
  const i = ligaMitglieder(seed, k.jahr, v.liga).indexOf(p.sagtAn);
  const starter = feldBesetzung(seed, v)[i]!;
  const g = RIVALEN.find((r) => r.id === p.sagtAn)!;
  const schild = aushaengeschilderImFeld(seed, v).find((a) => istAushaengeschild(a, { gestuet: g.name, art: starter.art })) ?? null;
  return { rivale: p.sagtAn, gestuet: g.name, name: schild ? schild.imJahr.schild.name : starter.name, art: starter.art, aushaengeschild: schild };
}

/** Der eigene Spielplan einer Liga im Jahr: je Spieltag Gegner, Ringregel und (wenn gespielt) das Ergebnis. */
export function spielplan(stand: Spielstand, liga: Liga, jahr: number = kalender(stand.woche).jahr): SpielplanEintrag[] {
  return spieltageIm(jahr, liga).map(({ festtag: f, v, runde }) => {
    const e = eigenesErgebnis(stand, v);
    const zustand: SpielplanEintrag['zustand'] = e ? 'gespielt' : v.woche < stand.woche ? 'ohneUns' : v.woche === stand.woche ? 'offen' : 'kommt';
    return {
      spieltag: runde, festtagId: f.id, festtag: f.name, woche: f.woche, wocheImJahr: f.wocheImJahr, veranstaltungId: v.id,
      ringregel: f.ringregel!, gegner: ligaGegner(stand.zufall.seed, v), zustand,
      ergebnis: e ? { ausgang: eigenerLigaausgang(e), baender: e.zweikampf?.baender ?? null, drachenId: e.drachenId, startId: e.startId } : null,
    };
  });
}

/** Der nächste Spieltag einer Liga ab dieser Woche (heute eingeschlossen, solange der eigene Kampf noch aussteht), sonst `null`. */
export function naechsterSpieltag(stand: Spielstand, liga: Liga): SpielplanEintrag | null {
  return spielplan(stand, liga).find((x) => x.zustand === 'offen' || x.zustand === 'kommt') ?? null;
}

// ---------------------------------------------------------------- Ligapokal

/**
 * Der Stammkämpfer des eigenen Gestüts in einer Liga und einem Jahr: der Drache mit den meisten Ligasiegen (dann den
 * meisten Kämpfen, dann dem jüngsten Kampf). Ihm wird der Ligapokal für den Championtitel als Sieg angerechnet
 * (ADR 0033, vorläufig). `null` ohne eigene Ligakämpfe.
 */
export function stammkaempfer(stand: Spielstand, liga: Liga, jahr: number): string | null {
  const je = new Map<string, { siege: number; kaempfe: number; woche: number }>();
  for (const e of stand.wettbewerb.ergebnisse) {
    if (!wertetAlsLiga(e.disziplin) || e.liga !== liga || kalender(e.woche).jahr !== jahr || spieltagIndex(kalender(e.woche).wocheImJahr) === null) continue;
    const x = je.get(e.drachenId) ?? { siege: 0, kaempfe: 0, woche: 0 };
    je.set(e.drachenId, { siege: x.siege + (eigenerLigaausgang(e) === 'sieg' ? 1 : 0), kaempfe: x.kaempfe + 1, woche: Math.max(x.woche, e.woche) });
  }
  const [beste] = [...je.entries()].sort(([, a], [, b]) => b.siege - a.siege || b.kaempfe - a.kaempfe || b.woche - a.woche);
  return beste?.[0] ?? null;
}

// ---------------------------------------------------------------- Texte

/** Bänder eines Kampfs als Spielstand: abgerissen (dem Gegner fehlen sie) zu verloren (einem selbst fehlen sie). */
export function baenderStand(baender: { readonly eigen: number; readonly gegner: number }): { readonly gewonnen: number; readonly verloren: number } {
  return { gewonnen: KAMPF.baender - baender.gegner, verloren: KAMPF.baender - baender.eigen };
}

/** Ausgang eines eigenen Ligakampfs in Worten: „Sieg 2 : 0“ (Bänder abgerissen : verloren), ohne gespeicherte Bänder nur „Sieg“. */
export function ligakampfText(e: Pick<StartErgebnis, 'ligakampf' | 'ergebnis' | 'zweikampf'>): string {
  const b = e.zweikampf?.baender;
  const name = LIGAAUSGANG_NAMEN[eigenerLigaausgang(e)];
  if (!b) return name;
  const s = baenderStand(b);
  return `${name} ${s.gewonnen} : ${s.verloren}`;
}

/** Tabelle der Kampfliga vor einer bestimmten Woche (z. B. Setzliste für das Kampfturnier in Woche 11). */
export function ligatabelleBisWoche(stand: Spielstand, liga: Liga, jahr: number, vorWoche: number): Ligatabelle {
  return ligatabelle(stand, liga, jahr, vorWoche);
}

/**
 * Wie ein Start ausging, kurz: im Feld „Platz 2 von 8“, im Ligakampf „Sieg 2 : 0 gegen Rotwind“, im Kampfturnier
 * „Turniersieg“ / „Finale (Platz 2)“ / „Halbfinale (Platz 3)“ / „Viertelfinale“. Für Wochenbericht und Listen.
 */
export function startAusgangText(e: StartErgebnis): string {
  if (e.turnier) {
    if (e.platz === 1) return 'Turniersieg';
    if (e.platz === 2) return 'Finale (Platz 2)';
    if (e.platz === 3) return 'Halbfinale (Platz 3)';
    return 'Viertelfinale';
  }
  if (e.platz !== undefined && !e.ligakampf) return `Platz ${e.platz} von ${e.teilnehmer}`;
  return `${ligakampfText(e)}${e.ligakampf ? ` gegen ${e.ligakampf.gegner.name}` : ''}`;
}

/**
 * Die Liga, in der das Gestüt in der Kampfliga zu Hause ist: die seines jüngsten Ligakampfs in diesem Jahr, sonst die
 * höchste, die sein Ruf öffnet (für Pinnwand und Anschlagbrett).
 */
export function eigeneLiga(stand: Spielstand): Liga {
  const jahr = kalender(stand.woche).jahr;
  const letzter = stand.wettbewerb.ergebnisse.findLast((e) => wertetAlsLiga(e.disziplin) && kalender(e.woche).jahr === jahr);
  if (letzter) return letzter.liga;
  return [...LIGA_REIHENFOLGE].reverse().find((l) => stand.gestuet.ruf >= LIGEN[l].rufMindestens) ?? LIGA_REIHENFOLGE[0]!;
}
