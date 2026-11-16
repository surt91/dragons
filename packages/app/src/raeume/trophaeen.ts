/**
 * Bilder der ausstellbaren Stücke (Kontor und Trophäenzimmer, ADR 0023): gemalte Trophäen (in situ im Pokalschrank des
 * Kontors gezeichnet, werkzeuge/raeume/insitu.py `kontor-trophaee-*`), die Plakette der Stapel und die Platzhalter für
 * das, wovon es noch kein Bild gibt (Championpokal, besondere Fundstücke). Rein; die Bühne und die Fenster nutzen es.
 */
import type { Besitzstueck, Seltenheit, Trophaee, TrophaeenArt } from '@drachen/kern';
import { bild, gibtBild } from './bilder.ts';
import type { BildId, Requisit } from './typen.ts';

/**
 * Gezeichnete Form je Trophäenart. PLATZHALTER: Der Championpokal hat noch keine eigene Form und kein Bild und erscheint
 * als Meisterpokal (design/beobachtungen/raeume-und-bilder.md).
 */
const REQUISIT_FORM = {
  pokal: 'pokal', rosette: 'rosette', meisterpokal: 'meisterpokal', championpokal: 'meisterpokal', ehrenteller: 'ehrenteller', urkunde: 'urkunde',
} as const satisfies Record<TrophaeenArt, string>;

/** Steht die Trophäe mit einem fremden Bild da (Championpokal als Meisterpokal)? */
const ERSATZ_FORM = {
  pokal: false, rosette: false, meisterpokal: false, championpokal: true, ehrenteller: false, urkunde: false,
} as const satisfies Record<TrophaeenArt, boolean>;

/** Gezeichnete Trophäe: Form aus Art und Disziplin, Material aus der Liga (Dorf Zinn, Regional Messing, Königlich Gold mit Krone). */
export function trophaeenRequisit(t: Trophaee): Requisit {
  return {
    typ: 'trophaee', art: REQUISIT_FORM[t.art], disziplin: t.disziplin, stufe: t.stufe, anzahl: t.anzahl, krone: t.liga === 'koeniglich',
    material: t.liga === 'dorf' ? 'zinn' : t.liga === 'regional' ? 'messing' : 'gold',
  };
}

/**
 * Gemaltes Bild einer Trophäe: Pokale je Disziplin und Material, Rosetten in Silber und Bronze, Meisterpokal (auch für
 * den Championpokal), Ehrenteller, gerahmte Urkunde. `null`, wenn es keines gibt.
 */
export function trophaeenBild(t: Trophaee): BildId | null {
  const r = trophaeenRequisit(t);
  if (r.typ !== 'trophaee') return null;
  if (r.art === 'pokal') return t.disziplin ? `kontor/trophaee-${t.disziplin}-${r.material}` : null;
  if (r.art === 'rosette') return `kontor/trophaee-rosette-${r.stufe === 'bronze' ? 'bronze' : 'silber'}`;
  return `kontor/trophaee-${r.art}`;
}

/**
 * Vergrößerung, in der die Trophäen und die Plakette gezeichnet sind: Bildpixel je Bühnenpixel im Kontor. Die Bilder
 * stehen so groß im Schrank, wie sie dort gezeichnet wurden (kein einheitlicher Anker-Maßstab für Teller, Kelch und
 * Urkunde). Im Trophäenzimmer stehen sie näher und größer (`TROPHAEEN_ZOOM_ZIMMER`).
 */
export const TROPHAEEN_ZOOM = 3;
export const TROPHAEEN_ZOOM_ZIMMER = 2.2;
export const PLAKETTE_ZOOM = 4;
/** Schreibfläche der gemalten Plakette (Bildanteile). */
export const PLAKETTE_FLAECHE = [0.2, 0.15, 0.8, 0.6] as const;

/** Wie ein Stück erscheint: als gemaltes Bild oder als gezeichneter Platzhalter. */
export type StueckAnsicht =
  | { readonly art: 'bild'; readonly bild: BildId; readonly platzhalter: boolean }
  | { readonly art: 'requisit'; readonly requisit: Requisit; readonly platzhalter: true };

/**
 * Bild eines Stücks: Trophäen gemalt (der Championpokal als Meisterpokal, als Platzhalter vermerkt), Fundstücke als
 * gezeichneter Platzhalter je Seltenheit, bis ihre Bilder gemalt sind (`trophaeenzimmer/fundstueck-<id>`).
 */
export function stueckAnsicht(s: Besitzstueck): StueckAnsicht {
  switch (s.art) {
    case 'trophaee': {
      const b = trophaeenBild(s.trophaee);
      return b && gibtBild(b)
        ? { art: 'bild', bild: b, platzhalter: ERSATZ_FORM[s.trophaee.art] }
        : { art: 'requisit', requisit: trophaeenRequisit(s.trophaee), platzhalter: true };
    }
    case 'fundstueck': {
      const b = `trophaeenzimmer/fundstueck-${s.fundstueck.id}`;
      return gibtBild(b) ? { art: 'bild', bild: b, platzhalter: false } : { art: 'requisit', requisit: fundstueckRequisit(s.fundstueck.seltenheit), platzhalter: true };
    }
    default: return s satisfies never;
  }
}

export function fundstueckRequisit(seltenheit: Seltenheit): Requisit {
  return { typ: 'fundstueck', seltenheit };
}

/** Höhe eines gemalten Stücks auf der Bühne bei dieser Vergrößerung. */
export function stueckHoehe(b: BildId, zoom: number): number {
  return bild(b).hoehe / zoom;
}
