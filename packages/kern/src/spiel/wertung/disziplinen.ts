/** Die Wertung jeder Disziplin in einer vollständigen Tabelle: Eine neue Disziplin fehlt hier als Typfehler. */
import type { Disziplin } from '../typen.ts';
import { KAMPF_WERTUNG } from './kampf.ts';
import { RENN_WERTUNG } from './rennen.ts';
import { SCHAU_WERTUNG } from './schau.ts';
import type { Disziplinwertung } from './schnittstelle.ts';
import { SCHIESS_WERTUNG } from './zielschiessen.ts';

export const DISZIPLINWERTUNG: { readonly [D in Disziplin]: Disziplinwertung<D> } = {
  schau: SCHAU_WERTUNG,
  rennen: RENN_WERTUNG,
  zielschiessen: SCHIESS_WERTUNG,
  kampf: KAMPF_WERTUNG,
};
