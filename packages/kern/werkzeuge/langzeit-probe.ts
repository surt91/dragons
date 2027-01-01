/**
 * Langzeit-Probe (ADR 0011–0014): simuliert eine Partie über viele Spieljahre mit einem Spieler, der die Systeme des
 * Langzeit-Slice nutzt wie ein aufmerksamer Mensch (siehe `spieler.ts`), und misst je Spieljahr Halte, Minispiele,
 * Wettbewerbe nach Liga, Ruf, Wirtschaft, Zucht, Zuchtfortschritt, Bindung, Techniken und Lebensereignisse. Am Ende
 * stehen die Balancing-Ziele mit „erreicht“ bzw. „nicht erreicht“.
 *
 * Aufruf (Node 26 führt TypeScript direkt aus):
 *   node packages/kern/werkzeuge/langzeit-probe.ts [--seeds 12] [--jahre 15] [--haltung bindung|zucht] [--p 0.55]
 *     [--seed-start 1] [--alle] [--parallel 12] [--json datei.json] [--knapp] [--art lindwurm] [--gruendung …] [--faktoren …]
 *     [--grad ausgewogen|sandbox]
 *     [--ohne-coach] [--ohne-trainingsplatz] [--ohne-expeditionen] [--reise-antwort zeit|wagnis]
 *
 * - `--alle`: beide Haltungen mit p = 0,3 / 0,55 / 0,85 (sechs Profile), parallel in Kindprozessen, dazu eine
 *   Vergleichstabelle der Ziele.
 * - `--json`: Rohdaten (je Lauf und Jahr) in eine Datei.
 * - `--alles-selbst`: Der Spieler führt jeden Start selbst (ADR 0068), statt nur einen im Feld und einen Kampf je Festtag.
 * - `--knapp`: nur Ziele und Vergleich, ohne die Jahrestabellen.
 * - `--ohne-trainingsplatz`: Der Spieler baut keine Anlagen und gibt keine Lehraufträge (Vergleich vor und nach ADR 0022).
 * - `--ohne-expeditionen`: Der Spieler lässt Werkbank und Expeditionen (Vergleich: kippt die Abwesenheit die Wettbewerbe?).
 * - `--reise-antwort`: Der Spieler beantwortet jede Frage von unterwegs so (ADR 0071); ohne Angabe lässt er sie offen.
 * - `--gruendung werkstatt:<grad>:<profil>[:<budget>]` bzw. `markt:<grad>`: Start über die Gründung (`gruenderpaare.ts`).
 * - `--faktoren startgeld=0.75,…`: Stellwerte eines Grads nur für diesen Lauf (Vorlage zu den Schwierigkeitsgraden).
 * - `--grad sandbox`: klassischer Start mit diesem Schwierigkeitsgrad (Stellwerte aus `SCHWIERIGKEITEN`); ohne Angabe ohne
 *   Wahl (Normal). Zusammen mit `--gruendung` gilt deren Grad.
 * - `--art`: Gestüt dieser Art (Gründerpaar und Start-Ei der Art, siehe `Spielerprofil.zielart`), z. B. „Lindwurm-Gestüt“.
 * - intern: `--roh` druckt die Rohdaten eines Profils als JSON (für `--alle`).
 *
 * Angaben: Median über die Seeds, in Klammern die Spanne; Quoten über alle Seeds gepoolt.
 *
 * „Schau-Potenzial“ ist eine Messgröße der Probe, die der Spieler nicht sieht: der Schau-Basiswert bei voller Pflege
 * und Ausbildung (Glanz- und Symmetrie-Potenzial, Präsentation 1), ohne Erfahrung, Alter und Tagesform – mit der
 * Standardtreue des ausgewachsenen Aussehens in der Artklasse. Es misst, was die Zucht erreicht hat.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import {
  type Disziplin, DISZIPLINEN, DISZIPLIN_NAMEN, type Drache, type Liga, type SpielArt, FARBSCHLAG, KOSTEN, VERMITTLUNG, ZUCHTBUCH, type Spielstand, type Veranstaltung, istSpielArt, LIGA_REIHENFOLGE, bindungsstufe, eigeneDrachen,
  festtagInWoche, gegnerfeld, generation, hauptart, kalender, lebensphase, phaenotypVon, schauwert, stallDrachen, standardtreue,
  startaussicht, pruefeStart, aussehenVon, basiswert, EXPEDITION_IDS, REISE_ANTWORT_IDS, stellwerte, SCHWIERIGKEITEN, STELLGROESSEN,
  KAMPFLIGA, eigeneZeile, ligatabelle, wertetAlsLiga, istMeistersieg,
} from '../src/index.ts';
import { type Haltung, type Handlung, type Spielerprofil, spiele } from './spieler.ts';
import { gruendungAusText, paarText } from './gruenderpaare.ts';

declare const process: { readonly argv: readonly string[]; readonly execPath: string; exitCode?: number };
declare const console: { log(...werte: unknown[]): void; error(...werte: unknown[]): void };

function zahl(name: string, standard: number): number {
  const i = process.argv.indexOf(`--${name}`);
  const w = i >= 0 ? Number(process.argv[i + 1]) : standard;
  return Number.isFinite(w) ? w : standard;
}
function text(name: string, standard: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? (process.argv[i + 1] ?? standard) : standard;
}

const SEEDS = zahl('seeds', 12);
const SEED_START = zahl('seed-start', 1);
const JAHRE = zahl('jahre', 15);
const P = zahl('p', 0.55);
const HALTUNG = text('haltung', 'bindung') as Haltung;
const ALLE = process.argv.includes('--alle');
const OHNE_COACH = process.argv.includes('--ohne-coach');
const OHNE_PLATZ = process.argv.includes('--ohne-trainingsplatz');
const OHNE_EXPEDITIONEN = process.argv.includes('--ohne-expeditionen');
/** Antwort auf jede Frage von unterwegs (ADR 0071); leer = keine. */
const REISE_ANTWORT = REISE_ANTWORT_IDS.find((x) => x === text('reise-antwort', ''));
/** Ohne Kampf: kein Start im Kampf, und die Ausgabe zeigt ihn nicht (Vergleich mit dem Stand vor dem Kampf, byte-gleich). */
const OHNE_KAMPF = process.argv.includes('--ohne-kampf');
/** Jeden Start selbst führen (ADR 0068) statt nur einen im Feld und einen Kampf je Festtag. */
const ALLES_SELBST = process.argv.includes('--alles-selbst');
/** Schalter, die jedes Profil bekommt (auch in den Kindprozessen von `--alle`). */
const schalter = {
  ...(OHNE_COACH ? { ohneCoach: true } : {}), ...(OHNE_PLATZ ? { ohneTrainingsplatz: true } : {}), ...(OHNE_EXPEDITIONEN ? { ohneExpeditionen: true } : {}),
  ...(REISE_ANTWORT ? { reiseAntwort: REISE_ANTWORT } : {}), ...(OHNE_KAMPF ? { ohneKampf: true } : {}), ...(ALLES_SELBST ? { allesSelbst: true } : {}),
};
/** Disziplinen der Ausgabe. */
const PROBE_DISZIPLINEN: readonly Disziplin[] = OHNE_KAMPF ? DISZIPLINEN.filter((d) => d !== 'kampf') : DISZIPLINEN;
const ART = text('art', '');
/** `--gruendung werkstatt:<grad>:<profil>` bzw. `markt:<grad>`: Start über die Gründung statt klassisch (`gruenderpaare.ts`). */
const GRUENDUNG = text('gruendung', '');
/**
 * `--faktoren startgeld=0.75,gegnerNiveau=1.05`: Faktoren der Stellwerte nur für diesen Lauf (Vorlage zu den
 * Schwierigkeitsgraden, ADR 0031). Sie gelten für jeden Grad – die Tabelle des Spiels bleibt, wie sie ist.
 */
const FAKTOREN = text('faktoren', '');
if (FAKTOREN) {
  for (const zeile of Object.values(SCHWIERIGKEITEN) as Record<string, number>[]) {
    for (const teil of FAKTOREN.split(',')) {
      const [name, wert] = teil.split('=');
      if (!name || !(STELLGROESSEN as readonly string[]).includes(name) || !Number.isFinite(Number(wert))) throw new Error(`--faktoren: ${teil}`);
      zeile[name] = Number(wert);
    }
  }
}
/** `--grad`: klassischer Start mit gewähltem Grad (ohne Angabe wie ein Spiel ohne Wahl). */
const GRAD = text('grad', '');
if (GRAD && !(GRAD in SCHWIERIGKEITEN)) throw new Error(`--grad: ${GRAD}`);
const gruendungProfil = GRUENDUNG ? { gruendung: (seed: number) => gruendungAusText(GRUENDUNG, seed) }
  : GRAD ? { gruendung: () => ({ schwierigkeit: GRAD as keyof typeof SCHWIERIGKEITEN }) } : {};
const ZIELART: SpielArt | undefined = istSpielArt(ART) ? ART : undefined;
const artProfil = { ...(ZIELART ? { zielart: ZIELART } : {}), ...gruendungProfil };
const ROH = process.argv.includes('--roh');
const KNAPP = process.argv.includes('--knapp');
const JSON_AUS = text('json', '');
const PARALLEL = zahl('parallel', 12);
const W = 24;

// ---------------------------------------------------------------- Messgrößen

interface LigaWerte { starts: number; siege: number; podest: number }
const ligaLeer = (): Record<Liga, LigaWerte> => ({
  dorf: { starts: 0, siege: 0, podest: 0 }, regional: { starts: 0, siege: 0, podest: 0 }, koeniglich: { starts: 0, siege: 0, podest: 0 },
});

/** Messwerte eines Spieljahres. */
interface Jahr {
  jahr: number;
  /** Klicks auf „Weiter“ (= Halte), nach Anlass; Halte ohne Handlung des Spielers. */
  weiter: number; halteNachArt: Record<string, number>; ohneHandlung: number; nurPlanOderTraining: number;
  minispiele: number; starts: number; ligen: Record<Liga, LigaWerte>; schau: LigaWerte; rennen: LigaWerte; zielschiessen: LigaWerte; kampf: LigaWerte;
  /** Kampf: Blessuren und Festtage, an denen ein Stammstarter geschont wurde. */
  blessuren: number; geschont: number;
  /** Starts je Disziplin und Liga. */
  disziplinLigen: Record<Disziplin, Record<Liga, LigaWerte>>;
  /** Preisgeld und Ruf aus Starts je Disziplin. */
  disziplinPreisgeld: Record<Disziplin, number>; disziplinRuf: Record<Disziplin, number>;
  /** Festtage ohne eigenen Start; davon ohne sinnvolle Möglichkeit (alle chancenlos oder niemand startfähig). */
  festtageOhneStart: number; festtageOhneMoeglichkeit: number; festtage: number;
  ruf: number;
  /** Ruf je Quelle: Starts, Ehrung, Halterbriefe, Vermittlung, Verkauf, Farbschlag, Gönner. */
  rufQuellen: Record<string, number>;
  /** Kontostand am Jahresende und der niedrigste an einem Halt. */
  geld: number; geldMin: number; preisgeld: number; ehrung: number; startgebuehren: number;
  /** Kampfliga (ADR 0033): Ehrung aus der Kampftabelle, Startgebühren der Kämpfe, Ausgänge, Punkte und bester Tabellenplatz am Jahresende. */
  ehrungKampf: number; gebuehrKampf: number; liga: { unentschieden: number; niederlagen: number; punkte: number; platz: number | null; ligapokal: number }; laufend: number; personal: number;
  futter: number; verbandsgebuehr: number; deckgebuehren: number; eiErloes: number; vermittlungErloes: number; verkaufErloes: number;
  investiert: number; goenner: number; notunterbringung: number;
  eierGelegt: number; gelege: number; rueckdeckungen: number; deckrueden: number; gebruetet: number; anHalter: number;
  schlupfZuHause: number; taubZuHause: number; schlupfbriefe: number; taubBeimHalter: number; aufgezogen: number;
  behalten: number; vermittelt: number; vermitteltErwachsen: number; verkauft: number; zugekauft: number; eingetragen: number;
  drachenZuHause: number; imStall: number; boxen: number; imZuchtbuch: number; hoechsteGeneration: number;
  besteTreueStall: number; besteSchauB: number; potStallMedian: number; potStallMax: number;
  bindungMittel: number; stufen: Record<string, number>; techniken: number; tage: Record<string, number>;
  ruhestand: number; abschiede: number; abschiedeHalter: number; coaches: number; geraete: number; stallStufe: number;
  farbschlaege: number;
  /** Abenteuer: Gold aus Ausflügen (Funde, Futter), Ausgaben für Ausrüstung, Proben (gelungen), gehobene Schätze. */
  ausflugGold: number; ausruestung: number; proben: number; probenGelungen: number; schaetze: number;
  /** Leiter: Schau-Basiswert des Dritten im NPC-Feld je Liga (Funkendrachen-Artklasse und offene Klasse, Median). */
  npcDritter: Record<Liga, number>;
  /** Meisterschaften: eigene Meistersiege je Disziplin, Preisgeld aus Meisterschaftsstarts, eigener Setzplatz und Platz im Kampfturnier. */
  meistersiege: Record<Disziplin, number>; meisterPreisgeld: number; turnier: { setzplatz: number; platz: number } | null;
}

const jahrLeer = (jahr: number): Jahr => ({
  jahr, weiter: 0, halteNachArt: {}, ohneHandlung: 0, nurPlanOderTraining: 0, minispiele: 0, starts: 0, ligen: ligaLeer(),
  disziplinLigen: { schau: ligaLeer(), rennen: ligaLeer(), zielschiessen: ligaLeer(), kampf: ligaLeer() },
  meistersiege: { schau: 0, rennen: 0, zielschiessen: 0, kampf: 0 }, meisterPreisgeld: 0, turnier: null,
  disziplinPreisgeld: { schau: 0, rennen: 0, zielschiessen: 0, kampf: 0 }, disziplinRuf: { schau: 0, rennen: 0, zielschiessen: 0, kampf: 0 },
  schau: { starts: 0, siege: 0, podest: 0 }, rennen: { starts: 0, siege: 0, podest: 0 }, zielschiessen: { starts: 0, siege: 0, podest: 0 },
  kampf: { starts: 0, siege: 0, podest: 0 }, blessuren: 0, geschont: 0, festtageOhneStart: 0, festtageOhneMoeglichkeit: 0,
  festtage: 0, ruf: 0, rufQuellen: {}, geld: 0, geldMin: Infinity, preisgeld: 0, ehrung: 0, ehrungKampf: 0, gebuehrKampf: 0,
  liga: { unentschieden: 0, niederlagen: 0, punkte: 0, platz: null, ligapokal: 0 }, startgebuehren: 0, laufend: 0, personal: 0, futter: 0, verbandsgebuehr: 0,
  deckgebuehren: 0, eiErloes: 0, vermittlungErloes: 0, verkaufErloes: 0, investiert: 0, goenner: 0, notunterbringung: 0, eierGelegt: 0,
  gelege: 0, rueckdeckungen: 0, deckrueden: 0, gebruetet: 0, anHalter: 0, schlupfZuHause: 0, taubZuHause: 0, schlupfbriefe: 0,
  taubBeimHalter: 0, aufgezogen: 0, behalten: 0, vermittelt: 0, vermitteltErwachsen: 0, verkauft: 0, zugekauft: 0, eingetragen: 0,
  drachenZuHause: 0, imStall: 0, boxen: 0, imZuchtbuch: 0, hoechsteGeneration: 0, besteTreueStall: 0, besteSchauB: 0, potStallMedian: 0,
  potStallMax: 0, bindungMittel: 0, stufen: {}, techniken: 0, tage: {}, ruhestand: 0, abschiede: 0, abschiedeHalter: 0, coaches: 0,
  geraete: 0, stallStufe: 0, farbschlaege: 0, ausflugGold: 0, ausruestung: 0, proben: 0, probenGelungen: 0, schaetze: 0, npcDritter: { dorf: 0, regional: 0, koeniglich: 0 },
});

/** Ein geschlüpfter Drache der eigenen Linie (zu Hause oder beim Halter) für den Zuchtfortschritt. */
interface Nachkomme {
  id: string; generation: number; schlupfjahr: number; pot: number; treue: number; mutterPot: number | null; vaterPot: number | null;
  zuHause: boolean; behalten: boolean;
}

interface Lauf {
  seed: number; profil: Spielerprofil; jahre: Jahr[]; nachkommen: Nachkomme[]; gruenderPot: number[];
  /** Wochen (absolut) erster Ereignisse, `null` = nie. */
  erstes: {
    podest: number | null; sieg: number | null; regionalStart: number | null; regionalPodest: number | null; regionalSieg: number | null;
    koeniglichStart: number | null; koeniglichPodest: number | null; koeniglichSieg: number | null; ruf25: number | null; ruf60: number | null;
    ruf100: number | null; farbschlag: number | null; abschied: number | null; ruhestand: number | null; steinstall: number | null;
    fachwerk: number | null; coach: number | null; anlage: number | null; meisteranlage: number | null; lehrauftrag: number | null;
  };
  /** Bindung: Wochen bis „Verbunden“ bzw. „Seelenband“ – Gründer ab Spielbeginn, zu Hause Geschlüpfte ab Schlupf. */
  bindung: { gruenderVerbunden: number[]; gruenderSeelenband: number[]; zuchtVerbunden: number[]; zuchtSeelenband: number[] };
  /** Höchster Kontostand am Jahresende ab Jahr 3 und ob es dann noch Sinnvolles zu kaufen gab. */
  horten: { jahre: number; ohneZiel: number };
  /** Wochen (absolut), in denen ein Schatz gehoben wurde. */
  schaetze: number[];
  /** Werkbank und Expeditionen (Teil 3): Bauwoche, Aufbrüche, Versuche, gelungene, gefertigte Rezepte, Eisblume, Ausgaben. */
  teil3: {
    werkbank: number | null; aufbrueche: number; versuche: number; gelungen: number; rezepte: number; eisblume: boolean;
    letzteExpedition: number | null; werkbankGold: number; expeditionGold: number;
  };
}

/** Schau-Potenzial (Messgröße der Probe): Schau-Basiswert bei voller Pflege und Ausbildung, ohne Erfahrung und Alter. */
const potCache = new Map<string, { pot: number; treue: number }>();
function schauPotenzial(d: Drache): { pot: number; treue: number } {
  const c = potCache.get(`${d.id}:${d.musterSeed}`);
  if (c) return c;
  const ph = phaenotypVon(d);
  const art = hauptart(d.artanteile) ?? 'funkendrache';
  const treue = standardtreue(ph.aussehen, istSpielArt(art) ? art : 'offen');
  const p = ph.potenzial;
  const pot = schauwert({ standardtreue: treue, glanz: p.glanz, symmetrie: p.symmetrie, seltenheit: p.seltenheit, gelassenheit: p.gelassenheit }, 1);
  const r = { pot: Math.round(pot * 10) / 10, treue };
  potCache.set(`${d.id}:${d.musterSeed}`, r);
  return r;
}

const median = (xs: readonly number[]): number => {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const mittel = (xs: readonly number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

/** Dritter im NPC-Feld (Schau, erwartetes Ergebnis) je Liga an einem Festtag mit Funkendrachen-Artklasse oder offener Klasse. */
function npcDritter(s: Spielstand, v: Veranstaltung): number {
  const feld = gegnerfeld(s.zufall.seed, v, stellwerte(s)).map((g) => g.erwartet).sort((a, b) => b - a);
  return feld[2] ?? 0;
}

// ---------------------------------------------------------------- Ein Lauf

function lauf(seed: number, profil: Spielerprofil): Lauf {
  const jahre: Jahr[] = [];
  let j = jahrLeer(1);
  const erstes: Lauf['erstes'] = {
    podest: null, sieg: null, regionalStart: null, regionalPodest: null, regionalSieg: null, koeniglichStart: null, koeniglichPodest: null,
    koeniglichSieg: null, ruf25: null, ruf60: null, ruf100: null, farbschlag: null, abschied: null, ruhestand: null, steinstall: null,
    fachwerk: null, coach: null, anlage: null, meisteranlage: null, lehrauftrag: null,
  };
  const npc: Record<Liga, number[]> = { dorf: [], regional: [], koeniglich: [] };
  const horten = { jahre: 0, ohneZiel: 0 };
  const vermittelteKinder = new Set<string>();

  const schaetze: number[] = [];
  let werkbankWoche: number | null = null;
  let aufbrueche = 0;
  let werkbankGold = 0;
  let expeditionGold = 0;
  const quelle = (q: string, x: number) => (j.rufQuellen[q] = (j.rufQuellen[q] ?? 0) + x);
  const zaehleHandlungen = (hs: readonly Handlung[]) => {
    for (const h of hs) {
      if (h.art === 'ausbau' && h.text?.startsWith('werkbank')) werkbankWoche ??= h.woche;
      if (h.art === 'werkbank') werkbankGold += -(h.gold ?? 0);
      if (h.art === 'expedition') { aufbrueche++; expeditionGold += -(h.gold ?? 0); }
      if (h.art === 'tag' && h.tag) j.tage[h.tag] = (j.tage[h.tag] ?? 0) + 1;
      if (h.art === 'tag' && h.tag === 'ausflug') j.ausflugGold += h.gold ?? 0;
      if (h.art === 'ausruestung') j.ausruestung += -(h.gold ?? 0);
      if (h.art === 'schonung') j.geschont++;
      if (h.start?.blessur) j.blessuren++;
      if (h.probe) { j.proben++; if (h.probe.gelungen) j.probenGelungen++; }
      if (h.schatz) { j.schaetze++; schaetze.push(h.woche); }
      if (h.start) {
        const st = h.start;
        j.starts++;
        if (st.selbst) j.minispiele++;
        const l = j.ligen[st.liga];
        const dz = j[st.disziplin];
        // Ein Ligakampf hat keinen Platz: Er zählt als Start, ein Sieg als Sieg, aufs Podest kommt er nicht.
        const sieg = st.platz === 1 || st.ausgang === 'sieg';
        const podest = st.platz !== undefined && st.platz <= 3;
        for (const x of [l, dz, j.disziplinLigen[st.disziplin][st.liga]]) {
          x.starts++;
          if (sieg) x.siege++;
          if (podest) x.podest++;
        }
        if (st.ausgang) {
          j.liga.punkte += KAMPFLIGA.punkte[st.ausgang];
          if (st.ausgang === 'unentschieden') j.liga.unentschieden++;
          if (st.ausgang === 'niederlage') j.liga.niederlagen++;
        }
        if (st.disziplin === 'kampf') j.gebuehrKampf += st.gebuehr;
        j.preisgeld += st.preisgeld;
        j.disziplinPreisgeld[st.disziplin] += st.preisgeld;
        j.disziplinRuf[st.disziplin] += st.ruf;
        quelle('Starts', st.ruf);
        j.startgebuehren += st.gebuehr;
        if (podest) erstes.podest ??= h.woche;
        if (st.platz === 1) erstes.sieg ??= h.woche;
        if (st.liga === 'regional') {
          erstes.regionalStart ??= h.woche;
          if (podest) erstes.regionalPodest ??= h.woche;
          if (st.platz === 1) erstes.regionalSieg ??= h.woche;
        }
        if (st.liga === 'koeniglich') {
          erstes.koeniglichStart ??= h.woche;
          if (podest) erstes.koeniglichPodest ??= h.woche;
          if (st.platz === 1) erstes.koeniglichSieg ??= h.woche;
        }
      }
      if (h.art === 'verpaarung') {
        j.deckgebuehren += -(h.gold ?? 0);
        if ((h.eier ?? 0) > 0) {
          j.gelege++;
          j.eierGelegt += h.eier ?? 0;
          if (h.partner === 'rueckdeckung') j.rueckdeckungen++;
          if (h.partner === 'deckrued') j.deckrueden++;
        }
      }
      if (h.art === 'brut') j.gebruetet++;
      if (h.art === 'eiAbgabe') { j.anHalter++; j.eiErloes += h.gold ?? 0; }
      if (h.art === 'kinderstube') {
        if (h.entscheidung === 'behalten') j.behalten++;
        if (h.entscheidung === 'vermittelt') { j.vermittelt++; j.vermittlungErloes += h.gold ?? 0; if (h.drachenId) vermittelteKinder.add(h.drachenId); }
      }
      if (h.art === 'vermittlung' || (h.art === 'kinderstube' && h.entscheidung === 'vermittelt')) quelle('Vermittlung', VERMITTLUNG.ruf);
      if (h.art === 'farbschlag') quelle('Farbschlag', FARBSCHLAG.ruf);
      if (h.art === 'vermittlung') { j.vermittelt++; j.vermitteltErwachsen++; j.vermittlungErloes += h.gold ?? 0; }
      if (h.art === 'verkauf') { j.verkauft++; j.verkaufErloes += h.gold ?? 0; }
      if (h.art === 'zuchtbuch') j.eingetragen++;
      if (h.art === 'kauf' || h.art === 'ausbau' || h.art === 'personal' || h.art === 'drachenkauf' || h.art === 'farbschlag' || h.art === 'zuchtbuch') j.investiert += -(h.gold ?? 0);
      if (h.art === 'drachenkauf') j.zugekauft++;
      if (h.art === 'ruhestand') { j.ruhestand++; erstes.ruhestand ??= h.woche; }
      if (h.art === 'ausbau' && h.text === 'stall Stufe 2') erstes.fachwerk ??= h.woche;
      if (h.art === 'ausbau' && h.text === 'stall Stufe 3') erstes.steinstall ??= h.woche;
      if (h.art === 'ausbau' && h.text === 'Fachwerkstall') erstes.fachwerk ??= h.woche;
      if (h.art === 'ausbau' && h.text === 'Steinstall') erstes.steinstall ??= h.woche;
      if (h.art === 'personal' && (h.gold ?? 0) < 0) erstes.coach ??= h.woche;
      if (h.art === 'ausbau' && /^(praesentationsring|flugparcours|schiessstand) Stufe 1$/.test(h.text ?? '')) erstes.anlage ??= h.woche;
      if (h.art === 'ausbau' && /^(praesentationsring|flugparcours|schiessstand) Stufe 2$/.test(h.text ?? '')) erstes.meisteranlage ??= h.woche;
      if (h.art === 'personal' && h.text?.endsWith(' lehrt')) erstes.lehrauftrag ??= h.woche;
      if (h.art === 'farbschlag') erstes.farbschlag ??= h.woche;
    }
  };

  /** Festtag am Halt: Gab es eine sinnvolle Startmöglichkeit (mindestens „Außenseiter“ in einer offenen Veranstaltung)? */
  const pruefeFesttag = (s: Spielstand, hs: readonly Handlung[]) => {
    const f = festtagInWoche(s.woche);
    if (!f) return;
    const moeglich = stallDrachen(s).some((d) => f.veranstaltungen.some((v) => pruefeStart(s, v.id, d.id) === null
      && startaussicht(s, v.id, d.id).einschaetzung !== 'chancenlos'));
    if (!moeglich) j.festtageOhneMoeglichkeit++;
    if (!hs.some((h) => h.start)) j.festtageOhneStart++;
    for (const v of f.veranstaltungen) {
      if (v.disziplin === 'schau') npc[v.liga].push(npcDritter(s, v));
    }
  };

  let festtagGezaehlt = -1;
  const ende = spiele(seed, profil, {
    jahre: JAHRE,
    schritt: (x) => {
      const s0 = x.amHalt;
      j.weiter++;
      for (const h of x.halte) j.halteNachArt[h.art] = (j.halteNachArt[h.art] ?? 0) + 1;
      if (x.handlungen.length === 0) j.ohneHandlung++;
      else if (x.handlungen.every((h) => h.art === 'plan' || h.art === 'training')) j.nurPlanOderTraining++;
      zaehleHandlungen(x.handlungen);
      if (festtagInWoche(s0.woche) && festtagGezaehlt !== s0.woche) {
        festtagGezaehlt = s0.woche;
        pruefeFesttag(s0, x.handlungen);
      }
      // Wochenberichte des „Weiter“: Wochen, Festtage ohne Halt, Schlüpfe, Kosten.
      for (const b of x.weiter.bericht.wochenberichte) {
        const f = festtagInWoche(b.woche);
        if (f) j.festtage++;
        if (f && festtagGezaehlt !== b.woche) {
          // Ein Festtag, an dem „Weiter“ nicht hielt: kein Drache konnte starten.
          festtagGezaehlt = b.woche;
          j.festtageOhneStart++;
          j.festtageOhneMoeglichkeit++;
        }
        j.laufend += b.finanzen.ausgaben;
        j.personal += b.finanzen.personal;
        j.futter += b.finanzen.futter;
        j.verbandsgebuehr += b.finanzen.verbandsgebuehr;
        j.notunterbringung += b.finanzen.notunterbringung;
        for (const e of b.ereignisse) {
          if (e.art === 'schlupf') j.schlupfZuHause++;
          if (e.art === 'taubesEi' && e.text.startsWith('Bei ')) j.taubBeimHalter++;
          else if (e.art === 'taubesEi') j.taubZuHause++;
          if (e.art === 'schlupfbrief') j.schlupfbriefe++;
          if (e.art === 'eiAbgegeben') {
            j.anHalter++;
            const m = /\((\d+) Gold\)/.exec(e.text);
            if (m) j.eiErloes += Number(m[1]);
          }
          if (e.art === 'kinderstube' && /ist erwachsen/.test(e.text)) j.aufgezogen++;
          if (e.art === 'insolvenz') { j.goenner++; quelle('Gönner', -KOSTEN.goennerRufverlust); }
          if (e.art === 'zuchtbuch') quelle('Halterbriefe', ZUCHTBUCH.erfolgRuf);
          if (e.art === 'abschied') {
            const d = e.drachenId ? x.weiter.stand.drachen[e.drachenId] : undefined;
            if (d?.beiHalter) j.abschiedeHalter++;
            else { j.abschiede++; erstes.abschied ??= b.woche; }
          }
        }
      }
      const s = x.weiter.stand;
      j.ehrung = s.wettbewerb.ehrungen.filter((e) => e.jahr === j.jahr).reduce((a, e) => a + e.preisgeld, 0);
      const meisterErgebnisse = s.wettbewerb.ergebnisse.filter((e) => e.meisterschaft && kalender(e.woche).jahr === j.jahr);
      j.meistersiege = { schau: 0, rennen: 0, zielschiessen: 0, kampf: 0 };
      for (const e of meisterErgebnisse) if (istMeistersieg(e)) j.meistersiege[e.disziplin]++;
      j.meisterPreisgeld = meisterErgebnisse.reduce((a, e) => a + e.preisgeld, 0);
      const turnierE = meisterErgebnisse.find((e) => e.turnier && e.platz !== undefined);
      const eigenerTeilnehmer = turnierE?.turnier?.teilnehmer.find((t) => t.eigen);
      j.turnier = turnierE && eigenerTeilnehmer ? { setzplatz: eigenerTeilnehmer.setzplatz, platz: turnierE.platz! } : null;
      if (!OHNE_KAMPF) {
        const kampfEhrungen = s.wettbewerb.ehrungen.filter((e) => e.jahr === j.jahr && wertetAlsLiga(e.disziplin));
        j.ehrungKampf = kampfEhrungen.reduce((a, e) => a + e.preisgeld, 0);
        j.liga.ligapokal = kampfEhrungen.filter((e) => e.rang === 1).length;
        // Bester eigener Tabellenplatz am Jahresende (in einer Liga mit eigenen Kämpfen).
        if (kalender(s.woche).jahr === j.jahr && kalender(s.woche).wocheImJahr >= 23) {
          const plaetze = LIGA_REIHENFOLGE.map((l) => eigeneZeile(ligatabelle(s, l, j.jahr))).filter((z) => z.kaempfe > 0).map((z) => z.rang);
          j.liga.platz = plaetze.length > 0 ? Math.min(...plaetze) : null;
        }
      }
      j.rufQuellen.Ehrung = s.wettbewerb.ehrungen.filter((e) => e.jahr === j.jahr).reduce((a, e) => a + e.ruf, 0);
      j.geldMin = Math.min(j.geldMin, s.gestuet.geld, x.nachZug.gestuet.geld);
      const ruf = s.gestuet.ruf;
      if (ruf >= 25) erstes.ruf25 ??= s.woche;
      if (ruf >= 60) erstes.ruf60 ??= s.woche;
      if (ruf >= 100) erstes.ruf100 ??= s.woche;
      // Jahresende: Bestand messen.
      if (s.woche >= j.jahr * W) {
        abschliessen(s);
        jahre.push(j);
        j = jahrLeer(j.jahr + 1);
      }
    },
  });

  function abschliessen(s: Spielstand): void {
    const eigene = eigeneDrachen(s);
    const stall = stallDrachen(s);
    const merk = new Map<string, number>();
    j.ruf = s.gestuet.ruf;
    j.geld = Math.round(s.gestuet.geld);
    j.drachenZuHause = eigene.length;
    j.imStall = stall.length;
    j.boxen = stall.filter((d) => !d.kinderstube && lebensphase(d, s.woche) !== 'schluepfling').length;
    j.imZuchtbuch = s.zucht.zuchtbuch.length;
    j.hoechsteGeneration = Math.max(0, ...Object.values(s.drachen).filter((d) => d.herkunft === 'zucht' && ['stall', 'ruhestand', 'halter'].includes(d.status))
      .map((d) => generation(s, d.id, merk)));
    j.besteTreueStall = Math.max(0, ...stall.map((d) => standardtreue(aussehenVon(d, s.woche), hauptart(d.artanteile) ?? 'offen')));
    const probe: Veranstaltung = {
      id: 'probe', woche: s.woche, name: 'Probe', disziplin: 'schau', modus: 'feld', liga: 'dorf', startgebuehr: 0, preisgeld: [],
      rufMindestens: 0, festtag: 'probe', meisterschaft: false,
    };
    j.besteSchauB = Math.max(0, ...stall.filter((d) => ['adult', 'alt'].includes(lebensphase(d, s.woche))).map((d) => basiswert(d, probe, s.woche).basiswert));
    const pots = stall.map((d) => schauPotenzial(d).pot);
    j.potStallMedian = median(pots);
    j.potStallMax = Math.max(0, ...pots);
    j.bindungMittel = Math.round(mittel(eigene.map((d) => d.bindung)));
    for (const d of eigene) j.stufen[bindungsstufe(d.bindung)] = (j.stufen[bindungsstufe(d.bindung)] ?? 0) + 1;
    j.techniken = eigene.reduce((a, d) => a + Object.values(d.techniken ?? {}).filter((t) => t >= 3).length, 0);
    j.coaches = s.personal.filter((p) => p.rolle === 'coach' && p.id !== 'stallbursche').length;
    j.geraete = s.geraete.length;
    j.stallStufe = s.gebaeude.stall;
    j.farbschlaege = s.zucht.farbschlaege.length;
    for (const l of LIGA_REIHENFOLGE) j.npcDritter[l] = median(npc[l]);
    for (const l of LIGA_REIHENFOLGE) npc[l] = [];
    if (j.jahr >= 3) {
      horten.jahre++;
      // Horten: viel Geld, obwohl der Spieler noch etwas Sinnvolles kaufen könnte (Geräte, Ausbau).
      const offen = (['messstand', 'pigmentprisma', 'knochenleuchte', 'musterlinse', 'skelettspiegel', 'erbfolgeAbakus', 'blutprobenkasten'] as const)
        .some((g) => !s.geraete.includes(g)) || s.gebaeude.stall < 3 || s.gebaeude.bruthaus < 3 || s.gebaeude.kontor < 3 || s.gebaeude.labor < 3;
      if (s.gestuet.geld > 3000 && offen) horten.ohneZiel++;
    }
  }

  // Zuchtfortschritt: alle geschlüpften Tiere der eigenen Linie (auch beim Halter, verkauft oder verabschiedet).
  const merk = new Map<string, number>();
  const nachkommen: Nachkomme[] = Object.values(ende.drachen).filter((d) => d.herkunft === 'zucht').map((d) => {
    const m = d.mutter ? ende.drachen[d.mutter] : undefined;
    const v = d.vater ? ende.drachen[d.vater] : undefined;
    const p = schauPotenzial(d);
    return {
      id: d.id, generation: generation(ende, d.id, merk), schlupfjahr: kalender(Math.max(0, d.geschluepft)).jahr, pot: p.pot, treue: p.treue,
      mutterPot: m ? schauPotenzial(m).pot : null, vaterPot: v ? schauPotenzial(v).pot : null,
      zuHause: d.beiHalter?.weg !== 'ei', behalten: d.beiHalter === undefined && d.status !== 'verkauft',
    };
  });
  const gruender = Object.values(ende.drachen).filter((d) => d.herkunft === 'start');
  const bindung: Lauf['bindung'] = { gruenderVerbunden: [], gruenderSeelenband: [], zuchtVerbunden: [], zuchtSeelenband: [] };
  for (const d of Object.values(ende.drachen)) {
    const momente = d.bindungsmomente ?? [];
    const v = momente.find((x) => x.stufe === 'verbunden');
    const sb = momente.find((x) => x.stufe === 'seelenband');
    if (d.herkunft === 'start') {
      if (v) bindung.gruenderVerbunden.push(v.woche);
      if (sb) bindung.gruenderSeelenband.push(sb.woche);
    } else if (d.herkunft === 'zucht' && d.beiHalter?.weg !== 'ei' && !vermittelteKinder.has(d.id)) {
      if (v) bindung.zuchtVerbunden.push(v.woche - d.geschluepft);
      if (sb) bindung.zuchtSeelenband.push(sb.woche - d.geschluepft);
    }
  }
  const ex = ende.expeditionen.erlebt;
  const teil3: Lauf['teil3'] = {
    werkbank: werkbankWoche, aufbrueche, versuche: Object.values(ex).reduce((a, e) => a + e.versuche, 0),
    gelungen: Object.values(ex).filter((e) => e.gelungen !== undefined).length,
    rezepte: Object.keys(ende.werkbank.gefertigt).length, eisblume: ende.trophaeenzimmer.fundstuecke.some((f) => f.id === 'gletscherkristall'),
    letzteExpedition: Object.values(ex).reduce<number | null>((a, e) => (e.gelungen !== undefined ? Math.max(a ?? 0, e.gelungen) : a), null),
    werkbankGold: werkbankGold, expeditionGold,
  };
  return { seed, profil, jahre, nachkommen, gruenderPot: gruender.map((d) => schauPotenzial(d).pot), erstes, bindung, horten, schaetze, teil3 };
}

// ---------------------------------------------------------------- Auswertung

const komma = (x: number, stellen = 1): string => (Number.isFinite(x) ? (Math.round(x * 10 ** stellen) / 10 ** stellen).toString().replace('.', ',') : '–');
const prozent = (teil: number, ganz: number): string => (ganz > 0 ? `${Math.round((100 * teil) / ganz)} %` : '–');
const jahrVon = (woche: number | null): number | null => (woche === null ? null : Math.floor(woche / W) + 1);

/** Median [Min–Max] der Jahre eines ersten Ereignisses; „nie“ zählt als fehlend (mit Anzahl). */
function ereignisJahr(laeufe: readonly Lauf[], f: (l: Lauf) => number | null): string {
  const jahre = laeufe.map((l) => jahrVon(f(l))).filter((x): x is number => x !== null);
  if (jahre.length === 0) return 'nie';
  const z = `${komma(median(jahre))} [${Math.min(...jahre)}–${Math.max(...jahre)}]`;
  return jahre.length < laeufe.length ? `${z}, ${jahre.length}/${laeufe.length}` : z;
}
function ereignisWoche(laeufe: readonly Lauf[], f: (l: Lauf) => number | null): string {
  const w = laeufe.map(f).filter((x): x is number => x !== null).map((x) => x + 1);
  if (w.length === 0) return 'nie';
  const z = `${komma(median(w))} [${Math.min(...w)}–${Math.max(...w)}]`;
  return w.length < laeufe.length ? `${z}, ${w.length}/${laeufe.length}` : z;
}

/** Wert je Jahr: Median über die Seeds. */
function jeJahr(laeufe: readonly Lauf[], jahr: number, f: (j: Jahr) => number): number {
  return median(laeufe.map((l) => l.jahre[jahr - 1]).filter((x): x is Jahr => x !== undefined).map(f));
}
/** Summe über alle Seeds und eine Auswahl von Jahren (für Quoten). */
function summe(laeufe: readonly Lauf[], jahre: readonly number[], f: (j: Jahr) => number): number {
  return laeufe.reduce((a, l) => a + jahre.reduce((b, jj) => b + (l.jahre[jj - 1] ? f(l.jahre[jj - 1]!) : 0), 0), 0);
}
const bereich = (von: number, bis: number) => Array.from({ length: Math.max(0, Math.min(JAHRE, bis) - von + 1) }, (_, i) => von + i);

interface Zusammenfassung {
  profil: string;
  ziele: { ziel: string; wert: string; erreicht: boolean | null }[];
  kennzahlen: Record<string, string>;
}

function fortschritt(laeufe: readonly Lauf[]) {
  const alle = laeufe.flatMap((l) => l.nachkommen);
  const gruender = laeufe.flatMap((l) => l.gruenderPot);
  const proGeneration = new Map<number, number[]>();
  for (const n of alle) proGeneration.set(n.generation, [...(proGeneration.get(n.generation) ?? []), n.pot]);
  // Generationsschritt: je Lauf das beste Tier jeder Generation gegen das beste der vorigen (Gründer = Generation 0).
  const schritteBest: number[] = [];
  const schritteMittel: number[] = [];
  for (const l of laeufe) {
    const g = new Map<number, number[]>([[0, l.gruenderPot]]);
    for (const n of l.nachkommen) g.set(n.generation, [...(g.get(n.generation) ?? []), n.pot]);
    for (let k = 1; g.has(k) && g.has(k - 1); k++) {
      schritteBest.push(Math.max(...g.get(k)!) - Math.max(...g.get(k - 1)!));
      schritteMittel.push(mittel(g.get(k)!) - mittel(g.get(k - 1)!));
    }
  }
  // Zu Hause behaltene Tiere gegen das Mittel ihrer Eltern (gezielter Schritt).
  const gezielt = alle.filter((n) => n.behalten && n.mutterPot !== null && n.vaterPot !== null).map((n) => n.pot - (n.mutterPot! + n.vaterPot!) / 2);
  const gezieltBesser = alle.filter((n) => n.behalten && n.mutterPot !== null && n.vaterPot !== null).map((n) => n.pot - Math.max(n.mutterPot!, n.vaterPot!));
  const kohorte = (von: number, bis: number) => alle.filter((n) => n.schlupfjahr >= von && n.schlupfjahr <= bis);
  return { gruender, proGeneration, schritteBest, schritteMittel, gezielt, gezieltBesser, kohorte };
}

function auswerten(laeufe: readonly Lauf[], titel: string): Zusammenfassung {
  const n = laeufe.length;
  const alleJahre = bereich(1, JAHRE);
  const f = fortschritt(laeufe);
  const ausgabe: string[] = [];
  const zeile = (...x: unknown[]) => ausgabe.push(x.join(''));

  if (!KNAPP) {
    zeile(`\n## ${titel} (${n} Seeds, ${JAHRE} Jahre)\n`);
    zeile('| Jahr | Weiter | ohne Handlung | Minispiele | Starts | Siege/Podest Dorf | Regional | Königlich | Ruf | Geld | Preisgeld + Ehrung | laufend | investiert | Gönner | Eier | gebrütet | Schlupfbriefe | Schlüpfe zu Hause | behalten / vermittelt | zu Hause | Zuchtbuch | Gen. | beste Treue | Pot. Stall max | Bindung Ø | Techniken |');
    zeile('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const jj of alleJahre) {
      const m = (g: (x: Jahr) => number, st = 0) => komma(jeJahr(laeufe, jj, g), st);
      const quote = (liga: Liga) => {
        const st = summe(laeufe, [jj], (x) => x.ligen[liga].starts);
        return st === 0 ? '–' : `${prozent(summe(laeufe, [jj], (x) => x.ligen[liga].siege), st)} / ${prozent(summe(laeufe, [jj], (x) => x.ligen[liga].podest), st)} (${komma(st / n)})`;
      };
      zeile(`| ${jj} | ${m((x) => x.weiter)} | ${m((x) => x.ohneHandlung)} | ${m((x) => x.minispiele)} | ${m((x) => x.starts)} | ${quote('dorf')} | ${quote('regional')} | ${quote('koeniglich')} `
        + `| ${m((x) => x.ruf)} | ${m((x) => x.geld)} | ${m((x) => x.preisgeld + x.ehrung)} | ${m((x) => x.laufend)} | ${m((x) => x.investiert)} | ${komma(summe(laeufe, [jj], (x) => x.goenner) / n, 2)} `
        + `| ${m((x) => x.eierGelegt)} | ${m((x) => x.gebruetet)} | ${m((x) => x.schlupfbriefe)} | ${m((x) => x.schlupfZuHause)} | ${m((x) => x.behalten)} / ${m((x) => x.vermittelt)} `
        + `| ${m((x) => x.drachenZuHause)} | ${m((x) => x.imZuchtbuch)} | ${m((x) => x.hoechsteGeneration)} | ${m((x) => x.besteTreueStall)} | ${m((x) => x.potStallMax, 1)} `
        + `| ${m((x) => x.bindungMittel)} | ${m((x) => x.techniken)} |`);
    }
    zeile('\nHalte je Spieljahr nach Anlass (Median; ein Halt kann mehrere Anlässe haben):\n');
    const arten = [...new Set(laeufe.flatMap((l) => l.jahre.flatMap((x) => Object.keys(x.halteNachArt))))].sort();
    zeile(`| Anlass | ${['1', '2', '3–5', '6–10', `11–${JAHRE}`].join(' | ')} |`);
    zeile('|---|---|---|---|---|---|');
    const gruppen = [[1], [2], bereich(3, 5), bereich(6, 10), bereich(11, JAHRE)];
    const gruppenWert = (g: number[], fn: (x: Jahr) => number) => (g.length === 0 ? '–' : komma(summe(laeufe, g, fn) / n / g.length));
    for (const a of arten) zeile(`| ${a} | ${gruppen.map((g) => gruppenWert(g, (x) => x.halteNachArt[a] ?? 0)).join(' | ')} |`);
    for (const t of ['technik', 'ausflug']) zeile(`| besonderer Tag: ${t} | ${gruppen.map((g) => gruppenWert(g, (x) => x.tage[t] ?? 0)).join(' | ')} |`);
    zeile(`| Festtage ohne Start / ohne sinnvolle Möglichkeit (von 8) | ${gruppen.map((g) => `${gruppenWert(g, (x) => x.festtageOhneStart)} / ${gruppenWert(g, (x) => x.festtageOhneMoeglichkeit)}`).join(' | ')} |`);
    zeile(`| Halte nur mit Plan/Training | ${gruppen.map((g) => gruppenWert(g, (x) => x.nurPlanOderTraining)).join(' | ')} |`);

    zeile('\nWirtschaft je Spieljahr (Median, Gold):\n');
    zeile('| Jahr | Preisgeld | Ehrung | Eier | Vermittlung | Verkauf | Startgebühren | Deckgebühren | Futter | Personal | Verband | investiert | Coach | Geräte | Stall |');
    zeile('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const jj of [1, 2, 3, 5, 8, 10, 12, JAHRE].filter((x, i, a) => x <= JAHRE && a.indexOf(x) === i)) {
      const m = (g: (x: Jahr) => number) => komma(jeJahr(laeufe, jj, g), 0);
      zeile(`| ${jj} | ${m((x) => x.preisgeld)} | ${m((x) => x.ehrung)} | ${m((x) => x.eiErloes)} | ${m((x) => x.vermittlungErloes)} | ${m((x) => x.verkaufErloes)} | ${m((x) => x.startgebuehren)} `
        + `| ${m((x) => x.deckgebuehren)} | ${m((x) => x.futter)} | ${m((x) => x.personal)} | ${m((x) => x.verbandsgebuehr)} | ${m((x) => x.investiert)} | ${m((x) => x.coaches)} | ${m((x) => x.geraete)} | ${m((x) => x.stallStufe)} |`);
    }

    zeile('\nRuf je Quelle (Mittel je Jahr über die Seeds):\n');
    const quellen = [...new Set(laeufe.flatMap((l) => l.jahre.flatMap((x) => Object.keys(x.rufQuellen))))].sort();
    zeile(`| Jahre | ${quellen.join(' | ')} |`);
    zeile(`|---|${quellen.map(() => '---').join('|')}|`);
    for (const g of [[1], [2], bereich(3, 5), bereich(6, 10), bereich(11, JAHRE)].filter((x) => x.length > 0)) {
      zeile(`| ${g.length === 1 ? g[0] : `${g[0]}–${g[g.length - 1]}`} | ${quellen.map((q) => komma(summe(laeufe, g, (x) => x.rufQuellen[q] ?? 0) / n / g.length)).join(' | ')} |`);
    }
    zeile('\nZuchtfortschritt (Schau-Potenzial; alle Nachkommen der eigenen Linie, auch bei Haltern):\n');
    zeile('| Gruppe | n | Schau-Potenzial Median | Mittel | bestes | Standardtreue Median |');
    zeile('|---|---|---|---|---|---|');
    zeile(`| Gründer | ${f.gruender.length} | ${komma(median(f.gruender))} | ${komma(mittel(f.gruender))} | ${komma(Math.max(...f.gruender))} | – |`);
    for (const [g, pots] of [...f.proGeneration.entries()].sort((a, b) => a[0] - b[0])) {
      const treue = laeufe.flatMap((l) => l.nachkommen.filter((x) => x.generation === g).map((x) => x.treue));
      zeile(`| Generation ${g} | ${pots.length} | ${komma(median(pots))} | ${komma(mittel(pots))} | ${komma(Math.max(...pots))} | ${komma(median(treue), 0)} |`);
    }
    for (const [von, bis] of [[1, 3], [4, 6], [7, 9], [10, 12], [13, JAHRE]] as const) {
      if (von > JAHRE) continue;
      const k = f.kohorte(von, bis);
      if (k.length === 0) continue;
      zeile(`| geschlüpft Jahr ${von}–${bis} | ${k.length} | ${komma(median(k.map((x) => x.pot)))} | ${komma(mittel(k.map((x) => x.pot)))} | ${komma(Math.max(...k.map((x) => x.pot)))} | ${komma(median(k.map((x) => x.treue)), 0)} |`);
    }
    zeile(`\nGenerationsschritt (je Lauf): bestes Tier gegen das beste der vorigen Generation ${komma(median(f.schritteBest))} [${komma(Math.min(...f.schritteBest))} … ${komma(Math.max(...f.schritteBest))}], `
      + `Mittel gegen Mittel ${komma(median(f.schritteMittel))}; behaltene Tiere gegen das Elternmittel ${komma(median(f.gezielt))}, gegen den besseren Elternteil ${komma(median(f.gezieltBesser))} (n = ${f.gezielt.length}).`);
    const leiter = LIGA_REIHENFOLGE.map((l) => `${l} ${komma(median(laeufe.flatMap((x) => x.jahre.map((y) => y.npcDritter[l]))))}`).join(', ');
    zeile(`Leiter (Schau-Basiswert des Dritten im NPC-Feld, Funkendrachen-Artklasse und offene Klasse): ${leiter}. `
      + `Bester eigener Schau-Basiswert (Artklasse, Jahresende) Jahr 1 / 3 / 5 / 8 / 12 / ${JAHRE}: `
      + [1, 3, 5, 8, 12, JAHRE].filter((x) => x <= JAHRE).map((x) => komma(jeJahr(laeufe, x, (y) => y.besteSchauB))).join(' / ') + '.');
    console.log(ausgabe.join('\n'));
  }

  // Ziele
  const dorf12 = { st: summe(laeufe, [1, 2], (x) => x.ligen.dorf.starts), sg: summe(laeufe, [1, 2], (x) => x.ligen.dorf.siege) };
  const ersteJahr = (fn: (l: Lauf) => number | null) => laeufe.map((l) => jahrVon(fn(l)));
  const imBereich = (werte: (number | null)[], von: number, bis: number) => {
    const da = werte.filter((x): x is number => x !== null);
    return da.length === werte.length && median(da) >= von && median(da) <= bis;
  };
  const schrittGezielt = mittel(f.gezielt);
  const ruf25 = ersteJahr((l) => l.erstes.ruf25);
  const ruf60 = ersteJahr((l) => l.erstes.ruf60);
  const ruf100 = ersteJahr((l) => l.erstes.ruf100);
  const regionalPodest = ersteJahr((l) => l.erstes.regionalPodest);
  const koenigPodest = ersteJahr((l) => l.erstes.koeniglichPodest);
  const goennerJahr1 = laeufe.filter((l) => (l.jahre[0]?.goenner ?? 0) > 0).length;
  const goennerAlle = laeufe.reduce((a, l) => a + l.jahre.reduce((b, x) => b + x.goenner, 0), 0);
  const hortenJahre = laeufe.reduce((a, l) => a + l.horten.ohneZiel, 0);
  const hortenGesamt = laeufe.reduce((a, l) => a + l.horten.jahre, 0);
  const pleite = laeufe.filter((l) => l.jahre.filter((x) => x.goenner > 0).length >= 3).length;
  const vb = laeufe.flatMap((l) => l.bindung.gruenderVerbunden);
  const sbGruender = laeufe.map((l) => Math.min(...l.bindung.gruenderSeelenband)).filter(Number.isFinite);
  const zuchtSb = laeufe.flatMap((l) => l.bindung.zuchtSeelenband);
  const podest8 = laeufe.filter((l) => l.erstes.podest !== null && l.erstes.podest < 8).length;
  const sieg = laeufe.map((l) => l.erstes.sieg).filter((x): x is number => x !== null);
  const festOhne1 = summe(laeufe, [1], (x) => x.festtageOhneMoeglichkeit) / n;
  const schluepfe1 = laeufe.map((l) => (l.jahre[0]?.schlupfZuHause ?? 0) + (l.jahre[0]?.schlupfbriefe ?? 0));
  const coachLauf = laeufe.filter((l) => l.erstes.coach !== null);
  const coachEntlassen = 0;
  void coachEntlassen;
  const z: Zusammenfassung['ziele'] = [
    {
      ziel: '1 gezielter Generationsschritt +3 bis +5 Schau-Potenzial (behaltene Tiere gegen Elternmittel; in Klammern Generation gegen Generation)',
      wert: `${komma(schrittGezielt)} (${komma(median(f.schritteMittel))})`, erreicht: schrittGezielt >= 3 && schrittGezielt <= 5.5,
    },
    { ziel: '1 erstes Regional-Podest Jahr 3–5', wert: ereignisJahr(laeufe, (l) => l.erstes.regionalPodest), erreicht: imBereich(regionalPodest, 3, 5) },
    { ziel: '1 erstes Königlich-Podest Jahr 8–12', wert: ereignisJahr(laeufe, (l) => l.erstes.koeniglichPodest), erreicht: imBereich(koenigPodest, 8, 12) },
    { ziel: '1 Dorf-Siegquote Jahre 1–2: 30–40 %', wert: prozent(dorf12.sg, dorf12.st), erreicht: dorf12.st > 0 && dorf12.sg / dorf12.st >= 0.28 && dorf12.sg / dorf12.st <= 0.42 },
    { ziel: '2 Ruf 25 im Jahr 2–3', wert: ereignisJahr(laeufe, (l) => l.erstes.ruf25), erreicht: imBereich(ruf25, 2, 3) },
    { ziel: '2 Ruf 60 im Jahr 6–8', wert: ereignisJahr(laeufe, (l) => l.erstes.ruf60), erreicht: imBereich(ruf60, 6, 8) },
    { ziel: '2 Ruf 100 nicht vor Jahr 12', wert: ereignisJahr(laeufe, (l) => l.erstes.ruf100), erreicht: ruf100.every((x) => x === null || x >= 12) },
    { ziel: '3 Jahr 1 ohne Gönner (Läufe mit Gönner)', wert: `${goennerJahr1}/${n}`, erreicht: null },
    { ziel: '3 keine Dauerpleite (Läufe mit ≥ 3 Gönner-Jahren)', wert: `${pleite}/${n}, Gönner-Wochen gesamt ${goennerAlle}`, erreicht: pleite === 0 },
    { ziel: '3 kein Horten (Jahre > 3000 G mit offenem Kaufziel)', wert: `${hortenJahre}/${hortenGesamt}`, erreicht: hortenJahre <= 0.1 * hortenGesamt },
    { ziel: '4 Gründer „Verbunden“ nach ~1 Jahr (Woche)', wert: vb.length ? `${komma(median(vb) + 1, 0)} [${Math.min(...vb) + 1}–${Math.max(...vb) + 1}]` : 'nie', erreicht: vb.length > 0 && median(vb) >= 12 && median(vb) <= 36 },
    { ziel: '4 erstes Seelenband eines Gründers nach 1,5–2 Jahren (Woche)', wert: sbGruender.length ? `${komma(median(sbGruender) + 1, 0)} [${Math.min(...sbGruender) + 1}–${Math.max(...sbGruender) + 1}], ${sbGruender.length}/${n}` : 'nie', erreicht: sbGruender.length >= n / 2 && median(sbGruender) >= 30 && median(sbGruender) <= 54 },
    { ziel: '5 Podest bis Woche 8 (Läufe)', wert: `${podest8}/${n}`, erreicht: podest8 === n },
    { ziel: '5 erster Sieg im Mittel bis Woche ~14', wert: sieg.length ? `${komma(mittel(sieg) + 1, 0)} (Median ${komma(median(sieg) + 1, 0)}), ${sieg.length}/${n}` : 'nie', erreicht: sieg.length === n && mittel(sieg) + 1 <= 15 },
    { ziel: '5 Festtage ohne sinnvolle Startmöglichkeit im Jahr 1', wert: komma(festOhne1), erreicht: festOhne1 < 0.5 },
    { ziel: '5 mindestens zwei Schlüpfe bzw. Schlupfbriefe im Jahr 1', wert: `${komma(median(schluepfe1))} [${Math.min(...schluepfe1)}–${Math.max(...schluepfe1)}]`, erreicht: schluepfe1.every((x) => x >= 2) },
  ];
  const kennzahlen: Record<string, string> = {
    [`Weiter je Jahr (1 / 2 / 3–${JAHRE})`]: `${komma(jeJahr(laeufe, 1, (x) => x.weiter))} / ${komma(jeJahr(laeufe, 2, (x) => x.weiter))} / ${komma(summe(laeufe, bereich(3, JAHRE), (x) => x.weiter) / n / Math.max(1, JAHRE - 2))}`,
    'Halte ohne Handlung (Anteil)': prozent(summe(laeufe, alleJahre, (x) => x.ohneHandlung), summe(laeufe, alleJahre, (x) => x.weiter)),
    'Minispiele je Jahr': komma(summe(laeufe, alleJahre, (x) => x.minispiele) / n / JAHRE),
    'Starts je Jahr': komma(summe(laeufe, alleJahre, (x) => x.starts) / n / JAHRE),
    [`Siegquote Jahre 1–2 / 3–5 / 6–10 / 11–${JAHRE}`]: [[1, 2], bereich(3, 5), bereich(6, 10), bereich(11, JAHRE)].map((g) => prozent(summe(laeufe, g, (x) => x.ligen.dorf.siege + x.ligen.regional.siege + x.ligen.koeniglich.siege), summe(laeufe, g, (x) => x.starts))).join(' / '),
    'Schlüpfe zu Hause + Schlupfbriefe je Jahr': komma(summe(laeufe, alleJahre, (x) => x.schlupfZuHause + x.schlupfbriefe) / n / JAHRE),
    'davon zu Hause': komma(summe(laeufe, alleJahre, (x) => x.schlupfZuHause) / n / JAHRE),
    [`höchste Generation Jahr 5 / 10 / ${JAHRE}`]: [5, 10, JAHRE].map((x) => komma(jeJahr(laeufe, x, (y) => y.hoechsteGeneration))).join(' / '),
    [`Schau-Potenzial Gründer → Kohorte Jahr 7–9 → 13–${JAHRE}`]: `${komma(median(f.gruender))} → ${komma(median(f.kohorte(7, 9).map((x) => x.pot)))} → ${komma(median(f.kohorte(13, JAHRE).map((x) => x.pot)))}`,
    [`Pot. bestes Tier im Stall Jahr 1 / 5 / 10 / ${JAHRE}`]: [1, 5, 10, JAHRE].map((x) => komma(jeJahr(laeufe, x, (y) => y.potStallMax))).join(' / '),
    [`beste Standardtreue im Stall Jahr 1 / 5 / 10 / ${JAHRE}`]: [1, 5, 10, JAHRE].map((x) => komma(jeJahr(laeufe, x, (y) => y.besteTreueStall), 0)).join(' / '),
    'erster Farbschlag (Jahr)': ereignisJahr(laeufe, (l) => l.erstes.farbschlag),
    [`Ruf Jahr 1 / 2 / 3 / 5 / 8 / 12 / ${JAHRE}`]: [1, 2, 3, 5, 8, 12, JAHRE].map((x) => komma(jeJahr(laeufe, x, (y) => y.ruf), 0)).join(' / '),
    'niedrigster Kontostand Jahr 1 (Median, Min)': `${komma(median(laeufe.map((l) => l.jahre[0]?.geldMin ?? NaN)), 0)} (${komma(Math.min(...laeufe.map((l) => l.jahre[0]?.geldMin ?? NaN)), 0)})`,
    'Preisgeld + Ehrung je Jahr, Jahre 3–15': komma(summe(laeufe, bereich(3, JAHRE), (x) => x.preisgeld + x.ehrung) / n / Math.max(1, JAHRE - 2), 0),
    [`Geld Jahr 1 / 2 / 3 / 5 / 8 / 12 / ${JAHRE}`]: [1, 2, 3, 5, 8, 12, JAHRE].map((x) => komma(jeJahr(laeufe, x, (y) => y.geld), 0)).join(' / '),
    [`höchste Liga mit Podest Jahr 3 / 6 / 10 / ${JAHRE} (D/R/K)`]: [3, 6, 10, JAHRE].map((x) => {
      const ligen = laeufe.map((l) => l.jahre[x - 1]).filter((y): y is Jahr => y !== undefined)
        .map((y) => (y.ligen.koeniglich.podest > 0 ? 'K' : y.ligen.regional.podest > 0 ? 'R' : y.ligen.dorf.podest > 0 ? 'D' : '–'));
      return `${ligen.filter((y) => y === 'D').length}/${ligen.filter((y) => y === 'R').length}/${ligen.filter((y) => y === 'K').length}`;
    }).join(' · '),
    'Coach eingestellt (Jahr)': coachLauf.length ? ereignisJahr(laeufe, (l) => l.erstes.coach) : 'nie',
    'Anlage Stufe 1 / Stufe 2 / erster Lehrauftrag (Jahr)': `${ereignisJahr(laeufe, (l) => l.erstes.anlage)} / ${ereignisJahr(laeufe, (l) => l.erstes.meisteranlage)} / ${ereignisJahr(laeufe, (l) => l.erstes.lehrauftrag)}`,
    'Fachwerk- / Steinstall (Jahr)': `${ereignisJahr(laeufe, (l) => l.erstes.fachwerk)} / ${ereignisJahr(laeufe, (l) => l.erstes.steinstall)}`,
    'Zu Hause aufgezogene: Verbunden / Seelenband nach (Wochen)': `${komma(median(laeufe.flatMap((l) => l.bindung.zuchtVerbunden)), 0)} / ${zuchtSb.length ? komma(median(zuchtSb), 0) : '–'}`,
    [`Bindung Ø Jahr 1 / 3 / 8 / ${JAHRE}`]: [1, 3, 8, JAHRE].map((x) => komma(jeJahr(laeufe, x, (y) => y.bindungMittel), 0)).join(' / '),
    [`gelernte Techniken im Gestüt Jahr 3 / 8 / ${JAHRE}`]: [3, 8, JAHRE].map((x) => komma(jeJahr(laeufe, x, (y) => y.techniken), 0)).join(' / '),
    [`Ruhestand / Abschiede (eigene) / Abschiede bei Haltern in ${JAHRE} Jahren`]: `${komma(median(laeufe.map((l) => l.jahre.reduce((a, x) => a + x.ruhestand, 0))))} / ${komma(median(laeufe.map((l) => l.jahre.reduce((a, x) => a + x.abschiede, 0))))} / ${komma(median(laeufe.map((l) => l.jahre.reduce((a, x) => a + x.abschiedeHalter, 0))))}`,
    'erster Ruhestand / erster Abschied (Jahr)': `${ereignisJahr(laeufe, (l) => l.erstes.ruhestand)} / ${ereignisJahr(laeufe, (l) => l.erstes.abschied)}`,
    'erster Podestplatz / erster Sieg (Woche)': `${ereignisWoche(laeufe, (l) => l.erstes.podest)} / ${ereignisWoche(laeufe, (l) => l.erstes.sieg)}`,
    'erster Regional- / Königlich-Start (Jahr)': `${ereignisJahr(laeufe, (l) => l.erstes.regionalStart)} / ${ereignisJahr(laeufe, (l) => l.erstes.koeniglichStart)}`,
    'Podest Rennen Dorf / Regional / Königlich (Anteil, Starts)': LIGA_REIHENFOLGE.map((l) => {
      const n = summe(laeufe, alleJahre, (x) => x.disziplinLigen.rennen[l].starts);
      return `${prozent(summe(laeufe, alleJahre, (x) => x.disziplinLigen.rennen[l].podest), n)} (${n})`;
    }).join(' / '),
    'Podest Schau Dorf / Regional / Königlich (Anteil, Starts)': LIGA_REIHENFOLGE.map((l) => {
      const n = summe(laeufe, alleJahre, (x) => x.disziplinLigen.schau[l].starts);
      return `${prozent(summe(laeufe, alleJahre, (x) => x.disziplinLigen.schau[l].podest), n)} (${n})`;
    }).join(' / '),
    'Podest Zielschießen Dorf / Regional / Königlich (Anteil, Starts)': LIGA_REIHENFOLGE.map((l) => {
      const n = summe(laeufe, alleJahre, (x) => x.disziplinLigen.zielschiessen[l].starts);
      return `${prozent(summe(laeufe, alleJahre, (x) => x.disziplinLigen.zielschiessen[l].podest), n)} (${n})`;
    }).join(' / '),
    ...(OHNE_KAMPF ? {} : {
      'Podest Kampf Dorf / Regional / Königlich (Anteil, Starts)': LIGA_REIHENFOLGE.map((l) => {
        const n = summe(laeufe, alleJahre, (x) => x.disziplinLigen.kampf[l].starts);
        return `${prozent(summe(laeufe, alleJahre, (x) => x.disziplinLigen.kampf[l].podest), n)} (${n})`;
      }).join(' / '),
      'Kampf: Siege (Anteil der Kampfstarts) / Blessuren je Jahr / Festtage mit geschontem Stammstarter je Jahr': `${prozent(summe(laeufe, alleJahre, (x) => x.kampf.siege), summe(laeufe, alleJahre, (x) => x.kampf.starts))} / ${komma(summe(laeufe, alleJahre, (x) => x.blessuren) / n / JAHRE, 2)} / ${komma(summe(laeufe, alleJahre, (x) => x.geschont) / n / JAHRE, 2)}`,
      'Kampfliga: Kämpfe / Siege / Unentschieden / Niederlagen / Punkte je Jahr': [
        (x: Jahr) => x.kampf.starts, (x: Jahr) => x.kampf.siege, (x: Jahr) => x.liga.unentschieden, (x: Jahr) => x.liga.niederlagen, (x: Jahr) => x.liga.punkte,
      ].map((f) => komma(summe(laeufe, alleJahre, f) / n / JAHRE)).join(' / '),
      'Kampfliga: bester Tabellenplatz am Jahresende (Median der Jahre mit Kämpfen) / Ligapokale je Lauf': `${komma(median(laeufe.flatMap((l) => l.jahre.flatMap((x) => (x.liga.platz === null ? [] : [x.liga.platz])))))} / ${komma(median(laeufe.map((l) => l.jahre.reduce((a, x) => a + x.liga.ligapokal, 0))))}`,
      'Kampf: Ertrag je Jahr (Prämien + Ehrung; abzüglich Startgebühren)': `${komma(summe(laeufe, alleJahre, (x) => x.disziplinPreisgeld.kampf + x.ehrungKampf) / n / JAHRE, 0)} (${komma(summe(laeufe, alleJahre, (x) => x.disziplinPreisgeld.kampf + x.ehrungKampf - x.gebuehrKampf) / n / JAHRE, 0)})`,
    }),
    [`Meistersiege je Lauf: ${PROBE_DISZIPLINEN.map((d) => DISZIPLIN_NAMEN[d]).join(' / ')} (Mittel)`]: PROBE_DISZIPLINEN
      .map((d) => komma(summe(laeufe, alleJahre, (x) => x.meistersiege[d]) / n, 2)).join(' / '),
    'Meisterschaften: Preisgeld je Jahr / Anteil am Preisgeld aus Starts': `${komma(summe(laeufe, alleJahre, (x) => x.meisterPreisgeld) / n / JAHRE, 0)} / ${prozent(summe(laeufe, alleJahre, (x) => x.meisterPreisgeld), summe(laeufe, alleJahre, (x) => x.preisgeld))}`,
    'Kampfturnier: Teilnahmen je Lauf / eigener Setzplatz (Median) / Platz (Median)': (() => {
      const t = laeufe.flatMap((l) => l.jahre.flatMap((x) => (x.turnier ? [x.turnier] : [])));
      return `${komma(t.length / n, 2)} / ${komma(median(t.map((x) => x.setzplatz)))} / ${komma(median(t.map((x) => x.platz)))}`;
    })(),
    [`Preisgeld aus Starts je Lauf: ${PROBE_DISZIPLINEN.map((d) => DISZIPLIN_NAMEN[d]).join(' / ')} (Median)`]: PROBE_DISZIPLINEN
      .map((d) => komma(median(laeufe.map((l) => l.jahre.reduce((a, x) => a + x.disziplinPreisgeld[d], 0))), 0)).join(' / '),
    [`Ruf aus Starts je Lauf: ${PROBE_DISZIPLINEN.map((d) => DISZIPLIN_NAMEN[d]).join(' / ')} (Median)`]: PROBE_DISZIPLINEN
      .map((d) => komma(median(laeufe.map((l) => l.jahre.reduce((a, x) => a + x.disziplinRuf[d], 0))), 0)).join(' / '),
    'Abenteuer: Schätze gehoben je Lauf (Median, Spanne)': (() => {
      const zahl = laeufe.map((l) => l.schaetze.length);
      return `${komma(median(zahl))} [${Math.min(...zahl)}–${Math.max(...zahl)}]`;
    })(),
    'Abenteuer: erster / letzter Schatz (Jahr)': `${ereignisJahr(laeufe, (l) => l.schaetze[0] ?? null)} / ${ereignisJahr(laeufe, (l) => (l.schaetze.length === 4 ? l.schaetze[3]! : null))}`,
    'Teil 3: Werkbank gebaut / letzte Expedition gelungen (Jahr)': `${ereignisJahr(laeufe, (l) => l.teil3.werkbank)} / ${ereignisJahr(laeufe, (l) => (l.teil3.gelungen === EXPEDITION_IDS.length ? l.teil3.letzteExpedition : null))}`,
    'Teil 3: Expeditionen gelungen je Lauf / Versuche je Lauf / Rezepte je Lauf (Median, Spanne)': [
      laeufe.map((l) => l.teil3.gelungen), laeufe.map((l) => l.teil3.versuche), laeufe.map((l) => l.teil3.rezepte),
    ].map((z) => `${komma(median(z))} [${Math.min(...z)}–${Math.max(...z)}]`).join(' / '),
    'Teil 3: Eisblume gefunden (Läufe) / Gold für Expeditionen und Werkbank je Lauf (Median)': `${laeufe.filter((l) => l.teil3.eisblume).length} von ${n} / ${komma(median(laeufe.map((l) => l.teil3.expeditionGold + l.teil3.werkbankGold)), 0)}`,
    'Abenteuer: Proben gelungen (Anteil, Zahl)': `${prozent(summe(laeufe, alleJahre, (x) => x.probenGelungen), summe(laeufe, alleJahre, (x) => x.proben))} (${summe(laeufe, alleJahre, (x) => x.proben)})`,
    'Abenteuer: Gold aus Ausflügen je Jahr / Ausrüstung je Lauf / Preisgeld je Jahr': `${komma(summe(laeufe, alleJahre, (x) => x.ausflugGold) / n / JAHRE, 0)} / ${komma(median(laeufe.map((l) => l.jahre.reduce((a, x) => a + x.ausruestung, 0))), 0)} / ${komma(summe(laeufe, alleJahre, (x) => x.preisgeld + x.ehrung) / n / JAHRE, 0)}`,
    'Siegquote Regional / Königlich (gesamt)': `${prozent(summe(laeufe, alleJahre, (x) => x.ligen.regional.siege), summe(laeufe, alleJahre, (x) => x.ligen.regional.starts))} / ${prozent(summe(laeufe, alleJahre, (x) => x.ligen.koeniglich.siege), summe(laeufe, alleJahre, (x) => x.ligen.koeniglich.starts))}`,
  };
  if (!KNAPP) {
    console.log(`\n### Ziele: ${titel}\n`);
    console.log('| Ziel | Wert | erreicht |');
    console.log('|---|---|---|');
    for (const x of z) console.log(`| ${x.ziel} | ${x.wert} | ${x.erreicht === null ? '–' : x.erreicht ? 'ja' : 'nein'} |`);
    console.log(`\n### Kennzahlen: ${titel}\n`);
    for (const [k, v] of Object.entries(kennzahlen)) console.log(`- ${k}: ${v}`);
  }
  return { profil: titel, ziele: z, kennzahlen };
}

// ---------------------------------------------------------------- Ablauf

const profilName = (p: Spielerprofil) => `${GRAD && !GRUENDUNG ? `Grad ${GRAD}, ` : ''}${FAKTOREN ? `${FAKTOREN}, ` : ''}${GRUENDUNG ? `${GRUENDUNG}, ` : ''}${p.zielart && p.zielart !== 'funkendrache' ? `${p.zielart}, ` : ''}${p.haltung === 'zucht' ? 'zuchtorientiert' : 'bindungsorientiert'}, p ≈ ${komma(p.p, 2)}`;

function laeufeFuer(profil: Spielerprofil, von: number, anzahl: number): Lauf[] {
  return Array.from({ length: anzahl }, (_, i) => lauf(von + i, profil));
}

function kind(argumente: readonly string[]): Promise<Lauf[]> {
  return new Promise((fertig, fehler) => {
    const k = spawn(process.execPath, [process.argv[1]!, ...argumente, '--roh']);
    let aus = '';
    let err = '';
    k.stdout.on('data', (d) => (aus += d.toString()));
    k.stderr.on('data', (d) => (err += d.toString()));
    k.on('close', (code) => (code === 0 ? fertig(JSON.parse(aus) as Lauf[]) : fehler(new Error(`Kindprozess ${argumente.join(' ')}: ${err}`))));
  });
}

async function alleProfile(): Promise<void> {
  const profile: Spielerprofil[] = [];
  const auswahl = text('profile', '');
  if (auswahl) {
    for (const x of auswahl.split(',')) {
      const [haltung, p] = x.split(':');
      profile.push({ haltung: haltung === 'zucht' ? 'zucht' : 'bindung', p: Number(p ?? '0.55'), ...schalter, ...artProfil });
    }
  } else {
    for (const haltung of ['zucht', 'bindung'] as const) for (const p of [0.3, 0.55, 0.85]) profile.push({ haltung, p, ...schalter, ...artProfil });
  }
  // Aufgaben: je Profil Gruppen von Seeds, damit alle Kerne arbeiten.
  const gruppen = Math.max(1, Math.floor(PARALLEL / profile.length));
  const groesse = Math.ceil(SEEDS / gruppen);
  const aufgaben: { profil: Spielerprofil; von: number; anzahl: number }[] = [];
  for (const profil of profile) {
    for (let von = 0; von < SEEDS; von += groesse) aufgaben.push({ profil, von: SEED_START + von, anzahl: Math.min(groesse, SEEDS - von) });
  }
  const ergebnisse = await Promise.all(aufgaben.map((a) => kind([
    ...(a.profil.allesSelbst ? ['--alles-selbst'] : []), ...(a.profil.ohneKampf ? ['--ohne-kampf'] : []), ...(a.profil.ohneCoach ? ['--ohne-coach'] : []), ...(a.profil.ohneTrainingsplatz ? ['--ohne-trainingsplatz'] : []), ...(a.profil.ohneExpeditionen ? ['--ohne-expeditionen'] : []), ...(a.profil.reiseAntwort ? ['--reise-antwort', a.profil.reiseAntwort] : []), ...(a.profil.zielart ? ['--art', a.profil.zielart] : []), ...(GRUENDUNG ? ['--gruendung', GRUENDUNG] : []), ...(FAKTOREN ? ['--faktoren', FAKTOREN] : []), ...(GRAD ? ['--grad', GRAD] : []), '--haltung', a.profil.haltung, '--p', String(a.profil.p), '--seeds', String(a.anzahl), '--seed-start', String(a.von), '--jahre', String(JAHRE),
  ])));
  const roh: Record<string, Lauf[]> = {};
  const zusammen: Zusammenfassung[] = [];
  for (const profil of profile) {
    const laeufe = aufgaben.flatMap((a, i) => (a.profil === profil ? ergebnisse[i]! : []));
    roh[profilName(profil)] = laeufe;
    zusammen.push(auswerten(laeufe, profilName(profil)));
  }
  console.log(`\n## Vergleich der Profile (${SEEDS} Seeds, ${JAHRE} Jahre)\n`);
  console.log(`| Ziel | ${zusammen.map((x) => x.profil).join(' | ')} |`);
  console.log(`|---|${zusammen.map(() => '---').join('|')}|`);
  for (let i = 0; i < zusammen[0]!.ziele.length; i++) {
    const zz = zusammen.map((x) => x.ziele[i]!);
    console.log(`| ${zz[0]!.ziel} | ${zz.map((x) => `${x.wert}${x.erreicht === null ? '' : x.erreicht ? ' ✓' : ' ✗'}`).join(' | ')} |`);
  }
  for (const k of Object.keys(zusammen[0]!.kennzahlen)) console.log(`| ${k} | ${zusammen.map((x) => x.kennzahlen[k]).join(' | ')} |`);
  if (JSON_AUS) writeFileSync(JSON_AUS, JSON.stringify(roh));
}

if (ROH) {
  console.log(JSON.stringify(laeufeFuer({ haltung: HALTUNG, p: P, ...schalter, ...artProfil }, SEED_START, SEEDS)));
} else if (ALLE) {
  alleProfile().catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  });
} else {
  const profil: Spielerprofil = { haltung: HALTUNG, p: P, ...schalter, ...artProfil };
  if (GRUENDUNG) {
    const g = gruendungAusText(GRUENDUNG, SEED_START).gruender;
    if (g?.weg === 'werkstatt') console.log(`Gründerpaar (Seed ${SEED_START}): ${paarText(g.paar)}`);
  }
  const laeufe = laeufeFuer(profil, SEED_START, SEEDS);
  auswerten(laeufe, profilName(profil));
  if (JSON_AUS) writeFileSync(JSON_AUS, JSON.stringify(laeufe));
}
