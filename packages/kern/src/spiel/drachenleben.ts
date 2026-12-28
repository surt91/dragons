/**
 * Drachenleben (design/systeme/drachenleben.md, ADR 0007): Bindung in Stufen, Stimmung, Eigenheiten und
 * Vorlieben (verborgen, nach und nach aufgedeckt), Erfahrung, Lebensbuch, Namensgebung, Ruhestand,
 * Abschied und Ahnengalerie.
 */
import { VORHABEN_TEXTE } from './daten/vorhaben.ts';
import type { Aussehen } from '../aussehen.ts';
import type { Phaenotyp } from '../genetik/phaenotyp.ts';
import type { Zufall } from '../zufall.ts';
import { FUTTER } from './daten/aufzucht.ts';
import { WESEN_ZUEGE, type WesenZug } from './daten/ausfluege.ts';
import { type BeinameId, beinameDef } from './daten/abenteuer.ts';
import { SPIEL_ARTEN } from './daten/arten.ts';
import {
  BESCHAEFTIGUNGEN, BINDUNG, BINDUNGSSTUFEN, type BindungsstufeDef, EIGENHEITEN, EIGENHEITEN_ZUWEISUNG, ERFAHRUNG, ERFAHRUNGS_STUFEN,
  LEBEN, type Neigung, STIMMUNGEN, type StimmungDef, VORLIEBEN_ERBGANG, VORLIEBEN_PRAEGUNG,
} from './daten/drachenleben.ts';
import { NAMENSVORSCHLAEGE_ANZAHL, RUFNAMEN } from './daten/namen.ts';
import {
  WOCHEN_JE_JAHR, alterInWochen, aussehenVon, bereinigeRufname, eigenerDrache, festerZufall, freieWiesenplaetze, gibZuwendungFrei, istEigen, kalender, lebensphase, mitDrache, phaenotypVon, pruefeRufname,
} from './grundlagen.ts';
import { ABSENDER, briefschluss, schreibeBrief } from './post.ts';
import { JOST_BRIEF } from './daten/post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichAbschied } from './sprechtexte.ts';
import {
  type AhnenEintrag, type Aufdeckquelle, type Beschaeftigung, type Bindungsstufe, type Disziplin, type Drache, type Eigenheit,
  type EigenheitId, type Ereignis, type FutterId, type Lebensphase, type LebensbuchEintrag, type Praegung, type Spielstand,
  Spielfehler, type Stimmung, type VorliebeArt, type Vorlieben,
} from './typen.ts';
import { abwesenheitsGrund } from './unterwegs.ts';
import { ehrenplatz } from './wettbewerb-einheit.ts';
import { goldenerTitel, inDerDisziplin, titelName } from './titel.ts';

// ---------------------------------------------------------------- Bindung

export function bindungsstufeDef(wert: number): BindungsstufeDef {
  let def = BINDUNGSSTUFEN[0]!;
  for (const s of BINDUNGSSTUFEN) if (wert >= s.ab) def = s;
  return def;
}

/** Bindungsstufe zu einem Wert: Scheu 0–19, Vertraut 20–49, Verbunden 50–79, Seelenband 80–100. */
export function bindungsstufe(wert: number): Bindungsstufe {
  return bindungsstufeDef(wert).stufe;
}

export function hatEigenheit(d: Pick<Drache, 'eigenheiten'>, id: EigenheitId): boolean {
  return d.eigenheiten.some((e) => e.id === id);
}

/**
 * Zuwachs an Bindung durch Zuwendung: Grundwert · Phasenfaktor (Aufzucht schneller) · Dämpfung (1 − Bindung/100)²
 * · Eigenheiten.
 */
export function bindungsZuwachs(d: Drache, phase: Lebensphase, grundwert: number): number {
  const daempfung = Math.max(0, 1 - d.bindung / 100) ** BINDUNG.daempfungExponent;
  const eigen = hatEigenheit(d, 'anhaenglich') ? BINDUNG.anhaenglich : hatEigenheit(d, 'eigensinnig') ? BINDUNG.eigensinnig : 1;
  return grundwert * BINDUNG.phasenFaktor[phase] * daempfung * eigen;
}

/**
 * Setzt die Bindung (0–100); beim Erreichen einer höheren Stufe gibt es einen Lebensbuch-Eintrag und ein Ereignis.
 * Erreicht der Drache zum ersten Mal „Verbunden“ bzw. „Seelenband“, merkt er sich den Bindungsmoment
 * (`Drache.bindungsmomente`, Szene noch ungeschrieben); den Brief schreibt `schreibeBindungsmomente`.
 */
export function mitBindung(d: Drache, wert: number, woche: number): { drache: Drache; ereignis: Ereignis | null } {
  const neu = Math.round(Math.min(100, Math.max(0, wert)) * 100) / 100;
  const vorher = bindungsstufeDef(d.bindung);
  const nachher = bindungsstufeDef(neu);
  let x: Drache = { ...d, bindung: neu };
  if (nachher.ab <= vorher.ab) return { drache: x, ereignis: null };
  const text = `${d.rufname} und du seid jetzt „${nachher.name}“.`;
  x = mitLebensbuch(x, { woche, art: 'bindung', text: `Bindung „${nachher.name}“ erreicht.` });
  for (const stufe of ['verbunden', 'seelenband'] as const) {
    const ab = BINDUNGSSTUFEN.find((b) => b.stufe === stufe)!.ab;
    if (neu >= ab && d.bindung < ab && !(x.bindungsmomente ?? []).some((m) => m.stufe === stufe)) {
      x = { ...x, bindungsmomente: [...(x.bindungsmomente ?? []), { stufe, woche, briefId: null }] };
    }
  }
  return { drache: x, ereignis: { art: 'bindung', text, drachenId: d.id } };
}

// ---------------------------------------------------------------- Stimmung

export function stimmungAusWert(wert: number): Stimmung {
  let s = STIMMUNGEN[0]!;
  for (const x of STIMMUNGEN) if (wert >= x.ab) s = x;
  return s.stufe;
}

export function stimmungDef(s: Stimmung): StimmungDef {
  return STIMMUNGEN.find((x) => x.stufe === s) ?? STIMMUNGEN[1]!;
}

// ---------------------------------------------------------------- Lebensbuch

export function mitLebensbuch(d: Drache, eintrag: LebensbuchEintrag): Drache {
  return { ...d, lebensbuch: [...d.lebensbuch, eintrag] };
}

// ---------------------------------------------------------------- Eigenheiten und Vorlieben

/** Gewichtete Auswahl; Gewichte > 0. */
function gewichteteWahl<T>(zufall: Zufall, eintraege: readonly (readonly [T, number])[]): T {
  const summe = eintraege.reduce((s, [, g]) => s + g, 0);
  let r = zufall.zahl() * summe;
  for (const [x, g] of eintraege) {
    r -= g;
    if (r < 0) return x;
  }
  return eintraege[eintraege.length - 1]![0];
}

/** Abweichungen der Neigungen: Wesen und Brutpflege (Wert − 50)/50, Prägung 2 · Grad − 1. */
function neigungen(ph: Phaenotyp, d: { readonly praegung: Pick<Praegung, 'zuwendung' | 'abwechslung'> }): Record<Neigung, number> {
  const w = (x: number) => (x - 50) / 50;
  const p = ph.potenzial;
  const grad = (x: number, voll: number) => 2 * Math.min(1, Math.max(0, x / voll)) - 1;
  return {
    mut: w(p.mut), aggression: w(p.aggression), gelassenheit: w(p.gelassenheit), ehrgeiz: w(p.ehrgeiz),
    intelligenz: w(p.intelligenz), brutpflege: w(p.brutpflege),
    zuwendung: grad(d.praegung.zuwendung, EIGENHEITEN_ZUWEISUNG.zuwendungVoll),
    abwechslung: grad(d.praegung.abwechslung, EIGENHEITEN_ZUWEISUNG.abwechslungVoll),
  };
}

function neigungsGewicht(neigung: Readonly<Partial<Record<Neigung, number>>>, n: Record<Neigung, number>): number {
  let x = 0;
  for (const [k, f] of Object.entries(neigung) as [Neigung, number][]) x += f * n[k];
  return Math.exp(x);
}

/**
 * Weist 2–3 Eigenheiten zu – deterministisch aus Wesen-Genen, Aufzucht (Prägung) und Zufall
 * (im Spiel ein fester Strom je Drache). Unverträgliche Eigenheiten schließen sich aus.
 */
export function waehleEigenheiten(d: { readonly praegung: Pick<Praegung, 'zuwendung' | 'abwechslung'> }, ph: Phaenotyp, zufall: Zufall): Eigenheit[] {
  const n = neigungen(ph, d);
  const anzahl = 2 + (zufall.chance(EIGENHEITEN_ZUWEISUNG.dritteChance) ? 1 : 0);
  const gewaehlt: EigenheitId[] = [];
  for (let i = 0; i < anzahl; i++) {
    const kandidaten = Object.values(EIGENHEITEN).filter((def) =>
      !gewaehlt.includes(def.id) && !gewaehlt.some((g) => EIGENHEITEN[g].ausschluss?.includes(def.id) || def.ausschluss?.includes(g)));
    if (kandidaten.length === 0) break;
    gewaehlt.push(gewichteteWahl(zufall, kandidaten.map((def) => [
      def.id, (def.bereich === 'charme' ? EIGENHEITEN_ZUWEISUNG.charmeGewicht : 1) * neigungsGewicht(def.neigung, n),
    ] as const)));
  }
  return gewaehlt.map((id) => ({ id, aufgedeckt: null }));
}

const FUTTERSORTEN = Object.keys(FUTTER) as FutterId[];

/**
 * Vorlieben: Lieblingsfutter und Abneigung teilweise von den Eltern, Lieblingsbeschäftigung nach dem Wesen.
 * Alles ist zu Beginn verborgen.
 */
export function waehleVorlieben(ph: Phaenotyp, zufall: Zufall, eltern: { mutter?: Drache; vater?: Drache } = {}): Vorlieben {
  const e = VORLIEBEN_ERBGANG;
  const r = zufall.zahl();
  const lieblingsfutter = eltern.mutter && r < e.lieblingsfutterJeElternteil ? eltern.mutter.vorlieben.lieblingsfutter
    : eltern.vater && r < 2 * e.lieblingsfutterJeElternteil ? eltern.vater.vorlieben.lieblingsfutter
      : zufall.auswahl(FUTTERSORTEN);
  const r2 = zufall.zahl();
  const geerbt = eltern.mutter && r2 < e.abneigungJeElternteil ? eltern.mutter.vorlieben.abneigung
    : eltern.vater && r2 < 2 * e.abneigungJeElternteil ? eltern.vater.vorlieben.abneigung : null;
  const abneigung = geerbt && geerbt !== lieblingsfutter ? geerbt : zufall.auswahl(FUTTERSORTEN.filter((f) => f !== lieblingsfutter));
  const n = neigungen(ph, { praegung: EIGENHEITEN_ZUWEISUNG.neutral });
  const beschaeftigung = gewichteteWahl(zufall, (Object.entries(BESCHAEFTIGUNGEN) as [Beschaeftigung, (typeof BESCHAEFTIGUNGEN)[Beschaeftigung]][])
    .map(([id, def]) => [id, neigungsGewicht(def.neigung, n)] as const));
  return {
    lieblingsfutter, abneigung, beschaeftigung,
    aufgedeckt: { lieblingsfutter: null, abneigung: null, beschaeftigung: null },
  };
}

/**
 * Prägung beim Übergang zum Halbstarken: Mit der Chance `VORLIEBEN_PRAEGUNG.chance` wird das Lieblingsfutter eines
 * der Futter aus der Aufzucht (gewichtet nach Portionen, nie die Abneigung). Ein schon bekanntes Lieblingsfutter
 * bleibt, ebenso ohne Aufzucht im Gestüt (zugekaufte Tiere, Gründer).
 */
export function praegeLieblingsfutter(d: Drache, zufall: Zufall): Drache {
  if (d.vorlieben.aufgedeckt.lieblingsfutter) return d;
  const kandidaten = FUTTERSORTEN
    .map((f) => [f, d.praegung.futter[f] ?? 0] as const)
    .filter(([f, n]) => n > 0 && f !== d.vorlieben.abneigung);
  if (kandidaten.length === 0 || !zufall.chance(VORLIEBEN_PRAEGUNG.chance)) return d;
  return { ...d, vorlieben: { ...d.vorlieben, lieblingsfutter: gewichteteWahl(zufall, kandidaten) } };
}

/**
 * Eigenheiten und Lieblingsfutter stehen erst beim Halbstarken fest (dann bekommt der Drache seine Eigenheiten).
 * Bis dahin prägt die Aufzucht, und das Lieblingsfutter lässt sich noch nicht aufdecken.
 */
export function istGepraegt(d: Pick<Drache, 'eigenheiten'>): boolean {
  return d.eigenheiten.length > 0;
}

export type Verborgenes = { readonly art: 'eigenheit'; readonly id: EigenheitId } | { readonly art: 'vorliebe'; readonly vorliebe: VorliebeArt };

/** Noch unbekannte Eigenheiten und Vorlieben eines Drachen (das Lieblingsfutter erst nach der Prägung). */
export function verborgenes(d: Drache): Verborgenes[] {
  return [
    ...d.eigenheiten.filter((e) => !e.aufgedeckt).map((e) => ({ art: 'eigenheit' as const, id: e.id })),
    ...(Object.keys(d.vorlieben.aufgedeckt) as VorliebeArt[])
      .filter((v) => !d.vorlieben.aufgedeckt[v] && (v !== 'lieblingsfutter' || istGepraegt(d)))
      .map((v) => ({ art: 'vorliebe' as const, vorliebe: v })),
  ];
}

const VORLIEBE_TEXT: Readonly<Record<VorliebeArt, string>> = {
  lieblingsfutter: 'Lieblingsfutter', abneigung: 'Abneigung', beschaeftigung: 'Lieblingsbeschäftigung',
};

function vorliebeWert(d: Drache, v: VorliebeArt): string {
  if (v === 'beschaeftigung') return BESCHAEFTIGUNGEN[d.vorlieben.beschaeftigung].name;
  return FUTTER[v === 'lieblingsfutter' ? d.vorlieben.lieblingsfutter : d.vorlieben.abneigung].name;
}

/** Deckt eine Eigenheit oder Vorliebe auf (mit Lebensbuch-Eintrag und Ereignis). */
export function deckeAuf(d: Drache, was: Verborgenes, woche: number, quelle: Aufdeckquelle): { drache: Drache; ereignis: Ereignis } {
  const aufdeckung = { woche, quelle };
  if (was.art === 'eigenheit') {
    const def = EIGENHEITEN[was.id];
    const x = mitLebensbuch(
      { ...d, eigenheiten: d.eigenheiten.map((e) => (e.id === was.id ? { ...e, aufgedeckt: aufdeckung } : e)) },
      { woche, art: 'eigenheit', text: `Eigenheit entdeckt: ${def.name}.`, bezug: def.id },
    );
    return { drache: x, ereignis: { art: 'entdeckung', text: `${d.rufname} ${def.satz}: ${def.beschreibung}`, drachenId: d.id } };
  }
  const v = was.vorliebe;
  const wert = vorliebeWert(d, v);
  const x = mitLebensbuch(
    { ...d, vorlieben: { ...d.vorlieben, aufgedeckt: { ...d.vorlieben.aufgedeckt, [v]: aufdeckung } } },
    { woche, art: 'vorliebe', text: `${VORLIEBE_TEXT[v]}: ${wert}.` },
  );
  const text = v === 'abneigung' ? `${d.rufname} mag ${wert} nicht.`
    : v === 'lieblingsfutter' ? `${d.rufname} frisst am liebsten ${wert}.` : `${d.rufname} liebt das ${wert}.`;
  return { drache: x, ereignis: { art: 'entdeckung', text, drachenId: d.id } };
}

/** Deckt mit Wahrscheinlichkeit `chance` etwas zufällig Verborgenes auf (bevorzugt aus `auswahl`). */
export function deckeZufaelligAuf(
  d: Drache, zufall: Zufall, chance: number, woche: number, quelle: Aufdeckquelle,
  auswahl: (v: Verborgenes) => boolean = () => true,
): { drache: Drache; ereignis: Ereignis | null } {
  const kandidaten = verborgenes(d).filter(auswahl);
  if (kandidaten.length === 0 || !zufall.chance(chance)) return { drache: d, ereignis: null };
  return deckeAuf(d, zufall.auswahl(kandidaten), woche, quelle);
}

// ---------------------------------------------------------------- Beiname

/** Alle verdienten Beinamen-IDs eines Drachen (ohne Doppelte, abwärtskompatibel zu `beiname`). */
export function beinamenIdsVon(d: Pick<Drache, 'beiname' | 'beinamen'>): readonly BeinameId[] {
  const liste: BeinameId[] = d.beinamen ? [...d.beinamen] : [];
  if (d.beiname !== undefined && !liste.includes(d.beiname)) liste.unshift(d.beiname);
  return liste;
}

/** Der aktive Beiname des Drachen in seiner Geschlechtsform (ADR 0032), oder `null`, wenn er keinen hat. */
export function beinameVon(d: Pick<Drache, 'beiname' | 'geschlecht'>): string | null {
  return d.beiname === undefined ? null : beinameDef(d.beiname)[d.geschlecht];
}

/**
 * Vergibt einen Beinamen: sammelt ihn ohne Doppelte in `beinamen` und setzt ihn als aktiven `beiname`,
 * falls der Drache noch keinen hat (der aktive bleibt sonst stehen und lässt sich im Steckbrief wechseln).
 */
export function mitBeiname(d: Drache, beiname: BeinameId): Drache {
  const bisher = beinamenIdsVon(d);
  const neu = bisher.includes(beiname) ? bisher : [...bisher, beiname];
  const aktiv = d.beiname ?? beiname;
  if (aktiv === d.beiname && neu.length === bisher.length && d.beinamen !== undefined) return d;
  return { ...d, beiname: aktiv, beinamen: neu };
}

/** Prüft, ob ein verdienter Beiname als aktiver Beiname des Drachen gewählt werden kann; Grund oder `null`. */
export function pruefeBeinameWahl(stand: Spielstand, drachenId: string, beiname: BeinameId): string | null {
  const d = stand.drachen[drachenId];
  if (!d) return 'Diesen Drachen gibt es nicht.';
  if (!istEigen(d)) return `${d.name} gehört nicht mehr zum Gestüt.`;
  if (!beinamenIdsVon(d).includes(beiname)) return 'Diesen Beinamen hat der Drache nicht verdient.';
  return null;
}

/** Setzt einen der verdienten Beinamen eines eigenen Drachen als aktiven Beinamen. */
export function waehleBeiname(stand: Spielstand, drachenId: string, beiname: BeinameId): Spielstand {
  const grund = pruefeBeinameWahl(stand, drachenId, beiname);
  if (grund) throw new Spielfehler('beinameNichtMoeglich', grund);
  const d = stand.drachen[drachenId]!;
  return mitDrache(stand, { ...d, beiname, beinamen: beinamenIdsVon(d) });
}

// ---------------------------------------------------------------- Wesen

/** Wesenszüge eines Drachen aus seinen Wesen-Genen (für passende Ausflugsszenen und Bindungsmomente). */
export function wesenZuege(d: Pick<Drache, 'genom' | 'musterSeed'>, ph: Phaenotyp = phaenotypVon(d)): WesenZug[] {
  return (Object.entries(WESEN_ZUEGE) as [WesenZug, (typeof WESEN_ZUEGE)[WesenZug]][])
    .filter(([, z]) => (z.ab === undefined || ph.potenzial[z.attribut] >= z.ab) && (z.bis === undefined || ph.potenzial[z.attribut] <= z.bis))
    .map(([id]) => id);
}

/** Der am stärksten ausgeprägte Wesenszug (größte Abweichung von 50) oder `null`, wenn keiner hervorsticht. */
export function staerksterWesenszug(d: Pick<Drache, 'genom' | 'musterSeed'>, ph: Phaenotyp = phaenotypVon(d)): WesenZug | null {
  let bester: WesenZug | null = null;
  let abstand = -1;
  for (const z of wesenZuege(d, ph)) {
    const a = Math.abs(ph.potenzial[WESEN_ZUEGE[z].attribut] - 50);
    if (a > abstand) {
      bester = z;
      abstand = a;
    }
  }
  return bester;
}

// ---------------------------------------------------------------- Erfahrung

/** Zuwachs an Erfahrung, abnehmend zur Obergrenze hin. */
export function erfahrungsZuwachs(erfahrung: number, roh: number): number {
  return Math.round(roh * Math.max(0, 1 - erfahrung / ERFAHRUNG.max) * 100) / 100;
}

export function erfahrungsFaktor(erfahrung: number): number {
  return 1 + (ERFAHRUNG.bonus * Math.min(ERFAHRUNG.max, Math.max(0, erfahrung))) / 100;
}

/** Erfahrungsstufe zu einem Erfahrungswert (B6): Nummer und Name, Wirkung in Prozent, Schwelle der nächsten Stufe. */
export interface ErfahrungsStufe {
  readonly stufe: number;
  readonly name: string;
  /** Aufschlag auf den Basiswert in Prozent, eine Nachkommastelle (`erfahrungsFaktor`). */
  readonly bonusProzent: number;
  /** Erfahrung, ab der die nächste Stufe gilt; `null` auf der höchsten. */
  readonly naechsteAb: number | null;
}

export function erfahrungsStufe(erfahrung: number): ErfahrungsStufe {
  let stufe = 0;
  ERFAHRUNGS_STUFEN.forEach((s, i) => {
    if (erfahrung >= s.ab) stufe = i;
  });
  return {
    stufe, name: ERFAHRUNGS_STUFEN[stufe]!.name,
    bonusProzent: Math.round((erfahrungsFaktor(erfahrung) - 1) * 1000) / 10,
    naechsteAb: ERFAHRUNGS_STUFEN[stufe + 1]?.ab ?? null,
  };
}

/**
 * Gibt einem Drachen Erfahrung in einer Disziplin (gedeckelt bei `ERFAHRUNG.max`). Erreicht er dabei eine neue Stufe,
 * schreibt das Lebensbuch es auf („Gilt jetzt als routiniert im Rennen.“). Alle Quellen der Erfahrung laufen hierüber.
 */
export function mitErfahrung(d: Drache, disziplin: Disziplin, zuwachs: number, woche: number): Drache {
  const vorher = d.erfahrung[disziplin];
  const nachher = Math.min(ERFAHRUNG.max, vorher + zuwachs);
  let x: Drache = { ...d, erfahrung: { ...d.erfahrung, [disziplin]: nachher } };
  const neu = erfahrungsStufe(nachher);
  if (neu.stufe > erfahrungsStufe(vorher).stufe) {
    x = mitLebensbuch(x, { woche, art: 'laufbahn', text: `Gilt jetzt als ${neu.name.toLowerCase()} ${inDerDisziplin(disziplin)}.`, bezug: disziplin });
  }
  return x;
}

// ---------------------------------------------------------------- Namensgebung

/** Voller Name: Drachen aus eigener Zucht (und die Gründer) tragen den Zwingernamen. */
export function vollerName(stand: Spielstand, d: Pick<Drache, 'herkunft'>, rufname: string): string {
  return d.herkunft === 'markt' ? rufname : `${rufname} vom ${stand.gestuet.name}`;
}

/** Prüft einen Rufnamen; liefert den Grund, warum er nicht geht, oder `null`. */
export function pruefeName(stand: Spielstand, drachenId: string, name: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || (d.status !== 'stall' && d.status !== 'ruhestand')) return 'Der Drache gehört nicht zum Gestüt.';
  const formFehler = pruefeRufname(name);
  if (formFehler) return formFehler;
  const n = bereinigeRufname(name);
  const vergeben = Object.values(stand.drachen).some((x) =>
    x.id !== drachenId && (x.status === 'stall' || x.status === 'ruhestand') && x.rufname.toLocaleLowerCase('de') === n.toLocaleLowerCase('de'));
  if (vergeben) return `Es gibt schon einen Drachen namens ${n}.`;
  return null;
}

/**
 * Freie Rufnamen zur Auswahl, passend zu Art und Geschlecht. Mischlinge bekommen Namen aller ihrer Arten, gewichtet
 * nach Artanteil. Je Drache eine eigene, feste Auswahl: Wer das Fenster erneut öffnet, sieht dieselben Namen.
 */
export function namensvorschlaege(stand: Spielstand, drachenId: string): readonly string[] {
  const d = eigenerDrache(stand, drachenId);
  const z = festerZufall(stand.zufall.seed, `namensvorschlag:${drachenId}`);
  // Gewichtetes Ziehen ohne Zurücklegen: Jeder Name bekommt ein Los, die kleinsten gewinnen. Vergebene Namen
  // verschieben die Lose der übrigen nicht.
  return SPIEL_ARTEN
    .flatMap((art) => {
      const anteil = d.artanteile[art] ?? 0;
      return RUFNAMEN[art][d.geschlecht].map((name) => ({ name, anteil, los: -Math.log(1 - z.zahl()) / anteil }));
    })
    .filter((x) => x.anteil > 0 && x.name !== d.rufname && pruefeName(stand, drachenId, x.name) === null)
    .sort((a, b) => a.los - b.los)
    .slice(0, NAMENSVORSCHLAEGE_ANZAHL)
    .map((x) => x.name);
}

/** Benennt (oder benennt um) einen eigenen Drachen. Der erste Name kommt ins Lebensbuch. */
export function benenneDrache(stand: Spielstand, drachenId: string, name: string): Spielstand {
  const grund = pruefeName(stand, drachenId, name);
  if (grund) throw new Spielfehler('ungueltigerName', grund);
  const d = eigenerDrache(stand, drachenId);
  const rufname = bereinigeRufname(name);
  const text = d.benannt ? `Heißt jetzt ${rufname}, vorher ${d.rufname}.` : `Bekommt den Namen ${rufname}.`;
  return mitDrache(stand, mitLebensbuch(
    { ...d, rufname, name: vollerName(stand, d, rufname), benannt: true },
    { woche: stand.woche, art: 'namensgebung', text },
  ));
}

// ---------------------------------------------------------------- Ruhestand, Abschied, Ahnengalerie

/** Prüft den Umzug auf die Sonnenwiese; liefert den Grund oder `null`. */
export function pruefeRuhestand(stand: Spielstand, drachenId: string): string | null {
  const d = stand.drachen[drachenId];
  if (!d || d.status !== 'stall') return d?.status === 'ruhestand' ? `${d.rufname} ist schon im Ruhestand.` : 'Der Drache ist nicht im Stall.';
  const weg = abwesenheitsGrund(stand, drachenId);
  if (weg) return weg;
  const phase = lebensphase(d, stand.woche);
  if (phase !== 'alt' && alterInWochen(d, stand.woche) < LEBEN.ruhestandAbJahre * WOCHEN_JE_JAHR) {
    return `${d.rufname} ist noch zu jung für den Ruhestand.`;
  }
  if (stand.wettbewerb.offeneStarts.some((s) => s.drachenId === drachenId)) return `${d.rufname} ist für einen Wettbewerb angemeldet.`;
  if (freieWiesenplaetze(stand) <= 0) return 'Auf der Sonnenwiese ist kein Platz frei.';
  return null;
}

/**
 * Schickt einen alten Drachen auf die Sonnenwiese: Er braucht keine Box mehr und wird Mentor der Jungtiere.
 * Ein eigener Plan (z. B. Trainingsfutter) entfällt; er frisst den Standardplan seiner Lebensphase.
 */
export function schickeInRuhestand(stand: Spielstand, drachenId: string): Spielstand {
  const grund = pruefeRuhestand(stand, drachenId);
  if (grund) throw new Spielfehler('ruhestandNichtMoeglich', grund);
  const d = stand.drachen[drachenId]!;
  return mitDrache(stand, mitLebensbuch(
    { ...d, status: 'ruhestand', planId: null },
    { woche: stand.woche, art: 'ruhestand', text: 'Zieht auf die Sonnenwiese und wird Mentor der Jungtiere.' },
  ));
}

/**
 * Rahmen des Porträts: Gold für Champions, Meister und Sieger in der Regional- oder Königlichen Liga, Silber für
 * Sieger, sonst Holz.
 */
function rahmen(d: Drache, siege: number, hoheSiege: number): AhnenEintrag['rahmen'] {
  if (hoheSiege > 0 || d.titel.some(goldenerTitel)) return 'gold';
  return siege > 0 || d.titel.length > 0 ? 'silber' : 'holz';
}

/**
 * Abschied am Lebensende: Der Drache fliegt ein letztes Mal zur Drachenruh. Status, Lebensbuch,
 * Brief und Eintrag in der Ahnengalerie.
 */
export function verabschiede(stand: Spielstand, drachenId: string): { stand: Spielstand; ereignis: Ereignis } {
  const d = stand.drachen[drachenId]!;
  const jahre = Math.floor(alterInWochen(d, stand.woche) / WOCHEN_JE_JAHR);
  const siege = stand.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id && ehrenplatz(e) === 1);
  const hoheSiege = siege.filter((e) => e.liga !== 'dorf').length;
  const eintrag: AhnenEintrag = {
    drachenId: d.id, name: d.name, geschluepft: d.geschluepft, verabschiedet: stand.woche, titel: d.titel, siege: siege.length,
    rahmen: rahmen(d, siege.length, hoheSiege),
  };
  let s = mitDrache(stand, mitLebensbuch(
    { ...d, status: 'verabschiedet' },
    { woche: stand.woche, art: 'abschied', text: `Fliegt mit ${jahre} Jahren ein letztes Mal zur Drachenruh.` },
  ));
  const vorher = s.zuwendung.vorhaben;
  s = gibZuwendungFrei({ ...s, ahnengalerie: [...s.ahnengalerie, eintrag] }, drachenId, `${d.rufname} hat Abschied genommen.`);
  const w = d.geschlecht === 'weiblich';
  const rahmenText = eintrag.rahmen === 'gold' ? 'goldenem' : eintrag.rahmen === 'silber' ? 'silbernem' : 'hölzernem';
  s = schreibeBrief(s, {
    art: 'abschied', absender: ABSENDER.stallbursche, betreff: `Abschied von ${d.rufname}`, drachenId: d.id, aufnahmen: aufnahmen(sprichAbschied()),
    text: `${d.name} ist heute früh ein letztes Mal aufgestiegen. ${w ? 'Sie' : 'Er'} fliegt nach Westen, zur Drachenruh in den Bergen der Legenden.`
      + ` ${jahre} Jahre hat ${d.rufname} bei uns gelebt.${d.titel.length > 0 ? ` Wir sind stolz auf ${w ? 'ihre' : 'seine'} Erfolge.` : ''}`
      + `\n\nIn der Ahnengalerie hängt jetzt ${w ? 'ihr' : 'sein'} Porträt.\n\n${briefschluss(JOST_BRIEF.abschied, JOST_BRIEF.name)}`,
    folgen: [
      `Porträt mit ${rahmenText} Rahmen in der Ahnengalerie`,
      ...(vorher !== null && s.zuwendung.vorhaben === null ? [VORHABEN_TEXTE.hoert] : []),
    ],
  });
  return { stand: s, ereignis: { art: 'abschied', text: `${d.rufname} ist zur Drachenruh geflogen.`, drachenId: d.id } };
}

/** Angaben für die ruhige Abschiedsszene (`AbschiedFenster`). */
export interface AbschiedInfo {
  readonly briefId: string;
  readonly drachenId: string;
  readonly name: string;
  readonly rufname: string;
  readonly titel: string;
  readonly text: string;
  readonly absender: string;
  readonly woche: number;
  readonly alterJahre: number;
  readonly geschluepft: number;
  readonly verabschiedet: number;
  readonly siege: number;
  readonly drachenTitel: readonly string[];
  readonly nachkommen: number;
  readonly rahmen: AhnenEintrag['rahmen'] | null;
  readonly istEigener: boolean;
  readonly folgen: readonly string[];
  readonly aussehen: Aussehen;
}

/** Liefert die aufbereiteten Angaben eines Abschiedsbriefs für die Abschiedsszene. */
export function abschiedInfo(stand: Spielstand, briefId: string): AbschiedInfo {
  const brief = stand.post.find((b) => b.id === briefId);
  if (!brief || brief.art !== 'abschied' || !brief.drachenId) {
    throw new Spielfehler('unbekannterBrief', 'Diesen Abschied gibt es nicht.');
  }
  const d = stand.drachen[brief.drachenId];
  if (!d) throw new Spielfehler('unbekannterDrache', 'Der Drache zu diesem Abschied ist nicht bekannt.');
  const eintrag = stand.ahnengalerie.find((a) => a.drachenId === d.id) ?? null;
  const verabschiedet = eintrag?.verabschiedet ?? brief.woche;
  const alterJahre = Math.max(0, Math.floor(alterInWochen(d, verabschiedet) / WOCHEN_JE_JAHR));
  const siege = eintrag?.siege ?? stand.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id && ehrenplatz(e) === 1).length;
  const nachkommen = Object.values(stand.drachen).filter((x) => x.mutter === d.id || x.vater === d.id).length;
  return {
    briefId: brief.id,
    drachenId: d.id,
    name: d.name,
    rufname: d.rufname,
    titel: brief.betreff,
    text: brief.text,
    absender: brief.absender,
    woche: brief.woche,
    alterJahre,
    geschluepft: d.geschluepft,
    verabschiedet,
    siege,
    drachenTitel: (eintrag?.titel ?? d.titel).map(titelName),
    nachkommen,
    rahmen: eintrag?.rahmen ?? null,
    istEigener: brief.halterId === undefined,
    folgen: brief.folgen ?? [],
    aussehen: aussehenVon(d, verabschiedet),
  };
}

/** Porträts der verabschiedeten Drachen (älteste zuerst); das Lebensbuch liefert `sichtbareInfo`. */
export function ahnengalerie(stand: Spielstand): readonly AhnenEintrag[] {
  return stand.ahnengalerie;
}

/** Saison (Jahr und Jahreszeit) einer Woche – für Lampenfieber („erste Starts der Saison“). */
export function saisonSchluessel(woche: number): string {
  const k = kalender(woche);
  return `${k.jahr}-${k.jahreszeit}`;
}
