/**
 * Passung der Bühne ohne Rahmen (design/grafik/papiertheater-umsetzung.md 5.3: „Das Raumbild reicht bis zum Rand“).
 * Die Bühne füllt die Fläche über der Leiste und wird dafür an einer Seite leicht beschnitten, solange der Beschnitt
 * klein bleibt (Standard: insgesamt höchstens 10 % der Bühnenhöhe oder -breite; bei 16:9 mit Leiste sind es rund
 * 7 %, also 64 Bühnenpixel). Beschnitten wird senkrecht nur oben (Himmel, Decke), weil unten Wege und Ausgänge liegen.
 * Bedienelemente auf der Bühne (Raumtitel, Schilder, Pfeile) rücken unter den beschnittenen Rand (--sicht-oben). Bei stark abweichendem Seitenverhältnis bleibt die ganze Bühne sichtbar (Ränder aus Buchleinen).
 */
export interface Passung {
  readonly skala: number;
  readonly links: number;
  readonly oben: number;
}

export function buehnePassen(verfuegbarB: number, verfuegbarH: number, inhaltB: number, inhaltH: number, maxBeschnitt = 0.1): Passung {
  if (!(verfuegbarB > 0 && verfuegbarH > 0 && inhaltB > 0 && inhaltH > 0)) return { skala: 1, links: 0, oben: 0 };
  const fuellen = Math.max(verfuegbarB / inhaltB, verfuegbarH / inhaltH);
  const beschnittB = (inhaltB * fuellen - verfuegbarB) / (inhaltB * fuellen);
  const beschnittH = (inhaltH * fuellen - verfuegbarH) / (inhaltH * fuellen);
  const skala = Math.max(beschnittB, beschnittH) <= maxBeschnitt ? fuellen : Math.min(verfuegbarB / inhaltB, verfuegbarH / inhaltH);
  // Beschnitt nur oben (Himmel, Decke): Unten liegen die Wege und Ausgänge, die Hotspots bleiben ganz erreichbar
  const ueberH = verfuegbarH - inhaltH * skala;
  return { skala, links: (verfuegbarB - inhaltB * skala) / 2, oben: ueberH < 0 ? ueberH : ueberH / 2 };
}
