/** Texte des Zielschießens (rein): Wind und Führung des Drachen in Worten, Rückmeldung zu jedem Schuss. */
import { ZIELSCHIESSEN, type Zielbahn, type Zielfuehrung, type Zielwind } from '@drachen/kern';
import { RINGE, type Schuss, type Stand, ring, wertungVon } from './logik.ts';

/** Wind in Worten: „still“, „leicht von links“ … „stürmisch von rechts“. */
export function windText(w: Zielwind): string {
  const s = w.staerke;
  const wie = s < 0.08 ? null : s < 0.25 ? 'leichter' : s < 0.45 ? 'mäßiger' : s < 0.65 ? 'kräftiger' : 'stürmischer';
  return wie ? `${wie} Wind von ${w.richtung > 0 ? 'links' : 'rechts'}` : 'windstill';
}

/** Lage eines Werts der Führung zwischen dem schlechtesten (0) und besten (1) Drachen. */
function anteil(spanne: { readonly bei0: number; readonly bei100: number }, wert: number): number {
  return Math.max(0, Math.min(1, (wert - spanne.bei0) / (spanne.bei100 - spanne.bei0)));
}

const stufe = (a: number, namen: readonly [string, string, string]): string => namen[a < 0.34 ? 0 : a < 0.67 ? 1 : 2];

/** Wie sich der Drache führen lässt, in drei kurzen Angaben (für die Anleitung vor dem Start). */
export function fuehrungText(f: Zielfuehrung): { name: string; wert: string }[] {
  const z = ZIELSCHIESSEN;
  return [
    { name: 'Fadenkreuz', wert: stufe(anteil(z.zittern, f.zittern), ['unruhig', 'leidlich ruhig', 'ruhig']) },
    { name: 'Ladung', wert: stufe(anteil(z.aufladezeit, f.aufladezeit), ['langsam', 'zügig', 'rasch']) },
    { name: 'Reichweite', wert: stufe(anteil(z.reichweite, f.reichweite), ['kurz', 'mittel', 'weit']) },
  ];
}

/** Wohin der Spieler gegen den Wind halten soll (Wind nach rechts → weiter links). */
const gegenrichtung = (richtung: Zielwind['richtung']): string => (richtung > 0 ? 'weiter links' : 'weiter rechts');

/** Wo der Einschlag neben dem Ziel lag. */
function lage(dx: number, dy: number): string {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'Zu weit rechts' : 'Zu weit links';
  return dy > 0 ? 'Zu tief' : 'Zu hoch';
}

/** Rückmeldung zu einem Schuss: kurzer Ausgang fürs Banner und ein Satz, warum (`null` bei einem sauberen Treffer). */
export function schussText(st: Stand, s: Schuss): { titel: string; grund: string | null } {
  const wertung = wertungVon(st.aufgabe.bahn);
  const l = st.lagen[s.ziel]!;
  const dx = s.x - l.x, dy = s.y - l.y;
  let titel: string;
  switch (s.art) {
    case 'zeit':
      return { titel: 'Zeit um', grund: 'Schneller schießen.' };
    case 'daneben':
      titel = 'Daneben';
      break;
    case 'treffer':
      switch (wertung) {
        case 'ringe': {
          const r = ring(s.abstand);
          titel = r === RINGE ? 'Mitte!' : `Ring ${r}`;
          break;
        }
        case 'krug':
          titel = s.zersprungen ? 'Zersprungen!' : 'Nur ein Sprung';
          break;
        default:
          titel = wertung satisfies never;
      }
      break;
    default:
      return s.art satisfies never;
  }
  if (s.grund === null) return { titel, grund: null };
  const grund = s.grund;
  switch (grund) {
    case 'wind':
      return { titel, grund: `Vom Wind verweht – ${gegenrichtung(st.aufgabe.wind.richtung)} halten.` };
    case 'kurz':
      return { titel, grund: 'Zu kurz – höher zielen.' };
    case 'frueh':
      return { titel, grund: 'Zu früh losgelassen – voll laden.' };
    case 'wackeln':
      return { titel, grund: 'Verwackelt – im ruhigen Moment loslassen.' };
    case 'gezielt':
      return { titel, grund: `${lage(dx, dy)} gezielt.` };
    case 'rand':
      return { titel, grund: 'Nicht mittig – in den Bauch zielen.' };
    default:
      return grund satisfies never;
  }
}

/** Zeichen eines getroffenen Ziels auf dem Schussbrett: Ring bei Scheiben, Haken (zersprungen) oder ½ (Sprung) beim Krug. */
export function brettZeichen(bahn: Zielbahn, s: Pick<Schuss, 'abstand' | 'zersprungen'>): string {
  const wertung = wertungVon(bahn);
  switch (wertung) {
    case 'ringe':
      return String(ring(s.abstand));
    case 'krug':
      return s.zersprungen ? '✓' : '½';
    default:
      return wertung satisfies never;
  }
}

/** Meldungen außerhalb eines Schusses. */
export const MELDUNG = {
  bereit: { titel: 'Bereit …', grund: null },
  verpufft: { titel: 'Verpufft!', grund: 'Loslassen, neu laden – früher schießen.' },
  geschafft: { titel: 'Geschafft!', grund: null },
} as const;

/** Hinweise beim ruhigen Auftakt (erstes Ziel): was der Spieler jetzt tun kann. */
export const AUFTAKT = {
  zielen: 'Kreuz aufs Ziel – halten lädt',
  laden: 'Loslassen schießt',
  voll: 'Voll – jetzt loslassen!',
} as const;
