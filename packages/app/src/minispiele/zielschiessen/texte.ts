/** Texte des Zielschießens (rein): Wind und Führung des Drachen in Worten, Rückmeldung zu jedem Schuss. */
import { type ProbenMass, ZIELSCHIESSEN, type Zielbahn, type Zielfuehrung, type Zielwind, schiessstand } from '@drachen/kern';
import { anzahl, zahlwort } from '../../lib/texte.ts';
import { ZIELE_FALLEN, type ZielGestalt } from './kulisse.ts';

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

/**
 * Rückmeldung zu einem Schuss: kurzer Ausgang fürs Banner und ein Satz, warum (`null` bei einem sauberen Treffer). In
 * einer Probe „alle Ziele“ (ADR 0045) zählen keine Punkte; ein Treffer unter dem Mindest-Ring ist „zu schwach“. Wer dem
 * Personal zuschaut (`zuschauen`), liest nur die Ursache, keinen Rat.
 */
export function schussText(st: schiessstand.Stand, s: schiessstand.Schuss, mass: ProbenMass = 'ergebnis', zuschauen = false): { titel: string; grund: string | null } {
  const wertung = schiessstand.wertungVon(st.aufgabe.ziele[s.ziel]?.bahn ?? st.aufgabe.bahn);
  const l = st.lagen[s.ziel]!;
  const dx = s.x - l.x, dy = s.y - l.y;
  const mitRat = (ursache: string, rat: string): string => (zuschauen ? `${ursache}.` : `${ursache} – ${rat}.`);
  let titel: string;
  switch (s.art) {
    case 'zeit':
      return { titel: 'Zeit um', grund: zuschauen ? null : 'Schneller schießen.' };
    case 'daneben':
      titel = 'Daneben';
      break;
    case 'treffer':
      switch (wertung) {
        case 'ringe': {
          const r = schiessstand.ring(s.abstand);
          titel = r === schiessstand.RINGE ? 'Mitte!' : `Ring ${r}`;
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
  switch (mass) {
    case 'ergebnis':
      // Was der Schuss zählt, steht im Banner wie auf dem Schussbrett (ADR 0021).
      if (s.wert > 0) titel = `${titel} +${s.wert}`;
      break;
    case 'ziele':
      if (schiessstand.zuSchwach(st.aufgabe, s)) {
        return { titel: `${titel} – zu schwach`, grund: `Erst ab Ring ${schiessstand.mindestRing(st.aufgabe)} reicht es – näher zur Mitte.` };
      }
      break;
    default:
      mass satisfies never;
  }
  if (s.grund === null) return { titel, grund: null };
  const grund = s.grund;
  switch (grund) {
    case 'wind':
      return { titel, grund: mitRat('Vom Wind verweht', `${gegenrichtung(st.aufgabe.wind.richtung)} halten`) };
    case 'kurz':
      return { titel, grund: mitRat('Zu kurz', 'höher zielen') };
    case 'frueh':
      return { titel, grund: mitRat('Zu früh losgelassen', 'voll laden') };
    case 'wackeln':
      return { titel, grund: mitRat('Verwackelt', 'im ruhigen Moment loslassen') };
    case 'gezielt':
      return { titel, grund: `${lage(dx, dy)} gezielt.` };
    case 'rand':
      return { titel, grund: mitRat('Nicht mittig', 'in den Bauch zielen') };
    default:
      return grund satisfies never;
  }
}

/** Zeichen eines Schusses auf dem Schussbrett: seine Punkte (Ring, zersprungener Krug, Krug mit Sprung). */
export function brettZeichen(s: Pick<schiessstand.Schuss, 'wert'>): string {
  return String(s.wert);
}

/** Meldung vor dem ersten Ziel. */
export const BEREIT = { titel: 'Bereit …', grund: null } as const;

/** Meldung und Ansage, wenn die Ladung verpufft. Wer dem Personal zuschaut, liest keinen Rat. */
export function verpufftText(zuschauen: boolean): { meldung: { titel: string; grund: string | null }; ansage: string } {
  return {
    meldung: { titel: 'Verpufft!', grund: zuschauen ? null : 'Loslassen, neu laden – früher schießen.' },
    ansage: `Die Ladung ist verpufft.${zuschauen ? '' : ' Loslassen und neu laden.'}`,
  };
}

// ---------------------------------------------------------------- Proben „alle Ziele“ (ADR 0045)

/** Auftrag vor dem Start: „Brenn alle drei Ranken weg. Jeder Treffer ab Ring 6 setzt eine Ranke in Brand. Du hast 4 Schüsse.“ */
export function zieleAuftrag(gestalt: ZielGestalt, a: Pick<schiessstand.Stand['aufgabe'], 'ziele' | 'schuesse' | 'mindestRing'>): string {
  const f = ZIELE_FALLEN[gestalt];
  return `${f.auftrag(zahlwort(a.ziele.length))} Jeder Treffer ab Ring ${schiessstand.mindestRing(a)} ${f.treffer}. `
    + `Du hast ${anzahl(schiessstand.schussZahl(a), 'Schuss', 'Schüsse')}.`;
}

/** Wie viele Ziele noch stehen, kurz („2 Ranken stehen noch“, „1 Laterne ist noch kalt“, „alle Ranken verbrannt“). */
export function zieleStehen(gestalt: ZielGestalt, offen: number): string {
  const f = ZIELE_FALLEN[gestalt];
  return offen === 0 ? `alle ${f.ziele} ${f.gefallen}` : `${anzahl(offen, f.ziel, f.ziele)} ${f.offen[offen === 1 ? 0 : 1]}`;
}

/** Ausgang einer Probe „alle Ziele“ als Satzanfang groß („Alle drei Ranken verbrannt“, „Eine Ranke steht noch“). */
export function zieleAusgang(gestalt: ZielGestalt, gefallen: number, ziele: number): string {
  const f = ZIELE_FALLEN[gestalt];
  const offen = ziele - gefallen;
  const satz = offen <= 0 ? `alle ${zahlwort(ziele)} ${f.ziele} ${f.gefallen}`
    : `${zahlwort(offen, f.ein)} ${offen === 1 ? f.ziel : f.ziele} ${f.offen[offen === 1 ? 0 : 1]}`;
  return satz.charAt(0).toUpperCase() + satz.slice(1);
}

/** Hinweise beim ruhigen Auftakt (erstes Ziel): was der Spieler jetzt tun kann. */
export const AUFTAKT = {
  zielen: 'Kreuz aufs Ziel – halten lädt',
  /** Mit dem Finger: Im Bild wird nur gezielt (ADR 0064). */
  zielenFinger: 'Kreuz aufs Ziel – der Knopf lädt',
  laden: 'Loslassen schießt',
  voll: 'Voll – jetzt loslassen!',
} as const;
