/**
 * Beinhaut (Taskliste Leibhaut, L4): Oberschenkel und Unterschenkel eines Fleischbeins sind ein Bild, das sich am Knie
 * beugt, statt in zwei starre Teile zu zerfallen. Das Netz läuft entlang der Beinachse (Hüfte – Knie – Fußgelenk) und
 * wird wie die Leibhaut gezeichnet (`zeichneHaut` in `haut.ts`).
 *
 * Aufbau: Jeder Knochen ist ein starrer Streifen (ein Stück, das seinem Glied folgt). An Knie und Fußgelenk liegt
 * zwischen den Streifen ein Fächer auf der Außenseite der Beuge: Seine Keile haben alle ihre innere Ecke im Gelenk und
 * drehen sich anteilig um das Gelenk (Gewicht 0 … 1 vom oberen zum unteren Glied). Weil beide Glieder einer Lösung das
 * Gelenk auf denselben Punkt bringen, bleibt die Innenecke dort, und der runde Außenrand des Gelenks dreht sich in sich
 * selbst: Das Knie beugt sich rund, statt zu knicken. Auf der Innenseite überlappen sich die Streifen wie bisher die
 * Teile. Ist das Gelenk in Ruhe fast gestreckt, wird der Fächer auf `FAECHER_MIN` geweitet (die Streifen enden schräg),
 * damit er sich beim Beugen nicht aus einem Strich aufspannen muss.
 *
 * Der Fuß mit Krallen bleibt ein starres Teil am Fußgelenk und liegt über der Haut: Pfoten und Läufe biegen sich nicht,
 * und das Fußteil deckt das Fußgelenk. Die Haut reicht mit einem kurzen Stück in Fußrichtung über das Fußgelenk hinaus
 * (die runde Kappe des Unterschenkels unter dem Fuß) und hängt dort am Fuß.
 */
import type { Punkt } from '../geometrie/vektor.ts';
import type { Form } from './gliederung.ts';
import { type NetzEcke, RAND } from './haut.ts';

/** Sich verjüngende Kapsel (Schnittform eines Knochens). */
export type Kapsel = Extract<Form, { art: 'kapsel' }>;

/** Haut eines Fleischbeins in Ruhelage: Maske des Bildes (Oberschenkel und Unterschenkel) und Netz. */
export interface Beinhaut {
  formen: Kapsel[];
  netz: NetzEcke[];
}

/** Kleinster Öffnungswinkel eines Gelenkfächers in Ruhe (rad). */
const FAECHER_MIN = (30 * Math.PI) / 180;
/** Größter Winkel je Keil des Fächers (rad). */
const KEIL = (25 * Math.PI) / 180;
/**
 * Anteil der Öffnung, um den sich ein Fächer höchstens schließen darf: Streckt sich ein Gelenk weiter, als sein Fächer
 * in Ruhe offen ist (das Fußgelenk, wenn der Fuß beim Liegen flach bleibt), klappten die Keile sonst um. Darüber hinaus
 * bleibt der Fächer fast geschlossen am oberen Glied, und die Streifen überlappen auf der Außenseite.
 */
const SCHLIESSEN = 0.9;

/** Ein Knochen der Haut: Achse, Radien und das Glied (Index in `teile`), dem er folgt. */
interface Knochen {
  von: Punkt;
  bis: Punkt;
  r: number;
  teil: number;
}

const richtungVon = (a: Punkt, b: Punkt, sonst: Punkt): Punkt => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  return l > 1e-9 ? [dx / l, dy / l] : sonst;
};
const dreh = (u: Punkt, w: number): Punkt => [u[0] * Math.cos(w) - u[1] * Math.sin(w), u[0] * Math.sin(w) + u[1] * Math.cos(w)];
const weg = (p: Punkt, u: Punkt, s: number): Punkt => [p[0] + u[0] * s, p[1] + u[1] * s];

/**
 * Haut eines Beins: `oben` und `unten` sind die Schnittformen von Ober- und Unterschenkel (Knie = `oben.b` = `unten.a`,
 * Fußgelenk = `unten.b`), `zehe` gibt die Fußrichtung vom Fußgelenk aus an. `teile`: Glieder der drei Abschnitte.
 */
export function beinhaut(
  oben: Kapsel, unten: Kapsel, zehe: Punkt, teile: { oben: number; unten: number; fuss: number }, statur: number,
): Beinhaut {
  const rand = RAND * statur;
  const dUnten = richtungVon(unten.a, unten.b, [0, -1]);
  const dFuss = richtungVon(unten.b, zehe, dUnten);
  const kappe = unten.rb + rand;
  const knochen: Knochen[] = [
    { von: oben.a, bis: oben.b, r: Math.max(oben.ra, oben.rb) + rand, teil: teile.oben },
    { von: unten.a, bis: unten.b, r: Math.max(unten.ra, unten.rb) + rand, teil: teile.unten },
    { von: unten.b, bis: weg(unten.b, dFuss, kappe), r: kappe, teil: teile.fuss },
  ];
  const netz: NetzEcke[] = [];
  /** Linie durch p entlang u (Halbbreite h), „oben“ ist die linke Seite der Laufrichtung d. */
  const linie = (p: Punkt, u: Punkt, h: number, d: Punkt, teil: number): NetzEcke => {
    const links = -d[1] * u[0] + d[0] * u[1] >= 0 ? 1 : -1;
    return { teil, nachbar: teil, w: 0, oben: weg(p, u, h * links), unten: weg(p, u, -h * links) };
  };
  // Anfang: hinter der runden Kappe am Ansatz
  const k0 = knochen[0]!, d0 = richtungVon(k0.von, k0.bis, [0, -1]);
  netz.push(linie(weg(k0.von, d0, -(oben.ra + rand)), [-d0[1], d0[0]], k0.r, d0, k0.teil));
  for (let i = 0; i + 1 < knochen.length; i++) {
    const a = knochen[i]!, b = knochen[i + 1]!, J = a.bis;
    const da = richtungVon(a.von, a.bis, [0, -1]), db = richtungVon(b.von, b.bis, da);
    const f = faecher(J, da, db, Math.min(a.r, b.r), a.teil, b.teil);
    netz.push(linie(J, f.anfang, a.r, da, a.teil), ...f.keile, linie(J, f.ende, b.r, db, b.teil));
  }
  const kn = knochen[knochen.length - 1]!, dn = richtungVon(kn.von, kn.bis, [0, -1]);
  netz.push(linie(kn.bis, [-dn[1], dn[0]], kn.r, dn, kn.teil));
  return { formen: [oben, unten], netz };
}

/**
 * Fächer am Gelenk J zwischen der Richtung `da` des oberen und `db` des unteren Knochens: Strahlen auf der Außenseite
 * der Beuge vom Ende des oberen Streifens (`anfang`) bis zum Anfang des unteren (`ende`), je Keil höchstens `KEIL`.
 */
function faecher(J: Punkt, da: Punkt, db: Punkt, R: number, teil: number, nachbar: number): { anfang: Punkt; ende: Punkt; keile: NetzEcke[] } {
  const beuge = Math.atan2(da[0] * db[1] - da[1] * db[0], da[0] * db[0] + da[1] * db[1]);
  const s = beuge >= 0 ? 1 : -1;
  // Außenseite: rechts der Laufrichtung, wenn das Bein nach links abbiegt (und umgekehrt)
  const aussen: Punkt = s > 0 ? [da[1], -da[0]] : [-da[1], da[0]];
  const weiten = Math.max(0, (FAECHER_MIN - Math.abs(beuge)) / 2);
  const von = -s * weiten, bis = beuge + s * weiten;
  const n = Math.max(2, Math.ceil(Math.abs(bis - von) / KEIL));
  // Der Fächer öffnet sich mit der Drehung in Richtung der Beuge und schließt sich höchstens fast
  const zu = SCHLIESSEN * Math.abs(bis - von);
  const spanne: [number, number] = s > 0 ? [-zu, Infinity] : [-Infinity, zu];
  const keile: NetzEcke[] = [];
  for (let k = 0; k <= n; k++) {
    const rand = weg(J, dreh(aussen, von + ((bis - von) * k) / n), R);
    // Außen liegt links (oben), wenn das Bein nach rechts abbiegt
    keile.push({ teil, nachbar, w: k / n, um: J, spanne, oben: s > 0 ? J : rand, unten: s > 0 ? rand : J });
  }
  return { anfang: dreh(aussen, von), ende: dreh(aussen, bis), keile };
}
