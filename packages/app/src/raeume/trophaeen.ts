/**
 * Bilder der ausstellbaren Stücke (Trophäenzimmer, ADR 0023, ADR 0030): gemalte Trophäen, die Plakette der Stapel
 * und die gezeichneten Platzhalter für das, wovon es kein Bild gibt. Rein; die Bühne und die Fenster nutzen es.
 */
import {
  BESONDERE_FUNDSTUECKE, type AusstellstueckInfo, type Besitzstueck, type Disziplin, type ErinnerungInfo, type ErinnerungsArt,
  type FundstueckDef, type Liga, type Seltenheit, type Spielstand, type Trophaee, type TrophaeenArt, trophaeenAnlass,
} from '@drachen/kern';
import { ausflugSzeneBild } from './ausfluege.ts';
import { bild, gibtBild } from './bilder.ts';
import { OBERFACH, RAND, ZELLE } from './daten/trophaeenzimmer.ts';
import type { BildId, Requisit } from './typen.ts';

/** Gezeichnete Form je Trophäenart, falls ein Bild fehlt (der Championpokal hat keine eigene und nimmt die des Meisterpokals). */
const REQUISIT_FORM = {
  pokal: 'pokal', rosette: 'rosette', meisterpokal: 'meisterpokal', turnierpokal: 'meisterpokal',
  rennpokal: 'meisterpokal', ehrenrosette: 'rosette', schuetzenpokal: 'meisterpokal', championpokal: 'meisterpokal', ligapokal: 'pokal', ehrenteller: 'ehrenteller', urkunde: 'urkunde',
} as const satisfies Record<TrophaeenArt, string>;

/** Material je Liga: Dorf Zinn, Regional Messing, Königlich Gold mit Krone. */
const LIGA_MATERIAL = {
  dorf: { material: 'zinn', krone: false },
  regional: { material: 'messing', krone: false },
  koeniglich: { material: 'gold', krone: true },
} as const satisfies Record<Liga, { material: 'zinn' | 'messing' | 'gold'; krone: boolean }>;
/** Einzelstücke ohne Liga (Championtitel, Farbschlag): Gold ohne Krone. */
const OHNE_LIGA = { material: 'gold', krone: false } as const;

/** Gezeichnete Trophäe: Form aus Art und Disziplin, Material aus der Liga. */
export function trophaeenRequisit(t: Trophaee): Requisit {
  return {
    typ: 'trophaee', art: REQUISIT_FORM[t.art], disziplin: t.disziplin, stufe: t.stufe, anzahl: t.anzahl,
    ...(t.liga === null ? OHNE_LIGA : LIGA_MATERIAL[t.liga]),
  };
}

/** Ordner und Präfix der Trophäenbilder (Einzelbilder in hoher Auflösung, werkzeuge/raeume/schaustuecke.py). */
const TROPHAEEN_ORDNER = 'trophaeenzimmer/trophaee-';

/**
 * Bild des Meisterpokals je Liga (Auftraggeber, Spieltest 2, Nr. 26): in der Dorfliga klein und je Disziplin eigen, in der
 * Regionalliga der große silberne, in der Königlichen Liga der große goldene mit Krone. Die Größe sagt der Kern
 * (`TROPHAEEN_FORM.meisterpokal.grossAb`).
 */
const MEISTERPOKAL_BILD = {
  dorf: (d: Disziplin | null) => (d ? `meisterpokal-dorf-${d}` : 'meisterpokal'),
  regional: () => 'meisterpokal',
  koeniglich: () => 'meisterpokal-koeniglich',
} as const satisfies Record<Liga, (d: Disziplin | null) => string>;

/**
 * Gemaltes Bild einer Trophäe: Pokale je Disziplin und Material (auch der Ligapokal), Rosetten in Silber und Bronze, Meisterpokal je Liga,
 * Championpokal (Gold), Ehrenteller. `null`, wenn es keines gibt – auch für die Urkunde: Sie ist flach
 * (`TROPHAEEN_FORM`), steht nie im Pokalschrank und hängt im Trophäenzimmer als Erinnerung „Zuchterfolg“. Die
 * Trophäen stehen nur im Trophäenzimmer (ADR 0030); kleinere Verwendungen (Truhe, Fenster) zeigen dasselbe Bild verkleinert.
 */
export function trophaeenBild(t: Trophaee): BildId | null {
  switch (t.art) {
    // Der Ligapokal (ADR 0033) ist der gemalte Kampf-Pokal seiner Liga: Zinn, Messing bzw. Gold.
    case 'pokal': case 'ligapokal': {
      const { material } = t.liga === null ? OHNE_LIGA : LIGA_MATERIAL[t.liga];
      return t.disziplin ? `${TROPHAEEN_ORDNER}${t.disziplin}-${material}` : null;
    }
    case 'rosette': return `${TROPHAEEN_ORDNER}rosette-${t.stufe === 'bronze' ? 'bronze' : 'silber'}`;
    // ohne Liga gibt es keinen Meistertitel; dann der große silberne
    case 'meisterpokal': return `${TROPHAEEN_ORDNER}${t.liga === null ? 'meisterpokal' : MEISTERPOKAL_BILD[t.liga](t.disziplin)}`;
    case 'turnierpokal': return `${TROPHAEEN_ORDNER}turnierpokal-${t.liga ?? 'regional'}`;
    case 'rennpokal': return `${TROPHAEEN_ORDNER}rennpokal-${t.liga ?? 'regional'}`;
    case 'ehrenrosette': {
      const eigen = `${TROPHAEEN_ORDNER}ehrenrosette-${t.liga ?? 'regional'}`;
      return gibtBild(eigen) ? eigen : `${TROPHAEEN_ORDNER}${t.liga === null ? 'meisterpokal' : MEISTERPOKAL_BILD[t.liga]('schau')}`;
    }
    case 'schuetzenpokal': {
      const eigen = `${TROPHAEEN_ORDNER}schuetzenpokal-${t.liga ?? 'regional'}`;
      return gibtBild(eigen) ? eigen : `${TROPHAEEN_ORDNER}${t.liga === null ? 'meisterpokal' : MEISTERPOKAL_BILD[t.liga]('zielschiessen')}`;
    }
    case 'championpokal': case 'ehrenteller': return `${TROPHAEEN_ORDNER}${t.art}`;
    case 'urkunde': return null;
    default: return t.art satisfies never;
  }
}

/** Schreibfläche der gemalten Plakette (Bildanteile). */
export const PLAKETTE_FLAECHE = [0.2, 0.15, 0.8, 0.6] as const;

/** Wie ein Stück erscheint: als gemaltes Bild oder als gezeichneter Platzhalter. */
export type StueckAnsicht =
  | { readonly art: 'bild'; readonly bild: BildId; readonly platzhalter: boolean }
  | { readonly art: 'requisit'; readonly requisit: Requisit; readonly platzhalter: true };

/**
 * Bild eines Stücks: Trophäen und Fundstücke gemalt (`trophaeenzimmer/fundstueck-<id>`); fehlt ein Bild, ein
 * gezeichneter Platzhalter (Trophäe nach Art, Fundstück nach Seltenheit).
 */
export function stueckAnsicht(s: Besitzstueck): StueckAnsicht {
  switch (s.art) {
    case 'trophaee': {
      const b = trophaeenBild(s.trophaee);
      return b && gibtBild(b)
        ? { art: 'bild', bild: b, platzhalter: false }
        : { art: 'requisit', requisit: trophaeenRequisit(s.trophaee), platzhalter: true };
    }
    case 'fundstueck': {
      const def: FundstueckDef = BESONDERE_FUNDSTUECKE[s.fundstueck.id];
      const b = def.bannstueck
        ? `trophaeenzimmer/${def.bannstueck.bildBasis}-${s.fundstueck.geloest ? 'geloest' : 'gebunden'}`
        : `trophaeenzimmer/fundstueck-${s.fundstueck.id}`;
      return gibtBild(b) ? { art: 'bild', bild: b, platzhalter: false } : { art: 'requisit', requisit: fundstueckRequisit(s.fundstueck.seltenheit), platzhalter: true };
    }
    default: return s satisfies never;
  }
}

/** Name eines Stücks für Statuszeile und Listen; Stapel mit ihrer Anzahl. */
export function stueckText(s: AusstellstueckInfo): string {
  switch (s.art) {
    case 'trophaee': return s.trophaee.anzahl > 1 ? `${s.name}: ${s.trophaee.anzahl}-mal gewonnen` : s.name;
    case 'fundstueck': return s.name;
    default: return s satisfies never;
  }
}

/** Name eines Stücks mit seinem Anlass (Veranstaltung, Jahr, Drache) für Hotspots: wofür die Trophäe steht. */
export function stueckBeschreibung(stand: Spielstand, s: AusstellstueckInfo): string {
  switch (s.art) {
    case 'trophaee': {
      const anlass = trophaeenAnlass(stand, s.trophaee);
      return anlass ? `${stueckText(s)} · ${anlass}` : stueckText(s);
    }
    case 'fundstueck': return stueckText(s);
    default: return s satisfies never;
  }
}

export function fundstueckRequisit(seltenheit: Seltenheit): Requisit {
  return { typ: 'fundstueck', seltenheit };
}

/** Gezeichnete Platzhalter-Form im Rahmen je Art der Erinnerung (ein Bildnis zeigt den Drachen aus dem Renderer, die Form bleibt leer). */
export const ERINNERUNG_FORM = {
  bildnis: 'leer', moment: 'landschaft', schleife: 'schleife', zuchterfolg: 'urkunde', brief: 'brief', jahresbild: 'gestuet',
} as const satisfies Readonly<Record<ErinnerungsArt, string>>;
export type ErinnerungForm = (typeof ERINNERUNG_FORM)[ErinnerungsArt];

/**
 * Gemaltes Bild einer Erinnerung im Rahmen der Erinnerungswand (deckend, im Innenmaß des Rahmens). Bildnis und Moment
 * zeichnet die App aus dem Drachen (Renderer); dort und wo ein Bild fehlt, steht die gezeichnete Form.
 */
const ERINNERUNG_BILD = {
  bildnis: null, moment: 'trophaeenzimmer/erinnerung-moment', schleife: 'trophaeenzimmer/erinnerung-schleife', zuchterfolg: 'trophaeenzimmer/erinnerung-zuchterfolg',
  brief: 'trophaeenzimmer/erinnerung-brief', jahresbild: 'trophaeenzimmer/erinnerung-jahresbild',
} as const satisfies Readonly<Record<ErinnerungsArt, BildId | null>>;

export function erinnerungBild(art: ErinnerungsArt): BildId | null {
  const b = ERINNERUNG_BILD[art];
  return b !== null && gibtBild(b) ? b : null;
}

/**
 * Wie eine Erinnerung im Rahmen erscheint (die eine Wahrheit für Bühne und Fenster, nach dem Muster von `stueckAnsicht`):
 * - `bildnis`: Porträt des Drachen aus dem Renderer; eine Gedenktafel trägt darüber den Trauerflor (`requisit`).
 * - `bild`: gemaltes Bild aus dem Manifest.
 * - `requisit`: gezeichneter Platzhalter (z. B. Moment, oder wenn ein Bild fehlt).
 */
export type ErinnerungAnsicht =
  | { readonly art: 'bildnis'; readonly drachenId: string; readonly gedenktafel: boolean; readonly requisit: Requisit | null; readonly platzhalter: false }
  | { readonly art: 'bild'; readonly bild: BildId; readonly platzhalter: false }
  | { readonly art: 'requisit'; readonly requisit: Requisit; readonly platzhalter: true };

export function erinnerungAnsicht(e: Pick<ErinnerungInfo, 'erinnerung' | 'gedenktafel'>): ErinnerungAnsicht {
  if (e.erinnerung.art === 'bildnis') {
    return {
      art: 'bildnis',
      drachenId: e.erinnerung.drachenId,
      gedenktafel: e.gedenktafel,
      requisit: e.gedenktafel ? { typ: 'erinnerung', art: 'bildnis', gedenktafel: true } : null,
      platzhalter: false,
    };
  }
  if (e.erinnerung.art === 'moment' && e.erinnerung.herkunft === 'ausflug') {
    const b = ausflugSzeneBild(e.erinnerung.szene);
    if (b) return { art: 'bild', bild: b, platzhalter: false };
  }
  const b = erinnerungBild(e.erinnerung.art);
  return b
    ? { art: 'bild', bild: b, platzhalter: false }
    : { art: 'requisit', requisit: { typ: 'erinnerung', art: e.erinnerung.art, gedenktafel: e.gedenktafel }, platzhalter: true };
}

/**
 * Die Darstellungsgröße eines Stücks in Bühnenpixeln (Breite, Höhe) – die eine Angabe, die Pokalschrank, Vitrine,
 * Ehrenplatz und Ziehdarstellung verwenden (die Leiste der Truhe zeigt sie in `LEISTE_MASSSTAB`). Die Größe gehört zum
 * Stück, nicht zum Platz (Auftraggeber, 2026-11-17): Ein kleiner Pokal ist überall klein, auch im hohen obersten Fach und
 * auf einem Ehrenplatz. Das Bild wird in den Kasten seiner Größe eingepasst: ein Platz im Pokalschrank (ein großer Pokal
 * zwei Plätze breit und so hoch wie das oberste Fach), bei Fundstücken die Felder der Vitrine nach ihrer Seltenheit;
 * jeweils ohne `RAND` ringsum.
 */
export function stueckMass(s: Besitzstueck): { readonly b: number; readonly h: number } {
  const kasten = stueckKasten(s);
  const a = stueckAnsicht(s);
  switch (a.art) {
    case 'bild': {
      const e = bild(a.bild);
      const h = Math.min(kasten.h, (kasten.b * e.hoehe) / e.breite);
      return { b: (h * e.breite) / e.hoehe, h };
    }
    case 'requisit': return kasten;
    default: return a satisfies never;
  }
}

/**
 * Höhenfaktor je Liga, damit gekrönte königliche Pokale (deren Krone Teil der Bildhöhe ist) sichtbar größer wirken
 * als ungekrönte Dorf- und Regionalpokale derselben Fachgröße.
 */
const LIGA_GROESSE = { dorf: 0.86, regional: 0.92, koeniglich: 1 } as const satisfies Record<Liga, number>;
/** Zusätzlicher seitlicher Abstand im Pokalschrank, damit breite Henkel nicht in die seitlichen Schrankwände ragen. */
const SCHRANK_SEITENRAND = RAND + 4;

/** Kasten, in den ein Stück eingepasst wird (siehe `stueckMass`). */
function stueckKasten(s: Besitzstueck): { b: number; h: number } {
  switch (s.art) {
    case 'trophaee': {
      const z = ZELLE.pokalschrank;
      const hoch = s.nurOben ? OBERFACH.pokalschrank : 1;
      const skala = s.trophaee.liga === null ? 1 : LIGA_GROESSE[s.trophaee.liga];
      return {
        b: s.groesse.breite * z.b - 2 * SCHRANK_SEITENRAND,
        h: (hoch * z.h - 2 * RAND) * skala,
      };
    }
    case 'fundstueck': {
      const z = ZELLE.vitrine;
      return { b: s.groesse.breite * z.b - 2 * RAND, h: s.groesse.hoehe * z.h - 2 * RAND };
    }
    default: return s satisfies never;
  }
}

/** Maßstab der Stücke in der Leiste der Truhe (ein Bruchteil von `stueckMass`; die Verhältnisse bleiben). */
export const LEISTE_MASSSTAB = 0.6;
