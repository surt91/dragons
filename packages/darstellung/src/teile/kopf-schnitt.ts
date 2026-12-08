/**
 * Schnittlinie „Kopf ohne Halsansatz“ je gemaltem Kopf (Entscheidung des Auftraggebers 2026-12-08, Variante A).
 *
 * Kommt der Hals von hinten (`ansatz: 'hinten'`: schlafend, gestreckt, Papierfigur), wird der gemalte Kopf an dieser
 * Linie abgeschnitten: Was rechts oberhalb liegt (Schädel samt Wange, Kieferwinkel und Kiefer), bleibt; der gemalte
 * Halsstumpf darunter bzw. dahinter fällt weg. Der Hals der Figur läuft dort bis unter den Kopf.
 *
 * Die Linien sind am Bild abgelesen (Bildkoordinaten u, v nach unten, wie in `manifest.ts`), nicht geschätzt:
 * Sie folgen vom Hinterhaupt über die Unterkante von Wange und Kieferwinkel zur Kehle und enden hinter dem Kinn
 * außerhalb des Bildumrisses. Der Hals ist in den Bildern nicht vom Kopf getrennt gemalt (gleiche Schuppen, keine
 * Kante), darum ist die Grenze eine gezeichnete Entscheidung und kein Messwert aus der Deckung.
 *
 * Form: offener Linienzug von links bzw. oben nach rechts. Die behaltene Fläche schließt rechts oberhalb an
 * (siehe `schnittFlaeche`).
 */
import type { KopfName, UV } from './manifest.ts';

export type Schnittlinie = readonly UV[];

export const KOPF_SCHNITT = {
  // Wange und Kieferwinkel reichen bis v ≈ 0,68 (hinter den Wangenstacheln) und bis v ≈ 0,73 unter dem Kinn.
  'kopf-kraeftig': [[0, 0.56], [0.15, 0.6], [0.27, 0.64], [0.33, 0.68], [0.42, 0.715], [0.5, 0.735], [0.57, 0.73], [0.65, 0.72]],
  'kopf-schlank': [[0, 0.52], [0.1, 0.55], [0.2, 0.62], [0.28, 0.665], [0.34, 0.69], [0.4, 0.7], [0.5, 0.7]],
  // Unterkante der Ohrflosse, dann die Kieferlinie zur Kehle.
  'kopf-funke': [[0, 0.5], [0.15, 0.55], [0.22, 0.585], [0.33, 0.6], [0.4, 0.64], [0.46, 0.68], [0.52, 0.71], [0.62, 0.7]],
  // Der Lindwurm trägt links einen breiten Hals mit großen Schuppen: Schnitt senkrecht am Hinterhaupt.
  'kopf-wurm': [[0.3, 0], [0.33, 0.2], [0.35, 0.4], [0.35, 0.52], [0.37, 0.58], [0.4, 0.665], [0.45, 0.685], [0.52, 0.67], [0.6, 0.67]],
  // Unter der Mähne; die Haarsträhnen über dem Schnitt bleiben.
  'kopf-himmel': [[0, 0.4], [0.1, 0.42], [0.2, 0.45], [0.28, 0.5], [0.33, 0.56], [0.36, 0.6], [0.45, 0.6]],
} as const satisfies Record<KopfName, Schnittlinie>;

/** Schädel der Grauschwinge (`teile-skelett/skelett-kopf`, deckungsgleich mit `kopf-schlank`): hinter dem Hinterhaupt-Höcker, unter dem Gelenkkopf, die gemalten Halswirbel fallen weg. */
export const SKELETT_KOPF_SCHNITT: Schnittlinie = [
  [0, 0.3], [0.27, 0.36], [0.29, 0.47], [0.33, 0.53], [0.38, 0.565], [0.45, 0.565], [0.465, 0.6], [0.465, 0.8], [0.7, 0.8],
];

/** Behaltene Fläche als geschlossenes Vieleck: die Linie, rechts weit hinaus, über den oberen Bildrand zurück nach links. */
export function schnittFlaeche(linie: Schnittlinie): UV[] {
  const s = linie[0]!, e = linie.at(-1)!;
  return [...linie, [2, e[1]], [2, -1], [-1, -1], [-1, s[1]]];
}

/**
 * Vorzeichenbehafteter Abstand (in Bildhöhen) eines Bildpunkts zur Schnittlinie: negativ auf der behaltenen Seite.
 * `seiten` = Bildbreite / Bildhöhe, damit der Abstand in u und v gleich zählt.
 */
export function schnittAbstand(u: number, v: number, linie: Schnittlinie, flaeche: readonly UV[], seiten: number): number {
  let d = Infinity;
  for (let i = 1; i < linie.length; i++) {
    const [au, av] = linie[i - 1]!, [bu, bv] = linie[i]!;
    const ax = au * seiten, bx = bu * seiten, px = u * seiten;
    const dx = bx - ax, dy = bv - av;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (v - av) * dy) / Math.max(1e-12, dx * dx + dy * dy)));
    d = Math.min(d, Math.hypot(px - ax - t * dx, v - av - t * dy));
  }
  return innen(u, v, flaeche) ? -d : d;
}

function innen(u: number, v: number, p: readonly UV[]): boolean {
  let drin = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ui, vi] = p[i]!, [uj, vj] = p[j]!;
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) drin = !drin;
  }
  return drin;
}
