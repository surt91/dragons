/**
 * „Karte lesen“ – Zeichen der Landmarken wie auf einer alten, mit Tinte gezeichneten Karte (SVG-Pfade im Feld 0…24,
 * nur Striche). Eine neue Landmarke im Kern meldet hier einen Typfehler.
 */
import type { LandmarkeId } from '@drachen/kern';

/** Pfade je Landmarke (Strich in Tintenfarbe; `fuellung` wird zusätzlich leicht gefüllt). */
export interface LandmarkenZeichen {
  readonly striche: string;
  readonly fuellung?: string;
}

export const LANDMARKEN_ZEICHEN: Readonly<Record<LandmarkeId, LandmarkenZeichen>> = {
  // Eiche: runde Krone auf kurzem Stamm
  eiche: { fuellung: 'M12 3c-4 0-7 3-7 6.5 0 3 2.5 5.5 7 5.5s7-2.5 7-5.5C19 6 16 3 12 3z', striche: 'M12 15v6M9 21h6M9 9.5c1 .8 2 .8 3 0M13 7c1 .6 2 .6 2.6-.2' },
  // Quelle: Kreis mit Wellen
  quelle: { fuellung: 'M12 8a5 4 0 1 1 0 8 5 4 0 1 1 0-8z', striche: 'M8.5 12c1-.8 2-.8 3.5 0s2.5.8 3.5 0M4 18c2-1 4-1 6 0M14 18c2-1 4-1 6 0' },
  // Hütte: Giebeldach und Tür
  huette: { fuellung: 'M5 12h14v8H5z', striche: 'M3 13l9-8 9 8M10.5 20v-4.5h3V20' },
  // Meiler: kegelförmiger Haufen mit Rauch
  meiler: { fuellung: 'M4 20c2-6 5-9 8-9s6 3 8 9z', striche: 'M12 11V8M12 6.5c-1-1.2 1-2 0-3.5M10 20l1-4M14 20l-1-4' },
  // Wrack: schräger Rumpf mit gebrochenem Mast
  wrack: { fuellung: 'M3 15l17-3-2 6H6z', striche: 'M10 14L8 5M8 5l5 3M3 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0' },
  // Pfahl: einzelner Pfosten mit Querbalken
  pfahl: { striche: 'M12 3v18M8 21h8M9 7h6M10 3h4' },
  // Felsnadel: spitzer Fels
  felsnadel: { fuellung: 'M9 21l2-17 2 0 3 17z', striche: 'M11 4l1-1 1 1M12 9l1 3M11 14l1.5 2' },
  // Turm: Mauerturm mit Zinnen
  turm: { fuellung: 'M7 7h10v14H7z', striche: 'M7 7V4h2v2h2V4h2v2h2V4h2v3M11 21v-4h2v4M11.5 10h1v2h-1z' },
  // Brunnen: runder Rand mit Dach
  brunnen: { fuellung: 'M6 15h12v5H6z', striche: 'M5 9l7-5 7 5M7 9v6M17 9v6M12 9v3' },
  // Tor: Bogen zwischen zwei Pfeilern
  tor: { fuellung: 'M4 5h4v16H4zM16 5h4v16h-4z', striche: 'M8 9c0-3 2-4 4-4s4 1 4 4M4 5h16' },
  // Menhir: aufrechter, gerundeter Stein
  menhir: { fuellung: 'M9 21c-1-6 0-14 3-17 3 3 4 11 3 17z', striche: 'M5 21h14M11 10l1.5 1M12 15l-1 1' },
  // Kiefer: schlanker Nadelbaum
  kiefer: { fuellung: 'M12 3l-5 8h3l-4 6h12l-4-6h3z', striche: 'M12 17v4M10 21h4' },
};
