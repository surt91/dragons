/**
 * „Karte lesen“ – das Minispiel der Schatzsuchen, reine Logik ohne DOM (design/systeme/abenteuer.md, vorläufig).
 *
 * Eine gezeichnete Karte aus Feldern mit Gelände (Wiese, Wald, Fels …) und einigen Landmarken (Eiche, Brunnen, Turm …).
 * Dazu kommen Hinweise in Worten, gesammelt auf der Schatzsuche: „Der Schatz liegt im Sand.“, „… gleich neben dem
 * Wrack.“, „… nördlich des Pfahls.“ Der Spieler liest die Karte, wählt in Ruhe ein Feld und gräbt dort – mit der Maus
 * (Feld anklicken) oder der Tastatur (Pfeile, Eingabe). Kein Zeitdruck. Er kann Felder für sich durchstreichen.
 *
 * - **Mehr Hinweise machen die Stelle eindeutiger:** Mit allen Hinweisen passt genau ein Feld, mit den sicheren allein
 *   (ohne die zusätzlichen aus Gerüchten) mehrere (`KARTE_LESEN.ohneZusatzHoechstens`).
 * - **Der Drache hilft:** Seine Spürnase (Intelligenz) schließt vor dem Graben einige falsche Stellen aus
 *   (`spuernase`), jeder frühere Versuch eine weitere. So ist Scheitern nie endgültig.
 * - **Falsch gegraben heißt gescheitert**, wiederholbar beim nächsten Ausflug. Die Karte bleibt dieselbe (fest je Spiel
 *   und Schatzsuche), der Schatz liegt immer an derselben Stelle.
 * - **Ohne Spiel** („Der Drache sucht allein“) gräbt er an einer der Stellen, die zu allen bekannten Hinweisen passen und
 *   nicht ausgeschlossen sind (`grabeAllein`) – im Mittel so gut wie ein Spieler, der richtig liest und rät.
 *
 * Die Aufgabe für die App (`KartenAufgabe`) enthält die Lage des Schatzes nicht; ob eine Stelle trifft, sagt
 * `trifft(karte, lage)` im Kern.
 */
import { erzeugeZufall, type Zufall } from '../../zufall.ts';
import {
  GELAENDE, type GelaendeId, HIMMELSRICHTUNGEN, type Himmelsrichtung, type HinweisArt, KARTE_LESEN, KARTE_LESEN_GRUENDE, type KartenDef,
  LANDMARKEN, type LandmarkeId,
} from '../daten/minispiele.ts';

/** Ein Feld der Karte: Spalte von links, Zeile von oben (Zeile 0 = Norden). */
export interface Lage {
  readonly spalte: number;
  readonly zeile: number;
}

export interface Landmarke {
  readonly art: LandmarkeId;
  readonly lage: Lage;
}

/** Ein Hinweis mit seinen festen Größen; `landmarke` ist der Index in `Schatzkarte.landmarken`. */
export type KartenHinweis =
  | { readonly art: 'gelaende'; readonly gelaende: GelaendeId }
  | { readonly art: 'nahe'; readonly landmarke: number }
  | { readonly art: 'richtung'; readonly landmarke: number; readonly richtung: Himmelsrichtung };

/** Die Karte mit allen Hinweisen und der Lage des Schatzes (nur im Kern). */
export interface Schatzkarte {
  readonly seed: number;
  readonly breite: number;
  readonly hoehe: number;
  /** Gelände je Feld, zeilenweise von oben links. */
  readonly gelaende: readonly GelaendeId[];
  readonly landmarken: readonly Landmarke[];
  readonly hinweise: readonly KartenHinweis[];
  readonly schatz: Lage;
}

type Grundkarte = Pick<Schatzkarte, 'breite' | 'hoehe' | 'gelaende' | 'landmarken'>;

// ---------------------------------------------------------------- Felder

function abstand(a: Lage, b: Lage): number {
  return Math.max(Math.abs(a.spalte - b.spalte), Math.abs(a.zeile - b.zeile));
}

function gleich(a: Lage, b: Lage): boolean {
  return a.spalte === b.spalte && a.zeile === b.zeile;
}

function alleFelder(k: Pick<Grundkarte, 'breite' | 'hoehe'>): Lage[] {
  const felder: Lage[] = [];
  for (let zeile = 0; zeile < k.hoehe; zeile++) for (let spalte = 0; spalte < k.breite; spalte++) felder.push({ spalte, zeile });
  return felder;
}

/** Gelände eines Felds. */
export function gelaendeAn(k: Pick<Grundkarte, 'breite' | 'gelaende'>, lage: Lage): GelaendeId {
  return k.gelaende[lage.zeile * k.breite + lage.spalte]!;
}

/** Steht dort eine Landmarke? */
export function landmarkeAn(k: Pick<Grundkarte, 'landmarken'>, lage: Lage): Landmarke | null {
  return k.landmarken.find((l) => gleich(l.lage, lage)) ?? null;
}

function aufKarte(k: Pick<Grundkarte, 'breite' | 'hoehe'>, lage: Lage): boolean {
  return Number.isInteger(lage.spalte) && Number.isInteger(lage.zeile)
    && lage.spalte >= 0 && lage.zeile >= 0 && lage.spalte < k.breite && lage.zeile < k.hoehe;
}

// ---------------------------------------------------------------- Hinweise

/** Passt eine Stelle zu einem Hinweis? Landmarken-Felder passen nie (dort wird nicht gegraben). */
export function passt(k: Grundkarte, h: KartenHinweis, lage: Lage): boolean {
  if (landmarkeAn(k, lage)) return false;
  switch (h.art) {
    case 'gelaende': return gelaendeAn(k, lage) === h.gelaende;
    case 'nahe': return abstand(k.landmarken[h.landmarke]!.lage, lage) === 1;
    case 'richtung': {
      const l = k.landmarken[h.landmarke]!.lage;
      const r = HIMMELSRICHTUNGEN[h.richtung];
      return r.zeile !== 0 ? Math.sign(lage.zeile - l.zeile) === r.zeile : Math.sign(lage.spalte - l.spalte) === r.spalte;
    }
    default: return h satisfies never;
  }
}

/** Alle Stellen, die zu allen genannten Hinweisen passen (ohne Landmarken), zeilenweise. */
export function kandidaten(k: Grundkarte, hinweise: readonly KartenHinweis[]): Lage[] {
  return alleFelder(k).filter((lage) => !landmarkeAn(k, lage) && hinweise.every((h) => passt(k, h, lage)));
}

/** Der Hinweis in Worten („Der Schatz liegt nördlich des Brunnens.“). */
export function hinweisText(k: Pick<Grundkarte, 'landmarken'>, h: KartenHinweis): string {
  switch (h.art) {
    case 'gelaende': return `Der Schatz liegt ${GELAENDE[h.gelaende].ort}.`;
    case 'nahe': return `Der Schatz liegt gleich neben ${LANDMARKEN[k.landmarken[h.landmarke]!.art].dativ}.`;
    case 'richtung': return `Der Schatz liegt ${HIMMELSRICHTUNGEN[h.richtung].wort} ${LANDMARKEN[k.landmarken[h.landmarke]!.art].genitiv}.`;
    default: return h satisfies never;
  }
}

// ---------------------------------------------------------------- Erzeugen

/** Gelände als Flecken: Jedes Feld nimmt das Gelände des nächsten Flecks; jedes Gelände der Liste kommt vor. */
function erzeugeGelaende(z: Zufall, def: KartenDef): GelaendeId[] {
  const k = KARTE_LESEN;
  const flecken = Array.from({ length: Math.max(k.flecken, def.gelaende.length) }, (_, i) => ({
    spalte: z.zahl() * k.breite, zeile: z.zahl() * k.hoehe, gelaende: def.gelaende[i % def.gelaende.length]!,
  }));
  return alleFelder(k).map((lage) => {
    let bester = flecken[0]!;
    let d = Infinity;
    for (const f of flecken) {
      const x = (f.spalte - lage.spalte - 0.5) ** 2 + (f.zeile - lage.zeile - 0.5) ** 2;
      if (x < d) {
        d = x;
        bester = f;
      }
    }
    return bester.gelaende;
  });
}

function erzeugeLandmarken(z: Zufall, def: KartenDef): Landmarke[] | null {
  const k = KARTE_LESEN;
  const landmarken: Landmarke[] = [];
  for (const art of def.landmarken) {
    const frei = alleFelder(k).filter((lage) => landmarken.every((l) => abstand(l.lage, lage) >= k.landmarkenAbstand));
    if (frei.length === 0) return null;
    landmarken.push({ art, lage: z.auswahl(frei) });
  }
  return landmarken;
}

/** Ein Hinweis der Art, der auf den Schatz zutrifft; `null`, wenn es keinen gibt. */
function waehleHinweis(z: Zufall, k: Grundkarte, art: HinweisArt, schatz: Lage, vorige: readonly KartenHinweis[]): KartenHinweis | null {
  const benutzt = new Set(vorige.flatMap((h) => ('landmarke' in h ? [h.landmarke] : [])));
  const moeglich: KartenHinweis[] = [];
  switch (art) {
    case 'gelaende':
      moeglich.push({ art: 'gelaende', gelaende: gelaendeAn(k, schatz) });
      break;
    case 'nahe':
      k.landmarken.forEach((_, i) => moeglich.push({ art: 'nahe', landmarke: i }));
      break;
    case 'richtung':
      k.landmarken.forEach((_, i) => {
        for (const richtung of Object.keys(HIMMELSRICHTUNGEN) as Himmelsrichtung[]) moeglich.push({ art: 'richtung', landmarke: i, richtung });
      });
      break;
    default: return art satisfies never;
  }
  const passend = moeglich.filter((h) => passt(k, h, schatz) && !vorige.some((v) => JSON.stringify(v) === JSON.stringify(h))
    && !('landmarke' in h && benutzt.has(h.landmarke)));
  return passend.length > 0 ? z.auswahl(passend) : null;
}

/**
 * Erzeugt die Karte einer Schatzsuche, fest je Seed: Gelände, Landmarken, Schatz und die Hinweise. Die ersten
 * `sicher` Hinweise hat jeder, der an der Grabungsstelle steht; die übrigen sind Zusatz. Bedingungen: Mit allen
 * Hinweisen passt genau ein Feld; mit den sicheren allein (wenn es Zusatz gibt) zwei bis `ohneZusatzHoechstens`.
 */
export function erzeugeSchatzkarte(seed: number, def: KartenDef, sicher: number = def.hinweise.length): Schatzkarte {
  const k = KARTE_LESEN;
  for (let versuch = 0; versuch < k.versuche; versuch++) {
    const z = erzeugeZufall((seed + Math.imul(versuch, 0x9e3779b1)) >>> 0);
    const gelaende = erzeugeGelaende(z, def);
    const landmarken = erzeugeLandmarken(z, def);
    if (!landmarken) continue;
    const grund: Grundkarte = { breite: k.breite, hoehe: k.hoehe, gelaende, landmarken };
    const schatz = z.auswahl(kandidaten(grund, []));
    const hinweise: KartenHinweis[] = [];
    for (const art of def.hinweise) {
      const h = waehleHinweis(z, grund, art, schatz, hinweise);
      if (!h) break;
      hinweise.push(h);
    }
    if (hinweise.length < def.hinweise.length) continue;
    if (kandidaten(grund, hinweise).length !== 1) continue;
    if (sicher < hinweise.length) {
      const ohneZusatz = kandidaten(grund, hinweise.slice(0, sicher)).length;
      if (ohneZusatz < 2 || ohneZusatz > k.ohneZusatzHoechstens) continue;
    }
    return { seed, ...grund, hinweise, schatz };
  }
  throw new Error(`Keine eindeutige Schatzkarte für Seed ${seed}.`);
}

// ---------------------------------------------------------------- Aufgabe für das Minispiel

/** Was die App zeichnet und der Spieler sieht: Karte, bekannte Hinweise, ausgeschlossene Stellen – ohne den Schatz. */
export interface KartenAufgabe {
  readonly breite: number;
  readonly hoehe: number;
  readonly gelaende: readonly GelaendeId[];
  readonly landmarken: readonly Landmarke[];
  /** Bekannte Hinweise mit Text; `nummer` ist ihr Platz in der Schatzsuche (für die Quelle). */
  readonly hinweise: readonly { readonly nummer: number; readonly hinweis: KartenHinweis; readonly text: string }[];
  /** Stellen, an denen der Drache nichts wittert (Spürnase und frühere Versuche); dort wird nicht gegraben. */
  readonly ausgeschlossen: readonly Lage[];
}

/** Wie viele falsche Stellen die Spürnase ausschließt (nach der Intelligenz 0–100). */
export function spuernase(intelligenz: number): number {
  let felder = 0;
  for (const stufe of KARTE_LESEN.spuernase) if (intelligenz >= stufe.ab) felder = stufe.felder;
  return felder;
}

/** Reihenfolge, in der falsche Stellen ausgeschlossen werden: fest je Karte. */
function ausschlussRang(karte: Schatzkarte): Map<string, number> {
  const z = erzeugeZufall((karte.seed ^ 0x5eed) >>> 0);
  const felder = alleFelder(karte).map((lage) => ({ lage, r: z.zahl() })).sort((a, b) => a.r - b.r);
  return new Map(felder.map((f, i) => [schluessel(f.lage), i]));
}

function schluessel(lage: Lage): string {
  return `${lage.spalte},${lage.zeile}`;
}

/**
 * Die Aufgabe: nur die bekannten Hinweise (`bekannt`: Nummern), dazu `ausschluss` falsche Stellen, die der Drache
 * ausschließt – unter denen, die zu den bekannten Hinweisen passen, in fester Reihenfolge. Es bleibt immer mindestens
 * die richtige Stelle.
 */
export function kartenAufgabe(karte: Schatzkarte, bekannt: readonly number[], ausschluss: number): KartenAufgabe {
  const nummern = [...new Set(bekannt)].filter((n) => n >= 0 && n < karte.hinweise.length).sort((a, b) => a - b);
  const hinweise = nummern.map((nummer) => ({ nummer, hinweis: karte.hinweise[nummer]!, text: hinweisText(karte, karte.hinweise[nummer]!) }));
  const rang = ausschlussRang(karte);
  const falsch = kandidaten(karte, hinweise.map((h) => h.hinweis)).filter((l) => !gleich(l, karte.schatz))
    .sort((a, b) => rang.get(schluessel(a))! - rang.get(schluessel(b))!);
  return {
    breite: karte.breite, hoehe: karte.hoehe, gelaende: karte.gelaende, landmarken: karte.landmarken, hinweise,
    ausgeschlossen: falsch.slice(0, Math.max(0, Math.floor(ausschluss))),
  };
}

/** Stellen, die zu allen bekannten Hinweisen passen und nicht ausgeschlossen sind (nie leer). */
export function moeglicheStellen(a: KartenAufgabe): Lage[] {
  return kandidaten(a, a.hinweise.map((h) => h.hinweis)).filter((l) => !a.ausgeschlossen.some((x) => gleich(x, l)));
}

/** Trifft eine Grabung den Schatz? */
export function trifft(karte: Pick<Schatzkarte, 'schatz'>, lage: Lage): boolean {
  return gleich(karte.schatz, lage);
}

/** Der Drache sucht allein: eine der möglichen Stellen, fest je Seed (Versuch). */
export function grabeAllein(a: KartenAufgabe, seed: number): Lage {
  return erzeugeZufall(seed >>> 0).auswahl(moeglicheStellen(a));
}

// ---------------------------------------------------------------- Spielzustand

/** Zustand des Minispiels: Zeiger (Tastatur), eigene Notizen (durchgestrichene Felder), die Grabung. */
export interface Grabung {
  readonly zeiger: Lage;
  readonly notizen: readonly Lage[];
  /** Wo gegraben wurde; danach ist das Spiel zu Ende. */
  readonly gegraben: Lage | null;
}

export type Zeigerrichtung = 'hoch' | 'runter' | 'links' | 'rechts';

const SCHRITT: Readonly<Record<Zeigerrichtung, Lage>> = {
  hoch: { spalte: 0, zeile: -1 },
  runter: { spalte: 0, zeile: 1 },
  links: { spalte: -1, zeile: 0 },
  rechts: { spalte: 1, zeile: 0 },
};

/** Beginn: Zeiger in der Mitte, keine Notizen. */
export function starteGrabung(a: Pick<KartenAufgabe, 'breite' | 'hoehe'>): Grabung {
  return { zeiger: { spalte: Math.floor((a.breite - 1) / 2), zeile: Math.floor((a.hoehe - 1) / 2) }, notizen: [], gegraben: null };
}

/** Zeiger mit den Pfeiltasten (bleibt auf der Karte). */
export function bewegeZeiger(a: Pick<KartenAufgabe, 'breite' | 'hoehe'>, g: Grabung, richtung: Zeigerrichtung): Grabung {
  if (g.gegraben) return g;
  const s = SCHRITT[richtung];
  return {
    ...g,
    zeiger: {
      spalte: Math.min(a.breite - 1, Math.max(0, g.zeiger.spalte + s.spalte)),
      zeile: Math.min(a.hoehe - 1, Math.max(0, g.zeiger.zeile + s.zeile)),
    },
  };
}

/** Zeiger auf ein Feld (Maus); außerhalb der Karte bleibt er stehen. */
export function zeigeAuf(a: Pick<KartenAufgabe, 'breite' | 'hoehe'>, g: Grabung, lage: Lage): Grabung {
  return g.gegraben || !aufKarte(a, lage) ? g : { ...g, zeiger: lage };
}

/** Streicht ein Feld für sich durch oder nimmt den Strich zurück (Zeiger, wenn keine Lage). */
export function notiere(a: Pick<KartenAufgabe, 'breite' | 'hoehe'>, g: Grabung, lage: Lage = g.zeiger): Grabung {
  if (g.gegraben || !aufKarte(a, lage)) return g;
  const da = g.notizen.some((n) => gleich(n, lage));
  return { ...g, notizen: da ? g.notizen.filter((n) => !gleich(n, lage)) : [...g.notizen, lage] };
}

/** Warum an dieser Stelle nicht gegraben werden kann, oder `null`. */
export function pruefeGrabung(a: KartenAufgabe, g: Grabung | null, lage: Lage): string | null {
  if (g?.gegraben) return KARTE_LESEN_GRUENDE.schonGegraben;
  if (!aufKarte(a, lage)) return KARTE_LESEN_GRUENDE.ausserhalb;
  if (landmarkeAn(a, lage)) return KARTE_LESEN_GRUENDE.landmarke;
  if (a.ausgeschlossen.some((x) => gleich(x, lage))) return KARTE_LESEN_GRUENDE.ausgeschlossen;
  return null;
}

/** Gräbt am Zeiger oder an der Lage; geht es dort nicht, bleibt der Zustand (Grund: `pruefeGrabung`). */
export function grabe(a: KartenAufgabe, g: Grabung, lage: Lage = g.zeiger): Grabung {
  return pruefeGrabung(a, g, lage) ? g : { ...g, zeiger: lage, gegraben: lage };
}
