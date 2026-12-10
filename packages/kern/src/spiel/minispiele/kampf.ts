/**
 * Bänderkampf – reine Logik ohne DOM (wettbewerbe.md, Kampf): ein sportlicher Schaukampf nach Turnierregeln. Jeder
 * Drache trägt drei Bänder (Hals, Flanke, Schweif); wer einen Gang gewinnt, reißt dem anderen eines ab.
 *
 * Ablauf eines Gangs:
 * 1. Der Gegner hat eine Absicht (eines der vier Kommandos, `KOMMANDOS`) und kündigt sie mit dem Körper an
 *    (`Ansage.grob`, z. B. „duckt sich“ für den Vorstoß) – meist ehrlich, manchmal als Finte mit dem Zeichen eines
 *    anderen Kommandos. Dazu zeigt er manchmal ein feines Zeichen (`Ansage.fein`), das ihn verraten kann (`ANSAGE`).
 * 2. Der Spieler wählt ein Kommando. Einmal je Kampf kann er mit dem Ruhigen Auge (Meistertechnik) die wahre Absicht
 *    sehen (`blickMitAuge`).
 * 3. Die Tafel `AUFLOESUNG` sagt, wer in der Paarung im Vorteil ist; verglichen werden die Werte der beiden Kommandos
 *    (aus den Attributen des Drachen, `Kampfwerte`), der im Vorteil zählt `KAMPF.vorteil` mal so viel,
 *    Kraftmangel und Angst im Rückstand schwächen. Wer deutlich mehr hat, gewinnt den Gang.
 * 4. Kommandos kosten Kraft; jeder Gang bringt etwas zurück, Abwarten mehr.
 *
 * Der Kampf endet, wenn ein Drache alle Bänder verloren hat, spätestens nach `KAMPF.gaenge` Gängen. Wertung:
 * `kampfwertung` (Sieg vor Niederlage, dann Punkte).
 *
 * Alles ist deterministisch aus Aufgabe und Kommandos: Die Absicht des Gegners hängt am Seed, an seiner Neigung, an
 * Kraft und Bändern und an den bisherigen Kommandos des Spielers (der Gegner liest ihn mit seiner Führungsgüte). Die
 * App zeigt nur die Ansage (`kampfVerlauf`), nicht die Absicht. Wer nicht Gang für Gang spielt – Gegner, Personal,
 * Assistenzmodus –, kämpft mit einem simulierten Piloten (`erzeugePilot`); seine Führungsgüte legt ihn zwischen den
 * sauberen Bezugspiloten (antwortet nach Lehrbuch auf die Ansage) und den bestmöglichen (wertet auch die feinen Zeichen
 * aus, teilt Kraft ein, setzt das Ruhige Auge klug ein).
 */
import { erzeugeZufall, type Zufall } from '../../zufall.ts';
import {
  ANSAGE, AUFLOESUNG, type FeinesZeichen, KAMPF, KAMPF_KO, KAMPF_LAGE, KAMPF_PUNKTE, KAMPF_STUFEN, type KampfStufe, KOMMANDO, KOMMANDOS, type Kommando,
  type PaarungDef, type Zeichen,
} from '../daten/minispiele.ts';
import { type Kampfart, Spielfehler } from '../typen.ts';
import { P_SAUBER } from './fuehrung.ts';

// ---------------------------------------------------------------- Aufgabe

/** Kampfwerte eines Drachen: Wucht je Kommando, Lebenspunkte (K.-o.-Kampf), Kraftvorrat, Erholung je Gang und Mut (0–100). */
export interface Kampfwerte {
  readonly vorstoss: number;
  readonly abwehr: number;
  readonly ausweichen: number;
  readonly odem: number;
  /** Maximale Lebenspunkte im K.-o.-Kampf (ADR 0036; aus Konstitution und Panzerung). */
  readonly lp: number;
  readonly kraft: number;
  readonly erholung: number;
  readonly mut: number;
}

/** Ein Kämpfer: Werte, Kraftkosten je Kommando (nach Techniken) und wie oft er das Ruhige Auge hat. */
export interface Kaempfer {
  readonly werte: Kampfwerte;
  readonly kosten: Readonly<Record<Kommando, number>>;
  readonly auge: number;
}

/** Wie ein Gegner kämpft: Vorliebe je Kommando, wie oft er fintet und wie leicht er sich verrät (alles aus dem Seed). */
export interface Neigung {
  readonly gewichte: Readonly<Record<Kommando, number>>;
  readonly finte: number;
  readonly verrat: number;
}

/** Was ein Kampf braucht: Seed, der eigene Drache (antwortet) und der Gegner (sagt an). */
export interface Kampfaufgabe {
  readonly seed: number;
  readonly eigen: Kaempfer;
  readonly gegner: Kaempfer & { readonly neigung: Neigung; readonly fuehrung: number };
  /** Kampfart (ADR 0036): `'baender'` (Standard, Kampfliga) oder `'ko'` (LP-Leiste, Turnier & Abenteuer). */
  readonly art?: Kampfart;
  /** Zweispieler-Übungskampf (Entscheidung 2026-11-25): Beide Drachen werden selbst geführt; keine KI-Ansage, kein Ruhiges Auge. */
  readonly zweispieler?: true;
}

/** Effektive Kampfart einer Aufgabe (Standard `'baender'`). */
export function kampfartVon(a: Pick<Kampfaufgabe, 'art'>): Kampfart {
  return a.art ?? 'baender';
}

/** Höchste Gangzahl einer Kampfaufgabe. */
export function maxGaengeVon(a: Pick<Kampfaufgabe, 'art'>): number {
  const art = kampfartVon(a);
  switch (art) {
    case 'baender': return KAMPF.gaenge;
    case 'ko': return KAMPF_KO.maxGaenge;
    default: return art satisfies never;
  }
}

/** Ein Kommando des Spielers für einen Gang; `auge`: Er hat in diesem Gang das Ruhige Auge eingesetzt. */
export interface KampfZug {
  readonly kommando: Kommando;
  readonly auge?: true;
  /** Im Zweispieler-Übungskampf (`Kampfaufgabe.zweispieler`): das Kommando des Gegners. */
  readonly gegnerKommando?: Kommando;
}

/** Was der Spieler vom Gegner sieht: das grobe Zeichen, vielleicht ein feines, und ob die Ansage sicher ehrlich ist. */
export interface Ansage {
  readonly grob: Zeichen;
  readonly fein: FeinesZeichen | null;
  /** Ruhiges Auge: Diese Ansage ist sicher die wahre Absicht. */
  readonly sicher: boolean;
}

export interface Seite {
  readonly baender: number;
  readonly lp: number;
  readonly kraft: number;
  readonly punkte: number;
}

/** Ausgang eines Gangs aus Sicht des Spielers. */
export type Gangausgang = 'gewonnen' | 'verloren' | 'standgehalten' | 'abgewartet';

export interface Gang {
  /** 0, 1, 2 … */
  readonly nr: number;
  readonly ansage: Ansage;
  readonly kommando: Kommando;
  readonly auge: boolean;
  /** Was der Gegner wirklich tat; `finte`: Seine Ansage zeigte etwas anderes. */
  readonly gegnerKommando: Kommando;
  readonly finte: boolean;
  readonly ausgang: Gangausgang;
  /** Die Paarung in einem Satz (`AUFLOESUNG`). */
  readonly satz: string;
  /** Wer in der Paarung im Vorteil war (aus Sicht des Spielers); `null` beim Abwarten. */
  readonly vorteil: 'ich' | 'er' | 'keiner' | null;
  /** Wirksame Werte beider Seiten (mit Vorteil, Kraft und Mut). */
  readonly wert: { readonly eigen: number; readonly gegner: number };
  /** Ob die Kraft für das Kommando fehlte. */
  readonly matt: { readonly eigen: boolean; readonly gegner: boolean };
  /** 1 knapp, 2 klar, 3 überlegen; 0, wenn niemand den Gang gewann. */
  readonly deutlichkeit: 0 | 1 | 2 | 3;
  /** Verlorene Lebenspunkte in diesem Gang (K.-o.-Kampf, inkl. Streifschaden; im Bänderkampf immer 0). */
  readonly schaden: { readonly eigen: number; readonly gegner: number };
  readonly nachher: { readonly eigen: Seite; readonly gegner: Seite };
}

export interface Kampfergebnis {
  readonly sieger: 'eigen' | 'gegner' | 'keiner';
  /** Wertung beider Seiten (`kampfwertung`): Sieg plus Punkte. */
  readonly wertung: { readonly eigen: number; readonly gegner: number };
}

export interface Kampfzustand {
  readonly gaenge: readonly Gang[];
  readonly eigen: Seite;
  readonly gegner: Seite;
  /** Wie oft der Spieler das Ruhige Auge noch einsetzen kann. */
  readonly augeUebrig: number;
  readonly vorbei: boolean;
  /** Ansage des nächsten Gangs, solange der Kampf läuft (null am Ende oder im Zweispieler-Übungskampf). */
  readonly ansage: Ansage | null;
  readonly ergebnis: Kampfergebnis | null;
}

// ---------------------------------------------------------------- Tafel

/** Paarung aus Sicht des ersten Kommandos (`AUFLOESUNG`). */
export function paarung(mein: Kommando, sein: Kommando): PaarungDef {
  return AUFLOESUNG[mein][sein];
}

/** Kommando, das ein grobes bzw. feines Zeichen ankündigt. */
export function kommandoVon(zeichen: Zeichen): Kommando {
  return KOMMANDOS.find((k) => KOMMANDO[k].zeichen === zeichen)!;
}

function kommandoVonFein(fein: FeinesZeichen): Kommando {
  return KOMMANDOS.find((k) => KOMMANDO[k].fein === fein)!;
}

/**
 * Köder einer Finte: Ansagen, auf die die Antwort nach Lehrbuch gegen die wahre Absicht im Nachteil ist. Aus der Tafel
 * abgeleitet, damit Finte und Tafel nie auseinanderlaufen.
 */
export function koeder(absicht: Kommando): Kommando[] {
  return KOMMANDOS.filter((b) => {
    if (b === absicht) return false;
    const p = paarung(KOMMANDO[b].lehrbuch, absicht);
    return p.art === 'vergleich' && p.vorteil === 'er';
  });
}

// ---------------------------------------------------------------- Lage

/** Wie stark beide je Kommando sind und wer dort überlegen ist. */
export interface Lage {
  readonly eigen: KampfStufe;
  readonly gegner: KampfStufe;
  /** Wer bei gleichem Kommando den Gang gewänne (`KAMPF.patt`), sonst `gleich`. */
  readonly ueberlegen: 'ich' | 'er' | 'gleich';
}

function stufeVon(anteil: number): KampfStufe {
  const i = KAMPF_LAGE.grenzen.findIndex((g) => anteil < g);
  return KAMPF_STUFEN[i < 0 ? KAMPF_STUFEN.length - 1 : i]!;
}

function paarungSatz(p: PaarungDef, art: Kampfart): string {
  switch (art) {
    case 'baender': return p.satz;
    case 'ko': return p.satzKo ?? p.satz;
    default: return art satisfies never;
  }
}

/**
 * Die Lage eines Kampfs je Kommando (für die App, vor dem Kampf und bei der Wahl): Stufen beider Drachen aus ihrer
 * Wucht, gemessen am Mittel beider. Kraft und Mut im Rückstand zeigt die App eigens.
 */
export function kampfLage(a: Kampfaufgabe): Readonly<Record<Kommando, Lage>> {
  const mittel = KOMMANDOS.reduce((x, c) => x + a.eigen.werte[c] + a.gegner.werte[c], 0) / (2 * KOMMANDOS.length);
  const lage = {} as Record<Kommando, Lage>;
  for (const c of KOMMANDOS) {
    const e = a.eigen.werte[c], g = a.gegner.werte[c];
    lage[c] = {
      eigen: stufeVon(e / Math.max(1e-9, mittel)), gegner: stufeVon(g / Math.max(1e-9, mittel)),
      ueberlegen: e >= g * KAMPF.patt ? 'ich' : g >= e * KAMPF.patt ? 'er' : 'gleich',
    };
  }
  return lage;
}

// ---------------------------------------------------------------- Ein Gang

/**
 * Fehlt die Kraft für das Kommando? Dann wirkt es nur mit `KAMPF.matt` (für die App, die es vor der Wahl zeigt, und für
 * die Auflösung).
 */
export function fehltKraft(k: Kaempfer, seite: Seite, kommando: Kommando): boolean {
  return seite.kraft + 1e-9 < k.kosten[kommando];
}

/** Wirksamer Wert eines Kommandos: Wucht, Kraft und Mut im Rückstand (ohne Vorteil). */
function wirksam(
  a: Kampfaufgabe, k: Kaempfer, andererK: Kaempfer, kommando: Kommando, seite: Seite, andere: Seite,
): { readonly wert: number; readonly matt: boolean } {
  const matt = fehltKraft(k, seite, kommando);
  const art = kampfartVon(a);
  let rueckstand: number;
  switch (art) {
    case 'baender':
      rueckstand = Math.max(0, andere.baender - seite.baender);
      break;
    case 'ko':
      rueckstand = Math.max(0, andere.lp / Math.max(1, andererK.werte.lp) - seite.lp / Math.max(1, k.werte.lp)) * KAMPF.baender;
      break;
    default:
      rueckstand = art satisfies never;
  }
  const gehorsam = 1 - KAMPF.gehorsam * rueckstand * (1 - Math.min(100, Math.max(0, k.werte.mut)) / 100);
  return { wert: Math.max(0.1, k.werte[kommando] * (matt ? KAMPF.matt : 1) * gehorsam), matt };
}

function deutlichkeit(verhaeltnis: number): 0 | 1 | 2 | 3 {
  if (verhaeltnis < KAMPF.patt) return 0;
  if (verhaeltnis >= KAMPF.deutlich[1]) return 3;
  return verhaeltnis >= KAMPF.deutlich[0] ? 2 : 1;
}

/** Variabler Trefferschaden im K.-o.-Kampf nach Überlegenheit und siegreichem Kommando. */
function trefferSchaden(verhaeltnis: number, siegerKommando: Kommando): number {
  const roh = KAMPF_KO.schaden.basis + (verhaeltnis - KAMPF.patt) * KAMPF_KO.schaden.steigung;
  const geklemmt = Math.min(KAMPF_KO.schaden.max, Math.max(KAMPF_KO.schaden.min, roh));
  return Math.round(geklemmt * KAMPF_KO.kommandoFaktor[siegerKommando]);
}

/** Skalierter Streifschaden bei `standgehalten`: wirksame Angriffsstärke gegen passenden Verteidigungswert des Ziels. */
function streifSchaden(angriffWert: number, angriffKommando: Kommando, ziel: Kaempfer): number {
  const faktor = KAMPF_KO.streifschaden.kommandoFaktor[angriffKommando];
  if (faktor <= 0) return 0;
  const abwehrKey = KAMPF_KO.streifschaden.abwehrWert[angriffKommando];
  const abwehr = Math.max(10, ziel.werte[abwehrKey]);
  const roh = KAMPF_KO.streifschaden.basis * (angriffWert / abwehr) * faktor;
  return Math.round(Math.min(KAMPF_KO.streifschaden.max, Math.max(KAMPF_KO.streifschaden.min, roh)));
}

interface Gangrechnung {
  readonly ausgang: Gangausgang;
  readonly vorteil: Gang['vorteil'];
  readonly wert: Gang['wert'];
  readonly matt: Gang['matt'];
  readonly deutlichkeit: Gang['deutlichkeit'];
  readonly schaden: Gang['schaden'];
  readonly satz: string;
}

/** Löst einen Gang auf (ohne Kraft, Bänder und LP fortzuschreiben). */
export function loeseGang(
  a: Kampfaufgabe, eigen: Seite, gegner: Seite, mein: Kommando, sein: Kommando,
): Gangrechnung {
  const art = kampfartVon(a);
  const p = paarung(mein, sein);
  const satz = paarungSatz(p, art);
  const ich = wirksam(a, a.eigen, a.gegner, mein, eigen, gegner);
  const er = wirksam(a, a.gegner, a.eigen, sein, gegner, eigen);
  const matt = { eigen: ich.matt, gegner: er.matt };
  const nullSchaden = { eigen: 0, gegner: 0 };
  switch (p.art) {
    case 'ruhe':
      return { ausgang: 'abgewartet', vorteil: null, wert: { eigen: ich.wert, gegner: er.wert }, matt, deutlichkeit: 0, schaden: nullSchaden, satz };
    case 'vergleich': {
      const wert = {
        eigen: ich.wert * (p.vorteil === 'ich' ? KAMPF.vorteil : 1),
        gegner: er.wert * (p.vorteil === 'er' ? KAMPF.vorteil : 1),
      };
      const verhaeltnis = Math.max(wert.eigen, wert.gegner) / Math.min(wert.eigen, wert.gegner);
      const d = deutlichkeit(verhaeltnis);
      const ausgang: Gangausgang = d === 0 ? 'standgehalten' : wert.eigen > wert.gegner ? 'gewonnen' : 'verloren';
      let schaden: Gang['schaden'];
      switch (art) {
        case 'baender':
          schaden = nullSchaden;
          break;
        case 'ko':
          switch (ausgang) {
            case 'gewonnen': schaden = { eigen: 0, gegner: trefferSchaden(verhaeltnis, mein) }; break;
            case 'verloren': schaden = { eigen: trefferSchaden(verhaeltnis, sein), gegner: 0 }; break;
            case 'standgehalten':
              schaden = { eigen: streifSchaden(wert.gegner, sein, a.eigen), gegner: streifSchaden(wert.eigen, mein, a.gegner) };
              break;
            default: schaden = ausgang satisfies never;
          }
          break;
        default:
          schaden = art satisfies never;
      }
      return { ausgang, vorteil: p.vorteil, wert, matt, deutlichkeit: d, schaden, satz };
    }
    default: return p satisfies never;
  }
}

function punkteFuer(d: 1 | 2 | 3): number {
  return KAMPF_PUNKTE.band + KAMPF_PUNKTE.gang[d - 1]!;
}

function nachGang(
  art: Kampfart, k: Kaempfer, s: Seite, kommando: Kommando, ruhe: boolean, verliertBand: boolean, lpSchaden: number, gewinnt: number,
): Seite {
  const kraft = Math.max(0, s.kraft - k.kosten[kommando]);
  const erholt = Math.min(k.werte.kraft, kraft + k.werte.erholung + (ruhe ? KAMPF.ruheErholung : 0));
  switch (art) {
    case 'baender':
      return { baender: s.baender - (verliertBand ? 1 : 0), lp: s.lp, kraft: Math.round(erholt * 100) / 100, punkte: s.punkte + gewinnt };
    case 'ko':
      return { baender: s.baender, lp: Math.max(0, s.lp - lpSchaden), kraft: Math.round(erholt * 100) / 100, punkte: s.punkte + gewinnt };
    default:
      return art satisfies never;
  }
}

// ---------------------------------------------------------------- Der Gegner

/** Zufallszüge des Gegners je Gang (immer gleich viele, damit der Verlauf nur von den Kommandos abhängt). */
const ZUEGE_JE_GANG = 5;

function gewichtetWaehlen(gewichte: Readonly<Record<Kommando, number>>, u: number): Kommando {
  const summe = KOMMANDOS.reduce((s, k) => s + gewichte[k], 0);
  let r = u * summe;
  for (const k of KOMMANDOS) {
    r -= gewichte[k];
    if (r < 0) return k;
  }
  return KOMMANDOS[KOMMANDOS.length - 1]!;
}

/**
 * Absicht des Gegners: nach seiner Neigung, meidet Kommandos, für die die Kraft fehlt, und liest den Spieler: Mit seiner
 * Führungsgüte meidet er, was die letzten Kommandos des Spielers schlagen, und sucht, was sie schlägt.
 */
function absichtGewichte(a: Kampfaufgabe, gegner: Seite, verlauf: readonly Gang[]): Record<Kommando, number> {
  const g = a.gegner;
  const zuletzt = verlauf.slice(-3).map((x) => x.kommando);
  const anteil = (f: (c: Kommando) => boolean) => (zuletzt.length === 0 ? 0 : zuletzt.filter(f).length / zuletzt.length);
  const w = {} as Record<Kommando, number>;
  for (const k of KOMMANDOS) {
    let x = g.neigung.gewichte[k];
    if (gegner.kraft + 1e-9 < g.kosten[k]) x *= 0.03;
    const schlaegtIhn = anteil((c) => { const p = paarung(c, k); return p.art === 'vergleich' && p.vorteil === 'ich'; });
    const schlaegtSie = anteil((c) => { const p = paarung(k, c); return p.art === 'vergleich' && p.vorteil === 'ich'; });
    x *= (1 - ANSAGE.liestSpieler * g.fuehrung * schlaegtIhn) * (1 + ANSAGE.liestSpieler * g.fuehrung * schlaegtSie);
    // Er kennt die Stärken des Spielerdrachen: Was dessen Antwort nach Lehrbuch nicht kontern kann, sagt er lieber an.
    const konter = a.eigen.werte[KOMMANDO[k].lehrbuch] * KAMPF.vorteil;
    x *= Math.min(5, Math.max(0.2, g.werte[k] / Math.max(1, konter))) ** (ANSAGE.meidetLehrbuch * g.fuehrung);
    w[k] = Math.max(1e-6, x);
  }
  return w;
}

/** Wie oft der Gegner in diesem Gang fintet: seine Neigung, mehr, wenn der Spieler nach Lehrbuch antwortet oder Gänge gewinnt. */
function finteChance(a: Kampfaufgabe, verlauf: readonly Gang[]): number {
  const konter = verlauf.length === 0 ? 0
    : verlauf.filter((x) => x.kommando === KOMMANDO[kommandoVon(x.ansage.grob)].lehrbuch || x.ausgang === 'gewonnen').length / verlauf.length;
  return Math.min(ANSAGE.finteHoechstens, a.gegner.neigung.finte * (1 + ANSAGE.finteLesen * a.gegner.fuehrung * konter));
}

interface Vorhaben {
  readonly absicht: Kommando;
  readonly finte: boolean;
  readonly ansage: Ansage;
  /** Was das Ruhige Auge zeigt. */
  readonly wahr: Ansage;
}

function vorhaben(a: Kampfaufgabe, gegner: Seite, verlauf: readonly Gang[], u: readonly number[]): Vorhaben {
  const absicht = gewichtetWaehlen(absichtGewichte(a, gegner, verlauf), u[0]!);
  const finte = u[1]! < finteChance(a, verlauf);
  const andere = KOMMANDOS.filter((k) => k !== absicht);
  let fein: FeinesZeichen | null;
  let grob: Zeichen;
  if (finte) {
    const k = koeder(absicht);
    grob = KOMMANDO[k[Math.floor(u[2]! * k.length)]!].zeichen;
    const verrat = a.gegner.neigung.verrat;
    fein = u[3]! < verrat ? KOMMANDO[absicht].fein : u[3]! < verrat + ANSAGE.tarnung ? KOMMANDO[kommandoVon(grob)].fein : null;
  } else {
    grob = KOMMANDO[absicht].zeichen;
    fein = u[3]! < ANSAGE.ehrlichFein ? KOMMANDO[absicht].fein
      : u[3]! < ANSAGE.ehrlichFein + ANSAGE.fehlalarm ? KOMMANDO[andere[Math.floor(u[4]! * andere.length)]!].fein : null;
  }
  return {
    absicht, finte, ansage: { grob, fein, sicher: false },
    wahr: { grob: KOMMANDO[absicht].zeichen, fein: KOMMANDO[absicht].fein, sicher: true },
  };
}

// ---------------------------------------------------------------- Ablauf

/** Was ein Pilot vor seiner Wahl sieht. `blick()` setzt das Ruhige Auge ein (`null`, wenn keines übrig ist). */
export interface Pilotsicht {
  readonly aufgabe: Kampfaufgabe;
  readonly gang: number;
  readonly ansage: Ansage;
  readonly eigen: Seite;
  readonly gegner: Seite;
  readonly augeUebrig: number;
  readonly verlauf: readonly Gang[];
  readonly blick: () => Ansage | null;
}

/** Ein Pilot wählt das Kommando eines Gangs; `null` beendet das Nachspielen (die Liste ist zu Ende). */
export type Pilot = (sicht: Pilotsicht) => Kommando | null;

function startSeite(k: Kaempfer): Seite {
  return { baender: KAMPF.baender, lp: k.werte.lp, kraft: k.werte.kraft, punkte: 0 };
}

function fuehreKampf(
  a: Kampfaufgabe,
  waehle: (sicht: Pilotsicht) => { readonly kommando: Kommando; readonly gegner?: Kommando } | null,
): Kampfzustand {
  const art = kampfartVon(a);
  const z = erzeugeZufall((a.seed ^ 0x6b616d70) >>> 0);
  let eigen = startSeite(a.eigen);
  let gegner = startSeite(a.gegner);
  let augeUebrig = a.zweispieler ? 0 : a.eigen.auge;
  const gaenge: Gang[] = [];
  const maxGaenge = maxGaengeVon(a);
  const vorbei = (): boolean => {
    switch (art) {
      case 'baender': return eigen.baender <= 0 || gegner.baender <= 0 || gaenge.length >= maxGaenge;
      case 'ko': return eigen.lp <= 0 || gegner.lp <= 0 || gaenge.length >= maxGaenge;
      default: return art satisfies never;
    }
  };
  while (!vorbei()) {
    const u = Array.from({ length: ZUEGE_JE_GANG }, () => z.zahl());
    const v = vorhaben(a, gegner, gaenge, u);
    const ansage: Ansage = a.zweispieler ? { grob: KOMMANDO[v.absicht].zeichen, fein: null, sicher: true } : v.ansage;
    let auge = false;
    const blick = (): Ansage | null => {
      if (a.zweispieler) return null;
      if (auge) return v.wahr;
      if (augeUebrig <= 0) return null;
      auge = true;
      augeUebrig--;
      return v.wahr;
    };
    const wahl = waehle({ aufgabe: a, gang: gaenge.length, ansage, eigen, gegner, augeUebrig, verlauf: gaenge, blick });
    if (wahl === null) {
      if (auge) augeUebrig++;
      return { gaenge, eigen, gegner, augeUebrig, vorbei: false, ansage: a.zweispieler ? null : v.ansage, ergebnis: null };
    }
    const gegnerKommando = a.zweispieler && wahl.gegner ? wahl.gegner : v.absicht;
    const r = loeseGang(a, eigen, gegner, wahl.kommando, gegnerKommando);
    const ruhe = r.ausgang === 'abgewartet';
    const gewinn = r.deutlichkeit === 0 ? 0 : punkteFuer(r.deutlichkeit);
    eigen = nachGang(art, a.eigen, eigen, wahl.kommando, ruhe, r.ausgang === 'verloren', r.schaden.eigen, r.ausgang === 'gewonnen' ? gewinn : 0);
    gegner = nachGang(art, a.gegner, gegner, gegnerKommando, ruhe, r.ausgang === 'gewonnen', r.schaden.gegner, r.ausgang === 'verloren' ? gewinn : 0);
    const gangAnsage: Ansage = a.zweispieler
      ? { grob: KOMMANDO[gegnerKommando].zeichen, fein: null, sicher: true }
      : auge ? v.wahr : v.ansage;
    gaenge.push({
      nr: gaenge.length, ansage: gangAnsage, kommando: wahl.kommando, auge, gegnerKommando, finte: a.zweispieler ? false : v.finte,
      ausgang: r.ausgang, satz: r.satz, vorteil: r.vorteil, wert: r.wert, matt: r.matt, deutlichkeit: r.deutlichkeit, schaden: r.schaden,
      nachher: { eigen, gegner },
    });
  }
  return { gaenge, eigen, gegner, augeUebrig, vorbei: true, ansage: null, ergebnis: ergebnisAus(a, eigen, gegner) };
}

/** Spielt den Kampf, bis er vorbei ist oder der Pilot `null` liefert. */
export function spieleKampf(a: Kampfaufgabe, pilot: Pilot): Kampfzustand {
  return fuehreKampf(a, (sicht) => {
    const k = pilot(sicht);
    return k === null ? null : { kommando: k };
  });
}

function ergebnisAus(a: Kampfaufgabe, eigen: Seite, gegner: Seite): Kampfergebnis {
  const art = kampfartVon(a);
  switch (art) {
    case 'baender': {
      const pe = eigen.punkte + KAMPF_PUNKTE.jeEigenesBand * eigen.baender;
      const pg = gegner.punkte + KAMPF_PUNKTE.jeEigenesBand * gegner.baender;
      const sieger = eigen.baender !== gegner.baender ? (eigen.baender > gegner.baender ? 'eigen' : 'gegner')
        : pe !== pg ? (pe > pg ? 'eigen' : 'gegner') : 'keiner';
      return {
        sieger,
        wertung: { eigen: pe + (sieger === 'eigen' ? KAMPF_PUNKTE.sieg : 0), gegner: pg + (sieger === 'gegner' ? KAMPF_PUNKTE.sieg : 0) },
      };
    }
    case 'ko': {
      const anteilE = eigen.lp / Math.max(1, a.eigen.werte.lp);
      const anteilG = gegner.lp / Math.max(1, a.gegner.werte.lp);
      const pe = Math.round((1 - anteilG) * KAMPF_KO.wertung.schadenAnteil + anteilE * KAMPF_KO.wertung.restLpAnteil);
      const pg = Math.round((1 - anteilE) * KAMPF_KO.wertung.schadenAnteil + anteilG * KAMPF_KO.wertung.restLpAnteil);
      let sieger: 'eigen' | 'gegner' | 'keiner';
      if (eigen.lp > 0 && gegner.lp <= 0) sieger = 'eigen';
      else if (gegner.lp > 0 && eigen.lp <= 0) sieger = 'gegner';
      else if (Math.abs(anteilE - anteilG) > 1e-9) sieger = anteilE > anteilG ? 'eigen' : 'gegner';
      else if (pe !== pg) sieger = pe > pg ? 'eigen' : 'gegner';
      else if (eigen.punkte !== gegner.punkte) sieger = eigen.punkte > gegner.punkte ? 'eigen' : 'gegner';
      else sieger = 'keiner';
      return {
        sieger,
        wertung: { eigen: pe + (sieger === 'eigen' ? KAMPF_PUNKTE.sieg : 0), gegner: pg + (sieger === 'gegner' ? KAMPF_PUNKTE.sieg : 0) },
      };
    }
    default: return art satisfies never;
  }
}

/** Gemeinsame K.-o.-Tie-Break-Regel: `sieger`, sonst höhere Wertung, sonst höherer Setzplatz. */
export function koSiegerAus(
  sieger: Kampfergebnis['sieger'], wertung: { readonly eigen: number; readonly gegner: number }, eigenHoeherGesetzt: boolean,
): 'eigen' | 'gegner' {
  if (sieger !== 'keiner') return sieger;
  if (wertung.eigen !== wertung.gegner) return wertung.eigen > wertung.gegner ? 'eigen' : 'gegner';
  return eigenHoeherGesetzt ? 'eigen' : 'gegner';
}

/**
 * Sieger eines K.-o.-Kampfs (ADR 0034, ADR 0036): `ergebnis.sieger` (Rest-LP bzw. Rest-LP-Anteil / Bänder, dann Wertung),
 * bei völligem Gleichstand entscheidet der höhere Setzplatz.
 */
export function koSieger(z: Kampfzustand, eigenHoeherGesetzt: boolean): 'eigen' | 'gegner' {
  const e = z.ergebnis!;
  return koSiegerAus(e.sieger, e.wertung, eigenHoeherGesetzt);
}

/** Höchste Wertung eines Kampfs: Sieg, jeder Gang überlegen gewonnen, kein Band verloren. */
export const KAMPF_HOECHSTWERTUNG = KAMPF_PUNKTE.sieg + KAMPF.baender * (punkteFuer(3) + KAMPF_PUNKTE.jeEigenesBand);

/** Prüft eine Liste von Zügen (Form, Ruhiges Auge und im Zweispieler-Kampf auch das Gegner-Kommando); Grund oder `null`. */
export function pruefeZuege(a: Kampfaufgabe, zuege: unknown): string | null {
  if (!Array.isArray(zuege)) return 'Die Kommandos fehlen.';
  const maxGaenge = maxGaengeVon(a);
  if (zuege.length > maxGaenge) return `Ein Kampf hat höchstens ${maxGaenge} Gänge.`;
  let augen = 0;
  for (const z of zuege) {
    if (typeof z !== 'object' || z === null || !('kommando' in z) || !(KOMMANDOS as readonly unknown[]).includes(z.kommando)) {
      return 'Unbekanntes Kommando.';
    }
    if ('auge' in z && z.auge !== undefined) {
      if (a.zweispieler) return 'Im Zweispieler-Kampf gibt es kein Ruhiges Auge.';
      if (z.auge !== true) return 'Unbekanntes Kommando.';
      augen++;
    }
    if ('gegnerKommando' in z && z.gegnerKommando !== undefined) {
      if (!a.zweispieler || !(KOMMANDOS as readonly unknown[]).includes(z.gegnerKommando)) return 'Unbekanntes Kommando.';
    } else if (a.zweispieler) {
      return 'Kommando des Gegners fehlt.';
    }
  }
  if (augen > a.eigen.auge) return a.eigen.auge === 0 ? 'Das Ruhige Auge beherrscht dieser Drache nicht.' : 'Das Ruhige Auge gibt es nur einmal je Kampf.';
  return null;
}

/**
 * Spielt die Kommandos des Spielers nach (deterministisch) und liefert den Stand danach mit der Ansage des nächsten
 * Gangs – die Abfrage, mit der die App den Kampf Gang für Gang zeigt. Wirft bei ungültigen Zügen und bei Kommandos
 * nach dem Ende des Kampfs.
 */
export function kampfVerlauf(a: Kampfaufgabe, zuege: readonly KampfZug[]): Kampfzustand {
  const grund = pruefeZuege(a, zuege);
  if (grund) throw new Spielfehler('ungueltigeWertung', grund);
  const z = fuehreKampf(a, (sicht) => {
    const zug = zuege[sicht.gang];
    if (!zug) return null;
    if (zug.auge) sicht.blick();
    return { kommando: zug.kommando, gegner: zug.gegnerKommando };
  });
  if (z.vorbei && zuege.length > z.gaenge.length) throw new Spielfehler('ungueltigeWertung', 'Der Kampf war schon vorbei.');
  return z;
}

/** Eine Finte gilt als durchschaut, wenn der Spieler nicht auf sie hereinfiel, den Gang also nicht verlor. */
const FINTE_DURCHSCHAUT = {
  gewonnen: true, standgehalten: true, abgewartet: true, verloren: false,
} as const satisfies Record<Gangausgang, boolean>;

/** Bilanz eines Kampfs aus Sicht des Spielers (Ergebnisanzeige). */
export interface KampfBilanz {
  readonly gaenge: number;
  /** Gänge je Ausgang. */
  readonly ausgang: Readonly<Record<Gangausgang, number>>;
  /** Finten des Gegners und wie viele davon durchschaut wurden (`FINTE_DURCHSCHAUT`). */
  readonly finten: number;
  readonly fintenDurchschaut: number;
}

/** Zählt die Gänge eines Kampfs: je Ausgang, Finten und durchschaute Finten. */
export function kampfBilanz(z: Pick<Kampfzustand, 'gaenge'>): KampfBilanz {
  const ausgang: Record<Gangausgang, number> = { gewonnen: 0, verloren: 0, standgehalten: 0, abgewartet: 0 };
  let finten = 0, fintenDurchschaut = 0;
  for (const g of z.gaenge) {
    ausgang[g.ausgang]++;
    if (!g.finte) continue;
    finten++;
    if (FINTE_DURCHSCHAUT[g.ausgang]) fintenDurchschaut++;
  }
  return { gaenge: z.gaenge.length, ausgang, finten, fintenDurchschaut };
}

/**
 * Was das Ruhige Auge im nächsten Gang zeigt: die wahre Absicht als sichere Ansage. Wirft, wenn der Kampf vorbei ist
 * oder kein Auge mehr übrig ist. Der Zug danach trägt `auge: true`.
 */
export function blickMitAuge(a: Kampfaufgabe, zuege: readonly KampfZug[]): Ansage {
  if (a.zweispieler) throw new Spielfehler('keinAuge', 'Im Zweispieler-Kampf gibt es kein Ruhiges Auge.');
  let gesehen: Ansage | null = null;
  const vorher = kampfVerlauf(a, zuege);
  if (vorher.vorbei) throw new Spielfehler('kampfVorbei', 'Der Kampf ist vorbei.');
  if (vorher.augeUebrig <= 0) throw new Spielfehler('keinAuge', 'Das Ruhige Auge ist schon eingesetzt.');
  spieleKampf(a, (sicht) => {
    const zug = zuege[sicht.gang];
    if (zug) {
      if (zug.auge) sicht.blick();
      return zug.kommando;
    }
    gesehen = sicht.blick();
    return null;
  });
  return gesehen!;
}

/** Ergänzt fehlende Gänge mit einem Piloten (z. B. dem Assistenzmodus) und liefert den fertigen Kampf. */
export function kampfZuEnde(a: Kampfaufgabe, zuege: readonly KampfZug[], pilot: Pilot): Kampfzustand {
  const grund = pruefeZuege(a, zuege);
  if (grund) throw new Spielfehler('ungueltigeWertung', grund);
  const z = fuehreKampf(a, (sicht) => {
    const zug = zuege[sicht.gang];
    if (zug) {
      if (zug.auge) sicht.blick();
      return { kommando: zug.kommando, gegner: zug.gegnerKommando };
    }
    const k = pilot(sicht);
    return k === null ? null : { kommando: k };
  });
  if (zuege.length > z.gaenge.length) throw new Spielfehler('ungueltigeWertung', 'Der Kampf war schon vorbei.');
  return z;
}

// ---------------------------------------------------------------- Piloten

/** Bewertet ein Kommando gegen eine angenommene Absicht (im Bänderkampf nach Bändern, im K.-o.-Kampf nach LP-Schaden). */
function gangwert(s: Pilotsicht, mein: Kommando, sein: Kommando): number {
  const r = loeseGang(s.aufgabe, s.eigen, s.gegner, mein, sein);
  const art = kampfartVon(s.aufgabe);
  switch (art) {
    case 'baender': {
      const rest = Math.max(0, KAMPF.gaenge - s.gang - 1);
      // Wer vorn liegt, verliert ungern ein Band; im letzten Gang kostet Kraft nichts mehr.
      const vorn = s.eigen.baender > s.gegner.baender ? 1.5 : 1;
      const kraft = rest > 0 ? 0.12 * s.aufgabe.eigen.kosten[mein] : 0;
      switch (r.ausgang) {
        case 'gewonnen': return 1 + 0.1 * r.deutlichkeit - kraft;
        case 'verloren': return -vorn * (1 + 0.1 * r.deutlichkeit) - kraft;
        case 'standgehalten': return -kraft;
        case 'abgewartet': return 0.05 - kraft;
        default: return r.ausgang satisfies never;
      }
    }
    case 'ko': {
      const eigenMax = Math.max(1, s.aufgabe.eigen.werte.lp);
      const gegnerMax = Math.max(1, s.aufgabe.gegner.werte.lp);
      const gegnerKo = s.gegner.lp - r.schaden.gegner <= 0;
      const eigenKo = s.eigen.lp - r.schaden.eigen <= 0;
      const rest = Math.max(0, KAMPF_KO.maxGaenge - s.gang - 1);
      const kraft = rest > 0 && !gegnerKo ? 0.04 * s.aufgabe.eigen.kosten[mein] : 0;
      const bilanz = r.schaden.gegner / gegnerMax - r.schaden.eigen / eigenMax;
      if (gegnerKo && !eigenKo) return 2 + bilanz;
      if (eigenKo && !gegnerKo) return -2 + bilanz - kraft;
      if (r.ausgang === 'abgewartet') return 0.02 - kraft;
      return bilanz - kraft;
    }
    default: return art satisfies never;
  }
}

/**
 * Wie wahrscheinlich jede Absicht hinter einer Ansage steckt (Bayes mit der Neigung des Gegners und den Wahrscheinlich-
 * keiten der Zeichen aus `ANSAGE`). So liest der bestmögliche Pilot die Ansage.
 */
export function absichtNachAnsage(a: Kampfaufgabe, ansage: Ansage): Readonly<Record<Kommando, number>> {
  const gezeigt = kommandoVon(ansage.grob);
  const roh = {} as Record<Kommando, number>;
  if (ansage.sicher) {
    for (const k of KOMMANDOS) roh[k] = k === gezeigt ? 1 : 0;
    return roh;
  }
  // Neutraler Mittelwert statt der versteckten Gegner-Zufallszahlen (wie ein sehr guter Mensch ohne Blick in den Code).
  const pF = (ANSAGE.finte[0] + ANSAGE.finte[1]) / 2;
  const verrat = Math.max(0.05, ANSAGE.verrat.grund + 50 * ANSAGE.verrat.jeGelassenheit);
  for (const k of KOMMANDOS) {
    const prior = 1 / KOMMANDOS.length;
    let l: number;
    if (k === gezeigt) {
      const fein = ansage.fein === null ? 1 - ANSAGE.ehrlichFein - ANSAGE.fehlalarm
        : ansage.fein === KOMMANDO[k].fein ? ANSAGE.ehrlichFein : ANSAGE.fehlalarm / 3;
      l = (1 - pF) * fein;
    } else {
      const kk = koeder(k);
      if (!kk.includes(gezeigt)) {
        l = 0;
      } else {
        const fein = ansage.fein === null ? 1 - verrat - ANSAGE.tarnung
          : ansage.fein === KOMMANDO[k].fein ? verrat : ansage.fein === KOMMANDO[gezeigt].fein ? ANSAGE.tarnung : 0;
        l = (pF / kk.length) * Math.max(0, fein);
      }
    }
    roh[k] = prior * l;
  }
  const gesamt = KOMMANDOS.reduce((s, k) => s + roh[k], 0);
  for (const k of KOMMANDOS) roh[k] = gesamt > 0 ? roh[k] / gesamt : (k === gezeigt ? 1 : 0);
  return roh;
}

function bestesKommando(s: Pilotsicht, ansage: Ansage): Kommando {
  const glaube = absichtNachAnsage(s.aufgabe, ansage);
  let bestes: Kommando = KOMMANDOS[0];
  let wert = -Infinity;
  for (const mein of KOMMANDOS) {
    let w = 0;
    for (const sein of KOMMANDOS) if (glaube[sein] > 0) w += glaube[sein] * gangwert(s, mein, sein);
    if (w > wert + 1e-9) {
      wert = w;
      bestes = mein;
    }
  }
  return bestes;
}

/** Bestmöglicher Pilot: liest Ansage und feine Zeichen, teilt Kraft ein, setzt das Ruhige Auge bei der ersten unklaren Ansage ein. */
function idealerZug(s: Pilotsicht): Kommando {
  let ansage = s.ansage;
  if (s.augeUebrig > 0 && !ansage.sicher && ansage.fein === null) ansage = s.blick() ?? ansage;
  return bestesKommando(s, ansage);
}

/** Sauberer Pilot: antwortet nach Lehrbuch auf das grobe Zeichen, ohne auf feine Zeichen oder Kraft zu achten. */
function sauberZug(s: Pilotsicht): Kommando {
  return KOMMANDO[kommandoVon(s.ansage.grob)].lehrbuch;
}

/**
 * Aufmerksamer Spieler (Testmaß, nicht für die Wertung): nutzt nur, was die App zeigt. Er glaubt dem feinen Zeichen
 * mehr als dem groben, antwortet nach Lehrbuch, setzt das Ruhige Auge bei der ersten Ansage ohne feines Zeichen ein und
 * teilt die Kraft einfach ein: Reicht sie für die Antwort nicht, deckt er sich (Abwehr) und erholt sich.
 */
export function aufmerksamerZug(s: Pilotsicht): Kommando {
  let ansage = s.ansage;
  if (s.augeUebrig > 0 && !ansage.sicher && ansage.fein === null) ansage = s.blick() ?? ansage;
  const erwartet = ansage.sicher || ansage.fein === null ? kommandoVon(ansage.grob) : kommandoVonFein(ansage.fein);
  const antwort = KOMMANDO[erwartet].lehrbuch;
  return fehltKraft(s.aufgabe.eigen, s.eigen, antwort) ? 'abwehr' : antwort;
}

export type Pilotart = 'zufall' | 'sauber' | 'ideal';

/** Führungsgüte der Bezugspiloten. */
const PILOT_P = { zufall: 0, sauber: P_SAUBER, ideal: 1 } as const satisfies Readonly<Record<Pilotart, number>>;

/**
 * Ein simulierter Pilot: `zufall` (Führungsgüte 0), `sauber` (P_SAUBER), `ideal` (1) oder eine Führungsgüte p
 * dazwischen: Je Gang spielt er mit der passenden Wahrscheinlichkeit wie der bessere der beiden benachbarten
 * Bezugspiloten. `seed` legt diese Würfe fest (unabhängig vom Kampf).
 */
export function erzeugePilot(art: Pilotart | number, seed: number): Pilot {
  const zufall: Zufall = erzeugeZufall((seed ^ 0x70696c6f) >>> 0);
  return (s) => {
    const u = zufall.zahl();
    const v = zufall.zahl();
    const p = typeof art === 'number' ? Math.min(1, Math.max(0, art)) : PILOT_P[art];
    if (p >= P_SAUBER) return u < (p - P_SAUBER) / (1 - P_SAUBER) ? idealerZug(s) : sauberZug(s);
    return u < p / P_SAUBER ? sauberZug(s) : KOMMANDOS[Math.floor(v * KOMMANDOS.length)]!;
  };
}

/** Kampf mit einem simulierten Piloten auf der Seite des Spielers. */
export function simuliereKampf(a: Kampfaufgabe, pilot: Pilot): Kampfzustand {
  return spieleKampf(a, pilot);
}

/** Bezugswertungen eines Drachen in einem Kampf (wie `Bezugspunkte`): Zufall, sauber und bestmöglich. */
export interface Kampfbezug {
  readonly null: number;
  readonly sauber: number;
  readonly ideal: number;
}

export function kampfbezug(a: Kampfaufgabe): Kampfbezug {
  const wert = (art: Pilotart) => simuliereKampf(a, erzeugePilot(art, a.seed)).ergebnis!.wertung.eigen;
  const sauber = wert('sauber');
  return { null: Math.min(sauber, wert('zufall')), sauber, ideal: Math.max(sauber, wert('ideal')) };
}
