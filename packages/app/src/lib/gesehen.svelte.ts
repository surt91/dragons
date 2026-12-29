/**
 * Ob ein Element schon einmal im Bild war (auch in rollenden Bereichen). Lange Listen zeichnen ihre Porträts damit erst,
 * wenn man hinrollt: Das Zuchtbuch eines späten Gestüts hat mehrere hundert.
 *
 * `im` ist `null`, bis der Browser die Lage zum ersten Mal gemeldet hat, danach `false` und ab dem ersten Erscheinen
 * für immer `true`.
 */
import type { Action } from 'svelte/action';

/** Bilder entstehen etwas, bevor sie ins Blickfeld rollen. */
const VORLAUF = '40%';

const melder = new WeakMap<Element, (im: boolean) => void>();
let beobachter: IntersectionObserver | null = null;

function beobachte(e: Element, melde: (im: boolean) => void): () => void {
  // `scrollMargin` gilt für rollende Bereiche im Fenster; ältere Browser kennen es nicht und zeichnen ohne Vorlauf
  beobachter ??= new IntersectionObserver((lagen) => {
    for (const l of lagen) melder.get(l.target)?.(l.isIntersecting);
  }, { rootMargin: VORLAUF, scrollMargin: VORLAUF } as IntersectionObserverInit);
  melder.set(e, melde);
  beobachter.observe(e);
  return () => {
    melder.delete(e);
    beobachter?.unobserve(e);
  };
}

export interface Gesehen {
  readonly im: boolean | null;
  /** Ans Element hängen: `use:gesehen.anker`. */
  readonly anker: Action<Element>;
}

export function verfolgeGesehen(): Gesehen {
  let im = $state<boolean | null>(null);
  return {
    get im() {
      return im;
    },
    anker: (e) => {
      const ende = beobachte(e, (jetzt) => {
        im = jetzt;
        if (jetzt) ende();
      });
      return { destroy: ende };
    },
  };
}
