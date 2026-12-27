/** Kampftempo (ADR 0061): die Uhr des ganzen K.-o.-Kampfs. Die Regeln und die Wertung bleiben gleich. */
export const KAMPFTEMPO = {
  ruhig: { name: 'ruhig', faktor: 0.65 },
  normal: { name: 'normal', faktor: 1 },
  flott: { name: 'flott', faktor: 1.25 },
} as const satisfies Readonly<Record<string, { readonly name: string; readonly faktor: number }>>;

export type Kampftempo = keyof typeof KAMPFTEMPO;
export const KAMPFTEMPI = Object.keys(KAMPFTEMPO) as Kampftempo[];
export const istKampftempo = (x: unknown): x is Kampftempo => typeof x === 'string' && x in KAMPFTEMPO;
