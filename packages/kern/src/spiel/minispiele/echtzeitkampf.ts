/**
 * Echtzeit-Kampf mit Lebensleiste (design/vorschlaege/echtzeit-kampf.md, ADR 0061) – reine Logik ohne DOM.
 *
 * So laufen Kampfturnier und Abenteuerproben; die Kampfliga kämpft rundenweise um Bänder (`kampf.ts`).
 *
 * Der Kampf läuft in festen Schritten (`KAMPF_ECHTZEIT.schritteJeSekunde`). Je Schritt darf jede Seite ein Kommando geben:
 * - **Angriff** (Vorstoß, Odem): Anlauf → Treffer → Nachlauf. Im Anlauf kann der Drache nichts anderes tun. Wie lange er
 *   dauert, hängt vom Verhältnis der Reflexe ab (`anlaufDauer`). Überschneiden sich zwei Anläufe, treffen beide.
 * - **Abwehr** (Ausweichen, Abwehr): wirkt ab dem Schritt des Kommandos, hält kurz, danach eine Sperre. Beim Treffer
 *   zählt, ob gerade die passende Haltung steht (`KAMPF_ECHTZEIT.konter`). Wer kontert, ist sofort wieder frei, der
 *   Angreifer bleibt länger offen.
 * - **Finte:** Der Anlauf bricht ab, ohne zu treffen; danach ist der Angreifer kurz offen. Wer dagegen abwehrt, ist getäuscht
 *   und kann (je nach Seite) länger nicht mehr abwehren. Piloten beschließen sie vorher, der Spieler bricht mit einer Abwehrtaste ab.
 * - **Ruhiges Auge:** streckt für einige Sekunden die Anläufe des anderen, auch den laufenden; geht jederzeit.
 * - **Mut** ändert bei wenig Lebenspunkten, wie schnell sich die Kraft füllt (`aufbaeumen`).
 *
 * Alles ist deterministisch aus Aufgabe und Eingaben: Die App merkt sich nur angenommene Kommandos mit ihrem Schritt
 * (`Echtzeitzug`), der Kern spielt sie nach (`spieleNach`). Gegner geben ihre Kommandos über einen `Echtzeitpilot`, nach
 * denselben Regeln wie der Spieler.
 */
import { type Angriffskommando, KAMPF_ECHTZEIT, KAMPF_PUNKTE, KOMMANDOS, type Kommando, type Schutzkommando } from '../daten/minispiele.ts';
import { erzeugeZufall } from '../../zufall.ts';
import { Spielfehler } from '../typen.ts';
import { P_SAUBER } from './fuehrung.ts';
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
  /** Kraft je Kommando (nach Techniken). */
  readonly kosten: Readonly<Record<Kommando, number>>;
  /** Fällt er auf eine Finte herein, ist er länger ohne Abwehr (`KAMPF_ECHTZEIT.sperre.getaeuscht`). */
  readonly buesst: boolean;
}

export interface Echtzeitaufgabe {
  readonly art: 'ko';
  readonly seed: number;
  readonly eigen: EchtzeitKaempfer;
  /** `fuehrung` 0–1: wie schnell und richtig er reagiert und wie zügig er angreift. */
  readonly gegner: EchtzeitKaempfer & { readonly fuehrung: number };
  /** Zweispieler-Übungskampf: Auch der Gegner folgt Eingaben statt seinem Piloten. */
  readonly zweispieler?: true;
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

/** Was ein Drache gerade tut; `beginn` und `ende` in Schritten. */
export type Haltung =
  | { readonly art: 'frei' }
  | { readonly art: 'anlauf'; readonly kommando: Angriffskommando; readonly beginn: number; readonly ende: number; /** Finte: In diesem Schritt bricht er ab. */ readonly abbruch: number | null }
  /** Nach einer Finte mit `kommando`: kurz offen. */
  | { readonly art: 'abbruch'; readonly kommando: Angriffskommando; readonly beginn: number; readonly ende: number }
  /** `matt`: Für das Manöver fehlte Kraft, es wirkt schwächer. `getaeuscht`: Der andere hat dabei eine Finte abgebrochen. */
  | { readonly art: 'schutz'; readonly kommando: Schutzkommando; readonly beginn: number; readonly ende: number; readonly matt: boolean; readonly getaeuscht: boolean }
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

/** Was der Spieler geben kann. Eine Abwehr im eigenen Anlauf macht aus ihm eine Finte (`istAbbruch`). */
export type Spielereingabe = Kommando | 'ruhigesAuge';
/** Was ein Pilot geben kann: dazu eine Finte (`finte`: der gezeigte Angriff). */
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

function kostenVon(k: EchtzeitKaempfer, e: Kommando | { readonly finte: Angriffskommando }): number {
  return typeof e === 'string' ? k.kosten[e] : Math.min(k.kosten[e.finte], KAMPF_ECHTZEIT.finte.kosten);
}

/** Bricht diese Eingabe den eigenen Anlauf ab? Das geht nur in seinem ersten Teil (`KAMPF_ECHTZEIT.finte.ab`). */
export function istAbbruch(z: Echtzeitzustand, seite: Kampfseite, k: Eingabe): boolean {
  const h = z[seite].haltung;
  return typeof k === 'string' && k !== 'ruhigesAuge' && !istAngriff(k)
    && h.art === 'anlauf' && h.abbruch === null && z.schritt - h.beginn <= KAMPF_ECHTZEIT.finte.ab * (h.ende - h.beginn);
}

/** Warum eine Eingabe gerade nicht geht; `null`, wenn sie geht. */
export function pruefeEingabe(
  a: Echtzeitaufgabe, z: Echtzeitzustand, seite: Kampfseite, k: Eingabe,
): 'vorbei' | 'beschaeftigt' | 'sperre' | 'kraft' | 'verbraucht' | null {
  const s = z[seite];
  if (z.sieger !== null) return 'vorbei';
  if (k === 'ruhigesAuge') return s.augeUebrig > 0 ? null : 'verbraucht';
  if (istAbbruch(z, seite, k)) return null;
  if (s.haltung.art !== 'frei') return 'beschaeftigt';
  if (typeof k !== 'string' || istAngriff(k)) return s.kraft + 1e-9 < kostenVon(a[seite], k) ? 'kraft' : null;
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
    abbruch: istFinte ? z.schritt + Math.round(KAMPF_ECHTZEIT.finte.ab * dauer) : null,
  };
}

const abbruch = (kommando: Angriffskommando, beginn: number): Haltung => ({ art: 'abbruch', kommando, beginn, ende: beginn + schritte(KAMPF_ECHTZEIT.finte.offen) });

/** Eingabe annehmen (geprüft): Kraft zahlen und die Haltung einnehmen. */
function mitEingabe(a: Echtzeitaufgabe, z: Echtzeitzustand, seite: Kampfseite, k: Eingabe | null, augeDesAnderen: number): EchtzeitSeite {
  const s = z[seite];
  if (k === null || k === 'ruhigesAuge' || pruefeEingabe(a, z, seite, k) !== null) return s;
  if (istAbbruch(z, seite, k) && s.haltung.art === 'anlauf') {
    // Bezahlt ist schon der ganze Angriff; was eine Finte weniger kostet, kommt zurück
    const zurueck = kostenVon(a[seite], s.haltung.kommando) - kostenVon(a[seite], { finte: s.haltung.kommando });
    return { ...s, kraft: Math.min(a[seite].werte.kraft, s.kraft + zurueck), haltung: abbruch(s.haltung.kommando, z.schritt) };
  }
  const kosten = kostenVon(a[seite], k);
  const kraft = Math.max(0, s.kraft - kosten);
  if (typeof k !== 'string') return { ...s, kraft, haltung: anlauf(a, z, seite, k.finte, true, augeDesAnderen) };
  if (istAngriff(k)) return { ...s, kraft, haltung: anlauf(a, z, seite, k, false, augeDesAnderen) };
  return { ...s, kraft, haltung: { art: 'schutz', kommando: k, beginn: z.schritt, ende: z.schritt + schritte(KAMPF_ECHTZEIT.halten[k]), matt: s.kraft + 1e-9 < kosten, getaeuscht: false } };
}

/** Ruhiges Auge öffnen: Es wirkt sofort, auch auf den Anlauf, der gerade läuft. */
function mitAuge(a: Echtzeitaufgabe, z: Echtzeitzustand, eingaben: Eingaben): Echtzeitzustand {
  let neu = z;
  for (const seite of KAMPFSEITEN) {
    if (eingaben[seite] !== 'ruhigesAuge' || pruefeEingabe(a, z, seite, 'ruhigesAuge') !== null) continue;
    const ziel = andereSeite(seite);
    const h = neu[ziel].haltung;
    const spaeter = (schritt: number): number => z.schritt + gestreckt(schritt - z.schritt);
    neu = {
      ...neu,
      [seite]: { ...neu[seite], augeUebrig: neu[seite].augeUebrig - 1, augeBis: z.schritt + schritte(KAMPF_ECHTZEIT.auge.dauer) },
      [ziel]: h.art !== 'anlauf' ? neu[ziel] : {
        ...neu[ziel], haltung: { ...h, ende: spaeter(h.ende), abbruch: h.abbruch === null ? null : spaeter(h.abbruch) },
      },
    };
  }
  return neu;
}

/** Eine Finte bricht ab, sobald ihr Schritt gekommen ist. */
function mitAbbruch(s: EchtzeitSeite, jetzt: number): EchtzeitSeite {
  const h = s.haltung;
  if (h.art !== 'anlauf' || h.abbruch === null || jetzt < h.abbruch) return s;
  return { ...s, haltung: abbruch(h.kommando, jetzt) };
}

/** Wer seine Abwehr hält, während der andere eine Finte abbricht, ist getäuscht. */
function mitTaeuschung(s: EchtzeitSeite, er: Haltung): EchtzeitSeite {
  return s.haltung.art === 'schutz' && er.art === 'abbruch' && !s.haltung.getaeuscht ? { ...s, haltung: { ...s.haltung, getaeuscht: true } } : s;
}

/** So viele Schritte geht nach dieser Abwehr, wenn sie nichts gekontert hat, keine neue. */
export function sperreNach(h: Extract<Haltung, { art: 'schutz' }>, k: Pick<EchtzeitKaempfer, 'buesst'>): number {
  return schritte(h.getaeuscht && k.buesst ? KAMPF_ECHTZEIT.sperre.getaeuscht : KAMPF_ECHTZEIT.sperre.normal);
}

/** Kraft füllt sich laufend, nur nicht im eigenen Anlauf; abgelaufene Haltungen enden. */
function mitZeit(k: EchtzeitKaempfer, s: EchtzeitSeite, jetzt: number): EchtzeitSeite {
  const kraft = s.haltung.art === 'anlauf' ? s.kraft
    : Math.min(k.werte.kraft, s.kraft + KAMPF_ECHTZEIT.nachfuellen * k.werte.erholung * aufbaeumen(k, s.lp) / KAMPF_ECHTZEIT.schritteJeSekunde);
  switch (s.haltung.art) {
    case 'frei': case 'anlauf': return { ...s, kraft };
    case 'schutz': return jetzt < s.haltung.ende ? { ...s, kraft } : { ...s, kraft, haltung: { art: 'frei' }, sperreBis: jetzt + sperreNach(s.haltung, k) };
    case 'nachlauf': case 'abbruch': return jetzt < s.haltung.ende ? { ...s, kraft } : { ...s, kraft, haltung: { art: 'frei' } };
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
  const z = mitAuge(a, vorher, eingaben);
  const bewegt = {
    eigen: mitAbbruch(mitEingabe(a, z, 'eigen', eingaben.eigen, z.gegner.augeBis), jetzt),
    gegner: mitAbbruch(mitEingabe(a, z, 'gegner', eingaben.gegner, z.eigen.augeBis), jetzt),
  };
  const mit = { eigen: mitTaeuschung(bewegt.eigen, bewegt.gegner.haltung), gegner: mitTaeuschung(bewegt.gegner, bewegt.eigen.haltung) };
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
  let abwehr: { readonly ab: number; readonly bis: number; readonly kommando: Schutzkommando; readonly voreilig: boolean } | null = null;
  /** Anläufe und Finten des anderen, die er gesehen hat. */
  let anlaeufe = 0, finten = 0;
  let erVorher: Haltung['art'] = 'frei';
  let angriffAb = schritte(P.auftakt + zufall.zahl());
  let vorher: Haltung['art'] = 'frei';
  let angriffe = 0, gekontert = 0;
  /** Der nächste Angriff, schon beschlossen; `finte`: Vorher täuscht er mit diesem an. */
  let geplant: { readonly angriff: Angriffskommando; readonly finte: Angriffskommando | null } | null = null;
  const waehle = (): Angriffskommando => (zufall.zahl() * (gewicht.vorstoss + gewicht.odem) < gewicht.vorstoss ? 'vorstoss' : 'odem');
  /** Wer oft gekontert wird, täuscht öfter. */
  const planen = (): NonNullable<typeof geplant> => {
    const neigung = a[seite].finte * klemme(linear(P.finte.fuehrung), [0, 1]) * (1 + P.finte.jeKonter * (angriffe === 0 ? 0 : gekontert / angriffe));
    return { angriff: waehle(), finte: zufall.zahl() < Math.min(P.finte.hoechstens, neigung) ? waehle() : null };
  };
  return (z) => {
    const ich = z[seite], er = z[andereSeite(seite)].haltung;
    for (const t of z.treffer) {
      if (t.angreifer !== seite) continue;
      angriffe++;
      if (t.antwort === 'gekontert') gekontert++;
    }
    if (ich.augeUebrig > 0 && ich.lp < P.augeUnter * a[seite].werte.lp && pruefeEingabe(a, z, seite, 'ruhigesAuge') === null) return 'ruhigesAuge';
    if (vorher === 'nachlauf' && ich.haltung.art === 'frei') angriffAb = z.schritt + schritte(P.pause.min + zufall.zahl() * linear(P.pause.spanne));
    // Der echte Angriff folgt der Finte auf dem Fuß
    if (vorher === 'abbruch' && ich.haltung.art === 'frei') angriffAb = z.schritt;
    vorher = ich.haltung.art;
    if (er.art === 'abbruch' && erVorher !== 'abbruch') finten++;
    erVorher = er.art;
    if (er.art === 'anlauf' && er.beginn !== gesehen) {
      gesehen = er.beginn;
      const reaktion = Math.max(P.reaktion.min, linear(P.reaktion.mittel) + P.reaktion.streuung * zufall.gauss());
      const bemerkt = zufall.zahl() < linear(P.aufmerksam);
      const richtig = zufall.zahl() < linear(P.richtig);
      const passend = KAMPF_ECHTZEIT.konter[er.kommando];
      const falsch: Schutzkommando = passend === 'abwehr' ? 'ausweichen' : 'abwehr';
      const voreilig = zufall.zahl() < linear(P.voreilig.anteil) * (1 - finten / (anlaeufe + 1));
      anlaeufe++;
      const kommando = richtig ? passend : falsch;
      // Nicht zu früh: Die Haltung muss den Treffer noch erleben
      const vorhalt = voreilig ? KAMPF_ECHTZEIT.halten[kommando] - P.voreilig.luft : P.vorhalt;
      abwehr = bemerkt ? { ab: Math.max(er.beginn + schritte(reaktion), er.ende - schritte(vorhalt)), bis: er.ende, kommando, voreilig } : null;
    }
    if (abwehr && (z.schritt >= abwehr.bis || (er.art === 'abbruch' && !abwehr.voreilig))) abwehr = null;
    if (ich.haltung.art !== 'frei') return null;
    if (abwehr) {
      if (z.schritt < abwehr.ab || pruefeEingabe(a, z, seite, abwehr.kommando) !== null) return null;
      const k = abwehr.kommando;
      abwehr = null;
      return k;
    }
    // Den offenen Angreifer nach einem Konter sofort bestrafen
    const chance = er.art === 'nachlauf' && er.gekontert;
    if (z.schritt < angriffAb && !chance) return null;
    geplant ??= planen();
    // Die Gelegenheit nach einem Konter nutzt er ohne Umweg
    if (geplant.finte !== null && !chance) {
      const finte = { finte: geplant.finte };
      // Er täuscht nur, wenn die Kraft auch für den Angriff danach reicht
      if (ich.kraft < kostenVon(a[seite], finte) + kostenVon(a[seite], geplant.angriff) || pruefeEingabe(a, z, seite, finte) !== null) return null;
      geplant = { ...geplant, finte: null };
      return finte;
    }
    const angriff = geplant.angriff;
    if (pruefeEingabe(a, z, seite, angriff) !== null) return null;
    geplant = null;
    return angriff;
  };
}

/** Der Pilot des Gegners einer Aufgabe (fest aus dem Seed). */
export function gegnerPilot(a: Echtzeitaufgabe): Echtzeitpilot {
  return erzeugeEchtzeitpilot(a, 'gegner', a.gegner.fuehrung, a.seed ^ 0x65636874);
}

// ---------------------------------------------------------------- Ganze Kämpfe

/** Eine Eingabe des Spielers und der Schritt, in dem er sie gab; `gegner`: vom zweiten Spieler. */
export interface Echtzeitzug {
  readonly schritt: number;
  readonly eingabe: Spielereingabe;
  readonly gegner?: true;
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

const EINGABEN: readonly unknown[] = [...KOMMANDOS, 'ruhigesAuge'];

/** Prüft die Form einer Eingabeliste; Grund oder `null`. Was im Kampf gerade nicht geht, verfällt beim Nachspielen. */
export function pruefeEingaben(a: Echtzeitaufgabe, eingaben: unknown): string | null {
  if (!Array.isArray(eingaben)) return 'Die Eingaben fehlen.';
  let zuletzt = 0;
  for (const x of eingaben) {
    if (typeof x !== 'object' || x === null || !('eingabe' in x) || !EINGABEN.includes(x.eingabe)) return 'Unbekannte Eingabe.';
    if (!('schritt' in x) || !Number.isInteger(x.schritt) || (x.schritt as number) < zuletzt) return 'Die Eingaben sind nicht in der Reihenfolge des Kampfs.';
    zuletzt = x.schritt as number;
    if ('gegner' in x && x.gegner !== undefined && (x.gegner !== true || !a.zweispieler)) return 'Der Gegner kämpft hier selbst.';
  }
  return zuletzt > schritte(KAMPF_ECHTZEIT.hoechstdauer) ? 'So lange dauert kein Kampf.' : null;
}

/** Spielt die Eingaben nach (wirft bei ungültiger Liste); danach steht ein geführter Drache nur noch da. */
export function spieleNach(a: Echtzeitaufgabe, zuege: readonly Echtzeitzug[]): Echtzeitzustand {
  const grund = pruefeEingaben(a, zuege);
  if (grund) throw new Spielfehler('ungueltigeWertung', grund);
  const nach = (gegner: boolean): Echtzeitpilot => {
    const jeSchritt = new Map(zuege.filter((x) => Boolean(x.gegner) === gegner).map((x) => [x.schritt, x.eingabe]));
    return (z) => jeSchritt.get(z.schritt) ?? null;
  };
  return spieleEchtzeit(a, nach(false), a.zweispieler ? nach(true) : gegnerPilot(a));
}

/** Wertung beider Seiten (`kampfwertung`): Schaden und Rest-LP, dazu der Sieg. */
export function echtzeitWertung(a: Echtzeitaufgabe, z: Echtzeitzustand): { readonly eigen: number; readonly gegner: number } {
  const W = KAMPF_ECHTZEIT.wertung;
  const rest = { eigen: z.eigen.lp / a.eigen.werte.lp, gegner: z.gegner.lp / a.gegner.werte.lp };
  const wertung = (s: Kampfseite): number =>
    Math.round((1 - rest[andereSeite(s)]) * W.schadenAnteil + rest[s] * W.restLpAnteil) + (z.sieger === s ? KAMPF_PUNKTE.sieg : 0);
  return { eigen: wertung('eigen'), gegner: wertung('gegner') };
}

/** Ein Kampf, den ein Pilot der Führungsgüte p für den Spieler führt (Personal, Assistenzmodus, allein im Abenteuer). */
export function echtzeitBeiP(a: Echtzeitaufgabe, p: number, seed = a.seed): Echtzeitzustand {
  return spieleEchtzeit(a, erzeugeEchtzeitpilot(a, 'eigen', p, seed), gegnerPilot(a));
}

/** Die Eingaben eines so geführten Kampfs (Testmodus, Prüfungen): `spieleNach` gibt damit denselben Kampf. */
export function echtzeitEingaben(a: Echtzeitaufgabe, p: number, seed = a.seed): Echtzeitzug[] {
  const pilot = erzeugeEchtzeitpilot(a, 'eigen', p, seed);
  const zuege: Echtzeitzug[] = [];
  spieleEchtzeit(a, (z) => {
    const eingabe = pilot(z);
    if (typeof eingabe === 'string') zuege.push({ schritt: z.schritt, eingabe });
    return eingabe;
  }, gegnerPilot(a));
  return zuege;
}

const BEZUGSKAEMPFE = 5;

/** Bezugswertungen: schwache, saubere und bestmögliche Führung, je die mittlere aus mehreren Kämpfen (ein einzelner schwankt stark). */
export function echtzeitBezug(a: Echtzeitaufgabe): { readonly null: number; readonly sauber: number; readonly ideal: number } {
  const mittlere = (p: number): number => {
    const werte = Array.from({ length: BEZUGSKAEMPFE }, (_, i) => echtzeitWertung(a, echtzeitBeiP(a, p, a.seed + i)).eigen).sort((x, y) => x - y);
    return werte[(BEZUGSKAEMPFE - 1) / 2]!;
  };
  const sauber = mittlere(P_SAUBER);
  return { null: Math.min(sauber, mittlere(0)), sauber, ideal: Math.max(sauber, mittlere(1)) };
}
