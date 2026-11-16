/**
 * Bilder der ausstellbaren Stücke (Kontor und Trophäenzimmer, ADR 0023): gemalte Trophäen in zwei Fassungen (`Fassung`),
 * die Plakette der Stapel und die gezeichneten Platzhalter für das, wovon es kein Bild gibt. Rein; die Bühne und die
 * Fenster nutzen es.
 */
import type { AusstellstueckInfo, Besitzstueck, ErinnerungsArt, Liga, Seltenheit, Trophaee, TrophaeenArt } from '@drachen/kern';
import { bild, gibtBild } from './bilder.ts';
import { OBERFACH, RAND, ZELLE } from './daten/trophaeenzimmer.ts';
import type { BildId, Requisit } from './typen.ts';

/** Gezeichnete Form je Trophäenart, falls ein Bild fehlt (der Championpokal hat keine eigene und nimmt die des Meisterpokals). */
const REQUISIT_FORM = {
  pokal: 'pokal', rosette: 'rosette', meisterpokal: 'meisterpokal', championpokal: 'meisterpokal', ehrenteller: 'ehrenteller', urkunde: 'urkunde',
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

/**
 * Wo ein Stück gezeigt wird, und damit welches Bild: im Regal des Kontors die kleinen Bilder, die dort in situ gemalt
 * sind (werkzeuge/raeume/insitu.py `kontor-trophaee-*`; klein wirken sie besser als verkleinerte große), im
 * Trophäenzimmer und in seinen Fenstern die Einzelbilder in hoher Auflösung (werkzeuge/raeume/schaustuecke.py).
 */
export type Fassung = 'kontor' | 'zimmer';

/** Ordner und Präfix der Trophäenbilder je Fassung. */
const TROPHAEEN_FASSUNG = {
  kontor: 'kontor/trophaee-',
  zimmer: 'trophaeenzimmer/trophaee-',
} as const satisfies Readonly<Record<Fassung, string>>;

/**
 * Gemaltes Bild einer Trophäe in der Fassung `fassung`: Pokale je Disziplin und Material, Rosetten in Silber und
 * Bronze, Meisterpokal, Championpokal (Gold), Ehrenteller, gerahmte Urkunde. `null`, wenn es keines gibt. Die Urkunde
 * ist flach (`TROPHAEEN_FORM`) und steht nur im Kontor-Regal; im Zimmer ist sie die Erinnerung „Zuchterfolg“, darum
 * hat sie nur die kleine Fassung.
 */
export function trophaeenBild(t: Trophaee, fassung: Fassung): BildId | null {
  const ordner = TROPHAEEN_FASSUNG[fassung];
  switch (t.art) {
    case 'pokal': {
      const { material } = t.liga === null ? OHNE_LIGA : LIGA_MATERIAL[t.liga];
      return t.disziplin ? `${ordner}${t.disziplin}-${material}` : null;
    }
    case 'rosette': return `${ordner}rosette-${t.stufe === 'bronze' ? 'bronze' : 'silber'}`;
    case 'meisterpokal': case 'championpokal': case 'ehrenteller': return `${ordner}${t.art}`;
    case 'urkunde': return `${TROPHAEEN_FASSUNG.kontor}urkunde`;
    default: return t.art satisfies never;
  }
}

/**
 * Vergrößerung, in der die Trophäen und die Plakette gezeichnet sind: Bildpixel je Bühnenpixel im Kontor. Die Bilder
 * stehen so groß im Schrank, wie sie dort gezeichnet wurden (kein einheitlicher Anker-Maßstab für Teller, Kelch und
 * Urkunde). Im Trophäenzimmer gilt `stueckMass`.
 */
export const TROPHAEEN_ZOOM = 3;
export const PLAKETTE_ZOOM = 4;
/** Schreibfläche der gemalten Plakette (Bildanteile). */
export const PLAKETTE_FLAECHE = [0.2, 0.15, 0.8, 0.6] as const;

/** Wie ein Stück erscheint: als gemaltes Bild oder als gezeichneter Platzhalter. */
export type StueckAnsicht =
  | { readonly art: 'bild'; readonly bild: BildId; readonly platzhalter: boolean }
  | { readonly art: 'requisit'; readonly requisit: Requisit; readonly platzhalter: true };

/**
 * Bild eines Stücks in der Fassung `fassung`: Trophäen und Fundstücke gemalt (`trophaeenzimmer/fundstueck-<id>`, nur im
 * Zimmer); fehlt ein Bild, ein gezeichneter Platzhalter (Trophäe nach Art, Fundstück nach Seltenheit).
 */
export function stueckAnsicht(s: Besitzstueck, fassung: Fassung): StueckAnsicht {
  switch (s.art) {
    case 'trophaee': {
      const b = trophaeenBild(s.trophaee, fassung);
      return b && gibtBild(b)
        ? { art: 'bild', bild: b, platzhalter: false }
        : { art: 'requisit', requisit: trophaeenRequisit(s.trophaee), platzhalter: true };
    }
    case 'fundstueck': {
      const b = `trophaeenzimmer/fundstueck-${s.fundstueck.id}`;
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

export function fundstueckRequisit(seltenheit: Seltenheit): Requisit {
  return { typ: 'fundstueck', seltenheit };
}

/**
 * Gemaltes Bild einer Erinnerung im Rahmen der Erinnerungswand (deckend, im Innenmaß des Rahmens). Bildnis und Moment
 * zeichnet die App aus dem Drachen (Renderer); dort und wo ein Bild fehlt, steht die gezeichnete Form.
 */
const ERINNERUNG_BILD = {
  bildnis: null, moment: null, schleife: 'trophaeenzimmer/erinnerung-schleife', zuchterfolg: 'trophaeenzimmer/erinnerung-zuchterfolg',
  brief: 'trophaeenzimmer/erinnerung-brief', jahresbild: 'trophaeenzimmer/erinnerung-jahresbild',
} as const satisfies Readonly<Record<ErinnerungsArt, BildId | null>>;

export function erinnerungBild(art: ErinnerungsArt): BildId | null {
  const b = ERINNERUNG_BILD[art];
  return b !== null && gibtBild(b) ? b : null;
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
  const a = stueckAnsicht(s, 'zimmer');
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

/** Kasten, in den ein Stück eingepasst wird (siehe `stueckMass`). */
function stueckKasten(s: Besitzstueck): { b: number; h: number } {
  switch (s.art) {
    case 'trophaee': {
      const z = ZELLE.pokalschrank;
      const hoch = s.nurOben ? OBERFACH.pokalschrank : 1;
      return { b: s.groesse.breite * z.b - 2 * RAND, h: hoch * z.h - 2 * RAND };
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
