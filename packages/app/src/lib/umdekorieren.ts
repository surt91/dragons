/**
 * Raum-Umdekorieren über die Malerin (ADR 0010, Entscheidung 2026-11-29):
 * Katalog der umdekorierbaren Räume, dynamische Ziel-Ermittlung nach aktueller Ausbaustufe,
 * Stil-Vorschläge zum Antippen und Erzeugung von 2–3 geprüften Entwürfen über Qwen-Image 2.1.
 */
import {
  type DekoRaumId, type Spielstand, dekoRaumStufe, eigeneDrachen, gebaeudeInfo, gebaeudeStufe,
  istUmdekorierenKostenlosNachAusbau, sichtbareInfo,
} from '@drachen/kern';
import { bild, gibtBild } from '../raeume/bilder.ts';
import { bildUrl } from '../raeume/bildquellen.ts';
import { ABSCHNITTE, gibtAbschnitt } from '../raeume/daten/trophaeenzimmer.ts';
import type { BildId } from '../raeume/typen.ts';
import type { BildserverKonfig } from './bildserver.ts';
import {
  UMDEKORIEREN, baueQwenWorkflow, baueUmdekorierPrompt, berechneZielgroesse, fuehreComfyWorkflowAus, ladeReferenzHoch,
} from './comfyui.ts';
import { DEKO_PRUEFUNG, type DekoPruefErgebnis, pruefeEntwurfBilder } from './deko-pruefung.ts';

export interface DekoZiel {
  readonly bildId: BildId;
  readonly raum: DekoRaumId;
  readonly titel: string;
  readonly englischName: string;
}

export interface DekoRaumMeta {
  readonly name: string;
  readonly kurz: string;
}

/** Anzeigenamen je umdekorierbarem Raum (vollständig über `DekoRaumId`, App-Regel 12). */
export const DEKO_RAUM_META = {
  kontor: { name: 'Kontor', kurz: 'Arbeitszimmer, Schreibtisch & Bauwinkel' },
  stall: { name: 'Stall', kurz: 'Stallgang und Boxentüren' },
  bruthaus: { name: 'Bruthaus', kurz: 'Brutnester & Kinderstube' },
  labor: { name: 'Labor', kurz: 'Forschungsraum & Werkecke' },
  box: { name: 'Boxansichten', kurz: 'Einzelbox, Brutnest & Sonnenwiese' },
  trainingsplatz: { name: 'Trainingsplatz', kurz: 'Wiese mit den vier Stellplätzen' },
  trophaeenzimmer: { name: 'Trophäenzimmer', kurz: 'Einzelne Abschnitte der Ehrenhalle' },
} as const satisfies Readonly<Record<DekoRaumId, DekoRaumMeta>>;

export interface StilVorschlag {
  readonly name: string;
  readonly text: string;
}

/** Stil-Vorschläge zum Antippen (kuenstler.md). */
export const STIL_VORSCHLAEGE: readonly StilVorschlag[] = [
  { name: 'Rustikal', text: 'warme Bergbauernhütte aus dunklem Lärchenholz, karierte Stoffe, Blumenkästen und Schmiedeeisen' },
  { name: 'Elegant', text: 'edle Herrenhaus-Ausstattung mit heller Eiche, Messingbeschlägen, tiefgrünem Samt und Goldleisten' },
  { name: 'Verwunschen', text: 'verwunschenes Gewächshaus mit Kletterranken, Moosstein, warmen Laternen und botanischen Skizzen' },
  { name: 'Winterlich', text: 'gemütliche Winterstube mit Tannengrün, roten Bändern, Wolldecken, warmem Kerzenschein und Frost an den Scheiben' },
  { name: 'Festlich', text: 'geschmückt für das große Drachenfest mit Wimpelgirlanden, Blütenkränzen und goldenen Schleifen' },
  { name: 'Kupfer & Buntglas', text: 'Meisterwerkstatt aus gehämmertem Kupfer, bunten Bleiglasfenstern und warmem Bernsteinlicht' },
];

/** Baut einen Stil-Vorschlag passend zum ersten eigenen Drachen (Art & Hauptton). */
export function stilNachHauptdrache(stand: Spielstand): StilVorschlag | null {
  const erster = eigeneDrachen(stand)[0];
  if (!erster) return null;
  const info = sichtbareInfo(stand, erster.id);
  return {
    name: `Nach ${erster.rufname}`,
    text: `abgestimmt auf ${erster.rufname} (${info.art}): harmonische Wandfarben, Textilien und Ziermuster im Farbklang dieser Art`,
  };
}

const ABSCHNITT_NAME: Readonly<Record<string, string>> = {
  eingang: 'Eingang & Pokalschrank',
  ehrenhalle: 'Ehrenhalle & Podeste',
  vitrine: 'Vitrine',
  erinnerungen: 'Erinnerungswand & Truhe',
  waechtertuer: 'Tor zur Halle des Wächters',
};

/** Alle umdekorierbaren Bild-Ziele für einen Raum in seiner aktuellen Ausbaustufe. */
export function dekoZieleFuerRaum(stand: Spielstand, raum: DekoRaumId): readonly DekoZiel[] {
  const stufe = dekoRaumStufe(stand, raum);
  if (stufe < 1) return [];
  switch (raum) {
    case 'kontor': {
      const name = gebaeudeInfo(stand, 'kontor').stufenName;
      return [{ bildId: `kontor/kontor-${stufe}`, raum, titel: `Kontor (${name})`, englischName: 'stud office and study' }];
    }
    case 'stall': {
      const name = gebaeudeInfo(stand, 'stall').stufenName;
      return [{ bildId: `stall/stall-${stufe}`, raum, titel: `Stall (${name})`, englischName: 'dragon stable corridor with stalls' }];
    }
    case 'bruthaus': {
      const name = gebaeudeInfo(stand, 'bruthaus').stufenName;
      return [{ bildId: `bruthaus/bruthaus-${stufe}`, raum, titel: `Bruthaus (${name})`, englischName: 'dragon hatchery and nursery' }];
    }
    case 'labor': {
      const name = gebaeudeInfo(stand, 'labor').stufenName;
      const ziele: DekoZiel[] = [{ bildId: `labor/labor-${stufe}`, raum, titel: `Labor (${name})`, englischName: 'naturalist dragon research laboratory' }];
      const werkecke = `labor/werkecke-${stufe}`;
      if (gibtBild(werkecke)) {
        ziele.push({ bildId: werkecke, raum, titel: `Labor · Werkecke (${name})`, englischName: 'workshop corner with hearth and chimney' });
      }
      return ziele;
    }
    case 'box': {
      const ziele: DekoZiel[] = [];
      if (gibtBild('box/box-stall')) ziele.push({ bildId: 'box/box-stall', raum, titel: 'Stallbox (Nahansicht)', englischName: 'interior of a single dragon stall box' });
      if (gibtBild('box/box-nest')) ziele.push({ bildId: 'box/box-nest', raum, titel: 'Brutnest (Nahansicht)', englischName: 'warm nesting alcove for dragon eggs' });
      if (gibtBild('box/box-wiese')) ziele.push({ bildId: 'box/box-wiese', raum, titel: 'Sonnenwiese (Unterstand)', englischName: 'sunny meadow shelter for retired dragons' });
      return ziele;
    }
    case 'trainingsplatz': {
      const ziele: DekoZiel[] = [
        { bildId: 'trainingsplatz/trainingsplatz', raum, titel: 'Trainingsplatz (Sommer)', englischName: 'outdoor dragon training meadow with fence' },
      ];
      for (const [id, titel] of [
        ['trainingsplatz/trainingsplatz-fruehling', 'Trainingsplatz (Frühling)'],
        ['trainingsplatz/trainingsplatz-herbst', 'Trainingsplatz (Herbst)'],
        ['trainingsplatz/trainingsplatz-winter', 'Trainingsplatz (Winter)'],
      ] as const) {
        if (gibtBild(id)) ziele.push({ bildId: id, raum, titel, englischName: 'outdoor dragon training meadow with fence' });
      }
      return ziele;
    }
    case 'trophaeenzimmer': {
      const ks = gebaeudeStufe(stand, 'kontor');
      return ABSCHNITTE
        .filter((a) => gibtAbschnitt(stand, a))
        .map((a) => ({
          bildId: `${a.bild}-${ks}`,
          raum,
          titel: `Trophäenzimmer · ${ABSCHNITT_NAME[a.id] ?? a.id} (Stufe ${ks})`,
          englischName: `trophy hall wall section (${a.id})`,
        }))
        .filter((z) => gibtBild(z.bildId));
    }
    default: {
      const _erschoepfend: never = raum;
      return _erschoepfend;
    }
  }
}

/**
 * Bringt einen Entwurf auf das Maß des Raumbilds (der Server malt in Vielfachen von 16) und packt ihn als WebP: Das PNG des
 * Servers wäre etwa zehnmal so groß, und das Musterbuch hebt je Bild bis zu zwölf Fassungen auf.
 */
async function alsRaumbild(entwurf: Blob, { breite, hoehe }: { readonly breite: number; readonly hoehe: number }): Promise<Blob> {
  const quelle = await createImageBitmap(entwurf);
  const leinwand = new OffscreenCanvas(breite, hoehe);
  const g = leinwand.getContext('2d');
  if (!g) throw new Error('Der Entwurf konnte nicht gepackt werden.');
  g.imageSmoothingQuality = 'high';
  g.drawImage(quelle, 0, 0, breite, hoehe);
  quelle.close();
  return leinwand.convertToBlob({ type: 'image/webp', quality: 0.9 });
}

export interface ErzeugterEntwurf {
  readonly id: string;
  readonly seed: number;
  readonly blob: Blob;
  readonly pruefung: DekoPruefErgebnis;
}

export interface EntwurfsErgebnis {
  readonly entwuerfe: readonly ErzeugterEntwurf[];
  readonly verworfen: number;
}

export function ausbauHinweisFuerRaum(stand: Spielstand, raum: DekoRaumId): string | null {
  if (!istUmdekorierenKostenlosNachAusbau(stand, raum)) return null;
  const alt = stand.atelier.deko[raum];
  return alt ? `Nach Ausbau kostenlos neu malbar (zuletzt: „${alt.beschreibung}“).` : 'Nach Ausbau kostenlos neu malbar.';
}

/**
 * Erzeugt 2–3 geprüfte Umdekorier-Entwürfe über Qwen-Image 2.1 (Edit-Workflow).
 * Nieten (fast unverändert) oder strukturlose Entwürfe werden bis zu `maxVersucheJeEntwurf` Mal neu versucht.
 */
export async function erzeugeDekoEntwuerfe(
  konfig: BildserverKonfig,
  ziel: DekoZiel,
  beschreibung: string,
  optionen: {
    readonly anzahl?: number;
    readonly basisSeed?: number;
    readonly onFortschritt?: (text: string) => void;
    readonly fetchFn?: typeof fetch;
    readonly pruefeFn?: (originalUrl: string, entwurfBlob: Blob) => Promise<DekoPruefErgebnis>;
    readonly packeFn?: (entwurf: Blob, mass: { readonly breite: number; readonly hoehe: number }) => Promise<Blob>;
    /** Bricht vor dem nächsten Schritt ab (Auftrag zurückgezogen, anderer Stand geladen). */
    readonly signal?: AbortSignal;
  } = {},
): Promise<EntwurfsErgebnis> {
  const anzahl = optionen.anzahl ?? 3;
  const fetchFn = optionen.fetchFn ?? fetch;
  const pruefeFn = optionen.pruefeFn ?? pruefeEntwurfBilder;
  const packeFn = optionen.packeFn ?? alsRaumbild;
  const basisSeed = optionen.basisSeed ?? Math.floor(Date.now() % 1_000_000);
  const originalUrl = bildUrl(ziel.bildId);
  const eintrag = bild(ziel.bildId);
  const { breite, hoehe } = berechneZielgroesse(eintrag.breite, eintrag.hoehe, UMDEKORIEREN.maxKante);

  optionen.onFortschritt?.('Die Malerin spannt die Vorlage auf die Staffelei …');
  const origRes = await fetchFn(originalUrl);
  if (!origRes.ok) throw new Error('Vorlage des Raums konnte nicht gelesen werden.');
  const origBlob = await origRes.blob();
  const sauberName = `drachen-vorlage-${ziel.bildId.replace(/[^a-z0-9_-]/gi, '_')}.webp`;
  const refName = await ladeReferenzHoch(konfig, origBlob, sauberName, fetchFn);
  const prompt = baueUmdekorierPrompt(ziel.englischName, beschreibung);

  const entwuerfe: ErzeugterEntwurf[] = [];
  let verworfen = 0;
  let seedVersatz = 0;

  for (let i = 0; i < anzahl; i++) {
    let gefunden = false;
    for (let versuch = 1; versuch <= DEKO_PRUEFUNG.maxVersucheJeEntwurf && !gefunden; versuch++) {
      optionen.signal?.throwIfAborted();
      const seed = basisSeed + seedVersatz * 997 + 17;
      seedVersatz++;
      optionen.onFortschritt?.(
        versuch === 1
          ? `Entwurf ${i + 1} von ${anzahl} wird gemalt …`
          : `Entwurf ${i + 1} von ${anzahl} wird überarbeitet (Versuch ${versuch}) …`,
      );
      const { turbo, schritte, cfg, negativ } = UMDEKORIEREN;
      const wf = baueQwenWorkflow({
        prompt, breite, hoehe, seed, turbo, schritte, cfg, negativ, referenzen: [refName], praefix: `drachen-deko-${ziel.raum}`,
      });
      const blob = await fuehreComfyWorkflowAus(konfig, wf, `drachen-deko-${ziel.raum}-${seed}`, {
        fetchFn, ...(optionen.signal ? { signal: optionen.signal } : {}),
      });
      const pruefung = await pruefeFn(originalUrl, blob);
      if (pruefung.ok) {
        entwuerfe.push({ id: `${ziel.bildId}:${Date.now()}:${seed}`, seed, blob: await packeFn(blob, eintrag), pruefung });
        gefunden = true;
      } else {
        verworfen++;
      }
    }
  }

  return { entwuerfe, verworfen };
}
