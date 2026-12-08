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
