/**
 * PROTOTYP (Variantenvergleich Halsansatz, 2026-12-08): Schalter für die Lösungsvarianten am Übergang gemalter Kopf → Hals.
 * Nur für den Vergleichsbogen (`demo/hals.html`); nach der Entscheidung des Auftraggebers wird die gewählte Variante fest
 * eingebaut und dieser Schalter gelöscht.
 * - heute: wie bisher
 * - A: Kopf ohne Halsansatz (in allen Posen am Hinterkopf/Kehle abgeschnitten, Hals läuft bis unter den Kopf)
 * - B: längerer, weicherer Übergang (Stumpf bleibt, blendet über längere Strecke, Breite/Farbe angeglichen)
 * - C: Hals über dem Stumpf (Hals deckt den Stumpf, nur der vordere Kopf liegt obenauf)
 * - D: eigene Idee (siehe Bericht)
 */
export type HalsVariante = 'heute' | 'A' | 'B' | 'C' | 'D';
export const HALS_VARIANTEN: readonly HalsVariante[] = ['heute', 'A', 'B', 'C', 'D'];
export const HALS_PROBE: { variante: HalsVariante } = { variante: 'heute' };

/** PROTOTYP Skelett-Beine: heute | schmal (Glied schmaler gezeichnet) | gelenke (schmal plus Gelenkköpfe). */
export type BeinVariante = 'heute' | 'schmal' | 'gelenke';
export const BEIN_VARIANTEN: readonly BeinVariante[] = ['heute', 'schmal', 'gelenke'];
export const BEIN_PROBE: { variante: BeinVariante } = { variante: 'heute' };
