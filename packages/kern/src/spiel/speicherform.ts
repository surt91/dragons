/**
 * Kompakte Speicherform der Genome (Spielstand-Version 5): Im Speicher bleibt ein Genom die ausführliche Struktur
 * (`Genom`, je Locus `{ id, herkunft }`), in der Datei steht es als eine Zeile Text. Das spart etwa vier Fünftel.
 *
 * Die Hülle des Spielstands trägt dazu das **Genschema**: je Autosom und für Z die Locus-IDs in der Reihenfolge, in der
 * die Allele in der Zeile stehen. Gelesen wird nur nach diesem Schema, nicht nach dem heutigen Katalog – ändert sich
 * der Gen-Katalog (neue Loci, andere Positionen), lädt ein Stand weiterhin und `pruefeGenom` meldet, was fehlt.
 *
 * Aufbau der Zeile, Teile durch `|` getrennt:
 * - Teil 0: die Herkünfte des Genoms, durch Leerzeichen getrennt (z. B. `D1 K6F3 mutation:D315`),
 * - danach je Autosom der mütterliche und der väterliche Strang, zuletzt Z mütterlich (`#W` beim Weibchen) und
 *   Z väterlich.
 * - Ein Strang nennt die Allel-IDs in Schema-Reihenfolge, durch Leerzeichen getrennt. Jeder Strang beginnt mit der
 *   ersten Herkunft; `id@n` wechselt auf die Herkunft Nr. n (ab 0), die dann für die folgenden Allele gilt.
 *
 * Beispiel (gekürzt): `D1 K6F3|vier W weit K faecher +|vier W@1 weit K faecher +|…|#W|H b`.
 * Passt ein Genom nicht zum Schema oder enthält eine ID eines der Trennzeichen, bleibt es ausführlich stehen; beim Laden
 * werden beide Formen gelesen.
 */
import { GEN_KATALOG, type Katalog } from '../genetik/katalog.ts';
import type { Allel, Genom, Strang, StrangPaar } from '../genetik/typen.ts';
import { Spielfehler } from './typen.ts';

/** Locus-IDs je Autosom (Index 0 = Chromosom 1) und für Z, in der Reihenfolge der kompakten Zeile. */
export interface Genschema {
  readonly autosomen: readonly (readonly string[])[];
  readonly z: readonly string[];
}

const TEIL = '|';
const WECHSEL = '@';
const W_CHROMOSOM = '#W';
/** IDs dürfen keines der Trennzeichen enthalten (sonst bleibt das Genom ausführlich). */
const ID_TAUGLICH = /^[^\s|@#]+$/;

/** Schema des heutigen Gen-Katalogs. */
export function genschema(katalog: Katalog = GEN_KATALOG): Genschema {
  return { autosomen: katalog.autosomenLoci.map((loci) => loci.map((l) => l.id)), z: katalog.zLoci.map((l) => l.id) };
}

// ---------------------------------------------------------------- Schreiben

/** Ein Genom als Zeile, oder `null`, wenn es nicht zum Schema passt (dann bleibt es ausführlich). */
export function kompaktesGenom(genom: Genom, schema: Genschema): string | null {
  if (!Array.isArray(genom.autosomen) || !Array.isArray(genom.gonosomen) || genom.autosomen.length !== schema.autosomen.length) return null;
  const herkuenfte: string[] = [];
  const nummer = new Map<string, number>();
  const strang = (s: Strang, loci: readonly string[]): string | null => {
    if (!s || typeof s !== 'object' || Object.keys(s).length !== loci.length) return null;
    const teile: string[] = [];
    let aktuell = 0;
    for (const locus of loci) {
      const a = s[locus];
      if (!a || typeof a.id !== 'string' || typeof a.herkunft !== 'string' || !ID_TAUGLICH.test(a.id) || !ID_TAUGLICH.test(a.herkunft)) return null;
      let n = nummer.get(a.herkunft);
      if (n === undefined) {
        n = herkuenfte.length;
        herkuenfte.push(a.herkunft);
        nummer.set(a.herkunft, n);
      }
      teile.push(n === aktuell ? a.id : `${a.id}${WECHSEL}${n}`);
      aktuell = n;
    }
    return teile.join(' ');
  };
  const straenge: string[] = [];
  for (let i = 0; i < schema.autosomen.length; i++) {
    const paar = genom.autosomen[i];
    if (!paar) return null;
    for (const s of paar) {
      const text = strang(s, schema.autosomen[i]!);
      if (text === null) return null;
      straenge.push(text);
    }
  }
  const [zm, zv] = genom.gonosomen;
  const mutter = zm === 'W' ? W_CHROMOSOM : strang(zm, schema.z);
  const vater = strang(zv, schema.z);
  if (mutter === null || vater === null) return null;
  straenge.push(mutter, vater);
  return [herkuenfte.join(' '), ...straenge].join(TEIL);
}

// ---------------------------------------------------------------- Lesen

function fehler(text: string): Spielfehler {
  return new Spielfehler('ungueltigerSpielstand', `Kompaktes Genom fehlerhaft: ${text}`);
}

/** Liest eine Zeile nach dem Schema der Hülle zurück in die ausführliche Form. Wirft bei Fehlern. */
export function leseKompaktesGenom(zeile: string, schema: Genschema): Genom {
  const teile = zeile.split(TEIL);
  const erwartet = 1 + 2 * schema.autosomen.length + 2;
  if (teile.length !== erwartet) throw fehler(`${teile.length - 1} statt ${erwartet - 1} Stränge`);
  const herkuenfte = teile[0]! === '' ? [] : teile[0]!.split(' ');
  const strang = (text: string, loci: readonly string[]): Strang => {
    const allele = text === '' ? [] : text.split(' ');
    if (allele.length !== loci.length) throw fehler(`${allele.length} statt ${loci.length} Allele in „${text.slice(0, 40)}“`);
    const s: Record<string, Allel> = {};
    let aktuell = 0;
    allele.forEach((eintrag, i) => {
      const k = eintrag.indexOf(WECHSEL);
      if (k >= 0) aktuell = Number(eintrag.slice(k + 1));
      const herkunft = herkuenfte[aktuell];
      const id = k >= 0 ? eintrag.slice(0, k) : eintrag;
      if (herkunft === undefined || id === '') throw fehler(`unlesbares Allel „${eintrag}“`);
      s[loci[i]!] = { id, herkunft };
    });
    return s;
  };
  const autosomen = schema.autosomen.map((loci, i): StrangPaar => [strang(teile[1 + 2 * i]!, loci), strang(teile[2 + 2 * i]!, loci)]);
  const zm = teile[erwartet - 2]!;
  return { autosomen, gonosomen: [zm === W_CHROMOSOM ? 'W' : strang(zm, schema.z), strang(teile[erwartet - 1]!, schema.z)] };
}

/** Prüft ein Schema aus der Hülle (rohes JSON). */
export function leseGenschema(roh: unknown): Genschema {
  const r = roh as { autosomen?: unknown; z?: unknown } | null;
  const liste = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === 'string');
  if (!r || !Array.isArray(r.autosomen) || !r.autosomen.every(liste) || !liste(r.z)) {
    throw new Spielfehler('ungueltigerSpielstand', 'Das Genschema des Spielstands ist fehlerhaft.');
  }
  return { autosomen: r.autosomen, z: r.z };
}

// ---------------------------------------------------------------- Ganzer Stand

type Wandlung = (wert: unknown) => unknown;

/** Wendet `wandle` auf jeden Wert unter einem Schlüssel `genom` an (Drachen, Eier, Händlertiere …), sonst unverändert. */
function wandleGenome(wert: unknown, wandle: Wandlung): unknown {
  if (Array.isArray(wert)) return wert.map((x) => wandleGenome(x, wandle));
  if (wert === null || typeof wert !== 'object') return wert;
  const neu: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(wert)) neu[k] = k === 'genom' ? wandle(x) : wandleGenome(x, wandle);
  return neu;
}

/** Stand (bzw. rohes JSON) mit kompakten Genomen. */
export function mitKompaktenGenomen(stand: unknown, schema: Genschema): unknown {
  return wandleGenome(stand, (g) => (g && typeof g === 'object' ? (kompaktesGenom(g as Genom, schema) ?? g) : g));
}

/** Rohes JSON mit ausführlichen Genomen (kompakte Zeilen werden nach dem Schema gelesen). */
export function mitAusfuehrlichenGenomen(roh: unknown, schema: Genschema): unknown {
  return wandleGenome(roh, (g) => (typeof g === 'string' ? leseKompaktesGenom(g, schema) : g));
}
