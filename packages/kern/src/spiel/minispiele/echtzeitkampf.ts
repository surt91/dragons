/**
 * Echtzeit-Kampf mit Lebensleiste (design/vorschlaege/echtzeit-kampf.md, ADR 0061) – reine Logik ohne DOM.
 *
 * Prototyp: Turnier und Proben laufen weiter rundenweise (`kampf.ts`).
 *
 * Der Kampf läuft in festen Schritten (`KAMPF_ECHTZEIT.schritteJeSekunde`). Je Schritt darf jede Seite ein Kommando geben:
 * - **Angriff** (Vorstoß, Odem): Anlauf → Treffer → Nachlauf. Im Anlauf kann der Drache nichts anderes tun. Wie lange er
 *   dauert, hängt vom Verhältnis der Reflexe ab (`anlaufDauer`). Überschneiden sich zwei Anläufe, treffen beide.
 * - **Abwehr** (Ausweichen, Abwehr): wirkt ab dem Schritt des Kommandos, hält kurz, danach eine Sperre. Beim Treffer
 *   zählt, ob gerade die passende Haltung steht (`KAMPF_ECHTZEIT.konter`). Wer kontert, ist sofort wieder frei, der
 *   Angreifer bleibt länger offen.
 * - **Finte** (nur Piloten): Der Angriff schwenkt im Anlauf auf den anderen um. Danach zählt er wie neu begonnen.
 * - **Ruhiges Auge:** streckt für einige Sekunden die Anläufe des anderen, auch den laufenden; geht jederzeit.
 * - **Mut** ändert bei wenig Lebenspunkten, wie schnell sich die Kraft füllt (`aufbaeumen`).
 *
 * Alles ist deterministisch aus Aufgabe und Eingaben: Die App merkt sich nur angenommene Kommandos mit ihrem Schritt
 * (`Echtzeitzug`), der Kern spielt sie nach (`spieleNach`). Gegner geben ihre Kommandos über einen `Echtzeitpilot`, nach
 * denselben Regeln wie der Spieler.
 */
import { type Angriffskommando, KAMPF_ECHTZEIT, type Schutzkommando } from '../daten/minispiele.ts';
import type { Kommando } from '../daten/minispiele.ts';
import { erzeugeZufall } from '../../zufall.ts';
import type { Kampfwerte } from './kampf.ts';

// ---------------------------------------------------------------- Aufgabe und Zustand

export interface EchtzeitKaempfer {
  readonly werte: Kampfwerte;
  /** Reflexe 0–100 (`KAMPF_ECHTZEIT.reflexe`): bestimmen im Verhältnis zum anderen die Länge der Anläufe. */
  readonly reflexe: number;
  /** Wie oft er das Ruhige Auge einsetzen kann. */
  readonly auge: number;
  /** Neigung zu Finten 0–1 (nur für Piloten). */
  readonly finte: number;
}

export interface Echtzeitaufgabe {
  readonly seed: number;
  readonly eigen: EchtzeitKaempfer;
  /** `fuehrung` 0–1: wie schnell und richtig er reagiert und wie zügig er angreift. */
  readonly gegner: EchtzeitKaempfer & { readonly fuehrung: number };
}

export const KAMPFSEITEN = ['eigen', 'gegner'] as const;
export type Kampfseite = (typeof KAMPFSEITEN)[number];

export function andereSeite(s: Kampfseite): Kampfseite {
  switch (s) {
    case 'eigen': return 'gegner';
    case 'gegner': return 'eigen';
    default: return s satisfies never;
  }
}

/** Im Anlauf: ehrlich, eine Finte vor dem Umschwenken (im Schritt `wechsel`) oder schon umgeschwenkt. */
export type Finte = { readonly art: 'keine' } | { readonly art: 'geplant'; readonly wechsel: number } | { readonly art: 'umgeschwenkt' };

/** Was ein Drache gerade tut; `beginn` und `ende` in Schritten. */
export type Haltung =
  | { readonly art: 'frei' }
  | { readonly art: 'anlauf'; readonly kommando: Angriffskommando; readonly beginn: number; readonly ende: number; readonly finte: Finte }
  /** `matt`: Für das Manöver fehlte Kraft, es wirkt schwächer. */
  | { readonly art: 'schutz'; readonly kommando: Schutzkommando; readonly beginn: number; readonly ende: number; readonly matt: boolean }
  | { readonly art: 'nachlauf'; readonly beginn: number; readonly ende: number; readonly gekontert: boolean };

export interface EchtzeitSeite {
  readonly lp: number;
  readonly kraft: number;
  readonly haltung: Haltung;
  /** Bis zu diesem Schritt ist keine neue Abwehr möglich. */
  readonly sperreBis: number;
  readonly augeUebrig: number;
  /** Bis zu diesem Schritt wirkt sein Ruhiges Auge. */
  readonly augeBis: number;
}

/** Wie der Getroffene geantwortet hat. */
export type Antwort = 'gekontert' | 'falsch' | 'offen';

/** Ein Angriff hat sein Ziel erreicht. */
export interface Treffer {
  readonly schritt: number;
  readonly angreifer: Kampfseite;
  readonly kommando: Angriffskommando;
  readonly antwort: Antwort;
  readonly schaden: number;
}

export type Echtzeitsieger = Kampfseite | 'keiner';

export interface Echtzeitzustand {
  readonly schritt: number;
  readonly eigen: EchtzeitSeite;
  readonly gegner: EchtzeitSeite;
  /** Treffer dieses Schritts (höchstens einer je Seite). */
  readonly treffer: readonly Treffer[];
  readonly sieger: Echtzeitsieger | null;
}

/** Was der Spieler geben kann. */
export type Spielereingabe = Kommando | 'ruhigesAuge';
/** Was ein Pilot geben kann: dazu ein Angriff als Finte (`finte`: der gezeigte, getroffen wird mit dem anderen). */
export type Eingabe = Spielereingabe | { readonly finte: Angriffskommando };
export type Eingaben = Readonly<Record<Kampfseite, Eingabe | null>>;
export const KEINE_EINGABE: Eingaben = { eigen: null, gegner: null };

const schritte = (sekunden: number): number => Math.max(1, Math.round(sekunden * KAMPF_ECHTZEIT.schritteJeSekunde));
const klemme = (x: number, [unten, oben]: readonly [number, number]): number => Math.min(oben, Math.max(unten, x));

export function istAngriff(k: Kommando): k is Angriffskommando {
  switch (k) {
    case 'vorstoss': case 'odem': return true;
    case 'ausweichen': case 'abwehr': return false;
    default: return k satisfies never;
  }
}

export function andererAngriff(k: Angriffskommando): Angriffskommando {
  switch (k) {
    case 'vorstoss': return 'odem';
    case 'odem': return 'vorstoss';
    default: return k satisfies never;
  }
}

// ---------------------------------------------------------------- Rechnen

/** Länge eines Anlaufs in Schritten: kürzer gegen träge, länger gegen flinke Gegner. */
export function anlaufDauer(k: Angriffskommando, angreifer: EchtzeitKaempfer, verteidiger: EchtzeitKaempfer): number {
  const verhaeltnis = Math.max(1, verteidiger.reflexe) / Math.max(1, angreifer.reflexe);
  return schritte(KAMPF_ECHTZEIT.anlauf[k] * klemme(verhaeltnis ** KAMPF_ECHTZEIT.reflexwirkung.exponent, KAMPF_ECHTZEIT.reflexwirkung.grenzen));
}

/** Voller Schaden eines Angriffs, dem niemand etwas entgegensetzt. */
export function vollerSchaden(k: Angriffskommando, angreifer: EchtzeitKaempfer, ziel: EchtzeitKaempfer): number {
  const s = KAMPF_ECHTZEIT.schaden;
  return klemme(s.basis * (angreifer.werte[k] / Math.max(1, ziel.werte.abwehr)) ** s.exponent, s.grenzen);
}

function trefferAuf(k: Angriffskommando, angreifer: EchtzeitKaempfer, ziel: EchtzeitKaempfer, haltung: Haltung): Pick<Treffer, 'antwort' | 'schaden'> {
  const voll = vollerSchaden(k, angreifer, ziel);
  if (haltung.art !== 'schutz') return { antwort: 'offen', schaden: Math.round(voll) };
  if (KAMPF_ECHTZEIT.konter[k] !== haltung.kommando) return { antwort: 'falsch', schaden: Math.round(voll * KAMPF_ECHTZEIT.falscheAbwehr) };
  const rest = klemme(KAMPF_ECHTZEIT.rest.anteil * angreifer.werte[k] / Math.max(1, ziel.werte[haltung.kommando]), KAMPF_ECHTZEIT.rest.grenzen);
  return { antwort: 'gekontert', schaden: Math.max(1, Math.round(voll * rest * (haltung.matt ? KAMPF_ECHTZEIT.rest.matt : 1))) };
}

/** Wie viel schneller (über 1) oder langsamer sich die Kraft gerade füllt: der Mut bei wenig Lebenspunkten. */
export function aufbaeumen(k: EchtzeitKaempfer, lp: number): number {
  const A = KAMPF_ECHTZEIT.aufbaeumen;
  if (lp >= A.unter * k.werte.lp) return 1;
  return 1 + A.hoechstens * klemme((k.werte.mut - A.mitte) / A.spanne, [-1, 1]);
}

const kostenVon = (e: Kommando | { readonly finte: Angriffskommando }): number =>
  typeof e === 'string' ? KAMPF_ECHTZEIT.kosten[e] : KAMPF_ECHTZEIT.kosten[e.finte] + KAMPF_ECHTZEIT.finte.kosten;

/** Warum eine Eingabe gerade nicht geht; `null`, wenn sie geht. */
export function pruefeEingabe(z: Echtzeitzustand, seite: Kampfseite, k: Eingabe): 'vorbei' | 'beschaeftigt' | 'sperre' | 'kraft' | 'verbraucht' | null {
  const s = z[seite];
  if (z.sieger !== null) return 'vorbei';
  if (k === 'ruhigesAuge') return s.augeUebrig > 0 ? null : 'verbraucht';
  if (s.haltung.art !== 'frei') return 'beschaeftigt';
  if (typeof k !== 'string' || istAngriff(k)) return s.kraft + 1e-9 < kostenVon(k) ? 'kraft' : null;
  return z.schritt < s.sperreBis ? 'sperre' : null;
}

// ---------------------------------------------------------------- Ein Schritt

export function beginneEchtzeit(a: Echtzeitaufgabe): Echtzeitzustand {
  const seite = (k: EchtzeitKaempfer): EchtzeitSeite => ({ lp: k.werte.lp, kraft: k.werte.kraft, haltung: { art: 'frei' }, sperreBis: 0, augeUebrig: k.auge, augeBis: 0 });
  return { schritt: 0, eigen: seite(a.eigen), gegner: seite(a.gegner), treffer: [], sieger: null };
}

const gestreckt = (dauer: number): number => Math.round(dauer * KAMPF_ECHTZEIT.auge.faktor);

/** Anlauf ab jetzt; gegen ein wirkendes Ruhiges Auge dauert er länger. */
function anlauf(a: Echtzeitaufgabe, z: Echtzeitzustand, seite: Kampfseite, kommando: Angriffskommando, istFinte: boolean, augeBis: number): Haltung {
  const normal = anlaufDauer(kommando, a[seite], a[andereSeite(seite)]);
  const dauer = z.schritt < augeBis ? gestreckt(normal) : normal;
  return {
    art: 'anlauf', kommando, beginn: z.schritt, ende: z.schritt + dauer,
    finte: istFinte ? { art: 'geplant', wechsel: z.schritt + Math.round(KAMPF_ECHTZEIT.finte.ab * dauer) } : { art: 'keine' },
  };
}

/** Eingabe annehmen (geprüft): Kraft zahlen und die Haltung einnehmen. */
function mitEingabe(a: Echtzeitaufgabe, z: Echtzeitzustand, seite: Kampfseite, k: Eingabe | null, augeDesAnderen: number): EchtzeitSeite {
  const s = z[seite];
  if (k === null || k === 'ruhigesAuge' || pruefeEingabe(z, seite, k) !== null) return s;
  const kosten = kostenVon(k);
  const kraft = Math.max(0, s.kraft - kosten);
  if (typeof k !== 'string') return { ...s, kraft, haltung: anlauf(a, z, seite, k.finte, true, augeDesAnderen) };
  if (istAngriff(k)) return { ...s, kraft, haltung: anlauf(a, z, seite, k, false, augeDesAnderen) };
  return { ...s, kraft, haltung: { art: 'schutz', kommando: k, beginn: z.schritt, ende: z.schritt + schritte(KAMPF_ECHTZEIT.halten[k]), matt: s.kraft + 1e-9 < kosten } };
}

/** Ruhiges Auge öffnen: Es wirkt sofort, auch auf den Anlauf, der gerade läuft. */
function mitAuge(z: Echtzeitzustand, eingaben: Eingaben): Echtzeitzustand {
  let neu = z;
  for (const seite of KAMPFSEITEN) {
    if (eingaben[seite] !== 'ruhigesAuge' || pruefeEingabe(z, seite, 'ruhigesAuge') !== null) continue;
    const ziel = andereSeite(seite);
    const h = neu[ziel].haltung;
    const spaeter = (schritt: number): number => z.schritt + gestreckt(schritt - z.schritt);
    neu = {
      ...neu,
      [seite]: { ...neu[seite], augeUebrig: neu[seite].augeUebrig - 1, augeBis: z.schritt + schritte(KAMPF_ECHTZEIT.auge.dauer) },
      [ziel]: h.art !== 'anlauf' ? neu[ziel] : {
        ...neu[ziel], haltung: { ...h, ende: spaeter(h.ende), finte: h.finte.art === 'geplant' ? { art: 'geplant', wechsel: spaeter(h.finte.wechsel) } : h.finte },
      },
    };
  }
  return neu;
}

/** Eine geplante Finte schwenkt um: Der andere Angriff beginnt, mit weniger Anlauf, aber nie zu kurz zum Reagieren. */
function mitUmschwenken(a: Echtzeitaufgabe, seite: Kampfseite, s: EchtzeitSeite, jetzt: number, augeBis: number): EchtzeitSeite {
  const h = s.haltung;
  if (h.art !== 'anlauf' || h.finte.art !== 'geplant' || jetzt < h.finte.wechsel) return s;
  const kommando = andererAngriff(h.kommando);
  const F = KAMPF_ECHTZEIT.finte;
  const normal = Math.max(schritte(F.mindestens), Math.round(F.rest * anlaufDauer(kommando, a[seite], a[andereSeite(seite)])));
  return { ...s, haltung: { art: 'anlauf', kommando, beginn: jetzt, ende: jetzt + (jetzt < augeBis ? gestreckt(normal) : normal), finte: { art: 'umgeschwenkt' } } };
}

/** Kraft füllt sich laufend, nur nicht im eigenen Anlauf; abgelaufene Haltungen enden. */
function mitZeit(k: EchtzeitKaempfer, s: EchtzeitSeite, jetzt: number): EchtzeitSeite {
  const kraft = s.haltung.art === 'anlauf' ? s.kraft
    : Math.min(k.werte.kraft, s.kraft + KAMPF_ECHTZEIT.nachfuellen * k.werte.erholung * aufbaeumen(k, s.lp) / KAMPF_ECHTZEIT.schritteJeSekunde);
  switch (s.haltung.art) {
    case 'frei': case 'anlauf': return { ...s, kraft };
    case 'schutz': return jetzt < s.haltung.ende ? { ...s, kraft } : { ...s, kraft, haltung: { art: 'frei' }, sperreBis: jetzt + schritte(KAMPF_ECHTZEIT.sperre) };
    case 'nachlauf': return jetzt < s.haltung.ende ? { ...s, kraft } : { ...s, kraft, haltung: { art: 'frei' } };
    default: return s.haltung satisfies never;
  }
}

function siegerNach(a: Echtzeitaufgabe, eigen: number, gegner: number, schritt: number): Echtzeitsieger | null {
  if (eigen <= 0 && gegner <= 0) return 'keiner';
  if (eigen <= 0) return 'gegner';
  if (gegner <= 0) return 'eigen';
  if (schritt < schritte(KAMPF_ECHTZEIT.hoechstdauer)) return null;
  const e = eigen / a.eigen.werte.lp, g = gegner / a.gegner.werte.lp;
  return e === g ? 'keiner' : e > g ? 'eigen' : 'gegner';
}

/** Ein Schritt (rein). Beide Angriffe eines Schritts treffen gegen den Stand davor, die Reihenfolge der Seiten zählt also nicht. */
export function echtzeitSchritt(a: Echtzeitaufgabe, vorher: Echtzeitzustand, eingaben: Eingaben): Echtzeitzustand {
  if (vorher.sieger !== null) return vorher.treffer.length === 0 ? vorher : { ...vorher, treffer: [] };
  const jetzt = vorher.schritt + 1;
  const z = mitAuge(vorher, eingaben);
  const mit = {
    eigen: mitUmschwenken(a, 'eigen', mitEingabe(a, z, 'eigen', eingaben.eigen, z.gegner.augeBis), jetzt, z.gegner.augeBis),
    gegner: mitUmschwenken(a, 'gegner', mitEingabe(a, z, 'gegner', eingaben.gegner, z.eigen.augeBis), jetzt, z.eigen.augeBis),
  };
  const treffer: Treffer[] = [];
  for (const seite of KAMPFSEITEN) {
    const h = mit[seite].haltung;
    if (h.art !== 'anlauf' || jetzt < h.ende) continue;
    const ziel = andereSeite(seite);
    treffer.push({ schritt: jetzt, angreifer: seite, kommando: h.kommando, ...trefferAuf(h.kommando, a[seite], a[ziel], mit[ziel].haltung) });
  }
  const nach = { eigen: mitZeit(a.eigen, mit.eigen, jetzt), gegner: mitZeit(a.gegner, mit.gegner, jetzt) };
  for (const t of treffer) {
    const ziel = andereSeite(t.angreifer);
    const gekontert = t.antwort === 'gekontert';
    nach[t.angreifer] = {
      ...nach[t.angreifer],
      haltung: { art: 'nachlauf', beginn: jetzt, ende: jetzt + schritte(gekontert ? KAMPF_ECHTZEIT.nachlauf.gekontert : KAMPF_ECHTZEIT.nachlauf.normal), gekontert },
    };
    nach[ziel] = { ...nach[ziel], lp: Math.max(0, nach[ziel].lp - t.schaden), ...(gekontert ? { haltung: { art: 'frei' as const }, sperreBis: jetzt } : {}) };
  }
  return { schritt: jetzt, ...nach, treffer, sieger: siegerNach(a, nach.eigen.lp, nach.gegner.lp, jetzt) };
}

// ---------------------------------------------------------------- Piloten

/** Gibt je Schritt eine Eingabe oder `null`. Hat ein eigenes Gedächtnis: je Kampf neu erzeugen und jeden Schritt einmal fragen. */
export type Echtzeitpilot = (z: Echtzeitzustand) => Eingabe | null;

/**
 * Simulierter Kämpfer: Er sieht nur Haltungen, die auch der Spieler sieht, reagiert mit Verzögerung und irrt sich
 * (`KAMPF_ECHTZEIT.pilot`, je nach Führungsgüte).
 */
export function erzeugeEchtzeitpilot(a: Echtzeitaufgabe, seite: Kampfseite, fuehrung: number, seed: number): Echtzeitpilot {
  const zufall = erzeugeZufall(seed >>> 0);
  const P = KAMPF_ECHTZEIT.pilot;
  const p = klemme(fuehrung, [0, 1]);
  const linear = ([grund, je]: readonly [number, number]): number => grund + je * p;
  const werte = a[seite].werte;
  const gewicht = { vorstoss: werte.vorstoss ** P.vorliebe, odem: werte.odem ** P.vorliebe };
  let gesehen = -1;
  let abwehr: { readonly ab: number; readonly bis: number; readonly kommando: Schutzkommando } | null = null;
  let angriffAb = schritte(P.auftakt + zufall.zahl());
  let vorher: Haltung['art'] = 'frei';
  let angriffe = 0, gekontert = 0;
  /** Der nächste Angriff, schon beschlossen: Für eine Finte wartet er, bis auch deren Kraft reicht. */
  let geplant: Eingabe | null = null;
  /** Finte oder ehrlicher Angriff: Wer oft gekontert wird, täuscht öfter. */
  const planen = (): Eingabe => {
    const k = zufall.zahl() * (gewicht.vorstoss + gewicht.odem) < gewicht.vorstoss ? 'vorstoss' : 'odem';
    const neigung = a[seite].finte * klemme(linear(P.finte.fuehrung), [0, 1]) * (1 + P.finte.jeKonter * (angriffe === 0 ? 0 : gekontert / angriffe));
    return zufall.zahl() < Math.min(P.finte.hoechstens, neigung) ? { finte: andererAngriff(k) } : k;
  };
  return (z) => {
    const ich = z[seite], er = z[andereSeite(seite)].haltung;
    for (const t of z.treffer) {
      if (t.angreifer !== seite) continue;
      angriffe++;
      if (t.antwort === 'gekontert') gekontert++;
    }
    if (ich.augeUebrig > 0 && ich.lp < P.augeUnter * a[seite].werte.lp && pruefeEingabe(z, seite, 'ruhigesAuge') === null) return 'ruhigesAuge';
    if (vorher === 'nachlauf' && ich.haltung.art === 'frei') angriffAb = z.schritt + schritte(P.pause.min + zufall.zahl() * linear(P.pause.spanne));
    vorher = ich.haltung.art;
    if (er.art === 'anlauf' && er.beginn !== gesehen) {
      gesehen = er.beginn;
      const reaktion = Math.max(P.reaktion.min, linear(P.reaktion.mittel) + P.reaktion.streuung * zufall.gauss());
      const bemerkt = zufall.zahl() < linear(P.aufmerksam);
      const richtig = zufall.zahl() < linear(P.richtig);
      const passend = KAMPF_ECHTZEIT.konter[er.kommando];
      const falsch: Schutzkommando = passend === 'abwehr' ? 'ausweichen' : 'abwehr';
      // Nicht zu früh: Die Haltung muss den Treffer noch erleben
      abwehr = bemerkt ? { ab: Math.max(er.beginn + schritte(reaktion), er.ende - schritte(P.vorhalt)), bis: er.ende, kommando: richtig ? passend : falsch } : null;
    }
    if (abwehr && z.schritt >= abwehr.bis) abwehr = null;
    if (ich.haltung.art !== 'frei') return null;
    if (abwehr) {
      if (z.schritt < abwehr.ab || pruefeEingabe(z, seite, abwehr.kommando) !== null) return null;
      const k = abwehr.kommando;
      abwehr = null;
      return k;
    }
    // Den offenen Angreifer nach einem Konter sofort bestrafen
    const chance = er.art === 'nachlauf' && er.gekontert;
    if (z.schritt < angriffAb && !chance) return null;
    geplant ??= planen();
    // Die Gelegenheit nach einem Konter nutzt er ohne Umweg
    const wahl = chance && typeof geplant !== 'string' ? andererAngriff(geplant.finte) : geplant;
    if (pruefeEingabe(z, seite, wahl) !== null) return null;
    geplant = null;
    return wahl;
  };
}

/** Der Pilot des Gegners einer Aufgabe (fest aus dem Seed). */
export function gegnerPilot(a: Echtzeitaufgabe): Echtzeitpilot {
  return erzeugeEchtzeitpilot(a, 'gegner', a.gegner.fuehrung, a.seed ^ 0x65636874);
}

// ---------------------------------------------------------------- Ganze Kämpfe

/** Eine angenommene Eingabe des Spielers und der Schritt, in dem er sie gab. */
export interface Echtzeitzug {
  readonly schritt: number;
  readonly eingabe: Spielereingabe;
}

/** Kampf bis zum Ende mit zwei Piloten. */
export function spieleEchtzeit(a: Echtzeitaufgabe, eigen: Echtzeitpilot, gegner: Echtzeitpilot, beiSchritt?: (z: Echtzeitzustand) => void): Echtzeitzustand {
  let z = beginneEchtzeit(a);
  while (z.sieger === null) {
    z = echtzeitSchritt(a, z, { eigen: eigen(z), gegner: gegner(z) });
    beiSchritt?.(z);
  }
  return z;
}

/** Spielt die Kommandos des Spielers nach; danach steht sein Drache nur noch da. */
export function spieleNach(a: Echtzeitaufgabe, zuege: readonly Echtzeitzug[]): Echtzeitzustand {
  const jeSchritt = new Map(zuege.map((x) => [x.schritt, x.eingabe]));
  return spieleEchtzeit(a, (z) => jeSchritt.get(z.schritt) ?? null, gegnerPilot(a));
}
