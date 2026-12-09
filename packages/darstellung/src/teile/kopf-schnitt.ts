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
 * Form der Linie: offener Linienzug von links bzw. oben nach rechts, endet unter dem Kiefer. Die behaltene Fläche
 * schließt rechts oberhalb an (siehe `schnittFlaeche`).
 */
import type { KopfName, UV } from './manifest.ts';

export type Schnittlinie = readonly UV[];

export interface KopfSchnitt {
  /** Schnittlinie vom Hinterhaupt zur Kehle. */
  linie: Schnittlinie;
  /**
   * Bildpunkt, an dem die Halsachse unter dem Kopf ankommt (Gelenk des Kopfes). Liegt im behaltenen Kopf, mindestens
   * `SCHNITT_WEICH` von der Schnittlinie entfernt. Von dort läuft der Hals noch `halsBis − anker[0]` in Kopfrichtung
   * (waagrecht im Bild) weiter, nur so hoch, wie der Kopf Platz lässt (`halsRaum`), und ragt darum in keiner Pose über
   * den Kopf hinaus. Wo der Kopf bei flachem Hals sitzt, hängt nur von `halsBis` ab.
   */
  anker: UV;
  /** Bis zu dieser Spalte (u) läuft der Hals unter dem Kopf weiter; dort liegt sein Ende verdeckt unter dem Kiefer. */
  halsBis: number;
  /**
   * Volle Höhe (in Bildhöhen v) des Halses dort, wo er unter dem Kopf ankommt: so hoch wie der Hinterkopf an der
   * Schnittlinie. Der Hals verjüngt sich zum Kopf hin darauf, sonst steht er oben und unten über den Kopf hinaus.
   */
  halsHoehe: number;
  /**
   * Wann der Schnitt gilt: `'hals-von-hinten'` nur, wenn der Hals von hinten kommt (sonst führt der Hals den gemalten
   * Halsstumpf weiter); `'immer'` in jeder Pose, weil das Bild keinen Halsstumpf hat, an den der Hals anschließen
   * dürfte (Schädel der Grauschwinge: Die gemalten Halswirbel hätten keinen Kontakt zur gezeichneten Wirbelkette).
   */
  gilt: 'hals-von-hinten' | 'immer';
}

/** Breite des weichen Übergangs an der Schnittlinie (in Bildhöhen). */
export const SCHNITT_WEICH = 0.014;

export const KOPF_SCHNITT = {
  // Eng um den Hinterkopf: Die beiden Ohrstacheln oben links (Spitzen ≈ 0,1/0,12 und 0,07/0,25) und die Spitzen der
  // Wangenstacheln bleiben; die Linie läuft dazwischen am Nacken entlang. Ausnahme ist der lange untere Wangenstachel
  // (Spitze ≈ 0,19/0,54), der nach unten links über den Hals absteht: Die Linie läuft über ihm bis an seinen Fuß
  // (u ≈ 0,3) und darunter zurück, er fällt weg (Wunsch des Auftraggebers 2026-12-08). Wange und Kieferwinkel reichen bis v ≈ 0,68,
  // unter dem Kinn bis v ≈ 0,73. Der gemalte Nacken samt Stachelkamm links gehört zum Hals und fällt weg. Anker unter
  // dem Hinterkopf (u = 0,42): Weiter hinten stand das Halsende im Kampf oben hinter dem Ohrstachel heraus.
  'kopf-kraeftig': {
    linie: [[0.17, 0], [0.09, 0.115], [0.065, 0.252], [0.13, 0.27], [0.19, 0.3], [0.172, 0.355], [0.2, 0.405], [0.205, 0.455], [0.25, 0.47], [0.29, 0.485], [0.305, 0.515], [0.29, 0.55], [0.235, 0.59], [0.27, 0.64], [0.33, 0.68], [0.42, 0.715], [0.5, 0.735], [0.57, 0.73], [0.65, 0.72]],
    anker: [0.42, 0.3968],
    halsBis: 0.546,
    halsHoehe: 0.5,
    gilt: 'hals-von-hinten',
  },
  'kopf-schlank': {
    linie: [[0, 0.52], [0.1, 0.55], [0.2, 0.62], [0.28, 0.665], [0.34, 0.69], [0.4, 0.7], [0.5, 0.7]],
    anker: [0.2105, 0.4956],
    halsBis: 0.324,
    halsHoehe: 0.38,
    gilt: 'hals-von-hinten',
  },
  // Um die nach unten zeigende Spitze der Ohrflosse herum (≈ 0,08/0,72), unter dem untersten Wangenstachel
  // (bis v ≈ 0,645) durch, dann die Kieferlinie zur Kehle.
  'kopf-funke': {
    linie: [[0, 0.5], [0.06, 0.74], [0.09, 0.72], [0.16, 0.6], [0.2, 0.575], [0.22, 0.585], [0.3, 0.6], [0.315, 0.65], [0.41, 0.655], [0.46, 0.68], [0.52, 0.71], [0.62, 0.7]],
    anker: [0.3248, 0.4193],
    halsBis: 0.53,
    halsHoehe: 0.4,
    gilt: 'hals-von-hinten',
  },
  // Der Lindwurm trägt links einen breiten Hals mit großen Schuppen: Schnitt am Hinterhaupt, wo die Hautfalten des
  // Kopfes beginnen (dort hat der Kopf eine eigene Kante; weiter links stünden gemalte Halsschuppen auf dem Hals).
  // Der Hinterkopf ist an der Schnittlinie samt Kehle fast 0,7 Bildhöhen hoch (v ≈ 0,02–0,69); mit kleinerer Halshöhe
  // lief der breite Hals hinter der Brust zu einem dünnen Stiel unter dem Kopf zusammen.
  // Anker unter dem Hinterkopf nahe der Schnittlinie: Weiter links stand der steile Hals im Kampf als Säule neben dem Kopf.
  'kopf-wurm': {
    linie: [[0.33, 0], [0.355, 0.12], [0.375, 0.25], [0.385, 0.38], [0.385, 0.5], [0.39, 0.58], [0.41, 0.665], [0.45, 0.685], [0.52, 0.67], [0.6, 0.67]],
    anker: [0.4, 0.4],
    halsBis: 0.5,
    halsHoehe: 0.68,
    gilt: 'hals-von-hinten',
  },
  // Unter der Mähne; die Haarsträhnen über dem Schnitt bleiben. Die Linie endet an der Kehle (u = 0,37, vor dem gemalten
  // Hals, der unten bis u ≈ 0,35 reicht): Rechts davon bleibt alles, auch der lange Bartfaden, der von der Oberlippe unter
  // dem Kiefer nach hinten hängt (u ≈ 0,49–0,92, v bis 0,84) – er gehört wie im Standbild zum Kopf. Der Hals kommt in der
  // Mitte der Mähne an (Schädel v ≈ 0,27–0,55), sonst steht er oben als Keil über der Mähne heraus; er läuft nur knapp
  // unter die Mähne, sonst ragt sein Ende bei steil kommendem Hals (liegend) über den Kopf.
  'kopf-himmel': {
    linie: [[0, 0.4], [0.1, 0.42], [0.2, 0.45], [0.28, 0.5], [0.33, 0.56], [0.36, 0.6], [0.37, 0.6]],
    anker: [0.21, 0.4],
    halsBis: 0.32,
    halsHoehe: 0.3,
    gilt: 'hals-von-hinten',
  },
} as const satisfies Record<KopfName, KopfSchnitt>;

/**
 * Schädel der Grauschwinge (`teile-skelett/skelett-kopf`, deckungsgleich mit `kopf-schlank`): hinter dem
 * Hinterhaupt-Höcker, unter dem Gelenkkopf und hinter dem Kiefergelenk; die gemalten Halswirbel fallen weg. Die
 * Wirbelkette sitzt als oberes Band über der Halsachse. Wie in den Szenenbildern (Gruft, Wächterhalle) mündet sie
 * hinten am Schädel auf Höhe der unteren Augenhöhle (Bild v ≈ 0,35–0,47) hinter dem Kiefergelenk, nicht unten am
 * Kiefer. Der Anker (Halsachse, Mitte des Halsstreifens der Höhe `halsHoehe`) liegt darum bei v = 0,5.
 */
export const SKELETT_KOPF_SCHNITT: KopfSchnitt = {
  linie: [[0, 0.3], [0.27, 0.36], [0.29, 0.47], [0.33, 0.53], [0.36, 0.555], [0.375, 0.575], [0.37, 0.62], [0.38, 0.66], [0.38, 0.75], [0.7, 0.75]],
  anker: [0.41, 0.5],
  halsBis: 0.5,
  halsHoehe: 0.3,
  // Regel des Auftraggebers (2026-12-08): Der Schädel der Grauschwinge hat nie eine eigene Wirbelsäule.
  gilt: 'immer',
};

/**
 * Wie der Hals am Kopf ankommt, wenn das Kopfbild mit dem Schnitt `schnitt` gezeichnet wird: Gilt der Schnitt immer,
 * kommt der Hals stets von hinten (Kopf geschnitten), auch wo die Pose den Hals von unten bringt.
 */
export function wirksamerAnsatz(ansatz: 'unten' | 'hinten', schnitt: KopfSchnitt): 'unten' | 'hinten' {
  return schnitt.gilt === 'immer' ? 'hinten' : ansatz;
}

/**
 * Behaltene Fläche als geschlossenes Vieleck: die Linie, vom Endpunkt senkrecht nach unten aus dem Bild, rechts herum
 * und über den oberen Bildrand zurück nach links. Rechts vom Endpunkt bleibt also alles (Schnauze, Kinn).
 */
export function schnittFlaeche(linie: Schnittlinie): UV[] {
  const s = linie[0]!, e = linie.at(-1)!;
  return [...linie, [e[0], 2], [2, 2], [2, -1], [-1, -1], [-1, s[1]]];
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

/**
 * Platz für das Halsende unter dem Kopf in der Bildspalte `u`: wie weit (in Bildhöhen) der Kopf über (`oben`) und unter
 * (`unten`) der Halsachse v = `anker[1]` reicht – im gemalten Umriss `kontur` und auf der behaltenen Seite des Schnitts,
 * abzüglich `rand`. Liegt die Achse in der Spalte nicht im Kopf, ist kein Platz (0).
 */
export function halsRaum(kontur: readonly UV[], schnitt: KopfSchnitt, u: number, rand: number): { oben: number; unten: number } {
  const v0 = schnitt.anker[1];
  const a = spalte(kontur, u, v0), b = spalte(schnittFlaeche(schnitt.linie), u, v0);
  if (!a || !b) return { oben: 0, unten: 0 };
  return { oben: Math.max(0, v0 - Math.max(a[0], b[0]) - rand), unten: Math.max(0, Math.min(a[1], b[1]) - v0 - rand) };
}

/** Abschnitt [v oben, v unten] der Bildspalte u im Vieleck p, der v0 enthält (oder null). */
function spalte(p: readonly UV[], u: number, v0: number): [number, number] | null {
  const vs: number[] = [];
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ui, vi] = p[i]!, [uj, vj] = p[j]!;
    if (ui > u !== uj > u) vs.push(vi + ((u - ui) * (vj - vi)) / (uj - ui));
  }
  vs.sort((x, y) => x - y);
  for (let k = 0; k + 1 < vs.length; k += 2) if (vs[k]! <= v0 && v0 <= vs[k + 1]!) return [vs[k]!, vs[k + 1]!];
  return null;
}

function innen(u: number, v: number, p: readonly UV[]): boolean {
  let drin = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ui, vi] = p[i]!, [uj, vj] = p[j]!;
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) drin = !drin;
  }
  return drin;
}
