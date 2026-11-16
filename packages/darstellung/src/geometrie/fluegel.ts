/**
 * Flügel der Geometrie: Arm, Finger und Flughaut eines Flügels je Seite und Paar, nach Flügelhaltung der Pose.
 *
 * Die Urschwinge (`aussehen.fluegelPaare` = 2) trägt hinter dem ersten ein zweites, kleineres Paar: dieselbe Bauweise,
 * weiter hinten am Rumpf angesetzt, etwas tiefer gehalten. Was die Paare unterscheidet, steht in `FLUEGEL_PAARE`.
 */
import type { Aussehen, Bauplan } from '@drachen/kern';
import type { FluegelArt, Schlag } from './haltung.ts';
import { quadratisch, type Kontrollpunkt } from './kurven.ts';
import type { Fluegel, FluegelFeld, FluegelPaar, Knochen } from './typen.ts';
import { type Punkt, lerp, mal, minus, plus, richtung, winkelVon } from './vektor.ts';

/** Kamera leicht von oben: Anteil, mit dem die waagrechte Flügelspannweite im Bild sichtbar wird. */
export const AUFSICHT = 0.3;

/**
 * Lage und Größe je Flügelpaar: `zurueck` und `hautZurueck` verschieben Schulter bzw. hinteren Hautansatz als Anteil
 * der Rumpflänge nach hinten, `groesse` skaliert die Spannweite, `hebung` (Grad) senkt das Paar in offener Haltung.
 * `angelegtStatt` nennt Haltungen, in denen das Paar statt dessen angelegt bleibt (aufgestützt wird nur das vordere).
 */
const FLUEGEL_PAARE = {
  vorn: { zurueck: 0, hautZurueck: 0, groesse: 1, hebung: 0, angelegtStatt: [] },
  hinten: { zurueck: 0.55, hautZurueck: 0.38, groesse: 0.7, hebung: 40, angelegtStatt: ['stuetzen'] },
} as const satisfies Record<FluegelPaar, {
  zurueck: number; hautZurueck: number; groesse: number; hebung: number; angelegtStatt: readonly FluegelArt[];
}>;

/** Name des Flügels in Zeichenplan und Gliederfigur (Befehle und Ebenen beginnen damit). */
const PAAR_NAME = { vorn: 'fluegel', hinten: 'hinterfluegel' } as const satisfies Record<FluegelPaar, string>;
export const fluegelName = (f: Pick<Fluegel, 'paar' | 'fern'>): string => `${PAAR_NAME[f.paar]}-${f.fern ? 'fern' : 'nah'}`;

/** Was ein Flügel vom Rumpf und von der Pose braucht. */
export interface FluegelKontext {
  a: Aussehen;
  plan: Bauplan;
  /** Statur (Kleinmaße). */
  st: number;
  /** Spannweite des vorderen Paars (Welt). */
  spannweite: number;
  art: FluegelArt;
  /** Flügelschlag im Flug, sonst null. */
  schlag: Schlag | null;
  /** Mittellinie, Normale und Kontrollwerte des Körpers je Stützstelle. */
  km: (i: number) => Punkt;
  kn: (i: number) => Punkt;
  ks: (i: number) => Kontrollpunkt;
  iSchulter: number;
  iHuefte: number;
  /** Stützstellen je Segment und Zahl der Rumpfsegmente. */
  proSeg: number;
  nRumpf: number;
}

const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));

/** Baut einen Flügel. Rein und deterministisch. */
export function fluegelBauen(k: FluegelKontext, fern: boolean, paar: FluegelPaar): Fluegel {
  const { a, st, km, kn, ks, proSeg } = k;
  const P = FLUEGEL_PAARE[paar];
  const art: FluegelArt = (P.angelegtStatt as readonly FluegelArt[]).includes(k.art) ? 'angelegt' : k.art;
  const rumpf = Math.max(1, k.iSchulter - k.iHuefte);
  const iW = (k.plan === 'wyvern' ? k.iSchulter + Math.round(proSeg * 0.2) : k.iSchulter - Math.round(proSeg * 0.75)) - Math.round(rumpf * P.zurueck);
  let R = plus(km(iW), mal(kn(iW), ks(iW)[2] * ks(iW)[3] * 0.55));
  const iB = Math.max(k.iHuefte, k.iSchulter - Math.round(proSeg * k.nRumpf * 0.62) - Math.round(rumpf * P.hautZurueck));
  let B = plus(km(iB), mal(kn(iB), ks(iB)[2] * ks(iB)[3] * 0.6));
  const S = k.spannweite * P.groesse * (fern ? 0.93 : 1);
  if (fern) {
    R = plus(R, [7 * st, 6 * st]);
    B = plus(B, [7 * st, 6 * st]);
  }
  const vier = a.fluegelFinger === 4;
  const laengen = vier ? [1.0, 0.88, 0.74, 0.58] : [1.0, 0.84, 0.64];
  let E: Punkt, W: Punkt, F: Punkt[], dz: Punkt, heb: number;
  switch (art) {
    case 'angelegt': {
      // an den Rumpf gelegt: Oberarm nach hinten, Unterarm nach vorn oben (Handgelenk über der Schulter),
      // Finger gefaltet entlang der Flanke nach hinten
      heb = 0;
      const hb = winkelVon(minus(B, R));
      E = plus(R, mal(richtung(hb + 30), S * 0.24));
      W = plus(E, mal(richtung(hb - 140 + (fern ? 6 : 0)), S * 0.34));
      const facher = vier ? 10 : 13;
      F = laengen.map((l, j) => plus(W, mal(richtung(hb + 8 + j * facher + (fern ? -4 : 0)), S * 0.86 * l * 0.62)));
      dz = plus(W, mal(richtung(hb - 120), S * 0.06));
      break;
    }
    case 'stuetzen': {
      // wie ein Arm aufgestützt: Ellbogen hinten über dem Rücken, Unterarm steil hinab, der Flügelbug (Handgelenk)
      // ruht vor der Brust auf dem Boden; die gefalteten Finger laufen am Unterarm entlang nach oben
      heb = 0;
      const lo = S * 0.27, lu = S * 0.42;
      const wy = Math.max(3 * st, S * 0.035);
      const reicht = (lu * 0.94 - (R[1] - wy)) / Math.max(1e-6, lo);
      const ellbogen = 180 - (Math.asin(klemme(reicht, -0.9, 0.9)) * 180) / Math.PI - (fern ? 6 : 0);
      E = plus(R, mal(richtung(ellbogen), lo));
      const dy = E[1] - wy;
      W = dy < lu ? [E[0] + Math.sqrt(lu * lu - dy * dy), wy] : plus(E, mal(richtung(-80), lu));
      const auf = winkelVon(minus(E, W));
      const facher = vier ? 6 : 8;
      F = laengen.map((l, j) => plus(W, mal(richtung(auf + 4 + j * facher + (fern ? 3 : 0)), S * 0.86 * l * 0.62)));
      dz = plus(W, mal(richtung(12), S * 0.06));
      break;
    }
    case 'zeigen':
    case 'schlag': {
      // Flügelebene: x nach vorn, y = Spannweite. 'zeigen' legt sie in die Bildebene (Seitenansicht wie bisher),
      // 'schlag' kippt sie um die Längsachse (Hebung) und zeigt sie von leicht oben (AUFSICHT).
      const schlag = k.schlag;
      const schlagbar = art === 'schlag' && schlag !== null;
      heb = (schlagbar ? (fern ? 9 : 0) : a.fluegelHebung + (fern ? 9 : 0)) + P.hebung;
      const beug = schlagbar ? 1 - schlag.streckung : 0;
      const proj = schlagbar
        ? Math.sin((schlag.hebung * Math.PI) / 180) + (fern ? 1 : -1) * AUFSICHT * Math.cos((schlag.hebung * Math.PI) / 180)
        : 1;
      const welt = (p: Punkt): Punkt => [R[0] + p[0], R[1] + p[1] * proj];
      // Ellbogen leicht nach vorn, Unterarm zurück nach oben (Prototyp: 84°/128° – wirkte wie eine Säule)
      const Ep = mal(richtung(72 + heb + beug * 14), S * 0.27);
      const Wp = plus(Ep, mal(richtung(132 + heb + beug * 40), S * 0.42 * (1 - beug * 0.12)));
      const winkel = vier ? [150, 178, 205, 232] : [150, 178, 205];
      const Fp = winkel.map((w, j) => plus(Wp, mal(richtung(w + heb * 0.6 + (vier ? 0 : j * 8) + beug * (34 + j * 9)), S * 0.86 * laengen[j]! * (1 - beug * 0.32))));
      E = welt(Ep);
      W = welt(Wp);
      F = Fp.map(welt);
      dz = welt(plus(Wp, mal(richtung(55 + heb), S * 0.08)));
      break;
    }
    default: {
      const unbekannt: never = art;
      throw new Error(`Unbekannte Flügelhaltung: ${String(unbekannt)}`);
    }
  }
  const kerbe = (p: Punkt, q: Punkt, tiefe = 0.27): Punkt => lerp(lerp(p, q, 0.5), W, tiefe);
  const letzter = F[F.length - 1]!;
  const hinterKontrolle = lerp(lerp(letzter, B, 0.5), W, 0.16);
  let hautUmriss: Punkt[] = [R, E, W, F[0]!];
  const felder: FluegelFeld[] = [];
  for (let j = 1; j < F.length; j++) {
    const bogen = quadratisch(F[j - 1]!, kerbe(F[j - 1]!, F[j]!), F[j]!);
    hautUmriss = hautUmriss.concat(bogen);
    felder.push({ rand: [F[j - 1]!, ...bogen], finger: j - 1, innen: false });
  }
  const hinterBogen = quadratisch(letzter, hinterKontrolle, B);
  hautUmriss = hautUmriss.concat(hinterBogen);
  // Innenfeld: letzter Finger → Rücken (B) → Schulter (R) → Ellbogen (E)
  // Die Kante am Rücken wölbt sich leicht in den Rumpf hinein. Gemalt blendet die Haut dort ohnehin aus; als
  // Papierteil (deckend, harte Kante) endet der Flügel so in einem Bogen statt in einer geraden Linie.
  const amRuecken: Punkt[] = [];
  const rb = minus(R, B), rbLaenge = Math.hypot(rb[0], rb[1]);
  const quer: Punkt = rbLaenge > 1e-6 ? [-rb[1] / rbLaenge, rb[0] / rbLaenge] : [0, -1];
  const zumRumpf = (W[0] - B[0]) * quer[0] + (W[1] - B[1]) * quer[1] > 0 ? -1 : 1;
  for (let j = 1; j <= 8; j++) {
    const u = j / 8;
    amRuecken.push(plus(lerp(B, R, u), mal(quer, zumRumpf * 0.13 * rbLaenge * Math.sin(Math.PI * u))));
  }
  const amArm: Punkt[] = [];
  for (let j = 1; j <= 3; j++) amArm.push(lerp(R, E, j / 3));
  felder.push({ rand: [letzter, ...hinterBogen, ...amRuecken, ...amArm], finger: F.length - 1, innen: true });
  const m = S / 200;
  const knochen: Knochen[] = [
    { von: R, bis: E, rVon: 6.5 * m, rBis: 5 * m },
    { von: E, bis: W, rVon: 5 * m, rBis: 4 * m },
    ...F.map((f) => ({ von: W, bis: f, rVon: 3 * m, rBis: 0.4 * st })),
  ];
  const daumen: [Punkt, Punkt, Punkt] = [plus(W, mal(richtung(145 + heb), 4 * m)), dz, plus(W, mal(richtung(-30 + heb), 4 * m))];
  return { fern, paar, art, R, E, W, F, B, spannweite: S, hebung: heb, hautUmriss, felder, knochen, daumen };
}
