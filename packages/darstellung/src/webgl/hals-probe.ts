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

/**
 * PROTOTYP Skelett-Beine (Variantenvergleich 2026-12-08, `demo/hals.html?bogen=beine`): wie die Beine des Skeletts
 * (Grauschwinge) gezeichnet werden. Alle Varianten außer `heute` lassen den Kontaktschatten und den weich
 * ausgeblendeten Oberschenkel-Ansatz weg (Ursache der grauen Flecken an Schulter und Hüfte).
 * - heute: wie bisher (ein durchgehender, breiter Schaft aus `skelett-glied`)
 * - bild (a): je Abschnitt ein Röhrenknochen-Bild mit Gelenkköpfen (`skelett-knochen`, Bildserver)
 * - schmal (b): durchgehender schmaler Schaft aus `skelett-glied`, Gelenkköpfe an Knie/Ellbogen und Fußgelenk
 * - knochen (c): je Abschnitt ein eigener Knochen aus `skelett-glied` mit verdickten Enden (Hantelprofil)
 */
export type BeinVariante = 'heute' | 'bild' | 'schmal' | 'knochen';
export const BEIN_VARIANTEN: readonly BeinVariante[] = ['heute', 'bild', 'schmal', 'knochen'];
export const BEIN_PROBE: { variante: BeinVariante } = { variante: 'heute' };
